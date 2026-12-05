import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Geist, Geist_Mono, Quicksand, Spline_Sans, Outfit } from "next/font/google";
import "./globals.css";

import { ThemeProvider } from "@/app/contexts/ThemeContext";
import { AuthProvider } from "@/app/contexts/AuthContext";
import { Navbar } from "@/app/components/Navbar";
import { SmoothScroller } from "@/app/components/SmoothScroller";
import { CustomScrollbar } from "@/app/components/CustomScrollbar";
import { GlobalAmbientPlayer } from "@/app/components/GlobalAmbientPlayer";
import { AmbientProvider } from "@/app/contexts/AmbientContext";
import { AtmosphericSky } from "@/app/components/landing/updated/AtmosphericSky";
import { GlobalLoadingCurtain } from "@/app/components/GlobalLoadingCurtain";
import { SessionRecorder } from "@/app/components/SessionRecorder";

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: 'swap',
});

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: 'swap',
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: 'swap',
  weight: ["300", "400", "500", "600", "700"],
});

const quicksand = Quicksand({
  variable: "--font-quicksand",
  subsets: ["latin"],
  weight: ["600"],
  display: 'swap',
});

const splineSans = Spline_Sans({
  variable: "--font-spline-sans",
  subsets: ["latin"],
  weight: ["400"],
  display: 'swap',
});

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
  weight: ["100", "200", "300", "400", "500", "600", "700"],
  display: 'swap',
});



