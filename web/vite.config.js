import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
export default defineConfig({
    plugins: [react()],
    resolve: {
        alias: {
            "@shared-tasks/shared": path.resolve(__dirname, "../shared/src/index.ts"),
        },
    },
    server: {
        proxy: {
            "/api": {
                target: "http://localhost:7071",
                changeOrigin: true,
            },
        },
    },
});
