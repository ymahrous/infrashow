import type { Metadata } from 'next';
import { ISSUES } from './sources';

/* One place for what search engines, AI assistants and link previews are told. */
export const NAME = 'InfraShow', OWNER = 'InfraShow', PUBLISHED = '2026-12-23';
/* `npm run sync` moves these dates forward when the matching text changes. */
export const UPDATED = '2026-12-26', LEGAL_UPDATED = '2026-12-26';
/** What people see, such as "December 2026". Structured data and the sitemap keep the full date. */
export const monthYear = (date: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
export const SUMMARY = 'InfraShow is a web app that turns ordinary colour photos into simulated near-infrared photos. It estimates what each surface is made of, works out how that material reflects light just past visible red, and photographs it with a modelled camera. It runs entirely in the browser, so photos are never uploaded.';

/** Vercel fills in the public address by itself. Elsewhere it is unknown, and then no absolute links are written. */
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL, origin = host ? `https://${host}` : '';
export const absolute = (path: string) => origin ? `${origin}${path}` : undefined;

export interface PageInfo { path: string; label: string; title: string; description: string; priority: number }
export const HOME: PageInfo = { path: '/', label: 'Simulator', title: 'Turn photos into near-infrared images online', description: 'Turn any colour photo into a near-infrared look in your browser. No camera, account or experience needed, and your photos are never uploaded.', priority: 1 };
export const HOWTO: PageInfo = { path: '/how-to-use', label: 'How to use', title: 'How to use InfraShow, step by step', description: 'A beginner’s guide to InfraShow: open a photo, pick a look, fix any area that looks wrong and save the picture. No background knowledge needed.', priority: .9 };
export const GUIDE: PageInfo = { path: '/near-infrared-photography', label: 'What is infrared?', title: 'Near-infrared photography explained', description: 'What near-infrared photography is, why leaves turn white and skies go dark, how 720, 850 and 940 nm filters differ, and how NIR differs from thermal.', priority: .9 };
export const FAQ: PageInfo = { path: '/faq', label: 'Questions', title: 'Near-infrared simulator questions and answers', description: 'Short answers about InfraShow: where to start, how accurate it is, whether photos are uploaded, and what near-infrared can and cannot show.', priority: .8 };
export const SCIENCE: PageInfo = { path: '/behind-the-scenes', label: 'Behind the scenes', title: 'How the near-infrared simulation works', description: 'The optics, material models, camera model and accuracy tests behind InfraShow, with a live spectrum demo, published references and known limits.', priority: .7 };
export const ABOUT: PageInfo = { path: '/about', label: 'About', title: 'About InfraShow and what it is for', description: 'What InfraShow is for, who owns it, how its claims are checked, how it treats your photos, and how to cite it in your own work or article.', priority: .5 };
export const PRIVACY: PageInfo = { path: '/privacy', label: 'Privacy', title: 'InfraShow privacy policy', description: 'InfraShow never uploads your photos and has no accounts, cookies or advertising. See what stays on your device and what is counted if you agree.', priority: .2 };
export const TERMS: PageInfo = { path: '/terms', label: 'Terms', title: 'InfraShow terms and conditions', description: 'The short terms for using InfraShow: your pictures stay yours, results are estimates, what not to use it for, and the consumer rights you keep.', priority: .2 };
export const INDEXED = [HOME, HOWTO, GUIDE, FAQ, SCIENCE, ABOUT, PRIVACY, TERMS];

export const IMAGE_ALT = 'InfraShow: six surfaces, from green leaf to asphalt, shown in colour and as a near-infrared camera sees them';
export function pageMetadata(p: PageInfo, article = false): Metadata {
  const url = absolute(p.path), image = absolute('/og.png'), images = image ? [{ url: image, width: 1200, height: 630, alt: IMAGE_ALT }] : undefined;
  return {
    title: { absolute: `${p.title} | ${NAME}` }, description: p.description, alternates: url ? { canonical: url } : undefined,
    openGraph: { title: p.title, description: p.description, siteName: NAME, locale: 'en_GB', url, images, ...(article ? { type: 'article' as const, publishedTime: PUBLISHED, modifiedTime: UPDATED, authors: [OWNER] } : { type: 'website' as const }) },
    twitter: { card: 'summary_large_image', title: p.title, description: p.description, images: image ? [{ url: image, alt: IMAGE_ALT }] : undefined }
  };
}

type Thing = Record<string, unknown>;
const id = (hash: string) => `${absolute('/') ?? ''}#${hash}`;
const owner = () => ({ '@type': 'Organization', '@id': id('owner'), name: OWNER, url: absolute('/'), logo: absolute('/icon-512.png'), contactPoint: { '@type': 'ContactPoint', contactType: 'customer support', url: ISSUES } });
export const siteGraph = (): Thing[] => [
  owner(),
  { '@type': 'WebSite', '@id': id('website'), name: NAME, url: absolute('/'), inLanguage: 'en-GB', description: HOME.description, publisher: { '@id': id('owner') } },
  { '@type': 'WebApplication', '@id': id('app'), name: NAME, url: absolute('/'), description: SUMMARY, applicationCategory: 'MultimediaApplication', operatingSystem: 'Any, in a modern web browser', browserRequirements: 'Requires JavaScript', isAccessibleForFree: true, inLanguage: 'en-GB', image: absolute('/og.png'), creator: { '@id': id('owner') }, publisher: { '@id': id('owner') }, termsOfService: absolute(TERMS.path), datePublished: PUBLISHED, dateModified: UPDATED,
    featureList: ['Near-infrared simulation from 700 to 1,000 nm', 'Four ready-made looks: classic infrared, dreamy film, crisp detail and night camera', 'Expert mode with exact values for light, filter, sensor, lens and tone, plus live spectrum and brightness graphs', 'Batches of up to 60 photos with ZIP download', 'Areas can be corrected by hand', 'Runs in the browser without uploads'] }
];
export const pageGraph = (p: PageInfo, type: string, extra: Thing = {}): Thing[] => [
  { '@type': type, '@id': `${absolute(p.path) ?? p.path}#page`, url: absolute(p.path), name: p.title, headline: p.title, description: p.description, inLanguage: 'en-GB', isPartOf: { '@id': id('website') }, about: { '@id': id('app') }, author: { '@id': id('owner') }, publisher: owner(), image: absolute('/og.png'), datePublished: PUBLISHED, dateModified: UPDATED, ...extra },
  { '@type': 'BreadcrumbList', itemListElement: [HOME, p].map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x.label, item: absolute(x.path) })) }
];
