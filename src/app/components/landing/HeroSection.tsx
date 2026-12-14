"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { RustIcon, TauriIcon } from "@/app/components/icons/TechIcons";
import { AmbientPlayer } from "./AmbientPlayer";
import { HeroInteractive } from "./HeroInteractive";
import { HeroTypewriter } from "./HeroTypewriter";
import { useAmbient } from "@/app/contexts/AmbientContext";

import RippleDistortion from "../ui/sexyripples";


type HeroVideo = {
    src: string;
    type: string;
    poster: string;
};

// hero background video rotation with verified webm files (initals.webm is kept exclusive to fluid gallery)
const HERO_VIDEOS: HeroVideo[] = [
    { src: "/videos/Windmills_Battlefield_1_Dawn_of_War_Live_Wallpaper.webm", type: "video/webm", poster: "/videos/posters/Windmills_Battlefield_1_Dawn_of_War_Live_Wallpaper.webp" },
    { src: "/videos/13861364_3840_2160_30fps.webm", type: "video/webm", poster: "/videos/posters/13861364_3840_2160_30fps.webp" },
    // { src: "/videos/lifeandeath.webm", type: "video/webm", poster: "/videos/posters/lifeandeath.webp" },
    { src: "/videos/Arylin_Forest_Live_Wallpaper.webm", type: "video/webm", poster: "/videos/posters/Arylin_Forest_Live_Wallpaper.webp" },
    { src: "/videos/Sacred_Tree_Falling_Leaves_Live_Wallpaper.webm", type: "video/webm", poster: "/videos/posters/Sacred_Tree_Falling_Leaves_Live_Wallpaper.webp" },
    { src: "/videos/laxenta.webm", type: "video/webm", poster: "/videos/posters/laxenta.webp" },
    { src: "/videos/Uncle_Panda_Remnant_Tale.webm", type: "video/webm", poster: "/videos/posters/Uncle_Panda_Remnant_Tale.webp" },
    { src: "/videos/GTRRARI.webm", type: "video/webm", poster: "/videos/posters/GTRRARI.webp" },
    { src: "/videos/Ajitani_Hifumi_Train_Ride_Blue_Archive_Live_Wallpaper.webm", type: "video/webm", poster: "/videos/posters/Ajitani_Hifumi_Train_Ride_Blue_Archive_Live_Wallpaper.webp" },
    { src: "/videos/Anime_Angel_Girl_and_Astronaut_in_Space_Live_Wallpaper.webm", type: "video/webm", poster: "/videos/posters/Anime_Angel_Girl_and_Astronaut_in_Space_Live_Wallpaper.webp" },
    { src: "/videos/initialstwo.webm", type: "video/webm", poster: "/videos/posters/initialstwo.webp" },
    { src: "/videos/Star_Yume__Wallhack_.webm", type: "video/webm", poster: "/videos/posters/Star_Yume__Wallhack_.webp" },
    { src: "/videos/Autumn_In_The_City_Pixel_Live_Wallpaper.webm", type: "video/webm", poster: "/videos/posters/Autumn_In_The_City_Pixel_Live_Wallpaper.webp" },
    { src: "/videos/Plana_Among_Blue_Hydrangeas.webm", type: "video/webm", poster: "/videos/posters/Plana_Among_Blue_Hydrangeas.webp" },
];

