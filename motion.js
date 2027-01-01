// Molas interrompíveis: partem sempre do valor no ecrã e herdam a velocidade.
const reduced = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

class Spring {
  constructor(x, draw) { this.x = x; this.v = 0; this.to = x; this.draw = draw; this.raf = 0; }
  set(x) { this.stop(); this.x = this.to = x; this.v = 0; this.draw(x); }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
  // damping 1 = sem ressalto; response = rapidez em segundos
  go(to, { v = this.raf ? this.v : 0, damping = 1, response = .38, eps = .3, done } = {}) {
    this.stop(); this.to = to; this.v = v;
    if (reduced()) { this.x = to; this.v = 0; this.draw(to); done?.(); return; }
    const w = 2 * Math.PI / response, k = w * w, c = 2 * damping * w;
    let last = performance.now();
    const step = now => {
      let dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now;
      while (dt > 0) {
        const h = Math.min(dt, .004); dt -= h;
        this.v += (-k * (this.x - to) - c * this.v) * h;
        this.x += this.v * h;
      }
      if (Math.abs(this.x - to) < eps && Math.abs(this.v) < eps * 20) {
        this.raf = 0; this.x = to; this.v = 0; this.draw(to); done?.(); return;
      }
      this.draw(this.x);
      this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  }
}

const project = (v, d = .998) => v / 1000 * d / (1 - d);
const rubber = (o, dim, c = .55) => o * dim * c / (dim + c * Math.abs(o));

// Arrasto num só eixo, com 10px de histerese e velocidade medida nos últimos 90ms.
function drag(el, axis, { ok = () => true, start, move, end }) {
  let id = null, on = false, o, base, hist;
  const pos = e => axis === 'x' ? e.clientX : e.clientY, off = e => axis === 'x' ? e.clientY : e.clientX;
  el.addEventListener('pointerdown', e => {
    if (id !== null || e.button || !ok(e)) return;
    id = e.pointerId; on = false; o = [pos(e), off(e)]; hist = [[e.timeStamp, pos(e)]];
  });
  el.addEventListener('pointermove', e => {
    if (e.pointerId !== id) return;
    const d = pos(e) - o[0];
    if (!on) {
      if (Math.abs(off(e) - o[1]) > 10 && Math.abs(off(e) - o[1]) > Math.abs(d)) { id = null; return; }
      if (Math.abs(d) < 10) return;
      on = true; base = pos(e); el.setPointerCapture(id); start();
    }
    hist.push([e.timeStamp, pos(e)]);
    while (hist.length > 2 && e.timeStamp - hist[0][0] > 90) hist.shift();
    move(pos(e) - base);
  });
  const up = e => {
    if (e.pointerId !== id) return;
    id = null; if (!on) return; on = false;
    const a = hist[0], b = hist.at(-1), dt = b[0] - a[0];
    const v = e.type === 'pointercancel' || e.timeStamp - b[0] > 90 || !dt ? 0 : (b[1] - a[1]) / dt * 1000;
    // Um arrasto nunca conta como toque
    const eat = ev => { ev.stopPropagation(); ev.preventDefault(); };
    el.addEventListener('click', eat, { capture: true, once: true });
    setTimeout(() => el.removeEventListener('click', eat, true), 60);
    end(pos(e) - base, v);
  };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
}
