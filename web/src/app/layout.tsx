import "@fontsource-variable/dm-sans/index.css";
import "@fontsource-variable/cormorant-garamond/index.css";
import "./globals.css";
import { SiteHeader } from "./shell";

export const metadata = {
  title: "celebratenow",
  description: "Your digital wedding companion",
};

function Footer() {
  return (
    <footer className="site-footer">
      <span>
        <strong>celebratenow</strong> · Reflex Labs / CAREALL Labs
      </span>
      <nav aria-label="Footer">
        <a href="/#demos">Themes</a>
        <a href="/#photo-booth">Photo booth</a>
        <a href="/privacy">Privacy</a>
        <a href="/terms">Terms</a>
        <a href="/login">Sign in</a>
      </nav>
    </footer>
  );
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="mx-auto flex min-h-dvh max-w-6xl flex-col bg-[#fffbf7] px-6 font-sans text-[#402332]">
        <SiteHeader />
        {children}
        <Footer />
      </body>
    </html>
  );
}
