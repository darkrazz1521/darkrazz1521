import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const configPath = path.join(__dirname, 'config.json');
const outDir = path.join(__dirname, 'data');
const outPath = path.join(outDir, 'github.json');

const LEVEL_MAP = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
};

const USER_QUERY = `
  query($login: String!, $cursor: String) {
    user(login: $login) {
      followers {
        totalCount
      }
      pullRequests {
        totalCount
      }
      issues {
        totalCount
      }
      contributionsCollection {
        totalCommitContributions
        restrictedContributionsCount
        totalPullRequestContributions
        totalIssueContributions
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
              contributionLevel
            }
          }
        }
      }
      repositories(
        ownerAffiliations: OWNER
        isFork: false
        first: 100
        after: $cursor
        orderBy: { field: STARGAZERS, direction: DESC }
      ) {
        totalCount
        pageInfo {
          hasNextPage
          endCursor
        }
        nodes {
          name
          stargazerCount
          languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
            edges {
              size
              node {
                name
                color
              }
            }
          }
        }
      }
    }
  }
`;

async function graphql(token, query, variables) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'profile-cards-fetcher',
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`GitHub GraphQL HTTP ${res.status}: ${body}`);
  }

  const json = await res.json();
  if (json.errors?.length) {
    throw new Error(`GitHub GraphQL error: ${JSON.stringify(json.errors)}`);
  }
  return json.data;
}

async function main() {
  const token = process.env.GITHUB_TOKEN?.trim();
  if (!token) {
    console.log('GITHUB_TOKEN is not set. Skipping GitHub data fetch and exiting without error.');
    process.exit(0);
  }

  const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  const username = config.username;
  if (!username) {
    throw new Error('Missing "username" in profile/config.json');
  }

  let cursor = null;
  let userSummary = null;
  const allRepos = [];

  do {
    const data = await graphql(token, USER_QUERY, { login: username, cursor });
    const user = data?.user;
    if (!user) {
      throw new Error(`GitHub user "${username}" not found.`);
    }

    if (!userSummary) {
      userSummary = user;
    }

    const repos = user.repositories;
    allRepos.push(...(repos.nodes || []));
    cursor = repos.pageInfo?.hasNextPage ? repos.pageInfo.endCursor : null;
  } while (cursor);

  const langTotals = new Map();
  let totalStars = 0;

  for (const repo of allRepos) {
    totalStars += repo.stargazerCount || 0;
    for (const edge of repo.languages?.edges || []) {
      const name = edge.node?.name;
      if (!name) continue;
      const prev = langTotals.get(name) || { name, size: 0, color: edge.node.color || null };
      prev.size += edge.size || 0;
      langTotals.set(name, prev);
    }
  }

  const languages = [...langTotals.values()].sort((a, b) => b.size - a.size);
  const cc = userSummary.contributionsCollection;
  const calendar = cc.contributionCalendar;

  const weeks = (calendar.weeks || []).map((week) =>
    (week.contributionDays || []).map((day) => ({
      date: day.date,
      count: day.contributionCount,
      level: LEVEL_MAP[day.contributionLevel] ?? 0,
    }))
  );

  const payload = {
    username,
    fetchedAt: new Date().toISOString(),
    stats: {
      commits: (cc.totalCommitContributions || 0) + (cc.restrictedContributionsCount || 0),
      prs: userSummary.pullRequests?.totalCount ?? cc.totalPullRequestContributions ?? 0,
      issues: userSummary.issues?.totalCount ?? cc.totalIssueContributions ?? 0,
      stars: totalStars,
      repos: userSummary.repositories?.totalCount ?? allRepos.length,
      followers: userSummary.followers?.totalCount ?? 0,
    },
    languages,
    calendar: {
      totalContributions: calendar.totalContributions || 0,
      weeks,
    },
  };

  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(payload, null, 2) + '\n', 'utf8');
  console.log(`Saved GitHub data for @${username} to ${path.relative(rootDir, outPath)}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
