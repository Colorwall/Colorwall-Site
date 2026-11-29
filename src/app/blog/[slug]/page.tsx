import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BLOG_POSTS, getBlogPost } from "@/lib/blog";
import { BlogPostClient } from "@/app/components/blog/BlogPostClient";

export function generateStaticParams() {
    return BLOG_POSTS.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
    params,
}: {
    params: Promise<{ slug: string }>;
}): Promise<Metadata> {
    const { slug } = await params;
    const post = getBlogPost(slug);
    if (!post) return {};

    const url = `https://www.colorwall.xyz/blog/${post.slug}`;

    return {
        title: post.seoTitle,
        description: post.seoDescription,
        keywords: post.keywords,
        alternates: { canonical: url },
        openGraph: {
            title: post.seoTitle,
            description: post.seoDescription,
            url,
            type: "article",
            images: [{ url: post.heroImage.src }],
        },
    };
}

export default async function BlogArticlePage({
    params,
}: {
    params: Promise<{ slug: string }>;
}) {
    const { slug } = await params;
    const post = getBlogPost(slug);
    if (!post) notFound();

    // structured article and faqpage schema for google search and ai overviews
    const articleSchema = {
        "@context": "https://schema.org",
        "@type": "Article",
        headline: post.h1,
        description: post.seoDescription,
        datePublished: post.publishedAt,
        dateModified: post.updatedAt,
        author: { "@type": "Organization", name: "Laxenta LLC" },
        publisher: { "@type": "Organization", name: "ColorWall" },
    };

    const faqSchema = {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: post.faqs.map((f) => ({
            "@type": "Question",
            name: f.question,
            acceptedAnswer: {
                "@type": "Answer",
                text: f.answer,
            },
        })),
    };

    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }}
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
            />
            <BlogPostClient post={post} />
        </>
    );
}
