import { getOrderByToken } from "@/lib/data";
import { ticketsPdf } from "@/lib/pdf";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(_: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const order = await getOrderByToken(token);
  if (!order || order.status !== "paid") return new Response("Bilety nie są dostępne", { status: 404 });
  // bilet kolekcjonerski: jedynym biletem jest wydruk wysłany pocztą (kod QR tylko na nim)
  if (order.delivery && order.delivery !== "email") return new Response("To zamówienie ma bilety kolekcjonerskie drukowane (wysyłka lub odbiór osobisty).", { status: 404 });
  const pdf = await ticketsPdf(order);
  return new Response(Buffer.from(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="bilety-${order.id.slice(0, 8)}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