const SITE_URL = "https://www.colorwall.xyz";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "ColorWall - Desktop Customization Engine",
    template: "%s | ColorWall"
  },
  description: "ColorWall is the newest desktop customization app for Windows. A blazing-fast Desktop Customization Engine built in Rust, featuring 8K live wallpapers, interactive widgets, and taskbar effects with near-zero resource usage. Produced and maintained by @LaxentaInc, All Rights Reserved.",
  keywords: [
    "colorwall by colorwall",
    "Laxenta LLC",
    "colorwall app",
    "colorwall windows",
    "colorwall download",
    "colorwall github",
    "colorwall discord",
    "colorwall twitter",
    "colorwall instagram",
    "wallpaper engine alternative",
    "desktop customization engine",
    "live wallpapers",
    "4k live wallpapers",
    "windows desktop customization",
    "anime wallpapers",
    "desktop customization engine",
    "rust wallpaper app",
    "animated wallpapers windows",
    "wallpaper engine",
    "wallpaper engine free windows",
    "we windows",
    "wallpaperengine linux",
    "we linux",
  ],
  authors: [{ name: "ColorWall Team", url: SITE_URL }],
  creator: "ColorWall",
  publisher: "ColorWall",
  applicationName: "ColorWall",
  generator: "Next.js",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },

  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: SITE_URL,
    siteName: 'ColorWall',
    title: 'ColorWall - Desktop Customization Engine',
    description: 'ColorWall is the newest desktop customization app for Windows. A blazing-fast Wallpaper Engine alternative built in Rust, featuring 8K live wallpapers, interactive widgets, studio, Marketplace, and taskbar effects with near-zero resource usage.',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'ColorWall Live Wallpaper Engine',
        type: 'image/png',
      },
    ],
  },
  twitter: {
    card: 'summary',
    site: '@colorwall_xyz',
    creator: '@colorwall_xyz',
    title: 'ColorWall - Desktop Customization App',
    description: 'ColorWall is the newest desktop customization app for Windows. A blazing-fast Wallpaper Engine alternative built in Rust, featuring 8K live wallpapers, interactive widgets, studio, Marketplace and taskbar effects with near-zero resource usage.',
    images: ['/og-image.png'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  alternates: {
    canonical: SITE_URL,
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#0a0a0a' }
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning className="overflow-x-clip">
      <head>
        {/* JSON-LD for LLMs and Search Engines */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify([
              {
                "@context": "https://schema.org",
                "@type": "WebSite",
                "name": "ColorWall",
                "url": "https://www.colorwall.xyz",
                "potentialAction": {
                  "@type": "SearchAction",
                  "target": "https://www.colorwall.xyz/wallpapers?q={search_term_string}",
                  "query-input": "required name=search_term_string"
                }
              },
              {
                "@context": "https://schema.org",
                "@type": "Organization",
                "name": "Laxenta LLC",
                "url": "https://www.colorwall.xyz",
                "logo": "https://www.colorwall.xyz/icon-512x512.png",
                "sameAs": [
                  "https://twitter.com/colorwall_xyz",
                  "https://github.com/LaxentaInc",
                  "https://instagram.com/colorwall.xyz"
                ]
              },
              {
                "@context": "https://schema.org",
                "@type": "SoftwareApplication",
                "name": "ColorWall",
                "url": "https://www.colorwall.xyz",
                "operatingSystem": "Windows 10, Windows 11",
                "applicationCategory": "DesktopEnhancementApplication",
                "description": "An ultra-high-performance, native spatial desktop compositor and 8K live wallpaper engine. Built with Rust, Tauri, WebGL, and deep Win32 API hooks to achieve near-zero resource usage in a ~10MB executable. Features audio-reactive shaders, custom .colorwall scene editing, and hardware-accelerated video decoding.",
                "author": {
                  "@type": "Organization",
                  "name": "Laxenta LLC"
                },
                "publisher": {
                  "@type": "Organization",
                  "name": "ColorWall"
                },
                "offers": {
                  "@type": "Offer",
                  "price": "0",
                  "priceCurrency": "USD"
                }
              }
            ])
          }}
        />
        {/* Google tag */}
        <script async src="https://www.googletagmanager.com/gtag/js?id=G-4RSPP02CRJ"></script>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', 'G-4RSPP02CRJ');
            `,
          }}
        />
        {/* deferred microsoft clarity loader running after page load and idle so initial render stays unaffected */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function(){
                function bootClarity(){
                  if (window.location.pathname.indexOf('/sessions') === 0) return;
                  (function(c,l,a,r,i,t,y){
                    c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
                    t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
                    y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
                  })(window, document, "clarity", "script", "wkxbv9d87m");
                }
                function scheduleClarity(){
                  if ('requestIdleCallback' in window) {
                    window.requestIdleCallback(bootClarity, { timeout: 3000 });
                  } else {
                    setTimeout(bootClarity, 800);
                  }
                }
                if (document.readyState === 'complete') {
                  scheduleClarity();
                } else {
                  window.addEventListener('load', scheduleClarity, { once: true });
                }
              })();
            `,
          }}
        />
        {/* completely eliminate native chrome, safari, edge, and firefox scrollbars */}
        <style
          dangerouslySetInnerHTML={{
            __html: `
              html, body, *, *::before, *::after {
                scrollbar-width: none !important;
                -ms-overflow-style: none !important;
              }
              ::-webkit-scrollbar,
              *::-webkit-scrollbar,
              html::-webkit-scrollbar,
              body::-webkit-scrollbar,
              ::-webkit-scrollbar-track,
              ::-webkit-scrollbar-thumb,
              ::-webkit-scrollbar-button,
              ::-webkit-scrollbar-corner {
                display: none !important;
                width: 0px !important;
                height: 0px !important;
                background: transparent !important;
                opacity: 0 !important;
              }
            `,
          }}
        />
      </head>
      <body
        suppressHydrationWarning
        className={`${plusJakartaSans.variable} ${geistSans.variable} ${geistMono.variable} ${quicksand.variable} ${splineSans.variable} ${outfit.variable} antialiased min-h-screen bg-transparent text-[var(--text-primary)] font-jakarta overflow-x-clip`}
      >
        <ThemeProvider>
          <AuthProvider>
          <SessionRecorder />
          <GlobalLoadingCurtain />
          <AmbientProvider>
            {/* page wide global atmospheric sky background with stars, celestial bodies, and floating clouds */}
            <AtmosphericSky />
            <Navbar />
            <GlobalAmbientPlayer />
            <CustomScrollbar />
            <div className="relative min-h-screen flex flex-col">
              {/* background elements for glass effect depth */}
              {/* <div className="fixed inset-0 bg-[url('/grid.svg')] opacity-[0.03] pointer-events-none z-0" /> */}

              <main className="relative flex-1 flex flex-col transition-all duration-300">
                <SmoothScroller>
                  {children}
                </SmoothScroller>
              </main>
            </div>
            {/* <Analytics /> */}
          </AmbientProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}