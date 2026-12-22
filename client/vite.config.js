import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  server: {
    // The React app runs on 5173 and Express on 4000. This forwards API calls.
    proxy: { '/api': 'http://localhost:4000' },
  },
});
