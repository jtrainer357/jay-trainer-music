// Fails if component CSS uses a hard-coded design value instead of a token from src/css/tokens.css.
// Allowed raw: 0, 1 (for opacity/z-index/flex), percentages, fr units, keywords, keyframe stops,
// and @media breakpoints (browsers cannot read CSS variables there; see the list in tokens.css).
import { readFileSync } from 'node:fs';

const FILES = ['src/css/styles.css', 'src/css/player.css', 'src/css/cart.css'];
const RAW = /(?<![\w-])-?\d*\.?\d+(px|rem|em|vh|vw|vmin|vmax|s|ms|deg)\b|#[0-9a-f]{3,8}\b|\b(rgba?|hsla?)\(/i;
const UNITLESS = /^(opacity|z-index|line-height|font-weight|aspect-ratio)$/;
const PROBES = [
  ['0px', false], ['1px', true], ['#fff', true], ['var(--a)', false], ['rgba(0,0,0,1)', true], ['50%', false],
];

function rawIn(prop, value) {
  if (prop.startsWith('--')) return false;
  const v = value.replace(/var\([^()]*(\([^()]*\))?[^()]*\)/g, '').replace(/url\([^)]*\)/g, '');
  const hit = v.match(RAW);
  if (hit && !/^-?0(px|rem|em|s|ms)?$/.test(hit[0])) return true;
  return UNITLESS.test(prop) && /^-?\d*\.?\d+$/.test(v.trim()) && !/^(0|1)$/.test(v.trim());
}

for (const [v, want] of PROBES) {
  if (rawIn('width', v) !== want) throw new Error(`self-check failed for ${v}`);
}

let problems = 0;
for (const file of FILES) {
  const css = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '));
  if (/:root\s*\{/.test(css)) {
    console.log(`${file}: defines :root tokens; tokens belong in src/css/tokens.css`);
    problems++;
  }
  css.split('\n').forEach((line, i) => {
    if (/@media[^{]*var\(/.test(line)) {
      console.log(`${file}:${i + 1}  media queries cannot read CSS variables; use the literal breakpoint from tokens.css`);
      problems++;
    }
    const m = line.match(/^\s*([a-z-]+)\s*:\s*(.+?);?\s*$/i);
    if (m && rawIn(m[1], m[2])) {
      console.log(`${file}:${i + 1}  ${line.trim()}`);
      problems++;
    }
  });
}
if (problems) {
  console.log(`\n${problems} hard-coded value(s). Add or reuse a token in src/css/tokens.css.`);
  process.exit(1);
}
console.log('check:tokens passed: component CSS uses tokens only.');
