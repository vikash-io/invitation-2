"use client";

import { useEffect, useState } from "react";

export default function Download() {
  const [url, setUrl] = useState("");
  const [message, setMessage] = useState("Loading your portrait…");

  useEffect(() => {
    const token = location.hash.slice(1);
    const controller = new AbortController();
    let objectUrl = "";
    let timer: ReturnType<typeof setTimeout>;
    async function load() {
      try {
        const response = await fetch("/api/cameo", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token }), signal: controller.signal,
        });
        if (response.status === 410 || response.status === 400) {
          setMessage("This link has expired or is invalid.");
          return;
        }
        if (!response.ok) throw new Error();
        const blob = await response.blob();
        if (controller.signal.aborted) return;
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
        timer = setTimeout(() => {
          URL.revokeObjectURL(objectUrl);
          setUrl("");
          setMessage("Your link has expired.");
        }, Number(response.headers.get("X-Remaining-Ms")));
      } catch {
        if (!controller.signal.aborted) setMessage("Check your connection and refresh this page.");
      }
    }
    load();
    return () => {
      controller.abort();
      clearTimeout(timer);
      URL.revokeObjectURL(objectUrl);
    };
  }, []);

  return <main className="mx-auto flex max-w-sm flex-1 flex-col items-center gap-5 pb-8">
    <h1 className="text-3xl font-semibold">Your portrait</h1>
    {url ? <>
      <img className="rounded-xl" src={url} alt="Your WEDCAMEO portrait" />
      <a className="primary" download="wedcameo.jpg" href={url}>Save photo</a>
    </> : <p>{message}</p>}
  </main>;
}
