import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");

  // Target for the dev proxy. The frontend calls "/api/..." and the proxy
  // forwards to the backend, so requests are same-origin and CORS never
  // comes into it. Setting VITE_API_URL opts out and calls the API directly.
  const proxyTarget = env.VITE_PROXY_TARGET ?? "http://localhost:5158";

  return {
    plugins: [react(), tailwindcss()],

    server: {
      port: 5173,
      proxy: env.VITE_API_URL
        ? undefined
        : {
            "/api": {
              target: proxyTarget,
              changeOrigin: true,
            },
          },
    },
  };
});
