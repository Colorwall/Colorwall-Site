"use client";

import { motion } from "framer-motion";
import { Github, Twitter, MessageCircle, Heart, Mail } from "lucide-react";
import { LaxentaRunner } from "./LaxentaRunner";

export const Footer = ({ theme }: { theme: "dark" | "light" }) => {
    const isDark = theme === "dark";

    // Blue Archive Colors
    const baBlue = "#00A4FF";
    const baDark = "#1A1A1A"; // Dark grey background for dark theme
    const baLight = "#FFFFFF"; // White background for light theme
    const baText = isDark ? "#FFFFFF" : "#4B5563";
    const baTextLight = isDark ? "rgba(255,255,255,0.6)" : "rgba(0,0,0,0.4)";

    return (
        <footer className="relative mt-20 overflow-hidden">
            {/* ════ Blurred Background Banner ════ */}
            <div className="absolute inset-0 z-0 select-none pointer-events-none">
                <div className={`absolute inset-0 ${isDark ? "bg-[#0a0a0a]/90" : "bg-slate-50/90"} z-10`} />
                <div
                    className="absolute inset-0 w-full h-full opacity-30 transform scale-105 blur-xl"
                    style={{
                        backgroundImage: "url('/LxColorWall.webp')",
                        backgroundSize: "cover",
                        backgroundPosition: "center"
                    }}
                />
                <div className={`absolute inset-0 bg-gradient-to-t ${isDark ? "from-[#0a0a0a]" : "from-slate-50"} to-transparent z-20`} />
            </div>

            <div className="relative z-30 max-w-7xl mx-auto px-6 py-12 sm:py-16">
                <div className="grid grid-cols-1 md:grid-cols-5 gap-12 md:gap-8">
                    {/* ════ Branding ════ */}
                    <div className="col-span-1 md:col-span-1 space-y-6">
                        <div className="flex items-center">
                            <img src="/LxColorWall.webp" alt="ColorWall Logo" className="h-8 w-auto object-contain pointer-events-none select-none" />
                        </div>
                        <p className={`text-sm leading-relaxed font-mono ${isDark ? "text-white/40" : "text-slate-500"}`}>
                            PRODUCED BY OLIVER LAXENTA <br />
                      ©      2026 Laxenta LLC
                        </p>
                    </div>

                    {/* ════ Links ════ */}
                    {[
                        {
                            title: "Product", links: [
                                // { name: "Features", href: "/#features" },
                                { name: "Download", href: "/download" },
                                { name: "Changelog", href: "/changelog" },
                                { name: "Alternatives & Guides", href: "/blog" }
                            ]
                        },
                        {
                            title: "Community", links: [
                                { name: "Discord", href: "https://discord.gg/QYwhay7r2V" },
                                { name: "GitHub", href: "https://github.com/shelleyloosespatience/WallpaperEngine" },
                                { name: "Discussions", href: "https://github.com/orgs/Colorwall/discussions" },
                                { name: "Issues", href: "https://github.com/shelleyloosespatience/WallpaperEngine/issues" }
                            ]
                        },
                        {
                            title: "Legal", links: [
                                { name: "Privacy", href: "/privacy" },
                                { name: "Terms", href: "/terms" }
                            ]
                        },
                        {
                            title: "Support", links: [
                                { name: "help.colorwall@gmail.com", href: "mailto:help.colorwall@gmail.com" }
                            ]
                        }
                    ].map((section) => (
                        <div key={section.title} className="col-span-1">
                            <h3 className={`font-bold text-xs uppercase tracking-widest mb-6 flex items-center gap-2 opacity-50
                                ${isDark ? "text-white" : "text-slate-800"}`}>
                                {section.title}
                            </h3>
                            <ul className="space-y-3">
                                {section.links.map((link) => (
                                    <li key={link.name}>
                                        <a
                                            href={link.href}
                                            target={link.href.startsWith("http") ? "_blank" : "_self"}
                                            rel={link.href.startsWith("http") ? "noopener noreferrer" : ""}
                                            className={`text-sm font-medium transition-all duration-200 flex items-center gap-2 group
                                                ${isDark ? "text-white/60 hover:text-[#00A4FF]" : "text-slate-500 hover:text-[#00A4FF]"}`}
                                        >
                                            <span className="w-0 group-hover:w-1.5 h-[1px] bg-[#00A4FF] transition-all duration-300" />
                                            {link.name}
                                        </a>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>

                {/* ════ Featured Badges ════ */}
                <div className="mt-12 flex items-center justify-center gap-2 sm:gap-4 w-full [&>a]:min-w-0 [&_img]:max-w-full [&_img]:h-auto [&_img]:max-h-8 sm:[&_img]:max-h-10">
                    <a href="https://launchstag.com/p/colorwall" target="_blank" rel="nofollow noopener noreferrer">
                        <img 
                            src={`https://launchstag.com/badge-${isDark ? 'dark' : 'light'}.svg`} 
                            alt="Featured on Launchstag" 
                            width="198" 
                            height="62" 
                            className="h-10 w-auto hover:opacity-80 transition-opacity"
                        />
                    </a>
                    <a href="https://sitepatent.com/?utm_source=colorwall.xyz&utm_medium=badge" target="_blank" rel="nofollow noopener noreferrer">
                        <img 
                            src={`https://sitepatent.com/api/badge?style=${isDark ? 'dark' : 'classic'}`} 
                            alt="Visit ColorWall" 
                            height="54" 
                            className="h-10 w-auto hover:opacity-80 transition-opacity"
                        />
                    </a>
                    <a href="https://postyourstartup.co/startup/colorwall?ref=badge" target="_blank" rel="nofollow noopener noreferrer">
                        <img 
                            src={`https://postyourstartup.co/api/badge/colorwall?theme=${isDark ? 'dark' : 'neutral'}`} 
                            alt="Featured on PostYourStartup" 
                            width="212" 
                            height="55" 
                            className="h-10 w-auto hover:opacity-80 transition-opacity"
                        />
                    </a>
                    <a href="https://launchbuff.com/products/colorwall-x9basr" target="_blank" rel="nofollow noopener noreferrer" title="Featured on LaunchBuff">
                        <img 
                            src={`https://launchbuff.com/badge-featured-${isDark ? 'dark' : 'light'}.svg`} 
                            alt="Featured on LaunchBuff" 
                            width="256" 
                            height="80" 
                            className="h-10 w-auto hover:opacity-80 transition-opacity"
                        />
                    </a>
                    <a href="https://codetrendy.com/?utm_source=colorwall.xyz&utm_medium=badge" target="_blank" rel="nofollow noopener noreferrer">
                        <img 
                            src={`https://codetrendy.com/api/badge?style=${isDark ? 'dark' : 'classic'}`} 
                            alt="Visit ColorWall — Desktop Customization Engine" 
                            height="54" 
                            className="h-10 w-auto hover:opacity-80 transition-opacity"
                        />
                    </a>
                    <a href="https://mediapronet.com/?utm_source=colorwall.xyz&utm_medium=badge" target="_blank" rel="nofollow noopener noreferrer">
                        <img 
                            src={`https://mediapronet.com/api/badge?style=${isDark ? 'dark' : 'classic'}`} 
                            alt="Visit ColorWall — Desktop Customization Engine" 
                            height="54" 
                            className="h-10 w-auto hover:opacity-80 transition-opacity"
                        />
                    </a>
                    <a href="https://tools.cafe" target="_blank" rel="nofollow noopener noreferrer">
                        <img 
                            src={`https://tools.cafe/b/${isDark ? 'dark' : 'light'}.svg`} 
                            alt="Featured on tools.cafe" 
                            width="256" 
                            height="80" 
                            className="h-10 w-auto hover:opacity-80 transition-opacity"
                        />
                    </a>
                    <a href="https://sellwithboost.com" target="_blank" rel="nofollow noopener noreferrer">
                        <img 
                            src={`https://sellwithboost.com/badge/listing${isDark ? '-dark' : ''}.svg`} 
                            alt="Listed on Sell With boost" 
                            className="h-10 w-auto hover:opacity-80 transition-opacity" 
                        />
                    </a>
                </div>

                {/* ════ Bottom Sign-Off Banner ════ */}
                <div className={`mt-16 pt-8 border-t flex flex-col md:flex-row justify-between items-start md:items-end gap-6
                    ${isDark ? "border-white/10" : "border-slate-200"}`}>

                    {/* bottom sign off section replacing legacy copyright with brutalist running man mark */}
                    <div className="flex items-center gap-2 sm:gap-4 select-none">
                        {/* client side lottie vector runner anchored to the brand mark baseline */}
                        <LaxentaRunner isDark={isDark} />

                        {/* massive bold brutalist typography paired with tight tracking and uppercase styling */}
                        <div className="flex flex-col">
                            <span className={`text-4xl sm:text-6xl md:text-7xl lg:text-8xl font-black tracking-tighter leading-none select-none
                                ${isDark ? "text-white" : "text-slate-900"}`}>
                                /LAXENTA
                            </span>
                            <span className={`text-[10px] sm:text-xs font-mono tracking-widest uppercase mt-1
                                ${isDark ? "text-white/40" : "text-slate-500"}`}>
                                © 2026 LAXENTA LLC. ALL RIGHTS RESERVED.
                            </span>
                        </div>
                    </div>

                    {/* social community links anchored to the right of the sign off banner */}
                    <div className="flex gap-3 pb-2">
                        {[
                            { icon: Github, href: "https://github.com/shelleyloosespatience", label: "GitHub" },
                            { icon: MessageCircle, href: "https://discord.gg/QYwhay7r2V", label: "Discord" },
                            { icon: Mail, href: "mailto:help.colorwall@gmail.com", label: "Email" }
                        ].map((item, i) => (
                            <a
                                key={i}
                                href={item.href}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={item.label}
                                className={`p-2.5 rounded-lg transition-colors duration-200
                                    ${isDark
                                        ? "bg-white/5 text-white/60 hover:bg-[#00A4FF] hover:text-white"
                                        : "bg-slate-100 text-slate-500 hover:bg-[#00A4FF] hover:text-white"}`}
                            >
                                <item.icon size={18} />
                            </a>
                        ))}
                    </div>
                </div>
            </div>
        </footer>
    );
};
