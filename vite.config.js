import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        /* lucide ikonlari avval eye-*.js, gift-*.js kabi o'nlab mayda faylga bo'linib,
           har biri alohida so'rov bo'lib kechikardi: endi bitta vendor chunk */
        manualChunks(id) {
          if (id.includes('node_modules/lucide-react')) return 'lucide';
          return undefined;
        },
      },
    },
  },
});
