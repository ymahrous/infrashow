import type { Metadata } from 'next';

/* One place for what search engines, AI assistants and link previews are told. */
export const NAME = 'Infrashow', AUTHOR = 'Yousef Mahrous', PUBLISHED = '2026-12-23', UPDATED = '2026-12-23';
export const SUMMARY = 'Infrashow is a web app that turns ordinary colour photos into simulated near-infrared photos. It estimates what each surface is made of, works out how that material reflects light just past visible red, and photographs it with a modelled camera. It runs entirely in the browser, so photos are never uploaded.';

/** Public address from SITE_URL, a site address without a folder. Empty when unknown, and then no absolute links are written. */
const origin = (process.env.SITE_URL ?? '').replace(/\/+$/, ''), base = (process.env.SITE_BASE_PATH ?? '').replace(/\/+$/, '');
export const BASE = base;
export const absolute = (path: string) => origin ? `${origin}${base}${path === '/' ? '/' : path}` : undefined;

export interface PageInfo { path: string; label: string; title: string; description: string; priority: number }
export const HOME: PageInfo = { path: '/', label: 'Simulator', title: 'Turn photos into near-infrared images online', description: 'Convert colour photos into realistic near-infrared images in your browser. Choose a 700 to 1,000 nm filter, light and sensor. Nothing is uploaded.', priority: 1 };
export const GUIDE: PageInfo = { path: '/near-infrared-photography', label: 'Guide', title: 'Near-infrared photography explained', description: 'What near-infrared photography is, why leaves turn white and skies go dark, how 720, 850 and 940 nm filters differ, and how NIR differs from thermal.', priority: .9 };
export const FAQ: PageInfo = { path: '/faq', label: 'FAQ', title: 'Near-infrared simulator questions and answers', description: 'Short answers about Infrashow: how accurate it is, whether photos are uploaded, which filter to pick, and what near-infrared can and cannot show.', priority: .8 };
export const SCIENCE: PageInfo = { path: '/behind-the-scenes', label: 'Behind the scenes', title: 'How the near-infrared simulation works', description: 'The optics, material models, camera model and accuracy tests behind Infrashow, with a live spectrum demo, published references and known limits.', priority: .8 };
export const ABOUT: PageInfo = { path: '/about', label: 'About', title: 'About Infrashow and who makes it', description: 'What Infrashow is for, who makes it, how its claims are checked, how it treats your photos, and how to cite it in your own work or article.', priority: .5 };
export const INDEXED = [HOME, GUIDE, FAQ, SCIENCE, ABOUT];

export const IMAGE_ALT = 'Infrashow: six surfaces, from green leaf to asphalt, shown in colour and as a near-infrared camera sees them';
export function pageMetadata(p: PageInfo, article = false): Metadata {
  const url = absolute(p.path), image = absolute('/og.png'), images = image ? [{ url: image, width: 1200, height: 630, alt: IMAGE_ALT }] : undefined;
  return {
    title: { absolute: `${p.title} | ${NAME}` }, description: p.description, alternates: url ? { canonical: url } : undefined,
    openGraph: { title: p.title, description: p.description, siteName: NAME, locale: 'en_GB', url, images, ...(article ? { type: 'article' as const, publishedTime: PUBLISHED, modifiedTime: UPDATED, authors: [AUTHOR] } : { type: 'website' as const }) },
    twitter: { card: 'summary_large_image', title: p.title, description: p.description, images: image ? [{ url: image, alt: IMAGE_ALT }] : undefined }
  };
}

type Thing = Record<string, unknown>;
const id = (hash: string) => `${absolute('/') ?? ''}#${hash}`;
const person = { '@type': 'Person', '@id': id('author'), name: AUTHOR };
export const siteGraph = (): Thing[] => [
  person,
  { '@type': 'WebSite', '@id': id('website'), name: NAME, url: absolute('/'), inLanguage: 'en-GB', description: HOME.description, publisher: { '@id': id('author') } },
  { '@type': 'WebApplication', '@id': id('app'), name: NAME, url: absolute('/'), description: SUMMARY, applicationCategory: 'MultimediaApplication', operatingSystem: 'Any, in a modern web browser', browserRequirements: 'Requires JavaScript', isAccessibleForFree: true, inLanguage: 'en-GB', image: absolute('/og.png'), creator: { '@id': id('author') }, datePublished: PUBLISHED, dateModified: UPDATED,
    featureList: ['Near-infrared simulation from 700 to 1,000 nm', 'IR photography, infrared film, machine vision and night security presets', 'Batches of up to 60 photos with ZIP download', 'Correctable material map', 'Runs in the browser without uploads'] }
];
export const pageGraph = (p: PageInfo, type: string, extra: Thing = {}): Thing[] => [
  { '@type': type, '@id': `${absolute(p.path) ?? p.path}#page`, url: absolute(p.path), name: p.title, headline: p.title, description: p.description, inLanguage: 'en-GB', isPartOf: { '@id': id('website') }, about: { '@id': id('app') }, author: person, image: absolute('/og.png'), datePublished: PUBLISHED, dateModified: UPDATED, ...extra },
  { '@type': 'BreadcrumbList', itemListElement: [HOME, p].map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x.label, item: absolute(x.path) })) }
];
