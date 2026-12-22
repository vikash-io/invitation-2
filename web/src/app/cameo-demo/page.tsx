import type { Metadata } from "next";
import Booth from "../dashboard/booth/booth";

export const metadata: Metadata = {
  title: "WEDCAMEO photo booth · celebratenow demo",
  robots: { index: false, follow: false },
};

// Public WEDCAMEO demo for the landing page. Runs entirely in the browser.
export default function CameoDemo() {
  return (
    <div className="flex min-h-screen flex-col px-5 py-8">
      <Booth demo />
    </div>
  );
}
