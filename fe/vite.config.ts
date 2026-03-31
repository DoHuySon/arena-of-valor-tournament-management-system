import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import svgr from "vite-plugin-svgr";

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    svgr({
      svgrOptions: {
        icon: true,
        // This will transform your SVG to a React component
        exportType: "named",
        namedExport: "ReactComponent",
      },
    }),
  ],
  server: {
    port: 3000,
    open: true,
    proxy: {
      "/api": {
        target: "https://aov.autopass.blog",
        changeOrigin: true,
        secure: false,
      },
      "/ws": {
        target: "https://aov.autopass.blog",
        ws: true,
        changeOrigin: true,
        secure: false,
      },
    },
  },
  define: {
    global: 'window',
  },
});
