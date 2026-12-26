'use client';
import Link from 'next/link';
import { history, useHistory } from '@/lib/history';

/** Asked once, after the first photo. Nothing is kept until the answer is yes. */
export default function HistoryAsk() {
  if (useHistory().choice !== null) return null;
  return (
    <div className="ask" role="region" aria-label="History choice">
      <p><strong>Keep a history on this device?</strong> It saves small previews and counts in this browser only. You can change this on the <Link href="/history">History page</Link>.</p>
      <div className="row"><button type="button" onClick={() => history.choose(true)}>Yes, keep it</button><button type="button" onClick={() => history.choose(false)}>No thanks</button></div>
    </div>
  );
}
