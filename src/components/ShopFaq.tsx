export default function ShopFaq({ items }: { items: { q: string; a: string }[] }) {
  return (
    <section className="shop-faq" aria-labelledby="faq-h">
      <h2 id="faq-h">Pytania o płyty</h2>
      {items.map((f) => (<div key={f.q}><h3>{f.q}</h3><p>{f.a}</p></div>))}
    </section>
  );
}
