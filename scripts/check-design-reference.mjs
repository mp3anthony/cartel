// Fails if the colour table in DESIGN-REFERENCE.md drifts from mobile/src/theme/tokens.ts.
// Usage: node scripts/check-design-reference.mjs
//
// Checks the first table under the "## Colour" heading:
//  1. Its columns are exactly Role, Token, Light, Dark.
//  2. It has one row for every token in lightPalette / darkPalette, and no others.
//     Token names must match exactly, upper and lower case included.
//  3. The Light and Dark values in each row equal that token's values in tokens.ts
//     (upper and lower case ignored). A token that only one palette has must say
//     "none" in the other column.
// Also fails if a palette in tokens.ts is empty or has a line it cannot read.
// Does NOT check: the Role wording, or any value outside that table (contrast
// figures, shadow, sizes, motion, chain colours).
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const DOC = 'DESIGN-REFERENCE.md';
const COLUMNS = ['Role', 'Token', 'Light', 'Dark'];
const problems = [];

const tokens = readFileSync(join(root, 'mobile/src/theme/tokens.ts'), 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/\/\/.*$/gm, '');

function tokenPalette(name) {
  const out = new Map();
  const m = tokens.match(new RegExp('const ' + name + ': Palette = \\{([\\s\\S]*?)\\r?\\n?\\};'));
  if (!m) {
    problems.push(`tokens.ts: could not find ${name}`);
    return out;
  }
  const lines = m[1].split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (lines.length === 0) problems.push(`tokens.ts: ${name} is empty`);
  for (const line of lines) {
    const token = line.match(/^(\w+):\s*'(#[0-9A-Fa-f]{6})',?$/);
    if (token) out.set(token[1], token[2]);
    else problems.push(`tokens.ts: cannot read this line in ${name} as a token with a 6-digit hex value: ${line}`);
  }
  return out;
}

function splitRow(line) {
  return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((cell) => cell.replace(/`/g, '').trim());
}

/** The table's rows as { token, light, dark }, or null when there is no table to compare. */
function docRows() {
  let text;
  try {
    text = readFileSync(join(root, DOC), 'utf8');
  } catch (error) {
    problems.push(error.code === 'ENOENT' ? `${DOC} is missing` : `${DOC} cannot be read: ${error.message}`);
    return null;
  }
  const lines = text.replace(/\r\n/g, '\n').replace(/<!--[\s\S]*?-->/g, '').split('\n');

  const start = lines.indexOf('## Colour');
  if (start === -1) {
    problems.push(`${DOC}: heading "## Colour" is missing`);
    return null;
  }
  const next = lines.findIndex((line, i) => i > start && line.startsWith('## '));
  const section = lines.slice(start + 1, next === -1 ? undefined : next);

  const top = section.findIndex((line) => line.trim().startsWith('|'));
  if (top === -1) {
    problems.push(`${DOC}: no table under "## Colour"`);
    return null;
  }
  const header = splitRow(section[top]);
  if (header.join('|') !== COLUMNS.join('|')) {
    problems.push(`${DOC}: wrong columns in the colour table: expected "${COLUMNS.join(', ')}", found "${header.join(', ')}"`);
    return null;
  }
  const separator = splitRow(section[top + 1] ?? '');
  if (separator.length !== COLUMNS.length || !separator.every((cell) => /^:?-+:?$/.test(cell))) {
    problems.push(`${DOC}: the colour table has no separator row under its header`);
    return null;
  }

  const body = section.slice(top + 2);
  const end = body.findIndex((line) => !line.includes('|'));
  const rowLines = end === -1 ? body : body.slice(0, end);
  if (rowLines.length === 0) {
    problems.push(`${DOC}: the colour table is empty`);
    return null;
  }

  const rows = [];
  for (const line of rowLines) {
    const cells = splitRow(line);
    const piped = /^\s*\|.*\|\s*$/.test(line);
    if (!piped || cells.length !== COLUMNS.length || cells.some((cell) => cell === '')) {
      problems.push(`${DOC}: malformed row in the colour table: ${line.trim()}`);
      continue;
    }
    rows.push({ token: cells[1], light: cells[2], dark: cells[3] });
  }
  return rows;
}

const palettes = { light: tokenPalette('lightPalette'), dark: tokenPalette('darkPalette') };
const names = new Set([...palettes.light.keys(), ...palettes.dark.keys()]);
const rows = docRows();

if (rows) {
  const seen = new Set();
  for (const row of rows) {
    if (seen.has(row.token)) problems.push(`${DOC}: duplicate token "${row.token}"`);
    seen.add(row.token);
    if (!names.has(row.token)) {
      problems.push(`${DOC}: extra token "${row.token}" is not in tokens.ts`);
      continue;
    }
    for (const theme of ['light', 'dark']) {
      if (palettes[theme].size === 0) continue; // already reported by tokenPalette
      const want = palettes[theme].get(row.token);
      if (!want) {
        if (row[theme] !== 'none') {
          problems.push(`${DOC}: token "${row.token}" (${theme}) is ${row[theme]} but tokens.ts has no ${theme} value for it (write "none")`);
        }
      } else if (row[theme].toUpperCase() !== want.toUpperCase()) {
        problems.push(`${DOC}: token "${row.token}" (${theme}) is ${row[theme]} but tokens.ts has ${want}`);
      }
    }
  }
  for (const name of names) {
    if (!seen.has(name)) problems.push(`${DOC}: missing token "${name}"`);
  }
}

if (problems.length) {
  console.error(`${DOC} palette check failed:\n- ` + problems.join('\n- '));
  process.exit(1);
}
console.log('DESIGN-REFERENCE.md palette matches tokens.ts');
