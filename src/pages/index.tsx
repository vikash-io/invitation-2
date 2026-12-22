import Head from "next/head";
import { getReplies } from "@/lib/replies";
import Personal from "@/theme/Personal";
import invitation from "@/wedding/invitation";
import couple from "@/wedding/couple.webp";
import family from "@/wedding/family.webp";

export async function getServerSideProps() {
  return { props: { replies: await getReplies().catch(() => null) } };
}

export default function ElaineAndJoel({ replies }: { replies: Awaited<ReturnType<typeof getReplies>> }) {
  return (
    <>
      <Head>
        <title>Elaine with Joel · Holy Matrimony · 28 December 2026</title>
        <meta name="theme-color" content="#2b0c15" />
        <meta name="robots" content="noindex,nofollow,noarchive" />
        <meta name="referrer" content="no-referrer" />
      </Head>
      <Personal
        replies={replies}
        draft={invitation}
        couple={couple.src}
        family={family.src}
      />
    </>
  );
}
