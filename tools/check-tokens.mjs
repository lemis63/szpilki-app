// Pilnuje zasady z CLAUDE.md: komponenty używają wyłącznie tokenów semantycznych.
// Zakazane w src/ (poza src/styles i testami): surowe kolory (#hex, rgb(), hsl(), oklch())
// oraz arbitralne wartości Tailwinda (np. bg-[#123], p-[13px]).
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const ROOT = 'src';
// src/core to czysta logika bez stylów (regexy typu `-[0-9a-f]` dawałyby fałszywe alarmy).
const SKIP_DIRS = [join('src', 'styles'), join('src', 'core')];
const RULES = [
  { re: /(['"`\s])#[0-9a-fA-F]{3,8}\b/, why: 'surowy kolor hex — użyj tokenu semantycznego' },
  { re: /\b(rgba?|hsla?|oklch|oklab)\(/, why: 'surowy kolor — użyj tokenu semantycznego' },
  { re: /\b[a-z][\w:-]*-\[[^\]\s]+\]/, why: 'arbitralna wartość Tailwinda — dodaj token w tokens.css' },
];

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      if (!SKIP_DIRS.includes(path)) yield* walk(path);
    } else if (/\.(ts|tsx)$/.test(name) && !/\.test\.tsx?$/.test(name)) {
      yield path;
    }
  }
}

const problems = [];
for (const file of walk(ROOT)) {
  const lines = readFileSync(file, 'utf8').split('\n');
  lines.forEach((line, i) => {
    if (line.trim().startsWith('//') || line.trim().startsWith('*')) return;
    for (const { re, why } of RULES) {
      if (re.test(line))
        problems.push(`${relative('.', file).split(sep).join('/')}:${i + 1}  ${why}\n    ${line.trim()}`);
    }
  });
}

if (problems.length > 0) {
  console.error(`✗ Naruszenia zasady design tokenów (${problems.length}):\n  ` + problems.join('\n  '));
  process.exit(1);
}
console.log('✓ Komponenty używają wyłącznie tokenów.');
