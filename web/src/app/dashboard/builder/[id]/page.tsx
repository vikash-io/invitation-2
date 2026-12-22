import { notFound, redirect } from "next/navigation";
import { session } from "@/lib/auth";
import { ownDraft } from "@/lib/drafts";
import Editor from "../editor";

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const auth = await session();
  if (!auth) redirect("/login");
  const draft = await ownDraft((await params).id, auth);
  if (!draft) notFound();
  return (
    <Editor
      key={draft.data.id}
      owner={auth.record.id}
      initial={draft.data}
      cover={draft.cover}
      published={draft.published}
      gallery={draft.gallery}
    />
  );
}