const HeroBackground = React.memo(() => (
    <div
        className="absolute inset-0 z-0 overflow-hidden pointer-events-none bg-black"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{
            __html: `
            <img id="hero-poster" src="${HERO_VIDEOS[0].poster}" alt="Background Poster" fetchpriority="high" class="object-cover absolute inset-0 z-0 w-full h-full opacity-100 transition-opacity duration-1000 ease-in-out" />
            <video id="hero-video" src="${HERO_VIDEOS[0].src}" autoplay muted loop playsinline preload="none" class="absolute inset-0 z-[1] w-full h-full object-cover opacity-0 transition-opacity duration-1000 ease-in-out"></video>
            <script>
                (function() {
                    try {
                        var videos = ${JSON.stringify(HERO_VIDEOS)};
                        var v = videos[Math.floor(Math.random() * videos.length)];
                        var poster = document.getElementById('hero-poster');
                        var video = document.getElementById('hero-video');
                        
                        poster.src = v.poster;
                        video.src = v.src;
                        window.__HERO_POSTER__ = v.poster;
                        window.__HERO_VIDEO__ = v.src;

                        // automatic audio activation specifically for gtrrari on first user interaction
                        var isGtr = v.src && v.src.indexOf('GTRRARI') !== -1;
                        if (isGtr) {
                            var unmuteGtr = function() {
                                if (video) {
                                    video.muted = false;
                                    video.volume = 0.85;
                                }
                                window.removeEventListener('click', unmuteGtr);
                                window.removeEventListener('pointerdown', unmuteGtr);
                                window.removeEventListener('keydown', unmuteGtr);
                            };
                            window.addEventListener('click', unmuteGtr, { once: true, passive: true });
                            window.addEventListener('pointerdown', unmuteGtr, { once: true, passive: true });
                            window.addEventListener('keydown', unmuteGtr, { once: true, passive: true });
                        }

                        var forcePlay = function() {
                            var playPromise = video.play();
                            if (playPromise !== undefined) {
                                playPromise.catch(function(e) { console.error('Autoplay blocked:', e); });
                            }
                        };

                        video.oncanplay = function() {
                            video.classList.replace('opacity-0', 'opacity-100');
                            forcePlay();
                        };

                        // defer video load until browser is idle so it doesn't block lcp
                        var startLoad = function() { 
                            video.load(); 
                            setTimeout(function() {
                                if (window.requestIdleCallback) {
                                    requestIdleCallback(function() { console.clear(); }, { timeout: 2000 });
                                } else {
                                    console.clear();
                                }
                            }, 1500);
                        };
                        if (window.requestIdleCallback) {
                            requestIdleCallback(startLoad, { timeout: 1500 });
                        } else {
                            setTimeout(startLoad, 200);
                        }

                    } catch (e) { console.error(e); }
                })();
            </script>
        `}}
    />
), () => true);

// isolated webgl ripple canvas prevents hero tree re-renders and eliminates hmr refresh triggers
const HeroRippleCanvas = React.memo(() => {
    const [mounted, setMounted] = useState(false);
    const [poster, setPoster] = useState(HERO_VIDEOS[0].poster);

    useEffect(() => {
        // synchronize webgl texture source with pre-hydration poster to prevent redundant network fetches
        const cachedPoster =
            (typeof window !== "undefined" && (window as Window & { __HERO_POSTER__?: string }).__HERO_POSTER__) ||
            document.getElementById('hero-poster')?.getAttribute('src') ||
            HERO_VIDEOS[0].poster;

        if (cachedPoster) {
            setPoster(cachedPoster);
        }

        // schedule webgl ripple distortion initialization only when browser main thread is idle
        // this guarantees zero blocking on initial page paint and prevents lcp regression
        if (typeof window !== "undefined" && "requestIdleCallback" in window) {
            const idleId = (window as Window & { requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => number }).requestIdleCallback(() => {
                setMounted(true);
            }, { timeout: 2000 });
            return () => {
                if ("cancelIdleCallback" in window) {
                    (window as Window & { cancelIdleCallback: (id: number) => void }).cancelIdleCallback(idleId);
                }
            };
        } else {
            const timer = setTimeout(() => {
                setMounted(true);
            }, 1000);
            return () => clearTimeout(timer);
        }
    }, []);

    if (!mounted) return null;

    return (
        <div
            className="absolute inset-0 z-[2] overflow-hidden pointer-events-none transition-opacity duration-1000 opacity-100"
        >
            <RippleDistortion
                src={poster}
                brushSize={140}
                strength={0.22}
                swirl={0.8}
                rings={3}
                spread={4}
                fade={2.6}
                dispersion={0.02}
                glint={0.25}
                tint="#00d8ff"
                tintAmount={0.03}
                grayscale={false}
                transparent={true}
                trigger="both"
                quality="medium"
                className="w-full h-full object-cover"
            />
        </div>
    );
});
HeroRippleCanvas.displayName = "HeroRippleCanvas";

