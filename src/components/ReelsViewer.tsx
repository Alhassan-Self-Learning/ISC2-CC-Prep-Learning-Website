import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Compass,
  Eye,
  EyeOff,
  Lightbulb,
  List,
  Maximize2,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import { DiagramRenderer } from './DiagramRenderer';
import type { AppSettings, DomainSection, ReelCallout, ReelItem } from '../types';

interface ReelsViewerProps {
  domain: DomainSection;
  initialIndex?: number;
  settings: AppSettings;
  completedReels: string[];
  bookmarkedReels: string[];
  onRecordPosition: (index: number) => void;
  onMarkSeen: (index: number, reelId: string) => void;
  onToggleCompleted: (reelId: string) => void;
  onToggleBookmark: (reelId: string) => void;
  onExit: () => void;
  onStartPractice: () => void;
}

const KIND_LABELS: Record<ReelItem['kind'], string> = {
  cover: 'Domain Overview',
  concept: 'Core Concept',
  table: 'Reference Table',
  diagram: 'Visual Diagram',
  callout: 'Exam Focus',
  recap: 'Exam Essentials',
  'pdf-check': 'PDF Practice Check',
  'quick-review': 'Know Cold Review',
  'self-check': 'Self-Check Recall',
};

const CalloutCard: React.FC<{ callout: ReelCallout }> = ({ callout }) => {
  const Icon =
    callout.variant === 'trap'
      ? AlertTriangle
      : callout.variant === 'memory'
        ? Sparkles
        : callout.variant === 'scenario'
          ? Compass
          : callout.variant === 'tip'
            ? Lightbulb
            : BookOpen;

  return (
    <div className={`callout-box ${callout.variant}`}>
      <div className="callout-title">
        <Icon size={14} />
        <span>{callout.title}</span>
      </div>
      <p className="callout-body">{callout.body}</p>
    </div>
  );
};

const ScrollableCardBody: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [hasMoreBelow, setHasMoreBelow] = useState(false);

  const checkOverflow = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const remaining = el.scrollHeight - el.clientHeight - el.scrollTop;
    setHasMoreBelow(remaining > 18);
  }, []);

  useEffect(() => {
    checkOverflow();
    const el = scrollRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(checkOverflow);
    ro.observe(el);
    return () => ro.disconnect();
  }, [checkOverflow]);

  return (
    <div className="reel-card-body-wrap">
      <div className="reel-card-scroll" ref={scrollRef} onScroll={checkOverflow}>
        {children}
      </div>
      {hasMoreBelow && (
        <div className="reel-scroll-cue" aria-hidden="true">
          <span>Scroll card for more ↓</span>
        </div>
      )}
    </div>
  );
};

