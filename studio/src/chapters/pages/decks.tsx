// Decks: interactive 16:9 mini deck preview synced with the 5-beat structure table,
// plus copyable template install and external full-deck view.
import { useState, type ReactNode } from 'react';
import { CopyButton } from '../../../../react/copy-button';
import { NativeChapter } from '../NativeChapter';
import { SpecimenGrid, SpecimenTile, tileIcon } from '../../tiles/SpecimenTile';
import './decks.css';

/* One header icon per category. */
const ICON = {
  slide: tileIcon(<><rect x="3" y="5" width="18" height="12" rx="2" /><path d="M12 17v3M8 20h8" /></>),
  table: tileIcon(<><rect x="4" y="5" width="16" height="14" rx="2" /><path d="M4 10h16M10 10v9" /></>),
};

const PREV_ICON = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M15 6l-6 6 6 6" />
  </svg>
);
const NEXT_ICON = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M9 6l6 6-6 6" />
  </svg>
);
const EXT_ICON = (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M6 3h7v7M13 3 6.5 9.5M11 9.5v3.5H3V5h3.5" />
  </svg>
);

interface PreviewSlide {
  id: string;
  beat: string;
  job: string;
  kicker: string;
  title: string;
  sub: string;
  sources: ReadonlyArray<string>;
  body?: ReactNode;
}

const SLIDES: ReadonlyArray<PreviewSlide> = [
  {
    id: 'cover',
    beat: 'open',
    job: 'The claim the deck exists to make, plus stakes',
    kicker: 'Deck title',
    title: 'Halve onboarding, from 14 days to 7, this quarter',
    sub: 'A plan for the operations review.',
    sources: ['Operations review brief, Q3.'],
  },
  {
    id: 'situation',
    beat: 'situation',
    job: 'One true thing the room already agrees with',
    kicker: 'The situation',
    title: 'A new account waits 14 days before its first use',
    sub: 'The median over the last two quarters, steady to within a day.',
    sources: [
      'Onboarding log, accounts opened January to June.',
      'First use: the first day an account records a completed task.',
    ],
    body: (
      <div className="statrow">
        <div className="stat">
          <div className="lbl">Median time to first use</div>
          <div className="num">14<small> days</small></div>
          <span className="badge neutral">Fact</span>
        </div>
        <div className="stat">
          <div className="lbl">Accounts opened, two quarters</div>
          <div className="num">412</div>
          <span className="badge neutral">Fact</span>
        </div>
      </div>
    ),
  },
  {
    id: 'complication',
    beat: 'complication',
    job: 'What changed; what breaks if nothing is done',
    kicker: 'The turn',
    title: 'Accounts that start within 7 days stay longer',
    sub: 'Share still active after 90 days, by days to first use.',
    sources: [
      'Account records, 90-day status for accounts opened January to March.',
      'Grouped by days from opening to first use.',
    ],
    body: (
      <div className="dk-chart">
        <div className="hbars">
          <div className="hbar"><span className="hlabel">7 days or fewer</span><span className="htrack"><i style={{ width: '92%' }} /></span><span className="hcount">92%</span></div>
          <div className="hbar"><span className="hlabel">8 to 14 days</span><span className="htrack"><i className="dk-quiet" style={{ width: '84%' }} /></span><span className="hcount">84%</span></div>
          <div className="hbar"><span className="hlabel">15 to 21 days</span><span className="htrack"><i className="dk-quiet" style={{ width: '76%' }} /></span><span className="hcount">76%</span></div>
          <div className="hbar"><span className="hlabel">22 days or more</span><span className="htrack"><i className="dk-quiet" style={{ width: '61%' }} /></span><span className="hcount">61%</span></div>
        </div>
      </div>
    ),
  },
  {
    id: 'resolution',
    beat: 'resolution',
    job: 'Your answer in one line, then supports',
    kicker: 'The answer',
    title: 'Run import and review side by side instead of in turn',
    sub: 'Review starts on day one, while the data loads.',
    sources: ['Estimate: the longer of the two steps today, import at 5 days.'],
    body: (
      <div className="dk-pair">
        <div className="dk-card">
          <span className="dk-card-lbl">Today</span>
          <span className="dk-card-num">9<small> days</small></span>
          <span className="dk-card-note">Import, then review</span>
        </div>
        <div className="dk-card">
          <span className="dk-card-lbl">Proposed</span>
          <span className="dk-card-num">5<small> days</small></span>
          <span className="dk-card-note">Import and review together</span>
        </div>
      </div>
    ),
  },
  {
    id: 'ask',
    beat: 'ask',
    job: 'What you want decided, by whom, by when',
    kicker: 'Next',
    title: 'Approve two weeks of engineering to start in June',
    sub: 'A decision from the operations lead by the end of May.',
    sources: [
      'Engineering sizing: two weeks for one engineer.',
      'Decision owner: operations lead, due end of May.',
    ],
    body: (
      <div className="dk-ask-chips">
        <span className="badge neutral">7 days target</span>
        <span className="badge neutral">+6 pts 90-day active</span>
        <span className="badge neutral">2 weeks engineering</span>
      </div>
    ),
  },
];

