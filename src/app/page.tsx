"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useTheme } from "@/app/contexts/ThemeContext";
import { useProtection } from "@/hooks/use-protection";
import { HeroSection } from "@/app/components/landing/HeroSection";
import { FAQSection } from "@/app/components/landing/FAQSection";
import { Footer } from "@/app/components/Footer";
import { ImmersiveModeHost } from "@/app/components/landing/ImmersiveModeHost";

// dynamic client only import for interactive threejs wave canvas to avoid ssr window reference issues
const WigglyFeatureShowcase = dynamic(
  () => import("@/app/components/landing/updated/WigglyFeatureShowcase").then((mod) => mod.WigglyFeatureShowcase),
  { ssr: false }
);

// defer mounting threejs showcase and its 7 texture fetches until user scrolls near the fold
function DeferredShowcase({ theme }: { theme: "dark" | "light" }) {
  const sentinelRef = useRef<HTMLDivElement>(null);
  const [shouldMount, setShouldMount] = useState(false);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || shouldMount) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldMount(true);
          observer.disconnect();
        }
      },
      { rootMargin: "600px 0px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [shouldMount]);

  return (
    <div ref={sentinelRef} className="min-h-screen">
      {shouldMount ? <WigglyFeatureShowcase theme={theme} /> : null}
    </div>
  );
}

export default function ColorWallLanding() {
  const { theme } = useTheme();
  useProtection();

  return (
    <ImmersiveModeHost>
      <div className={`relative min-h-screen select-none ${theme === "dark" ? "text-white" : "text-slate-900"}`}>
        <div className="relative z-10">
          <HeroSection />

          {/* signature tactile scrolly card slipping over the hero with threejs wiggly canvas */}
          <DeferredShowcase theme={theme} />

          <FAQSection theme={theme} />

          <Footer theme={theme} />
        </div>
      </div>
    </ImmersiveModeHost>
  );
}
