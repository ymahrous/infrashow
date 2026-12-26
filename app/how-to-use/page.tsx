import Link from 'next/link';
import fix from '@/app/images/guide-fix.jpg';
import looks from '@/app/images/guide-looks.jpg';
import open from '@/app/images/guide-open.jpg';
import save from '@/app/images/guide-save.jpg';
import JsonLd from '@/components/JsonLd';
import { Updated } from '@/components/Sources';
import { FAQ, GUIDE, HOME, HOWTO, pageGraph, pageMetadata } from '@/lib/site';

export const metadata = pageMetadata(HOWTO, true);
const STEPS = [
  { t: 'Open a photo', p: ['Press Open a photo and choose one from your phone or computer. No photo handy? Press Try the sample.', 'Outdoor pictures with trees, sky or water work best. The photo stays on your device.'], img: open, alt: 'The welcome screen with the Open a photo and Try the sample buttons' },
  { t: 'Pick a look', p: ['Choose one of four looks. Classic infrared is the best place to start.', 'Drag the line across the picture to compare it with your original.'], img: looks, alt: 'A photo split into original and infrared, beside the four looks' },
  { t: 'Fix anything that looks wrong', p: ['The app guesses what each area is made of, and it can be wrong. A dark tree or a glowing wall is a sign of that.', 'Press Fix areas, choose what the area really is, then tap it. Undo takes back a mistake.'], img: fix, alt: 'The Fix areas view, with each area coloured by material and a list of materials below' },
  { t: 'Save your picture', p: ['Press Save photo. With several photos open, Save all puts them in one ZIP file.', 'Saving options lets you change the size, or save the original and infrared together.'], img: save, alt: 'The saving options, with choices for what to save, file type and size' }
];
const WORDS = [['Near-infrared', 'Light just past red. Our eyes cannot see it, but many cameras can.'], ['Wavelength', 'A way to tell one kind of light from another, measured in nanometres (nm). Red is about 650 nm, and near-infrared starts at about 700 nm.'], ['Filter', 'A piece of glass that lets some light through and stops the rest. Here it is simulated.'], ['Grain', 'Fine speckles in a picture. Cameras show more of it when there is little light.'], ['Simulation', 'A picture worked out by calculation. It shows how infrared would probably look, not what a real camera recorded.'], ['ZIP file', 'One file that holds many. Double-click it on a computer, or tap it on a phone, to open it.']];

export default function Page() {
  return (
    <article className="doc">
      <div className="wrap title"><h1>How to use InfraShow</h1><p className="lead">You need no camera knowledge. Open a photo, pick a look, fix anything that seems off and save the picture. It takes about a minute.</p><Updated /></div>
      <section className="wrap"><ol className="walk">{STEPS.map(s => <li key={s.t}><div className="txt"><h2>{s.t}</h2>{s.p.map(x => <p key={x}>{x}</p>)}</div><img src={s.img.src} width={s.img.width} height={s.img.height} alt={s.alt} loading="lazy" /></li>)}</ol>
        <p><Link className="file main" href={HOME.path}>Open the simulator</Link></p></section>
      <section className="band"><div className="wrap"><h2>Which look should I choose?</h2><ul className="points">
        <li><strong>Classic infrared</strong> gives white leaves and a dark sky. Choose it for gardens, parks and landscapes.</li>
        <li><strong>Dreamy film</strong> adds a soft glow and grain, like old infrared film.</li>
        <li><strong>Crisp detail</strong> is plain and sharp, like the cameras used in factories.</li>
        <li><strong>Night camera</strong> is dark and grainy, like security footage.</li></ul></div></section>
      <section className="wrap"><h2>Words you may meet</h2><dl className="words">{WORDS.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl></section>
      <section className="band"><div className="wrap"><h2>What if something goes wrong?</h2><ul className="points">
        <li><strong>My photo will not open.</strong> Try a JPEG, PNG or WebP. Some phone formats, such as HEIC, open only in certain browsers.</li>
        <li><strong>The page seems stuck.</strong> Large photos take a few seconds, and saving takes longest. Pick a smaller size under Saving options if it is too slow.</li>
        <li><strong>The result looks grey and flat.</strong> Indoor scenes change little. Try a photo with leaves or blue sky.</li>
        <li><strong>I changed too much.</strong> Pick a look again and every setting goes back to normal.</li></ul>
        <p>Still curious? See the <Link href={FAQ.path}>questions and answers</Link>, or read <Link href={GUIDE.path}>what near-infrared photography is</Link>.</p></div></section>
      <JsonLd graph={pageGraph(HOWTO, 'Article')} />
    </article>
  );
}
