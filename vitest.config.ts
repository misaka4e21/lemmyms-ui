import { defineConfig } from "vitest/config";
import { VarletImportResolver } from "@varlet/import-resolver";
import vue from "@vitejs/plugin-vue";
import Components from "unplugin-vue-components/vite";

export default defineConfig({
  root: "vue-app",
  plugins: [
    vue(),
    Components({ dts: false, resolvers: [VarletImportResolver()] }),
  ],
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.ts"],
    setupFiles: ["./src/test-setup.ts"],
    restoreMocks: true,
    server: {
      deps: {
        inline: ["@varlet/ui"],
      },
    },
  },
});
