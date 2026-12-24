// Relief artwork for the medals, painted on a 2D canvas. The outer edge is 1000 units from the
// centre. `tone(height, polish, enamel)` returns the fill for a level; painters go low to high.

export const face = getComputedStyle(document.documentElement).getPropertyValue('--display') || 'system-ui, sans-serif';

// Lettering set around a circle. `at` is the middle of the text in radians, clockwise from the top.
export function arc(g, text, { r, at = 0, size, weight = 700, under = false, track = 0, span = 9 }) {
  const set = s => { g.font = `${weight} ${s}px ${face}`; };
  set(size);
  const measure = () => [...text].map((c, i) => g.measureText(text.slice(0, i + 1)).width - g.measureText(text.slice(0, i)).width + track * size);
  let widths = measure(), total = widths.reduce((a, b) => a + b, 0) - track * size;
  if (total / r > span) { size *= span * r / total; set(size); widths = measure(); total = widths.reduce((a, b) => a + b, 0) - track * size; }
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  let x = -total / 2;
  [...text].forEach((c, i) => {
    const w = widths[i] - track * size, a = at + (x + w / 2) / r * (under ? -1 : 1);
    g.save();
    g.rotate(a);
    g.translate(0, -r);
    if (under) g.rotate(Math.PI);
    g.fillText(c, 0, size * .36);
    g.restore();
    x += widths[i];
  });
}

export function disc(g, r) { g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); }

// The Super AI Engineer 2021 gold medal, traced from the real one.
const TOP = [
  [[577, 500], [577, 455], [557, 430], [557, 308]], [[628, 500], [628, 410], [608, 385], [608, 342]],
  [[678, 500], [678, 395], [660, 370], [660, 308]], [[729, 500], [735, 310], [750, 290], [750, 234, 1]],
  [[780, 500], [780, 328]], [[780, 445], [806, 420], [806, 345]],
  [[830, 500], [830, 480], [860, 440], [860, 260]], [[880, 500], [880, 480], [910, 445], [910, 316]],
  [[577, 970], [577, 1010], [557, 1035], [557, 1173]], [[628, 970], [628, 1040], [608, 1065], [608, 1135]],
  [[678, 970], [678, 1102]], [[678, 1065], [658, 1085], [658, 1135]],
  [[729, 970], [729, 1050], [741, 1070], [741, 1233, 1]], [[780, 970], [780, 1070], [791, 1095], [791, 1170]],
  [[830, 970], [830, 1045], [841, 1070], [841, 1133]], [[880, 970], [880, 1040], [890, 1060], [890, 1170]],
];
const SIDE = [
  [[475, 582], [400, 582], [385, 573], [248, 573]], [[475, 633], [380, 633], [362, 623], [290, 623]],
  [[475, 684], [345, 684], [330, 673], [290, 673]], [[475, 735], [290, 735], [262, 760], [186, 760]],
  [[475, 786], [335, 786]], [[410, 786], [390, 802], [293, 802]],
  [[475, 837], [440, 837], [425, 853], [343, 853]], [[475, 888], [465, 888], [445, 902], [254, 902]],
  [[985, 582], [1000, 582], [1030, 558], [1215, 558]], [[985, 633], [1030, 633], [1060, 607], [1185, 607]],
  [[985, 684], [1040, 684], [1070, 658], [1185, 658]], [[985, 735], [1125, 735], [1155, 758], [1195, 758], [1220, 732], [1272, 732]],
  [[985, 786], [1118, 786]], [[1050, 786], [1070, 803], [1147, 803]],
  [[985, 837], [1010, 837], [1035, 853], [1215, 853]], [[985, 888], [1000, 888], [1025, 902], [1215, 902]],
];
export function superAI(g, tone, { ground = true, wire = 7 } = {}) {
  if (ground) {
    g.fillStyle = tone(.62, 1, 0); disc(g, 1000);
    g.fillStyle = tone(.7, 1, 0); disc(g, 832);
    g.fillStyle = tone(.26, 0, 0); disc(g, 812);
  }
  g.fillStyle = tone(1, .8, 0);
  arc(g, 'SUPER AI ENGINEER 2021', { r: 912, size: 118, weight: 800, track: .05, span: 1.95 });
  arc(g, 'Artificial Intelligence Association of Thailand (AIAT)', { r: 912, at: Math.PI, size: 100, weight: 700, under: true, track: .02, span: 2.92 });
  g.save();
  g.scale(1000 / 713, 1000 / 713);
  g.translate(-730, -735);
  g.lineJoin = g.lineCap = 'round';
  g.strokeStyle = g.fillStyle = tone(.62, .9, 0);
  for (const line of [...TOP, ...SIDE]) {
    g.lineWidth = wire;
    g.beginPath();
    line.forEach(([x, y]) => g.lineTo(x, y));
    g.stroke();
    const [x, y, big] = line.at(-1);
    g.beginPath(); g.arc(x, y, big ? 10 : 10.5, 0, 7); g.fill();
    if (big) { g.lineWidth = 7; g.beginPath(); g.arc(x, y, 21, 0, 7); g.stroke(); }
  }
  g.strokeStyle = g.fillStyle = tone(.85, 1, 0);
  g.lineWidth = 23;
  for (let i = 0; i < 7; i++) {
    const x = 577 + i * 50.5, y = 582 + i * 51;
    for (const [a, b, c, d] of [[x, 498, x, 540], [x, 930, x, 970], [473, y, 510, y], [950, y, 985, y]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }
  }
  const frame = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  g.lineWidth = 31; frame(513, 539, 432, 391, 36); g.stroke();
  if (ground) { g.fillStyle = tone(.3, 0, 0); frame(528, 554, 402, 361, 22); g.fill(); }
  g.lineWidth = 13; frame(549, 574, 360, 321, 20); g.stroke();
  g.fillStyle = tone(.9, 1, 0);
  g.textAlign = 'center';
  const word = (text, x, y, size, width) => { g.font = `italic 800 ${size}px ${face}`; g.save(); g.translate(x, y); g.scale(width / g.measureText(text).width, 1); g.fillText(text, 0, 0); g.restore(); };
  word('SUPER', 727, 641, 56, 205);
  word('AI', 727, 787, 148, 172);
  word('ENGINEER', 729, 869, 58, 306);
  g.restore();
}
