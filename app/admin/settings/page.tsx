// app/admin/settings/page.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { showToast } from "@/components/ui/Toaster";
import ImageField from "@/components/admin/settings/ImageField";
import WhatsAppIcon from "@/components/ui/WhatsAppIcon";
import {
  DEFAULT_SETTINGS,
  FONT_KEYS,
  LOGO_LIMITS,
  MAX_BANNERS,
  MAX_HIGHLIGHTS,
  PALETTE_STEPS,
  SOCIAL_KEYS,
  buildPalette,
  fontsHref,
  type Banner,
  type Highlight,
  type Announcement,
  ANNOUNCEMENT_TONES,
  whatsappHref,
  type FontKey,
  type SiteSettings,
  type SocialKey,
} from "@/lib/site-settings";

type Tab = "branding" | "theme" | "home" | "about" | "footer";
type Section =
  | "brand"
  | "logo"
  | "colors"
  | "fonts"
  | "home"
  | "about"
  | "footer";

const TABS: { key: Tab; label: string }[] = [
  { key: "branding", label: "Logo & Favicon" },
  { key: "theme", label: "Colours & Fonts" },
  { key: "home", label: "Homepage" },
  { key: "about", label: "About Us" },
  { key: "footer", label: "Footer & Social" },
];

const SOCIAL_LABELS: Record<SocialKey, string> = {
  facebook: "Facebook",
  instagram: "Instagram",
  x: "X (Twitter)",
  tiktok: "TikTok",
  youtube: "YouTube",
  linkedin: "LinkedIn",
};

const inputCls =
  "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none transition-colors focus:border-green-500";

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
      <h2 className="mb-4 text-base font-semibold text-gray-900">{title}</h2>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-gray-800">{label}</span>
      {hint && (
        <span className="mt-0.5 block text-xs text-gray-500">{hint}</span>
      )}
      <div className="mt-1.5">{children}</div>
    </label>
  );
}

