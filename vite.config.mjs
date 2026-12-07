import { defineConfig, transformWithOxc } from "vite";
import react from "@vitejs/plugin-react";
import commonjs from "vite-plugin-commonjs";

const jsxInJs = () => ({
  name: "jsx-in-js",
  enforce: "pre",
  async transform(code, id) {
    if (!/src\/.*\.js$/.test(id)) return null;
    return await transformWithOxc(code, id, { lang: "jsx" });
  },
});

export default defineConfig({
  plugins: [jsxInJs(), commonjs(), react()],
  define: {
    "process.env": {},
  },
  optimizeDeps: {
    rolldownOptions: {
      moduleTypes: {
        ".js": "jsx",
      },
    },
  },
  server: {
    port: 3000,
    open: true,
  },
  build: {
    outDir: "build/static",
  },
});
