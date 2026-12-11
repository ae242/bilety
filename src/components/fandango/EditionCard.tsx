import { cdnImg } from "@/lib/imageLoader";
import { FD_SITE } from "@/lib/fandango";
import type { Edition } from "@/lib/festival-editions";

/** Kafelek edycji w archiwum festiwalu. */
export default function EditionCard({ e }: { e: Edition }) {
  return (
    <a className="fd-ed-card" href={`${FD_SITE}/festiwal/${e.slug}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={cdnImg(e.hero.src).replace(/\.jpg$/, ".w828.webp")} alt="" loading="lazy" decoding="async" />
      <span className="fd-ed-y">{e.year}</span>
      <span className="fd-ed-t"><small>{e.n} · {e.dates}</small><b>{e.lead}</b></span>
    </a>
  );
}
