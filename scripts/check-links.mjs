// Fails the build if any internal link, image, script or document on the site is missing.
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
const base = (process.env.BASE_PATH || '').replace(/\/$/, '');
const files = readdirSync('dist', { recursive: true }).filter((f) => f.endsWith('.html'));
const missing = new Set();
for (const f of files) {
  const html = readFileSync(join('dist', f), 'utf8');
  for (const [, ref] of html.matchAll(/(?:href|src|poster)="(\/[^"#?]*)/g)) {
    if (ref.startsWith('//')) continue;
    const path = join('dist', decodeURIComponent(base && ref.startsWith(base) ? ref.slice(base.length) : ref));
    const ok = existsSync(path) && (!statSync(path).isDirectory() || existsSync(join(path, 'index.html')));
    if (!ok) missing.add(`${ref}  (linked from ${f})`);
  }
}
if (missing.size) { console.error('Broken links:\n' + [...missing].join('\n')); process.exit(1); }
console.log(`Links checked on ${files.length} pages. None broken.`);
