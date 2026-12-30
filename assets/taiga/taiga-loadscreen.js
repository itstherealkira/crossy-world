// Koopbaar loading screen: het eigen beeld, met een lopende laadbalk, gloed en vallende blaadjes.
const IMG = typeof Image !== 'undefined' ? new Image() : null;
if (IMG) IMG.src = new URL('./load-deathnote.webp', import.meta.url).href;
export const LOAD_IMG = IMG;
export const LOAD_SECONDS = 3.5;
export class LoadScreen {
  constructor(host, onDone) {
    this.t = 0; this.onDone = onDone;
    this.el = document.createElement('div'); this.el.className = 'tf-loadshop'; this.el.setAttribute('role', 'progressbar'); this.el.setAttribute('aria-label', 'Loading');
    this.el.style.cssText = 'position:fixed;inset:0;width:100vw;height:100dvh;z-index:9999;background:#0c0709;';
    this.cv = document.createElement('canvas'); this.cv.width = 1672; this.cv.height = 941;
    this.cv.style.cssText = 'width:100%;height:100%;object-fit:fill;display:block';
    this.el.appendChild(this.cv); (document.fullscreenElement || document.body).appendChild(this.el); this.draw(0);
  }
  draw(dt) {
    const ready = IMG && IMG.complete && IMG.naturalWidth, g = this.cv.getContext('2d');
    if (ready || this.t > 8) this.t += dt;                    // balk start pas als het beeld er is (noodrem na 8 s)
    else this.wait = (this.wait || 0) + dt;
    if (this.wait > 8) this.t += dt;
    const t = this.t, u = Math.min(1, t / (LOAD_SECONDS - 0.4));
    g.fillStyle = '#0c0709'; g.fillRect(0, 0, 1672, 941);
    if (ready) g.drawImage(IMG, 0, 0, 1672, 941);
    // de balk in het beeld zelf vullen (12 vakjes)
    g.fillStyle = '#0b0708'; g.fillRect(589, 738, 580, 32);
    for (let i = 0; i < 12; i++) {
      const x = 591 + i * 48.2, k = Math.max(0, Math.min(1, u * 12 - i));
      g.fillStyle = '#4b4649'; g.fillRect(x, 739, 42, 30);
      if (k > 0) { g.fillStyle = '#bd0512'; g.fillRect(x, 739, Math.round(42 * k / 7) * 7, 30); }
    }
    // gloed rond het boek
    g.globalCompositeOperation = 'lighter';
    const gr = g.createRadialGradient(893, 460, 40, 893, 460, 200);
    gr.addColorStop(0, `rgba(190,0,20,${0.14 + 0.1 * Math.sin(t * 5)})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(690, 260, 410, 400);
    g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 26; i++) {                            // blaadjes
      const x = ((i * 263 + t * (40 + (i % 4) * 18) + Math.sin(t * 2 + i) * 30) % 1700) - 10, y = (i * 149 + t * (70 + (i % 5) * 22)) % 960 - 10;
      g.save(); g.translate(x, y); g.rotate(t * 2 + i); g.fillStyle = i % 3 ? '#c20a17' : '#7d040d'; g.fillRect(-8, -4, 16, 8); g.fillRect(-4, -7, 8, 14); g.restore();
    }
    const fade = Math.max(0, 1 - t / 0.25, (t - (LOAD_SECONDS - 0.25)) / 0.25);
    if (fade > 0) { g.globalAlpha = Math.min(1, fade); g.fillStyle = '#000'; g.fillRect(0, 0, 1672, 941); g.globalAlpha = 1; }
    if (t >= LOAD_SECONDS && !this.done) { this.done = true; this.destroy(); this.onDone(); }
  }
  destroy() { this.el.remove(); }
}
