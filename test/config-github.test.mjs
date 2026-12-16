import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateConfig } from '../scripts/lib/config.mjs';
import { buildQuery, fetchAvatarDataUri, fetchProfile, shapeProfile } from '../scripts/lib/github.mjs';
import { parseContributionsHtml } from '../scripts/lib/public.mjs';
import { CONFIG, GRAPHQL_DATA } from './fixtures.mjs';

const jsonResponse = (body, status = 200) => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => body,
  text: async () => JSON.stringify(body),
});

test('validateConfig normalizes optional fields', () => {
  const config = validateConfig({ username: 'lukaferro', displayName: 'Luca Ferro', projects: [{ repo: 'FitTracker' }] });

  assert.equal(config.location, null);
  assert.equal(config.tagline, null);
  assert.deepEqual(config.projects, [{ repo: 'FitTracker', description: null }]);
  assert.deepEqual(config.team, []);
  assert.deepEqual(config.links, []);
  assert.ok(Object.isFrozen(config));
});

test('validateConfig accepts location and team items', () => {
  const config = validateConfig({
    username: 'lukaferro',
    displayName: 'Luca Ferro',
    location: 'Milano · IT',
    projects: [],
    team: [
      {
        name: 'Clay-Vue',
        badge: '4 OPEN PRs',
        description: 'Vue 3 UI kit.',
        stack: ['Vue 3'],
        url: 'https://github.com/Byloth/clay-vue',
        highlight: true,
      },
    ],
  });

  assert.equal(config.location, 'Milano · IT');
  assert.equal(config.team.length, 1);
  assert.equal(config.team[0].highlight, true);
});

test('validateConfig rejects missing username, unsafe repo names, and invalid team items', () => {
  assert.throws(() => validateConfig({ displayName: 'x', projects: [] }), /username/);
  assert.throws(
    () => validateConfig({ username: 'a', displayName: 'x', projects: [{ repo: 'bad") { x }' }] }),
    /repo name/,
  );
  assert.throws(() => validateConfig({ username: 'a', displayName: 'x', projects: 'nope' }), /projects/);
  assert.throws(() => validateConfig({ username: 'a', displayName: 'x', projects: [], team: 'nope' }), /team/);
  assert.throws(
    () => validateConfig({ username: 'a', displayName: 'x', projects: [], team: [{ name: 'X' }] }),
    /team\[0\]/,
  );
  assert.throws(
    () => validateConfig({ username: 'a', displayName: 'x', projects: [], links: [{ label: 'X' }] }),
    /links/,
  );
});

test('buildQuery aliases one repository lookup per project', () => {
  const query = buildQuery(CONFIG.projects);

  assert.match(query, /p0: repository\(owner: \$login, name: "FitTracker"\)/);
  assert.match(query, /p1: repository\(owner: \$login, name: "Docs"\)/);
  assert.match(query, /contributionCalendar/);
});

test('shapeProfile counts only original repos, excluding forks and the profile repo', () => {
  const profile = shapeProfile(GRAPHQL_DATA, CONFIG, null);

  assert.equal(profile.repoCount, 3);
  assert.equal(profile.totalStars, 3);
});

test('shapeProfile builds the card model from GraphQL data', () => {
  const profile = shapeProfile(GRAPHQL_DATA, CONFIG, 'data:image/png;base64,AAA');

  assert.equal(profile.handle, 'lukaferro');
  assert.equal(profile.displayName, 'Luca Ferro');
  assert.equal(profile.location, 'Milano · IT');
  assert.equal(profile.totalStars, 3);
  assert.equal(profile.repoCount, 3);
  assert.equal(profile.followers, 3);
  assert.equal(profile.tagline, 'Building with HTML on GitHub.');
  assert.equal(profile.calendar.activeDays, 3);
  assert.equal(profile.projects[0].description, null);
  assert.equal(profile.projects[1].description, 'Custom description');
  assert.equal(profile.projects[0].languages[0].name, 'TypeScript');
  assert.equal(profile.team.length, 2);
  assert.ok(Object.isFrozen(profile));
});

