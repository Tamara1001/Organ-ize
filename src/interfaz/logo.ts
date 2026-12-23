// El logo, dibujado a mano: letras de trazo grueso apiladas en varios contornos, un hueso de guion y el corazón de mascota.
export const LETRAS: [string, string][] = [
  ['M190 132C236 132 256 166 256 208S236 284 190 284 124 250 124 208 144 132 190 132Z', 'rotate(-7 190 208)'],
  ['M316 196V282M316 236Q320 197 360 199', 'rotate(4 330 240)'],
  ['M430 197a43 43 0 1 0 .1 0M473 198V304Q473 350 428 350 402 350 388 335', 'rotate(-3 430 260)'],
  ['M556 194a46 46 0 1 0 .1 0M607 196V262Q607 284 630 283', 'rotate(4 575 240)'],
  ['M682 198V283M682 240Q684 198 718 198T754 240V283', 'rotate(-3 718 240)'],
];
export const FINAL: [string, string][] = [
  ['M930 204V283', 'rotate(5 930 240)'],
  ['M986 199H1050L986 282H1054', 'rotate(-4 1020 240)'],
  ['M1106 238H1196Q1196 182 1151 182 1104 182 1104 235T1153 288Q1180 288 1194 270', 'rotate(5 1150 240)'],
];
export const HUESO = 'M818 252L870 240M814 235a.1.1 0 0 0 .1 0M820 268a.1.1 0 0 0 .1 0M867 224a.1.1 0 0 0 .1 0M874 256a.1.1 0 0 0 .1 0';
export const PUNTO = 'M937 146a.1.1 0 0 0 .1 0';
const trazo = (l: [string, string][], color: string, w: number) => l.map(([d, t]) => `<path d="${d}" transform="${t}" stroke="${color}" stroke-width="${w}"/>`).join('');
const uno = (d: string, color: string, w: number) => `<path d="${d}" stroke="${color}" stroke-width="${w}"/>`;
const capa = (color: string, mas: number) => trazo(LETRAS, color, 41 + mas) + trazo(FINAL, color, 38 + mas) + uno(HUESO, color, 30 + mas) + uno(PUNTO, color, 42 + mas);

export const CUERPO = 'M-62-6C-84 30-58 84-8 112 6 120 20 116 32 104 72 70 88 28 70-8 56-36 22-38 4-22-14-42-48-34-62-6Z';
export const TUBOS = 'M-6-22C-12-74 34-86 44-46M-34-24V-70M34-24C42-40 58-46 74-50';
/** Corazón anatómico con cara. El origen queda en el medio del cuerpo. */
const corazon = (fino = false) => `<g fill="none" stroke-linecap="round" stroke-linejoin="round">
  ${fino ? '' : `<path d="${TUBOS}" stroke="#4d0816" stroke-width="62"/><path d="${CUERPO}" stroke="#4d0816" stroke-width="40" fill="#4d0816"/><path d="${TUBOS}" stroke="#fff" stroke-width="50"/><path d="${CUERPO}" stroke="#fff" stroke-width="28" fill="#fff"/>`}
  <path d="${TUBOS}" stroke="#7a0d20" stroke-width="36"/><path d="${CUERPO}" stroke="#7a0d20" stroke-width="13" fill="#7a0d20"/>
  <path d="M-34-20V-70" stroke="#5b8fe0" stroke-width="24"/><path d="M34-24C42-40 58-46 74-50" stroke="#5b8fe0" stroke-width="24"/><path d="M-6-18C-12-74 34-86 44-46" stroke="#ff5a5a" stroke-width="24"/>
  <path d="M-42-52V-68M66-52L74-54" stroke="#a9c9ff" stroke-width="6"/><path d="M-2-54C4-66 18-70 28-66" stroke="#ffb3ad" stroke-width="6"/>
  <path d="${CUERPO}" fill="url(#lg-corazon)"/><path d="M30 98C62 70 78 34 66 2" stroke="#b30f2b" stroke-width="9" opacity=".55"/>
  <path d="M-52 2C-46-14-32-18-22-16" stroke="#fff" stroke-width="10" opacity=".9"/><path d="M-58 20v1" stroke="#fff" stroke-width="9" opacity=".9"/>
  <ellipse cx="-24" cy="30" rx="11" ry="15" fill="#3a0610"/><ellipse cx="34" cy="26" rx="11" ry="15" fill="#3a0610"/>
  <circle cx="-20" cy="24" r="5" fill="#fff"/><circle cx="38" cy="20" r="5" fill="#fff"/><circle cx="-28" cy="36" r="2.500" fill="#fff"/><circle cx="30" cy="32" r="2.500" fill="#fff"/>
  <path d="M-4 44Q-2 64 9 63 20 61 18 42Z" fill="#7a0d20" stroke="#3a0610" stroke-width="5"/><path d="M3 58Q9 52 15 57" stroke="#ff8f8f" stroke-width="5"/>
  <ellipse cx="-42" cy="48" rx="10" ry="6" fill="#ffb0a8" opacity=".85"/><ellipse cx="50" cy="43" rx="10" ry="6" fill="#ffb0a8" opacity=".85"/></g>`;
