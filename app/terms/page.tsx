import Link from 'next/link';
import JsonLd from '@/components/JsonLd';
import { Updated } from '@/components/Sources';
import { LEGAL_UPDATED, OWNER, PRIVACY, TERMS, pageGraph, pageMetadata } from '@/lib/site';
import { ISSUES } from '@/lib/sources';

export const metadata = pageMetadata(TERMS);
export default function Page() {
  return (
    <article className="doc">
      <div className="wrap title"><h1>Terms and conditions</h1><p className="lead">These terms are between you and {OWNER}, which owns and runs this site. By using the site you accept them. If you do not agree, please do not use it.</p><Updated date={LEGAL_UPDATED} /></div>
      <div className="wrap"><div className="legal">
        <section><h2>Your pictures</h2><p>Your photos and the pictures you make from them stay yours, for private or commercial use. Use only photos you are allowed to use, and respect the privacy and rights of the people in them.</p></section>
        <section><h2>Fair use of the site</h2><p>Use the site lawfully, and do not try to damage it or disrupt it for others.</p></section>
        <section><h2>Results are estimates</h2><p>The site calculates how a scene might look in near-infrared. The result is not a measurement or evidence. Do not use it for medical, forensic, security, safety or crop decisions, and do not present it as a real infrared photo.</p></section>
        <section><h2>What belongs to {OWNER}</h2><p>The name, design, text and code belong to {OWNER}. All rights are reserved, except for the bundled fonts, which keep their own open licences.</p></section>
        <section><h2>No guarantee</h2><p>The site is provided free and as it is. As far as the law allows, {OWNER} gives no guarantee that it is accurate, always available or free of errors. It may be changed or closed at any time.</p></section>
        <section><h2>Liability</h2><p>As far as the law allows, {OWNER} is not liable for loss that results from using the site or relying on its results. Nothing in these terms limits liability that cannot be limited by law, such as for intent, fraud, or death or injury caused by negligence.</p></section>
        <section><h2>Your legal rights</h2><p>These terms do not take away any right that the law of the country where you live gives you as a consumer. If one part of them is not valid, the rest still applies.</p></section>
        <section><h2>Changes and contact</h2><p>If these terms change, the new version and its date appear here and apply from then on. See also the <Link href={PRIVACY.path}>privacy policy</Link>. For questions, <a href={ISSUES} rel="noopener">open an issue on GitHub</a>. Issues are public.</p></section>
      </div></div>
      <JsonLd graph={pageGraph(TERMS, 'WebPage', { dateModified: LEGAL_UPDATED })} />
    </article>
  );
}
