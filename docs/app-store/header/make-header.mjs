// App Store header art from Fred's own scene (scripts/build-ui-glyphs.mjs, src/scene.tsx).
//   node docs/app-store/header/make-header.mjs docs/app-store/header
import { createRequire } from 'node:module';
const sharp = createRequire(new URL('../../../package.json', import.meta.url))('sharp');
const [, , outDir] = process.argv;
const DAY = { sky: '#DDEDF2', orb: '#FBE49C', back: '#C3DEC6', mid: '#A8CFA8' };
const CREAM = '#FBF4E4', WHITE = '#FFFCF4';
function scene(PW, PH) {
  // Draw on a 300-high board (the app's hill board), as wide as the picture's aspect.
  const H = 300, W = Math.round(H * PW / PH);
  const ridge = (base, a, f1, p1, b, f2, p2) => (x) =>
    base + a * Math.sin((x / 1200) * Math.PI * 2 * f1 + p1) + b * Math.sin((x / 1200) * Math.PI * 2 * f2 + p2);
  const pine = (x, y, h, fill) => {
    const w = h * 0.55;
    const tier = (top, foot, half) => `M${x} ${y - h * top} L${x + w * half} ${y - h * foot} L${x - w * half} ${y - h * foot} Z`;
    return `<path d="${tier(1, 0.58, 0.5)} ${tier(0.76, 0.3, 0.72)} ${tier(0.5, -0.1, 0.95)}" fill="${fill}" stroke="${fill}" stroke-width="3" stroke-linejoin="round"/>`;
  };
  const hill = (y, fill, pines) => {
    const n = Math.ceil(W / 10);
    const pts = Array.from({ length: n + 1 }, (_, i) => `${i * 10} ${y(i * 10).toFixed(1)}`).join(' L');
    return `<path d="M${pts} L${W} ${H} L0 ${H} Z" fill="${fill}"/>${pines.map(([x, h]) => pine(x, y(x), h, fill)).join('')}`;
  };
  // Shift the ridges so the picture's middle (where the sun sits) is a gentle dip.
  const c = W / 2;
  const back = ridge(158, 20, 1.5, 0.6 - (c / 1200) * Math.PI * 3 + 1.4, 8, 4, 1.2);
  const mid = ridge(212, 18, 1, 3.4, 7, 3, 0.4);
  const front = ridge(264, 12, 1, 1.1, 4, 2.5, 2);
  const f = (t) => t * W; // place things by fraction of the width
  const backPines = [[0.06, 34], [0.085, 46], [0.11, 30], [0.33, 38], [0.355, 28], [0.7, 40], [0.725, 30], [0.93, 36]].map(([t, h]) => [f(t), h]);
  const midPines = [[0.03, 44], [0.2, 52], [0.225, 66], [0.25, 46], [0.78, 58], [0.805, 42], [0.97, 50]].map(([t, h]) => [f(t), h]);
  const sun = { x: f(0.5), y: 92, r: 34 };
  const cloud = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${WHITE}"><circle cx="46" cy="42" r="20"/><circle cx="80" cy="32" r="27"/><circle cx="114" cy="43" r="19"/><rect x="26" y="40" width="108" height="22" rx="11"/></g>`;
  const gull = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" fill="${WHITE}" d="M6 30 C18 12 32 13 44 30 C56 13 70 12 82 30 C70 23 58 25 44 41 C30 25 18 23 6 30 Z"/>`;
  const body = `
    <rect width="${W}" height="${H}" fill="${DAY.sky}"/>
    <defs><radialGradient id="glow"><stop offset="0.45" stop-color="${DAY.orb}" stop-opacity="0.55"/><stop offset="1" stop-color="${DAY.orb}" stop-opacity="0"/></radialGradient></defs>
    <circle cx="${sun.x}" cy="${sun.y}" r="${sun.r * 2.1}" fill="url(#glow)"/>
    <circle cx="${sun.x}" cy="${sun.y}" r="${sun.r}" fill="${DAY.orb}"/>
    ${cloud(f(0.18), 40, 0.42)}${cloud(f(0.6), 58, 0.3)}${cloud(f(0.8), 30, 0.5)}
    ${gull(f(0.39), 62, 0.17)}${gull(f(0.42), 74, 0.12)}${gull(f(0.67), 104, 0.14)}
    ${hill(back, DAY.back, backPines)}
    ${hill(mid, DAY.mid, midPines)}
    ${hill(front, CREAM, [])}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${PW}" height="${PH}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${body}</svg>`;
}
for (const [w, h] of [[5244, 2950], [3840, 1646]]) {
  await sharp(Buffer.from(scene(w, h)), { limitInputPixels: false }).png().toFile(`${outDir}/header-${w}x${h}.png`);
  console.log(`header-${w}x${h}.png`);
}
