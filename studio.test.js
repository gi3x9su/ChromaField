const test = require('node:test');
const assert = require('node:assert/strict');
const { render, random, palettes } = require('./studio.js');

test('same seed and settings produce identical artwork', () => {
  const settings = { mode: 'flow', palette: 'aurora', seed: 1042, density: 60, energy: 45 };
  assert.equal(render(settings), render(settings));
});
test('different seeds change the composition', () => {
  assert.notEqual(render({ seed: 12 }), render({ seed: 13 }));
});
test('every algorithm and palette produces an SVG with paths', () => {
  for (const mode of ['flow', 'rings', 'tiles']) {
    for (const palette of Object.keys(palettes)) {
      const svg = render({ mode, palette, seed: 42, density: 30, energy: 50 });
      assert.match(svg, /^<svg xmlns="http:\/\/www.w3.org\/2000\/svg"/);
      assert.match(svg, /<path /);
      assert.ok(svg.endsWith('</svg>'));
      assert.ok(svg.includes(palettes[palette][0]));
    }
  }
});
test('seeded random generator stays within the unit interval', () => {
  const a = random(5), b = random(5);
  for (let i = 0; i < 1000; i++) {
    const v = a();
    assert.equal(v, b());
    assert.ok(v >= 0 && v < 1);
  }
});
test('out-of-range settings are bounded', () => {
  assert.equal(render({seed: -1, density: 500, energy: 200}), render({seed: 0, density: 100, energy: 100}));
});
