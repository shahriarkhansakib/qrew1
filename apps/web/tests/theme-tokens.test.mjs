import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const SRC_DIR = path.resolve(import.meta.dirname, '../src');
const TEXT_EXTENSIONS = new Set(['.ts', '.tsx', '.css', '.mjs', '.js']);

const LEGACY_TOKEN_PATTERNS = [
  { name: '--qrew-* variable', regex: /--qrew-[a-z0-9-]+/ },
  { name: '--panel-accent* variable', regex: /--panel-accent[a-z0-9-]*/ },
  { name: '--panel-btn* variable', regex: /--panel-btn[a-z0-9-]*/ },
  { name: '--panel-focus-ring variable', regex: /--panel-focus-ring\b/ },
  {
    name: '--color-(success|warning|danger|info)* variable',
    regex: /--color-(?:success|warning|danger|info)[a-z0-9-]*/,
    ignoreFiles: new Set(['theme/styles/tailwind.css']),
  },
  { name: 'bare var(--bg|--border|--muted)', regex: /var\(--(?:bg|border|muted)\)/ },
  { name: '[data-theme="dark"] selector', regex: /\[data-theme\s*=\s*["']dark["']\]/ },
  { name: 'classList .dark toggling', regex: /classList\.(?:add|remove|toggle)\(\s*['"]dark['"]/ },
];

const CSS_DARK_SELECTOR_REGEX = /(?:^|[\s,{>+~])\.dark(?:\b|(?=[\s,{.:]))/;

function collectFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFiles(fullPath));
    } else if (entry.isFile() && TEXT_EXTENSIONS.has(path.extname(entry.name))) {
      results.push(fullPath);
    }
  }
  return results;
}

test('apps/web/src uses only Tier 2 semantic theme tokens and html[data-mode="dark"]', () => {
  const files = collectFiles(SRC_DIR);
  const violations = [];

  for (const filePath of files) {
    const relPath = path.relative(SRC_DIR, filePath).replace(/\\/g, '/');
    const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i] ?? '';
      for (const pattern of LEGACY_TOKEN_PATTERNS) {
        if (pattern.ignoreFiles?.has(relPath)) continue;
        if (pattern.regex.test(line)) {
          violations.push(`${relPath}:${i + 1} [${pattern.name}] ${line.trim()}`);
        }
      }
      if (filePath.endsWith('.css') && CSS_DARK_SELECTOR_REGEX.test(line)) {
        violations.push(`${relPath}:${i + 1} [CSS .dark selector] ${line.trim()}`);
      }
    }
  }

  assert.deepEqual(
    violations,
    [],
    `Found banned legacy theme tokens or selectors:\n${violations.join('\n')}`,
  );
});
