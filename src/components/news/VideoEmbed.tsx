"use client";

import { useState } from "react";
import Image from "next/image";

/** Film z YouTube ładowany dopiero po kliknięciu (do tego czasu strona nic nie pobiera z YouTube). */
export default function VideoEmbed({ id, title, poster }: { id: string; title: string; poster: { src: string; w: number; h: number; alt: string } }) {
  const [play, setPlay] = useState(false);
  return (
    <figure className="article-video">
      {play ? (
        <iframe src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1`} title={title} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
      ) : (
        <button type="button" onClick={() => setPlay(true)} aria-label={`Odtwórz film: ${title}`}>
          <Image src={poster.src} alt={poster.alt} width={poster.w} height={poster.h} sizes="(max-width: 860px) 100vw, 820px" />
          <span aria-hidden="true">▶</span>
        </button>
      )}
      <figcaption>{title}. Po kliknięciu film ładuje się z YouTube. <a href={`https://www.youtube.com/watch?v=${id}`} target="_blank" rel="noopener noreferrer">Otwórz w YouTube</a></figcaption>
    </figure>
  );
}
