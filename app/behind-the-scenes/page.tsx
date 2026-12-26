import Link from 'next/link';
import Explorer from '@/components/Explorer';
import JsonLd from '@/components/JsonLd';
import Sources, { Updated } from '@/components/Sources';
import { lam } from '@/lib/nir';
import { SENSORS } from '@/lib/nir/optics';
import { PRIVACY, SCIENCE, pageGraph, pageMetadata } from '@/lib/site';
import { SOURCES } from '@/lib/sources';

export const metadata = pageMetadata(SCIENCE, true);

const STEPS: [string, string][] = [
  ['Linearise', 'Display encoding is removed, so pixel values are proportional to light.'],
  ['Find materials', 'The photo is reduced to 480 px and divided into roughly 150 areas of similar colour. Colour, texture and position give each a likely material, and a guided filter aligns the map with real edges.'],
  ['Rebuild spectra', 'A material model extends each pixel from three colour values to reflectance from 400 to 1,050 nm in 10 nm steps. What the model cannot explain as colour is kept as shading.'],
  ['Apply light, filter and sensor', 'Reflectance is weighted by the light source, the filter transmission and the quantum efficiency of silicon, then summed into one signal.'],
  ['Form the image', 'Lens blur, charge spreading, vignetting, highlight glow, photon noise, read noise, fixed-pattern noise and a tone curve turn the signal into a photograph.']
];
const MODELS: [string, string, string][] = [
  ['Leaves and grass', 'Chlorophyll and carotenoid absorption over a strongly scattering leaf, with light filling in between leaves', 'Bright, often near white'],
  ['Skin', 'Two layers: melanin above a dermis that scatters light and contains blood and water', 'Smooth and pale, with smaller differences between skin tones'],
  ['Sky and cloud', 'Rayleigh scattering, falling with about the fourth power of wavelength, plus haze and cloud', 'Dark blue sky, bright cloud'],
  ['Water', 'Surface reflection plus light absorbed on its way through the water', 'Dark'],
  ['Dyed fabric', 'Kubelka–Munk mixing, with dye absorption fading past about 725 nm', 'Dark cloth turns grey or pale'],
  ['Paint and plastic', 'Kubelka–Munk mixing, where the dark part is treated mostly as carbon pigment', 'Bright colours pale, black stays dark'],
  ['Hair and fur', 'Melanin absorption that weakens steadily with wavelength', 'Lighter than in colour'],
  ['Stone, soil, brick', 'Iron oxide absorption below about 600 nm, then a slow rise for warm-coloured soil and brick', 'Similar to the red channel or brighter'],
  ['Wood and dry plants', 'Lignin and tannin absorption that decays with wavelength', 'Pale'],
  ['Asphalt, metal, glass', 'Nearly flat response, with some extra absorption in glass', 'Little change']
];
const CHECKS: [string, string, string][] = [
  ['Sunlight', 'ASTM G173 solar spectrum', '1%'], ['Water absorption', 'Segelstein 1981, Hale and Querry 1973', '10%'], ['Silicon absorption depth', 'Schinke and others 2015', '10%'],
  ['Skin', 'NIST measurements of human skin', '0.05 reflectance, on four people'], ['Leaves', 'PROSPECT-D leaf model, leaves not used for tuning', '26% on average, 750 to 1,000 nm'], ['Dry soil', 'Measured spectrum, also used for tuning', '15%']
];
const at = (s: 'standard' | 'enhanced', nm: number) => `${Math.round(SENSORS[s][lam.indexOf(nm)] * 100)}%`;
const CONTENTS = [['pipeline', 'Pipeline'], ['try', 'Try it'], ['materials', 'Materials'], ['camera', 'Camera model'], ['checks', 'Checks'], ['limits', 'Limits'], ['privacy', 'Privacy']];

