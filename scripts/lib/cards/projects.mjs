import { cardFrame, escapeXml, fadeDelay, svgDocument } from '../svg.mjs';
import { estimateTextWidth, formatDate, formatNumber, wrapText } from '../format.mjs';
import { CARD_WIDTH, COLORS } from '../theme.mjs';

const MARGIN = 36;
const HEADER_Y = 52;
const GRID_TOP = 84;
const GAP = 20;
const TILE_HEIGHT = 200;
const COLUMNS = 2;
const TILE_WIDTH = (CARD_WIDTH - MARGIN * 2 - GAP * (COLUMNS - 1)) / COLUMNS;
const DESCRIPTION = { fontSize: 13, maxLines: 2, lineHeight: 19 };
const DONUT = { r: 30, stroke: 9, reserved: 98 };
const NO_DESCRIPTION = 'No description provided.';

const PROJECTS_STYLE = `
.dot-pulse{animation:dot-pulse 2.8s ease-in-out infinite}
@keyframes dot-pulse{0%,100%{opacity:.35}50%{opacity:1}}
`;

function renderHeader(count) {
  const padded = String(count).padStart(2, '0');
  return [
    `<g ${fadeDelay(0)}>`,
    `<text class="mono" x="${MARGIN}" y="${HEADER_Y}" font-size="14" font-weight="700" letter-spacing="2" fill="${COLORS.accent}">◆ SELECTED BUILDS</text>`,
    `<text class="mono" x="${MARGIN + 200}" y="${HEADER_Y}" font-size="12.5" letter-spacing="1.5" fill="${COLORS.chromeMid}">IDEA TO DEPLOY</text>`,
    `<text class="mono" x="${CARD_WIDTH - MARGIN}" y="${HEADER_Y}" text-anchor="end" font-size="13" fill="${COLORS.accentSoft}">${padded} REPOS</text>`,
    '</g>',
    `<line x1="${MARGIN}" y1="${HEADER_Y + 14}" x2="${CARD_WIDTH - MARGIN}" y2="${HEADER_Y + 14}" stroke="url(#chrome-stroke)" stroke-opacity=".45"/>`,
  ].join('');
}

function renderDonut(languages, cx, cy) {
  const circumference = 2 * Math.PI * DONUT.r;
  const segments = languages.reduce((acc, language) => {
    const offset = acc.reduce((sum, segment) => sum + segment.length, 0);
    return [...acc, { color: language.color, length: language.share * circumference, offset }];
  }, []);
  const arcs = segments
    .map(({ color, length, offset }) => `<circle cx="${cx}" cy="${cy}" r="${DONUT.r}" fill="none" stroke="${color}" stroke-width="${DONUT.stroke}" stroke-dasharray="${length.toFixed(2)} ${circumference.toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 ${cx} ${cy})"/>`)
    .join('');
  return [
    `<circle cx="${cx}" cy="${cy}" r="${DONUT.r}" fill="none" stroke="${COLORS.track}" stroke-width="${DONUT.stroke}"/>`,
    arcs,
    `<text class="mono" x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="12" font-weight="700" fill="${COLORS.ink}">${Math.round(languages[0].share * 100)}%</text>`,
  ].join('');
}

function renderDescription(text, x, y, hasDonut) {
  const width = TILE_WIDTH - 40 - (hasDonut ? DONUT.reserved : 0);
  const maxChars = Math.floor(width / estimateTextWidth('x', DESCRIPTION.fontSize));
  return wrapText(text ?? NO_DESCRIPTION, maxChars, DESCRIPTION.maxLines)
    .map((line, index) => `<text x="${x}" y="${y + index * DESCRIPTION.lineHeight}" font-size="${DESCRIPTION.fontSize}" fill="${COLORS.chromeMid}">${escapeXml(line)}</text>`)
    .join('');
}

function renderLanguagePill(language, x, y) {
  const width = Math.round(estimateTextWidth(language.name, 11, { mono: true }) + 32);
  return [
    `<rect x="${x}" y="${y}" width="${width}" height="24" rx="12" fill="${COLORS.deep}" fill-opacity=".9" stroke="${COLORS.chromeMid}" stroke-opacity=".4"/>`,
    `<circle cx="${x + 12}" cy="${y + 12}" r="3.5" fill="${escapeXml(language.color)}"/>`,
    `<text class="mono" x="${x + 21}" y="${y + 16}" font-size="11" fill="${COLORS.accent}">${escapeXml(language.name)}</text>`,
  ].join('');
}

function renderFooterStatus(project, x, y, topLanguage) {
  if (project.stars > 0) {
    return `<text class="mono" x="${x}" y="${y}" text-anchor="end" font-size="12.5" fill="${COLORS.accentSoft}"><tspan fill="${topLanguage?.color ?? COLORS.cosmicIce}">★</tspan> ${formatNumber(project.stars)}</text>`;
  }
  return `<text class="mono" x="${x}" y="${y}" text-anchor="end" font-size="12" fill="${COLORS.accentSoft}"><tspan class="dot-pulse" fill="${COLORS.cosmicIce}">●</tspan> Active</text>`;
}

function renderTile(project, index) {
  const x = MARGIN + (index % COLUMNS) * (TILE_WIDTH + GAP);
  const y = GRID_TOP + Math.floor(index / COLUMNS) * (TILE_HEIGHT + GAP);
  const textX = x + 20;
  const topLanguage = project.languages[0];
  const badge = String(index + 1).padStart(2, '0');
  return [
    `<g ${fadeDelay(120 + index * 110)}>`,
    `<rect x="${x}" y="${y}" width="${TILE_WIDTH}" height="${TILE_HEIGHT}" rx="16" fill="${COLORS.surface}" fill-opacity=".82" stroke="${COLORS.chromeMid}" stroke-opacity=".34"/>`,
    `<line x1="${x + 18}" y1="${y + 1}" x2="${x + TILE_WIDTH - 18}" y2="${y + 1}" stroke="url(#chrome-stroke)" stroke-opacity=".55" stroke-width="2"/>`,
    `<text class="mono" x="${textX}" y="${y + 28}" font-size="12" font-weight="700" letter-spacing="1.5" fill="${COLORS.cosmicIce}">${badge}</text>`,
    `<text class="mono" x="${x + TILE_WIDTH - 20}" y="${y + 28}" text-anchor="end" font-size="11.5" fill="${COLORS.muted}">updated ${formatDate(project.pushedAt)}</text>`,
    `<text x="${textX}" y="${y + 66}" font-size="21" font-weight="800" fill="${COLORS.ink}">${escapeXml(project.name)}</text>`,
    renderDescription(project.description, textX, y + 92, Boolean(topLanguage)),
    topLanguage ? renderDonut(project.languages, x + TILE_WIDTH - 56, y + 114) : '',
    topLanguage ? renderLanguagePill(topLanguage, textX, y + 152) : '',
    renderFooterStatus(project, x + TILE_WIDTH - 20, y + 168, topLanguage),
    '</g>',
  ].join('');
}

export function renderProjects(profile) {
  const rows = Math.ceil(profile.projects.length / COLUMNS);
  const height = GRID_TOP + rows * TILE_HEIGHT + Math.max(0, rows - 1) * GAP + 36;
  const body = [
    cardFrame({ width: CARD_WIDTH, height }),
    renderHeader(profile.projects.length),
    profile.projects.map(renderTile).join(''),
  ].join('');
  return svgDocument({
    width: CARD_WIDTH,
    height,
    title: `${profile.displayName}'s selected builds`,
    body,
    style: PROJECTS_STYLE,
  });
}
