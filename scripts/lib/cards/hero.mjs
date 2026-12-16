import { cardFrame, escapeXml, fadeDelay, svgDocument } from '../svg.mjs';
import { estimateTextWidth, formatCompact, formatNumber, truncate } from '../format.mjs';
import { CARD_WIDTH, COLORS } from '../theme.mjs';

const HEIGHT = 264;
const AVATAR = { cx: 120, cy: 108, r: 54 };
const TEXT_X = 198;
const PILL = { y: 186, height: 32, minWidth: 96, padding: 44, gap: 14, startX: 64, fontSize: 14 };
const TELEMETRY = { cx: CARD_WIDTH - 138, cy: 108, r: 62 };

const HERO_STYLE = `
.orbit-spin{transform-origin:${TELEMETRY.cx}px ${TELEMETRY.cy}px;animation:orbit-spin 26s linear infinite}
.trail-pulse{animation:trail-pulse 5.5s ease-in-out infinite}
.halo-pulse{animation:halo-pulse 6s ease-in-out infinite}
@keyframes orbit-spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
@keyframes trail-pulse{0%,100%{opacity:.32}50%{opacity:.78}}
@keyframes halo-pulse{0%,100%{opacity:.16}50%{opacity:.42}}
`;

function renderAvatar(avatarDataUri, displayName) {
  const halo = `<circle class="halo-pulse" cx="${AVATAR.cx}" cy="${AVATAR.cy}" r="${AVATAR.r + 7}" fill="none" stroke="${COLORS.cosmicIce}" stroke-opacity=".22" stroke-width="1"/>`;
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
    '<g class="trail-pulse">',
    `<path d="M ${TEXT_X - 10} 92 Q ${TEXT_X + 160} 64 ${TEXT_X + 380} 90" fill="none" stroke="url(#cosmic-trail)" stroke-opacity=".48" stroke-width="2"/>`,
    `<path d="M ${TEXT_X + 24} 105 Q ${TEXT_X + 195} 82 ${TEXT_X + 410} 102" fill="none" stroke="url(#cosmic-trail)" stroke-opacity=".24" stroke-width="1"/>`,
    '</g>',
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

function renderTelemetry(calendar) {
  return [
    `<g ${fadeDelay(200)}>`,
    '<g class="orbit-spin">',
    `<circle cx="${TELEMETRY.cx}" cy="${TELEMETRY.cy}" r="${TELEMETRY.r + 7}" fill="none" stroke="${COLORS.chromeMid}" stroke-opacity=".18" stroke-dasharray="4 6"/>`,
    `<circle cx="${TELEMETRY.cx - TELEMETRY.r - 7}" cy="${TELEMETRY.cy}" r="3.5" fill="${COLORS.cosmicIce}" fill-opacity=".9"/>`,
    '</g>',
    `<circle cx="${TELEMETRY.cx}" cy="${TELEMETRY.cy}" r="${TELEMETRY.r}" fill="${COLORS.surface}" fill-opacity=".68" stroke="url(#chrome-stroke)" stroke-opacity=".5"/>`,
    `<text x="${TELEMETRY.cx}" y="${TELEMETRY.cy + 6}" text-anchor="middle" font-size="38" font-weight="800" fill="url(#chrome-text)">${formatCompact(calendar.total)}</text>`,
    `<text x="${TELEMETRY.cx}" y="${TELEMETRY.cy + 27}" text-anchor="middle" font-size="9.5" font-weight="700" letter-spacing="1.8" fill="${COLORS.accentSoft}">CONTRIBUTIONS</text>`,
    `<text class="mono" x="${TELEMETRY.cx}" y="205" text-anchor="middle" font-size="11.5" font-weight="700" fill="${COLORS.cosmicIce}">${formatNumber(calendar.activeDays)} active days</text>`,
    '</g>',
  ].join('');
}

export function renderHero(profile) {
  const eyebrow = profile.location ? `@${profile.handle} · ${profile.location}` : `@${profile.handle}`;
  const tagline = truncate(profile.tagline, 46);
  const body = [
    cardFrame({ width: CARD_WIDTH, height: HEIGHT, panel: true }),
    renderAvatar(profile.avatarDataUri, profile.displayName),
    renderCosmicTrails(),
    `<g ${fadeDelay(0)}>`,
    `<text class="mono" x="${TEXT_X}" y="76" font-size="13.5" font-weight="700" letter-spacing="2.2" fill="${COLORS.accentSoft}">${escapeXml(eyebrow)}</text>`,
    `<text x="${TEXT_X - 2}" y="128" font-size="50" font-weight="800" letter-spacing="-1" fill="url(#chrome-text)">${escapeXml(profile.displayName)}</text>`,
    `<text x="${TEXT_X}" y="158" font-size="15.5" fill="${COLORS.chromeMid}">${escapeXml(tagline)}</text>`,
    '</g>',
    renderPills(profile.languages),
    renderTelemetry(profile.calendar),
  ].join('');
  return svgDocument({
    width: CARD_WIDTH,
    height: HEIGHT,
    title: `${profile.displayName} (@${profile.handle})`,
    body,
    style: HERO_STYLE,
  });
}
