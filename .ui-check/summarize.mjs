import { readFileSync } from 'node:fs';

const { results, consoleErrors } = JSON.parse(readFileSync(new URL('./results.json', import.meta.url)));

console.log('--- horizontal page overflow / drawer ---');
for (const r of results) {
  if (r.overflowPx > 0) console.log(`OVERFLOW ${r.page} @${r.width}: ${r.overflowPx}px`);
  if (r.escaping && r.escaping.length) console.log(`ESCAPING ${r.page} @${r.width}:`, r.escaping.join(' | '));
  if (r.drawerStillVisible !== undefined) console.log(`drawer after select @${r.width}: visible=${r.drawerStillVisible}`);
}

console.log('\n--- axe violations (WCAG 2.0/2.1 A + AA) ---');
const byRule = new Map();
for (const r of results) {
  for (const v of r.axe || []) {
    const key = v.id;
    if (!byRule.has(key)) byRule.set(key, { impact: v.impact, help: v.help, where: new Set(), sample: v.sample[0] });
    byRule.get(key).where.add(`${r.page}@${r.width}`);
  }
}
if (byRule.size === 0) console.log('none');
for (const [id, v] of byRule) {
  console.log(`${id} [${v.impact}] ${v.help}\n   e.g. ${v.sample}\n   in ${v.where.size} checks: ${[...v.where].slice(0, 6).join(', ')}${v.where.size > 6 ? ', ...' : ''}`);
}

console.log('\n--- contrast detail (unique) ---');
const seen = new Set();
for (const r of results) {
  for (const v of r.axe || []) {
    for (const d of v.detail || []) {
      const k = `${r.page}: ${d}`;
      if (!seen.has(k.replace(/\d+px/g, ''))) { seen.add(k.replace(/\d+px/g, '')); console.log(`@${r.width} ${k}`); }
    }
  }
}

console.log('\n--- console errors ---');
const uniq = [...new Set(consoleErrors.map((e) => e.replace(/^\[\d+\] /, '')))];
console.log(uniq.length ? uniq.join('\n') : 'none');
