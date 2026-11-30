import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { PostCard } from "@/components/blog/PostCard";
import { JsonLd } from "@/components/home/JsonLd";
import { QuoteBand } from "@/components/home/QuoteBand";
import { buttonClasses } from "@/components/ui/Button";
import { Breadcrumbs, Container } from "@/components/ui/primitives";
import { formatPostDate, getPost, getPublishedPosts, getRelatedPosts, renderPost } from "@/lib/blog";
import { site } from "@/lib/site";

// Posts whose date arrives after the last build are rendered on demand and then cached for an hour.
export const revalidate = 3600;
export const dynamicParams = true;

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return getPublishedPosts().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) return {};
  return {
    title: post.title,
    description: post.description,
    alternates: { canonical: `/blog/${post.slug}` },
    authors: [{ name: post.author }],
    openGraph: {
      type: "article",
      title: post.title,
      description: post.description,
      url: `/blog/${post.slug}`,
      publishedTime: post.date,
      modifiedTime: post.updated ?? post.date,
      authors: [post.author],
      section: post.category.name,
    },
  };
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();

  const { html, toc } = renderPost(post.body);
  const related = getRelatedPosts(post, 3);
  const base = site.url.replace(/\/$/, "");
  const url = `${base}/blog/${post.slug}`;
  const wordCount = post.body.split(/\s+/).filter(Boolean).length;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BlogPosting",
        "@id": `${url}#post`,
        headline: post.title,
        description: post.description,
        mainEntityOfPage: url,
        url,
        image: `${url}/opengraph-image`,
        datePublished: post.date,
        dateModified: post.updated ?? post.date,
        wordCount,
        articleSection: post.category.name,
        inLanguage: "en-IN",
        author: { "@type": "Organization", name: post.author, url: base },
        publisher: {
          "@type": "Organization",
          name: site.name,
          url: base,
          logo: { "@type": "ImageObject", url: `${base}/icon.svg` },
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: base },
          { "@type": "ListItem", position: 2, name: "Blog", item: `${base}/blog` },
          { "@type": "ListItem", position: 3, name: post.category.name, item: `${base}/blog/category/${post.category.slug}` },
          { "@type": "ListItem", position: 4, name: post.title },
        ],
      },
    ],
  };

  const tocLinks = (
    <ol className="space-y-2 text-[0.9375rem]">
      {toc.map((item) => (
        <li key={item.id}>
          <a href={`#${item.id}`} className="text-slate hover:text-ink hover:underline">
            {item.text}
          </a>
        </li>
      ))}
      {post.faq.length > 0 ? (
        <li>
          <a href="#faq" className="text-slate hover:text-ink hover:underline">
            Frequently asked questions
          </a>
        </li>
      ) : null}
    </ol>
  );

  return (
    <>
      <JsonLd data={jsonLd} />

      <article>
        <header className="border-b border-rule bg-flute">
          <Container className="py-8 lg:py-12">
            <Breadcrumbs
              className="mb-4"
              items={[
                { label: "Home", href: "/" },
                { label: "Blog", href: "/blog" },
                { label: post.category.name, href: `/blog/category/${post.category.slug}` },
                { label: post.title },
              ]}
            />
            <p className="text-sm font-semibold text-kraft-deep">
              <Link href={`/blog/category/${post.category.slug}`} className="hover:underline">
                {post.category.name}
              </Link>
            </p>
            <h1 className="enter mt-2 max-w-[24ch] font-heading text-h1 sm:max-w-[30ch] lg:max-w-[34ch]">{post.title}</h1>
            <p className="mt-4 text-[0.9375rem] text-slate">
              By {post.author}
              <span aria-hidden> · </span>
              <time dateTime={post.date}>{formatPostDate(post.date)}</time>
              {post.updated && post.updated !== post.date ? (
                <>
                  <span aria-hidden> · </span>
                  Updated <time dateTime={post.updated}>{formatPostDate(post.updated)}</time>
                </>
              ) : null}
              <span aria-hidden> · </span>
              {post.readingMinutes} min read
            </p>
          </Container>
        </header>

        <Container className="grid gap-10 py-10 lg:grid-cols-12 lg:gap-14 lg:py-14">
          <div className="min-w-0 lg:col-span-8">
            <section aria-labelledby="short-answer" className="rounded-card border border-ink bg-board p-5 shadow-[0_10px_24px_-18px_rgb(14_14_14/0.4)]">
              <h2 id="short-answer" className="font-subheading text-lg">
                The short answer
              </h2>
              <p className="mt-2 text-[1.0625rem]">{post.summary}</p>
            </section>

            {toc.length > 1 ? (
              <details className="group mt-6 rounded-card border border-rule bg-board lg:hidden">
                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-4 font-semibold [&::-webkit-details-marker]:hidden">
                  In this article
                  <ArrowRight aria-hidden className="h-4 w-4 transition-transform duration-200 ease-out-strong group-open:rotate-90" />
                </summary>
                <nav aria-label="Contents" className="border-t border-rule p-4">
                  {tocLinks}
                </nav>
              </details>
            ) : null}

            <div className="prose-post mt-8" dangerouslySetInnerHTML={{ __html: html }} />

            {post.faq.length > 0 ? (
              <section aria-labelledby="faq" className="prose-post mt-12 border-t border-rule pt-2">
                <h2 id="faq">Frequently asked questions</h2>
                <dl className="space-y-6">
                  {post.faq.map((item) => (
                    <div key={item.q}>
                      <dt className="font-subheading text-lg">{item.q}</dt>
                      <dd className="mt-1.5">{item.a}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            ) : null}

            {post.related.length > 0 ? (
              <section aria-labelledby="related-links" className="mt-12 rounded-card border border-rule bg-board p-5">
                <h2 id="related-links" className="font-subheading text-lg">
                  Related on {site.name}
                </h2>
                <ul className="mt-3 space-y-1">
                  {post.related.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className="link inline-flex min-h-11 items-center gap-2">
                        {l.label}
                        <ArrowRight aria-hidden className="h-4 w-4" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </div>

          <aside aria-label="About this article" className="space-y-6 lg:col-span-4">
            <div className="space-y-6 lg:sticky lg:top-24">
              {toc.length > 1 ? (
                <nav aria-label="Contents" className="hidden rounded-card border border-rule bg-board p-5 lg:block">
                  <h2 className="font-subheading text-lg">In this article</h2>
                  <div className="mt-3">{tocLinks}</div>
                </nav>
              ) : null}
              <div className="rounded-card bg-ink p-5 text-bone on-ink">
                <h2 className="font-subheading text-lg">Need this made to your size?</h2>
                <p className="mt-2 text-[0.9375rem] text-bone/80">
                  Send us your size and quantity. We reply with a quote, or with questions if we need more detail.
                </p>
                <Link href="/quote" className={buttonClasses({ variant: "on-ink", className: "mt-4 w-full" })}>
                  Get a quote
                </Link>
              </div>
            </div>
          </aside>
        </Container>
      </article>

      {related.length > 0 ? (
        <section aria-labelledby="keep-reading" className="border-t border-rule bg-bone py-10 lg:py-14">
          <Container>
            <h2 id="keep-reading" className="font-heading text-h2">
              Keep reading
            </h2>
            <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((p) => (
                <li key={p.slug}>
                  <PostCard post={p} />
                </li>
              ))}
            </ul>
          </Container>
        </section>
      ) : null}

      <QuoteBand />
    </>
  );
}
