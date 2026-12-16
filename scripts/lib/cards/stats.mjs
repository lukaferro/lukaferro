import { cardFrame, escapeXml, fadeDelay, svgDocument } from '../svg.mjs';
import { estimateTextWidth, formatNumber } from '../format.mjs';
import { CARD_WIDTH, COLORS } from '../theme.mjs';

const HEIGHT = 324;
const TILES = { x: 44, y: 120, gap: 18, height: 108, padding: 22 };
const BAR = { height: 7, offset: 86 };
const ALLOY = { x: 44, y: 250, width: CARD_WIDTH - 88, height: 10 };

const STATS_STYLE = `
.bar-fill{transform-box:fill-box;transform-origin:left center;animation:bar-grow 1s cubic-bezier(.2,.7,.2,1) both}
@keyframes bar-grow{from{transform:scaleX(0)}to{transform:scaleX(1)}}
`;

// Progress bars fill up as each metric approaches these milestones.
const METRICS = [
  { label: 'Contributions', key: 'contributions', goal: 500, textColor: COLORS.cosmicIce, barFill: 'url(#bar-cosmic)' },
  { label: 'Active Days', key: 'activeDays', goal: 120, textColor: COLORS.chromeLight, barFill: 'url(#bar-chrome)' },
  { label: 'Peak Day', key: 'busiestDay', goal: 60, textColor: COLORS.cosmicBlue, barFill: 'url(#bar-ice)' },
  { label: 'Original Repos', key: 'repoCount', goal: 20, textColor: COLORS.accent, barFill: 'url(#bar-platinum)' },
];

const STATS_DEFS = [
  '<defs>',
  `<linearGradient id="bar-chrome" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${COLORS.chromeDark}"/><stop offset=".5" stop-color="${COLORS.accent}"/><stop offset="1" stop-color="#ffffff"/></linearGradient>`,
  `<linearGradient id="bar-cosmic" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${COLORS.accentSoft}"/><stop offset=".5" stop-color="${COLORS.cosmicIce}"/><stop offset="1" stop-color="#ffffff"/></linearGradient>`,
  `<linearGradient id="bar-platinum" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${COLORS.muted}"/><stop offset="1" stop-color="${COLORS.chromeLight}"/></linearGradient>`,
  `<linearGradient id="bar-ice" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${COLORS.chromeDark}"/><stop offset="1" stop-color="${COLORS.cosmicBlue}"/></linearGradient>`,
  `<clipPath id="alloy-clip"><rect x="${ALLOY.x}" y="${ALLOY.y}" width="${ALLOY.width}" height="${ALLOY.height}" rx="${ALLOY.height / 2}"/></clipPath>`,
  '</defs>',
].join('');

function renderTile(metric, value, index) {
  const width = (CARD_WIDTH - TILES.x * 2 - TILES.gap * (METRICS.length - 1)) / METRICS.length;
  const x = TILES.x + index * (width + TILES.gap);
  const trackWidth = width - TILES.padding * 2;
  const fillWidth = Math.max(BAR.height, trackWidth * Math.min(1, value / metric.goal));
  const barY = TILES.y + BAR.offset;
  return [
    `<g ${fadeDelay(120 + index * 110)}>`,
    `<rect x="${x}" y="${TILES.y}" width="${width}" height="${TILES.height}" rx="18" fill="${COLORS.surface}" fill-opacity=".8" stroke="${COLORS.chromeMid}" stroke-opacity=".35"/>`,
    `<text x="${x + TILES.padding}" y="${TILES.y + 32}" font-size="13.5" font-weight="700" letter-spacing=".8" fill="${COLORS.accentSoft}">${metric.label}</text>`,
    `<text x="${x + TILES.padding}" y="${TILES.y + 72}" font-size="36" font-weight="800" fill="${metric.textColor}">${formatNumber(value)}</text>`,
    `<rect x="${x + TILES.padding}" y="${barY}" width="${trackWidth}" height="${BAR.height}" rx="${BAR.height / 2}" fill="${COLORS.track}"/>`,
    `<rect class="bar-fill" x="${x + TILES.padding}" y="${barY}" width="${fillWidth}" height="${BAR.height}" rx="${BAR.height / 2}" fill="${metric.barFill}" style="animation-delay:${220 + index * 110}ms"/>`,
    '</g>',
  ].join('');
}

function renderLanguageAlloy(languages) {
  const segments = languages.reduce((acc, language) => {
    const x = acc.length === 0 ? ALLOY.x : acc.at(-1).x + acc.at(-1).width;
    const width = language.share * ALLOY.width;
    return [...acc, { ...language, x, width }];
  }, []);

  const bar = segments.length > 0
    ? segments.map(({ color, x, width }) => `<rect x="${x.toFixed(2)}" y="${ALLOY.y}" width="${Math.max(2, width).toFixed(2)}" height="${ALLOY.height}" fill="${escapeXml(color)}"/>`).join('')
    : `<rect x="${ALLOY.x}" y="${ALLOY.y}" width="${ALLOY.width}" height="${ALLOY.height}" fill="${COLORS.track}"/>`;

  const legendItems = languages.reduce((acc, language) => {
    const label = `${language.name} ${Math.round(language.share * 100)}%`;
    const x = acc.length === 0 ? ALLOY.x : acc.at(-1).nextX;
    const nextX = x + 16 + estimateTextWidth(label, 12, { mono: true }) + 26;
    return [...acc, { label, color: language.color, x, nextX }];
  }, []);

  const legend = legendItems
    .filter(({ nextX }) => nextX - 26 <= ALLOY.x + ALLOY.width)
    .map(({ label, color, x }) => [
      `<circle cx="${x + 5}" cy="${ALLOY.y + 28}" r="4" fill="${escapeXml(color)}"/>`,
      `<text class="mono" x="${x + 15}" y="${ALLOY.y + 32}" font-size="12" fill="${COLORS.chromeMid}">${escapeXml(label)}</text>`,
    ].join(''))
    .join('');

  return [
    `<g ${fadeDelay(520)}>`,
    `<rect x="${ALLOY.x}" y="${ALLOY.y}" width="${ALLOY.width}" height="${ALLOY.height}" rx="${ALLOY.height / 2}" fill="${COLORS.track}"/>`,
    `<g clip-path="url(#alloy-clip)"><g class="bar-fill" style="animation-delay:560ms">${bar}</g></g>`,
    legend,
    '</g>',
  ].join('');
}

export function renderStats(profile) {
  const values = {
    contributions: profile.calendar.total,
    activeDays: profile.calendar.activeDays,
    busiestDay: profile.calendar.busiestDay,
    repoCount: profile.repoCount,
  };
  const body = [
    STATS_DEFS,
    cardFrame({ width: CARD_WIDTH, height: HEIGHT, panel: true }),
    `<g ${fadeDelay(0)}>`,
    `<text x="52" y="76" font-size="32" font-weight="800" letter-spacing="-.5" fill="url(#chrome-text)">Cosmic Telemetry</text>`,
    `<text x="54" y="102" font-size="14" font-weight="700" letter-spacing="1.2" fill="${COLORS.accentSoft}">Live GitHub activity · Refreshed daily</text>`,
    '</g>',
    METRICS.map((metric, index) => renderTile(metric, values[metric.key], index)).join(''),
    renderLanguageAlloy(profile.languages),
  ].join('');
  return svgDocument({
    width: CARD_WIDTH,
    height: HEIGHT,
    title: `${profile.displayName}'s GitHub telemetry`,
    body,
    style: STATS_STYLE,
  });
}
