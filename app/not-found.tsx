import Link from 'next/link';

export default function NotFound() { return <div className="wrap title lost"><h1>This page does not exist</h1><p>The address may be mistyped or out of date.</p><p><Link className="file main" href="/">Open the simulator</Link></p></div>; }
