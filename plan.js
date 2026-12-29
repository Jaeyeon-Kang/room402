// 402호 집 그림. 위에서 내려다본 평면도를 SVG로 그린다.
export const W = 760, H = 470;
export const ROOMS = { kai: [114, 22, 192, 178], zen: [316, 22, 192, 178], bath: [518, 22, 220, 178], entrance: [114, 210, 112, 238], kitchen: [236, 210, 172, 238], living: [408, 210, 330, 238] };
export const SPOT = { kai: [[222, 122], [274, 122]], zen: [[350, 122], [404, 122]], bath: [[574, 128], [640, 128]], entrance: [[170, 272], [170, 326]], door: [[66, 390], [66, 390]], kitchen: [[276, 362], [344, 362]], living: [[556, 300], [636, 352]], out: [[60, 232], [60, 300]] };
// 잠들면 침대(거실이면 소파) 위로 옮긴다
export const BED = { zen: [464, 88], kai: [158, 88], living: [482, 330] };
export const LABEL = { kai: [124, 190], zen: [326, 190], bath: [528, 190], entrance: [124, 234], kitchen: [246, 234], living: [420, 234], out: [12, 44] };
const box = (x, y, w, h, r, fill, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${more}/>`;
const dot = (x, y, r, fill, more = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${more}/>`;
// 가구: 같은 모양의 그림자를 오른쪽 아래에 깐다
const item = (x, y, w, h, r, fill, inside = '') => box(x + 3, y + 5, w, h, r, '#3b2a4a', 'opacity=".16"') + box(x, y, w, h, r, fill) + inside;
const round = (x, y, r, fill, inside = '') => dot(x + 3, y + 5, r, '#3b2a4a', 'opacity=".16"') + dot(x, y, r, fill) + inside;
const plant = (x, y, r) => round(x, y, r * .62, '#c98b62') + [0, 60, 120, 180, 240, 300].map(a => `<ellipse cx="${x}" cy="${y - r * .55}" rx="${r * .3}" ry="${r * .56}" fill="${a % 120 ? '#5fa777' : '#7cbf8c'}" transform="rotate(${a} ${x} ${y})"/>`).join('');
const car = (x, y, c, light) => item(x, y, 30, 58, 9, c) + box(x + 4, y + 15, 22, 11, 3, '#3d4a63') + box(x + 4, y + 42, 22, 8, 3, '#3d4a63') + box(x + 5, y + 27, 20, 14, 2, light) + [x + 3, x + 21].map(a => box(a, y + 1, 6, 4, 2, '#fff3b8')).join('');
const tree = (x, y, r) => dot(x + 4, y + 7, r, '#3b2a4a', 'opacity=".13"') + dot(x, y, r, '#6fb583') + dot(x - r * .25, y - r * .28, r * .62, '#8bcb99') + dot(x - r * .4, y - r * .42, r * .26, '#a9dcb1');
const bed = (x, y, main, light) => item(x, y, 72, 108, 9, '#b98a5e') + box(x + 4, y + 4, 64, 100, 7, '#fff') + box(x + 13, y + 9, 46, 22, 8, '#eef0f7') + box(x + 4, y + 40, 64, 64, 7, main) + box(x + 4, y + 40, 64, 13, 6, light);
const chair = (x, y, c) => round(x, y, 14, c) + dot(x, y, 8, '#ffffff', 'opacity=".25"');
const window_ = (x, y, w, h) => box(x, y, w, h, 2, '#bfe6f5') + box(x, y, w, h, 2, 'none', 'stroke="#fff" stroke-width="1.5"');

export const ART = `<defs>
<pattern id="wood" width="96" height="36" patternUnits="userSpaceOnUse"><rect width="96" height="36" fill="#eccfa4"/><path d="M0 .5H96M0 18.5H96" stroke="#dcb98a" stroke-width="1.4"/><path d="M30 0V18M78 18V36" stroke="#dcb98a" stroke-width="1.4"/></pattern>
<pattern id="wood2" width="84" height="32" patternUnits="userSpaceOnUse"><rect width="84" height="32" fill="#dfc5a6"/><path d="M0 .5H84M0 16.5H84" stroke="#ccad8a" stroke-width="1.4"/><path d="M24 0V16M66 16V32" stroke="#ccad8a" stroke-width="1.4"/></pattern>
<pattern id="tile" width="22" height="22" patternUnits="userSpaceOnUse"><rect width="22" height="22" fill="#e3f1f5"/><path d="M0 .6H22M.6 0V22" stroke="#c8e0e8" stroke-width="1.3"/></pattern>
<pattern id="tile2" width="28" height="28" patternUnits="userSpaceOnUse"><rect width="28" height="28" fill="#f3e9dc"/><path d="M0 .6H28M.6 0V28" stroke="#e2d3c0" stroke-width="1.3"/></pattern>
<pattern id="stone" width="28" height="22" patternUnits="userSpaceOnUse"><rect width="28" height="22" fill="#cbc4c9"/><path d="M0 .6H28M.6 0V22" stroke="#b7aeb6" stroke-width="1.3"/></pattern>
<radialGradient id="lamp"><stop offset="0" stop-color="#ffe9a3" stop-opacity=".75"/><stop offset="1" stop-color="#ffcf5c" stop-opacity=".18"/></radialGradient><linearGradient id="screen"><stop offset="0" stop-color="#8fd0ff" stop-opacity="0"/><stop offset="1" stop-color="#8fd0ff"/></linearGradient></defs>
<clipPath id="town"><rect x="0" y="12" width="112" height="446" rx="14"/></clipPath><g clip-path="url(#town)">${box(0, 12, 112, 446, 0, '#e4ded8')}${box(0, 12, 42, 446, 0, '#7d8394')}${box(42, 12, 5, 446, 0, '#f7f4f0')}
${[...Array(12)].map((_, i) => `<path d="M47 ${30 + i * 38}H112" stroke="#cdc5be" stroke-width="1.6"/>`).join('')}${[62, 100, 138, 176, 214, 252, 290, 328, 436].map(y => box(-3, y, 6, 22, 1, '#fff')).join('')}
${[4, 14, 24, 34].map(x => box(x, 364, 6, 52, 1, '#fff')).join('')}${box(47, 366, 58, 48, 0, '#f4d9b8')}
${car(7, 150, '#e2694f', '#ee8a73')}${box(66, 84, 34, 34, 4, '#b7a48e')}${tree(83, 101, 21)}<rect class="dark" id="k-out" x="0" y="12" width="112" height="446" fill="#231d4d" opacity="0"/></g>
${box(108, 22, 646, 446, 16, '#3b2a4a', 'opacity=".18"')}${box(104, 12, 644, 446, 14, '#fffaf3')}
${box(114, 22, 192, 178, 4, 'url(#wood2)')}${box(316, 22, 192, 178, 4, 'url(#wood)')}${box(518, 22, 220, 178, 4, 'url(#tile)')}${box(114, 210, 112, 238, 4, 'url(#wood)')}${box(236, 210, 172, 238, 4, 'url(#tile2)')}${box(408, 210, 330, 238, 4, 'url(#wood)')}${box(114, 356, 112, 92, 4, 'url(#stone)')}${box(114, 352, 112, 6, 0, '#b98a5e')}
${[[114, 22, 192], [316, 22, 192], [518, 22, 220], [114, 210, 112], [236, 210, 502]].map(([x, y, w]) => box(x, y, w, 7, 0, '#3b2a4a', 'opacity=".12"')).join('')}
${[[114, 22, 178], [316, 22, 178], [518, 22, 178], [114, 210, 238], [236, 210, 238]].map(([x, y, h]) => box(x, y, 5, h, 0, '#3b2a4a', 'opacity=".08"')).join('')}
${window_(206, 14, 76, 6)}${window_(330, 14, 76, 6)}${window_(500, 450, 170, 6)}
${box(150, 199, 38, 12, 0, 'url(#wood)')}${box(342, 199, 38, 12, 0, 'url(#tile2)')}${box(542, 199, 38, 12, 0, 'url(#tile)')}${box(225, 262, 12, 46, 0, 'url(#wood)')}${box(103, 368, 12, 44, 0, 'url(#stone)')}

${bed(122, 30, '#5f6fcf', '#7f8ce0')}${item(212, 29, 86, 34, 5, '#8a6a58')}${box(236, 33, 34, 22, 3, '#3d3a4e')}${box(239, 36, 28, 14, 2, '#a9c4ee')}${dot(286, 42, 6, '#f6d983')}${box(217, 36, 13, 17, 2, '#fff')}${chair(253, 80, '#4a4a63')}${item(280, 150, 20, 44, 4, '#a37f69')}
<ellipse cx="378" cy="124" rx="52" ry="32" fill="#f7dfae"/><ellipse cx="378" cy="124" rx="43" ry="25" fill="none" stroke="#fff" stroke-width="2.5" opacity=".8"/>
${bed(428, 30, '#f0b63a', '#f8cf73')}${item(324, 29, 92, 34, 5, '#c08f62')}${box(350, 32, 40, 8, 2, '#3d3a4e')}${box(330, 34, 12, 22, 3, '#55506b')}${box(398, 34, 12, 22, 3, '#55506b')}${dot(336, 50, 3.4, '#a9a3c4')}${dot(404, 50, 3.4, '#a9a3c4')}${box(353, 46, 34, 9, 2, '#fff')}${chair(370, 78, '#d9803f')}${plant(492, 170, 17)}
${item(630, 30, 100, 60, 16, '#fff')}${box(638, 38, 84, 44, 13, '#a9def0')}<path d="M650 52q9-6 18 0t18 0 18 0M656 68q9-6 18 0t18 0" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".85"/>${item(526, 29, 46, 32, 6, '#fff')}<ellipse cx="549" cy="46" rx="15" ry="9" fill="#c6e6f0"/>${dot(549, 35, 2.6, '#8d97a8')}
${item(580, 29, 42, 42, 7, '#f6f7fb')}${dot(601, 52, 13, '#c9d3e0')}<circle id="wash" cx="601" cy="52" r="9.5" fill="#8b97ab"/>${dot(588, 35, 2.4, '#8d97a8')}
${item(704, 116, 26, 14, 4, '#fff')}<ellipse cx="717" cy="146" rx="13" ry="17" fill="#fff"/><ellipse cx="717" cy="147" rx="8" ry="11" fill="#d7ebf2"/>${box(652, 98, 46, 22, 7, '#f4b9a7')}
${item(200, 366, 22, 74, 4, '#a9805c')}${plant(211, 380, 11)}${[[128, 370, '#3d3a4e'], [128, 416, '#e08a4a']].map(([x, y, c]) => box(x, y, 9, 22, 4.5, c) + box(x + 13, y, 9, 22, 4.5, c)).join('')}
${item(240, 408, 164, 36, 5, '#f7f3ee')}${box(240, 440, 164, 4, 0, '#d9cbbb')}${box(250, 414, 46, 22, 5, '#c3ccd6')}${box(254, 418, 38, 14, 4, '#dfe6ec')}${box(308, 413, 48, 24, 4, '#45425a')}${dot(320, 425, 7.5, '#6b6785')}${dot(343, 425, 7.5, '#6b6785')}${box(364, 412, 34, 24, 4, '#e2e5ec')}${box(368, 416, 20, 16, 2, '#6b6785')}
${item(240, 318, 34, 34, 5, '#e9edf3', '<path d="M240 330h34" stroke="#c3ccd6" stroke-width="2"/>')}${chair(322, 252, '#e3a86a')}${chair(322, 326, '#e3a86a')}${item(290, 262, 64, 52, 10, '#d59f6b')}${dot(306, 278, 6, '#fff')}${dot(338, 298, 6, '#7f8ce0')}${box(326, 272, 16, 12, 2, '#fff', 'transform="rotate(12 334 278)"')}
${box(516, 266, 168, 126, 18, '#d8dcf5')}${box(525, 275, 150, 108, 12, 'none', 'stroke="#fff" stroke-width="3" opacity=".8"')}
${item(452, 262, 54, 134, 14, '#6d9a94')}${box(458, 268, 14, 122, 7, '#5b857f')}${box(474, 272, 28, 56, 8, '#86b3ad')}${box(474, 331, 28, 56, 8, '#86b3ad')}${box(476, 276, 20, 20, 6, '#f8cf73', 'transform="rotate(10 486 286)"')}
${item(580, 304, 44, 52, 9, '#c08f62')}${box(588, 312, 14, 18, 2, '#fff', 'transform="rotate(-8 595 321)"')}${dot(611, 340, 5.5, '#f4b9a7')}
${item(712, 268, 22, 122, 4, '#a9805c')}<rect id="tv" x="714" y="282" width="7" height="94" rx="3" fill="#3d3a4e"/><path id="glow" d="M713 282L630 256V402L713 376Z" fill="url(#screen)" opacity="0"/>
${item(600, 212, 92, 22, 4, '#b98a5e')}${['#d9803f', '#5f6fcf', '#6fb583', '#f0b63a', '#8a6a58', '#c6e6f0', '#e08a8a'].map((c, i) => box(606 + i * 11.5, 215, 9, 15, 1.5, c)).join('')}${plant(716, 236, 19)}
${Object.entries(ROOMS).map(([k, [x, y, w, h]]) => `<rect class="dark" id="k-${k}" x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="#231d4d" opacity="0"/><rect class="dark" id="l-${k}" x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="url(#lamp)" opacity="0"/>`).join('')}
${[['kai', 150, 202], ['zen', 342, 202], ['bath', 542, 202]].map(([k, x, y]) => `<rect class="door" id="d-${k}" x="${x}" y="${y}" width="38" height="7" rx="2" fill="#a9714a" data-x="${x}" data-y="${y}"/>`).join('')}<rect x="105" y="368" width="7" height="44" rx="2" fill="#a9714a"/>`;
