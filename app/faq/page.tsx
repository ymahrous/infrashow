import Link from 'next/link';
import JsonLd from '@/components/JsonLd';
import { Updated } from '@/components/Sources';
import { ALL, FAQS } from '@/lib/faq';
import { FAQ, GUIDE, HOME, pageGraph, pageMetadata } from '@/lib/site';
import { ISSUES } from '@/lib/sources';

export const metadata = pageMetadata(FAQ);
export default function Page() {
  return (
    <article className="doc">
      <div className="wrap title"><h1>Questions and answers</h1><p className="lead">Short answers about turning colour photos into near-infrared, how far to trust the result, and what near-infrared light is.</p><Updated /></div>
      {FAQS.map((g, i) => <section key={g.group} className={i % 2 ? 'band' : 'wrap'}><div className={i % 2 ? 'wrap' : 'inner'}><h2>{g.group}</h2><div className="qa">{g.items.map(x => <div key={x.q}><h3>{x.q}</h3><p>{x.a}</p></div>)}</div></div></section>)}
      <section className="wrap"><p><Link className="file main" href={HOME.path}>Open the simulator</Link></p><p>New to the subject? <Link href={GUIDE.path}>Read the guide to near-infrared photography</Link>. Something missing? <a href={ISSUES} rel="noopener">Open an issue on GitHub</a>.</p></section>
      <JsonLd graph={pageGraph(FAQ, 'FAQPage', { mainEntity: ALL.map(x => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) })} />
    </article>
  );
}