export const HeroSection = () => {
    const ambient = useAmbient();
    const heroRef = useRef<HTMLElement | null>(null);

    // automatically pause background hero video when section is scrolled out of viewport
    useEffect(() => {
        const hero = heroRef.current;
        if (!hero) return;

        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    const video = document.getElementById("hero-video") as HTMLVideoElement | null;
                    if (!video) return;
                    if (entry.isIntersecting) {
                        video.play().catch(() => { });
                    } else {
                        video.pause();
                    }
                });
            },
            { threshold: 0.05 }
        );

        observer.observe(hero);
        return () => observer.disconnect();
    }, []);

    // handler for launching the 3d webgl gallery scene while initiating ambient audio
    const handleLaunchGallery = () => {
        ambient.forcePlay();
        const url = new URL(window.location.href);
        url.searchParams.set("gallery", "true");
        window.history.pushState({}, "", url.pathname + url.search);
        window.dispatchEvent(new Event("popstate"));
    };

    // handler for launching the standalone cinematic wallpaper mode
    const handleLaunchCinematic = () => {
        ambient.forcePlay();
        const url = new URL(window.location.href);
        url.searchParams.set("cinematic", "true");
        window.history.pushState({}, "", url.pathname + url.search);
        window.dispatchEvent(new Event("popstate"));
    };

    return (
        <section
            ref={heroRef}
            className="min-h-screen flex flex-col justify-between relative overflow-hidden px-6 sm:px-10 md:px-14 lg:px-20 pt-24 sm:pt-28 pb-10 sm:pb-14 bg-black text-white select-none"
        >
            {/* dynamic video background with fallback poster */}
            <HeroBackground />

            {/* interactive webgl ripple distortion backdrop isolated in memoized leaf component */}
            <HeroRippleCanvas />

            {/* subtle cinematic vignette overlay for optimal typography contrast */}
            <div
                aria-hidden="true"
                className="absolute inset-0 z-[3] pointer-events-none bg-gradient-to-t from-black/90 via-black/35 to-black/20"
            />

            {/* top row: ambient sound status indicator and quick actions */}
            <div className="relative z-10 w-full flex items-center justify-between pt-2">
                {/* sleek brand mark */}
                <div className="flex items-center">
                    <Image
                        src="/LxColorWall.webp"
                        alt="ColorWall Logo"
                        width={256}
                        height={96}
                        className="w-36 sm:w-44 md:w-52 h-auto object-contain drop-shadow-[0_2px_12px_rgba(0,0,0,0.6)]"
                        priority
                        fetchPriority="high"
                    />
                </div>

                {/* ambient player replacing the static sound button */}
                <div className="flex items-center">
                    <AmbientPlayer theme="dark" direction="down" align="right" />
                </div>
            </div>

            {/* main lower-quadrant typography headline */}
            <div className="relative z-10 w-full max-w-7xl my-auto pt-16 sm:pt-20 pb-8">
                {/* category tag / engine eyebrow */}
                {/* <div className="flex items-center gap-2 mb-4">
                    <span className="inline-block w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
                    <span className="font-mono text-[11px] sm:text-xs tracking-[0.2em] uppercase text-cyan-300/90 font-medium">
                        Next-Gen Desktop Engine
                    </span>
                </div> */}

                {/* massive editorial headline */}
                <h1
                    className="text-white text-left font-outfit uppercase tracking-[-0.04em] leading-[0.94] drop-shadow-[0_4px_24px_rgba(0,0,0,0.9)]"
                    style={{
                        fontWeight: 300,
                        fontSize: "clamp(2.75rem, 7.2vw, 6.75rem)",
                    }}
                >
                    THE DESKTOP CUSTOMIZATION
                    <br />
                    <span className="text-white/90 font-[200]">YOU DESERVE.</span>
                </h1>

                {/* dynamic typewriter statement */}
                <div className="mt-4 sm:mt-6 max-w-2xl text-left">
                    <HeroTypewriter />
                </div>
            </div>

            {/* bottom grid bar: tech badge, editorial story block, and action triggers */}
            <div className="relative z-10 w-full grid grid-cols-1 lg:grid-cols-12 gap-6 items-end pt-6 border-t border-white/10">
                {/* left: tech spec badge */}
                <div className="lg:col-span-3 flex items-center">
                    <div className="flex flex-col text-left font-mono">
                        <div className="flex items-center gap-1.5 mt-1">
                            <span className="text-xs sm:text-sm font-bold tracking-wider text-white flex items-center gap-1.5">
                                <RustIcon className="w-3.5 h-3.5 text-white/90 shrink-0" />
                                <span>Rust</span>
                            </span>
                            <span className="text-white/40 text-xs font-normal">+</span>
                            <span className="text-xs sm:text-sm font-bold tracking-wider text-white flex items-center gap-1.5">
                                <TauriIcon className="w-3.5 h-3.5 text-white/90 shrink-0" />
                                <span>Tauri</span>
                            </span>
                        </div>
                        <span className="text-[9px] font-medium tracking-wide text-white/60 mt-0.5">
                            Windows 10/11 · Direct3D11 / MediaFoundation
                        </span>
                    </div>
                </div>

                {/* center: editorial story block */}
                <div className="lg:col-span-5 flex flex-col justify-center text-left">
                    <p className="text-white/80 text-xs sm:text-sm leading-relaxed font-outfit max-w-lg">
                        ColorWall is a Desktop customization engine for Windows-10/11 with directx11 decoding for both scenes and wallpapers(inbuilt HEVC), offline support, Marketplace(200k+ Wallpapers and Scenes), Studio, Api, Widgets and so much more out of the box. Could be said it's a Cool - because we made it, better & performant alternative to Lively Wallpaper & WallpaperEngine, or anything, read specs below!
                    </p>
                    {/* quick experience launchers */}
                    <div className="flex flex-wrap items-center gap-2 mt-3.5">
                        <button
                            type="button"
                            onClick={handleLaunchCinematic}
                            className="group inline-flex items-center gap-1.5 px-3.5 py-2 border-white/20 hover:border-white/40 text-[11px] font-mono font-medium text-white transition-all uppercase tracking-wider cursor-pointer"
                        >
                            <span>Cinematic Mode</span>
                            <span className="text-xs transition-transform group-hover:translate-x-0.5">→</span>
                        </button>
                        <button
                            type="button"
                            onClick={handleLaunchGallery}
                            className="group inline-flex items-center gap-1.5 px-3.5 py-2 hover:border-white/40 text-[11px] font-mono font-medium text-white transition-all uppercase tracking-wider cursor-pointer"
                        >
                            <span>3D Scene</span>
                            <span className="text-xs transition-transform group-hover:translate-x-0.5">→</span>
                        </button>
                    </div>
                </div>

                {/* right: interactive buttons & scroll indicator */}
                <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col items-start lg:items-end justify-between gap-3">
                    <HeroInteractive />

                    <Link
                        href="/creators"
                        className="group inline-flex items-center justify-center gap-2 px-4 py-2.5 sm:px-5 sm:py-3 rounded-xl font-semibold text-xs sm:text-sm tracking-wide transition-all duration-300 hover:-translate-y-0.5 border border-white/20 text-white bg-black/30 hover:border-white/40 hover:bg-white/10"
                    >
                        <span className="font-mono text-xs sm:text-sm">@</span>
                        <span>Reserve Handle</span>
                        {/* <span className="text-xs transition-transform group-hover:translate-x-0.5">→</span> */}
                    </Link>

                    <div className="hidden lg:flex items-center gap-2 text-[10px] sm:text-[11px] font-mono font-semibold tracking-[0.2em] uppercase text-white/60 mt-1">
                        <span>SCROLL TO EXPLORE</span>
                        <span className="animate-pulse text-white">→</span>
                    </div>
                </div>
            </div>
        </section>
    );
};

