// vite.config.js
import path from "path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react-swc"
import { defineConfig } from "vite"

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    chunkSizeWarningLimit: 2000,
    rollupOptions: {
        input: {
          content: './src/content/main.jsx',
          inject: './src/inject/main.js',
        },
      output: {
        entryFileNames: '[name].js',
        chunkFileNames: (chunkInfo) => {
          const name = chunkInfo.name.replace(/^_/, '');
          return `${name}.js`;
        },
        assetFileNames: '[name].[ext]'
      }
    }
  }
})