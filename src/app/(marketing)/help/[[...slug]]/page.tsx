import Link from "next/link";
import { notFound } from "next/navigation";
import { helpArticles } from "@/lib/help";
import { Heading } from "@/components/ui";
export function generateStaticParams() {
  return [{ slug: [] }, ...helpArticles.map((a) => ({ slug: [...a.slug] }))];
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}) {
  const { slug = [] } = await params;
  return {
    title:
      helpArticles.find((a) => a.slug.join("/") === slug.join("/"))?.title ??
      "Help centre",
  };
}
export default async function Help({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}) {
  const { slug = [] } = await params;
  const article = slug.length
    ? helpArticles.find((a) => a.slug.join("/") === slug.join("/"))
    : null;
  if (slug.length && !article) notFound();
  return (
    <div className="container content help-content">
      <Heading
        eyebrow="A hand when you need it"
        title={article?.title ?? "How can we help?"}
      >
        {article
          ? "Simple answers for campus life."
          : "Everything you need to get started."}
      </Heading>
      {article ? (
        <article className="prose">
          {article.body.map((text) => (
            <p key={text}>{text}</p>
          ))}
          <Link className="button secondary" href="/help">
            All help topics
          </Link>
        </article>
      ) : (
        <div className="help-grid">
          {helpArticles.map((a) => (
            <Link
              className="help-card"
              key={a.title}
              href={"/help/" + a.slug.join("/")}
            >
              <h2>{a.title} ↗︎</h2>
              <p>{a.body[0]}</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
