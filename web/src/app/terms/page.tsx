import Link from "next/link";

export const metadata = { title: "Terms of use · celebratenow" };

export default function Terms() {
  return <main className="mx-auto my-12 grid max-w-2xl gap-4">
    <h1 className="text-4xl">Terms of use</h1>
    <h2 className="text-2xl">Creating an invitation</h2>
    <p>Use an email address you control and keep your password private. Only upload photos and information you have permission to share. Review the guest preview and the event details before publishing or sending your link.</p>
    <h2 className="text-2xl">Attending a wedding</h2>
    <p>Use the RSVP form to reply to the couple who invited you. Contact the couple directly about changes to your plans. Respect their guest list and ask before sharing an invitation or another guest’s portrait.</p>
    <h2 className="text-2xl">Using the booth</h2>
    <p>Ask everyone in the frame before taking or sharing their photo. Save a copy you want to keep before its download link expires.</p>
    <Link href="/privacy">Privacy notice</Link>
  </main>;
}
