import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BLOG_POSTS } from "@/lib/blog";

export const metadata: Metadata = {
    title: "Guides & Alternatives",
    description: "Compare ColorWall against Wallpaper Engine and Lively Wallpaper for Windows 10 and Windows 11.",
};

export default function BlogIndexPage() {
    return (
        <main className="min-h-screen bg-transparent pt-32 pb-24 px-6">
            <div className="max-w-4xl mx-auto space-y-12">
                <div className="space-y-3">
                    <h1 className="text-4xl md:text-6xl font-outfit font-[200] tracking-tight">
                        Guides & Alternatives
                    </h1>
                    <p className="text-base opacity-65 max-w-xl">
                        Detailed comparisons, performance benchmarks, and guides for Windows desktop customization.
                    </p>
                </div>

                <div className="flex flex-col border-t border-white/10">
                    {BLOG_POSTS.map((post) => (
                        <Link
                            key={post.slug}
                            href={`/blog/${post.slug}`}
                            className="group py-7 border-b border-white/10 flex items-center justify-between gap-6"
                        >
                            <div className="space-y-1.5">
                                <h2 className="font-outfit text-2xl sm:text-3xl font-[200] group-hover:text-[#00a4ff] transition-colors">
                                    {post.h1}
                                </h2>
                                <p className="text-sm opacity-60 max-w-2xl">
                                    {post.subtitle}
                                </p>
                            </div>
                            <ArrowRight className="w-5 h-5 text-[#00a4ff] shrink-0 group-hover:translate-x-1 transition-transform" />
                        </Link>
                    ))}
                </div>
            </div>
        </main>
    );
}
