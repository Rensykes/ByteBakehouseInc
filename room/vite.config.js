import { defineConfig } from 'vite';
// Relative base: the build works from a domain root or any sub-folder.
export default defineConfig({ base: './', build: { chunkSizeWarningLimit: 1200 } });
