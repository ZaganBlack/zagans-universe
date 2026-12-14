// Generate real static entry pages for GitHub Pages from the shared route catalog.
// All entries load the same Vite bundle; no redirect or server rewrite is needed.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
const routes = JSON.parse(await readFile(new URL('../src/config/RouteConfig.json', import.meta.url), 'utf8'));
const dist = new URL('../dist/', import.meta.url);
const html = await readFile(new URL('index.html', dist), 'utf8');
for (const route of Object.keys(routes)) {
    if (route === '/') continue;
    if (!/^\/[a-z0-9-]+$/.test(route)) throw new Error(`Invalid route: ${route}`);
    const folder = new URL(route.slice(1) + '/', dist);
    await mkdir(folder, { recursive: true });
    await writeFile(new URL('index.html', folder), html);
}
// A direct unknown URL displays the startup experience instead of a blank page.
const notFoundHtml = html
    .replace(/<meta name="robots" content="[^"]*"\s*\/?>/i, '<meta name="robots" content="noindex, follow" />')
    .replace(/<link rel="canonical"[^>]*>/i, '');
await writeFile(new URL('404.html', dist), notFoundHtml);
await writeFile(new URL('.nojekyll', dist), '');
console.log('Generated static room entry pages:', Object.keys(routes).join(', '));
