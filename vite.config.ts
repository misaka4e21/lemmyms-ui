import { fileURLToPath, URL } from "node:url";

import vue from "@vitejs/plugin-vue";
import { VarletImportResolver } from "@varlet/import-resolver";
import Components from "unplugin-vue-components/vite";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    root: "vue-app",
    publicDir: fileURLToPath(new URL("./public-vue", import.meta.url)),
    plugins: [
      vue(),
      Components({
        dts: "components.d.ts",
        resolvers: [VarletImportResolver()],
      }),
    ],
    resolve: {
      alias: {
        "@": fileURLToPath(new URL("./vue-app/src", import.meta.url)),
      },
    },
    optimizeDeps: {
      include: ["lemmy-js-client"],
    },
    build: {
      outDir: "../dist-vue",
      emptyOutDir: true,
      commonjsOptions: {
        include: [/node_modules/, /lemmy-js-client/],
      },
    },
    server: {
      watch: {
        ignored: ["**/node_modules/**", "**/dist/**"],
      },
      proxy: {
        "/api": {
          target: env.VITE_LEMMY_API_TARGET || "http://localhost:8536",
          changeOrigin: true,
          secure: false,
        },
        "/pictrs": {
          target: env.VITE_LEMMY_API_TARGET || "http://localhost:8536",
          changeOrigin: true,
          secure: false,
        },
      },
    },
  };
});
