import Link from 'next/link';
import JsonLd from '@/components/JsonLd';
import { Updated } from '@/components/Sources';
import { LEGAL_UPDATED, OWNER, PRIVACY, pageGraph, pageMetadata } from '@/lib/site';
import { ISSUES, SOURCES } from '@/lib/sources';

export const metadata = pageMetadata(PRIVACY);
export default function Page() {
  return (
    <article className="doc">
      <div className="wrap title"><h1>Privacy policy</h1><p className="lead">Your photos never leave your device. {OWNER} has no accounts, cookies or advertising, counts visits only if you agree, and does not sell personal data.</p><Updated date={LEGAL_UPDATED} /></div>
      <div className="wrap"><div className="legal">
        <section><h2>Who is responsible</h2><p>{OWNER} owns and runs this site. For anything on this page, <a href={ISSUES} rel="noopener">open an issue on GitHub</a>.</p></section>
        <section><h2>What stays on your device</h2><p>Your browser stores these items. {OWNER} never receives them.</p><ul className="points">
          <li><strong>Your settings</strong> for looks and saving, and whether you use Simple or Expert, so they are there next time. They are stored only when you change them.</li>
          <li><strong>Your history</strong>, only if you say yes: small previews, file names, dates, settings and usage counts.</li>
          <li><strong>Your answers</strong> to the questions about history and about counting visits.</li></ul>
          <p>They stay until you delete them. You can clear or switch off history on the <Link href="/history">History page</Link>, and remove everything by clearing this site’s data in your browser.</p></section>
        <section><h2>What the web host receives</h2><p>This site is hosted by Vercel Inc., a company in the United States. As with any website, your browser sends your IP address and basic technical details when it loads a page. Vercel uses them to deliver the site, keep it secure and run its service, and works out a rough location, such as your city, from the IP address. It works mainly in the United States and decides how long it keeps its own records, as set out in the <a href={SOURCES.host.url} rel="noopener">{SOURCES.host.label}</a>.</p>
          <p>{OWNER} can see short-lived request logs, such as the time, page and type of browser, and uses them only to keep the site working and safe.</p>
          <p>Where the law asks for a legal basis, it is the legitimate interest in keeping the site secure and available.</p></section>
        <section><h2>How visits are measured</h2><p>Only if you agree, Vercel Web Analytics counts visits and Vercel Speed Insights measures how fast pages load. Neither is loaded before that. They record the time, the page, the site you came from, your rough location, browser, operating system, type of device and connection, and loading times. They never include your photos, settings or history, and they store nothing on your device.</p>
          <p>To tell visits apart, Vercel turns details of the request into a code that changes every 24 hours and is not used on other sites. {OWNER} uses the figures only to understand and improve the site, on the basis of your consent. To change your answer, press Privacy choices at the bottom of any page. If your browser sends the Global Privacy Control signal, the answer is no unless you say otherwise.</p></section>
        <section><h2>If you open an issue</h2><p>Issues are public, so please leave out personal details. You need a GitHub account, and GitHub handles what you post under the <a href={SOURCES.issues.url} rel="noopener">{SOURCES.issues.label}</a>. {OWNER} uses it only to answer you and improve the site, on the basis of the legitimate interest in doing so. You can edit your issue later, or ask for it to be deleted.</p></section>
        <section><h2>Your rights</h2><p>Depending on where you live, you can ask to see, correct, delete, limit or move your personal data, object to its use, and withdraw consent at any time. Using these rights costs nothing and never affects how the site treats you. You can also complain to your local data protection authority. Because {OWNER} keeps no records that identify visitors unless they open an issue, most requests can be met by clearing your own browser.</p></section>
        <section><h2>Children</h2><p>{OWNER} does not knowingly collect personal data from anyone, including children.</p></section>
        <section><h2>Changes</h2><p>If this policy changes, the new version and its date appear here.</p></section>
      </div></div>
      <JsonLd graph={pageGraph(PRIVACY, 'WebPage', { dateModified: LEGAL_UPDATED })} />
    </article>
  );
}
