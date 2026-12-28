import { MERGED, SHOP_DOMAIN } from "@/lib/domain";
import Link from "next/link";
import Image from "next/image";
import { requireAdminPage } from "@/lib/admin/auth";
import { draftStates, SLOTS } from "@/lib/articles";
import { articleImage } from "@/lib/news";
import ArticleActions from "@/components/admin/ArticleActions";
import { TZ } from "@/lib/format";

export const metadata = { title: "Artykuły do publikacji" };
export const dynamic = "force-dynamic";

const when = (s: string) => new Intl.DateTimeFormat("pl-PL", { timeZone: TZ, weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(s));
const LABEL = { pending: "Czeka na akceptację", scheduled: "Zaplanowany", published: "Opublikowany", paused: "Wstrzymany", rejected: "Odrzucony" } as const;

export default async function Artykuly() {
  await requireAdminPage();
  let list: Awaited<ReturnType<typeof draftStates>> = [];
  let err = "";
  try { list = await draftStates(); } catch (e) { err = (e as Error).message; }
  const order = { scheduled: 0, pending: 1, published: 2, paused: 3, rejected: 4 };
  list.sort((a, b) => order[a.state] - order[b.state] || (a.row?.publish_at ?? "").localeCompare(b.row?.publish_at ?? "") || a.draft.no - b.draft.no);
  const slots = SLOTS.map(([h, m]) => `${h}:${String(m).padStart(2, "0")}`).join(" i ");
  return (
    <>
      <h1>Artykuły do publikacji</h1>
      <p className="note">{MERGED ? "Artykuł ukazuje się w Aktualnościach na elfandango.pl dopiero po zatwierdzeniu." : "Każdy artykuł ukazuje się tylko na jednej stronie – bilety.elfandango.pl albo elfandango.pl (podane przy tytule) – i dopiero po zatwierdzeniu."} „Zatwierdź” wybiera najbliższy wolny termin: codziennie ok. {slots} (z losowym przesunięciem o kilka minut). Przed zatwierdzeniem otwórz podgląd i sprawdź fakty, cytaty i podpisy zdjęć.</p>
      {err && <div className="msg" role="alert">Nie udało się wczytać harmonogramu: {err}</div>}
      <div className="art-queue">
        {list.map(({ draft: d, row, state, edit }) => {
          const img = articleImage({ ...d, published: "" });
          return (
            <section key={d.slug} className="card art-item">
              <Image src={img.src} alt="" width={240} height={135} sizes="240px" />
              <div>
                <p className="note"><span className={`badge ${state}`}>{LABEL[state]}</span>{row?.publish_at ? <> · {state === "published" ? "opublikowano" : "publikacja"} {when(row.publish_at)}</> : null} · nr {d.no} · <b>{!MERGED && d.home === "fandango" ? "elfandango.pl" : SHOP_DOMAIN}</b></p>
                <h2 style={{ fontSize: 19, margin: "4px 0" }}><Link href={`/admin/artykuly/${d.slug}`}>{d.title}</Link></h2>
                <p className="note" style={{ margin: "0 0 10px" }}>{d.lead}</p>
                <div className="row" style={{ gap: 6, flexWrap: "wrap" }}>
                  <Link className="btn sm ghost" href={`/admin/artykuly/${d.slug}`}>Podgląd</Link>
                  <Link className="btn sm ghost" href={`/admin/artykuly/${d.slug}#edycja`}>Edytuj{edit ? " (poprawiony)" : ""}</Link>
                  <ArticleActions slug={d.slug} state={state} />
                </div>
                {row?.decided_by && <p className="note" style={{ marginTop: 6 }}>Decyzja: {row.decided_by}{row.decided_at ? `, ${when(row.decided_at)}` : ""}</p>}
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
