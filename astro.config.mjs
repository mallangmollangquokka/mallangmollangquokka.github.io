import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://mallangmollangquokka.github.io',
  markdown: {
    shikiConfig: { theme: 'poimandres', wrap: false },
  },
});
