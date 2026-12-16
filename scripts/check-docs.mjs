import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';

const guides = readdirSync('docs', { recursive: true }).map((name) => join('docs', name));
const files = ['.', 'client', 'server']
  .flatMap((dir) => readdirSync(dir).map((name) => join(dir, name)))
  .concat(guides)
  .filter((name) => name.endsWith('.md'));

let checked = 0;
for (const file of files) {
  const text = readFileSync(file, 'utf8').replace(/^```[^]*?^```/gm, '');
  for (const [, link] of text.matchAll(/\]\(([^)\n]+)\)/g)) {
    const [target] = link.split(/[?#]/);
    if (!target || /^[a-z]+:/i.test(target)) continue;
    const path = resolve(dirname(file), decodeURIComponent(target));
    if (relative('.', path).startsWith('..') || !existsSync(path)) {
      console.error(`${file} links to a missing file or directory: ${target}`);
      process.exitCode = 1;
    }
    checked++;
  }
}
console.log(`Checked ${checked} relative links in ${files.length} Markdown files.`);
