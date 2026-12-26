/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import {defineConfig} from 'vite';

export default defineConfig({
  // relative asset paths, so the built game runs from any folder of any site
  base: './',
  plugins: [react()],
  server: {
    // listen on the local network so the game can be tested on a phone
    host: true,
  },
  test: {
    include: ['src/**/*.test.ts'],
  },
});
