import { COLORS, FONT_MONO, FONT_SANS } from './theme.mjs';

const CARD_RADIUS = 22;
const PANEL_INSET = 28;
const PANEL_RADIUS = 18;

const XML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' };

export function escapeXml(value) {
  return String(value).replace(/[&<>"']/g, (char) => XML_ESCAPES[char]);
}

const BASE_STYLE = `
text{font-family:${FONT_SANS}}
.mono{font-family:${FONT_MONO}}
.fade{animation:fade-up .7s cubic-bezier(.2,.7,.2,1) both}
.cursor{animation:blink 1.1s steps(1) infinite}
.twinkle{animation:twinkle 4.2s ease-in-out infinite}
.nebula-drift{transform-box:fill-box;transform-origin:center;animation:nebula-drift 14s ease-in-out infinite}
.meteor{opacity:0;animation:shoot 12s linear infinite}
@keyframes fade-up{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@keyframes blink{50%{opacity:0}}
@keyframes twinkle{0%,100%{opacity:.22}50%{opacity:.95}}
@keyframes nebula-drift{0%,100%{opacity:.82;transform:scale(1)}50%{opacity:1;transform:scale(1.035)}}
@keyframes shoot{0%{opacity:0;transform:translate(0,0)}3%{opacity:.95}11%{opacity:0;transform:translate(210px,82px)}100%{opacity:0;transform:translate(210px,82px)}}
@media (prefers-reduced-motion: reduce){*{animation:none!important}.meteor{display:none}}
`;

export function svgDocument({ width, height, title, body, style = '' }) {
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(title)}">`,
    `<title>${escapeXml(title)}</title>`,
    `<style>${BASE_STYLE}${style}</style>`,
    body,
    '</svg>',
  ].join('');
}

function radial(id, color, opacity, midColor = color, midOpacity = opacity * 0.3) {
  return `<radialGradient id="${id}"><stop offset="0" stop-color="${color}" stop-opacity="${opacity}"/><stop offset=".55" stop-color="${midColor}" stop-opacity="${Number(midOpacity).toFixed(2)}"/><stop offset="1" stop-color="${midColor}" stop-opacity="0"/></radialGradient>`;
}

