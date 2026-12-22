import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

function localApi(): Plugin {
  return {
    name: "local-api",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url || "/", "http://localhost");
        const route = url.pathname.match(/^\/api\/([a-z-]+)$/);
        if (!route) return next();
        let raw = "";
        for await (const part of req) raw += part;
        const out = Object.assign(res, { status: (code: number) => { res.statusCode = code; return res; } });
        const mod = await server.ssrLoadModule(`/api/${route[1]}.js`);
        if (mod[req.method || "GET"]) {
          const answer: Response = await mod[req.method || "GET"](new Request(url, { method: req.method, headers: req.headers as Record<string, string>, body: raw || undefined }));
          res.statusCode = answer.status;
          answer.headers.forEach((v, k) => res.setHeader(k, v));
          return res.end(await answer.text());
        }
        await mod.default(Object.assign(req, { query: Object.fromEntries(url.searchParams), body: raw }), out);
      });
    },
  };
}

export default defineConfig(() => ({
  server: { host: "::", port: 8080 },
  plugins: [react(), localApi()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "@shared": path.resolve(__dirname, "./shared"),
    },
  },
}));
