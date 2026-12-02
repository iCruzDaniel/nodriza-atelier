export function getOptionalRequestId(value: unknown): string | undefined | null {
  if (value === undefined) return undefined;
  return typeof value === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(value)
    ? value
    : null;
}