export default function Page() {
  return (
    <article className="doc">
      <div className="wrap title"><h1>Behind the scenes</h1><p className="lead">The simulator estimates what each surface in a colour photo is made of, works out how that material reflects near-infrared light, and then photographs it with a modelled silicon camera.</p><Updated /></div>
      <nav className="wrap toc" aria-label="On this page">{CONTENTS.map(([id, t]) => <a key={id} href={`#${id}`}>{t}</a>)}</nav>

      <section className="wrap" id="pipeline"><h2>From colour photo to near-infrared frame</h2>
        <p>Near-infrared, or NIR, is the light just past red, from about 700 to 1,000 nm. People cannot see it, but the silicon in ordinary cameras can. A colour camera blocks it, so the simulator has to infer it.</p>
        <ol className="steps">{STEPS.map(([t, d]) => <li key={t}><h3>{t}</h3><p>{d}</p></li>)}</ol></section>

      <section className="band" id="try"><div className="wrap"><h2>Leaves brighten while water goes dark</h2><p>These surfaces run through the same code as your photos. Move the filter to see how the camera&apos;s reading changes.</p><Explorer /></div></section>

      <section className="wrap" id="materials"><h2>How each material is modelled</h2>
        <p>Colour alone cannot tell two materials apart in NIR. A green leaf and green paint may match in a photo and differ several times over in infrared, which is why the material map matters more than any other step.</p>
        <table className="stack"><thead><tr><th>Material</th><th>Model</th><th>Usual look in NIR</th></tr></thead><tbody>{MODELS.map(r => <tr key={r[0]}><th scope="row">{r[0]}</th><td data-l="Model">{r[1]}</td><td data-l="In NIR">{r[2]}</td></tr>)}</tbody></table></section>

      <section className="band" id="camera"><div className="wrap"><h2>The camera model</h2>
        <div className="two"><div><h3>Signal</h3><p className="eq">S = Σ R(λ) E(λ) F(λ) Q(λ) ÷ Σ E(λ) F(λ) Q(λ)</p>
          <p>R is reflectance, E the light source, F the filter and Q the quantum efficiency: the share of arriving photons the sensor records. Dividing by the same sum without R makes a white surface read 1.</p>
          <h3>Dyes and pigments</h3><p className="eq">K/S = (1 − R)² ÷ 2R</p><p>Kubelka–Munk theory converts visible reflectance into a ratio of absorption to scattering. Past the red, the absorption fades as the colourant would, and the ratio is converted back into reflectance.</p></div>
        <div><h3>Noise</h3><p>Photons arrive at random, so noise grows with the square root of the signal. The default exposure records about 10,500 electrons for white at 35% quantum efficiency. Weaker light or a less sensitive wavelength records fewer, which makes the frame grainier.</p>
          <h3>Sharpness</h3><p>Longer wavelengths travel deeper into silicon before they are absorbed, so charge can drift into neighbouring pixels. The model adds a little blur as wavelength rises.</p>
          <div className="scroll" role="region" aria-label="Modelled quantum efficiency" tabIndex={0}><table className="qe"><caption>Modelled quantum efficiency</caption><thead><tr><th>Sensor</th><th>700 nm</th><th>850 nm</th><th>940 nm</th></tr></thead><tbody>{([['Standard', 'standard'], ['NIR-enhanced', 'enhanced']] as const).map(([t, k]) => <tr key={k}><th scope="row">{t}</th>{[700, 850, 940].map(n => <td key={n}>{at(k, n)}</td>)}</tr>)}</tbody></table></div>
          <p className="dim">Representative curves, not those of a specific product.</p></div></div></div></section>

      <section className="wrap" id="checks"><h2>How the model is checked</h2>
        <p>No single official standard exists for simulating NIR photos. Instead, automatic tests compare each part with the published reference for that part, and a new version is not published if one fails.</p>
        <table className="stack"><thead><tr><th>Part</th><th>Reference</th><th>Largest difference allowed</th></tr></thead><tbody>{CHECKS.map(r => <tr key={r[0]}><th scope="row">{r[0]}</th><td data-l="Reference">{r[1]}</td><td data-l="Allowed">{r[2]}</td></tr>)}</tbody></table>
        <p>Leaves are the least certain of these: brightness is typically within about a quarter of the reference. Paint, fabric, hair, wood, metal and glass follow general theory and have no reference test yet.</p></section>

      <section className="wrap" id="limits"><h2>Where it stops being reliable</h2>
        <ul className="points">
          <li><strong>It is an estimate.</strong> A colour photo holds no infrared data. Two black shirts can look alike here and differ in real NIR.</li>
          <li><strong>Whole photos have not been validated.</strong> The optical data and several materials are checked against published measurements, but results have not been compared with real NIR photos of the same scenes.</li>
          <li><strong>The material guess can be wrong.</strong> Hair, fabric, wood, metal and glass are never detected automatically and need labelling with Fix areas.</li>
          <li><strong>It cannot reveal hidden things.</strong> Veins, ink under paint and objects behind fabric are not in the photo. Do not use it for medical, forensic, security or crop decisions.</li>
          <li><strong>Shadows do not move.</strong> LED settings change the light&apos;s colour and falloff, while the original shadows remain.</li>
        </ul></section>

      <section className="band" id="privacy"><div className="wrap"><h2>Your photos stay on your device</h2>
        <p>All processing happens in this page. Photos are not uploaded, and there are no accounts, cookies or advertising. Visits and loading times are measured without identifying anyone. Your browser keeps your settings and, only if you agree, a small history of previews and counts. The <Link href={PRIVACY.path}>privacy policy</Link> has the details.</p>
        <p><Link className="file main" href="/">Open the simulator</Link></p></div></section>
      <Sources list={[SOURCES.sun, SOURCES.skin, SOURCES.blood, SOURCES.nasa]} />
      <JsonLd graph={pageGraph(SCIENCE, 'TechArticle', { citation: [SOURCES.sun.url, SOURCES.skin.url, SOURCES.blood.url] })} />
    </article>
  );
}
