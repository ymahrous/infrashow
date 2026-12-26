/* Outbound links to evidence. The only file that may hold outside addresses: they are plain links, opened only by a click. */
export interface Source { label: string; note: string; url: string }
export const SOURCES = {
  nasa: { label: 'NASA, Reflected Near-Infrared Waves', note: 'How leaves and soil reflect near-infrared', url: 'https://science.nasa.gov/ems/08_nearinfraredwaves' },
  ndvi: { label: 'NASA Earth Observatory, Measuring Vegetation', note: 'Chlorophyll absorbs visible light while leaf cells reflect near-infrared', url: 'https://science.nasa.gov/earth/earth-observatory/measuring-vegetation-ndvi-evi' },
  wood: { label: 'Wikipedia, Infrared photography', note: 'The Wood effect and the wavelengths used in photography', url: 'https://en.wikipedia.org/wiki/Infrared_photography' },
  sun: { label: 'ASTM G-173 reference solar spectra', note: 'The sunlight curve used by the simulator', url: 'https://www.nlr.gov/grid/solar-resource/spectra-am1.5' },
  skin: { label: 'NIST, reference data set of human skin reflectance', note: 'Used to check the skin model', url: 'https://nvlpubs.nist.gov/nistpubs/jres/122/jres.122.026.pdf' },
  blood: { label: 'Oregon Medical Laser Center, haemoglobin absorption', note: 'Blood absorption values used in the skin model', url: 'https://omlc.org/spectra/hemoglobin/summary.html' },
  host: { label: 'GitHub General Privacy Statement', note: 'How the web host handles visitor data', url: 'https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement' }
} satisfies Record<string, Source>;
