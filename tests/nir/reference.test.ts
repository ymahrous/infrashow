/* Each part of the model against published reference data. Sources: tests/reference/SOURCES.md */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { curve, lam } from '../../lib/nir';
import { CMF, FAM, KS, RKS, rgbOf } from '../../lib/nir/materials';
import { HB, HBO, LIGHTS, silicon, water } from '../../lib/nir/optics';
import optics from '../reference/optics.json';
import skin from '../reference/skin.json';
import surfaces from '../reference/surfaces.json';

const at = (nm: number) => lam.indexOf(nm), off = (a: number, b: number) => Math.abs(a / b - 1), pct = (v: number) => `${(v * 100).toFixed(1)}%`;
const band = (from: number, to: number) => lam.filter(l => l >= from && l <= to);
const rms = (v: number[]) => Math.sqrt(v.reduce((s, x) => s + x * x, 0) / v.length), mean = (v: number[]) => v.reduce((s, x) => s + x, 0) / v.length;

test('sunlight follows ASTM G173 within 1%', t => {
  const flux = optics.sunIrradiance.map((v, i) => v * lam[i]), n = flux[at(700)], worst = Math.max(...lam.map((_, i) => off(LIGHTS.sun[i], flux[i] / n)));
  t.diagnostic(`largest difference ${pct(worst)}`); assert.ok(worst < .01);
});
test('water absorption, 700 to 1000 nm, is within 10% of a published measurement', t => {
  const worst = Math.max(...band(700, 1000).map(l => Math.min(off(water[at(l)], optics.waterSegelstein[at(l)]), off(water[at(l)], optics.waterHale[at(l)]))));
  t.diagnostic(`largest difference ${pct(worst)}`); assert.ok(worst < .1);
});
test('silicon absorption depth, 700 to 1050 nm, is within 10% of the reference', t => {
  const worst = Math.max(...band(700, 1050).map(l => off(silicon[at(l)], optics.siliconDepthUm[at(l)])));
  t.diagnostic(`largest difference ${pct(worst)}`); assert.ok(worst < .1);
});
test('haemoglobin extinction equals the published table', () => {
  for (const [nm, oxy, deoxy] of optics.haemoglobin) { assert.ok(off(HBO[at(nm)], oxy) < .005, `HbO2 at ${nm} nm`); assert.ok(off(HB[at(nm)], deoxy) < .005, `Hb at ${nm} nm`); }
});
test('colour matching follows CIE 1931 and white stays neutral', t => {
  let worst = 0; optics.cmf.forEach(([x, y, z], i) => [3.2406 * x - 1.5372 * y - .4986 * z, -.9689 * x + 1.8758 * y + .0415 * z, .0557 * x - .204 * y + 1.057 * z].forEach((v, c) => { worst = Math.max(worst, Math.abs(v - CMF[i][c])); }));
  t.diagnostic(`largest difference ${worst.toFixed(3)} on a peak of about 2`); assert.ok(worst < .06); for (const v of rgbOf(lam.map(() => 1))) assert.ok(Math.abs(v - 1) < 1e-9);
});
test('clear sky follows the Rayleigh law', t => {
  const slope = (v: number[]) => Math.log(v[at(850)] / v[at(550)]) / Math.log(850 / 550), clear = Math.min(...FAM.sky.map(f => slope(f.R)));
  t.diagnostic(`bluest modelled sky ${clear.toFixed(2)}, pure Rayleigh ${slope(optics.rayleigh).toFixed(2)}`); assert.ok(clear > -4.2 && clear < -3.2);
});
test('Kubelka-Munk conversion is reversible', () => { for (const R of [.02, .1, .35, .6, .9]) assert.ok(Math.abs(RKS(KS(R)) - R) < 1e-9); });

test('skin reflectance agrees with NIST measurements', t => {
  const errors = skin.paired.flatMap(p => { const like = FAM.skin.filter(f => Math.abs(f.R[at(550)] - p.nm550) < .025); assert.ok(like.length, `no modelled skin near ${p.nm550}`);
    return [mean(like.map(f => f.R[at(850)])) - p.nm850, mean(like.map(f => f.R[at(940)])) - p.nm940]; });
  t.diagnostic(`850 and 940 nm predicted from 550 nm: typical error ${rms(errors).toFixed(3)}, largest ${Math.max(...errors.map(Math.abs)).toFixed(3)}`); assert.ok(rms(errors) < .03); assert.ok(Math.max(...errors.map(Math.abs)) < .05);
  assert.equal(skin.at850.length, 100); const model = FAM.skin.map(f => f.R[at(850)]); assert.ok(Math.min(...model) < Math.min(...skin.at850) && Math.max(...model) > Math.max(...skin.at850) - .03, 'modelled skin must span the measured range');
});
test('leaves not used for tuning are predicted from their colour alone', t => {
  const plateau: number[] = [], rise: number[] = [], edge: number[] = [];
  for (const leaf of surfaces.leaves.filter(l => !l.fit)) { const q = curve('foliage', ...rgbOf(leaf.R) as [number, number, number]);
    for (const l of band(750, 1000)) plateau.push(q[at(l)] / leaf.R[at(l)] - 1); for (const l of band(710, 740)) rise.push(q[at(l)] / leaf.R[at(l)] - 1);
    const steep = (R: number[]) => band(680, 760).reduce((b, l) => R[at(l) + 1] - R[at(l) - 1] > R[at(b) + 1] - R[at(b) - 1] ? l : b, 680); edge.push(Math.abs(steep(q) - steep(leaf.R))); }
  t.diagnostic(`750 to 1000 nm: typical error ${pct(rms(plateau))}, largest ${pct(Math.max(...plateau.map(Math.abs)))}; 710 to 740 nm: typical error ${pct(rms(rise))}; red edge off by at most ${Math.max(...edge)} nm`);
  assert.ok(rms(plateau) < .26 && Math.max(...plateau.map(Math.abs)) < .45); assert.ok(rms(rise) < .2); assert.ok(Math.max(...edge) <= 20);
});
test('soil keeps rising into the near-infrared', t => {
  const q = curve('stone', ...rgbOf(surfaces.soilDry) as [number, number, number]), worst = Math.max(...band(700, 1000).map(l => off(q[at(l)], surfaces.soilDry[at(l)])));
  t.diagnostic(`dry soil: largest difference ${pct(worst)}`); assert.ok(worst < .15);
});
