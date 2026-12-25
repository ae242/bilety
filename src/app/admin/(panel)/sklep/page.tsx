import { SHOP_DOMAIN } from "@/lib/domain";
import Link from "next/link";
import { requireAdminPage } from "@/lib/admin/auth";
import { shippingMethods, shopBundle, shopProducts } from "@/lib/shop";
import ShopAdmin from "@/components/admin/ShopAdmin";

export const metadata = { title: "Sklep i wysyłki" };
export const dynamic = "force-dynamic";

export default async function ShopAdminPage() {
  await requireAdminPage("admin");
  const [products, shipping, bundle] = await Promise.all([shopProducts(true), shippingMethods(true), shopBundle()]);
  return (
    <>
      <div className="adm-head">
        <div><h1>Sklep i wysyłki</h1><p>Płyty na <a href="/plyty" target="_blank">{SHOP_DOMAIN}/plyty</a> i koszty dostawy (także biletów kolekcjonerskich).</p></div>
        <div className="row"><Link className="btn sm ghost" href="/admin/wysylki">Wysyłki do nadania</Link></div>
      </div>
      <ShopAdmin products={products.map((p) => ({ slug: p.slug, title: p.title, artist: p.artist, description: p.description, price_grosze: p.price_grosze, stock: p.stock, active: p.active }))} shipping={shipping} bundle={bundle} />
    </>
  );
}
