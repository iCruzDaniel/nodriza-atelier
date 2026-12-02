import {
  cacheResponse,
  getMobileDatabase,
  getQueuedMutations,
  queueMutation,
  readCachedResponse,
  removeQueuedMutation,
  updateQueuedMutation,
  type QueuedMutation,
} from "./database";
import { clearSession, getSessionToken } from "./session";

const API_BASE_URL = import.meta.env.VITE_API_URL;
const STANDARD_REFRESH_PATHS = [
  "/api/clientes",
  "/api/pedidos",
  "/api/financiera",
  "/api/financiera/movimientos",
  "/api/calendario/config",
];
let installed = false;
let rawNetworkFetch: typeof window.fetch | null = null;

function isApiPath(url: URL): boolean {
  return (
    url.pathname.startsWith("/api/") &&
    (!url.pathname.startsWith("/api/auth/") ||
      url.pathname === "/api/auth/logout")
  );
}

function getApiUrl(path: string): string {
  return new URL(path, API_BASE_URL).toString();
}

function getCacheKey(path: string): string {
  return path;
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function withSessionHeaders(headers: Headers): Headers {
  const token = getSessionToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  return headers;
}

function reportLocalStoreError(error: unknown): void {
  const message =
    error instanceof Error ? error.message : "No se pudo guardar la copia local.";
  window.dispatchEvent(
    new CustomEvent("mobile:sync-error", {
      detail: `El servidor respondió, pero no se pudo actualizar SQLite: ${message}`,
    })
  );
}

async function findBaseBody(path: string): Promise<string | null> {
  const parsed = new URL(path, API_BASE_URL);
  const parts = parsed.pathname.split("/").filter(Boolean);
  if (parts[1] === "pedidos" && parts[3] === "abonos") {
    const orders = await readCachedResponse("/api/pedidos");
    if (!orders) return null;
    const records: unknown = JSON.parse(orders);
    if (!Array.isArray(records)) {
      throw new Error("La copia local de pedidos no tiene un formato válido.");
    }
    const record = records.find(
      (item): item is Record<string, unknown> =>
        Boolean(item) &&
        typeof item === "object" &&
        "id" in item &&
        item.id === parts[2]
    );
    return record ? JSON.stringify(record) : null;
  }
  const collection =
    parts[1] === "clientes"
      ? "/api/clientes"
      : parts[1] === "pedidos"
        ? "/api/pedidos"
        : null;
  const id = parts[2];
  if (!collection || !id) {
    return readCachedResponse(getCacheKey(path));
  }

  const cachedCollection = await readCachedResponse(collection);
  if (!cachedCollection) return null;
  const records: unknown = JSON.parse(cachedCollection);
  if (!Array.isArray(records)) {
    throw new Error(`La copia local de ${collection} no tiene un formato válido.`);
  }
  const record = records.find(
    (item): item is Record<string, unknown> =>
      Boolean(item) &&
      typeof item === "object" &&
      "id" in item &&
      item.id === id
  );
  return record ? JSON.stringify(record) : null;
}

function getConflictProbePath(path: string): string {
  const parsed = new URL(path, API_BASE_URL);
  const parts = parsed.pathname.split("/").filter(Boolean);
  if (parts[1] === "clientes") return "/api/clientes";
  if (parts[1] === "pedidos") return "/api/pedidos";
  return path;
}

function getRecordSnapshot(path: string, responseBody: string): string | null {
  const parsed = new URL(path, API_BASE_URL);
  const parts = parsed.pathname.split("/").filter(Boolean);
  if (parts[1] !== "clientes" && parts[1] !== "pedidos") return responseBody;
  const records: unknown = JSON.parse(responseBody);
  if (!Array.isArray(records)) return null;
  const record = records.find(
    (item): item is Record<string, unknown> =>
      Boolean(item) &&
      typeof item === "object" &&
      "id" in item &&
      item.id === parts[2]
  );
  return record ? JSON.stringify(record) : null;
}

function stableJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.entries(value)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, item]) => `${JSON.stringify(key)}:${stableJson(item)}`)
      .join(",")}}`;
  }
  return JSON.stringify(value);
}

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

async function cacheSuccessfulResponse(path: string, response: Response) {
  if (!response.ok) return;
  const body = await response.clone().text();
  if (body) await cacheResponse(getCacheKey(path), body);
}

async function getOfflineResponseBody(path: string): Promise<string | null> {
  const cached = await readCachedResponse(getCacheKey(path));
  if (cached !== null) return cached;

  const parsed = new URL(path, API_BASE_URL);
  const segments = parsed.pathname.split("/").filter(Boolean);
  if (
    segments[1] === "pedidos" &&
    segments[3] === "abonos"
  ) {
    const movements = await readCachedResponse("/api/financiera/movimientos");
    if (!movements) return null;
    const records: unknown = JSON.parse(movements);
    if (!Array.isArray(records)) {
      throw new Error("La copia local de movimientos no tiene un formato válido.");
    }
    return JSON.stringify(
      records.filter(
        (movement) =>
          movement &&
          typeof movement === "object" &&
          "pedido_id" in movement &&
          movement.pedido_id === segments[2] &&
          "categoria" in movement &&
          movement.categoria === "abono_pedido"
      )
    );
  }
  if (parsed.pathname === "/api/pedidos") {
    const clienteId = parsed.searchParams.get("cliente_id");
    const orders = await readCachedResponse("/api/pedidos");
    if (!clienteId || !orders) return null;
    const records: unknown = JSON.parse(orders);
    if (!Array.isArray(records)) {
      throw new Error("La copia local de pedidos no tiene un formato válido.");
    }
    return JSON.stringify(
      records.filter(
        (order) =>
          order &&
          typeof order === "object" &&
          "cliente_id" in order &&
          order.cliente_id === clienteId
      )
    );
  }
  if (
    (segments[1] === "clientes" || segments[1] === "pedidos") &&
    segments.length === 3
  ) {
    const collectionPath = `/api/${segments[1]}`;
    const collection = await readCachedResponse(collectionPath);
    if (!collection) return null;
    const records: unknown = JSON.parse(collection);
    if (!Array.isArray(records)) {
      throw new Error(`La copia local de ${collectionPath} no tiene un formato válido.`);
    }
    const record = records.find(
      (item): item is Record<string, unknown> =>
        Boolean(item) &&
        typeof item === "object" &&
        "id" in item &&
        item.id === segments[2]
    );
    if (!record) return null;
    if (segments[1] === "pedidos") return JSON.stringify(record);

    const cachedOrders = await readCachedResponse("/api/pedidos");
    const orders: unknown = cachedOrders ? JSON.parse(cachedOrders) : [];
    if (!Array.isArray(orders)) {
      throw new Error("La copia local de pedidos no tiene un formato válido.");
    }
    return JSON.stringify({
      ...record,
      pedidos: orders.filter(
        (order) =>
          order &&
          typeof order === "object" &&
          "cliente_id" in order &&
          order.cliente_id === segments[2]
      ),
    });
  }
  return null;
}

function optimisticResult(
  path: string,
  method: string,
  body: Record<string, unknown>,
  baseBody: string | null
): Record<string, unknown> {
  const existing = baseBody ? (JSON.parse(baseBody) as Record<string, unknown>) : {};
  const parsed = new URL(path, API_BASE_URL);
  const segments = parsed.pathname.split("/").filter(Boolean);
  const id = segments[2];

  if (method === "PUT") return { ...existing, ...body, id: existing.id ?? id };
  if (method === "DELETE") return { success: true, id };

  const now = new Date().toISOString();
  if (parsed.pathname === "/api/clientes") {
    return {
      ...body,
      id: body.id ?? crypto.randomUUID(),
      created_at: body.created_at ?? now,
      total_pedidos: 0,
      pedidos_activos: 0,
    };
  }
  if (parsed.pathname === "/api/pedidos") {
    const total = roundMoney(Number(body.precio_total) || 0);
    const advance = roundMoney(Number(body.anticipo) || 0);
    return {
      ...body,
      id: body.id ?? crypto.randomUUID(),
      estado: body.estado ?? "pendiente",
      precio_total: total,
      anticipo: advance,
      saldo_pendiente: roundMoney(Math.max(0, total - advance)),
      fecha_pedido: body.fecha_pedido ?? now.slice(0, 10),
      created_at: body.created_at ?? now,
    };
  }
  if (parsed.pathname === "/api/financiera/movimientos") {
    return {
      ...body,
      id: body.id ?? crypto.randomUUID(),
      tipo: "egreso",
      monto: roundMoney(Number(body.monto) || 0),
      pedido_id: null,
      pedido_titulo: null,
      created_at: body.created_at ?? now,
    };
  }
  if (/^\/api\/pedidos\/[^/]+\/abonos$/.test(parsed.pathname)) {
    const amount = Number(body.monto) || 0;
    const total = Number(existing.precio_total) || 0;
    const paid = roundMoney((Number(existing.anticipo) || 0) + amount);
    return {
      ...existing,
      anticipo: paid,
      saldo_pendiente: roundMoney(Math.max(0, total - paid)),
    };
  }
  return { ...existing, ...body };
}

async function updateCachedCollections(
  path: string,
  method: string,
  result: Record<string, unknown>
): Promise<void> {
  const parsed = new URL(path, API_BASE_URL);
  const collectionPath =
    parsed.pathname.startsWith("/api/clientes")
      ? "/api/clientes"
      : parsed.pathname.startsWith("/api/pedidos")
        ? "/api/pedidos"
        : parsed.pathname.startsWith("/api/financiera/movimientos")
          ? "/api/financiera/movimientos"
          : null;
  if (!collectionPath) return;

  const cached = await readCachedResponse(collectionPath);
  if (!cached) return;
  const items: unknown = JSON.parse(cached);
  if (!Array.isArray(items)) {
    throw new Error(`La copia local de ${collectionPath} no tiene un formato válido.`);
  }

  const recordId = typeof result.id === "string" ? result.id : null;
  let nextItems = items;
  if (method === "DELETE" && recordId) {
    nextItems = items.filter(
      (item) =>
        !item ||
        typeof item !== "object" ||
        !("id" in item) ||
        item.id !== recordId
    );
  } else if (recordId) {
    const existingIndex = items.findIndex(
      (item) =>
        Boolean(item) &&
        typeof item === "object" &&
        "id" in item &&
        item.id === recordId
    );
    nextItems =
      existingIndex < 0
        ? [result, ...items]
        : items.map((item, index) =>
            index === existingIndex ? { ...item, ...result } : item
          );
  }
  if (collectionPath === "/api/clientes") {
    nextItems.sort((left, right) =>
      getStringField(left, "nombre").localeCompare(
          getStringField(right, "nombre"),
          "es"
      )
    );
  } else if (collectionPath === "/api/pedidos") {
    nextItems.sort((left, right) =>
      getStringField(right, "fecha_pedido").localeCompare(
          getStringField(left, "fecha_pedido")
      )
    );
  } else if (collectionPath === "/api/financiera/movimientos") {
    nextItems.sort((left, right) => {
      const byDate = getStringField(right, "fecha").localeCompare(
          getStringField(left, "fecha")
      );
      return byDate || getStringField(right, "created_at").localeCompare(
          getStringField(left, "created_at")
      );
    });
  }
  if (collectionPath === "/api/financiera/movimientos") {
    nextItems.sort((left, right) => {
      const byDate = getStringField(right, "fecha").localeCompare(
        getStringField(left, "fecha")
      );
      return (
        byDate ||
        getStringField(right, "created_at").localeCompare(
          getStringField(left, "created_at")
        )
      );
    });
  }
  await cacheResponse(collectionPath, JSON.stringify(nextItems));
  if (collectionPath === "/api/pedidos") {
    const database = await getMobileDatabase();
    await database.run(
      `DELETE FROM api_cache
       WHERE url LIKE '/api/pedidos/%'
            OR url LIKE '/api/pedidos?cliente_id=%'`
    );
  } else if (collectionPath === "/api/clientes") {
    const database = await getMobileDatabase();
    await database.run(
      "DELETE FROM api_cache WHERE url LIKE '/api/clientes/%'"
    );
  }
}

function isActiveOrder(order: Record<string, unknown> | null): number {
  return order && order.estado !== "entregado" && order.estado !== "cancelado"
    ? 1
    : 0;
}

function isFinishedOrder(order: Record<string, unknown> | null): number {
  return order?.estado === "terminado" ? 1 : 0;
}

function getStringField(value: unknown, key: string): string {
  if (!value || typeof value !== "object") return "";
  const field = (value as Record<string, unknown>)[key];
  return typeof field === "string" ? field : "";
}

async function updateCachedFinancialData(input: {
  path: string;
  method: string;
  body: Record<string, unknown>;
  result: Record<string, unknown>;
  baseBody: string | null;
}): Promise<void> {
  const parsed = new URL(input.path, API_BASE_URL);
  const pathname = parsed.pathname;
  const base = input.baseBody
    ? (JSON.parse(input.baseBody) as Record<string, unknown>)
    : null;
  const nextSummaryBody = await readCachedResponse("/api/financiera");
  if (!nextSummaryBody) return;

  const summary: Record<string, unknown> = JSON.parse(nextSummaryBody);
  const changeOrderTotals = (
    previous: Record<string, unknown> | null,
    next: Record<string, unknown> | null
  ) => {
    summary.totalFacturado =
      Number(summary.totalFacturado ?? 0) +
      (Number(next?.precio_total ?? 0) - Number(previous?.precio_total ?? 0));
    summary.totalPendiente =
      Number(summary.totalPendiente ?? 0) +
      (Number(next?.saldo_pendiente ?? 0) -
        Number(previous?.saldo_pendiente ?? 0));
    summary.totalPedidos =
      Number(summary.totalPedidos ?? 0) + (next ? 1 : 0) - (previous ? 1 : 0);
    summary.pedidosActivos =
      Number(summary.pedidosActivos ?? 0) +
      isActiveOrder(next) -
      isActiveOrder(previous);
    summary.pedidosTerminados =
      Number(summary.pedidosTerminados ?? 0) +
      isFinishedOrder(next) -
      isFinishedOrder(previous);
  };
  const addIncome = (amount: number) => {
    summary.totalCobrado = Number(summary.totalCobrado ?? 0) + amount;
    summary.totalIngresos = Number(summary.totalIngresos ?? 0) + amount;
    summary.balance = Number(summary.balance ?? 0) + amount;
  };

  if (pathname === "/api/pedidos") {
    if (input.method === "POST") {
      changeOrderTotals(null, input.result);
      addIncome(Number(input.result.anticipo ?? 0));
    } else if (input.method === "PUT") {
      changeOrderTotals(base, input.result);
    }
  } else if (pathname.startsWith("/api/pedidos/") && pathname.endsWith("/abonos")) {
    const paidDelta =
      Number(input.result.anticipo ?? 0) - Number(base?.anticipo ?? 0);
    summary.totalPendiente =
      Number(summary.totalPendiente ?? 0) +
      Number(input.result.saldo_pendiente ?? 0) -
      Number(base?.saldo_pendiente ?? 0);
    addIncome(paidDelta);
  } else if (pathname.startsWith("/api/pedidos/") && input.method === "DELETE") {
    changeOrderTotals(base, null);
  } else if (pathname === "/api/financiera/movimientos" && input.method === "POST") {
    const expense = roundMoney(Number(input.result.monto ?? 0));
    summary.totalEgresos = Number(summary.totalEgresos ?? 0) + expense;
    summary.balance = Number(summary.balance ?? 0) - expense;
  }

  for (const key of [
    "totalFacturado",
    "totalCobrado",
    "totalPendiente",
    "totalIngresos",
    "totalEgresos",
    "balance",
  ]) {
    if (typeof summary[key] === "number") {
      summary[key] = roundMoney(summary[key] as number);
    }
  }
  await cacheResponse("/api/financiera", JSON.stringify(summary));

  const movementBody = await readCachedResponse("/api/financiera/movimientos");
  if (!movementBody) return;
  const movements: unknown = JSON.parse(movementBody);
  if (!Array.isArray(movements)) return;
  let newMovement: Record<string, unknown> | null = null;
  const now = new Date().toISOString();
  if (pathname === "/api/financiera/movimientos" && input.method === "POST") {
    newMovement = input.result;
  } else if (pathname === "/api/pedidos" && input.method === "POST") {
    const amount = roundMoney(Number(input.result.anticipo ?? 0));
    if (amount > 0) {
      newMovement = {
        id: `abono_inicial_${String(input.result.id)}`,
        tipo: "ingreso",
        categoria: "abono_pedido",
        concepto: `Anticipo inicial: ${String(input.result.titulo ?? "")}`,
        monto: amount,
        fecha: String(input.result.fecha_pedido ?? now.slice(0, 10)),
        pedido_id: input.result.id,
        pedido_titulo: input.result.titulo,
        created_at: String(input.result.created_at ?? now),
      };
    }
  } else if (
    pathname.startsWith("/api/pedidos/") &&
    pathname.endsWith("/abonos")
  ) {
    const amount = roundMoney(Number(input.body.monto ?? 0));
    if (amount > 0) {
      newMovement = {
        id: input.body.id,
        tipo: "ingreso",
        categoria: "abono_pedido",
        concepto:
          input.body.concepto ||
          `Abono de pedido: ${String(input.result.titulo ?? "")}`,
        monto: amount,
        fecha: input.body.fecha,
        pedido_id: input.result.id,
        pedido_titulo: input.result.titulo,
        created_at: now,
      };
    }
  }
  if (newMovement) {
    const existingIndex = movements.findIndex(
      (movement) =>
        movement &&
        typeof movement === "object" &&
        "id" in movement &&
        movement.id === newMovement?.id
    );
    const nextMovements =
      existingIndex < 0
        ? [newMovement, ...movements]
        : movements.map((movement, index) =>
            index === existingIndex ? newMovement : movement
          );
    await cacheResponse(
      "/api/financiera/movimientos",
      JSON.stringify(nextMovements.slice(0, 200))
    );
  }
}

async function queueOfflineMutation(
  path: string,
  method: string,
  bodyText: string | null
): Promise<Response> {
  const baseBody = await findBaseBody(path);
  let body: Record<string, unknown> = {};
  if (bodyText) {
    const parsed: unknown = JSON.parse(bodyText);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      body = parsed as Record<string, unknown>;
    }
  }

  if (
    method === "POST" &&
    (path === "/api/clientes" ||
      path === "/api/pedidos" ||
      path === "/api/financiera/movimientos" ||
      /^\/api\/pedidos\/[^/]+\/abonos$/.test(path))
  ) {
    body.id ??= crypto.randomUUID();
    bodyText = JSON.stringify(body);
  }

  const result = optimisticResult(path, method, body, baseBody);
  await queueMutation({ url: path, method, body: bodyText, baseBody });
  window.dispatchEvent(new Event("mobile:queue-changed"));
  if (method === "PUT") {
    await cacheResponse(getCacheKey(path), JSON.stringify(result));
  }
  await updateCachedCollections(path, method, result);
  await updateCachedFinancialData({
    path,
    method,
    body,
    result,
    baseBody,
  });
  return jsonResponse(result, method === "POST" ? 201 : 200);
}

export function installOfflineApi(): void {
  if (installed) return;
  installed = true;
  rawNetworkFetch = window.fetch.bind(window);
  const networkFetch = rawNetworkFetch;

  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init);
    const requestUrl = new URL(request.url);
    if (!isApiPath(requestUrl)) return networkFetch(request);

    const path = `${requestUrl.pathname}${requestUrl.search}`;
    const method = request.method.toUpperCase();
    const headers = withSessionHeaders(new Headers(request.headers));
    const isLogout = requestUrl.pathname === "/api/auth/logout";
    const target = new URL(
      isLogout ? "/api/auth/mobile/logout" : path,
      API_BASE_URL
    );
    let bodyText =
      method === "GET" || method === "HEAD" || method === "DELETE"
        ? null
        : await request.clone().text();

    if (
      method === "POST" &&
      bodyText &&
      (path === "/api/clientes" ||
        path === "/api/pedidos" ||
        path === "/api/financiera/movimientos" ||
        /^\/api\/pedidos\/[^/]+\/abonos$/.test(path))
    ) {
      const body: unknown = JSON.parse(bodyText);
      if (body && typeof body === "object" && !Array.isArray(body)) {
        const requestBody = body as Record<string, unknown>;
        requestBody.id ??= crypto.randomUUID();
        bodyText = JSON.stringify(requestBody);
      }
    }

    const authenticatedRequest = new Request(target, {
      method,
      headers,
      body: bodyText ?? undefined,
      signal: request.signal,
      credentials: "omit",
    });

    if (method === "GET" || method === "HEAD") {
      try {
        const response = await networkFetch(authenticatedRequest);
        if (response.status === 401) await clearSession();
        try {
          await cacheSuccessfulResponse(path, response);
        } catch (error) {
          reportLocalStoreError(error);
        }
        return response;
      } catch (error) {
        const cached = await getOfflineResponseBody(path);
        if (cached === null) throw error;
        return jsonResponse(JSON.parse(cached));
      }
    }

    const baseBody = await findBaseBody(path);
    try {
      const response = await networkFetch(authenticatedRequest);
      if (response.status === 401) await clearSession();
      if (response.ok) {
        try {
          const responseBody = await response.clone().text();
          const result: unknown = responseBody ? JSON.parse(responseBody) : null;
          if (result && typeof result === "object" && !Array.isArray(result)) {
            const record = result as Record<string, unknown>;
            const pathId = new URL(path, API_BASE_URL).pathname
              .split("/")
              .filter(Boolean)[2];
            const resultWithId =
              method === "DELETE" && !("id" in record)
                ? { ...record, id: pathId }
                : record;
            if (method === "PUT") {
              await cacheResponse(path, JSON.stringify(resultWithId));
            }
            await updateCachedCollections(
              path,
              method,
              resultWithId
            );
            let requestBody: Record<string, unknown> = {};
            if (bodyText) {
              const parsed: unknown = JSON.parse(bodyText);
              if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
                requestBody = parsed as Record<string, unknown>;
              }
            }
            await updateCachedFinancialData({
              path,
              method,
              body: requestBody,
              result: resultWithId,
              baseBody,
            });
          }
        } catch (error) {
          reportLocalStoreError(error);
        }
      }
      if (response.ok && isLogout) {
        await clearSession();
      }
      return response;
    } catch (error) {
      if (!(error instanceof TypeError)) throw error;
      if (isLogout) {
        await clearSession();
        return jsonResponse({ success: true });
      }
      return queueOfflineMutation(path, method, bodyText);
    }
  };
}

async function fetchRemote(path: string, method: string, body: string | null) {
  if (!rawNetworkFetch) {
    throw new Error("La conexión de red móvil todavía no está preparada.");
  }
  const headers = withSessionHeaders(new Headers());
  if (body !== null) headers.set("Content-Type", "application/json");
  return rawNetworkFetch(
    new Request(getApiUrl(path), {
      method,
      headers,
      body: body ?? undefined,
      credentials: "omit",
    })
  );
}

async function refreshCommonCache(): Promise<void> {
  for (const path of STANDARD_REFRESH_PATHS) {
    const response = await fetchRemote(path, "GET", null);
    if (!response.ok) throw new Error(`Error al sincronizar ${path} (${response.status}).`);
    await cacheSuccessfulResponse(path, response);
  }
}

export async function synchronizeQueuedMutations(): Promise<void> {
  if (!navigator.onLine || !getSessionToken()) return;

  const queue = await getQueuedMutations();
  for (const mutation of queue) {
    if (mutation.status === "conflict") continue;

    if (mutation.baseBody !== null && mutation.method !== "POST") {
      const latestResponse = await fetchRemote(
        getConflictProbePath(mutation.url),
        "GET",
        null
      );
      if (latestResponse.status === 401) {
        await clearSession();
        throw new Error("La sesión caducó. Inicia sesión para sincronizar.");
      }
      if (!latestResponse.ok) {
        throw new Error(`No se pudo comprobar el estado de ${mutation.url}.`);
      }
      const latestBody = await latestResponse.text();
      const latestSnapshot = getRecordSnapshot(mutation.url, latestBody);
      if (latestSnapshot === null || stableJson(JSON.parse(latestSnapshot)) !==
        stableJson(JSON.parse(mutation.baseBody))) {
        await updateQueuedMutation(mutation.id, {
          status: "conflict",
          serverBody: latestSnapshot ?? "null",
          conflictType: "version",
        });
        continue;
      }
    }

    const response = await fetchRemote(
      mutation.url,
      mutation.method,
      mutation.body
    );
    if (response.status === 401) {
      await clearSession();
      throw new Error("La sesión caducó. Inicia sesión para sincronizar.");
    }
    if (response.status === 409) {
      await updateQueuedMutation(mutation.id, {
        status: "conflict",
        serverBody: await response.text(),
        conflictType: "version",
      });
      continue;
    }
    if (!response.ok) {
      if (response.status >= 500 || response.status === 408 || response.status === 429) {
        throw new Error(
          `El servidor no pudo guardar ${mutation.url} (${response.status}); se reintentará.`
        );
      }
      const errorText = await response.text();
      await updateQueuedMutation(mutation.id, {
        status: "conflict",
        serverBody: JSON.stringify({
          error: `El servidor rechazó el cambio (${response.status}).`,
          details: errorText,
        }),
        conflictType: "rejected",
      });
      continue;
    }

    const responseBody = await response.clone().text();
    const result: unknown = JSON.parse(responseBody);
    if (result && typeof result === "object" && !Array.isArray(result)) {
      const record = result as Record<string, unknown>;
      const pathId = new URL(mutation.url, API_BASE_URL).pathname
        .split("/")
        .filter(Boolean)[2];
      const resultWithId =
        mutation.method === "DELETE" && !("id" in record)
          ? { ...record, id: pathId }
          : record;
      if (mutation.method === "PUT") {
        await cacheResponse(mutation.url, JSON.stringify(resultWithId));
      }
      await updateCachedCollections(
        mutation.url,
        mutation.method,
        resultWithId
      );
    }
    await removeQueuedMutation(mutation.id);
  }

  await refreshCommonCache();
}

export async function resolveQueuedMutation(
  mutation: QueuedMutation,
  choice: "local" | "server"
): Promise<void> {
  if (choice === "server") {
    await removeQueuedMutation(mutation.id);
    return;
  }

  if (mutation.conflictType !== "version") {
    throw new Error("Un cambio rechazado por el servidor no se puede reintentar sin editarlo.");
  }
  const database = await getMobileDatabase();
  await database.run(
    `UPDATE sync_queue
   SET status = 'pending', base_body = server_body, server_body = NULL,
       conflict_type = NULL
     WHERE id = ?`,
    [mutation.id]
  );
}
