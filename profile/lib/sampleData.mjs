import { seededRandom } from './svg.mjs';

export function buildSampleGithubData(username) {
  const rng = seededRandom(`sample-${username}-2026`);
  const endDate = new Date(Date.UTC(2026, 11, 16));
  // Start 52 weeks back on a Sunday
  const startDate = new Date(endDate);
  startDate.setUTCDate(startDate.getUTCDate() - 52 * 7 - startDate.getUTCDay());

  const weeks = [];
  let totalContributions = 0;
  let cursor = new Date(startDate);

  for (let w = 0; w < 53; w++) {
    const days = [];
    for (let d = 0; d < 7; d++) {
      if (cursor > endDate) break;
      const iso = cursor.toISOString().slice(0, 10);
      // Plant a realistic 24-day longest streak around weeks 30..33 and an active 7-day streak at end
      const inLongest = w >= 30 && w <= 33 && !(w === 30 && d < 2) && !(w === 33 && d > 4);
      const inCurrent = (w === 51 && d >= 4) || w === 52;
      let level = 0;
      let count = 0;
      if (inLongest || inCurrent) {
        level = 2 + Math.floor(rng() * 3); // 2..4
        count = level * 3 + Math.floor(rng() * 3);
      } else {
        const roll = rng();
        if (roll > 0.35) {
          level = roll > 0.88 ? 4 : roll > 0.72 ? 3 : roll > 0.54 ? 2 : 1;
          count = level * 2 + Math.floor(rng() * 3);
        }
      }
      totalContributions += count;
      days.push({ date: iso, count, level });
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
    if (days.length > 0) weeks.push(days);
  }

  return {
    isSample: true,
    username,
    stats: {
      commits: 842,
      prs: 64,
      issues: 29,
      stars: 118,
      repos: 24,
      followers: 42,
    },
    languages: [
      { name: 'Python', size: 460000 },
      { name: 'TypeScript', size: 220000 },
      { name: 'C++', size: 130000 },
      { name: 'Java', size: 90000 },
      { name: 'HTML/CSS', size: 60000 },
      { name: 'Shell', size: 40000 },
    ],
    calendar: {
      totalContributions,
      weeks,
    },
  };
}

export function computeStreaks(weeks) {
  const days = weeks.flat();
  if (!days.length) {
    return {
      totalContributions: 0,
      longest: { length: 0, start: '', end: '', dates: new Set() },
      current: { length: 0, start: '', end: '' },
      rangeStart: '',
      rangeEnd: '',
    };
  }

  let totalContributions = 0;
  let longest = { length: 0, start: '', end: '', dates: new Set() };
  let runLen = 0;
  let runStart = '';
  let runDates = [];

  for (const day of days) {
    totalContributions += day.count || 0;
    if ((day.count || 0) > 0) {
      if (runLen === 0) runStart = day.date;
      runLen += 1;
      runDates.push(day.date);
      if (runLen > longest.length) {
        longest = {
          length: runLen,
          start: runStart,
          end: day.date,
          dates: new Set(runDates),
        };
      }
    } else {
      runLen = 0;
      runStart = '';
      runDates = [];
    }
  }

  // Current streak: check up to latest day, or yesterday if today has 0 contributions
  let idx = days.length - 1;
  if (idx > 0 && (days[idx].count || 0) === 0 && (days[idx - 1].count || 0) > 0) {
    idx -= 1;
  }
  let curLen = 0;
  let curEnd = '';
  let curStart = '';
  while (idx >= 0 && (days[idx].count || 0) > 0) {
    if (curLen === 0) curEnd = days[idx].date;
    curStart = days[idx].date;
    curLen += 1;
    idx -= 1;
  }

  return {
    totalContributions,
    longest,
    current: { length: curLen, start: curStart, end: curEnd },
    rangeStart: days[0].date,
    rangeEnd: days[days.length - 1].date,
  };
}

export function formatShortDate(iso) {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-').map(Number);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[(m || 1) - 1]} ${String(d).padStart(2, '0')}, ${y}`;
}

export function formatDateRange(start, end) {
  if (!start || !end) return 'No active streak';
  const [sy, sm, sd] = start.split('-').map(Number);
  const [ey, em, ed] = end.split('-').map(Number);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  if (sy === ey) {
    return `${months[sm - 1]} ${sd} – ${months[em - 1]} ${ed}, ${ey}`;
  }
  return `${months[sm - 1]} ${sd}, ${sy} – ${months[em - 1]} ${ed}, ${ey}`;
}
