import AllocationList from "@/components/admin/AllocationList";
import { KIND } from "@/lib/admin/data";

export const metadata = { title: KIND.blocked.list };

export default function Page() {
  return <AllocationList kind="blocked" />;
}
