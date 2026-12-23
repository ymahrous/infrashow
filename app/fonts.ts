import localFont from 'next/font/local';

/* The fonts ship with the app, so no page view contacts a font service. Licences are in app/fonts.
   Next.js needs every option below written out in full. */
const display = localFont({ src: './fonts/krona-one-latin-400-normal.woff2', weight: '400', variable: '--f-display', display: 'swap' });
const text = localFont({ src: './fonts/atkinson-hyperlegible-next-latin-wght-normal.woff2', weight: '200 800', variable: '--f-text', display: 'swap' });
const textExt = localFont({ src: './fonts/atkinson-hyperlegible-next-latin-ext-wght-normal.woff2', weight: '200 800', variable: '--f-text-ext', display: 'swap', preload: false, adjustFontFallback: false, declarations: [{ prop: 'unicode-range', value: 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF' }] });
const maths = localFont({ src: './fonts/stix-two-text-latin-wght-normal.woff2', weight: '400 700', variable: '--f-maths', display: 'swap', preload: false, adjustFontFallback: false });
const greek = localFont({ src: './fonts/stix-two-text-greek-wght-normal.woff2', weight: '400 700', variable: '--f-greek', display: 'swap', preload: false, adjustFontFallback: false, declarations: [{ prop: 'unicode-range', value: 'U+0370-03FF' }] });

export const fontClasses = [display, text, textExt, maths, greek].map(f => f.variable).join(' ');
