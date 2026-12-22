import type { AppProps } from "next/app";
import "@fontsource-variable/dm-sans/index.css";
import "@fontsource-variable/cormorant-garamond/index.css";
import "@/theme/base.css";
import "@/theme/guest.css";

export default function App({ Component, pageProps }: AppProps) {
  return <Component {...pageProps} />;
}
