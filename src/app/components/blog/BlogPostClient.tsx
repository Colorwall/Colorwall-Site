"use client";

import Image from "next/image";
import Link from "next/link";
import { useTheme } from "@/app/contexts/ThemeContext";
import { ArrowLeft, ArrowRight, Check, Download } from "lucide-react";
import { cn } from "@/lib/utils";
import type { BlogPost } from "@/lib/blog";

// theme-aware editorial article layout rendered over global atmospheric sky
export function BlogPostClient({ post }: { post: BlogPost }) {
    const { theme } = useTheme();
    const isDark = theme === "dark";

    const textColor = isDark ? "text-white" : "text-black";
    const mutedText = isDark ? "text-white/65" : "text-black/65";
    const borderColor = isDark ? "border-white/10" : "border-black/10";
    const cardBg = isDark ? "bg-white/5" : "bg-black/5";

    return (
        <article className={cn("min-h-screen bg-transparent font-sans relative", textColor)}>
            <main className="pt-28 pb-24 px-6 relative z-10">
                <div className="max-w-4xl mx-auto space-y-14">
                    {/* breadcrumb */}
                    <div>
                        <Link
                            href="/blog"
                            className={cn(
                                "inline-flex items-center gap-2 font-mono text-xs transition-colors",
                                isDark ? "text-white/50 hover:text-white" : "text-black/50 hover:text-black"
                            )}
                        >
                            <ArrowLeft className="w-3.5 h-3.5" />
                            <span>All Guides</span>
                        </Link>
                    </div>

                    {/* primary seo question h1 + direct ai-friendly answer */}
                    <header className="space-y-6">
                        <h1 className="text-4xl md:text-5xl lg:text-6xl font-outfit font-[200] tracking-tight leading-[1.08]">
                            {post.h1}
                        </h1>
                        <p className={cn("text-base md:text-lg font-light leading-relaxed", mutedText)}>
                            {post.subtitle}
                        </p>

                        <div className={cn("rounded-2xl border p-5 sm:p-6 backdrop-blur-md", borderColor, cardBg)}>
                            <p className="text-sm sm:text-base leading-relaxed">
                                {post.quickAnswer}
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-4 pt-1">
                            <Link
                                href="/download"
                                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#00a4ff] hover:bg-[#0090e0] text-white text-sm font-medium transition-colors"
                            >
                                <Download className="w-4 h-4" />
                                <span>Download ColorWall Free</span>
                            </Link>
                            <span className={cn("font-mono text-xs", mutedText)}>
                                Windows 10 / 11 · Rust + DirectX 11
                            </span>
                        </div>
                    </header>

                    {/* hero screenshot */}
                    <div className={cn("relative w-full aspect-[16/10] rounded-3xl overflow-hidden border shadow-2xl", borderColor)}>
                        <Image
                            src={post.heroImage.src}
                            alt={post.heroImage.alt}
                            fill
                            sizes="(max-width: 1024px) 100vw, 896px"
                            className="object-cover"
                            priority
                        />
                    </div>

                    {/* structured comparison table when comparing against another app */}
                    {post.comparison && post.comparison.length > 0 && post.competitorName && (
                        <section className="space-y-5">
                            <h2 className="text-2xl md:text-3xl font-outfit font-[200] tracking-tight">
                                ColorWall vs {post.competitorName}
                            </h2>
                            <div className={cn("rounded-2xl border overflow-hidden backdrop-blur-md", borderColor, cardBg)}>
                                <div className={cn("grid grid-cols-3 px-5 py-3.5 border-b font-mono text-xs uppercase tracking-wider", borderColor, mutedText)}>
                                    <span>Feature</span>
                                    <span className="text-[#00a4ff]">ColorWall</span>
                                    <span>{post.competitorName}</span>
                                </div>
                                {post.comparison.map((row) => (
                                    <div
                                        key={row.feature}
                                        className={cn("grid grid-cols-3 px-5 py-3.5 border-b last:border-b-0 text-xs sm:text-sm items-center gap-2", borderColor)}
                                    >
                                        <span className="font-medium">{row.feature}</span>
                                        <span className="inline-flex items-center gap-1.5 text-emerald-400">
                                            <Check className="w-3.5 h-3.5 shrink-0" />
                                            <span>{row.colorwall}</span>
                                        </span>
                                        <span className={mutedText}>{row.competitor}</span>
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}

                    {/* detailed sections with real screenshots */}
                    <div className="space-y-12">
                        {post.sections.map((section) => (
                            <section key={section.heading} className="space-y-4">
                                <h2 className="text-2xl md:text-3xl font-outfit font-[200] tracking-tight">
                                    {section.heading}
                                </h2>
                                <p className={cn("text-sm sm:text-base leading-relaxed", mutedText)}>
                                    {section.body}
                                </p>
                                {section.image && (
                                    <figure className="space-y-2 pt-2">
                                        <div className={cn("relative w-full aspect-[16/10] rounded-2xl overflow-hidden border", borderColor)}>
                                            <Image
                                                src={section.image.src}
                                                alt={section.image.alt}
                                                fill
                                                sizes="(max-width: 1024px) 100vw, 896px"
                                                className="object-cover"
                                            />
                                        </div>
                                        <figcaption className={cn("font-mono text-[11px]", mutedText)}>
                                            {section.image.caption}
                                        </figcaption>
                                    </figure>
                                )}
                            </section>
                        ))}
                    </div>

                    {/* faq section matching faqpage json-ld */}
                    <section className={cn("pt-10 border-t space-y-6", borderColor)}>
                        <h2 className="text-2xl md:text-3xl font-outfit font-[200] tracking-tight">
                            Frequently Asked Questions
                        </h2>
                        <div className="space-y-5">
                            {post.faqs.map((faq) => (
                                <div key={faq.question} className={cn("pb-5 border-b last:border-b-0", borderColor)}>
                                    <h3 className="font-outfit text-lg font-normal mb-1.5">
                                        {faq.question}
                                    </h3>
                                    <p className={cn("text-sm leading-relaxed", mutedText)}>
                                        {faq.answer}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </section>

                    {/* bottom cta */}
                    <div className={cn("rounded-3xl border p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 backdrop-blur-md", borderColor, cardBg)}>
                        <div>
                            <h2 className="font-outfit text-2xl font-[200] tracking-tight">
                                Ready to try ColorWall?
                            </h2>
                            <p className={cn("text-sm mt-1", mutedText)}>
                                Free download for Windows 10 and Windows 11.
                            </p>
                        </div>
                        <Link
                            href="/download"
                            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#00a4ff] hover:bg-[#0090e0] text-white text-sm font-medium transition-colors shrink-0"
                        >
                            <span>Get ColorWall</span>
                            <ArrowRight className="w-4 h-4" />
                        </Link>
                    </div>
                </div>
            </main>
        </article>
    );
}
