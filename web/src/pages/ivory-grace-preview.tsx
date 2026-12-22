import Head from "next/head";
import type { GetServerSideProps } from "next";
import { access, readFile } from "node:fs/promises";
import { join } from "node:path";
import Personal from "@/app/dashboard/builder/rosewater/Personal";
import type { Invitation } from "@/ivory-grace/Invitation";

type Props = { draft: Invitation; hasPortrait: boolean };

// The draft is local to this workspace. Never ship its contents in the JS bundle.
export const getServerSideProps: GetServerSideProps<Props> = async ({
  res,
}) => {
  if (process.env.NODE_ENV !== "development") return { notFound: true };
  res.setHeader("Cache-Control", "private, no-store");
  const folder = join(process.cwd(), "src/.local-invitations/ivory");
  try {
    const draft = JSON.parse(
      await readFile(join(folder, "draft.json"), "utf8"),
    );
    const hasPortrait = await access(join(folder, "reception.webp")).then(
      () => true,
      () => false,
    );
    return { props: { draft, hasPortrait } };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT")
      return { notFound: true };
    throw error;
  }
};

export default function PrivatePreview({ draft, hasPortrait }: Props) {
  return (
    <>
      <Head>
        <title>{draft.shortNames.join(" & ")} · Rosewater · celebratenow</title>
        <meta name="robots" content="noindex,nofollow,noarchive" />
        <meta name="referrer" content="no-referrer" />
      </Head>
      <Personal
        draft={draft}
        couple="/api/ivory-photo?name=couple"
        receptionPortrait={
          hasPortrait ? "/api/ivory-photo?name=reception" : undefined
        }
        family="/api/ivory-photo?name=family"
      />
    </>
  );
}
