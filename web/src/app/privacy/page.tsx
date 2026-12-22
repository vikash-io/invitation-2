import Link from "next/link";

export const metadata = { title: "Privacy notice · celebratenow" };

export default function Privacy() {
  return <main className="mx-auto my-12 grid max-w-2xl gap-4">
    <h1 className="text-4xl">Privacy notice</h1>
    <h2 className="text-2xl">Your account and invitation</h2>
    <p>celebratenow collects the name, email address and phone number you enter at signup. Your email is used for verification and password recovery. A session cookie keeps you signed in. The invitation builder also keeps unfinished edits in your browser tab so you can recover them.</p>
    <p>When you publish, anyone with the wedding link can view the invitation details and photos you choose to show. You can unpublish it from the builder.</p>
    <h2 className="text-2xl">Guest replies</h2>
    <p>The RSVP form collects your name, phone number, attendance and any meal choice or message you submit. The couple and authorized staff can access replies to manage the guest list. To correct a reply, contact the couple who sent you the invitation.</p>
    <h2 className="text-2xl">Photo booth</h2>
    <p>You can save a portrait on the booth device. Creating a QR link sends the portrait to the server for up to 15 minutes. Anyone with the link can download it during that time. Downloaded copies stay on the device where they were saved.</p>
    <Link href="/terms">Terms of use</Link>
  </main>;
}
