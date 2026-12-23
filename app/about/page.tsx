import Link from 'next/link';
import JsonLd from '@/components/JsonLd';
import { Updated } from '@/components/Sources';
import { ABOUT, AUTHOR, HOME, SCIENCE, SUMMARY, UPDATED, absolute, pageGraph, pageMetadata } from '@/lib/site';

export const metadata = pageMetadata(ABOUT);
export default function Page() {
  return (
    <article className="doc">
      <div className="wrap title"><h1>About Infrashow</h1><p className="lead">{SUMMARY}</p><Updated /></div>
      <section className="wrap"><h2>Who makes it?</h2><p>Infrashow is made by {AUTHOR}.</p></section>
      <section className="band"><div className="wrap"><h2>What is it for?</h2><p>It shows how a scene could look past visible red without buying or converting a camera. It suits photographers exploring an infrared style, students learning how materials reflect light, and people picturing a scene under near-infrared lighting.</p>
        <p>It is not a measuring instrument. Do not use it for medical, forensic, security or crop decisions.</p></div></section>
      <section className="wrap"><h2>How are its claims checked?</h2><p>Automatic tests compare the model for sunlight, water, silicon, skin, leaves and soil with published reference data. A new version is not published if one of them fails. Whole images have not been compared with real near-infrared photos, and the site says so wherever accuracy comes up. <Link href={`${SCIENCE.path}#checks`}>See the references and test limits</Link>.</p></section>
      <section className="band"><div className="wrap"><h2>What happens to my photos?</h2><p>They stay on your device. The app has no accounts, trackers, advertising or outside services, and it never uploads a photo. Your browser keeps settings, small previews and usage counts, which you can clear on the <Link href="/history">History page</Link>.</p></div></section>
      <section className="wrap"><h2>How do I cite Infrashow?</h2><p className="cite">{AUTHOR}. Infrashow: near-infrared photo simulator. {UPDATED.slice(0, 4)}.{absolute('/') ? ` ${absolute('/')}` : ''}</p><p>When you publish an image, please label it as simulated near-infrared.</p>
        <p><Link className="file main" href={HOME.path}>Open the simulator</Link></p></section>
      <JsonLd graph={pageGraph(ABOUT, 'AboutPage')} />
    </article>
  );
}
