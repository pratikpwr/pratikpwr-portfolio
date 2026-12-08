import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { readdirSync, readFileSync } from 'node:fs';

// Draft trip stories are marked noindex, so they stay out of the sitemap too.
const trips = new URL('./src/content/trips/', import.meta.url);
const drafts = readdirSync(trips)
  .filter((file) => /^draft:\s*true\s*$/m.test(readFileSync(new URL(file, trips), 'utf8')))
  .map((file) => `/rides/${file.replace(/\.md$/, '')}/`);

// https://astro.build/config
export default defineConfig({
  site: 'https://pratikpwr.me',
  integrations: [
    sitemap({
      filter: (page) => !page.includes('/404') && !drafts.some((path) => page.endsWith(path)),
      serialize(item) {
        if (item.url === 'https://pratikpwr.me/' || item.url === 'https://pratikpwr.me') {
          item.priority = 1.0;
          item.changefreq = 'monthly';
        }
        return item;
      },
    }),
  ],
  build: { inlineStylesheets: 'auto' },
});
