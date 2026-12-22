import type { GetServerSidePropsContext } from "next";
import { invitation as publicInvitation } from "@/lib/public-invitation";
import type { EventItem } from "@/lib/invitation";
import Head from "next/head";
import Personal from "@/app/dashboard/builder/rosewater/Personal";
import invitation from "@/invitations/elaine-and-joel/invitation";
import couple from "@/invitations/elaine-and-joel/couple.webp";
import family from "@/invitations/elaine-and-joel/family.webp";
import reception from "@/invitations/elaine-and-joel/reception.webp";

type Props = {
  paperChapel: boolean;
  replies: { slug: string; events: EventItem[] } | null;
};

export async function getServerSideProps({
  query,
}: GetServerSidePropsContext): Promise<{ props: Props }> {
  const id = process.env.ELAINE_JOEL_WEDDING_ID;
  const paperChapel = query.preview === "candlelight";
  const closed = { props: { paperChapel, replies: null } };
  if (!id) return closed;
  const result = await publicInvitation("elaine-and-joel").catch(() => null);
  if (!result || result === "ended" || result.data.id !== id) return closed;
  const { slug, sections, events } = result.data;
  const enabled = (type: string) =>
    sections.some((s) => s.enabled && s.type === type);
  if (!enabled("rsvp")) return closed;
  return {
    props: {
      paperChapel,
      replies: { slug, events: enabled("events") ? events : [] },
    },
  };
}

export default function ElaineAndJoel({ paperChapel, replies }: Props) {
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
        paperChapel={paperChapel}
        royal={!paperChapel}
        concise
        draft={invitation}
        couple={couple.src}
        family={family.src}
        receptionPortrait={reception.src}
      />
    </>
  );
}
