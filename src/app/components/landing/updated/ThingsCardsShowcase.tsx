"use client";

import React from "react";
import { useAmbient } from "@/app/contexts/AmbientContext";
import { cn } from "@/lib/utils";

interface ThingsCardsShowcaseProps {
  isDark?: boolean;
}

// tight crop of each editorial png so transparent padding does not shift the object
interface SpriteCrop {
  src: string;
  x: number;
  y: number;
  w: number;
  h: number;
  srcW: number;
  srcH: number;
}

const sprites = {
  window: {
    src: "/editorial/homepage/673e39ab001c450be691a5f6_Open_Window%20(1)-p-800.png",
    x: 114,
    y: 163,
    w: 160,
    h: 221,
    srcW: 800,
    srcH: 800,
  },
  painting: {
    src: "/editorial/homepage/f_painting_new-p-800.png",
    x: 516,
    y: 157,
    w: 164,
    h: 202,
    srcW: 800,
    srcH: 800,
  },
  shelf: {
    src: "/editorial/homepage/67366296b4cf7bb129952e87_shelf_new-p-800.png",
    x: 274,
    y: 166,
    w: 172,
    h: 256,
    srcW: 800,
    srcH: 800,
  },
  carpet: {
    src: "/editorial/homepage/673662e72d63ccaf3c0af7bb_carpet_new-p-800.png",
    x: 184,
    y: 463,
    w: 400,
    h: 237,
    srcW: 800,
    srcH: 800,
  },
  sofa: {
    src: "/editorial/homepage/673662969e03aef61f07177d_sofa_new-p-800.png",
    x: 106,
    y: 338,
    w: 233,
    h: 206,
    srcW: 800,
    srcH: 800,
  },
  table: {
    src: "/editorial/homepage/673662e76ee3a41cb6ae1dd4_desk_new-p-800.png",
    x: 421,
    y: 330,
    w: 266,
    h: 226,
    srcW: 800,
    srcH: 800,
  },
  plant: {
    src: "/editorial/homepage/673662960f25280c0ca517c7_plant_new-p-800.png",
    x: 655,
    y: 410,
    w: 66,
    h: 162,
    srcW: 800,
    srcH: 800,
  },
  mac: {
    src: "/editorial/homepage/Desk_things_cropped.png",
    x: 3,
    y: 2,
    w: 198,
    h: 147,
    srcW: 204,
    srcH: 152,
  },
  // tv: {
  //   src: "/editorial/homepage/670f18f95e251b5a9c8be968_Retro_TV_On2.png",
  //   x: 57,
  //   y: 23,
  //   w: 926,
  //   h: 988,
  //   srcW: 1024,
  //   srcH: 1024,
  // },
  cat: {
    src: "/editorial/homepage/67366296ef3c28f62400b0f6_cat_new-p-800.png",
    x: 557,
    y: 468,
    w: 73,
    h: 75,
    srcW: 800,
    srcH: 800,
  },
} satisfies Record<string, SpriteCrop>;

// back to front. mobile positions fill the short stage; lg positions sit above the pills
const roomPieces: { key: keyof typeof sprites; className: string }[] = [
  {
    key: "window",
    className: "left-[4%] top-[5%] w-[22%] lg:left-[8%] lg:top-[3%] lg:w-[13%] z-[1]",
  },
  {
    key: "painting",
    className: "left-[58%] top-[3%] w-[20%] lg:left-[70%] lg:top-[1%] lg:w-[12%] z-[2]",
  },
  {
    key: "shelf",
    className: "left-[34%] top-[7%] w-[18%] lg:left-[40%] lg:top-[4%] lg:w-[11%] z-[3]",
  },
  {
    key: "carpet",
    className: "left-[16%] top-[52%] w-[58%] lg:left-[22%] lg:top-[30%] lg:w-[42%] z-[4]",
  },
  {
    key: "sofa",
    className: "left-[2%] top-[40%] w-[36%] lg:left-[10%] lg:top-[22%] lg:w-[24%] z-[5]",
  },
  {
    key: "table",
    className: "left-[40%] top-[38%] w-[34%] lg:left-[46%] lg:top-[20%] lg:w-[22%] z-[6]",
  },
  {
    key: "plant",
    className: "left-[78%] top-[30%] w-[11%] lg:left-[72%] lg:top-[18%] lg:w-[7%] z-[7]",
  },
  {
    key: "mac",
    className: "left-[48%] top-[28%] w-[24%] lg:left-[51%] lg:top-[12%] lg:w-[15%] z-[8]",
  },
  // {
  //   key: "tv",
  //   className: "left-[66%] top-[46%] w-[24%] lg:left-[68%] lg:top-[24%] lg:w-[15%] z-[9]",
  // },
  {
    key: "cat",
    className:
      "left-[30%] top-[66%] w-[12%] lg:left-[36%] lg:top-[40%] lg:w-[7%] z-[10] motion-safe:animate-[cw-cat-bob_3.2s_ease-in-out_infinite]",
  },
];

