import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = process.cwd();
const allowedFile = join(root, 'src', 'lib', 'prizing.ts');
const scanRoots = [
  join(root, 'src', 'components', 'home'),
  join(root, 'src', 'pages', 'HomePage.tsx'),
];
const prizeFigurePattern = /\$\s?\d{2,3}(,\d{3})?/g;
const sourceExtensions = new Set(['.ts', '.tsx']);

function hasSourceExtension(path) {
  return [...sourceExtensions].some((extension) => path.endsWith(extension));
}

function collectFiles(path) {
  const stat = statSync(path);
  if (stat.isFile()) return hasSourceExtension(path) ? [path] : [];

  return readdirSync(path).flatMap((entry) => collectFiles(join(path, entry)));
}

const files = scanRoots.flatMap(collectFiles).filter((path) => path !== allowedFile);
const leaks = [];

for (const file of files) {
  const text = readFileSync(file, 'utf8');
  for (const match of text.matchAll(prizeFigurePattern)) {
    const before = text.slice(0, match.index);
    const line = before.split('\n').length;
    leaks.push(`${relative(root, file)}:${line}: ${match[0]}`);
  }
}

if (leaks.length > 0) {
  console.error('Prize figure leakage detected. Use src/lib/prizing.ts and prizeFigure(...) instead.');
  console.error(leaks.join('\n'));
  process.exit(1);
}

console.log('Prize figure leakage check passed.');
