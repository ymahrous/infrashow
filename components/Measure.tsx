'use client';
import { useEffect, useRef } from 'react';
import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import Link from 'next/link';
import { consent, useConsent } from '@/lib/consent';
import { PRIVACY } from '@/lib/site';

/* Checked for every single message, so a later no also stops scripts that are already loaded. */
const only = <T,>(event: T) => consent.allowed() ? event : null;

/** Asks about measuring visits, and loads the two scripts only after a yes. */
export default function Measure() {
  const { allowed, ask, reopened } = useConsent(), box = useRef<HTMLDivElement>(null);
  useEffect(() => { if (reopened) box.current?.focus(); }, [reopened]);
  const choose = (yes: boolean) => { consent.choose(yes); if (reopened) document.getElementById('privacy-choices')?.focus(); };
  return <>
    {allowed && <><Analytics beforeSend={only} /><SpeedInsights beforeSend={only} /></>}
    {ask && <div className="consent" role="region" aria-label="Privacy choices" ref={box} tabIndex={-1}><div className="wrap">
      <p><strong>May we count your visit?</strong> It shows us which pages people use and how fast they load. No cookies, no ads, and never your photos. The site works the same either way. <Link href={PRIVACY.path}>Privacy policy</Link></p>
      <div className="row"><button type="button" onClick={() => choose(true)}>Accept</button><button type="button" onClick={() => choose(false)}>Decline</button></div>
    </div></div>}
  </>;
}
export function PrivacyChoices() { return <button type="button" id="privacy-choices" className="plain" onClick={() => consent.reopen()}>Privacy choices</button>; }
