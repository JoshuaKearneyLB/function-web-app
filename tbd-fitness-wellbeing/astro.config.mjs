// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

// Static output only: `npm run build` produces a plain `dist/` folder that
// Cloudflare Pages (or any static host) can serve with no server adapter.
export default defineConfig({
  output: 'static',
  // Replace with the live domain once confirmed (used for canonical/OpenGraph URLs).
  site: 'https://www.tbdfitnesswellbeing.co.uk',
  vite: {
    plugins: [tailwindcss()],
  },
});
