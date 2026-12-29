import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  List,
  RotateCcw,
} from 'lucide-react';
import { DiagramRenderer } from './DiagramRenderer';
import { ReelBody } from './ReelBody';
import { Dialog, DialogHeader, SegmentStrip } from './ui';
import type { AppSettings, DomainSection, ReelItem } from '../types';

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

const ScrollableCardBody: React.FC<{ label: string; children: React.ReactNode }> = ({
  label,
  children,
}) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [hasMoreBelow, setHasMoreBelow] = useState(false);
  const [overflows, setOverflows] = useState(false);

  const checkOverflow = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const remaining = el.scrollHeight - el.clientHeight - el.scrollTop;
    setHasMoreBelow(remaining > 18);
    setOverflows(el.scrollHeight > el.clientHeight + 1);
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
      <div
        className="reel-card-scroll"
        ref={scrollRef}
        onScroll={checkOverflow}
        // Lets keyboard users scroll long cards
        tabIndex={overflows ? 0 : undefined}
        role={overflows ? 'region' : undefined}
        aria-label={overflows ? label : undefined}
      >
        {children}
      </div>
      {hasMoreBelow && (
        <div className="reel-scroll-cue" aria-hidden="true">
          <span>
            More below <ChevronDown size={14} />
          </span>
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
  const [zoomDiagram, setZoomDiagram] = useState<{ id: string; caption: string } | null>(null);

  const feedRef = useRef<HTMLDivElement | null>(null);
  const slideRefs = useRef<Array<HTMLDivElement | null>>([]);
  const hasScrolledInitial = useRef(false);

  const scrollToSlide = useCallback(
    (index: number, behavior: ScrollBehavior = 'smooth') => {
      const clamped = Math.min(Math.max(index, 0), totalSlides - 1);
      const target = slideRefs.current[clamped];
      if (target) {
        const calm =
          settings.reducedMotion || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        target.scrollIntoView({ behavior: calm ? 'auto' : behavior, block: 'start' });
      }
    },
    [settings.reducedMotion, totalSlides],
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
      { root, threshold: [0.55, 0.75] },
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

  const learnedCount = domain.reels.filter((r) => completedReels.includes(r.id)).length;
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
        onExit();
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
  }, [activeIndex, activeReel, onExit, onToggleBookmark, onToggleCompleted, scrollToSlide]);

  // Group reels by chapter for TOC
  const chapterGroups = domain.reels.reduce<
    Array<{ chapter: string; items: Array<{ reel: ReelItem; idx: number }> }>
  >((acc, reel, idx) => {
    const last = acc[acc.length - 1];
    if (last && last.chapter === reel.chapter) {
      last.items.push({ reel, idx });
    } else {
      acc.push({ chapter: reel.chapter, items: [{ reel, idx }] });
    }
    return acc;
  }, []);

  const hint = (key: string) =>
    settings.showKeyboardHints && (
      <kbd className="hide-touch" aria-hidden="true">
        {key}
      </kbd>
    );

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
                aria-current={idx === activeIndex ? 'step' : undefined}
                onClick={() => {
                  scrollToSlide(idx);
                  if (closeMobile) setTocOpenMobile(false);
                }}
              >
                <span className={`toc-num ${done ? 'done' : ''}`} aria-hidden="true">
                  {idx + 1}
                </span>
                <span className="toc-item-text">
                  {reel.title}
                  {done && <span className="sr-only"> (learned)</span>}
                </span>
                {saved && (
                  <Bookmark
                    size={14}
                    className="toc-saved"
                    fill="currentColor"
                    aria-label="Saved"
                  />
                )}
              </button>
            );
          })}
        </div>
      ))}
    </>
  );

  return (
    <div className="reels-shell">
      {/* Top Bar */}
      <header className="reels-topbar">
        <button className="btn btn-outline btn-sm" onClick={onExit}>
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Exit</span>
        </button>
        <div className="focus-heading">
          <h1 className="focus-title">
            {domain.shortLabel}: {domain.title}
          </h1>
          <div className="focus-sub">{activeReel ? activeReel.chapter : 'Section complete'}</div>
        </div>
        <span className="counter" aria-live="polite">
          {Math.min(activeIndex + 1, domain.reels.length)} / {domain.reels.length}
        </span>
        <button
          className="icon-btn"
          onClick={() => {
            if (window.innerWidth <= 1024) {
              setTocOpenMobile(true);
            } else {
              setTocOpenDesktop((v) => !v);
            }
          }}
          title="Show or hide the reel list"
          aria-label="Show or hide the reel list"
        >
          <List size={20} aria-hidden="true" />
        </button>
      </header>

      <SegmentStrip
        label={`Reel ${Math.min(activeIndex + 1, domain.reels.length)} of ${domain.reels.length}, ${learnedCount} learned`}
        states={domain.reels.map((r, i) =>
          i === activeIndex ? 'current' : completedReels.includes(r.id) ? 'done' : 'open',
        )}
      />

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
                  <ScrollableCardBody label={reel.title}>
                    <ReelBody
                      reel={reel}
                      showPages={settings.showPageTags}
                      onZoomDiagram={setZoomDiagram}
                    />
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
                <div className="reels-end-card">
                  <h2 className="reel-title">
                    {learnedCount === domain.reels.length
                      ? `You've studied all of ${domain.shortLabel}`
                      : `You've reached the end of ${domain.shortLabel}`}
                  </h2>
                  <p className="reel-lead">
                    {learnedCount} of {domain.reels.length} reels learned. Take the{' '}
                    {domain.practiceQuestions.length}-question quiz now, while it's fresh.
                  </p>
                  <div className="btn-row">
                    <button className="btn btn-primary btn-lg" onClick={onStartPractice}>
                      <span>Take the quiz</span>
                      <ArrowRight size={18} aria-hidden="true" />
                    </button>
                    <button className="btn btn-outline btn-lg" onClick={() => scrollToSlide(0)}>
                      <RotateCcw size={17} aria-hidden="true" />
                      <span>Back to reel 1</span>
                    </button>
                  </div>
                </div>
              </article>
            </section>
          </div>

          <div className="reels-controls" role="group" aria-label="Reel controls">
            <button
              className="btn btn-outline"
              onClick={() => scrollToSlide(activeIndex - 1)}
              disabled={activeIndex === 0}
              title="Previous reel (Up arrow or K)"
            >
              <ChevronUp size={19} aria-hidden="true" />
              <span>Back</span>
              {hint('↑')}
            </button>
            <button
              className={`btn btn-outline ${isBookmarked ? 'on' : ''}`}
              aria-pressed={isBookmarked}
              disabled={!activeReel}
              onClick={() => activeReel && onToggleBookmark(activeReel.id)}
              title="Save for later (B)"
            >
              <Bookmark
                size={18}
                fill={isBookmarked ? 'currentColor' : 'none'}
                aria-hidden="true"
              />
              <span>{isBookmarked ? 'Saved' : 'Save'}</span>
              {hint('B')}
            </button>
            <button
              className={`btn btn-outline ${isCompleted ? 'learned' : ''}`}
              aria-pressed={isCompleted}
              disabled={!activeReel}
              onClick={() => activeReel && onToggleCompleted(activeReel.id)}
              title="Mark as learned (M)"
            >
              <Check size={19} aria-hidden="true" />
              <span>{isCompleted ? 'Learned' : 'Mark learned'}</span>
              {hint('M')}
            </button>
            <button
              className="btn btn-primary"
              onClick={() => scrollToSlide(activeIndex + 1)}
              disabled={activeIndex >= totalSlides - 1}
              title="Next reel (Down arrow or J)"
            >
              <ChevronDown size={19} aria-hidden="true" />
              <span>Next</span>
              {hint('↓')}
            </button>
          </div>
        </div>
      </div>

      {zoomDiagram && (
        <Dialog label={zoomDiagram.caption} maxWidth={920} onClose={() => setZoomDiagram(null)}>
          <DialogHeader title={zoomDiagram.caption} onClose={() => setZoomDiagram(null)} />
          <div className="modal-body diagram-zoom">
            <div>
              <DiagramRenderer id={zoomDiagram.id} />
            </div>
          </div>
        </Dialog>
      )}

      {tocOpenMobile && (
        <Dialog label="Reel list" variant="drawer" onClose={() => setTocOpenMobile(false)}>
          <DialogHeader title="Reels" onClose={() => setTocOpenMobile(false)} />
          <div className="drawer-body">{renderTocList(true)}</div>
        </Dialog>
      )}
    </div>
  );
};
