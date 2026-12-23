import Link from 'next/link';
import JsonLd from '@/components/JsonLd';
import Sources, { Updated } from '@/components/Sources';
import { FAQ, GUIDE, HOME, SCIENCE, pageGraph, pageMetadata } from '@/lib/site';
import { SOURCES } from '@/lib/sources';

export const metadata = pageMetadata(GUIDE, true);
const FILTERS = [['700 to 720 nm', 'Bright leaves, with a trace of visible red', 'Classic infrared landscapes'], ['830 to 850 nm', 'Strong contrast and no visible colour', 'Black and white work, machine vision'], ['940 nm', 'Softer and noisier, with darker water', 'Night cameras whose lamps should not be seen']];
const KINDS = [['What it records', 'Reflected light', 'Heat given off by objects'], ['Wavelengths', 'About 700 to 1,000 nm', 'About 8,000 to 14,000 nm'], ['Needs a light source', 'Yes: the sun, a bulb or an infrared lamp', 'No'], ['Sensor', 'Ordinary silicon', 'Specialised thermal detector'], ['Shows temperature', 'No', 'Yes, when calibrated']];
const CONTENTS = [['what', 'What it is'], ['leaves', 'White leaves'], ['surfaces', 'Sky, water and skin'], ['filters', 'Filters'], ['thermal', 'NIR and thermal'], ['how', 'How to try it'], ['sources', 'Sources']];

export default function Page() {
  return (
    <article className="doc">
      <div className="wrap title"><h1>Near-infrared photography explained</h1><p className="lead">Near-infrared photography records light just past visible red, from about 700 to 1,000 nm. Leaves turn bright, blue skies go dark and skin looks smooth, because materials reflect this light differently from the colours we see.</p><Updated /></div>
      <nav className="wrap toc" aria-label="On this page">{CONTENTS.map(([id, t]) => <a key={id} href={`#${id}`}>{t}</a>)}</nav>
      <section className="wrap" id="what"><h2>What is near-infrared photography?</h2><p>Near-infrared photography uses film or a sensor that responds to invisible light next to red, usually with a filter that blocks visible light. The silicon in most digital cameras already detects it, but a filter in front of the sensor normally keeps it out. Photographers either remove that filter or add one that lets only infrared through.</p></section>
      <section className="band" id="leaves"><div className="wrap"><h2>Why do leaves turn white in infrared?</h2><p>Chlorophyll absorbs red and blue light to power photosynthesis, but it hardly absorbs near-infrared. That light scatters inside the leaf instead, and much of it comes back out. In a photo, foliage can look as bright as snow.</p><p>This is called the Wood effect, after the physicist Robert W. Wood, who published early infrared landscapes in 1910. Scientists use the same contrast between red and near-infrared to map plant health from satellites.</p></div></section>
      <section className="wrap" id="surfaces"><h2>What happens to sky, water and skin?</h2><ul className="points">
        <li><strong>Blue sky goes dark.</strong> Air scatters short wavelengths far more than long ones, so little near-infrared arrives from a clear sky. Clouds stay bright.</li>
        <li><strong>Water goes dark.</strong> It absorbs more light as the wavelength grows, although reflections and foam still show.</li>
        <li><strong>Skin looks pale and smooth.</strong> Melanin and blood absorb less near-infrared, and the light spreads further beneath the surface.</li>
        <li><strong>Black cloth may turn grey.</strong> Many dyes stop absorbing past red. Carbon-based black, as in asphalt or some inks, stays dark.</li></ul></section>
      <section className="band" id="filters"><div className="wrap"><h2>Which infrared filter should I choose?</h2><p>Start with 720 nm for landscapes. Move to 850 nm for cleaner black and white, and use 940 nm when you want the look of a night camera. Silicon sensors record less light as the wavelength rises, so images get noisier.</p>
        <table className="stack"><thead><tr><th>Filter</th><th>Look</th><th>Typical use</th></tr></thead><tbody>{FILTERS.map(r => <tr key={r[0]}><th scope="row">{r[0]}</th><td data-l="Look">{r[1]}</td><td data-l="Use">{r[2]}</td></tr>)}</tbody></table></div></section>
      <section className="wrap" id="thermal"><h2>Is near-infrared the same as thermal imaging?</h2><p>No. Near-infrared cameras photograph reflected light, much as an ordinary camera does. Thermal cameras detect heat that objects give off, at wavelengths about ten times longer.</p>
        <table className="stack"><thead><tr><th></th><th>Near-infrared</th><th>Thermal</th></tr></thead><tbody>{KINDS.map(r => <tr key={r[0]}><th scope="row">{r[0]}</th><td data-l="Near-infrared">{r[1]}</td><td data-l="Thermal">{r[2]}</td></tr>)}</tbody></table></section>
      <section className="band" id="how"><div className="wrap"><h2>How can I try near-infrared photography?</h2><ul className="points"><li><strong>Simulate it.</strong> <Link href={HOME.path}>Infrashow</Link> estimates the look from a colour photo you already have. It is quick, but it is not real infrared data.</li><li><strong>Add a filter.</strong> An infrared filter on an ordinary camera works, usually with a tripod and long exposures.</li><li><strong>Convert a camera.</strong> A specialist can replace the filter over the sensor. Exposures are then normal, but the camera no longer takes ordinary colour photos.</li></ul>
        <p>To see how each material is modelled, read <Link href={SCIENCE.path}>how the simulation works</Link>. For quick answers, see the <Link href={FAQ.path}>questions and answers</Link>.</p></div></section>
      <Sources list={[SOURCES.nasa, SOURCES.ndvi, SOURCES.wood]} />
      <JsonLd graph={pageGraph(GUIDE, 'Article', { citation: [SOURCES.nasa.url, SOURCES.ndvi.url, SOURCES.wood.url] })} />
    </article>
  );
}
