import { syncPayment } from "@/lib/orders";

// Mollie wysyła tylko identyfikator płatności; stan pobieramy z API Mollie, więc fałszywy webhook niczego nie zmieni.
export async function POST(req: Request) {
  const form = await req.formData().catch(() => null);
  const id = form?.get("id");
  if (typeof id !== "string" || !/^tr_[A-Za-z0-9]+$/.test(id)) return new Response("bad request", { status: 400 });
  try {
    await syncPayment("mollie", id, { id });
    return new Response("ok");
  } catch (e) {
    console.error("Webhook Mollie", id, e);
    return new Response("error", { status: 500 }); // Mollie ponowi próbę
  }
}