const chispa = (x: number, y: number, r: number) => `<path d="M${x} ${y - r}Q${x + r * 0.16} ${y - r * 0.16} ${x + r} ${y}Q${x + r * 0.16} ${y + r * 0.16} ${x} ${y + r}Q${x - r * 0.16} ${y + r * 0.16} ${x - r} ${y}Q${x - r * 0.16} ${y - r * 0.16} ${x} ${y - r}Z" fill="#fff" stroke="#4d0816" stroke-width="9" paint-order="stroke" stroke-linejoin="round"/>`;

export const LOGO = `<svg class="logo" viewBox="56 -34 1210 460" role="img" aria-label="Organ-ize"><defs>
  <linearGradient id="lg-rojo" gradientUnits="userSpaceOnUse" x1="0" y1="110" x2="0" y2="360"><stop offset="0" stop-color="#ff7a6b"/><stop offset=".46" stop-color="#f5343f"/><stop offset=".47" stop-color="#e0162f"/><stop offset="1" stop-color="#c00a2a"/></linearGradient>
  <linearGradient id="lg-blanco" gradientUnits="userSpaceOnUse" x1="0" y1="170" x2="0" y2="306"><stop offset=".45" stop-color="#fff"/><stop offset=".46" stop-color="#ffe3e0"/><stop offset="1" stop-color="#ffc4c1"/></linearGradient>
  <radialGradient id="lg-corazon" cx=".36" cy=".28" r=".85"><stop offset="0" stop-color="#ff7f73"/><stop offset=".55" stop-color="#f2303d"/><stop offset="1" stop-color="#cf1130"/></radialGradient></defs>
  <g fill="none" stroke-linecap="round" stroke-linejoin="round">
    <g transform="translate(0 13)">${capa('#4d0816', 62)}</g>${capa('#4d0816', 62)}${capa('#fff', 42)}${capa('#8f0f26', 16)}
    ${trazo(LETRAS, 'url(#lg-rojo)', 41)}${trazo(FINAL, 'url(#lg-blanco)', 36)}${uno(HUESO, '#fff', 28)}${uno(PUNTO, '#ff4350', 40)}
    <g stroke="#fff" stroke-width="8" opacity=".85"><path d="M140 176Q150 146 176 140M148 192v1M305 200v18M398 218Q405 204 418 200M526 216Q533 203 546 199M671 200v18"/><path d="M929 138l1 0"/></g>
  </g>
  <g class="logo-corazon"><g transform="translate(806 84) rotate(9) scale(.94)">${corazon()}</g></g>
  ${chispa(286, 96, 30)}${chispa(338, 134, 15)}${chispa(1090, 104, 26)}</svg>`;
/** Solo la mascota, para el ícono de la pestaña. */
export const MASCOTA = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-92 -104 188 232"><defs><radialGradient id="lg-corazon" cx=".36" cy=".28" r=".85"><stop offset="0" stop-color="#ff7f73"/><stop offset=".55" stop-color="#f2303d"/><stop offset="1" stop-color="#cf1130"/></radialGradient></defs>${corazon(true)}</svg>`;
