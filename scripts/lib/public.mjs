import { isOriginalProject } from './github.mjs';
import { FALLBACK_LANGUAGE_COLOR } from './theme.mjs';

const LANGUAGE_COLORS = Object.freeze({
  TypeScript: '#3178c6',
  JavaScript: '#f1e05a',
  HTML: '#e34c26',
  CSS: '#663399',
  SCSS: '#c6538c',
  Vue: '#41b883',
  Java: '#b07219',
  Kotlin: '#A97BFF',
  PHP: '#4F5D95',
  Shell: '#89e051',
  Python: '#3572A5',
  Dockerfile: '#384d54',
  Svelte: '#ff3e00',
  Go: '#00ADD8',
  Rust: '#dea584',
});

const ATTR_PATTERN = /([\w:-]+)="([^"]*)"/g;

function parseAttributes(tag) {
  const attrs = {};
  for (const [, key, value] of tag.matchAll(ATTR_PATTERN)) {
    attrs[key] = value;
  }
  return attrs;
}

function parseTooltipCount(text) {
  const trimmed = text.trim();
  if (/^No contributions\b/i.test(trimmed)) {
    return 0;
  }
  const match = trimmed.match(/^(\d[\d,]*)\s+contributions?\b/i);
  return match ? Number(match[1].replace(/,/g, '')) : 0;
}

/** Parses GitHub's public contributions HTML into the GraphQL calendar shape. */
export function parseContributionsHtml(html) {
  const countsById = new Map();
  for (const [, openTag, text] of html.matchAll(/<tool-tip\b([^>]*)>([\s\S]*?)<\/tool-tip>/g)) {
    const attrs = parseAttributes(openTag);
    if (attrs.for) {
      countsById.set(attrs.for, parseTooltipCount(text));
    }
  }

  const weeksMap = new Map();
  for (const [cellTag] of html.matchAll(/<td\b[^>]*id="contribution-day-component-\d+-\d+"[^>]*>/g)) {
    const attrs = parseAttributes(cellTag);
    const match = attrs.id?.match(/^contribution-day-component-(\d+)-(\d+)$/);
    if (!match || !attrs['data-date']) {
      continue;
    }
    const day = Number(match[1]);
    const week = Number(match[2]);
    const contributionCount = countsById.get(attrs.id) ?? 0;
    const weekDays = weeksMap.get(week) ?? [];
    weekDays.push({ day, date: attrs['data-date'], contributionCount });
    weeksMap.set(week, weekDays);
  }

  const weeks = [...weeksMap.entries()]
    .sort(([a], [b]) => a - b)
    .map(([, days]) => ({
      contributionDays: days
        .sort((a, b) => a.day - b.day)
        .map(({ date, contributionCount }) => ({ date, contributionCount })),
    }));

  const cellTotal = weeks
    .flatMap((week) => week.contributionDays)
    .reduce((sum, entry) => sum + entry.contributionCount, 0);

  const headingMatch = html.match(/id="js-contribution-activity-description"[^>]*>\s*([\d,]+)\s+contributions?/i);
  const totalContributions = headingMatch ? Number(headingMatch[1].replace(/,/g, '')) : cellTotal;

  return { totalContributions, weeks };
}

function toGraphqlLanguages(languageBytes) {
  const entries = Object.entries(languageBytes ?? {}).sort(([, a], [, b]) => b - a);
  const totalSize = entries.reduce((sum, [, size]) => sum + size, 0);
  return {
    totalSize,
    edges: entries.slice(0, 10).map(([name, size]) => ({
      size,
      node: { name, color: LANGUAGE_COLORS[name] ?? FALLBACK_LANGUAGE_COLOR },
    })),
  };
}

async function fetchJson(url, headers, fetchImpl) {
  const response = await fetchImpl(url, { headers });
  if (!response.ok) {
    throw new Error(`Public GitHub request failed (${response.status}) for ${url}`);
  }
  return response.json();
}

export async function fetchPublicProfile({ config, fetchImpl = fetch }) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': `${config.username}-profile-cards`,
  };

  const [user, repos, contribResponse] = await Promise.all([
    fetchJson(`https://api.github.com/users/${config.username}`, headers, fetchImpl),
    fetchJson(`https://api.github.com/users/${config.username}/repos?per_page=100`, headers, fetchImpl),
    fetchImpl(`https://github.com/users/${config.username}/contributions`, {
      headers: { 'User-Agent': `${config.username}-profile-cards` },
    }),
  ]);

  if (!contribResponse.ok) {
    throw new Error(`GitHub contributions fetch failed (${contribResponse.status})`);
  }
  const contributionsHtml = await contribResponse.text();

  const repoNodes = await Promise.all(
    repos.map(async (repo) => {
      const normalized = { name: repo.name, isFork: Boolean(repo.fork) };
      let languages = { totalSize: 0, edges: [] };
      if (isOriginalProject(normalized, config.username) && repo.languages_url) {
        try {
          const rawLanguages = await fetchJson(repo.languages_url, headers, fetchImpl);
          languages = toGraphqlLanguages(rawLanguages);
        } catch {
          if (repo.language) {
            languages = toGraphqlLanguages({ [repo.language]: 1 });
          }
        }
      }
      return {
        name: repo.name,
        description: repo.description,
        isFork: Boolean(repo.fork),
        stargazerCount: repo.stargazers_count ?? 0,
        pushedAt: repo.pushed_at ?? null,
        languages,
      };
    }),
  );

  const byName = new Map(repoNodes.map((repo) => [repo.name.toLowerCase(), repo]));
  const result = {
    user: {
      login: user.login,
      name: user.name,
      avatarUrl: user.avatar_url,
      followers: { totalCount: user.followers ?? 0 },
      repositories: {
        totalCount: repoNodes.length,
        nodes: repoNodes,
      },
      contributionsCollection: {
        contributionCalendar: parseContributionsHtml(contributionsHtml),
      },
    },
  };

  config.projects.forEach(({ repo }, index) => {
    const found = byName.get(repo.toLowerCase());
    if (found) {
      result[`p${index}`] = {
        name: found.name,
        description: found.description,
        stargazerCount: found.stargazerCount,
        pushedAt: found.pushedAt,
        languages: found.languages,
      };
    }
  });

  return result;
}
