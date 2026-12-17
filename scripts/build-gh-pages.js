/**
 * Build static index.html for GitHub Pages (Dual-Mode).
 * Combines Index.html + Stylesheet.html and strips Apps Script template scriptlets.
 * Note: On case-insensitive macOS (APFS), writing ./index.html would overwrite ./Index.html,
 * so on darwin this defaults to dist/index.html unless --out is specified.
 */
const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const indexSrc = fs.readFileSync(path.join(rootDir, 'Index.html'), 'utf8');
const styleSrc = fs.readFileSync(path.join(rootDir, 'Stylesheet.html'), 'utf8');

let out = indexSrc
  .replace("<?!= include('Stylesheet'); ?>", styleSrc)
  .replace('<?= verifyMatchId ?>', '');

if (/<\?|\?>/.test(out)) {
  throw new Error('Unresolved Apps Script scriptlet tags found in built index.html');
}

const outArgIdx = process.argv.indexOf('--out');
const defaultRel = process.platform === 'darwin' ? path.join('dist', 'index.html') : 'index.html';
const outPath = outArgIdx !== -1 && process.argv[outArgIdx + 1]
  ? path.resolve(process.argv[outArgIdx + 1])
  : path.join(rootDir, defaultRel);

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, out, 'utf8');
console.log(`Built ${outPath} (${Buffer.byteLength(out, 'utf8')} bytes)`);
