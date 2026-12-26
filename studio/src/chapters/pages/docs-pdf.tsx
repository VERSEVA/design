// Docs & PDF: interactive Screen vs A4 Print memo preview paired with
// Document and Email template install tiles ([xl, m, m]).
import { useState } from 'react';
import { CopyButton } from '../../../../react/copy-button';
import { NativeChapter } from '../NativeChapter';
import { SpecimenGrid, SpecimenTile, tileIcon } from '../../tiles/SpecimenTile';
import './docs-pdf.css';

const ICON = {
  doc: tileIcon(<><path d="M7 3h7l4 4v14H7z" /><path d="M14 3v4h4M10 12h5M10 16h5" /></>),
  mail: tileIcon(<><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m4 7 8 6 8-6" /></>),
};

const EXT_ICON = (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M6 3h7v7M13 3 6.5 9.5M11 9.5v3.5H3V5h3.5" />
  </svg>
);

type ViewMode = 'screen' | 'print';

export function Page() {
  const [view, setView] = useState<ViewMode>('screen');
  const isPrint = view === 'print';

  return (
    <NativeChapter slug="docs-pdf">
      <section className="hero">
        <h1>Docs &amp; PDF</h1>
      </section>
      <section className="ch dp-section" id="dp-anatomy" data-icon="dp-anatomy">
        <header className="cwb-sec-hd">
          <h2>Document anatomy<span className="sr-only"> · </span><span className="badge neutral">1</span></h2>
          <span className="cwb-sec-rule" aria-hidden="true" />
        </header>
        <SpecimenGrid>
          <SpecimenTile id="memo-anatomy" name="Memo anatomy" level={3} icon={ICON.doc} size="xl" meta="2 modes">
          <div className="dp-split">
            <div className="dp-stage">
              <article
                className="dp-sheet"
                data-view={view}
                data-theme={isPrint ? 'light' : undefined}
                aria-label={isPrint ? 'A4 print memo preview' : 'Screen memo preview'}
              >
                {isPrint && (
                  <div className="dp-print-head">
                    <span>Onboarding review, Q3</span>
                    <span>Page 1 of 2</span>
                  </div>
                )}
                <div>
                  <div className="dp-meta">
                    <span>Onboarding review, Q3</span>
                    <span aria-hidden="true">·</span>
                    <span>Operations team</span>
                    <span aria-hidden="true">·</span>
                    <span>4 sections</span>
                  </div>
                  <h3 className="mt-2">Halve onboarding time by June</h3>
                  <p className="dp-lede mt-2">
                    New accounts wait 14 days before their first use. Running data import and access review side by side brings that to 7 days for two weeks of engineering.
                  </p>
                </div>

                <div className="dp-stats">
                  <div className="dp-stat">
                    <span className="dp-stat-lbl">Time to first use today</span>
                    <span className="dp-stat-num">14<small> days</small></span>
                  </div>
                  <div className="dp-stat">
                    <span className="dp-stat-lbl">After parallel import + review</span>
                    <span className="dp-stat-num">7<small> days</small></span>
                  </div>
                </div>

                <div className="dp-callout">
                  <b>Recommendation.</b>{' '}
                  Approve two weeks of engineering in June so access review starts on day one alongside data import.
                </div>

                {isPrint ? (
                  <>
                    <div className="dp-break">page break · repeating thead</div>
                    <div className="table-wrap">
                      <table className="table dp-mini-table">
                        <thead>
                          <tr>
                            <th scope="col">Week</th>
                            <th scope="col" className="num" data-align="right">Accounts</th>
                            <th scope="col" className="num" data-align="right">Within 7 days</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr><td>Week 01</td><td className="num" data-align="right">21</td><td className="num" data-align="right">63%</td></tr>
                          <tr><td>Week 02</td><td className="num" data-align="right">19</td><td className="num" data-align="right">68%</td></tr>
                        </tbody>
                      </table>
                    </div>
                    <div className="dp-print-foot">
                      <span>Operations team</span>
                      <span>A4 · 22mm 18mm 18mm</span>
                    </div>
                  </>
                ) : (
                  <details className="dp-src">
                    <summary className="btn btn-ghost sm">Sources</summary>
                    <ul>
                      <li>Onboarding log, accounts opened January to June.</li>
                      <li>Estimate: import at 5 days plus 2 days of setup.</li>
                    </ul>
                  </details>
                )}
              </article>
            </div>

            <div className="dp-aside">
              <div className="dp-aside-hd">
                <span className="dp-aside-lbl">Preview surface</span>
                <div className="seg" role="radiogroup" aria-label="Document view mode">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={view === 'screen'}
                    onClick={() => setView('screen')}
                  >
                    Screen
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={view === 'print'}
                    onClick={() => setView('print')}
                  >
                    A4 Print
                  </button>
                </div>
              </div>
              <ul className="dp-specs">
                <li>
                  <span>Theme</span>
                  <b>{isPrint ? 'Forced light paper' : 'Active Studio theme'}</b>
                </li>
                <li>
                  <span>Running header</span>
                  <b>{isPrint ? '@page @top-left title' : 'Hidden on screen'}</b>
                </li>
                <li>
                  <span>Interactive chrome</span>
                  <b>{isPrint ? 'Print + Sources stripped' : 'Print + Sources visible'}</b>
                </li>
                <li>
                  <span>Data tables</span>
                  <b>{isPrint ? 'break-before + thead repeat' : 'Horizontal scroll box'}</b>
                </li>
                <li>
                  <span>Margins</span>
                  <b>{isPrint ? '22mm / 18mm / 18mm' : '65ch reading measure'}</b>
                </li>
              </ul>
            </div>
          </div>
        </SpecimenTile>

        </SpecimenGrid>
      </section>

      <section className="ch dp-section" id="dp-templates" data-icon="dp-templates">
        <header className="cwb-sec-hd">
          <h2>Export templates<span className="sr-only"> · </span><span className="badge neutral">2</span></h2>
          <span className="cwb-sec-rule" aria-hidden="true" />
        </header>
        <SpecimenGrid>
          <SpecimenTile id="document-template" name="Document template" level={3} icon={ICON.doc} size="m" meta="4 sections">
          <div className="dp-tpl">
            <div className="dp-cmd-row">
              <pre className="cmd">npx verseva add document</pre>
              <CopyButton value="npx verseva add document" aria-label="Copy npx verseva add document" />
            </div>
            <ul className="dp-specs">
              <li><span>Default mode</span><b>Light reading surface</b></li>
              <li><span>Print media</span><b>A4 sheet, running header, repeating thead</b></li>
              <li><span>Distribution</span><b>Single HTML file, inlined CSS</b></li>
            </ul>
            <div className="dp-actions">
              <a className="btn btn-secondary" href="/templates/document.html" target="_blank" rel="noopener">
                Open full document
                {EXT_ICON}
              </a>
            </div>
          </div>
        </SpecimenTile>

          <SpecimenTile id="email-template" name="Email template" level={3} icon={ICON.mail} size="m" meta="1 receipt">
          <div className="dp-tpl">
            <div className="dp-cmd-row">
              <pre className="cmd">npx verseva add email</pre>
              <CopyButton value="npx verseva add email" aria-label="Copy npx verseva add email" />
            </div>
            <div className="dp-email" aria-label="Transactional email preview">
              <div className="dp-email-top">
                <span className="dp-email-brand">Fieldwork</span>
                <span className="dp-email-id">INV-2026-0842</span>
              </div>
              <div className="dp-email-card">
                <div>
                  <span className="badge ok">Paid</span>
                  <h3 className="mt-2">Your December invoice is paid</h3>
                </div>
                <div className="dp-email-row">
                  <div className="dp-email-cell">
                    <span className="dp-email-lbl">Amount paid</span>
                    <span className="dp-email-val">$1,068.00</span>
                  </div>
                  <div className="dp-email-cell">
                    <span className="dp-email-lbl">Payment method</span>
                    <span className="dp-email-mono">Visa ending 4242</span>
                  </div>
                </div>
                <a className="btn btn-primary sm dp-email-cta" href="/templates/email.html" target="_blank" rel="noopener">
                  Open email template
                  {EXT_ICON}
                </a>
              </div>
            </div>
          </div>
          </SpecimenTile>
        </SpecimenGrid>
      </section>
      <footer className="site">
        <span>VERSEVA · open source · MIT</span>
        {' '}
        <span className="badge-line">Built on VERSEVA Design</span>
      </footer>
    </NativeChapter>
  );
}
