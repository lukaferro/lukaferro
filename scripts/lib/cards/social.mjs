import { cardFrame, escapeXml, fadeDelay, svgDocument } from '../svg.mjs';
import { CARD_WIDTH, COLORS } from '../theme.mjs';

const HEIGHT = 172;
const BUTTON = { width: 250, height: 56, gap: 20 };

const SOCIAL_DEFS = `<defs><linearGradient id="button-edge" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".9"/><stop offset=".5" stop-color="${COLORS.accentSoft}" stop-opacity=".45"/><stop offset="1" stop-color="${COLORS.cosmicIce}" stop-opacity=".85"/></linearGradient></defs>`;

const SOCIAL_STYLE = `
.signal-pulse{animation:signal-pulse 4s ease-in-out infinite}
@keyframes signal-pulse{0%,100%{opacity:.6}50%{opacity:1}}
`;

function renderIcon(label, cx, cy) {
  const key = label.trim().toLowerCase();
  if (key === 'github') {
    return `<path d="M ${cx - 4} ${cy - 4} L ${cx - 8} ${cy} L ${cx - 4} ${cy + 4} M ${cx + 4} ${cy - 4} L ${cx + 8} ${cy} L ${cx + 4} ${cy + 4} M ${cx + 1.5} ${cy - 5} L ${cx - 1.5} ${cy + 5}" fill="none" stroke="${COLORS.ink}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  if (key === 'portfolio') {
    return [
      `<circle cx="${cx}" cy="${cy}" r="4.5" fill="none" stroke="${COLORS.cosmicIce}" stroke-width="1.6"/>`,
      `<ellipse cx="${cx}" cy="${cy}" rx="9.5" ry="3.5" fill="none" stroke="${COLORS.ink}" stroke-width="1.4" transform="rotate(-28 ${cx} ${cy})"/>`,
    ].join('');
  }
  return `<text x="${cx}" y="${cy + 5}" text-anchor="middle" font-size="14" font-weight="800" fill="${COLORS.ink}">${escapeXml(label.charAt(0))}</text>`;
}

function renderButton(link, x, y, index) {
  const iconX = x + 32;
  const iconY = y + BUTTON.height / 2;
  return [
    `<g ${fadeDelay(100 + index * 100)}>`,
    `<rect x="${x}" y="${y}" width="${BUTTON.width}" height="${BUTTON.height}" rx="${BUTTON.height / 2}" fill="${COLORS.surface}" fill-opacity=".9" stroke="url(#button-edge)" stroke-width="2"/>`,
    `<circle cx="${iconX}" cy="${iconY}" r="15" fill="${COLORS.track}" stroke="${COLORS.chromeMid}" stroke-opacity=".4"/>`,
    renderIcon(link.label, iconX, iconY),
    `<text x="${iconX + 26}" y="${iconY - 4}" font-size="12" font-weight="700" letter-spacing="1" fill="${COLORS.accentSoft}">${escapeXml(link.label)}</text>`,
    `<text x="${iconX + 26}" y="${iconY + 15}" font-size="16" font-weight="700" fill="${COLORS.ink}">${escapeXml(link.handle)}</text>`,
    '</g>',
  ].join('');
}

export function renderSocial(profile) {
  const count = profile.links.length;
  const rowWidth = count * BUTTON.width + (count - 1) * BUTTON.gap;
  const startX = (CARD_WIDTH - rowWidth) / 2;
  const y = 78;
  const body = [
    SOCIAL_DEFS,
    cardFrame({ width: CARD_WIDTH, height: HEIGHT, panel: true }),
    `<text class="mono signal-pulse" x="${CARD_WIDTH / 2}" y="54" text-anchor="middle" font-size="12" font-weight="700" letter-spacing="3" fill="${COLORS.accentSoft}">SIGNAL // OPEN TO COLLABORATE</text>`,
    profile.links.map((link, index) => renderButton(link, startX + index * (BUTTON.width + BUTTON.gap), y, index)).join(''),
  ].join('');
  return svgDocument({
    width: CARD_WIDTH,
    height: HEIGHT,
    title: `Find ${profile.displayName} online`,
    body,
    style: SOCIAL_STYLE,
  });
}
