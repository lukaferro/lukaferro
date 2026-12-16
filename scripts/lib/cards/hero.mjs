import { cardFrame, escapeXml, fadeDelay, svgDocument } from '../svg.mjs';
import { estimateTextWidth, formatNumber, truncate } from '../format.mjs';
import { CARD_WIDTH, COLORS } from '../theme.mjs';

const HEIGHT = 260;
const AVATAR = { cx: 120, cy: 112, r: 56 };
const TEXT_X = 200;
const PILL = { y: 186, height: 32, minWidth: 96, padding: 44, gap: 14, startX: 64, fontSize: 14 };
const STARS = { cx: CARD_WIDTH - 150, cy: 112, r: 50 };

function renderAvatar(avatarDataUri, displayName) {
  const halo = `<circle cx="${AVATAR.cx}" cy="${AVATAR.cy}" r="${AVATAR.r + 7}" fill="none" stroke="${COLORS.cosmicIce}" stroke-opacity=".22" stroke-width="1"/>`;
  const ring = `<circle cx="${AVATAR.cx}" cy="${AVATAR.cy}" r="${AVATAR.r + 3}" fill="none" stroke="url(#chrome-stroke)" stroke-width="3"/>`;
  if (!avatarDataUri) {
    return [
      halo,
      `<circle cx="${AVATAR.cx}" cy="${AVATAR.cy}" r="${AVATAR.r}" fill="${COLORS.deep}"/>`,
      `<text x="${AVATAR.cx}" y="${AVATAR.cy + 16}" text-anchor="middle" font-size="44" font-weight="800" fill="url(#chrome-text)">${escapeXml(displayName.charAt(0))}</text>`,
      ring,
    ].join('');
  }
  const size = AVATAR.r * 2;
  return [
    halo,
    `<clipPath id="avatar-clip"><circle cx="${AVATAR.cx}" cy="${AVATAR.cy}" r="${AVATAR.r}"/></clipPath>`,
    `<image href="${avatarDataUri}" x="${AVATAR.cx - AVATAR.r}" y="${AVATAR.cy - AVATAR.r}" width="${size}" height="${size}" clip-path="url(#avatar-clip)" preserveAspectRatio="xMidYMid slice"/>`,
    ring,
  ].join('');
}

function renderCosmicTrails() {
  return [
    `<path d="M ${TEXT_X - 10} 96 Q ${TEXT_X + 160} 68 ${TEXT_X + 380} 94" fill="none" stroke="url(#cosmic-trail)" stroke-opacity=".45" stroke-width="2"/>`,
    `<path d="M ${TEXT_X + 20} 108 Q ${TEXT_X + 195} 86 ${TEXT_X + 410} 106" fill="none" stroke="url(#cosmic-trail)" stroke-opacity=".22" stroke-width="1"/>`,
  ].join('');
}

function renderPills(languages) {
  const pills = languages.reduce((acc, language) => {
    const width = Math.max(PILL.minWidth, Math.round(estimateTextWidth(language.name, PILL.fontSize) + PILL.padding));
    const x = acc.length === 0 ? PILL.startX : acc.at(-1).x + acc.at(-1).width + PILL.gap;
    return [...acc, { ...language, x, width }];
  }, []);
  return pills
    .map(({ name, color, x, width }, index) => [
      `<g ${fadeDelay(250 + index * 90)}>`,
      `<rect x="${x}" y="${PILL.y}" width="${width}" height="${PILL.height}" rx="${PILL.height / 2}" fill="${COLORS.surface}" fill-opacity=".82" stroke="${COLORS.chromeMid}" stroke-opacity=".45"/>`,
      `<circle cx="${x + 17}" cy="${PILL.y + PILL.height / 2}" r="4" fill="${escapeXml(color)}"/>`,
      `<text x="${x + 28}" y="${PILL.y + 21}" font-size="${PILL.fontSize}" font-weight="700" fill="${COLORS.ink}">${escapeXml(name)}</text>`,
      '</g>',
    ].join(''))
    .join('');
}

function renderStars(totalStars) {
  return [
    `<g ${fadeDelay(200)}>`,
    `<circle cx="${STARS.cx}" cy="${STARS.cy}" r="${STARS.r + 7}" fill="none" stroke="${COLORS.chromeMid}" stroke-opacity=".14" stroke-dasharray="4 6"/>`,
    `<circle cx="${STARS.cx}" cy="${STARS.cy}" r="${STARS.r}" fill="${COLORS.surface}" fill-opacity=".6" stroke="url(#chrome-stroke)" stroke-opacity=".45"/>`,
    `<circle cx="${STARS.cx - STARS.r - 16}" cy="${STARS.cy + 10}" r="3.5" fill="${COLORS.cosmicIce}" fill-opacity=".8"/>`,
    `<text x="${STARS.cx}" y="${STARS.cy + 7}" text-anchor="middle" font-size="40" font-weight="800" fill="url(#chrome-text)">${formatNumber(totalStars)}</text>`,
    `<text x="${STARS.cx}" y="${STARS.cy + 31}" text-anchor="middle" font-size="11" font-weight="700" letter-spacing="3" fill="${COLORS.accentSoft}">TOTAL STARS</text>`,
    '</g>',
  ].join('');
}

export function renderHero(profile) {
  const tagline = truncate(profile.tagline, 48);
  const body = [
    cardFrame({ width: CARD_WIDTH, height: HEIGHT, panel: true }),
    renderAvatar(profile.avatarDataUri, profile.displayName),
    renderCosmicTrails(),
    `<g ${fadeDelay(0)}>`,
    `<text class="mono" x="${TEXT_X}" y="80" font-size="14" font-weight="700" letter-spacing="3" fill="${COLORS.accentSoft}">@${escapeXml(profile.handle)}</text>`,
    `<text x="${TEXT_X - 2}" y="134" font-size="50" font-weight="800" letter-spacing="-1" fill="url(#chrome-text)">${escapeXml(profile.displayName)}</text>`,
    `<text x="${TEXT_X}" y="164" font-size="15.5" fill="${COLORS.chromeMid}">${escapeXml(tagline)}</text>`,
    '</g>',
    renderPills(profile.languages),
    renderStars(profile.totalStars),
  ].join('');
  return svgDocument({ width: CARD_WIDTH, height: HEIGHT, title: `${profile.displayName} (@${profile.handle})`, body });
}
