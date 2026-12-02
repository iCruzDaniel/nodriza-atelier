import { fileURLToPath } from "node:url";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

const projectRoot = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, projectRoot, "");
  const apiUrl = env.VITE_API_URL;
  if (!apiUrl) {
    throw new Error(
      "Define VITE_API_URL con el origen HTTPS del servidor Next.js antes de compilar la app Android."
    );
  }

  const parsedApiUrl = new URL(apiUrl);
  if (parsedApiUrl.protocol !== "https:" && parsedApiUrl.hostname !== "localhost") {
    throw new Error("VITE_API_URL debe usar HTTPS fuera de desarrollo local.");
  }

  return {
    root: fileURLToPath(new URL("./src/mobile", import.meta.url)),
    plugins: [react()],
    define: {
      "import.meta.env.VITE_API_URL": JSON.stringify(parsedApiUrl.origin),
    },
    resolve: {
      alias: [
        {
          find: "@",
          replacement: fileURLToPath(new URL("./src", import.meta.url)),
        },
        {
          find: "next/link",
          replacement: fileURLToPath(
            new URL("./src/mobile/next-link.tsx", import.meta.url)
          ),
        },
        {
          find: "next/navigation",
          replacement: fileURLToPath(
            new URL("./src/mobile/next-navigation.ts", import.meta.url)
          ),
        },
      ],
    },
    build: {
      outDir: fileURLToPath(new URL("./mobile-dist", import.meta.url)),
      emptyOutDir: true,
    },
  };
});
