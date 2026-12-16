import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shapeProfile } from '../scripts/lib/github.mjs';
import { renderHero } from '../scripts/lib/cards/hero.mjs';
import { renderCity } from '../scripts/lib/cards/city.mjs';
import { renderStats } from '../scripts/lib/cards/stats.mjs';
import { renderProjects } from '../scripts/lib/cards/projects.mjs';
import { renderTeam } from '../scripts/lib/cards/team.mjs';
import { renderSocial } from '../scripts/lib/cards/social.mjs';
import { CONFIG, GRAPHQL_DATA } from './fixtures.mjs';

const PROFILE = shapeProfile(GRAPHQL_DATA, CONFIG, 'data:image/png;base64,AAA');

const hasDuplicateAttribute = (svg) => [...svg.matchAll(/<[a-zA-Z]+((?:\s+[\w:-]+="[^"]*")*)\s*\/?>/g)]
  .map(([, attributes]) => [...attributes.matchAll(/([\w:-]+)=/g)].map(([, name]) => name))
  .some((names) => new Set(names).size !== names.length);

const isSvg = (svg) => svg.startsWith('<svg') && svg.endsWith('</svg>') && !hasDuplicateAttribute(svg);

test('hasDuplicateAttribute catches repeated attributes on one tag', () => {
  assert.equal(hasDuplicateAttribute('<g class="a" class="b"></g>'), true);
  assert.equal(hasDuplicateAttribute('<g class="a" style="b"><rect class="c"/></g>'), false);
});

test('hero shows avatar, handle, location, name, tagline, languages and contributions medallion', () => {
  const svg = renderHero(PROFILE);

  assert.ok(isSvg(svg));
  assert.match(svg, /data:image\/png;base64,AAA/);
  assert.match(svg, /@lukaferro · Milano · IT/);
  assert.match(svg, />Luca Ferro</);
  assert.match(svg, /Building with HTML on GitHub\./);
  assert.match(svg, />CSS</);
  assert.match(svg, /CONTRIBUTIONS/);
  assert.match(svg, /3 active days/);
  assert.match(svg, /orbit-spin/);
  assert.match(svg, /trail-pulse/);
  assert.match(svg, /halo-pulse/);
  assert.doesNotMatch(svg, /TOTAL STARS/);
});

test('hero falls back to an initial when there is no avatar', () => {
  const svg = renderHero({ ...PROFILE, avatarDataUri: null });

  assert.doesNotMatch(svg, /<image/);
  assert.match(svg, />L</);
});

test('city shows cosmic skyline, headline numbers, legend and one building per day', () => {
  const svg = renderCity(PROFILE);

  assert.ok(isSvg(svg));
  assert.match(svg, /COSMIC SKYLINE/);
  assert.match(svg, />15</);
  assert.match(svg, /3 active days/);
  assert.match(svg, /Busiest day: 10/);
  assert.match(svg, />Less</);
  assert.match(svg, />More</);
  assert.equal((svg.match(/<polygon/g) ?? []).length, 5 * 3);
});

test('stats shows the four telemetry metrics and language alloy breakdown', () => {
  const svg = renderStats(PROFILE);

  assert.ok(isSvg(svg));
  assert.match(svg, />Cosmic Telemetry</);
  for (const label of ['Contributions', 'Active Days', 'Peak Day', 'Original Repos']) {
    assert.match(svg, new RegExp(`>${label}<`));
  }
  assert.match(svg, />15</);
  assert.match(svg, />HTML 60%</);
  assert.match(svg, /bar-grow/);
  assert.match(svg, /bar-fill/);
});

test('projects lists selected builds and omits zero star counts', () => {
  const svg = renderProjects(PROFILE);

  assert.ok(isSvg(svg));
  assert.match(svg, /SELECTED BUILDS/);
  assert.match(svg, /02 REPOS/);
  assert.match(svg, /FitTracker/);
  assert.match(svg, /No description provided\./);
  assert.match(svg, /Custom description/);
  assert.match(svg, />66%</);
  assert.match(svg, /updated 2026-10-01/);
  assert.match(svg, /updated n\/a/);
  assert.match(svg, /★<\/tspan> 2/);
  assert.match(svg, /dot-pulse/);
  assert.doesNotMatch(svg, /★<\/tspan> 0/);
});

test('projects escapes user-provided text', () => {
  const profile = {
    ...PROFILE,
    projects: [{ ...PROFILE.projects[0], description: '<script>alert(1)</script>' }],
  };

  assert.doesNotMatch(renderProjects(profile), /<script>/);
});

test('team renders collaboration cards, badges, stack pills and escapes untrusted text', () => {
  const svg = renderTeam(PROFILE);

  assert.ok(isSvg(svg));
  assert.match(svg, /TEAM &amp; OPEN SOURCE/);
  assert.match(svg, /02 PROJECTS/);
  assert.match(svg, />PokeZone</);
  assert.match(svg, />Clay-Vue</);
  assert.match(svg, />4 OPEN PRs</);
  assert.match(svg, />ApexCharts</);
  assert.match(svg, /badge-pulse/);

  const escaped = renderTeam({
    ...PROFILE,
    team: [{ ...PROFILE.team[0], description: '<script>alert(1)</script>' }],
  });
  assert.doesNotMatch(escaped, /<script>/);
});

test('social renders header and one button per link', () => {
  const svg = renderSocial(PROFILE);

  assert.ok(isSvg(svg));
  assert.match(svg, /SIGNAL \/\/ OPEN TO COLLABORATE/);
  assert.match(svg, /signal-pulse/);
  assert.match(svg, />GitHub</);
  assert.match(svg, />@lukaferro</);
  assert.match(svg, />Portfolio</);
  assert.match(svg, />Web Portfolio</);
});
