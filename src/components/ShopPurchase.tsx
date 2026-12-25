"use client";
import { useEffect } from "react";
import { dl } from "./Analytics";
import { freshPayment } from "@/lib/purchase";

type Item = { title: string; qty: number; price_grosze: number };

/** Zakup płyt do GA4 – raz na zamówienie, tylko tuż po płatności. */
export default function ShopPurchase({ orderRef, paidAt, total, shipping, items }: { orderRef: string; paidAt: string | null; total: number; shipping: number; items: Item[] }) {
  useEffect(() => {
    if (!freshPayment(paidAt)) return;
    try {
      const k = `purchase-${orderRef}`;
      if (localStorage.getItem(k)) return;
      localStorage.setItem(k, "1");
    } catch {}
    dl("purchase", { ecommerce: { transaction_id: orderRef, currency: "PLN", value: total / 100, shipping: shipping / 100, items: items.map((i) => ({ item_id: i.title, item_name: i.title, item_category: "Płyta CD", price: i.price_grosze / 100, quantity: i.qty })) } });
  }, [orderRef, paidAt, total, shipping, items]);
  return null;
}
