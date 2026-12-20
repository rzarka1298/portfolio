import mergeFeed from '../content/mergedPullRequests.json';
import { useEffect, useState } from 'react';
import { ArrowDown, ArrowRight, ArrowUpRight, GitMerge } from 'lucide-react';
import { Link } from 'react-router-dom';
import { mergedContributions, type MergedContribution } from '../content/openSource';

import { refreshPublicMerges } from '../lib/publicMerges';

const studiesByUrl = new Map(mergedContributions.map(entry => [
  `https://github.com/${entry.repo}/pull/${entry.pr}`.toLowerCase(), entry,
]));

const dateFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
});

function MergeDate({ date }: { date: string }) {
  return <time dateTime={date}>{dateFormat.format(new Date(date))}</time>;
}

const sourceLink = 'inline-flex items-center gap-1 text-sm text-bp-line underline decoration-bp-line-soft underline-offset-4 hover:text-bp-signal-ink';
const prose = 'space-y-3 text-base leading-7 text-bp-ink-dim';
const heading = 'mb-3 font-display text-xl font-semibold text-bp-ink';

function CaseStudy({ entry }: { entry: MergedContribution }) {
  const upstream = `https://github.com/${entry.repo}`;
  return (
    <article id={entry.slug} aria-labelledby={entry.slug + '-title'} className="border-t border-bp-line-soft/60 py-12 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-14 lg:py-16">
      <header className="mb-9 self-start lg:sticky lg:top-24 lg:mb-0">
        <p className="font-mono text-xs text-bp-signal-ink">{entry.project} · #{entry.pr}</p>
        <h2 id={entry.slug + '-title'} className="mb-5 mt-3 font-display text-3xl font-medium leading-tight tracking-tight lg:text-4xl">{entry.headline}</h2>
        <div className="flex flex-wrap gap-x-5 gap-y-3">
          <a className={sourceLink} href={upstream + '/issues/' + entry.issue}>Issue #{entry.issue}<ArrowUpRight size={14} aria-hidden="true" /></a>
          <a className={sourceLink} href={upstream + '/pull/' + entry.pr}>Merged PR #{entry.pr}<ArrowUpRight size={14} aria-hidden="true" /></a>
          {entry.release && <a className={sourceLink} href={entry.release.url}>Release {entry.release.tag}<ArrowUpRight size={14} aria-hidden="true" /></a>}
        </div>
      </header>
      <div className="min-w-0 space-y-9">
        <section>
          <h3 className={heading}>Bug</h3>
          <p className={prose}>{entry.bug}</p>
          <dl className="mt-5 grid gap-px border border-bp-line-soft/50 bg-bp-line-soft/50 sm:grid-cols-2">
            {entry.example.map(({ label, value }) => (
              <div key={label} className="bg-bp-panel p-4">
                <dt className="bp-label mb-2">{label}</dt>
                <dd><code className="break-words text-sm text-bp-ink">{value}</code></dd>
              </div>
            ))}
          </dl>
        </section>
        <section>
          <h3 className={heading}>Architecture</h3>
          <ol aria-label="Affected code path" className="bp-grid grid gap-5 border border-bp-line-soft/50 p-4 sm:grid-cols-3">
            {entry.flow.map((step, index) => (
              <li key={step.label} className={`relative border bg-bp-bg p-3 ${step.changed ? 'border-bp-signal' : 'border-bp-line-soft'}`}>
                <h4 className="font-display font-semibold">{step.label}</h4>
                <p className="mt-2 text-sm leading-relaxed text-bp-ink-dim">{step.detail}</p>
                {step.changed && <span className="mt-3 block font-mono text-xs text-bp-signal-ink">Fix applied here</span>}
                {index < entry.flow.length - 1 && <ArrowRight aria-hidden="true" size={16} className="absolute -bottom-[19px] left-1/2 -translate-x-1/2 rotate-90 text-bp-line sm:-right-[19px] sm:bottom-auto sm:left-auto sm:top-1/2 sm:-translate-y-1/2 sm:translate-x-0 sm:rotate-0" />}
              </li>
            ))}
          </ol>
        </section>
        <section>
          <h3 className={heading}>Engineering decisions</h3>
          <div className={prose}>{entry.decisions.map(p => <p key={p}>{p}</p>)}</div>
        </section>
        <section>
          <h3 className={heading}>Fix and verification</h3>
          <div className={prose}>{entry.verification.map(p => <p key={p}>{p}</p>)}</div>
        </section>
        <Link to="#contribution-index" className={sourceLink}>Back to contributions ↑</Link>
      </div>
    </article>
  );
}

export default function OpenSourcePage() {
  const [merges, setMerges] = useState(mergeFeed.pull_requests);
  const contributions = merges.map(pr => ({ ...pr, study: studiesByUrl.get(pr.url.toLowerCase()) }));
  useEffect(() => {
    const controller = new AbortController();
    refreshPublicMerges(controller.signal).then(rows => {
      if (!controller.signal.aborted) setMerges(rows);
    }).catch(() => { /* The verified build snapshot is already displayed. */ });
    return () => controller.abort();
  }, []);
  useEffect(() => {
    const previous = document.title;
    document.title = 'Open Source · Rugved Zarkar';
    return () => { document.title = previous; };
  }, []);

  return (
    <main id="main" className="mx-auto max-w-6xl px-4 pb-12 pt-28 text-bp-ink sm:px-8 sm:pt-36">
      <h1 className="font-display text-5xl font-medium leading-none tracking-tight md:text-7xl">Open source contributions</h1>
      <nav id="contribution-index" aria-labelledby="index-heading" className="mb-12 mt-9 lg:mb-16">
        <h2 id="index-heading" className="mb-4 flex items-center gap-2 font-mono text-sm text-bp-ink-dim">
          <GitMerge aria-hidden="true" size={17} className="text-bp-signal-ink" />
          {contributions.length} merged pull requests
        </h2>
        <ul className="divide-y divide-bp-line-soft/50 border-y border-bp-line-soft/60">
          {contributions.map(entry => (
            <li key={entry.url}>
              <Link to={entry.study ? '#' + entry.study.slug : entry.url} className="group grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-3 py-5 hover:bg-bp-panel sm:px-3 md:grid-cols-[14rem_minmax(0,1fr)_auto]">
                <div className="min-w-0 font-mono text-xs leading-relaxed md:row-span-2">
                  <span className="block break-words text-bp-signal-ink">{entry.repository} #{entry.number}</span>
                  <span className="text-bp-ink-dim"><MergeDate date={entry.merged_at} /></span>
                </div>
                <div className="col-start-1 row-start-2 md:col-start-2 md:row-start-1 md:row-span-2">
                  <p className="font-display text-lg font-semibold leading-snug group-hover:underline">{entry.title}</p>
                  {entry.study && <p className="mt-1 text-sm leading-relaxed text-bp-ink-dim">{entry.study.outcome}</p>}
                </div>
                <span aria-hidden="true" className="col-start-2 row-start-1 self-center text-bp-line md:col-start-3 md:row-span-2">{entry.study ? <ArrowDown size={18} /> : <ArrowUpRight size={18} />}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {contributions.map(({ url, study }) => study && <CaseStudy key={url} entry={study} />)}
    </main>
  );
}
