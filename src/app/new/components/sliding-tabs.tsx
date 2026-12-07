"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import subStyles from "../subpages.module.css";

export interface SlidingTabOption {
  readonly id: string;
  readonly label: string;
}

/**
 * Shared-element FLIP horizontal tab bar (smooth-ui Pattern g).
 * Uses ONE single electric-blue indicator moved strictly via GPU transform
 * (translate3d + scaleX) so rapid clicks interrupt smoothly from the live frame.
 */
export function SlidingTabs({
  tabs,
  activeId,
  onChange,
  ariaLabel,
  className = "",
  compact = false,
}: {
  tabs: readonly SlidingTabOption[];
  activeId: string;
  onChange: (id: string, direction: 1 | -1) => void;
  ariaLabel: string;
  className?: string;
  compact?: boolean;
}) {
  const listRef = useRef<HTMLDivElement>(null);
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const hasMeasuredRef = useRef(false);
  const [indicator, setIndicator] = useState<{
    left: number;
    width: number;
    ready: boolean;
    animate: boolean;
  }>({ left: 0, width: 0, ready: false, animate: false });

  const measure = useCallback(
    (animate: boolean) => {
      const container = listRef.current;
      const activeEl = btnRefs.current[activeId];
      if (!container || !activeEl) return;
      const cRect = container.getBoundingClientRect();
      const aRect = activeEl.getBoundingClientRect();
      const left = aRect.left - cRect.left + container.scrollLeft;
      const width = aRect.width;
      setIndicator({ left, width, ready: width > 0, animate });
    },
    [activeId],
  );

  useLayoutEffect(() => {
    measure(hasMeasuredRef.current);
    hasMeasuredRef.current = true;
  }, [measure]);

  useEffect(() => {
    const container = listRef.current;
    if (!container) return;
    const ro = new ResizeObserver(() => measure(false));
    ro.observe(container);
    return () => ro.disconnect();
  }, [measure]);

  function handleSelect(nextId: string) {
    if (nextId === activeId) return;
    const prevIdx = tabs.findIndex((t) => t.id === activeId);
    const nextIdx = tabs.findIndex((t) => t.id === nextId);
    const direction: 1 | -1 = nextIdx >= prevIdx ? 1 : -1;
    onChange(nextId, direction);
  }

  return (
    <div
      ref={listRef}
      className={`${compact ? subStyles.slidingTabsCompact : subStyles.horizontalTabsBar} ${className}`}
      role="tablist"
      aria-label={ariaLabel}
    >
      {tabs.map((tab) => {
        const isActive = tab.id === activeId;
        return (
          <button
            key={tab.id}
            ref={(el) => {
              btnRefs.current[tab.id] = el;
            }}
            type="button"
            role="tab"
            aria-selected={isActive}
            className={`${subStyles.slidingTabBtn} ${
              isActive ? subStyles.slidingTabBtnActive : ""
            }`}
            onClick={() => handleSelect(tab.id)}
          >
            {tab.label}
          </button>
        );
      })}

      <span
        aria-hidden="true"
        className={`${subStyles.slidingTabIndicator} ${
          indicator.animate ? subStyles.slidingTabIndicatorAnimated : ""
        }`}
        style={{
          opacity: indicator.ready ? 1 : 0,
          transform: `translate3d(${indicator.left}px, 0, 0) scaleX(${indicator.width})`,
        }}
      />
    </div>
  );
}
