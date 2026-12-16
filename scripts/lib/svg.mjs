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
@keyframes fade-up{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@keyframes blink{50%{opacity:0}}
@keyframes twinkle{0%,100%{opacity:.22}50%{opacity:.95}}
@media (prefers-reduced-motion: reduce){*{animation:none!important}}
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

function radial(id, color, opacity) {
  return `<radialGradient id="${id}"><stop offset="0" stop-color="${color}" stop-opacity="${opacity}"/><stop offset=".6" stop-color="${color}" stop-opacity="${(opacity * 0.3).toFixed(3)}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`;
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

export function cardFrame({ width, height, panel = false, stars = 48 }) {
  const defs = [
    '<defs>',
    `<linearGradient id="card-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${COLORS.void}"/><stop offset=".5" stop-color="${COLORS.space}"/><stop offset="1" stop-color="${COLORS.nebula}"/></linearGradient>`,
    `<linearGradient id="chrome-stroke" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".28" stop-color="${COLORS.accentSoft}"/><stop offset=".52" stop-color="${COLORS.chromeLight}"/><stop offset=".76" stop-color="${COLORS.chromeDark}"/><stop offset="1" stop-color="${COLORS.accent}"/></linearGradient>`,
    `<linearGradient id="chrome-text" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="${COLORS.accent}"/><stop offset=".52" stop-color="${COLORS.accentSoft}"/><stop offset=".7" stop-color="${COLORS.chromeLight}"/><stop offset="1" stop-color="${COLORS.chromeMid}"/></linearGradient>`,
    `<linearGradient id="cosmic-trail" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff" stop-opacity="0"/><stop offset=".45" stop-color="${COLORS.accent}" stop-opacity=".85"/><stop offset=".65" stop-color="${COLORS.cosmicIce}" stop-opacity=".9"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></linearGradient>`,
    radial('orb-silver', COLORS.accent, 0.2),
    radial('orb-ice', COLORS.cosmicBlue, 0.15),
    radial('orb-slate', COLORS.muted, 0.18),
    '<filter id="nebula-blur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="22"/></filter>',
    `<clipPath id="card-clip"><rect width="${width}" height="${height}" rx="${CARD_RADIUS}"/></clipPath>`,
    '</defs>',
  ].join('');
  const background = [
    '<g clip-path="url(#card-clip)">',
    `<rect width="${width}" height="${height}" fill="url(#card-bg)"/>`,
    `<ellipse cx="${width * 0.22}" cy="0" rx="${width * 0.3}" ry="${height * 0.6}" fill="url(#orb-silver)"/>`,
    `<ellipse cx="${width * 0.55}" cy="${height}" rx="${width * 0.28}" ry="${height * 0.35}" fill="url(#orb-ice)"/>`,
    `<ellipse cx="${width}" cy="${height * 0.85}" rx="${width * 0.16}" ry="${height * 0.45}" fill="url(#orb-slate)"/>`,
    '<g filter="url(#nebula-blur)" opacity=".42">',
    `<ellipse cx="${width * 0.72}" cy="${height * 0.28}" rx="${width * 0.18}" ry="${height * 0.22}" fill="${COLORS.cosmicBlue}" fill-opacity=".22" transform="rotate(-18 ${(width * 0.72).toFixed(1)} ${(height * 0.28).toFixed(1)})"/>`,
    `<ellipse cx="${width * 0.34}" cy="${height * 0.72}" rx="${width * 0.2}" ry="${height * 0.16}" fill="${COLORS.accent}" fill-opacity=".14" transform="rotate(14 ${(width * 0.34).toFixed(1)} ${(height * 0.72).toFixed(1)})"/>`,
    '</g>',
    generateStarfield(width, height, stars),
    '</g>',
  ].join('');
  const border = `<rect x=".75" y=".75" width="${width - 1.5}" height="${height - 1.5}" rx="${CARD_RADIUS}" fill="none" stroke="url(#chrome-stroke)" stroke-opacity=".65" stroke-width="1.5"/>`;
  const inner = panel
    ? `<rect class="panel" x="${PANEL_INSET}" y="${PANEL_INSET}" width="${width - PANEL_INSET * 2}" height="${height - PANEL_INSET * 2}" rx="${PANEL_RADIUS}" fill="#03050a" fill-opacity=".65" stroke="${COLORS.chromeMid}" stroke-opacity=".22"/>`
    : '';
  return `${defs}${background}${border}${inner}`;
}

export function fadeDelay(ms) {
  return `class="fade" style="animation-delay:${ms}ms"`;
}
