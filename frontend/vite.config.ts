import { Agent } from "node:http";
import type { Socket } from "node:net";

import { defineConfig, loadEnv, type ProxyOptions } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

/**
 * Windows authentication over NTLM is a multi-step handshake bound to one
 * TCP connection. A pooled proxy hands each step to whichever upstream
 * socket is free, and the backend answers 400. Giving every browser
 * connection its own single-socket agent keeps the steps together.
 */
const agents = new WeakMap<Socket, Agent>();

function agentFor(socket: Socket): Agent {
  let agent = agents.get(socket);
  if (!agent) {
    const created = new Agent({ keepAlive: true, maxSockets: 1 });
    socket.once("close", () => created.destroy());
    agents.set(socket, created);
    agent = created;
  }
  return agent;
}

const keepWindowsAuthConnection: ProxyOptions["configure"] = (proxy) => {
  const web = proxy.web.bind(proxy);
  // The proxy finds its options by counting arguments, so a trailing
  // `undefined` callback would be read as the options: only pass one if given.
  (proxy as { web: typeof proxy.web }).web = ((req, res, options, callback) => {
    const pinned = { ...options, agent: agentFor(req.socket) };
    return callback ? web(req, res, pinned, callback) : web(req, res, pinned);
  }) as typeof proxy.web;
};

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
              configure: keepWindowsAuthConnection,
            },
          },
    },
  };
});
