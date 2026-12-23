import { gauss, knots, lam } from './math';
import type { Light, Params, Sensor, System } from './types';

/* ---- optical constants ---- */
// Haemoglobin molar extinction (Prahl tabulation), cm-1/M, 400-1000 nm in 10 nm steps
export const HBO = [266232,466840,480360,246072,102580,62816,44480,33209,26629,23684,20932,20035,24202,39956,53236,43016,32613,44496,50104,14400,3200,1506,942,610,442,368,319,294,277,276,290,314,348,390,446,518,586,650,710,756,816,864,916,974,1022,1058,1092,1128,1154,1178,1198,1214,1224,1222,1214,1204,1186,1162,1128,1080,1024];
export const HB = [223296,303956,407560,528600,413280,103292,23388,16156,14550,16684,20862,25773,31589,39036,46592,53412,53788,45072,37020,28324,14677,9443,6509,5148,4345,3750,3226,2795,2407,2051,1794,1540,1325,1102,1115,1405,1548,1311,1075,890,761,717,693,693,692,691,694,705,726,743,761,774,777,763,693,602,525,429,359,283,206];
export const blood = lam.map((_, i) => { const j = Math.min(i, 60); return 2.303 * 150 / 64500 * (.75 * HBO[j] + .25 * HB[j]); }); // cm-1
export const water = knots([[400,.0001],[550,.0006],[600,.0022],[650,.0034],[700,.006],[740,.025],[760,.026],[800,.02],[820,.026],[850,.043],[900,.068],[920,.11],[940,.28],[970,.45],[1000,.36],[1050,.15]]); // cm-1
export const silicon = knots([[400,.1],[500,.9],[600,2.4],[700,5.3],[800,12],[850,19],[900,33],[940,55],[1000,156],[1050,600]]); // 1/e depth, um

export const SENSORS: Record<Sensor, number[]> = {
  standard: knots([[400,.45],[500,.65],[550,.68],[600,.65],[700,.5],[750,.42],[800,.33],[850,.24],[900,.16],[940,.1],[1000,.05],[1050,.015]]),
  enhanced: knots([[400,.5],[500,.72],[600,.74],[700,.66],[750,.6],[800,.5],[850,.4],[900,.32],[940,.25],[1000,.11],[1050,.035]])
};
export const planck = (T: number) => { const f = (l: number) => l ** -5 / (Math.exp(1.4388e7 / (l * T)) - 1) * l; const n = f(700); return lam.map(l => f(l) / n); };
export const atmos = lam.map(l => 1 - .35 * gauss(l, 762, 6) - .12 * gauss(l, 725, 10) - .14 * gauss(l, 820, 10) - .5 * gauss(l, 940, 16));
export const LIGHTS: Record<Light, number[]> = {
  sun: planck(5778).map((v, i) => v * atmos[i]), tungsten: planck(2856),
  led850: lam.map(l => gauss(l, 850, 15)), led940: lam.map(l => gauss(l, 942, 20))
};
export function system(p: Params): System { // photon flux x filter x quantum efficiency
  const E = LIGHTS[p.light], Q = SENSORS[p.sensor];
  const F = lam.map(l => p.filter === 'long' ? .95 / (1 + Math.exp(-(l - p.nm) / 5)) : .92 * Math.exp(-(((l - p.nm) / (p.width / 2)) ** 4) * .693));
  const w = lam.map((_, i) => E[i] * F[i] * Q[i]); let s = 0, d = 0, q = 0, ef = 0;
  w.forEach((v, i) => { s += v; d += v * silicon[i]; q += v; ef += E[i] * F[i]; });
  return {w: w.map(v => v / (s || 1)), F, Q, E, total: s, qe: q / (ef || 1), depth: d / (s || 1)};
}
