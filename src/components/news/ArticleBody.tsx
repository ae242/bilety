import Image from "next/image";
import type { Article } from "@/lib/news";
import { articleImage } from "@/lib/news";

/** Treść artykułu: zdjęcie główne, bloki i źródła – wspólna dla bilety.elfandango.pl, elfandango.pl i podglądu w panelu. */
export default function ArticleBody({ a }: { a: Article }) {
  const img = articleImage(a);
  return (
    <>
      <figure className="article-fig">
        <Image src={img.src} alt={img.alt} width={img.w} height={img.h} sizes="(max-width: 860px) 100vw, 820px" priority />
        <figcaption>{img.caption}</figcaption>
      </figure>
      {a.body.map((b, i) => "h" in b ? <h2 key={i}>{b.h}</h2> : "p" in b ? <p key={i}>{b.p}</p> : "img" in b ? (
        <figure key={i} className={`article-fig${b.img.h > b.img.w ? " tall" : ""}`}>
          <Image src={b.img.src} alt={b.img.alt} width={b.img.w} height={b.img.h} sizes="(max-width: 860px) 100vw, 820px" />
          <figcaption>{b.img.caption}</figcaption>
        </figure>
      ) : <ul key={i}>{b.list.map((li) => <li key={li}>{li}</li>)}</ul>)}
      {a.sources?.length ? (
        <aside className="article-sources" aria-label="Źródła">
          <h2>Źródła</h2>
          <ul>{a.sources.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a></li>)}</ul>
        </aside>
      ) : null}
    </>
  );
}
