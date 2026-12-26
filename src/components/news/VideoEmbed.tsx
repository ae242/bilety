/** Odtwarzacz YouTube na całą szerokość artykułu (16:9), w trybie bez ciasteczek do czasu odtworzenia. */
export default function VideoEmbed({ id, title }: { id: string; title: string }) {
  return (
    <figure className="article-video">
      <iframe src={`https://www.youtube-nocookie.com/embed/${id}`} title={title} loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
      <figcaption>{title}. <a href={`https://www.youtube.com/watch?v=${id}`} target="_blank" rel="noopener noreferrer">Otwórz w YouTube</a></figcaption>
    </figure>
  );
}
