import { starterDailyRate } from "../lib/pricing.mjs";
import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Search } from "lucide-react";
import { applyMetadata } from "../lib/routeHead.mjs";
import { fetchPublishedBlogPost, fetchPublishedBlogPosts } from "../lib/blog";

// Existing public slugs remain available while editorial content is migrated.
const legacyArticles = [
  { slug: "99-a-day-what-to-expect", category: "guides", label: "Guides", title: `₹${starterDailyRate} a day: what a local business can really expect`, excerpt: "Plays, reach and results from the Try It plan, explained simply.", visual: `₹${starterDailyRate}`, tone: "blue", read: "4 min read" },
  { slug: "screen-ad-design-tips", category: "design", label: "Ad design", title: "5 rules for a 10-second screen ad that gets QR scans", excerpt: "One message, one offer, one action. How to design for a quick glance.", image: "/venues/cafe-display.jpg", alt: "Adsrow screen in a café", read: "5 min read" },
  { slug: "restaurants-dinner-decision", category: "local", label: "Local marketing", title: "Restaurants: how to win the \"what's for dinner?\" decision", excerpt: "Why apartment lift lobbies at 5–9 PM beat a billboard on the highway.", visual: "7 PM", tone: "orange", read: "4 min read" },
  { slug: "proof-of-play-explained", category: "results", label: "Results", title: "Proof of play, explained: how you know your ad really ran", excerpt: "What's in your report, and how QR scans and call tracking show results.", visual: "✓", tone: "green", read: "3 min read" },
  { slug: "choose-audience-pack", category: "guides", label: "Guides", title: "Neighbourhood, Dine-Out or Fitness? Choosing the right pack", excerpt: "Match your business to the audience most likely to buy from you.", image: "/venues/gym-display.jpg", alt: "Adsrow screen in a gym", read: "5 min read" },
  { slug: "host-a-screen-guide", category: "venues", label: "For venue partners", title: "Hosting a screen: a simple guide for RWAs and café owners", excerpt: "Installation, notices, content checks and what your committee should ask.", visual: "RWA", tone: "purple", read: "6 min read" },
];
const baseCategories = [["all", "All"], ["guides", "Guides"], ["design", "Ad design"], ["local", "Local marketing"], ["results", "Results"], ["venues", "For venue partners"]];
const slugify = (value) => (value || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const fromRow = (post) => ({ ...post, label: post.category || "General", category: slugify(post.category || "general"), image: post.featured_image_url || "", alt: post.title, read: `${Math.max(1, Math.ceil((post.content || "").trim().split(/\s+/).length / 200))} min read`, live: true });

function ArticleVisual({ article, featured = false }) {
  if (article.image) return <div className="blog-visual"><img src={article.image} alt={article.alt || article.title} width={featured ? 720 : 480} height={featured ? 405 : 270} loading={featured ? "eager" : "lazy"} /></div>;
  return <div className={`blog-visual blog-visual-${article.tone || "blue"}`} aria-hidden="true">{article.visual || article.label}</div>;
}

function ArticleCard({ article }) {
  const content = (
    <>
      <ArticleVisual article={article} />
      <div className="blog-card-body">
        <span className="blog-cat">{article.label}</span>
        <h3>{article.title}</h3>
        <p>{article.excerpt}</p>
        <div className="blog-meta">
          <span>{article.author || "Adsrow Team"}</span><i />
          <span>{article.published_at ? new Date(article.published_at).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "Publication pending"}</span>
          <i /><span>{article.read}</span>
        </div>
      </div>
    </>
  );
  return article.live
    ? <Link className="blog-card" to={`/blog/${article.slug}`}>{content}</Link>
    : <article className="blog-card">{content}</article>;
}

export function BlogPage() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [publishedPosts, setPublishedPosts] = useState([]);
  useEffect(() => {
    let active = true;
    fetchPublishedBlogPosts().then(({ data }) => { if (active && data) setPublishedPosts(data.map(fromRow)); }).catch(() => {});
    return () => { active = false; };
  }, []);
  const articles = useMemo(() => {
    const legacy = legacyArticles.map((article) => ({ ...article, live: false }));
    const bySlug = new Map(legacy.map((article) => [article.slug, article]));
    publishedPosts.forEach((article) => bySlug.set(article.slug, article));
    return [...publishedPosts, ...[...bySlug.values()].filter((article) => !article.live)];
  }, [publishedPosts]);
  const categories = useMemo(() => {
    const choices = new Map(baseCategories);
    articles.forEach((article) => { if (!choices.has(article.category)) choices.set(article.category, article.label); });
    return [...choices];
  }, [articles]);
  const featured = publishedPosts[0] || null;
  const filtered = useMemo(() => articles.filter((article) => (category === "all" || article.category === category) && (!query.trim() || `${article.title} ${article.excerpt} ${article.label} ${(article.tags || []).join(" ")}`.toLowerCase().includes(query.trim().toLowerCase()))), [articles, category, query]);
  return <div className="blog-page">
    <section className="blog-hero"><div className="container"><div className="blog-hero-grid"><div><p className="eyebrow">The Adsrow blog</p><h1>Ideas to get your business <span>noticed locally.</span></h1><p className="blog-lead">Practical guides on screen advertising, ad design and reaching customers in Vijayawada, from the Adsrow team.</p></div><label className="blog-search"><Search size={20} aria-hidden="true" /><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search articles, e.g. QR codes" aria-label="Search articles" /></label></div><div className="blog-chips" role="group" aria-label="Filter by category">{categories.map(([value, label]) => <button type="button" key={value} aria-pressed={category === value} onClick={() => setCategory(value)}>{label}</button>)}</div></div></section>
    {featured && <section className="blog-featured"><div className="container"><Link className="blog-feature-card" to={`/blog/${featured.slug}`}><ArticleVisual article={featured} featured /><div className="blog-feature-copy"><span className="blog-cat">Featured · {featured.label}</span><h2>{featured.title}</h2><p>{featured.excerpt}</p><div className="blog-meta"><span>{featured.author}</span><i /><span>{new Date(featured.published_at).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}</span><i /><span>{featured.read}</span></div></div></Link></div></section>}
    <section className="blog-main"><div className="container blog-layout"><div><div className="blog-grid-head"><h2>Latest articles</h2><span>{filtered.length} {filtered.length === 1 ? "article" : "articles"}</span></div><div className="blog-grid">{filtered.length ? filtered.map((article) => <ArticleCard key={article.slug} article={article} />) : <p className="blog-empty">No articles match that yet. Try another word or category.</p>}</div></div><aside className="blog-sidebar"><div className="blog-side-box"><h3>Most read</h3><ol><li>How lift-lobby advertising works</li><li>5 rules for a 10-second screen ad</li><li>₹{starterDailyRate} a day: what to expect</li></ol><p className="blog-pending-note">Explore the latest practical guides for local businesses.</p></div><div className="blog-side-box blog-side-cta"><span className="eyebrow">Ready to try?</span><p>Put your business on screens near your customers from</p><b>₹{starterDailyRate}/day</b><p>Free ad design on your first campaign.</p><Link className="button" to="/packages#try-it">See the Try It plan ↗</Link></div></aside></div></section>
    <section className="blog-newsletter"><div className="container"><div className="blog-newsletter-box"><div><p className="eyebrow">Monthly local marketing tips</p><h2>One useful idea a month. <span>No spam.</span></h2><p>Ad design tips, festive season plans and new venues in Vijayawada, straight to your inbox.</p></div><div><label htmlFor="blog-news-email">Email address</label><div className="blog-news-form"><input id="blog-news-email" type="email" placeholder="Your email address" /><button type="button" className="button" onClick={(event) => { event.currentTarget.parentElement.parentElement.querySelector(".blog-news-status").textContent = "Newsletter signup is not available yet."; }}>Subscribe</button></div><small className="blog-news-status">Unsubscribe anytime. We never share your email.</small></div></div></div></section>
  </div>;
}

