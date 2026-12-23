import HomeGuide from '@/components/HomeGuide';
import JsonLd from '@/components/JsonLd';
import Simulator from '@/components/Simulator';
import { HOME, pageMetadata, siteGraph } from '@/lib/site';

export const metadata = pageMetadata(HOME);
export default function Page() { return <><Simulator /><HomeGuide /><JsonLd graph={siteGraph()} /></>; }
