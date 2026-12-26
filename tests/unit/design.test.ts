/* The colour system: readable in both themes, and one hue family so any two colours go together. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const css = readFileSync('app/globals.css', 'utf8'), tokens = Object.fromEntries([...css.matchAll(/--(\w+):light-dark\((#[0-9a-f]{6}),(#[0-9a-f]{6})\)/g)].map(m => [m[1], [m[2], m[3]]]));
const rgb = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), light = (h: string) => { const [r, g, b] = rgb(h).map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
const contrast = (a: string, b: string) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
const hue = (h: string) => { const [r, g, b] = rgb(h), mx = Math.max(r, g, b), d = mx - Math.min(r, g, b); return d < .012 ? null : (((mx === r ? (g - b) / d : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60) + 360) % 360; };

test('every colour exists in a light and a dark version', () => { for (const t of ['bg', 'soft', 'tint', 'ink', 'dim', 'line', 'edge', 'accent', 'on']) assert.equal(tokens[t]?.length, 2, t); });
test('text reaches WCAG AA contrast on every background, in both themes', () => {
  for (const theme of [0, 1]) { for (const text of ['ink', 'dim', 'accent']) for (const back of ['bg', 'soft', 'tint']) { const c = contrast(tokens[text][theme], tokens[back][theme]); assert.ok(c >= 4.5, `${text} on ${back}, ${theme ? 'dark' : 'light'}: ${c.toFixed(2)}`); }
    assert.ok(contrast(tokens.on[theme], tokens.accent[theme]) >= 4.5); assert.ok(contrast(tokens.edge[theme], tokens.bg[theme]) >= 3, 'control outlines need 3:1'); }
});
test('all colours belong to one hue family', () => {
  const base = hue(tokens.accent[0])!; for (const [name, pair] of Object.entries(tokens)) for (const h of pair) { const x = hue(h); if (x === null) continue; const gap = Math.min(Math.abs(x - base), 360 - Math.abs(x - base)); assert.ok(gap <= 25, `${name} ${h} is ${gap.toFixed(0)} degrees away`); }
});
test('styles use the tokens instead of colours of their own', () => {
  const own = [...css.slice(css.indexOf('*{box-sizing')).matchAll(/#[0-9a-f]{3,8}\b/gi)].map(m => m[0].toLowerCase()), allowed = /^#(fff|0007|1a1218|24141d([0-9a-f]{2})?)$/; assert.deepEqual(own.filter(c => !allowed.test(c)), []);
  assert.doesNotMatch(css, /font(-size)?:[^;}]*\d+px/, 'text sizes must be in rem');
});