function usePublishedArticle(slug) {
  const [article, setArticle] = useState(null);
  useEffect(() => {
    let active = true; setArticle(null);
    fetchPublishedBlogPost(slug).then(({ data }) => { if (active && data) setArticle(fromRow(data)); }).catch(() => {});
    return () => { active = false; };
  }, [slug]);
  return article?.slug === slug ? article : null;
}

export function BlogArticlePage() {
  const { slug } = useParams();
  const liveArticle = usePublishedArticle(slug);
  const legacyArticle = legacyArticles.find((item) => item.slug === slug);
  const article = liveArticle || legacyArticle;
  const title = article?.seo_title || article?.title || "Adsrow article";
  const description = article?.seo_description || article?.excerpt || "Adsrow article not found.";
  const published = Boolean(liveArticle);
  useLayoutEffect(() => {
    const robots = published ? "index, follow" : "noindex, nofollow";
    applyMetadata(`/blog/${slug}`, [`${title} | Adsrow`, description, robots], "article");
  }, [slug, title, description, published]);
  return <main className="blog-article-page"><div className="container blog-article"><Link className="blog-back" to="/blog">← Back to Blog</Link>{article ? <><p className="eyebrow">{article.label || article.category || "Adsrow blog"}</p><h1>{article.title}</h1><div className="blog-article-meta">{article.author || "Adsrow Team"}{article.published_at && ` · ${new Date(article.published_at).toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" })}`}</div><ArticleVisual article={article} featured />{article.live ? <article className="blog-article-content">{article.content.split(/\n\s*\n/).map((paragraph, index) => <p key={index}>{paragraph}</p>)}</article> : <div className="blog-article-pending"><h2>Article pending publication</h2><p>The complete approved article content is not available in the current project. This page remains available at its existing URL while content is prepared.</p><Link className="button" to="/contact">Talk to Adsrow</Link></div>}</> : <div className="blog-article-pending"><h1>Article not found</h1><p>This article is not available.</p><Link className="button" to="/blog">Return to Blog</Link></div>}</div></main>;
}
