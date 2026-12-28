import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdminPage } from "@/lib/admin/auth";
import { draftStates, previewArticle } from "@/lib/articles";
import ArticleBody from "@/components/news/ArticleBody";
import ArticleActions from "@/components/admin/ArticleActions";
import ArticleEditor from "@/components/admin/ArticleEditor";
import { articleImage } from "@/lib/news";
import { TZ } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Podgląd artykułu" };

export default async function Preview({ params }: { params: Promise<{ slug: string }> }) {
  await requireAdminPage();
  const { slug } = await params;
  const st = (await draftStates()).find((x) => x.draft.slug === slug);
  const a = previewArticle(slug, st?.row?.publish_at, st?.edit ?? undefined);
  if (!a || !st) notFound();
  return (
    <>
      <p><Link href="/admin/artykuly">← Artykuły do publikacji</Link></p>
      <section className="card" style={{ marginBottom: 16 }}>
        <p className="note" style={{ marginTop: 0 }}>
          {st.row?.publish_at ? `Termin publikacji: ${new Intl.DateTimeFormat("pl-PL", { timeZone: TZ, dateStyle: "full", timeStyle: "short" }).format(new Date(st.row.publish_at))}` : "Jeszcze niezatwierdzony."}
          {" "}Tytuł SEO: „{a.seoTitle ?? a.title}” · słowa kluczowe: {a.keywords.join(", ")}
        </p>
        <ArticleActions slug={slug} state={st.state} />
      </section>
      <ArticleEditor
        slug={slug}
        live={st.state === "published"}
        edited={st.edit ? `${st.edit.updated_by ?? ""}, ${new Intl.DateTimeFormat("pl-PL", { timeZone: TZ, dateStyle: "medium", timeStyle: "short" }).format(new Date(st.edit.updated_at))}` : null}
        initial={{ title: a.title, seoTitle: a.seoTitle ?? "", lead: a.lead, keywords: a.keywords, image: articleImage(a), body: a.body }}
      />
      <article className="article adm-preview">
        <p className="eyebrow">{a.section}{a.city ? ` · ${a.city}` : ""}</p>
        <h1 className="article-h">{a.title}</h1>
        <p className="lead">{a.lead}</p>
        <ArticleBody a={a} />
        {a.ctaLinks && <p className="note">Przyciski: {a.ctaLinks.map((l) => l.label).join(" · ")}</p>}
      </article>
    </>
  );
}