function RoomSprite({ sprite, className }: { sprite: SpriteCrop; className: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("absolute pointer-events-none", className)}
      style={{ aspectRatio: `${sprite.w} / ${sprite.h}` }}
    >
      <img
        src={sprite.src}
        alt=""
        draggable={false}
        loading="lazy"
        decoding="async"
        className="absolute max-w-none select-none"
        style={{
          width: `${(sprite.srcW / sprite.w) * 100}%`,
          height: `${(sprite.srcH / sprite.h) * 100}%`,
          left: `${(-sprite.x / sprite.w) * 100}%`,
          top: `${(-sprite.y / sprite.h) * 100}%`,
        }}
      />
    </div>
  );
}

// lightweight things-style room. one panel, cropped sprites, no blurs or box shadows
export function ThingsCardsShowcase({ isDark = true }: ThingsCardsShowcaseProps) {
  const ambient = useAmbient();

  // launch full screen 3d webgl gallery overlay and activate ambient sound track
  const handleLaunchGallery = () => {
    try {
      ambient.forcePlay();
    } catch {
      // audio play safeguard
    }
    const url = new URL(window.location.href);
    url.searchParams.set("gallery", "true");
    window.history.pushState({}, "", url.pathname + url.search);
    window.dispatchEvent(new Event("popstate"));
  };

  return (
    <div className="mt-10 sm:mt-14 w-full select-none">
      <style>{`@keyframes cw-cat-bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }`}</style>
      <div
        onClick={handleLaunchGallery}
        role="button"
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            handleLaunchGallery();
          }
        }}
        data-theme={isDark ? "dark" : "light"}
        className="group relative flex flex-col overflow-hidden rounded-[2.2rem] border-2 border-[#545ebb] bg-[#545ebb] cursor-pointer transition-colors duration-200 hover:border-[#737ee6] sm:rounded-[2.8rem] lg:block lg:min-h-[640px]"
      >
        <div className="relative h-[380px] shrink-0 sm:h-[440px] lg:absolute lg:inset-0 lg:h-auto">
          {roomPieces.map((piece) => (
            <RoomSprite key={piece.key} sprite={sprites[piece.key]} className={piece.className} />
          ))}
        </div>

        <div className="relative z-20 flex flex-col gap-4 p-5 sm:p-7 lg:absolute lg:inset-0 lg:justify-between">
          <div className="flex items-center justify-between w-full">
            <div className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-black/40 px-3.5 py-1.5 text-[11px] font-mono font-medium text-white sm:text-xs">
              <span className="uppercase tracking-wider">Click for magic!</span>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-[1.2rem] bg-[#c3caff] transition-transform duration-200 group-hover:scale-105">
              <div className="h-2.5 w-2.5 rounded-full bg-[#1b1f48]" />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-[1.5rem] bg-[#dbe0ff] p-5 text-[#13163a] sm:p-6 lg:col-span-1">
              <h3 className="font-outfit text-2xl font-[700] tracking-tight text-[#13163a] sm:text-3xl">8K Ready</h3>
              <p className="mt-1.5 text-xs font-sans leading-relaxed text-[#2c3367] sm:text-sm">
                Hardware IMF with native 8K display support and independent monitor scaling. Click to launch the live 3D animation.
              </p>
            </div>

            <div className="rounded-[1.5rem] bg-[#dbe0ff] p-5 text-[#13163a] sm:p-6">
              <div className="flex items-baseline gap-2.5">
                <span className="font-outfit text-2xl font-[700] tracking-tight text-[#13163a] sm:text-3xl">~100MB</span>
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#343b78] sm:text-xs">
                  Idle memory
                </span>
              </div>
              <p className="mt-1 text-xs font-sans leading-relaxed text-[#2c3367] sm:text-sm">
                Rust runtime memory footprint with zero background bloat, handle leaks, or garbage collection spikes.
              </p>
            </div>

            <div className="rounded-[1.5rem] bg-[#dbe0ff] p-5 text-[#13163a] sm:col-span-2 sm:p-6 lg:col-span-1">
              <div className="flex items-baseline gap-2.5">
                <span className="font-outfit text-2xl font-[700] tracking-tight text-[#13163a] sm:text-3xl">0% Load</span>
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#343b78] sm:text-xs">
                  Game auto-pause
                </span>
              </div>
              <p className="mt-1 text-xs font-sans leading-relaxed text-[#2c3367] sm:text-sm">
                Direct hardware swapchain pause when full-screen 3D games or GPU-heavy applications are detected. Built to step out of your way &lt;3
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
