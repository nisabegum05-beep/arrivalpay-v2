import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  root: import.meta.dirname,
  plugins: [react()],
  build: {
    outDir: "dist",
    emptyOutDir: true,
    // The Stellar SDK is one large file. It is loaded only on the pages that use the network.
    chunkSizeWarningLimit: 1600,
  },
});
