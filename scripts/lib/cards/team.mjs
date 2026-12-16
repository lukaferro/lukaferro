import { cardFrame, escapeXml, fadeDelay, svgDocument } from '../svg.mjs';
import { estimateTextWidth, wrapText } from '../format.mjs';
import { CARD_WIDTH, COLORS } from '../theme.mjs';

const MARGIN = 36;
const HEADER_Y = 52;
const GRID_TOP = 84;
const GAP = 16;
const TILE_HEIGHT = 176;
const COLUMNS = 3;
const TILE_WIDTH = (CARD_WIDTH - MARGIN * 2 - GAP * (COLUMNS - 1)) / COLUMNS;
const DESCRIPTION = { fontSize: 12, maxLines: 3, lineHeight: 17 };

const TEAM_STYLE = `
.badge-pulse{animation:badge-pulse 3.6s ease-in-out infinite}
@keyframes badge-pulse{0%,100%{opacity:.72}50%{opacity:1}}
`;

function renderHeader(count) {
  const padded = String(count).padStart(2, '0');
  return [
    `<g ${fadeDelay(0)}>`,
    `<text class="mono" x="${MARGIN}" y="${HEADER_Y}" font-size="14" font-weight="700" letter-spacing="2" fill="${COLORS.accent}">◆ TEAM &amp; OPEN SOURCE</text>`,
    `<text class="mono" x="${MARGIN + 244}" y="${HEADER_Y}" font-size="12.5" letter-spacing="1.5" fill="${COLORS.chromeMid}">COLLABORATIONS &amp; PRs</text>`,
    `<text class="mono" x="${CARD_WIDTH - MARGIN}" y="${HEADER_Y}" text-anchor="end" font-size="13" fill="${COLORS.accentSoft}">${padded} PROJECTS</text>`,
    '</g>',
    `<line x1="${MARGIN}" y1="${HEADER_Y + 14}" x2="${CARD_WIDTH - MARGIN}" y2="${HEADER_Y + 14}" stroke="url(#chrome-stroke)" stroke-opacity=".45"/>`,
  ].join('');
}

function renderBadge(badge, highlight, x, y) {
  const width = Math.round(estimateTextWidth(badge, 10, { mono: true }) + 18);
  const stroke = highlight ? COLORS.cosmicIce : COLORS.chromeMid;
  const fill = highlight ? COLORS.cosmicIce : COLORS.deep;
  const fillOpacity = highlight ? '.16' : '.9';
  const textColor = highlight ? COLORS.cosmicIce : COLORS.accentSoft;
  const content = [
    `<rect x="${x}" y="${y}" width="${width}" height="20" rx="10" fill="${fill}" fill-opacity="${fillOpacity}" stroke="${stroke}" stroke-opacity=".55"/>`,
    `<text class="mono" x="${x + 9}" y="${y + 13.5}" font-size="10" font-weight="700" fill="${textColor}">${escapeXml(badge)}</text>`,
  ].join('');
  return highlight ? `<g class="badge-pulse">${content}</g>` : content;
}

function renderStackPills(stack, startX, y, maxRight) {
  const pills = stack.reduce((acc, label) => {
    const width = Math.round(estimateTextWidth(label, 10, { mono: true }) + 14);
    const x = acc.length === 0 ? startX : acc.at(-1).x + acc.at(-1).width + 6;
    if (x + width > maxRight) {
      return acc;
    }
    return [...acc, { label, x, width }];
  }, []);
  return pills
    .map(({ label, x, width }) => [
      `<rect x="${x}" y="${y}" width="${width}" height="22" rx="11" fill="${COLORS.deep}" fill-opacity=".9" stroke="${COLORS.chromeMid}" stroke-opacity=".35"/>`,
      `<text class="mono" x="${x + 7}" y="${y + 14.5}" font-size="10" fill="${COLORS.accent}">${escapeXml(label)}</text>`,
    ].join(''))
    .join('');
}

function renderTile(item, index) {
  const x = MARGIN + (index % COLUMNS) * (TILE_WIDTH + GAP);
  const y = GRID_TOP + Math.floor(index / COLUMNS) * (TILE_HEIGHT + GAP);
  const textX = x + 18;
  const borderStroke = item.highlight ? COLORS.cosmicIce : COLORS.chromeMid;
  const borderOpacity = item.highlight ? '.55' : '.34';
  const topStroke = item.highlight ? COLORS.cosmicIce : 'url(#chrome-stroke)';
  const maxChars = Math.floor((TILE_WIDTH - 36) / estimateTextWidth('x', DESCRIPTION.fontSize));
  const lines = wrapText(item.description, maxChars, DESCRIPTION.maxLines)
    .map((line, lineIndex) => `<text x="${textX}" y="${y + 90 + lineIndex * DESCRIPTION.lineHeight}" font-size="${DESCRIPTION.fontSize}" fill="${COLORS.chromeMid}">${escapeXml(line)}</text>`)
    .join('');

  return [
    `<g ${fadeDelay(120 + index * 110)}>`,
    `<rect x="${x}" y="${y}" width="${TILE_WIDTH}" height="${TILE_HEIGHT}" rx="16" fill="${COLORS.surface}" fill-opacity=".82" stroke="${borderStroke}" stroke-opacity="${borderOpacity}"/>`,
    `<line x1="${x + 16}" y1="${y + 1}" x2="${x + TILE_WIDTH - 16}" y2="${y + 1}" stroke="${topStroke}" stroke-opacity=".65" stroke-width="2"/>`,
    renderBadge(item.badge, item.highlight, textX, y + 18),
    `<text x="${textX}" y="${y + 66}" font-size="20" font-weight="800" fill="${COLORS.ink}">${escapeXml(item.name)}</text>`,
    lines,
    renderStackPills(item.stack, textX, y + 140, x + TILE_WIDTH - 18),
    '</g>',
  ].join('');
}

export function renderTeam(profile) {
  const items = profile.team ?? [];
  const rows = Math.ceil(Math.max(1, items.length) / COLUMNS);
  const height = GRID_TOP + rows * TILE_HEIGHT + Math.max(0, rows - 1) * GAP + 36;
  const body = [
    cardFrame({ width: CARD_WIDTH, height }),
    renderHeader(items.length),
    items.map(renderTile).join(''),
  ].join('');
  return svgDocument({
    width: CARD_WIDTH,
    height,
    title: `${profile.displayName}'s team and open source work`,
    body,
    style: TEAM_STYLE,
  });
}