function TextInput({
  value,
  onChange,
  placeholder,
  maxLength,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  maxLength?: number;
}) {
  return (
    <input
      className={inputCls}
      value={value}
      placeholder={placeholder}
      maxLength={maxLength}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

function TextArea({
  value,
  onChange,
  rows = 3,
  maxLength,
}: {
  value: string;
  onChange: (v: string) => void;
  rows?: number;
  maxLength?: number;
}) {
  return (
    <textarea
      className={inputCls}
      rows={rows}
      value={value}
      maxLength={maxLength}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-700">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      {label}
    </label>
  );
}

function ColorField({
  label,
  hint,
  value,
  onChange,
}: {
  label: string;
  hint: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <Field label={label} hint={hint}>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-10 w-12 cursor-pointer rounded border border-gray-200 bg-white p-1"
        />
        <input
          className={`${inputCls} max-w-[9rem] font-mono`}
          value={value}
          maxLength={7}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
    </Field>
  );
}

function Slider({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
}) {
  return (
    <Field label={`${label}: ${value}px`}>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full max-w-sm"
      />
    </Field>
  );
}

const EMOJI_CHOICES = [
  "🚚",
  "✅",
  "📱",
  "💬",
  "🌱",
  "🔒",
  "⭐",
  "💰",
  "📞",
  "🕒",
  "🏆",
  "🐄",
];

const TONE_LABELS: Record<Announcement["tone"], string> = {
  info: "Green (news)",
  promo: "Gold (offer)",
  alert: "Red (important)",
};
const TONE_PREVIEW: Record<Announcement["tone"], string> = {
  info: "bg-green-700 text-white",
  promo: "bg-[#c8a265] text-green-900",
  alert: "bg-red-600 text-white",
};

function newHighlight(): Highlight {
  return { id: Math.random().toString(36).slice(2, 10), icon: "✅", text: "" };
}

function newBanner(): Banner {
  return {
    id: Math.random().toString(36).slice(2, 10),
    active: true,
    imageUrl: "",
    mobileImageUrl: "",
    heading: "",
    subheading: "",
    buttonText: "",
    buttonLink: "",
  };
}

export default function WebsiteSettingsPage() {
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [saved, setSaved] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState<Tab>("branding");

  const dirty = useMemo(
    () => JSON.stringify(settings) !== JSON.stringify(saved),
    [settings, saved],
  );

  // load
  useEffect(() => {
    fetch("/api/admin/settings")
      .then((r) => r.json())
      .then((d) => {
        if (d.settings) {
          setSettings(d.settings as SiteSettings);
          setSaved(d.settings as SiteSettings);
        } else {
          showToast(d.error ?? "Could not load settings", "error");
        }
      })
      .catch(() => showToast("Could not load settings", "error"))
      .finally(() => setLoading(false));
  }, []);

  // warn before leaving with unsaved changes
  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  // load the chosen fonts so the preview text uses them
  useEffect(() => {
    const id = "settings-font-preview";
    let link = document.getElementById(id) as HTMLLinkElement | null;
    if (!link) {
      link = document.createElement("link");
      link.id = id;
      link.rel = "stylesheet";
      document.head.appendChild(link);
    }
    link.href = fontsHref(settings.fonts.heading, settings.fonts.body);
  }, [settings.fonts.heading, settings.fonts.body]);

  function patch<K extends Section>(key: K, values: Partial<SiteSettings[K]>) {
    setSettings((s) => ({ ...s, [key]: { ...s[key], ...values } }));
  }

  function patchBanner(index: number, values: Partial<Banner>) {
    setSettings((s) => ({
      ...s,
      home: {
        ...s.home,
        banners: s.home.banners.map((b, i) =>
          i === index ? { ...b, ...values } : b,
        ),
      },
    }));
  }

  function moveBanner(index: number, dir: -1 | 1) {
    setSettings((s) => {
      const next = [...s.home.banners];
      const to = index + dir;
      if (to < 0 || to >= next.length) return s;
      [next[index], next[to]] = [next[to], next[index]];
      return { ...s, home: { ...s.home, banners: next } };
    });
  }

  function patchAnnouncement(values: Partial<Announcement>) {
    setSettings((s) => ({
      ...s,
      home: { ...s.home, announcement: { ...s.home.announcement, ...values } },
    }));
  }

  function patchHighlight(index: number, values: Partial<Highlight>) {
    setSettings((s) => ({
      ...s,
      home: {
        ...s.home,
        highlights: s.home.highlights.map((h, i) =>
          i === index ? { ...h, ...values } : h,
        ),
      },
    }));
  }

  function moveHighlight(index: number, dir: -1 | 1) {
    setSettings((s) => {
      const next = [...s.home.highlights];
      const to = index + dir;
      if (to < 0 || to >= next.length) return s;
      [next[index], next[to]] = [next[to], next[index]];
      return { ...s, home: { ...s.home, highlights: next } };
    });
  }

  function removeHighlight(index: number) {
    setSettings((s) => ({
      ...s,
      home: {
        ...s.home,
        highlights: s.home.highlights.filter((_, i) => i !== index),
      },
    }));
  }

  function addHighlight() {
    setSettings((s) =>
      s.home.highlights.length >= MAX_HIGHLIGHTS
        ? s
        : {
            ...s,
            home: {
              ...s.home,
              highlights: [...s.home.highlights, newHighlight()],
            },
          },
    );
  }

  function removeBanner(index: number) {
    setSettings((s) => ({
      ...s,
      home: {
        ...s.home,
        banners: s.home.banners.filter((_, i) => i !== index),
      },
    }));
  }

  function addBanner() {
    setSettings((s) =>
      s.home.banners.length >= MAX_BANNERS
        ? s
        : {
            ...s,
            home: { ...s.home, banners: [...s.home.banners, newBanner()] },
          },
    );
  }

  async function save() {
    if (saving) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Failed to save");
      setSettings(data.settings as SiteSettings);
      setSaved(data.settings as SiteSettings);
      showToast("Settings saved. The website is updated.", "success");
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Failed to save", "error");
    } finally {
      setSaving(false);
    }
  }

  const palette = useMemo(
    () => buildPalette(settings.colors.brand, settings.colors.dark),
    [settings.colors.brand, settings.colors.dark],
  );

  if (loading) {
    return <div className="p-6 text-sm text-gray-500">Loading settings…</div>;
  }

  const { logo, brand } = settings;
  const mobileLogo = logo.mobileUrl || logo.desktopUrl;
  const desktopLogo = logo.desktopUrl || logo.mobileUrl;

  return (
    <div className="mx-auto max-w-4xl p-2 sm:p-6">
      <div className="mb-6">
        <h1 className="font-display text-2xl text-gray-900">
          Website Settings
        </h1>
        <p className="mt-0.5 text-sm text-gray-500">
          Change how the website looks and what it says. Nothing goes live until
          you click Save.
        </p>
      </div>

      {/* Tabs */}
      <div className="mb-6 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
              tab === t.key
                ? "bg-green-700 text-white"
                : "bg-white text-gray-600 hover:bg-green-50"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="space-y-5">
        {/* ---------------- Logo & favicon ---------------- */}
        {tab === "branding" && (
          <>
            <Card title="Site name">
              <Field
                label="Site name"
                hint="Shown next to the logo and in the footer."
              >
                <TextInput
                  value={brand.name}
                  maxLength={60}
                  onChange={(v) => patch("brand", { name: v })}
                />
              </Field>
              <Field
                label="Tagline"
                hint='Small text under the name, e.g. "Agrovet". Can be empty.'
              >
                <TextInput
                  value={brand.tagline}
                  maxLength={40}
                  onChange={(v) => patch("brand", { tagline: v })}
                />
              </Field>
            </Card>

            <Card title="Logo">
              <ImageField
                label="Desktop logo"
                hint="PNG, JPG, WEBP or SVG, up to 2MB. A transparent PNG or SVG works best."
                kind="logo"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                value={logo.desktopUrl}
                onChange={(url) => patch("logo", { desktopUrl: url })}
                previewClass="h-14"
              />
              <Slider
                label="Desktop logo height"
                value={logo.desktopHeight}
                min={LOGO_LIMITS.desktop.min}
                max={LOGO_LIMITS.desktop.max}
                onChange={(v) => patch("logo", { desktopHeight: v })}
              />

              <ImageField
                label="Mobile logo (optional)"
                hint="A smaller or simpler version for phones. If empty, the desktop logo is used."
                kind="logo"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                value={logo.mobileUrl}
                onChange={(url) => patch("logo", { mobileUrl: url })}
                previewClass="h-14"
              />
              <Slider
                label="Mobile logo height"
                value={logo.mobileHeight}
                min={LOGO_LIMITS.mobile.min}
                max={LOGO_LIMITS.mobile.max}
                onChange={(v) => patch("logo", { mobileHeight: v })}
              />

              <Toggle
                checked={logo.showName}
                onChange={(v) => patch("logo", { showName: v })}
                label="Show the site name next to the logo"
              />

              {/* live preview */}
              <div>
                <p className="mb-1.5 text-sm font-medium text-gray-800">
                  Preview
                </p>
                <div
                  className="flex items-center gap-4 rounded-lg px-4 py-3"
                  style={{ background: settings.colors.dark }}
                >
                  {desktopLogo || mobileLogo ? (
                    <>
                      <div className="text-center">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={desktopLogo}
                          alt=""
                          style={{ height: logo.desktopHeight }}
                          className="w-auto"
                        />
                        <p className="mt-1 text-[10px] text-white/60">
                          Desktop
                        </p>
                      </div>
                      <div className="text-center">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={mobileLogo}
                          alt=""
                          style={{ height: logo.mobileHeight }}
                          className="w-auto"
                        />
                        <p className="mt-1 text-[10px] text-white/60">Mobile</p>
                      </div>
                    </>
                  ) : (
                    <span className="text-sm text-white/70">
                      No logo uploaded. The site shows the leaf icon and name.
                    </span>
                  )}
                  {(logo.showName || !(desktopLogo || mobileLogo)) && (
                    <div style={{ fontFamily: "var(--font-heading), serif" }}>
                      <div className="text-lg font-semibold text-white">
                        {brand.name}
                      </div>
                      {brand.tagline && (
                        <div className="text-[10px] uppercase tracking-widest text-white/60">
                          {brand.tagline}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </Card>

            <Card title="Favicon">
              <ImageField
                label="Website favicon (browser tab icon)"
                hint="Square PNG, at least 192×192 pixels, up to 1MB. ICO and SVG also work."
                kind="favicon"
                accept="image/png,image/x-icon,image/vnd.microsoft.icon,image/svg+xml,image/jpeg,image/webp"
                value={settings.faviconUrl}
                onChange={(url) =>
                  setSettings((s) => ({ ...s, faviconUrl: url }))
                }
                previewClass="h-10"
              />
              <p className="text-xs text-gray-500">
                Browsers keep favicons for a long time. After saving, it can
                take a while (or a hard refresh) to see the new one.
              </p>
            </Card>
          </>
        )}

        {/* ---------------- Colours & fonts ---------------- */}
        {tab === "theme" && (
          <>
            <Card title="Brand colours">
              <div className="grid gap-4 sm:grid-cols-2">
                <ColorField
                  label="Main brand colour"
                  hint="Buttons, links and highlights."
                  value={settings.colors.brand}
                  onChange={(v) => patch("colors", { brand: v })}
                />
                <ColorField
                  label="Dark colour"
                  hint="Navbar, footer and headings."
                  value={settings.colors.dark}
                  onChange={(v) => patch("colors", { dark: v })}
                />
                <ColorField
                  label="Accent colour"
                  hint="Small highlights, e.g. the About page button."
                  value={settings.colors.accent}
                  onChange={(v) => patch("colors", { accent: v })}
                />
                <ColorField
                  label="Page background"
                  hint="The light background behind most pages."
                  value={settings.colors.background}
                  onChange={(v) => patch("colors", { background: v })}
                />
              </div>

              <div>
                <p className="mb-1.5 text-sm font-medium text-gray-800">
                  Colour scale used across the site
                </p>
                <div className="flex overflow-hidden rounded-lg border border-gray-200">
                  {PALETTE_STEPS.map((step) => (
                    <div
                      key={step}
                      className="flex h-12 flex-1 items-end justify-center pb-1 text-[10px] text-white/80"
                      style={{ background: palette[step] }}
                      title={`${step}: ${palette[step]}`}
                    >
                      {step}
                    </div>
                  ))}
                </div>
                <p className="mt-1.5 text-xs text-gray-500">
                  Light to dark shades are worked out from your two main
                  colours. Pick colours with good contrast against white text.
                </p>
              </div>

              <button
                type="button"
                onClick={() => patch("colors", DEFAULT_SETTINGS.colors)}
                className="text-xs font-medium text-green-700 underline"
              >
                Reset colours to the original green
              </button>
            </Card>

            <Card title="Fonts">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Heading font">
                  <select
                    className={inputCls}
                    value={settings.fonts.heading}
                    onChange={(e) =>
                      patch("fonts", { heading: e.target.value as FontKey })
                    }
                  >
                    {FONT_KEYS.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Body font">
                  <select
                    className={inputCls}
                    value={settings.fonts.body}
                    onChange={(e) =>
                      patch("fonts", { body: e.target.value as FontKey })
                    }
                  >
                    {FONT_KEYS.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>

              <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
                <p
                  className="text-2xl font-semibold text-gray-900"
                  style={{ fontFamily: `"${settings.fonts.heading}", serif` }}
                >
                  Quality seeds for every season
                </p>
                <p
                  className="mt-2 text-sm text-gray-700"
                  style={{ fontFamily: `"${settings.fonts.body}", sans-serif` }}
                >
                  Certified seeds, fertilisers and vet supplies delivered across
                  Kenya. Pay easily with M-Pesa.
                </p>
              </div>
            </Card>
          </>
        )}

        {/* ---------------- Homepage ---------------- */}
        {tab === "home" && (
          <>
            <Card title="Homepage headings">
              <Field label="Categories heading">
                <TextInput
                  value={settings.home.categoriesHeading}
                  maxLength={80}
                  onChange={(v) => patch("home", { categoriesHeading: v })}
                />
              </Field>
              <Field label="Featured products heading">
                <TextInput
                  value={settings.home.featuredHeading}
                  maxLength={80}
                  onChange={(v) => patch("home", { featuredHeading: v })}
                />
              </Field>
            </Card>

            <Card title="Announcement bar">
              <p className="text-xs text-gray-500">
                A slim message bar at the top of the homepage, just under the
                menu. Good for offers, delivery notices or holiday opening
                hours. Customers can close it, and it comes back when you change
                the message.
              </p>
              <Toggle
                checked={settings.home.announcement.enabled}
                onChange={(v) => patchAnnouncement({ enabled: v })}
                label="Show the announcement bar"
              />
              <Field
                label="Message"
                hint="Keep it short, one line if possible (max 200 characters)."
              >
                <TextArea
                  value={settings.home.announcement.message}
                  rows={2}
                  maxLength={200}
                  onChange={(v) => patchAnnouncement({ message: v })}
                />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Link text (optional)" hint='e.g. "Shop now"'>
                  <TextInput
                    value={settings.home.announcement.linkText}
                    maxLength={30}
                    onChange={(v) => patchAnnouncement({ linkText: v })}
                  />
                </Field>
                <Field label="Link address" hint="e.g. /shop or https://…">
                  <TextInput
                    value={settings.home.announcement.linkUrl}
                    placeholder="/shop"
                    onChange={(v) => patchAnnouncement({ linkUrl: v })}
                  />
                </Field>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-800">Style</p>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {ANNOUNCEMENT_TONES.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => patchAnnouncement({ tone: t })}
                      className={`rounded-full px-4 py-1.5 text-xs font-semibold ${TONE_PREVIEW[t]} ${
                        settings.home.announcement.tone === t
                          ? "ring-2 ring-offset-2 ring-gray-800"
                          : "opacity-70 hover:opacity-100"
                      }`}
                    >
                      {TONE_LABELS[t]}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  label="Show from (optional)"
                  hint="Leave empty to show straight away."
                >
                  <input
                    type="date"
                    className={inputCls}
                    value={settings.home.announcement.startsOn}
                    onChange={(e) =>
                      patchAnnouncement({ startsOn: e.target.value })
                    }
                  />
                </Field>
                <Field
                  label="Hide after (optional)"
                  hint="The last day it shows. Leave empty to keep it up."
                >
                  <input
                    type="date"
                    className={inputCls}
                    value={settings.home.announcement.endsOn}
                    onChange={(e) =>
                      patchAnnouncement({ endsOn: e.target.value })
                    }
                  />
                </Field>
              </div>
              <Toggle
                checked={settings.home.announcement.marquee}
                onChange={(v) => patchAnnouncement({ marquee: v })}
                label="Scroll the message across the bar (marquee)"
              />
              <Toggle
                checked={settings.home.announcement.dismissible}
                onChange={(v) => patchAnnouncement({ dismissible: v })}
                label="Let customers close it"
              />
              {settings.home.announcement.message.trim() && (
                <div
                  className={`rounded-lg px-4 py-2.5 text-center text-sm ${TONE_PREVIEW[settings.home.announcement.tone]}`}
                >
                  📢 {settings.home.announcement.message}
                  {settings.home.announcement.linkText && (
                    <span className="ml-1 font-semibold underline">
                      {settings.home.announcement.linkText}
                    </span>
                  )}
                </div>
              )}
            </Card>

            <Card title="WhatsApp enquiry button">
              <p className="text-xs text-gray-500">
                Adds a green WhatsApp button beside the main button on the
                homepage banners (and the weather message when no banner is
                showing). Customers tap it to chat with the shop straight away,
                with your message already typed. It uses the WhatsApp number set
                under Footer &amp; Social.
              </p>
              <Toggle
                checked={settings.home.whatsappEnquiry.enabled}
                onChange={(v) =>
                  setSettings((s) => ({
                    ...s,
                    home: {
                      ...s.home,
                      whatsappEnquiry: {
                        ...s.home.whatsappEnquiry,
                        enabled: v,
                      },
                    },
                  }))
                }
                label="Show the WhatsApp enquiry button"
              />
              <Field label="Button text">
                <TextInput
                  value={settings.home.whatsappEnquiry.label}
                  maxLength={30}
                  onChange={(v) =>
                    setSettings((s) => ({
                      ...s,
                      home: {
                        ...s.home,
                        whatsappEnquiry: {
                          ...s.home.whatsappEnquiry,
                          label: v,
                        },
                      },
                    }))
                  }
                />
              </Field>
              <Field
                label="Pre-filled message"
                hint="What the customer sees typed in WhatsApp. They can change it before sending."
              >
                <TextArea
                  value={settings.home.whatsappEnquiry.message}
                  rows={2}
                  maxLength={300}
                  onChange={(v) =>
                    setSettings((s) => ({
                      ...s,
                      home: {
                        ...s.home,
                        whatsappEnquiry: {
                          ...s.home.whatsappEnquiry,
                          message: v,
                        },
                      },
                    }))
                  }
                />
              </Field>
              {whatsappHref(
                settings.footer.whatsapp,
                settings.home.whatsappEnquiry.message,
              ) ? (
                <a
                  href={whatsappHref(
                    settings.footer.whatsapp,
                    settings.home.whatsappEnquiry.message,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-fit items-center gap-2.5 rounded-full bg-[#1ebe5d] px-5 py-2.5 text-sm font-semibold text-white shadow ring-1 ring-black/5 transition-colors hover:bg-[#17a34f]"
                >
                  <WhatsAppIcon size={18} />
                  {settings.home.whatsappEnquiry.label || "WhatsApp Enquiry"}
                  <span className="text-xs font-normal opacity-80">
                    (test it)
                  </span>
                </a>
              ) : (
                <p className="text-xs text-red-600">
                  No valid WhatsApp number yet. Add one under Footer &amp;
                  Social, or the button won&apos;t show.
                </p>
              )}
            </Card>

            <Card
              title={`Highlights strip (${settings.home.highlights.length}/${MAX_HIGHLIGHTS})`}
            >
              <p className="text-xs text-gray-500">
                The row of short selling points under the top banner, such as
                “Free delivery above KES 2,000”. Items with empty text are
                removed when you save.
              </p>

              <Toggle
                checked={settings.home.highlightsEnabled}
                onChange={(v) => patch("home", { highlightsEnabled: v })}
                label="Show the highlights strip on the homepage"
              />

              {settings.home.highlights.map((h, i) => (
                <div
                  key={h.id}
                  className="rounded-xl border border-gray-200 p-3"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      className={`${inputCls} w-16 text-center text-lg`}
                      value={h.icon}
                      maxLength={8}
                      aria-label="Icon (emoji)"
                      onChange={(e) =>
                        patchHighlight(i, { icon: e.target.value })
                      }
                    />
                    <input
                      className={`${inputCls} min-w-[12rem] flex-1`}
                      value={h.text}
                      maxLength={60}
                      placeholder="e.g. Free delivery above KES 2,000"
                      aria-label="Text"
                      onChange={(e) =>
                        patchHighlight(i, { text: e.target.value })
                      }
                    />
                    <button
                      type="button"
                      onClick={() => moveHighlight(i, -1)}
                      disabled={i === 0}
                      className="rounded border border-gray-200 px-2 py-1 text-xs disabled:opacity-40"
                      aria-label="Move up"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      onClick={() => moveHighlight(i, 1)}
                      disabled={i === settings.home.highlights.length - 1}
                      className="rounded border border-gray-200 px-2 py-1 text-xs disabled:opacity-40"
                      aria-label="Move down"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      onClick={() => removeHighlight(i)}
                      className="rounded border border-red-200 px-2 py-1 text-xs text-red-600 hover:bg-red-50"
                    >
                      Delete
                    </button>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {EMOJI_CHOICES.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => patchHighlight(i, { icon: emoji })}
                        className="rounded px-1.5 py-0.5 text-base hover:bg-gray-100"
                        aria-label={`Use ${emoji}`}
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={addHighlight}
                disabled={settings.home.highlights.length >= MAX_HIGHLIGHTS}
                className="rounded-lg border border-green-600 px-4 py-2 text-sm font-medium text-green-700 transition-colors hover:bg-green-50 disabled:opacity-50"
              >
                + Add highlight
              </button>

              {settings.home.highlightsEnabled &&
                settings.home.highlights.some((h) => h.text.trim()) && (
                  <div className="flex flex-wrap justify-center gap-6 rounded-lg border border-gray-200 bg-[#fdf8f0] px-4 py-3">
                    {settings.home.highlights
                      .filter((h) => h.text.trim())
                      .map((h) => (
                        <div
                          key={h.id}
                          className="flex items-center gap-2 text-sm font-medium text-gray-500"
                        >
                          <span>{h.icon}</span>
                          <span>{h.text}</span>
                        </div>
                      ))}
                  </div>
                )}
            </Card>

            <Card
              title={`Homepage banners (${settings.home.banners.length}/${MAX_BANNERS})`}
            >
              <p className="text-xs text-gray-500">
                While at least one active banner has an image, the banners
                replace the weather message at the top of the homepage. Switch
                them all off (or delete them) to bring the weather message back.
                With more than one banner, they slide automatically.
              </p>

              {settings.home.banners.length === 0 && (
                <p className="rounded-lg bg-gray-50 p-4 text-sm text-gray-500">
                  No banners yet. The homepage shows the weather message.
                </p>
              )}

              {settings.home.banners.map((b, i) => (
                <div
                  key={b.id}
                  className="space-y-4 rounded-xl border border-gray-200 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-gray-900">
                      Banner {i + 1}
                    </p>
                    <div className="flex items-center gap-2">
                      <Toggle
                        checked={b.active}
                        onChange={(v) => patchBanner(i, { active: v })}
                        label="Active"
                      />
                      <button
                        type="button"
                        onClick={() => moveBanner(i, -1)}
                        disabled={i === 0}
                        className="rounded border border-gray-200 px-2 py-1 text-xs disabled:opacity-40"
                        aria-label="Move banner up"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        onClick={() => moveBanner(i, 1)}
                        disabled={i === settings.home.banners.length - 1}
                        className="rounded border border-gray-200 px-2 py-1 text-xs disabled:opacity-40"
                        aria-label="Move banner down"
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        onClick={() => removeBanner(i)}
                        className="rounded border border-red-200 px-2 py-1 text-xs text-red-600 hover:bg-red-50"
                      >
                        Delete
                      </button>
                    </div>
                  </div>

                  <ImageField
                    label="Banner image (desktop)"
                    hint="Wide image, about 1920×700. JPG, PNG, WEBP or AVIF, up to 5MB."
                    kind="banner"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    value={b.imageUrl}
                    onChange={(url) => patchBanner(i, { imageUrl: url })}
                    previewClass="h-20"
                  />
                  <ImageField
                    label="Banner image (mobile, optional)"
                    hint="Taller image for phones, about 900×1100. If empty, the desktop image is used."
                    kind="banner"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    value={b.mobileImageUrl}
                    onChange={(url) => patchBanner(i, { mobileImageUrl: url })}
                    previewClass="h-20"
                  />

                  <Field label="Heading">
                    <TextInput
                      value={b.heading}
                      maxLength={120}
                      onChange={(v) => patchBanner(i, { heading: v })}
                    />
                  </Field>
                  <Field label="Sub-heading">
                    <TextArea
                      value={b.subheading}
                      rows={2}
                      maxLength={240}
                      onChange={(v) => patchBanner(i, { subheading: v })}
                    />
                  </Field>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field
                      label="Button text"
                      hint="Leave empty for no button."
                    >
                      <TextInput
                        value={b.buttonText}
                        maxLength={40}
                        onChange={(v) => patchBanner(i, { buttonText: v })}
                      />
                    </Field>
                    <Field label="Button link" hint="e.g. /shop or https://…">
                      <TextInput
                        value={b.buttonLink}
                        placeholder="/shop"
                        onChange={(v) => patchBanner(i, { buttonLink: v })}
                      />
                    </Field>
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={addBanner}
                disabled={settings.home.banners.length >= MAX_BANNERS}
                className="rounded-lg border border-green-600 px-4 py-2 text-sm font-medium text-green-700 transition-colors hover:bg-green-50 disabled:opacity-50"
              >
                + Add banner
              </button>
            </Card>
          </>
        )}

        {/* ---------------- About ---------------- */}
        {tab === "about" && (
          <Card title="About Us page">
            <Field label="Small heading above the title">
              <TextInput
                value={settings.about.eyebrow}
                maxLength={60}
                onChange={(v) => patch("about", { eyebrow: v })}
              />
            </Field>
            <Field label="Page title" hint="Press Enter for a line break.">
              <TextArea
                value={settings.about.title}
                rows={2}
                maxLength={120}
                onChange={(v) => patch("about", { title: v })}
              />
            </Field>
            <Field label="Introduction">
              <TextArea
                value={settings.about.intro}
                rows={3}
                maxLength={400}
                onChange={(v) => patch("about", { intro: v })}
              />
            </Field>
            <Field label="Mission statement" hint="Shown as a large quote.">
              <TextArea
                value={settings.about.mission}
                rows={3}
                maxLength={400}
                onChange={(v) => patch("about", { mission: v })}
              />
            </Field>

            <div className="border-t border-gray-100 pt-4">
              <p className="mb-3 text-sm font-semibold text-gray-900">
                Our story (optional section)
              </p>
              <div className="space-y-4">
                <Field
                  label="Section title"
                  hint="Leave title and story empty to hide this section."
                >
                  <TextInput
                    value={settings.about.storyTitle}
                    maxLength={80}
                    onChange={(v) => patch("about", { storyTitle: v })}
                  />
                </Field>
                <Field
                  label="Story"
                  hint="Leave a blank line between paragraphs."
                >
                  <TextArea
                    value={settings.about.story}
                    rows={10}
                    maxLength={6000}
                    onChange={(v) => patch("about", { story: v })}
                  />
                </Field>
                <ImageField
                  label="Story image (optional)"
                  hint="JPG, PNG, WEBP or AVIF, up to 5MB."
                  kind="about"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  value={settings.about.imageUrl}
                  onChange={(url) => patch("about", { imageUrl: url })}
                  previewClass="h-24"
                />
              </div>
            </div>

            <p className="text-xs text-gray-500">
              The “What we offer”, “Our approach” and “Get in touch” sections of
              the About page stay as they are.
            </p>
          </Card>
        )}

        {/* ---------------- Footer & social ---------------- */}
        {tab === "footer" && (
          <>
            <Card title="Footer & contact details">
              <Field label="Short description">
                <TextArea
                  value={settings.footer.description}
                  rows={3}
                  maxLength={300}
                  onChange={(v) => patch("footer", { description: v })}
                />
              </Field>
              <Field label="Shop address" hint="Shown in the footer.">
                <TextInput
                  value={settings.footer.address}
                  maxLength={160}
                  onChange={(v) => patch("footer", { address: v })}
                />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Phone number">
                  <TextInput
                    value={settings.footer.phone}
                    maxLength={30}
                    onChange={(v) => patch("footer", { phone: v })}
                  />
                </Field>
                <Field
                  label="WhatsApp number"
                  hint="Digits only, with country code, e.g. 254746403931."
                >
                  <TextInput
                    value={settings.footer.whatsapp}
                    maxLength={20}
                    onChange={(v) => patch("footer", { whatsapp: v })}
                  />
                </Field>
              </div>
              <Field label="Email (optional)">
                <TextInput
                  value={settings.footer.email}
                  maxLength={120}
                  onChange={(v) => patch("footer", { email: v })}
                />
              </Field>
              <Field label="Bottom line text">
                <TextInput
                  value={settings.footer.tagline}
                  maxLength={120}
                  onChange={(v) => patch("footer", { tagline: v })}
                />
              </Field>
            </Card>

            <Card title="Social media links">
              <p className="text-xs text-gray-500">
                Full links starting with https://. Leave empty to hide an icon.
              </p>
              {SOCIAL_KEYS.map((k) => (
                <Field key={k} label={SOCIAL_LABELS[k]}>
                  <TextInput
                    value={settings.footer.socials[k]}
                    placeholder="https://"
                    onChange={(v) =>
                      patch("footer", {
                        socials: { ...settings.footer.socials, [k]: v },
                      })
                    }
                  />
                </Field>
              ))}
            </Card>
          </>
        )}
      </div>

      {/* Save bar */}
      <div className="sticky bottom-0 z-10 mt-6 flex items-center justify-between gap-3 border-t border-gray-200 bg-white/95 px-4 py-3 backdrop-blur">
        <p className="text-sm text-gray-500">
          {dirty ? "You have unsaved changes." : "All changes saved."}
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setSettings(saved)}
            disabled={!dirty || saving}
            className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 disabled:opacity-40"
          >
            Discard
          </button>
          <button
            type="button"
            onClick={() => void save()}
            disabled={!dirty || saving}
            className="rounded-lg bg-green-700 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-green-800 disabled:opacity-50"
          >
            {saving ? "Saving…" : "Save changes"}
          </button>
        </div>
      </div>
    </div>
  );
}
