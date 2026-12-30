// Tag app.js and style.css with their content hash so a cached copy never meets a newer page.
import { readFileSync, writeFileSync } from 'node:fs'; import { createHash } from 'node:crypto';
const page = 'docs/index.html'; let html = readFileSync(page, 'utf8');
for (const f of ['app.js', 'style.css']) html = html.replace(new RegExp(`"${f.replace('.', '\\.')}(\\?v=\\w+)?"`), `"${f}?v=${createHash('sha1').update(readFileSync(`docs/${f}`)).digest('hex').slice(0, 10)}"`);
writeFileSync(page, html);
