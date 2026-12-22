import { requireRole } from "@/lib/auth";
import { blank } from "@/lib/invitation";
import Editor from "../builder/editor";

export default async function Page() {
  const user = await requireRole("couple");
  return <Editor owner={user.id} initial={blank()} cover="" />;
}
