import { requireRole } from "@/lib/auth";
import Booth from "./booth";

export default async function Page() {
  await requireRole("couple");
  return <Booth />;
}
