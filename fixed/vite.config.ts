import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: "/tanstack-virtual-repro/fixed/",
  plugins: [react()],
});
