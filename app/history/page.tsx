import type { Metadata } from 'next';
import HistoryView from '@/components/HistoryView';

export const metadata: Metadata = { title: 'History', description: 'Photos you converted and how you use the simulator, kept only in this browser.', robots: { index: false, follow: true } }; // personal to each visitor
export default function Page() { return <><div className="wrap title"><h1>History and usage</h1></div><HistoryView /></>; }
