import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  cardFrame,
  escapeXml,
  generateShootingStars,
  generateStarfield,
  svgDocument,
} from '../scripts/lib/svg.mjs';

test('escapeXml escapes markup-significant characters', () => {
  assert.equal(escapeXml(`<a href="x">Tom & 'Jerry'</a>`), '&lt;a href=&quot;x&quot;&gt;Tom &amp; &apos;Jerry&apos;&lt;/a&gt;');
});

test('escapeXml stringifies non-string values', () => {
  assert.equal(escapeXml(42), '42');
});

test('svgDocument wraps body with size, accessible title and reduced-motion rule', () => {
  const svg = svgDocument({ width: 100, height: 50, title: 'A & B', body: '<rect/>' });

  assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
  assert.match(svg, /viewBox="0 0 100 50"/);
  assert.match(svg, /<title>A &amp; B<\/title>/);
  assert.match(svg, /@keyframes shoot/);
  assert.match(svg, /@keyframes nebula-drift/);
  assert.match(svg, /prefers-reduced-motion[^}]*\{\*\{animation:none!important\}\.meteor\{display:none\}\}/);
  assert.match(svg, /<rect\/>/);
  assert.match(svg, /<\/svg>$/);
});

test('generateStarfield is deterministic for given dimensions and includes twinkling stars', () => {
  const a = generateStarfield(860, 260, 20);
  const b = generateStarfield(860, 260, 20);

  assert.equal(a, b);
  assert.equal((a.match(/<circle/g) ?? []).length, 20);
  assert.match(a, /class="twinkle"/);
});

test('generateShootingStars is deterministic and scales count with card height', () => {
  const shortA = generateShootingStars(860, 260);
  const shortB = generateShootingStars(860, 260);
  const tall = generateShootingStars(860, 420);

  assert.equal(shortA, shortB);
  assert.equal((shortA.match(/class="meteor"/g) ?? []).length, 2);
  assert.equal((tall.match(/class="meteor"/g) ?? []).length, 3);
});

test('cardFrame draws deep space background, visible nebula, meteors, chrome gradients, starfield and border', () => {
  const frame = cardFrame({ width: 860, height: 200 });

  assert.match(frame, /width="860" height="200"/);
  assert.match(frame, /id="chrome-stroke"/);
  assert.match(frame, /id="chrome-text"/);
  assert.match(frame, /id="cosmic-trail"/);
  assert.match(frame, /id="meteor-tail"/);
  assert.match(frame, /id="nebula-blur"/);
  assert.match(frame, /class="nebula-drift"/);
  assert.match(frame, /class="meteor"/);
  assert.match(frame, /radialGradient/);
  assert.match(frame, /stroke="url\(#chrome-stroke\)"/);
  assert.match(frame, /<circle/);
});

test('cardFrame can add an inner panel', () => {
  const plain = cardFrame({ width: 860, height: 200 });
  const panel = cardFrame({ width: 860, height: 200, panel: true });

  assert.ok(panel.length > plain.length);
  assert.match(panel, /class="panel"/);
});
