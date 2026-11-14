import { randomBytes, scrypt as scryptCallback } from "node:crypto";
import { StringDecoder } from "node:string_decoder";

if (!process.stdin.isTTY || !process.stdout.isTTY) {
  console.error("Ejecuta este comando desde una terminal interactiva.");
  process.exit(1);
}

function readHiddenPassword(prompt) {
  return new Promise((resolve, reject) => {
    let password = "";
    const decoder = new StringDecoder("utf8");
    process.stdout.write(prompt);
    process.stdin.setRawMode(true);
    process.stdin.resume();

    const cleanup = () => {
      process.stdin.setRawMode(false);
      process.stdin.pause();
      process.stdin.removeListener("data", onData);
    };

    const onData = (chunk) => {
      const input = decoder.write(chunk);
      for (const character of input) {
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

try {
  const password = await readHiddenPassword("Nueva contraseña de admin: ");
  if (password.length < 12) {
    throw new Error("Usa una contraseña de al menos 12 caracteres.");
  }
  if (Buffer.byteLength(password, "utf8") > 1024) {
    throw new Error("La contraseña excede el máximo permitido.");
  }

  const salt = randomBytes(16);
  const derivedKey = await new Promise((resolve, reject) => {
    scryptCallback(
      password,
      salt,
      64,
      { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 },
      (error, key) => {
        if (error) reject(error);
        else resolve(key);
      }
    );
  });
  console.log(
    `ADMIN_PASSWORD_HASH='scrypt$${salt.toString("base64url")}$${derivedKey.toString("base64url")}'`
  );
} catch (error) {
  console.error(error instanceof Error ? error.message : "No se pudo crear el hash.");
  process.exitCode = 1;
}
