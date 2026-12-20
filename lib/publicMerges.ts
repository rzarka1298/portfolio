import snapshot from '../content/mergedPullRequests.json';

type Merge = (typeof snapshot.pull_requests)[number];

interface SearchItem {
  number: number;
  title: string;
  html_url: string;
  user: {login: string} | null;
  pull_request?: {merged_at?: string | null};
}

// Start from the build snapshot so the index also works offline or when GitHub rate-limits a visitor.
export async function refreshPublicMerges(signal: AbortSignal): Promise<Merge[]> {
  const author = snapshot.author;
  const since = snapshot.pull_requests[0]?.merged_at.slice(0, 10);
  const query = `is:pr is:merged is:public author:${author} -user:${author}` + (since ? ` merged:>=${since}` : '');
  const byUrl = new Map(snapshot.pull_requests.map(pr => [pr.url.toLowerCase(), pr]));
  for (let page = 1; ; page++) {
    const params = new URLSearchParams({ q: query, sort: 'updated', order: 'desc', per_page: '100', page: String(page) });
    const res = await fetch('https://api.github.com/search/issues?' + params, {
      signal, credentials: 'omit', referrerPolicy: 'no-referrer',
    });
    if (!res.ok) throw new Error('GitHub merge search unavailable');
    const result: {items: SearchItem[]; total_count: number; incomplete_results: boolean} = await res.json();
    if (result.incomplete_results) throw new Error('Incomplete GitHub merge search');
    for (const item of result.items) {
      const repository = /^https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/pull\/(\d+)$/.exec(item.html_url);
      const merged = item.pull_request?.merged_at;
      if (!repository || Number(repository[2]) !== item.number || !merged ||
          !Number.isFinite(Date.parse(merged)) || typeof item.title !== 'string' ||
          item.user?.login.toLowerCase() !== author.toLowerCase() ||
          repository[1].split('/')[0].toLowerCase() === author.toLowerCase()) continue;
      byUrl.set(item.html_url.toLowerCase(), {
        url: item.html_url, title: item.title, merged_at: merged, number: item.number, repository: repository[1],
      });
    }
    if (result.items.length < 100 || page * 100 >= Math.min(result.total_count, 1000)) break;
  }
  return [...byUrl.values()].sort((a, b) => b.merged_at.localeCompare(a.merged_at) || b.url.localeCompare(a.url));
}
