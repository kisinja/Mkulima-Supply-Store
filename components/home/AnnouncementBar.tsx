"use client";

import { useEffect, useState, type CSSProperties } from "react";
import Link from "next/link";
import type { Announcement } from "@/lib/site-settings";

const TONES: Record<Announcement["tone"], string> = {
  info: "bg-[color:var(--green-700)] text-white",
  promo: "bg-[color:var(--earth-300)] text-[color:var(--green-900)]",
  alert: "bg-red-600 text-white",
};

// Dates are shop-local (Kenya, UTC+3).
const startOf = (d: string) => new Date(`${d}T00:00:00+03:00`).getTime();
const endOf = (d: string) => new Date(`${d}T23:59:59+03:00`).getTime();

function storageKey(message: string, linkUrl: string) {
  let h = 0;
  for (const ch of message + "|" + linkUrl) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return `announcement-dismissed:${h}`;
}

const CSS = `
@keyframes ann-scroll { from { transform: translateX(0); } to { transform: translateX(-50%); } }
.ann-track { display: flex; width: max-content; animation: ann-scroll var(--ann-duration, 30s) linear infinite; }
.ann-marquee:hover .ann-track { animation-play-state: paused; }
.ann-static { display: none; }
@media (prefers-reduced-motion: reduce) {
  .ann-marquee { display: none; }
  .ann-static { display: block; }
}
`;

export default function AnnouncementBar({
  message,
  linkText,
  linkUrl,
  tone,
  dismissible,
  marquee,
  startsOn,
  endsOn,
}: Omit<Announcement, "enabled">) {
  const key = storageKey(message, linkUrl);
  // Shown on first paint, unless it is scheduled for later.
  const [visible, setVisible] = useState(!startsOn);

  useEffect(() => {
    const now = Date.now();
    let show = true;
    if (startsOn && now < startOf(startsOn)) show = false;
    if (endsOn && now > endOf(endsOn)) show = false;
    if (show && dismissible) {
      try {
        if (localStorage.getItem(key) === "1") show = false;
      } catch {
        // storage blocked: just show it
      }
    }
    setVisible(show);
  }, [startsOn, endsOn, dismissible, key]);

  if (!visible || !message) return null;

  function dismiss() {
    setVisible(false);
    try {
      localStorage.setItem(key, "1");
    } catch {
      // ignore
    }
  }

  const linkClass =
    "font-semibold underline underline-offset-2 hover:no-underline";

  const link =
    linkText && linkUrl ? (
      linkUrl.startsWith("/") ? (
        <Link href={linkUrl} className={linkClass}>
          {linkText}
        </Link>
      ) : (
        <a
          href={linkUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={linkClass}
        >
          {linkText}
        </a>
      )
    ) : null;

  const content = (
    <>
      <span aria-hidden>📢</span> {message}
      {link && <> {link}</>}
    </>
  );

  const closeButton = dismissible && (
    <button
      type="button"
      onClick={dismiss}
      aria-label="Dismiss announcement"
      className={`absolute inset-y-0 right-0 z-10 px-3 text-lg leading-none opacity-80 transition-opacity hover:opacity-100 ${TONES[tone]}`}
    >
      ×
    </button>
  );

  if (!marquee) {
    return (
      <div
        role="status"
        className={`${TONES[tone]} relative px-4 py-2.5 text-sm`}
      >
        <div className="mx-auto max-w-6xl px-6 text-center">{content}</div>
        {closeButton}
      </div>
    );
  }

  // Marquee: repeat the message enough times to fill a wide screen, then
  // duplicate that group so the loop (0 → -50%) is seamless. Speed is about
  // 60px per second whatever the message length.
  const unitChars =
    message.length + (linkText && linkUrl ? linkText.length + 1 : 0) + 8;
  const repeats = Math.max(2, Math.ceil(260 / unitChars));
  const duration = Math.max(12, Math.round((repeats * unitChars * 8) / 60));

  const group = (hidden: boolean) => (
    <div
      className="flex shrink-0 items-center"
      aria-hidden={hidden || undefined}
    >
      {Array.from({ length: repeats }).map((_, i) => (
        <span key={i} className="whitespace-nowrap px-8">
          {content}
          <span className="pl-8 opacity-50" aria-hidden>
            •
          </span>
        </span>
      ))}
    </div>
  );

  return (
    <div role="status" className={`${TONES[tone]} relative text-sm`}>
      <style>{CSS}</style>

      {/* Scrolling version */}
      <div
        className="ann-marquee overflow-hidden py-2.5"
        style={{ "--ann-duration": `${duration}s` } as CSSProperties}
      >
        <div className="ann-track">
          {group(false)}
          {group(true)}
        </div>
      </div>

      {/* Still version for people who prefer reduced motion */}
      <div className="ann-static px-4 py-2.5">
        <div className="mx-auto max-w-6xl px-6 text-center">{content}</div>
      </div>

      {closeButton}
    </div>
  );
}