export function Page() {
  const [index, setIndex] = useState(0);
  const [sourcesOpen, setSourcesOpen] = useState(false);

  const slide = SLIDES[index];
  const goTo = (next: number) => {
    const clamped = Math.max(0, Math.min(SLIDES.length - 1, next));
    setIndex(clamped);
    setSourcesOpen(false);
  };

  const onStageKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); goTo(index + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(index - 1); }
    else if (e.key === 'Home') { e.preventDefault(); goTo(0); }
    else if (e.key === 'End') { e.preventDefault(); goTo(SLIDES.length - 1); }
    else if (e.key === 'Escape' && sourcesOpen) { e.preventDefault(); setSourcesOpen(false); }
  };

  return (
    <NativeChapter slug="decks">
      <section className="hero">
        <h1>Decks</h1>
      </section>
      <SpecimenGrid>
        <SpecimenTile id="slide-anatomy" name="Slide anatomy" icon={ICON.slide} size="xl" meta="5 slides">
          <div
            className="dk-stage"
            tabIndex={0}
            role="region"
            aria-roledescription="carousel"
            aria-label="Deck slide preview"
            onKeyDown={onStageKey}
          >
            <div className="dk-progress" aria-hidden="true">
              <i style={{ transform: `scaleX(${(index + 1) / SLIDES.length})` }} />
            </div>
            <nav className="dk-ctl" aria-label="Slide controls">
              <button
                type="button"
                className="ibtn"
                aria-label="Previous slide"
                disabled={index === 0}
                onClick={() => goTo(index - 1)}
              >
                {PREV_ICON}
              </button>
              <span className="dk-count" aria-live="polite">{`${index + 1} / ${SLIDES.length}`}</span>
              <button
                type="button"
                className="ibtn"
                aria-label="Next slide"
                disabled={index === SLIDES.length - 1}
                onClick={() => goTo(index + 1)}
              >
                {NEXT_ICON}
              </button>
            </nav>

            <div className="dk-slide" data-slide={slide.id}>
              <span className="dk-kicker">{slide.kicker}</span>
              <h3>{slide.title}</h3>
              <p className="dk-sub">{slide.sub}</p>
              {slide.body && <div className="dk-body">{slide.body}</div>}
            </div>

            <div className="dk-foot">
              <span className="dk-hint">Arrow keys or Structure rows to step slides</span>
              <div className="dk-src-wrap">
                {sourcesOpen && (
                  <div className="dk-src-panel" role="region" aria-label="Slide sources">
                    <ul>
                      {slide.sources.map((src) => <li key={src}>{src}</li>)}
                    </ul>
                  </div>
                )}
                <button
                  type="button"
                  className="btn btn-ghost sm"
                  aria-expanded={sourcesOpen}
                  onClick={() => setSourcesOpen((v) => !v)}
                >
                  Sources
                </button>
              </div>
            </div>
          </div>
        </SpecimenTile>

        <SpecimenTile id="structure" name="Structure" icon={ICON.table} size="m" meta="5 beats">
          <div className="tscroll">
            <table
              // recipe-ok: native.css chapter reference table (.ttable)
              className="ttable dk-table"
            >
              <thead>
                <tr>
                  <th>Beat</th>
                  <th>Slide job</th>
                  <th>Kicker</th>
                </tr>
              </thead>
              <tbody>
                {SLIDES.map((s, i) => (
                  <tr key={s.id} data-active={i === index ? 'true' : undefined} onClick={() => goTo(i)}>
                    <td>
                      <button
                        type="button"
                        className="btn btn-ghost sm dk-beat-btn"
                        aria-current={i === index ? 'true' : undefined}
                        onClick={(e) => { e.stopPropagation(); goTo(i); }}
                      >
                        {s.beat}
                      </button>
                    </td>
                    <td>{s.job}</td>
                    <td>{s.kicker}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SpecimenTile>

        <SpecimenTile id="deck-template" name="Deck template" icon={ICON.slide} size="m" meta="8 slides">
          <div className="dk-tpl">
            <div className="dk-cmd-row">
              <pre className="cmd">npx verseva add deck</pre>
              <CopyButton value="npx verseva add deck" aria-label="Copy npx verseva add deck" />
            </div>
            <ul className="dk-specs">
              <li><span>Paging</span><b>Keys, swipe, URL hash</b></li>
              <li><span>Print export</span><b>1280 x 720, one slide per page</b></li>
              <li><span>No-JS fallback</span><b>Single vertical scroll</b></li>
            </ul>
            <div className="dk-actions">
              <a className="btn btn-secondary" href="/templates/deck.html" target="_blank" rel="noopener">
                Open full deck
                {EXT_ICON}
              </a>
            </div>
          </div>
        </SpecimenTile>
      </SpecimenGrid>
      <footer className="site">
        <span>VERSEVA · open source · MIT</span>
        {' '}
        <span className="badge-line">Built on VERSEVA Design</span>
      </footer>
    </NativeChapter>
  );
}
