export interface Question { q: string; a: string }
export const FAQS: { group: string; items: Question[] }[] = [
  { group: 'Using InfraShow', items: [
    { q: 'I know nothing about infrared. Where do I start?', a: 'Open the simulator and press Try the sample. Drag the line across the picture to compare, then open a photo of your own and pick a look. You need no camera knowledge, and picking a look again always puts the settings back to normal.' },
    { q: 'What is InfraShow?', a: 'InfraShow is a web app that turns ordinary colour photos into simulated near-infrared photos. It estimates what each surface is made of, works out how that material reflects light just past visible red, and photographs it with a modelled silicon camera.' },
    { q: 'How do I turn a normal photo into a near-infrared photo?', a: 'Open the simulator, choose or drop in a photo, and pick a look such as Classic infrared. If an area looks wrong, correct it with Fix areas, then save the picture. You can work on up to 60 photos at once and save them as one ZIP file.' },
    { q: 'Are my photos uploaded anywhere?', a: 'No. All processing happens in your browser, and photos are never sent to a server. Your browser remembers your settings, and it keeps a small history on your device only if you agree. You can clear that history at any time.' },
    { q: 'Does InfraShow track me?', a: 'Not unless you agree, and even then it does not identify you. If you accept, Vercel, the web host, records things like the page, rough location, type of browser and loading time. There are no cookies or advertising, and photos are never part of it. You can change your answer under Privacy choices at the bottom of any page.' },
    { q: 'Do I need an account or an infrared camera?', a: 'No. InfraShow needs only a modern web browser and an ordinary colour photo. There is no account, sign-up or payment.' },
    { q: 'Which photos work best?', a: 'Outdoor scenes with leaves, blue sky and water show the strongest near-infrared effect. Sharp, well-exposed photos work better than dark or heavily filtered ones, because the simulator judges materials by colour and texture.' },
    { q: 'How do I ask a question or report a problem?', a: 'Open an issue on the InfraShow page on GitHub, which needs a free GitHub account. Say what you did and what you saw instead of what you expected. Issues are public, so leave out personal details and add a photo only if anyone may see it.' }
  ] },
  { group: 'Accuracy', items: [
    { q: 'How accurate is the simulation?', a: 'It is a physical estimate, not a measurement. Parts of the model are tested against published data for sunlight, water, silicon, skin, leaves and soil, but whole images have not been compared with real near-infrared photos of the same scenes. A colour photo holds no infrared data.' },
    { q: 'Can a colour photo really be converted to infrared?', a: 'Not exactly. Two objects with the same colour can reflect near-infrared very differently, and a colour photo does not record which is which. InfraShow makes an informed estimate from the likely material, and you can correct that material by hand.' },
    { q: 'Can it see through clothes, skin or paint?', a: 'No. The simulator only works with what the photo already shows. It cannot reveal veins, objects behind fabric or ink under paint, and it should not be used for medical, forensic, security or crop decisions.' },
    { q: 'Why does part of my photo look wrong?', a: 'The most common reason is a wrong material guess. Press Fix areas, choose what the area really is, then tap it or paint over it. Hair, fabric, wood, metal, glass and asphalt are never detected automatically, so label them yourself.' }
  ] },
  { group: 'Near-infrared basics', items: [
    { q: 'What is near-infrared light?', a: 'Near-infrared, or NIR, is light just past the red end of what people can see, from roughly 700 to 1,000 nanometres in photography. It behaves much like visible light and reflects off surfaces, but it carries no colour that our eyes can perceive.' },
    { q: 'Why do leaves look white in infrared photos?', a: 'Chlorophyll absorbs visible light but hardly absorbs near-infrared, so the light scatters inside the leaf and much of it bounces back. This bright foliage is known as the Wood effect, after the physicist Robert W. Wood.' },
    { q: 'What is the difference between near-infrared and thermal imaging?', a: 'Near-infrared cameras record reflected light at about 700 to 1,000 nm and need a light source. Thermal cameras record heat given off by objects, at much longer wavelengths of about 8,000 to 14,000 nm. InfraShow simulates near-infrared only and shows nothing about temperature.' },
    { q: 'Should I choose 720, 850 or 940 nm?', a: 'If you are unsure, pick a look and the right number is set for you. Choose 720 nm for classic infrared landscapes, 850 nm for stronger contrast, and 940 nm for the look of a night camera. Longer wavelengths give a noisier image, because silicon sensors record less of the light.' },
    { q: 'What is colour infrared?', a: 'Colour infrared, or CIR, is a false-colour image. Near-infrared is shown as red, red as green and green as blue, so healthy plants appear bright red. It is widely used in aerial and satellite pictures, and InfraShow offers it as an output option.' }
  ] }
];
export const ALL = FAQS.flatMap(g => g.items);
export const pick = (...starts: string[]) => starts.map(s => ALL.find(x => x.q.startsWith(s))!);
