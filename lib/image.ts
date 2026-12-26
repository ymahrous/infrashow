export interface Pixels { px: Uint8ClampedArray; w: number; h: number; canvas: HTMLCanvasElement }

/** Draws the photo so its long edge is at most `max` pixels, and reads it back. */
export function readPixels(img: HTMLImageElement, max: number): Pixels {
  const s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(8, Math.round(img.naturalWidth * s)), h = Math.max(8, Math.round(img.naturalHeight * s));
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
  const c = canvas.getContext('2d', { willReadFrequently: true })!;
  c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); // transparent areas become white
  c.imageSmoothingQuality = 'high'; c.drawImage(img, 0, 0, w, h);
  return { px: c.getImageData(0, 0, w, h).data, w, h, canvas };
}

/** A small file can claim to be a gigantic picture and freeze the browser, so there is an upper limit. The largest phone photos have 200 million pixels. */
const MAX_PIXELS = 250e6;
export function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((ok, no) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); const area = img.naturalWidth * img.naturalHeight; if (area > 0 && area <= MAX_PIXELS) ok(img); else no(new Error('size')); };
    img.onerror = () => { URL.revokeObjectURL(url); no(new Error('unreadable')); };
    img.src = url;
  });
}

export function toCanvas(d: ImageData): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = d.width; c.height = d.height; c.getContext('2d')!.putImageData(d, 0, 0); return c;
}
/** Small JPEG as a data URL, for cards and history. */
export function thumbnail(src: HTMLCanvasElement, max: number, quality = .72): string {
  const s = Math.min(1, max / Math.max(src.width, src.height)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(src.width * s)); c.height = Math.max(1, Math.round(src.height * s));
  const x = c.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', quality);
}
export const encode = (canvas: HTMLCanvasElement, type: 'png' | 'jpeg'): Promise<Blob> =>
  new Promise((ok, no) => canvas.toBlob(b => b ? ok(b) : no(new Error('encode')), `image/${type}`, .93));

export function saveBlob(b: Blob, filename: string) {
  const url = URL.createObjectURL(b), a = document.createElement('a'); a.href = url; a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
}
export const pause = (ms = 20) => new Promise<void>(r => setTimeout(r, ms)); // lets the page repaint between heavy steps

/** Turns a picture that ships with the app into a file, so the sample takes the same path as anyone's photo. */
export async function pictureFile(src: string, name: string): Promise<File> {
  const img = new Image(); img.src = src; await img.decode();
  const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight; c.getContext('2d')!.drawImage(img, 0, 0);
  return new File([await encode(c, 'jpeg')], name, { type: 'image/jpeg' });
}
