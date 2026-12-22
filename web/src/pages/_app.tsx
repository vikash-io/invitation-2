import type { AppProps } from "next/app";
import "@fontsource-variable/dm-sans/index.css";
import "@fontsource-variable/cormorant-garamond/index.css";
import "@/app/globals.css";
import "@/app/dashboard/builder/invitation.css";
import "@/app/w/[slug]/guest.css";

export default function App({ Component, pageProps, router }: AppProps) {
  const invitation = router.pathname === "/w/[slug]" || router.pathname === "/elaine-and-joel" ||
    router.pathname.endsWith("-preview");
  return <>
    <Component {...pageProps} />
    {invitation && !pageProps.notice && <footer className="invitation-credit">
      <a href="/" aria-label="Visit the celebratenow homepage">celebratenow <span aria-hidden="true">↗</span></a>
    </footer>}
  </>;
}