/** Deterministic starfield generator using an LCG PRNG seeded by dimensions. */
export function generateStarfield(width, height, count = 48) {
  let seed = (width * 31 + height) >>> 0;
  const next = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const stars = [];
  for (let i = 0; i < count; i += 1) {
    const cx = Math.round(next() * width * 10) / 10;
    const cy = Math.round(next() * height * 10) / 10;
    const r = (0.6 + next() * 0.9).toFixed(2);
    const opacity = (0.22 + next() * 0.63).toFixed(2);
    const dur = (3.4 + next() * 2.4).toFixed(1);
    const delay = (next() * 4).toFixed(1);
    const fill = i % 2 === 0 ? '#ffffff' : '#dbeafe';
    const anim = i % 4 === 0 ? ` class="twinkle" style="animation-duration:${dur}s;animation-delay:${delay}s"` : '';
    stars.push(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" opacity="${opacity}"${anim}/>`);
  }
  return stars.join('');
}

/** Deterministic shooting star generator for occasional diagonal silver-ice streaks. */
export function generateShootingStars(width, height) {
  let seed = (width * 73 + height * 17) >>> 0;
  const next = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const count = height >= 350 ? 3 : 2;
  const meteors = [];
  for (let i = 0; i < count; i += 1) {
    const x = Math.round(width * (0.08 + next() * 0.54));
    const y = Math.round(height * (0.06 + next() * 0.49));
    const dur = (10 + i * 4.5 + next() * 1.5).toFixed(1);
    const delay = (1.5 + i * 4.2).toFixed(1);
    meteors.push(
      `<g class="meteor" style="animation-duration:${dur}s;animation-delay:${delay}s">`
      + `<g transform="translate(${x} ${y}) rotate(21)">`
      + '<line x1="-88" y1="0" x2="0" y2="0" stroke="url(#meteor-tail)" stroke-width="1.8" stroke-linecap="round"/>'
      + '<circle cx="0" cy="0" r="1.8" fill="#ffffff"/>'
      + '</g></g>',
    );
  }
  return meteors.join('');
}

export function cardFrame({ width, height, panel = false, stars = 48 }) {
  const defs = [
    '<defs>',
    `<linearGradient id="card-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${COLORS.void}"/><stop offset=".5" stop-color="${COLORS.space}"/><stop offset="1" stop-color="${COLORS.nebula}"/></linearGradient>`,
    `<linearGradient id="chrome-stroke" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".28" stop-color="${COLORS.accentSoft}"/><stop offset=".52" stop-color="${COLORS.chromeLight}"/><stop offset=".76" stop-color="${COLORS.chromeDark}"/><stop offset="1" stop-color="${COLORS.accent}"/></linearGradient>`,
    `<linearGradient id="chrome-text" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="${COLORS.accent}"/><stop offset=".52" stop-color="${COLORS.accentSoft}"/><stop offset=".7" stop-color="${COLORS.chromeLight}"/><stop offset="1" stop-color="${COLORS.chromeMid}"/></linearGradient>`,
    `<linearGradient id="cosmic-trail" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff" stop-opacity="0"/><stop offset=".45" stop-color="${COLORS.accent}" stop-opacity=".85"/><stop offset=".65" stop-color="${COLORS.cosmicIce}" stop-opacity=".9"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></linearGradient>`,
    `<linearGradient id="meteor-tail" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff" stop-opacity="0"/><stop offset=".65" stop-color="${COLORS.cosmicIce}" stop-opacity=".65"/><stop offset="1" stop-color="#ffffff" stop-opacity="1"/></linearGradient>`,
    radial('neb-indigo', '#2563eb', 0.38, '#1e1b4b', 0.16),
    radial('neb-violet', '#6366f1', 0.28, '#312e81', 0.10),
    radial('neb-silver', COLORS.cosmicIce, 0.26, COLORS.accentSoft, 0.10),
    '<filter id="nebula-blur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="16"/></filter>',
    `<clipPath id="card-clip"><rect width="${width}" height="${height}" rx="${CARD_RADIUS}"/></clipPath>`,
    '</defs>',
  ].join('');
  const cx1 = (width * 0.72).toFixed(1);
  const cy1 = (height * 0.34).toFixed(1);
  const cx2 = (width * 0.36).toFixed(1);
  const cy2 = (height * 0.64).toFixed(1);
  const background = [
    '<g clip-path="url(#card-clip)">',
    `<rect width="${width}" height="${height}" fill="url(#card-bg)"/>`,
    `<ellipse cx="${width * 0.78}" cy="${height * 0.2}" rx="${width * 0.34}" ry="${height * 0.58}" fill="url(#neb-indigo)"/>`,
    `<ellipse cx="${width * 0.22}" cy="${height * 0.78}" rx="${width * 0.32}" ry="${height * 0.52}" fill="url(#neb-violet)"/>`,
    `<ellipse cx="${width * 0.52}" cy="${height * 0.48}" rx="${width * 0.24}" ry="${height * 0.42}" fill="url(#neb-silver)"/>`,
    '<g class="nebula-drift" filter="url(#nebula-blur)">',
    `<path d="M ${(width * 0.08).toFixed(1)} ${(height * 0.85).toFixed(1)} Q ${(width * 0.45).toFixed(1)} ${(height * 0.42).toFixed(1)} ${(width * 0.92).toFixed(1)} ${(height * 0.14).toFixed(1)}" fill="none" stroke="#3b82f6" stroke-width="${Math.round(height * 0.18)}" stroke-opacity=".28" stroke-linecap="round"/>`,
    `<ellipse cx="${cx1}" cy="${cy1}" rx="${(width * 0.18).toFixed(1)}" ry="${(height * 0.22).toFixed(1)}" fill="#818cf8" fill-opacity=".26" transform="rotate(-18 ${cx1} ${cy1})"/>`,
    `<ellipse cx="${cx2}" cy="${cy2}" rx="${(width * 0.15).toFixed(1)}" ry="${(height * 0.14).toFixed(1)}" fill="#e0f2fe" fill-opacity=".24" transform="rotate(14 ${cx2} ${cy2})"/>`,
    '</g>',
    generateStarfield(width, height, stars),
    generateShootingStars(width, height),
    '</g>',
  ].join('');
  const border = `<rect x=".75" y=".75" width="${width - 1.5}" height="${height - 1.5}" rx="${CARD_RADIUS}" fill="none" stroke="url(#chrome-stroke)" stroke-opacity=".65" stroke-width="1.5"/>`;
  const inner = panel
    ? `<rect class="panel" x="${PANEL_INSET}" y="${PANEL_INSET}" width="${width - PANEL_INSET * 2}" height="${height - PANEL_INSET * 2}" rx="${PANEL_RADIUS}" fill="#03050a" fill-opacity=".42" stroke="${COLORS.chromeMid}" stroke-opacity=".22"/>`
    : '';
  return `${defs}${background}${border}${inner}`;
}

export function fadeDelay(ms) {
  return `class="fade" style="animation-delay:${ms}ms"`;
}
