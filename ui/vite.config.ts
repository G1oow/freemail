import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { THEME_INIT_SCRIPT } from "../packages/ui/src/theme/theme-init-script";

// 把共享主题初始化脚本注入 index.html，保证与 packages/ui 单一来源
function themeInitPlugin() {
  return {
    name: "freemail-theme-init",
    transformIndexHtml(html: string) {
      return html.replace("<!--THEME_INIT-->", () => `<script>${THEME_INIT_SCRIPT}</script>`);
    },
  };
}

const configDir = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root: configDir,
  // 构建产物直接写入仓库根 public/，由 wrangler 的 [assets] 目录托管
  publicDir: path.resolve(configDir, "static"),
  plugins: [react(), tailwindcss(), themeInitPlugin()],
  resolve: {
    alias: {
      "@freemail/ui": path.resolve(configDir, "../packages/ui/src"),
    },
  },
  build: {
    outDir: path.resolve(configDir, "../public"),
    emptyOutDir: true,
    // 单入口默认会把所有依赖塞进一个 chunk；按依赖分组拆开便于长缓存
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: "react", test: /node_modules[\\/](?:react|react-dom|scheduler)[\\/]/, priority: 30 },
            { name: "radix", test: /node_modules[\\/]@radix-ui[\\/]/, priority: 20 },
            { name: "icons", test: /node_modules[\\/]@phosphor-icons[\\/]/, priority: 25 },
          ],
        },
      },
    },
  },
  server: {
    proxy: {
      "/api": "http://127.0.0.1:8787",
    },
  },
});
