// Draws each dinner as a small top-down illustration, so the site needs no photos.
const TAU = Math.PI * 2;
const f = (n) => n.toFixed(1);

function rng(seed) {
  let s = seed * 7919 + 13;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

function kit(seed) {
  const r = rng(seed);
  const between = (a, b) => a + r() * (b - a);
  // Evenly scattered points inside a circle (sunflower layout, slightly jittered).
  // Each call starts at its own angle so that different foods do not stack up.
  const scatter = (n, R, cx = 100, cy = 100) => {
    const start = between(0, TAU);
    return Array.from({ length: n }, (_, i) => {
      const a = i * 2.39996 + start;
      const d = R * Math.sqrt((i + 0.5) / n);
      return [cx + Math.cos(a) * d + between(-3, 3), cy + Math.sin(a) * d + between(-3, 3), between(0, 360)];
    });
  };
  const at = (x, y, rot, body, s = 1) =>
    `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)}) scale(${s})">${body}</g>`;
  const each = (pts, body, s = 1) => pts.map(([x, y, a]) => at(x, y, a, body, s)).join('');

  const k = {
    r, between, scatter, at, each,
    plate: (rim = '#fff', well = '#f4f6f3') =>
      `<circle cx="100" cy="105" r="86" fill="#0b1f18" opacity=".16"/><circle cx="100" cy="100" r="86" fill="${rim}"/><circle cx="100" cy="100" r="66" fill="${well}"/><circle cx="100" cy="100" r="66" fill="none" stroke="#0b1f18" stroke-opacity=".07" stroke-width="2"/>`,
    bowl: (rim, fill) =>
      `<circle cx="100" cy="106" r="84" fill="#0b1f18" opacity=".18"/><circle cx="100" cy="100" r="84" fill="${rim}"/><circle cx="100" cy="100" r="73" fill="#0b1f18" opacity=".16"/><circle cx="100" cy="101" r="71" fill="${fill}"/>`,
    noodles: (R, colors, n = 26, w = 5, cx = 100, cy = 100) =>
      Array.from({ length: n }, (_, i) => {
        const a = between(0, TAU), d = between(0, R * 0.55), rr = between(R * 0.25, R * 0.5);
        const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d, s = between(0, TAU), e = s + between(2.2, 4.4);
        const big = e - s > Math.PI ? 1 : 0;
        return `<path d="M${f(x + Math.cos(s) * rr)} ${f(y + Math.sin(s) * rr)}A${f(rr)} ${f(rr)} 0 ${big} 1 ${f(x + Math.cos(e) * rr)} ${f(y + Math.sin(e) * rr)}" fill="none" stroke="${colors[i % colors.length]}" stroke-width="${w}" stroke-linecap="round"/>`;
      }).join(''),
    blob: (cx, cy, R, fill, bumps = 9) => {
      const p = Array.from({ length: bumps }, (_, i) => {
        const a = (i / bumps) * TAU, d = R * between(0.86, 1.08);
        return [cx + Math.cos(a) * d, cy + Math.sin(a) * d];
      });
      const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      let d = '';
      p.forEach((q, i) => {
        const n = p[(i + 1) % bumps], m = mid(q, n);
        if (!i) { const m0 = mid(p[bumps - 1], q); d += `M${f(m0[0])} ${f(m0[1])}`; }
        d += `Q${f(q[0])} ${f(q[1])} ${f(m[0])} ${f(m[1])}`;
      });
      return `<path d="${d}Z" fill="${fill}"/>`;
    },
    rice: (cx, cy, R, base = '#f3ead6', grain = '#fffaf0') =>
      k.blob(cx, cy, R, base, 11) + each(scatter(Math.round(R * 1.7), R * 0.88, cx, cy), `<ellipse rx="4" ry="1.7" fill="${grain}"/>`),
    balls: (pts, c = '#8a4a2b', hi = '#b06a41', R = 12) =>
      each(pts, `<circle r="${R}" fill="${c}"/><circle cx="${-R * 0.25}" cy="${-R * 0.3}" r="${R * 0.55}" fill="${hi}"/>`),
    leaves: (pts, c = '#3f8f4f', s = 1) =>
      each(pts, `<path d="M-9 0Q0-8 9 0Q0 8-9 0Z" fill="${c}"/><path d="M-7 0H7" stroke="#fff" stroke-opacity=".35" stroke-width="1"/>`, s),
    scallions: (pts) => each(pts, `<circle r="3.4" fill="none" stroke="#4fa65a" stroke-width="2.2"/>`),
    sesame: (pts) => each(pts, `<ellipse rx="2.2" ry="1.2" fill="#fff3d4"/>`),
    tomatoes: (pts, R = 8) =>
      each(pts, `<circle r="${R}" fill="#d93a2b"/><circle r="${R * 0.72}" fill="#ee6a55"/><path d="M0-${R * 0.6}V${R * 0.6}M-${R * 0.6} 0H${R * 0.6}" stroke="#d93a2b" stroke-width="1.8"/>`),
    broccoli: (pts, s = 1) =>
      each(pts, `<path d="M-3 4h6l1 10h-8z" fill="#a9cf83"/><circle cx="-6" cy="0" r="6.5" fill="#2f7d43"/><circle cx="6" cy="0" r="6.5" fill="#2f7d43"/><circle cy="-5" r="7.5" fill="#3f9553"/>`, s),
    carrots: (pts, R = 6) => each(pts, `<circle r="${R}" fill="#ee8a2c"/><circle r="${R * 0.45}" fill="#f7b065"/>`),
    peas: (pts) => each(pts, `<circle r="4" fill="#6bb04f"/><circle cx="-1" cy="-1" r="1.5" fill="#a5d886"/>`),
    shrimp: (pts, s = 1) =>
      each(pts, `<path d="M-9 7A11 11 0 1 1 9 8" fill="none" stroke="#f08a5f" stroke-width="9" stroke-linecap="round"/><path d="M-9 7A11 11 0 1 1 9 8" fill="none" stroke="#ffd0b5" stroke-width="3" stroke-dasharray="3 5"/><path d="M9 8l8 1-3 6z" fill="#dd6238"/>`, s),
    gyoza: (pts, s = 1) =>
      each(pts, `<path d="M-20 5Q0-24 20 5Q0 15-20 5Z" fill="#e8c78c"/><path d="M-18 6Q0 14 18 6Q0 3-18 6Z" fill="#b97a36"/><path d="M-13-1l3-6M-5-5l2-6M4-5l0-6M12-1l-2-6" stroke="#c69a57" stroke-width="2" stroke-linecap="round"/>`, s),
    chunks: (pts, c, hi, s = 1) =>
      each(pts, `<path d="M-12-4Q-9-13 2-11Q13-9 12 1Q11 11-1 11Q-14 9-12-4Z" fill="${c}"/><path d="M-7-5Q-2-9 5-6" stroke="${hi}" stroke-width="3" stroke-linecap="round" fill="none"/>`, s),
    strips: (pts, c, hi, s = 1) =>
      each(pts, `<path d="M-15-3Q-4-9 14-4Q17 2 11 5Q-3 1-13 6Q-18 2-15-3Z" fill="${c}"/><path d="M-10-1Q0-4 10-1" stroke="${hi}" stroke-width="2" fill="none" stroke-linecap="round"/>`, s),
    olives: (pts) => each(pts, `<circle r="6" fill="#4a2c4d"/><circle r="2.4" fill="#d9b98a"/>`),
    sausage: (pts, s = 1) => each(pts, `<circle r="9" fill="#8f3f26"/><circle r="7" fill="#c46a45"/><circle cx="-2" cy="-2" r="1.6" fill="#e8a987"/><circle cx="3" cy="2" r="1.4" fill="#e8a987"/>`, s),
    cucumber: (pts) => each(pts, `<circle r="10" fill="#4c9a53"/><circle r="8" fill="#d8efc0"/><g fill="#a9cf83"><circle cy="-3.5" r="1.2"/><circle cx="3" cy="2" r="1.2"/><circle cx="-3" cy="2" r="1.2"/></g>`),
    penne: (pts, c = '#f0c763') => each(pts, `<path d="M-13-4L10-4L14 4L-9 4Z" fill="${c}"/><path d="M-9 0H10" stroke="#c9963a" stroke-opacity=".55" stroke-width="1.4"/>`),
    shred: (pts, c = '#fff6da') => each(pts, `<rect x="-5" y="-1.1" width="10" height="2.2" rx="1.1" fill="${c}"/>`),
    swirl: (c = '#fff3e4') => `<path d="M100 100c6-8 18-2 14 8s-26 10-30-4 12-28 30-24 30 24 18 40" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" opacity=".9"/>`,
  };
  return k;
}

const DRAW = {
  1: (k) => k.plate() + k.noodles(56, ['#f2cd74', '#e7b955', '#f8dd97'], 40, 5) + k.blob(100, 98, 27, '#c8371f') + k.blob(98, 95, 17, '#df5a3a') + k.leaves([[92, 92, 20], [108, 98, 110], [99, 106, 60]], '#3f8f4f', 1.1) + k.shred(k.scatter(16, 36)),
  2: (k) => k.bowl('#2f6b8f', '#e88a5b') + k.each(k.scatter(13, 54), '<path d="M-14 6Q-12-13 0-14Q12-13 14 6Q0 14-14 6Z" fill="#f4d58a"/><circle cy="1" r="5" fill="#d49a45"/><path d="M-9 5Q0 9 9 5" stroke="#d9ac56" stroke-width="2" fill="none"/>', 0.95) + k.sausage(k.scatter(5, 44), 0.8) + k.leaves(k.scatter(6, 52), '#3f8f4f', 0.8),
  3: (k) => k.plate() + k.blob(100, 100, 58, '#e06a3c', 12) + k.penne(k.scatter(26, 52)) + k.sausage(k.scatter(6, 42), 0.95) + k.olives(k.scatter(7, 48, 103, 98)) + k.leaves(k.scatter(7, 50, 97, 103), '#2f7d43'),
  4: (k) => k.plate('#fff') + '<g transform="rotate(-8 100 100)"><rect x="56" y="62" width="88" height="78" rx="9" fill="#a82d19"/><rect x="56" y="58" width="88" height="76" rx="9" fill="#f0c65f"/><path d="M60 76Q80 66 98 78T140 74V122Q120 132 100 120T60 124Z" fill="#f9e1a0"/></g>' + k.each(k.scatter(9, 36), '<ellipse rx="7" ry="4.5" fill="#c9742c" opacity=".75"/>') + k.each(k.scatter(5, 32, 104, 96), '<circle r="5" fill="#d24a2c"/>') + k.leaves([[98, 92, 15], [108, 100, 100]], '#3f8f4f', 1.2),
  5: (k) => k.plate() + k.rice(70, 84, 27) + k.at(116, 92, -18, '<path d="M-34-8Q-30-30-2-27Q30-26 35-4Q36 20 10 24Q-30 24-34-8Z" fill="#5a2a1a"/><path d="M-28-8Q-25-24-2-22Q25-21 29-4Q29 14 9 18Q-25 18-28-8Z" fill="#84412a"/><path d="M-20-14L-4 14M-6-19L12 14M9-19L24 8" stroke="#43190e" stroke-width="4" stroke-linecap="round"/>') + k.broccoli([[70, 128, -20], [92, 140, 10], [116, 136, 25]], 1.15) + k.carrots([[82, 118, 0], [104, 124, 0], [134, 128, 0]]),
  6: (k) => k.plate() + k.rice(72, 78, 27, '#e2763a', '#f8a663') + k.blob(76, 126, 25, '#7a4630') + k.each(k.scatter(9, 18, 76, 126), '<ellipse rx="5" ry="3.4" fill="#9d6145"/>') + k.at(126, 100, 80, '<rect x="-42" y="-17" width="84" height="34" rx="16" fill="#e9c78b"/><path d="M-36-4Q0-14 36-4" stroke="#c99a52" stroke-width="2" fill="none"/>' + '<g fill="#b9793a" opacity=".6"><circle cx="-20" cy="4" r="4"/><circle cx="6" cy="8" r="5"/><circle cx="24" cy="0" r="3.5"/></g>') + k.tomatoes([[122, 66, 10], [132, 134, 50]], 6) + k.leaves([[116, 72, 40], [128, 126, 120], [136, 64, 70]], '#4fa65a', 0.8),
  7: (k) => k.plate('#fff', '#eef2f4') + k.at(100, 100, -24, '<rect x="-60" y="-32" width="120" height="64" rx="28" fill="#b9742f"/><rect x="-57" y="-31" width="114" height="22" rx="11" fill="#e2a55a"/><rect x="-54" y="-18" width="108" height="38" rx="17" fill="#8e2616"/>' + k.balls([[-36, 1, 0], [-12, 2, 0], [12, 1, 0], [36, 2, 0]], '#6e3420', '#a5583a', 14) + [-36, -12, 12, 36].map((x) => `<path d="M${x - 11}-7Q${x}-15 ${x + 11}-7L${x + 7} 1Q${x + 3} 8 ${x} 1Q${x - 5} 6 ${x - 7}-1Z" fill="#ffe08a"/>`).join('')) + k.leaves([[70, 112, 20], [98, 98, 80], [126, 86, 140]], '#3f8f4f', 0.8),
  8: (k) => k.bowl('#1f5c43', '#fbf6ea') + k.rice(100, 100, 68) + k.each(k.scatter(26, 25, 80, 86), '<circle r="7" fill="#8b3b22"/><circle cx="-2" cy="-2" r="3.4" fill="#bb5b34"/>') + k.cucumber([[128, 72, 0], [142, 88, 40], [126, 92, 80]]) + k.blob(122, 128, 20, '#fff', 10) + k.each(k.scatter(9, 14, 122, 128), '<circle r="3.4" fill="#f3efe2"/>') + '<path d="M58 124q14 14 30 4t22-14" stroke="#d6321f" stroke-width="6" fill="none" stroke-linecap="round"/>' + k.scallions(k.scatter(12, 50)) + k.sesame(k.scatter(14, 46, 92, 94)),
  9: (k) => k.plate() + k.blob(76, 106, 34, '#f2a31d', 10) + k.each(k.scatter(20, 30, 76, 106), '<path d="M-7 3A7 7 0 0 1 7 3" fill="none" stroke="#ffcb52" stroke-width="5" stroke-linecap="round"/>') + k.chunks([[122, 74, 10], [140, 96, 60], [118, 102, 200], [134, 124, 130], [108, 130, 20]], '#c47a2a', '#efb964', 1.1) + k.blob(100, 58, 11, '#cf2f20', 8),
  10: (k) => k.plate('#fff', '#eef2f4') + '<circle cx="78" cy="88" r="41" fill="#0b1f18" opacity=".14"/><circle cx="78" cy="84" r="41" fill="#f7d05a"/><circle cx="78" cy="84" r="34" fill="#d8432a"/>' + `<g transform="translate(10 11) scale(.7)">${k.swirl('#ffe3cf')}</g>` + k.leaves([[70, 74, 30], [80, 70, 100]], '#3f8f4f', 0.8) + k.at(128, 122, 12, '<path d="M-32 24L0-30L32 24Z" fill="#b56a28" stroke="#b56a28" stroke-width="7" stroke-linejoin="round"/><path d="M-26 21L0-23L26 21Z" fill="#eab062" stroke="#eab062" stroke-width="5" stroke-linejoin="round"/><path d="M-14 16L4-10M0 18L14 0" stroke="#b56a28" stroke-width="4" stroke-linecap="round"/><path d="M-33 29Q-20 38-8 29T14 30T34 29" stroke="#ffc83a" stroke-width="7" stroke-linecap="round" fill="none"/>'),
  11: (k) => k.plate() + [68, 100, 132].map((x) => `<rect x="${x - 15}" y="54" width="30" height="92" rx="14" fill="#dca457"/>`).join('') + k.blob(100, 100, 45, '#b8321c', 13) + k.shred(k.scatter(44, 40), '#ffd766') + k.shred(k.scatter(20, 36, 102, 98), '#fff1c4') + k.each(k.scatter(8, 38), '<circle r="4" fill="#2d2430"/>') + k.leaves(k.scatter(8, 42, 98, 102), '#4fa65a', 0.8),
  12: (k) => k.plate('#26364a', '#30445c') + k.at(74, 116, -14, [0, 60, 120, 180, 240, 300].map((a) => `<path transform="rotate(${a})" d="M2 1.5L30 1.5A30 30 0 0 1 16.5 25.8Z" fill="#edc678" stroke="#c08a3c" stroke-width="1.5"/>`).join('')) + k.scallions(k.scatter(9, 22, 74, 116)) + k.strips(k.scatter(18, 28, 122, 88), '#6b2f1c', '#b5623a') + k.sesame(k.scatter(14, 28, 122, 88)) + k.blob(80, 64, 17, '#e2512f', 8) + k.leaves([[76, 60, 20], [86, 68, 80]], '#ffb08a', 0.8) + k.scallions(k.scatter(6, 24, 122, 88)),
  13: (k) => k.bowl('#d9472f', '#f0d59a') + k.rice(100, 100, 67, '#e9c47c', '#fbe6b4') + k.peas(k.scatter(16, 58)) + k.carrots(k.scatter(10, 54, 103, 98), 4.5) + k.each(k.scatter(7, 48, 97, 103), '<path d="M-9-3Q0-9 9-2Q7 7-2 6Q-11 5-9-3Z" fill="#ffd14a"/>') + k.shrimp([[72, 80, 20], [122, 74, 120], [132, 118, 200], [84, 128, 300], [102, 100, 60]], 1.05) + k.scallions(k.scatter(10, 50)),
  14: (k) => k.plate() + k.at(88, 106, -20, '<path d="M-44 2Q-44-30-8-32Q30-36 44-10Q50 20 16 28Q-40 34-44 2Z" fill="#b8712a"/><path d="M-38 1Q-38-25-8-27Q27-30 38-9Q43 15 15 23Q-34 28-38 1Z" fill="#e0a04c"/>') + k.each(k.scatter(26, 32, 88, 106), '<circle r="2.4" fill="#c17d31"/>') + k.leaves(k.scatter(18, 27, 126, 74), '#3f8f4f', 1.2) + k.leaves(k.scatter(9, 22, 126, 74), '#6bb04f', 1) + k.tomatoes([[116, 62, 0], [136, 76, 40], [122, 86, 80], [144, 98, 10]]) + k.shred(k.scatter(9, 24, 124, 76)),
  15: (k) => k.bowl('#f3b62f', '#fbf6ea') + k.rice(100, 100, 67) + k.chunks(k.scatter(12, 34, 84, 92), '#d9601a', '#ffb867', 0.95) + k.broccoli([[134, 82, 10], [140, 106, -20], [122, 128, 30]], 1.2) + k.carrots([[120, 106, 0], [140, 126, 0], [104, 136, 0]]) + k.sesame(k.scatter(18, 32, 84, 92)) + k.scallions(k.scatter(7, 34, 84, 92)),
  16: (k) => k.bowl('#26364a', '#8a4a22') + k.noodles(62, ['#f6e3b8', '#ecd29a', '#fdf1d2'], 34, 8) + k.shrimp([[74, 82, 10], [124, 82, 140], [102, 124, 250]], 1.2) + k.leaves([[132, 114, 40], [138, 104, 80], [70, 116, 130], [62, 106, 100]], '#3f8f4f', 1.5) + k.carrots([[98, 74, 0], [84, 134, 0]], 6) + k.scallions(k.scatter(12, 50)),
  17: (k) => k.bowl('#7fa7b8', '#f4d98e') + k.each(k.scatter(8, 48), '<path d="M-15 0Q-15-13 0-13Q16-12 15 1Q14 13-1 13Q-15 12-15 0Z" fill="#fff6df"/><path d="M-8-5Q0-10 7-5" stroke="#ead7a8" stroke-width="3" fill="none" stroke-linecap="round"/>') + k.carrots(k.scatter(8, 58), 5.5) + k.each(k.scatter(9, 56), '<path d="M-6 3A7 7 0 0 1 6 3" fill="none" stroke="#8cc26a" stroke-width="4" stroke-linecap="round"/>') + k.leaves(k.scatter(10, 56), '#3f8f4f', 0.5),
  18: (k) => k.bowl('#b8321c', '#7f2c17') + k.penne(k.scatter(24, 54), '#f3cd70') + k.blob(100, 100, 32, '#8f2f17') + k.each(k.scatter(14, 28), '<ellipse rx="6" ry="4" fill="#5d1c10"/><ellipse cx="-1" cy="-1" rx="3" ry="1.6" fill="#a9492f"/>') + k.blob(104, 95, 13, '#fffaf0', 8) + k.leaves(k.scatter(9, 50), '#2f7d43'),
  19: (k) => k.plate('#dfe9e4', '#f7faf8') + k.gyoza([[70, 78, -30], [98, 68, 0], [128, 80, 30], [82, 104, -12], [114, 106, 14]], 1) + k.broccoli([[76, 136, 0], [98, 140, 10]], 0.95) + k.leaves(k.scatter(5, 14, 122, 136), '#4fa65a', 1.2) + k.carrots([[88, 130, 0], [112, 130, 0]], 5) + '<circle cx="142" cy="122" r="17" fill="#26364a"/><circle cx="142" cy="122" r="13" fill="#4a1f10"/>' + k.scallions([[139, 120, 0], [146, 125, 0]]),
  20: (k) => k.plate('#fff', '#eef2f4') + [[78, 82, -28], [104, 116, 152]].map(([x, y, a]) => k.at(x, y, a, '<path d="M-36 25L0-34L36 25Z" fill="#a9672b" stroke="#a9672b" stroke-width="7" stroke-linejoin="round"/><path d="M-30 21L0-27L30 21Z" fill="#f3d39b" stroke="#f3d39b" stroke-width="5" stroke-linejoin="round"/><path d="M-38 31Q-28 24-18 31T2 31T22 31T38 31" stroke="#4fa65a" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M-32 36H32" stroke="#e06a55" stroke-width="5" stroke-linecap="round"/><path d="M-34 41H34" stroke="#ffd14a" stroke-width="4" stroke-linecap="round"/>', 0.86)).join('') + k.each([[140, 78, 20], [146, 98, 80], [130, 64, 140], [136, 90, 10], [66, 134, 60], [82, 146, 10]], '<ellipse rx="12" ry="9" fill="#f5c84b"/><path d="M-7-2Q0-6 7-1" stroke="#fbe08d" stroke-width="3" fill="none" stroke-linecap="round"/>'),
};

export function plate(id) {
  return `<svg viewBox="0 0 200 200" aria-hidden="true" focusable="false">${DRAW[id](kit(id))}</svg>`;
}
