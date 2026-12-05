"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import { useTheme } from "@/app/contexts/ThemeContext";
import { cn } from "@/lib/utils";

// lusion creative studio inspired interactive custom scrollbar
export function CustomScrollbar() {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const trackRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  const progressTextRef = useRef<HTMLSpanElement>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const isVisibleRef = useRef(false);
  const hideTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const dragStartYRef = useRef(0);
  const dragStartScrollRef = useRef(0);
  // cache layout metrics from resizeobserver so scroll ticks never trigger forced reflows
  const metricsRef = useRef({
    docHeight: 0,
    winHeight: 0,
    trackHeight: 0,
    thumbHeight: 60,
  });

  // awaken scrollbar visibility and schedule fade out timer when scrolling ceases
  const wakeScrollbar = useCallback(() => {
    if (!isVisibleRef.current) {
      isVisibleRef.current = true;
      setIsVisible(true);
    }
    if (hideTimeoutRef.current) {
      clearTimeout(hideTimeoutRef.current);
    }
    hideTimeoutRef.current = setTimeout(() => {
      isVisibleRef.current = false;
      setIsVisible(false);
    }, 1800);
  }, []);

  // apply cached geometry and scroll position directly to dom nodes without react rerenders
  const paintThumb = useCallback(() => {
    rafIdRef.current = null;
    const thumbEl = thumbRef.current;
    if (!thumbEl) return;

    const { docHeight, winHeight, trackHeight, thumbHeight } = metricsRef.current;
    const maxScroll = docHeight - winHeight;
    if (maxScroll <= 0 || trackHeight <= 0) return;

    const availableTrack = trackHeight - thumbHeight;
    const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    const thumbTop = progress * availableTrack;

    thumbEl.style.height = `${thumbHeight}px`;
    thumbEl.style.transform = `translate3d(0, ${thumbTop}px, 0)`;

    if (progressTextRef.current) {
      progressTextRef.current.textContent = `${Math.round(progress * 100)}%`;
    }
  }, []);

  // refresh cached layout dimensions only when viewport, document, or track size changes
  const measureMetrics = useCallback(() => {
    if (!trackRef.current) return;
    const docHeight = document.documentElement.scrollHeight;
    const winHeight = window.innerHeight;
    const trackHeight = trackRef.current.clientHeight;
    const computedThumbHeight =
      docHeight > 0
        ? Math.max(40, Math.min(trackHeight * 0.4, (winHeight / docHeight) * trackHeight))
        : 60;

    metricsRef.current = {
      docHeight,
      winHeight,
      trackHeight,
      thumbHeight: computedThumbHeight,
    };

    if (rafIdRef.current === null) {
      rafIdRef.current = window.requestAnimationFrame(paintThumb);
    }
  }, [paintThumb]);

  // listen to window scroll via raf and observe layout size changes without scroll-time reflows
  useEffect(() => {
    const handleScroll = () => {
      wakeScrollbar();
      if (rafIdRef.current === null) {
        rafIdRef.current = window.requestAnimationFrame(paintThumb);
      }
    };

    const resizeObserver = new ResizeObserver(() => {
      measureMetrics();
    });
    resizeObserver.observe(document.documentElement);
    if (trackRef.current) {
      resizeObserver.observe(trackRef.current);
    }

    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", measureMetrics, { passive: true });
    measureMetrics();

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", measureMetrics);
      if (rafIdRef.current !== null) window.cancelAnimationFrame(rafIdRef.current);
      if (hideTimeoutRef.current) clearTimeout(hideTimeoutRef.current);
    };
  }, [wakeScrollbar, paintThumb, measureMetrics]);

  // handle direct track clicks to jump smoothly to targeted position
  const handleTrackClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!trackRef.current) return;
    const rect = trackRef.current.getBoundingClientRect();
    const clickY = e.clientY - rect.top;
    const trackHeight = rect.height;
    const targetRatio = Math.max(0, Math.min(1, clickY / trackHeight));
    const maxScroll = metricsRef.current.docHeight - metricsRef.current.winHeight;

    window.scrollTo({
      top: targetRatio * maxScroll,
      behavior: "smooth",
    });
  };

  // initialize dragging physics when pointer engages the thumb
  const handleThumbPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.preventDefault();
    setIsDragging(true);
    wakeScrollbar();

    dragStartYRef.current = e.clientY;
    dragStartScrollRef.current = window.scrollY;

    const handlePointerMove = (moveEvent: PointerEvent) => {
      const { docHeight, winHeight, trackHeight, thumbHeight } = metricsRef.current;
      const availableTrack = trackHeight - thumbHeight;
      if (availableTrack <= 0) return;

      const deltaY = moveEvent.clientY - dragStartYRef.current;
      const maxScroll = docHeight - winHeight;

      const scrollDelta = (deltaY / availableTrack) * maxScroll;
      window.scrollTo({
        top: Math.max(0, Math.min(maxScroll, dragStartScrollRef.current + scrollDelta)),
        behavior: "auto",
      });
    };

    const handlePointerUp = () => {
      setIsDragging(false);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
  };

  return (
    <div
      onMouseEnter={() => {
        setIsHovered(true);
        wakeScrollbar();
      }}
      onMouseLeave={() => setIsHovered(false)}
      className="hidden md:flex fixed right-2 sm:right-3.5 top-8 bottom-8 z-[9999] items-center pointer-events-auto select-none"
      aria-hidden="true"
    >
      {/* interactive vertical track with hover hit area */}
      <div
        ref={trackRef}
        onClick={handleTrackClick}
        className={cn(
          "relative h-full transition-all duration-300 flex items-center justify-center cursor-pointer",
          isHovered || isDragging ? "w-4" : "w-2"
        )}
      >
        {/* subtle center background rail line */}
        <div
          className={cn(
            "h-full rounded-full transition-all duration-300",
            isHovered || isDragging
              ? "w-[3px] opacity-100"
              : "w-[2px] opacity-40",
            isDark ? "bg-white/10" : "bg-black/10"
          )}
        />

        {/* custom floating scroll thumb with lusion inspired glow and expansion */}
        <div
          ref={thumbRef}
          onPointerDown={handleThumbPointerDown}
          style={{
            height: `${metricsRef.current.thumbHeight}px`,
            transform: "translate3d(0, 0px, 0)",
          }}
          className={cn(
            "absolute top-0 rounded-full cursor-grab active:cursor-grabbing transition-[width,opacity,box-shadow] duration-150 ease-out will-change-transform flex items-center justify-center",
            isHovered || isDragging
              ? "w-[8px] sm:w-[9px] shadow-[0_0_16px_rgba(112,214,255,0.7)]"
              : "w-[4px] sm:w-[5px] shadow-[0_0_8px_rgba(255,255,255,0.25)]",
            isVisible || isHovered || isDragging ? "opacity-100" : "opacity-25",
            isDark
              ? "bg-gradient-to-b from-[#ffffff] via-[#c3caff] to-[#70d6ff]"
              : "bg-gradient-to-b from-[#1b1f48] via-[#3d4585] to-[#545ebb]"
          )}
        >
          {/* floating percentage readout pill shown on hover or drag */}
          <div
            className={cn(
              "absolute right-full mr-3.5 px-2 py-0.5 rounded-full text-[10px] font-mono font-medium tracking-wider shadow-lg pointer-events-none whitespace-nowrap transition-opacity duration-200",
              isHovered || isDragging ? "opacity-100" : "opacity-0",
              isDark
                ? "bg-[#1b1f48]/90 text-white border border-white/20 backdrop-blur-md"
                : "bg-white/95 text-[#13163a] border border-black/10 backdrop-blur-md"
            )}
          >
            <span ref={progressTextRef}>0%</span>
          </div>
        </div>
      </div>
    </div>
  );
}

