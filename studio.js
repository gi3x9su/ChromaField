(function (root) {
  'use strict';
  const palettes = {
    aurora: ['#10152e', '#6ee7cf', '#8d9aff', '#e39bfa', '#f8c78a'],
    ember: ['#231421', '#ff735c', '#ffb25e', '#e84669', '#ffe0a3'],
    tide: ['#081e30', '#39b9cb', '#5393e8', '#83e3e1', '#a5bafc'],
    mono: ['#151820', '#e5e7ef', '#a5adbf', '#747d93', '#c3c9d7']
  };
  function random(seed) {
    let state = seed >>> 0;
    return function () {
      state = (state + 0x6D2B79F5) >>> 0;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const n = x => Number(x.toFixed(1));
  function render(options = {}) {
    const seed = Math.max(0, Math.min(999999, Math.trunc(Number(options.seed) || 0)));
    const density = Math.max(10, Math.min(100, Number(options.density) || 60));
    const energy = Math.max(0, Math.min(100, Number(options.energy) || 0));
    const colors = palettes[options.palette] || palettes.aurora;
    const rng = random(seed);
    const shapes = [];
    const color = () => colors[1 + Math.floor(rng() * 4)];
    if (options.mode === 'rings') {
      const count = Math.round(12 + density * .65);
      const cx = 600 + (rng() - .5) * 180, cy = 450 + (rng() - .5) * 130;
      const phase = rng() * Math.PI * 2;
      for (let i = 0; i < count; i++) {
        const radius = 15 + i * (660 / count);
        let d = '';
        for (let j = 0; j <= 180; j++) {
          const a = j / 180 * Math.PI * 2;
          const r = radius + (energy / 100) * 28 * Math.sin(a * 5 + phase + i * .11);
          const x = cx + r * Math.cos(a), y = cy + r * .79 * Math.sin(a);
          d += (j ? 'L' : 'M') + n(x) + ' ' + n(y);
        }
        shapes.push('<path d="' + d + 'Z" fill="none" stroke="' + colors[1 + i % 4] + '" stroke-width="' + n(2 + rng() * 3) + '" opacity=".85"/>');
      }
    } else if (options.mode === 'tiles') {
      const size = 110 - density * .68;
      for (let y = -size; y < 900 + size; y += size) {
        for (let x = -size; x < 1200 + size; x += size) {
          const flip = rng() < .5;
          const c = color(), c2 = color();
          const x0 = n(x), y0 = n(y), x1 = n(x + size), y1 = n(y + size);
          const mid = n(x + size * (.35 + rng() * .3));
          const my = n(y + size * (.35 + rng() * .3));
          shapes.push('<path d="M' + x0 + ' ' + y0 + 'H' + x1 + 'V' + y1 + 'H' + x0 + 'Z" fill="' + c + '" opacity=".68"/>');
          shapes.push('<path d="M' + (flip ? x0 : x1) + ' ' + y0 + 'L' + mid + ' ' + my + 'L' + (flip ? x1 : x0) + ' ' + y1 + 'Z" fill="' + c2 + '" opacity="' + n(.45 + energy / 200) + '"/>');
        }
      }
    } else {
      const count = Math.round(120 + density * 8);
      const phase = rng() * 6.28, phase2 = rng() * 6.28;
      const frequency = .002 + energy * .000045;
      for (let i = 0; i < count; i++) {
        let x = rng() * 1280 - 40, y = rng() * 980 - 40;
        let d = 'M' + n(x) + ' ' + n(y);
        const steps = 12 + Math.floor(rng() * 20);
        for (let j = 0; j < steps; j++) {
          const a = Math.sin(x * frequency + phase) * 2.1 + Math.cos(y * frequency * 1.5 + phase2) * 1.8;
          x += Math.cos(a) * 4.5;
          y += Math.sin(a) * 4.5;
          d += 'L' + n(x) + ' ' + n(y);
        }
        shapes.push('<path d="' + d + '" fill="none" stroke="' + color() + '" stroke-width="' + n(.8 + rng() * 2.2) + '" stroke-linecap="round" opacity="' + n(.45 + rng() * .5) + '"/>');
      }
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900" width="1200" height="900"><rect width="1200" height="900" fill="' + colors[0] + '"/>' + shapes.join('') + '</svg>';
  }
  const api = { render, random, palettes };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof document === 'undefined') return;
  const el = id => document.getElementById(id);
  function settings() {
    return { mode: el('mode').value, palette: el('palette').value, density: +el('density').value, energy: +el('energy').value, seed: +el('seed').value };
  }
  let current = '';
  function update() {
    const s = settings();
    el('densityVal').textContent = s.density;
    el('energyVal').textContent = s.energy;
    el('artLabel').textContent = ({flow:'FLOW FIELD',rings:'ORBITAL RINGS',tiles:'GEOMETRIC MOSAIC'})[s.mode] + ' · ' + s.seed;
    current = render(s);
    el('art').innerHTML = current;
  }
  function newSeed() { el('seed').value = Math.floor(Math.random() * 1000000); }
  ['mode','palette','density','energy','seed'].forEach(id => el(id).addEventListener('input', update));
  el('seed').addEventListener('change', () => {
    el('seed').value = Math.max(0, Math.min(999999, Math.trunc(+el('seed').value || 0)));
    update();
  });
  el('shuffle').addEventListener('click', () => { newSeed(); update(); });
  el('randomize').addEventListener('click', () => {
    newSeed();
    ['mode','palette'].forEach(id => { const e = el(id); e.selectedIndex = Math.floor(Math.random() * e.options.length); });
    el('density').value = 25 + Math.floor(Math.random() * 76);
    el('energy').value = Math.floor(Math.random() * 101);
    update();
  });
  el('export').addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob([current], {type:'image/svg+xml'}));
    const a = document.createElement('a');
    a.href = url; a.download = 'chromafield-' + settings().mode + '-' + settings().seed + '.svg';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  update();
})(typeof globalThis !== 'undefined' ? globalThis : this);