test('shapeProfile keeps a configured tagline and skips missing repos', () => {
  const config = { ...CONFIG, tagline: 'Hello' };
  const data = { ...GRAPHQL_DATA, p1: null };

  const profile = shapeProfile(data, config, null);

  assert.equal(profile.tagline, 'Hello');
  assert.equal(profile.projects.length, 1);
});

test('fetchProfile posts the query with the token and returns data', async () => {
  const calls = [];
  const fetchImpl = async (url, options) => {
    calls.push({ url, options });
    return jsonResponse({ data: GRAPHQL_DATA });
  };

  const data = await fetchProfile({ config: CONFIG, token: 'tkn', fetchImpl });

  assert.equal(data.user.login, 'lukaferro');
  assert.equal(calls[0].url, 'https://api.github.com/graphql');
  assert.equal(calls[0].options.headers.Authorization, 'bearer tkn');
  assert.deepEqual(JSON.parse(calls[0].options.body).variables, { login: 'lukaferro' });
});

test('fetchProfile surfaces HTTP and GraphQL errors', async () => {
  await assert.rejects(
    fetchProfile({ config: CONFIG, token: 't', fetchImpl: async () => jsonResponse({ message: 'Bad credentials' }, 401) }),
    /GitHub API responded 401/,
  );
  await assert.rejects(
    fetchProfile({ config: CONFIG, token: 't', fetchImpl: async () => jsonResponse({ errors: [{ message: 'boom' }] }) }),
    /boom/,
  );
  await assert.rejects(
    fetchProfile({ config: CONFIG, token: 't', fetchImpl: async () => jsonResponse({ data: { user: null } }) }),
    /not found/,
  );
  await assert.rejects(fetchProfile({ config: CONFIG, token: '', fetchImpl: async () => null }), /token/);
});

test('fetchAvatarDataUri embeds the image as base64', async () => {
  const fetchImpl = async () => ({
    ok: true,
    status: 200,
    headers: { get: () => 'image/png' },
    arrayBuffer: async () => new Uint8Array([1, 2, 3]).buffer,
  });

  assert.equal(await fetchAvatarDataUri('https://x/a.png', fetchImpl), 'data:image/png;base64,AQID');
});

test('fetchAvatarDataUri returns null when the download fails', async () => {
  const fetchImpl = async () => ({ ok: false, status: 404, headers: { get: () => null } });

  assert.equal(await fetchAvatarDataUri('https://x/a.png', fetchImpl), null);
});

test('parseContributionsHtml extracts weekly counts, singular/plural tooltips, and total', () => {
  const html = `
    <h2 id="js-contribution-activity-description">13 contributions in the last year</h2>
    <td data-date="2026-01-04" id="contribution-day-component-0-0"></td>
    <td data-date="2026-01-05" id="contribution-day-component-1-0"></td>
    <td data-date="2026-01-11" id="contribution-day-component-0-1"></td>
    <td id="contribution-day-component-broken"></td>
    <tool-tip for="contribution-day-component-0-0">No contributions on January 4th.</tool-tip>
    <tool-tip for="contribution-day-component-1-0">1 contribution on January 5th.</tool-tip>
    <tool-tip for="contribution-day-component-0-1">12 contributions on January 11th.</tool-tip>
  `;

  const calendar = parseContributionsHtml(html);

  assert.equal(calendar.totalContributions, 13);
  assert.deepEqual(calendar.weeks, [
    {
      contributionDays: [
        { date: '2026-01-04', contributionCount: 0 },
        { date: '2026-01-05', contributionCount: 1 },
      ],
    },
    {
      contributionDays: [
        { date: '2026-01-11', contributionCount: 12 },
      ],
    },
  ]);
});
