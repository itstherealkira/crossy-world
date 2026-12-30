// Grote onderdelen-plaatjes (132×398) vooraf netjes verkleinen tot ongeveer de schermmaat.
// Zonder dit verkleint canvas met nearest-neighbour 3 tot 9 keer en vallen er pixels weg (blokkerig/rafelig).
const cache = new WeakMap();
export function mip(g, img) {
  if (typeof document === 'undefined' || !g.getTransform) return img;
  const m = g.getTransform(), s = Math.hypot(m.a, m.b);                 // schermpixels per bronpixel
  if (s >= 0.45) return img;                                            // 1:2 of groter: origineel is scherp genoeg
  let c = cache.get(img);
  if (!c) {
    c = document.createElement('canvas'); c.width = 66; c.height = 199;
    const q = c.getContext('2d'); q.imageSmoothingEnabled = true; q.imageSmoothingQuality = 'high'; q.drawImage(img, 0, 0, 66, 199);
    const d = q.getImageData(0, 0, 66, 199), a = d.data;               // harde randen houden (pixelstijl)
    for (let i = 3; i < a.length; i += 4) a[i] = a[i] > 110 ? 255 : 0;
    q.putImageData(d, 0, 0); cache.set(img, c);
  }
  return c;
}
export const part = (g, img) => g.drawImage(mip(g, img), 0, 0, 132, 398);
