import {
  scrypt as scryptCallback,
  timingSafeEqual,
} from "node:crypto";
import { StringDecoder } from "node:string_decoder";

if (!process.stdin.isTTY || !process.stdout.isTTY) {
  console.error("Ejecuta este comando desde una terminal interactiva.");
  process.exit(1);
}

function readHiddenPassword() {
  return new Promise((resolve, reject) => {
    let password = "";
    const decoder = new StringDecoder("utf8");
    process.stdout.write("Contraseña que intentas usar: ");
    process.stdin.setRawMode(true);
    process.stdin.resume();

    const cleanup = () => {
      process.stdin.setRawMode(false);
      process.stdin.pause();
      process.stdin.removeListener("data", onData);
    };

    const onData = (chunk) => {
      for (const character of decoder.write(chunk)) {
        if (character === "\u0003") {
          cleanup();
          process.stdout.write("\n");
          reject(new Error("Operación cancelada."));
          return;
        }
        if (character === "\r" || character === "\n") {
          cleanup();
          process.stdout.write("\n");
          resolve(password);
          return;
        }
        if (character === "\u007f" || character === "\b") {
          password = [...password].slice(0, -1).join("");
        } else if (character >= " ") {
          password += character;
        }
      }
    };

    process.stdin.on("data", onData);
  });
}

function parsePasswordHash(encodedHash) {
  const [algorithm, salt, hash, ...extra] = (encodedHash ?? "").split("$");
  if (
    algorithm !== "scrypt" ||
    !salt ||
    !hash ||
    extra.length > 0 ||
    !/^[A-Za-z0-9_-]+$/.test(salt) ||
    !/^[A-Za-z0-9_-]+$/.test(hash)
  ) {
    return null;
  }

  const saltBuffer = Buffer.from(salt, "base64url");
  const hashBuffer = Buffer.from(hash, "base64url");
  if (saltBuffer.length !== 16 || hashBuffer.length !== 64) return null;
  return { saltBuffer, hashBuffer };
}

function derivePasswordHash(password, salt) {
  return new Promise((resolve, reject) => {
    scryptCallback(
      password,
      salt,
      64,
      { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 },
      (error, derivedKey) => {
        if (error) reject(error);
        else resolve(derivedKey);
      }
    );
  });
}

try {
  const authSecret = process.env.AUTH_SECRET ?? "";
  const parsedHash = parsePasswordHash(process.env.ADMIN_PASSWORD_HASH);
  const hasValidAuthSecret = Buffer.byteLength(authSecret, "utf8") >= 32;

  console.log(`AUTH_SECRET válido: ${hasValidAuthSecret ? "sí" : "no"}`);
  console.log(`ADMIN_PASSWORD_HASH válido: ${parsedHash ? "sí" : "no"}`);

  if (!parsedHash) {
    process.exitCode = 1;
  } else {
    const password = await readHiddenPassword();
    if (Buffer.byteLength(password, "utf8") > 1024) {
      throw new Error("La contraseña excede el máximo permitido.");
    }

    const actualHash = await derivePasswordHash(password, parsedHash.saltBuffer);
    const matches = timingSafeEqual(actualHash, parsedHash.hashBuffer);
    console.log(`La contraseña coincide: ${matches ? "sí" : "no"}`);
    if (!matches || !hasValidAuthSecret) process.exitCode = 1;
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : "No se pudo verificar la contraseña.");
  process.exitCode = 1;
}