export const ReelsViewer: React.FC<ReelsViewerProps> = ({
  domain,
  initialIndex = 0,
  settings,
  completedReels,
  bookmarkedReels,
  onRecordPosition,
  onMarkSeen,
  onToggleCompleted,
  onToggleBookmark,
  onExit,
  onStartPractice,
}) => {
  const totalSlides = domain.reels.length + 1; // +1 for completion end card
  const safeInitial = Math.min(Math.max(initialIndex, 0), domain.reels.length - 1);
  const [activeIndex, setActiveIndex] = useState(safeInitial);
  const [tocOpenDesktop, setTocOpenDesktop] = useState(true);
  const [tocOpenMobile, setTocOpenMobile] = useState(false);
  const [zoomDiagram, setZoomDiagram] = useState<{ id: string; caption?: string } | null>(null);

  // Interactive states for inline PDF questions (questionId -> selected index)
  const [pdfAnswers, setPdfAnswers] = useState<Record<string, number>>({});
  // Interactive states for self-check reveals (key -> revealed boolean)
  const [revealedChecks, setRevealedChecks] = useState<Record<string, boolean>>({});

  const feedRef = useRef<HTMLDivElement | null>(null);
  const slideRefs = useRef<Array<HTMLDivElement | null>>([]);
  const hasScrolledInitial = useRef(false);

  const scrollToSlide = useCallback(
    (index: number, behavior: ScrollBehavior = 'smooth') => {
      const clamped = Math.min(Math.max(index, 0), totalSlides - 1);
      const target = slideRefs.current[clamped];
      if (target) {
        target.scrollIntoView({ behavior, block: 'start' });
      }
    },
    [totalSlides]
  );

  // Scroll to initial slide on mount
  useEffect(() => {
    if (!hasScrolledInitial.current) {
      hasScrolledInitial.current = true;
      requestAnimationFrame(() => {
        scrollToSlide(safeInitial, 'auto');
      });
    }
  }, [safeInitial, scrollToSlide]);

  // Observe visible slide (immediately record resume index; require 1.8s dwell before marking learned)
  useEffect(() => {
    const root = feedRef.current;
    if (!root) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.55) {
            const idx = Number((entry.target as HTMLElement).dataset.slideIndex);
            if (!Number.isNaN(idx)) {
              setActiveIndex(idx);
              if (idx < domain.reels.length) {
                onRecordPosition(idx);
              }
            }
          }
        }
      },
      { root, threshold: [0.55, 0.75] }
    );

    slideRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [domain.reels.length, onRecordPosition]);

  // Dwell timer: mark active reel as learned only after 1.8s of actual viewing
  useEffect(() => {
    if (activeIndex >= domain.reels.length) return;
    const reel = domain.reels[activeIndex];
    if (!reel || completedReels.includes(reel.id)) return;
    const timer = window.setTimeout(() => {
      onMarkSeen(activeIndex, reel.id);
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [activeIndex, completedReels, domain.reels, onMarkSeen]);

  const activeReel = activeIndex < domain.reels.length ? domain.reels[activeIndex] : null;
  const isCompleted = activeReel ? completedReels.includes(activeReel.id) : false;
  const isBookmarked = activeReel ? bookmarkedReels.includes(activeReel.id) : false;

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.key === 'Escape') {
        e.preventDefault();
        if (zoomDiagram) {
          setZoomDiagram(null);
        } else if (tocOpenMobile) {
          setTocOpenMobile(false);
        } else {
          onExit();
        }
      } else if (zoomDiagram) {
        return;
      } else if (e.key === 'ArrowDown' || e.key === 'j' || e.key === 'J' || e.key === 'PageDown') {
        e.preventDefault();
        scrollToSlide(activeIndex + 1);
      } else if (e.key === 'ArrowUp' || e.key === 'k' || e.key === 'K' || e.key === 'PageUp') {
        e.preventDefault();
        scrollToSlide(activeIndex - 1);
      } else if ((e.key === 'b' || e.key === 'B') && activeReel) {
        e.preventDefault();
        onToggleBookmark(activeReel.id);
      } else if ((e.key === 'm' || e.key === 'M') && activeReel) {
        e.preventDefault();
        onToggleCompleted(activeReel.id);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, activeReel, onExit, onToggleBookmark, onToggleCompleted, scrollToSlide, tocOpenMobile, zoomDiagram]);

  // Group reels by chapter for TOC
  const chapterGroups = domain.reels.reduce<Array<{ chapter: string; items: Array<{ reel: ReelItem; idx: number }> }>>(
    (acc, reel, idx) => {
      const last = acc[acc.length - 1];
      if (last && last.chapter === reel.chapter) {
        last.items.push({ reel, idx });
      } else {
        acc.push({ chapter: reel.chapter, items: [{ reel, idx }] });
      }
      return acc;
    },
    []
  );

  const progressPct = Math.round((Math.min(activeIndex + 1, domain.reels.length) / domain.reels.length) * 100);

  const renderTocList = (closeMobile?: boolean) => (
    <>
      {chapterGroups.map((group) => (
        <div key={group.chapter}>
          <div className="toc-group-title">{group.chapter}</div>
          {group.items.map(({ reel, idx }) => {
            const done = completedReels.includes(reel.id);
            const saved = bookmarkedReels.includes(reel.id);
            return (
              <button
                key={reel.id}
                className={`toc-item ${idx === activeIndex ? 'active' : ''}`}
                onClick={() => {
                  scrollToSlide(idx);
                  if (closeMobile) setTocOpenMobile(false);
                }}
              >
                <span className="toc-item-num">{String(idx + 1).padStart(2, '0')}</span>
                <span className="toc-item-text">{reel.title}</span>
                {saved && <Bookmark size={12} fill="currentColor" style={{ color: 'var(--warn)', marginTop: 4 }} />}
                {done && <span className="toc-done-dot" title="Viewed" />}
              </button>
            );
          })}
        </div>
      ))}
    </>
  );

  return (
    <div className={`reels-shell domain-${domain.id}`}>
      {/* Top Bar */}
      <header className="reels-topbar">
        <div className="reels-topbar-left">
          <button className="btn btn-outline btn-sm" onClick={onExit} aria-label="Quit Reels back to Hub">
            <ArrowLeft size={15} />
            <span>Exit</span>
          </button>
          <div className="reels-domain-crumb">
            <div className="reels-domain-title">
              {domain.shortLabel}: {domain.title}
            </div>
            <div className="reels-domain-chapter">
              {activeReel ? activeReel.chapter : 'Section Complete'}
            </div>
          </div>
        </div>

        <div className="reels-topbar-right">
          <span className="reels-counter">
            {Math.min(activeIndex + 1, domain.reels.length)} / {domain.reels.length}
          </span>
          <button
            className="icon-btn"
            onClick={() => {
              if (window.innerWidth <= 980) {
                setTocOpenMobile(true);
              } else {
                setTocOpenDesktop((v) => !v);
              }
            }}
            title="Toggle chapters list"
            aria-label="Toggle chapters list"
          >
            <List size={17} />
          </button>
        </div>
      </header>

      {/* Progress Strip */}
      <div className="reels-progress-bar">
        <div className="reels-progress-fill" style={{ width: `${progressPct}%` }} />
      </div>

      {/* Main Workspace */}
      <div className="reels-workspace">
        {tocOpenDesktop && <aside className="reels-toc-sidebar">{renderTocList(false)}</aside>}

        <div className="reels-feed-wrap">
          <div className="reels-feed" ref={feedRef}>
            {domain.reels.map((reel, idx) => (
              <section
                key={reel.id}
                className="reel-slide"
                data-slide-index={idx}
                ref={(el) => {
                  slideRefs.current[idx] = el as HTMLDivElement | null;
                }}
              >
                <article className="reel-card">
                  <div className="reel-card-accent-bar" />
                  <ScrollableCardBody>
                    <div className="reel-meta-row">
                      <span className="reel-kind-badge">{KIND_LABELS[reel.kind]}</span>
                      <span className="reel-chip">
                        Reel {idx + 1} of {domain.reels.length}
                      </span>
                      {reel.objective && <span className="reel-chip">{reel.objective}</span>}
                      {settings.showPageTags && reel.pages && (
                        <span className="reel-chip">{reel.pages}</span>
                      )}
                    </div>

                    <h2 className="reel-title">{reel.title}</h2>
                    {reel.lead && <p className="reel-lead">{reel.lead}</p>}

                    {/* Custom SVG Diagram with Tap-to-Expand */}
                    {reel.diagramId && (
                      <div className="diagram-frame">
                        <div className="diagram-header-bar">
                          <span className="diagram-caption" style={{ marginTop: 0, textAlign: 'left' }}>
                            {reel.diagramCaption ?? 'Visual Schematic'}
                          </span>
                          <button
                            className="btn btn-ghost btn-sm diagram-zoom-btn"
                            onClick={() =>
                              setZoomDiagram({
                                id: reel.diagramId!,
                                caption: reel.diagramCaption ?? reel.title,
                              })
                            }
                            aria-label={`Expand diagram: ${reel.diagramCaption ?? reel.title}`}
                          >
                            <Maximize2 size={13} />
                            <span>Expand</span>
                          </button>
                        </div>
                        <DiagramRenderer id={reel.diagramId} />
                      </div>
                    )}

                    {/* Bullets */}
                    {reel.bullets && reel.bullets.length > 0 && (
                      <ul className="reel-bullets">
                        {reel.bullets.map((b, bi) => (
                          <li key={bi}>
                            {b.label && <span className="reel-bullet-label">{b.label} </span>}
                            {b.text}
                          </li>
                        ))}
                      </ul>
                    )}

                    {/* Numbered Know-Cold List */}
                    {reel.numberedList && reel.numberedList.length > 0 && (
                      <ol className="reel-numbered">
                        {reel.numberedList.map((item, ni) => (
                          <li key={ni}>
                            <span className="reel-num-index">{ni + 1}</span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ol>
                    )}

                    {/* Reference Table (Responsive Stacked Cards on Mobile) */}
                    {reel.table && (
                      <div className="reel-table-wrap">
                        <table className="reel-table reel-table-responsive">
                          <thead>
                            <tr>
                              {reel.table.headers.map((h) => (
                                <th key={h}>{h}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {reel.table.rows.map((row, ri) => (
                              <tr key={ri}>
                                {row.map((cell, ci) => (
                                  <td key={ci} data-label={reel.table!.headers[ci] ?? ''}>
                                    {cell}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {/* Callouts */}
                    {reel.callout && <CalloutCard callout={reel.callout} />}
                    {reel.secondaryCallout && <CalloutCard callout={reel.secondaryCallout} />}

                    {/* Inline PDF Practice Questions — STRICTLY Question + Choices ONLY (no explanation) */}
                    {reel.pdfQuestions && reel.pdfQuestions.length > 0 && (
                      <div className="pdf-q-list" style={{ marginTop: '1rem' }}>
                        {reel.pdfQuestions.map((pq) => {
                          const picked = pdfAnswers[pq.id];
                          const isAnswered = picked !== undefined;
                          return (
                            <div key={pq.id} className="pdf-q-card">
                              <p className="pdf-q-stem">{pq.question}</p>
                              <div className="mcq-options">
                                {pq.choices.map((choice, ci) => {
                                  const letter = String.fromCharCode(65 + ci);
                                  const isRightChoice = isAnswered && ci === pq.correctIndex;
                                  const isWrongChoice = isAnswered && ci === picked && ci !== pq.correctIndex;
                                  let cls = 'mcq-option';
                                  if (isRightChoice) cls += ' correct';
                                  else if (isWrongChoice) cls += ' wrong';
                                  return (
                                    <button
                                      key={ci}
                                      className={cls}
                                      onClick={() =>
                                        setPdfAnswers((prev) => ({ ...prev, [pq.id]: ci }))
                                      }
                                    >
                                      <span className="mcq-letter">{letter}</span>
                                      <span className="mcq-text">{choice}</span>
                                      {isRightChoice && (
                                        <span className="mcq-status correct">
                                          <Check size={14} /> Correct
                                        </span>
                                      )}
                                      {isWrongChoice && (
                                        <span className="mcq-status wrong">
                                          <X size={14} /> Your choice
                                        </span>
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Interactive Self-Check Recall List */}
                    {reel.selfChecks && reel.selfChecks.length > 0 && (
                      <div style={{ marginTop: '0.6rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '0.5rem' }}>
                          <button
                            className="btn btn-outline btn-sm"
                            onClick={() => {
                              const allOpen = reel.selfChecks!.every(
                                (_, si) => revealedChecks[`${reel.id}-${si}`]
                              );
                              const next: Record<string, boolean> = { ...revealedChecks };
                              reel.selfChecks!.forEach((_, si) => {
                                next[`${reel.id}-${si}`] = !allOpen;
                              });
                              setRevealedChecks(next);
                            }}
                          >
                            {reel.selfChecks.every((_, si) => revealedChecks[`${reel.id}-${si}`]) ? (
                              <>
                                <EyeOff size={14} /> Hide All Answers
                              </>
                            ) : (
                              <>
                                <Eye size={14} /> Reveal All Answers
                              </>
                            )}
                          </button>
                        </div>
                        <div className="selfcheck-list">
                          {reel.selfChecks.map((sc, si) => {
                            const key = `${reel.id}-${si}`;
                            const open = Boolean(revealedChecks[key]);
                            return (
                              <div key={key} className="selfcheck-item">
                                <button
                                  className="selfcheck-q"
                                  onClick={() =>
                                    setRevealedChecks((prev) => ({ ...prev, [key]: !prev[key] }))
                                  }
                                >
                                  <span>{sc.question}</span>
                                  {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                                </button>
                                {open && <div className="selfcheck-a">{sc.answer}</div>}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </ScrollableCardBody>
                </article>
              </section>
            ))}

            {/* Final End-of-Domain Action Slide */}
            <section
              className="reel-slide"
              data-slide-index={domain.reels.length}
              ref={(el) => {
                slideRefs.current[domain.reels.length] = el as HTMLDivElement | null;
              }}
            >
              <article className="reel-card">
                <div className="reel-card-accent-bar" />
                <div className="reels-end-card">
                  <CheckCircle2 size={46} style={{ color: 'var(--dom)' }} />
                  <h2 className="reel-title" style={{ marginBottom: 0 }}>
                    {domain.shortLabel} Learning Reels
                  </h2>
                  <p className="reel-lead" style={{ maxWidth: '46ch', marginBottom: '0.4rem' }}>
                    You have reviewed{' '}
                    <strong>
                      {domain.reels.filter((r) => completedReels.includes(r.id)).length} of{' '}
                      {domain.reels.length}
                    </strong>{' '}
                    reels in {domain.title}. Return to the hub or test yourself with the separate
                    15-question practice quiz for this domain.
                  </p>
                  <div className="hero-cta-row" style={{ justifyContent: 'center' }}>
                    <button className="btn btn-brand" onClick={onStartPractice}>
                      <ClipboardCheck size={16} />
                      <span>Open Practice Questions (15 MCQs)</span>
                      <ArrowRight size={15} />
                    </button>
                    <button className="btn btn-outline" onClick={onExit}>
                      <ArrowLeft size={15} />
                      <span>Back to Hub</span>
                    </button>
                    <button className="btn btn-ghost" onClick={() => scrollToSlide(0)}>
                      <RotateCcw size={15} />
                      <span>Replay from Reel 1</span>
                    </button>
                  </div>
                </div>
              </article>
            </section>
          </div>

          {/* Right Floating Instagram-Reels-Style Action Rail */}
          <div className="reels-rail" aria-label="Reel Controls">
            <button
              className="rail-btn"
              onClick={() => scrollToSlide(activeIndex - 1)}
              disabled={activeIndex === 0}
              title="Previous reel (↑ / K)"
              aria-label="Previous reel"
            >
              <ChevronUp size={20} />
            </button>
            <button
              className="rail-btn"
              onClick={() => scrollToSlide(activeIndex + 1)}
              disabled={activeIndex >= totalSlides - 1}
              title="Next reel (↓ / J)"
              aria-label="Next reel"
            >
              <ChevronDown size={20} />
            </button>

            {activeReel && (
              <>
                <div className="rail-divider" />
                <button
                  className={`rail-btn ${isBookmarked ? 'bookmarked' : ''}`}
                  aria-pressed={isBookmarked}
                  onClick={() => onToggleBookmark(activeReel.id)}
                  title={isBookmarked ? 'Remove bookmark (B)' : 'Bookmark reel (B)'}
                  aria-label="Bookmark reel"
                >
                  <Bookmark size={18} fill={isBookmarked ? 'currentColor' : 'none'} />
                </button>
                <button
                  className={`rail-btn ${isCompleted ? 'active' : ''}`}
                  aria-pressed={isCompleted}
                  onClick={() => onToggleCompleted(activeReel.id)}
                  title={isCompleted ? 'Marked learned (M)' : 'Mark as learned (M)'}
                  aria-label="Mark learned"
                >
                  <Check size={18} />
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Thumb-Zone Bottom Control Bar (<=640px) */}
      <nav className="reels-mobile-bar" aria-label="Reel navigation and actions">
        <button
          className="mobile-bar-btn"
          onClick={() => scrollToSlide(activeIndex - 1)}
          disabled={activeIndex === 0}
        >
          <ChevronUp size={18} />
          <span>Prev</span>
        </button>
        <button
          className="mobile-bar-btn"
          onClick={() => scrollToSlide(activeIndex + 1)}
          disabled={activeIndex >= totalSlides - 1}
        >
          <ChevronDown size={18} />
          <span>Next</span>
        </button>
        {activeReel && (
          <>
            <button
              className={`mobile-bar-btn ${isBookmarked ? 'bookmarked' : ''}`}
              aria-pressed={isBookmarked}
              onClick={() => onToggleBookmark(activeReel.id)}
            >
              <Bookmark size={17} fill={isBookmarked ? 'currentColor' : 'none'} />
              <span>{isBookmarked ? 'Saved' : 'Save'}</span>
            </button>
            <button
              className={`mobile-bar-btn ${isCompleted ? 'active' : ''}`}
              aria-pressed={isCompleted}
              onClick={() => onToggleCompleted(activeReel.id)}
            >
              <Check size={17} />
              <span>{isCompleted ? 'Learned' : 'Mark'}</span>
            </button>
          </>
        )}
      </nav>

      {/* Desktop Keyboard Hints Bar */}
      {settings.showKeyboardHints && (
        <div className="reels-keyboard-bar">
          <span className="kbd-hint">
            <span className="kbd-chip">↑</span> <span className="kbd-chip">↓</span> or Scroll to switch reels
          </span>
          <span className="kbd-hint">
            <span className="kbd-chip">B</span> Bookmark
          </span>
          <span className="kbd-hint">
            <span className="kbd-chip">M</span> Toggle learned
          </span>
          <span className="kbd-hint">
            <span className="kbd-chip">Esc</span> Exit to hub
          </span>
        </div>
      )}

      {/* Diagram Lightbox Modal */}
      {zoomDiagram && (
        <div className="modal-backdrop" onClick={() => setZoomDiagram(null)}>
          <div
            className="modal-panel"
            style={{ maxWidth: '880px' }}
            role="dialog"
            aria-modal="true"
            aria-label={zoomDiagram.caption ?? 'Expanded Diagram'}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h3 className="modal-title">{zoomDiagram.caption ?? 'Visual Diagram'}</h3>
              <button
                className="icon-btn"
                onClick={() => setZoomDiagram(null)}
                aria-label="Close diagram preview"
              >
                <X size={16} />
              </button>
            </div>
            <div className="modal-body" style={{ overflowX: 'auto' }}>
              <div style={{ minWidth: '520px' }}>
                <DiagramRenderer id={zoomDiagram.id} />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Chapter Drawer */}
      {tocOpenMobile && (
        <div className="mobile-toc-drawer" onClick={() => setTocOpenMobile(false)}>
          <div
            className="mobile-toc-panel"
            role="dialog"
            aria-modal="true"
            aria-label="Chapters and Reels"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h3 className="modal-title">Chapters & Reels</h3>
              <button className="icon-btn" onClick={() => setTocOpenMobile(false)}>
                <X size={16} />
              </button>
            </div>
            <div style={{ overflowY: 'auto', padding: '0.75rem' }}>{renderTocList(true)}</div>
          </div>
        </div>
      )}
    </div>
  );
};
