import Link from 'next/link';
import { pick } from '@/lib/faq';
import { FAQ, GUIDE, SCIENCE, SUMMARY } from '@/lib/site';

const LOOKS = [['Leaves and grass', 'Bright, often near white', 'Chlorophyll hardly absorbs near-infrared, so it scatters back out'], ['Blue sky', 'Dark', 'Air scatters far less light at longer wavelengths'], ['Clouds', 'Bright', 'Droplets scatter all these wavelengths about equally'], ['Water', 'Dark', 'Water absorbs more light past visible red'], ['Skin', 'Pale and smooth', 'Melanin and blood absorb less, and light spreads further under the surface'], ['Dyed black cloth', 'Often grey or pale', 'Many dyes stop absorbing past visible red']];
const WAYS = [['Records real infrared light', 'No, it estimates', 'No', 'Yes'], ['Works on photos you already have', 'Yes', 'Yes', 'No'], ['Treats leaves, sky and skin differently', 'Yes', 'No', 'Yes'], ['Choice of wavelength', '700 to 1,000 nm', 'None', 'By changing the filter'], ['Extra equipment', 'None', 'None', 'Converted camera or filter']];

export default function HomeGuide() {
  return (
    <div className="doc">
      <section className="wrap"><h2>What is Infrashow?</h2><p>{SUMMARY}</p>
        <p>Photographers use it to preview an infrared look, and people who work with cameras use it to picture how a scene might appear under an 850 or 940 nm lamp. <Link href={SCIENCE.path}>See how the simulation works</Link>.</p></section>
      <section className="band"><div className="wrap"><h2>How do I turn a photo into near-infrared?</h2>
        <ol className="steps"><li><h3>Open a photo</h3><p>Choose, drop or paste one photo, or up to 60.</p></li><li><h3>Pick a camera</h3><p>Start with IR photography, infrared film, machine vision or night security.</p></li><li><h3>Check the materials</h3><p>Correct any area that was guessed wrongly by tapping it.</p></li><li><h3>Save the result</h3><p>Download one image, or the whole batch as a ZIP.</p></li></ol></div></section>
      <section className="wrap"><h2>What changes in a near-infrared photo?</h2><p>Brightness depends on the material, not on the colour we see. That is why green leaves can turn almost white while blue sky goes dark.</p>
        <table className="stack"><thead><tr><th>Surface</th><th>In near-infrared</th><th>Why</th></tr></thead><tbody>{LOOKS.map(r => <tr key={r[0]}><th scope="row">{r[0]}</th><td data-l="Looks">{r[1]}</td><td data-l="Why">{r[2]}</td></tr>)}</tbody></table>
        <p><Link href={GUIDE.path}>Read the guide to near-infrared photography</Link>.</p></section>
      <section className="band"><div className="wrap"><h2>Simulator, black and white filter or infrared camera?</h2><p>Only an infrared camera records real near-infrared light. A simulator is the closer estimate when all you have is a colour photo.</p>
        <table className="stack four"><thead><tr><th></th><th>Infrashow</th><th>Black and white filter</th><th>Infrared camera</th></tr></thead><tbody>{WAYS.map(r => <tr key={r[0]}><th scope="row">{r[0]}</th><td data-l="Infrashow">{r[1]}</td><td data-l="Filter">{r[2]}</td><td data-l="Camera">{r[3]}</td></tr>)}</tbody></table></div></section>
      <section className="wrap"><h2>Common questions</h2><div className="qa">{pick('Are my photos', 'How accurate', 'Should I choose', 'What is the difference').map(x => <div key={x.q}><h3>{x.q}</h3><p>{x.a}</p></div>)}</div><p><Link href={FAQ.path}>See all questions and answers</Link>.</p></section>
    </div>
  );
}
