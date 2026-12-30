// lib/site-settings.ts
//
// Pure (no database, no React) helpers for the Website Settings feature.
// Safe to import from both server and client code.
//
// DEFAULT_SETTINGS reproduces the site exactly as it looks today, so nothing
// changes until the admin saves something.

// ---------------------------------------------------------------- fonts

export const FONT_OPTIONS = {
  "Playfair Display": { fallback: "serif" },
  Lora: { fallback: "serif" },
  Poppins: { fallback: "sans-serif" },
  Montserrat: { fallback: "sans-serif" },
  Inter: { fallback: "sans-serif" },
  "DM Sans": { fallback: "sans-serif" },
  Nunito: { fallback: "sans-serif" },
  "Open Sans": { fallback: "sans-serif" },
  Raleway: { fallback: "sans-serif" },
  "Work Sans": { fallback: "sans-serif" },
  "Source Sans 3": { fallback: "sans-serif" },
} as const;

export type FontKey = keyof typeof FONT_OPTIONS;
export const FONT_KEYS = Object.keys(FONT_OPTIONS) as FontKey[];

// The exact stylesheet the site already loads (keeps italics for the defaults).
const DEFAULT_FONTS_HREF =
  "https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,600;0,700;1,600&family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500;9..40,600&display=swap";

export function fontsHref(heading: FontKey, body: FontKey): string {
  if (heading === "Playfair Display" && body === "DM Sans") {
    return DEFAULT_FONTS_HREF;
  }
  const families = [...new Set([heading, body])]
    .map((f) => `family=${f.replace(/ /g, "+")}:wght@400;500;600;700`)
    .join("&");
  return `https://fonts.googleapis.com/css2?${families}&display=swap`;
}

// ---------------------------------------------------------------- types

export const SOCIAL_KEYS = [
  "facebook",
  "instagram",
  "x",
  "tiktok",
  "youtube",
  "linkedin",
] as const;
export type SocialKey = (typeof SOCIAL_KEYS)[number];

export interface Banner {
  id: string;
  active: boolean;
  imageUrl: string;
  mobileImageUrl: string;
  heading: string;
  subheading: string;
  buttonText: string;
  buttonLink: string;
}

export interface Highlight {
  id: string;
  icon: string; // an emoji, e.g. "🚚"
  text: string;
}

export interface WhatsAppEnquiry {
  enabled: boolean;
  label: string;
  message: string; // pre-filled text the customer sees in WhatsApp
}

export const ANNOUNCEMENT_TONES = ["info", "promo", "alert"] as const;
export type AnnouncementTone = (typeof ANNOUNCEMENT_TONES)[number];

export interface Announcement {
  enabled: boolean;
  message: string;
  linkText: string;
  linkUrl: string;
  tone: AnnouncementTone;
  dismissible: boolean;
  marquee: boolean; // scroll the message across the bar
  startsOn: string; // "YYYY-MM-DD" or "" (show immediately)
  endsOn: string; // "YYYY-MM-DD" or "" (never expires)
}

export interface ProductPageSettings {
  showWhatsapp: boolean;
  whatsappLabel: string;
  deliveryNote: string;
  showBulk: boolean;
  bulkLabel: string;
}

export interface SiteSettings {
  brand: { name: string; tagline: string };
  logo: {
    desktopUrl: string;
    mobileUrl: string;
    desktopHeight: number;
    mobileHeight: number;
    showName: boolean;
  };
  faviconUrl: string;
  productPage: ProductPageSettings;
  colors: { brand: string; dark: string; accent: string; background: string };
  fonts: { heading: FontKey; body: FontKey };
  home: {
    banners: Banner[];
    announcement: Announcement;
    whatsappEnquiry: WhatsAppEnquiry;
    highlightsEnabled: boolean;
    highlights: Highlight[];
    categoriesHeading: string;
    featuredHeading: string;
  };
  about: {
    eyebrow: string;
    title: string;
    intro: string;
    mission: string;
    storyTitle: string;
    story: string;
    imageUrl: string;
  };
  footer: {
    description: string;
    address: string;
    phone: string;
    whatsapp: string;
    email: string;
    tagline: string;
    socials: Record<SocialKey, string>;
  };
}

export const MAX_BANNERS = 6;
export const MAX_HIGHLIGHTS = 6;

export const LOGO_LIMITS = {
  desktop: { min: 24, max: 80 },
  mobile: { min: 20, max: 56 },
} as const;

// ---------------------------------------------------------------- defaults

export const DEFAULT_SETTINGS: SiteSettings = {
  brand: { name: "Mkulima Supply Store", tagline: "Agrovet" },
  logo: {
    desktopUrl: "",
    mobileUrl: "",
    desktopHeight: 40,
    mobileHeight: 32,
    showName: false,
  },
  faviconUrl: "",
  productPage: {
    showWhatsapp: true,
    whatsappLabel: "Get delivery cost on WhatsApp",
    deliveryNote: "Delivery cost depends on your town.",
    showBulk: true,
    bulkLabel: "Request bulk pricing",
  },
  colors: {
    brand: "#2a7a2a",
    dark: "#163e16",
    accent: "#c8a265",
    background: "#fefcf8",
  },
  fonts: { heading: "Playfair Display", body: "DM Sans" },
  home: {
    banners: [],
    announcement: {
      enabled: false,
      message: "",
      linkText: "",
      linkUrl: "",
      tone: "info",
      dismissible: true,
      marquee: true,
      startsOn: "",
      endsOn: "",
    },
    whatsappEnquiry: {
      enabled: true,
      label: "WhatsApp Enquiry",
      message: "Hello! I would like to make an enquiry about your products.",
    },
    highlightsEnabled: true,
    highlights: [
      { id: "h1", icon: "🚚", text: "Free delivery above KES 2,000" },
      { id: "h2", icon: "✅", text: "KEPHIS certified inputs" },
      { id: "h3", icon: "📱", text: "Pay via M-Pesa" },
      { id: "h4", icon: "💬", text: "WhatsApp support" },
    ],
    categoriesHeading: "Shop by Category",
    featuredHeading: "Featured Products",
  },
  about: {
    eyebrow: "About Mkulima Supply",
    title: "Supporting better\nfarming in Kenya",
    intro:
      "An agricultural marketplace focused on making quality farming products and useful agricultural information more accessible to farmers across Kenya.",
    mission:
      "We believe farmers should be able to discover agricultural products, understand how to use them, and access useful farming knowledge — all from one convenient platform.",
    storyTitle: "",
    story: "",
    imageUrl: "",
  },
  footer: {
    description:
      "Quality agricultural inputs and farming resources to help Kenyan farmers grow better, smarter, and more profitably.",
    address: "Busia, Kenya",
    phone: "+254 746 403931",
    whatsapp: "254746403931",
    email: "",
    tagline: "Quality agricultural products for Kenyan farmers.",
    socials: {
      facebook: "",
      instagram: "",
      x: "",
      tiktok: "",
      youtube: "",
      linkedin: "",
    },
  },
};

// ---------------------------------------------------------------- field cleaners

type Obj = Record<string, unknown>;

function obj(v: unknown): Obj {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Obj) : {};
}

function str(v: unknown, max: number, fallback: string): string {
  if (typeof v !== "string") return fallback;
  return v.replace(/\r\n?/g, "\n").trim().slice(0, max);
}

/** Like str(), but an empty value falls back (for fields that cannot be blank). */
function requiredStr(v: unknown, max: number, fallback: string): string {
  const s = str(v, max, fallback);
  return s === "" ? fallback : s;
}

function bool(v: unknown, fallback: boolean): boolean {
  return typeof v === "boolean" ? v : fallback;
}

function num(v: unknown, min: number, max: number, fallback: number): number {
  const n = typeof v === "number" ? v : Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

function hex(v: unknown, fallback: string): string {
  return typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v.trim())
    ? v.trim().toLowerCase()
    : fallback;
}

/** https URL (image or social link) or empty string. Anything else is dropped. */
function httpsUrl(v: unknown): string {
  if (typeof v !== "string") return "";
  const s = v.trim().slice(0, 600);
  if (s === "") return "";
  try {
    const u = new URL(s);
    return u.protocol === "https:" ? u.toString() : "";
  } catch {
    return "";
  }
}

/** In-site path ("/shop") or https URL, or empty string. */
function linkUrl(v: unknown): string {
  if (typeof v !== "string") return "";
  const s = v.trim().slice(0, 600);
  if (s.startsWith("/") && !s.startsWith("//")) return s;
  return httpsUrl(s);
}

function font(v: unknown, fallback: FontKey): FontKey {
  return typeof v === "string" && (FONT_KEYS as string[]).includes(v)
    ? (v as FontKey)
    : fallback;
}

function digits(v: unknown, max: number, fallback: string): string {
  if (typeof v !== "string") return fallback;
  return v.replace(/\D/g, "").slice(0, max);
}

function email(v: unknown): string {
  if (typeof v !== "string") return "";
  const s = v.trim().slice(0, 120);
  return /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/.test(s) ? s : "";
}

function cleanBanners(v: unknown): Banner[] {
  if (!Array.isArray(v)) return [];
  const out: Banner[] = [];
  for (const raw of v.slice(0, MAX_BANNERS)) {
    const b = obj(raw);
    const imageUrl = httpsUrl(b.imageUrl);
    const heading = str(b.heading, 120, "");
    if (!imageUrl && !heading) continue;
    out.push({
      id: str(b.id, 40, "") || Math.random().toString(36).slice(2, 10),
      active: bool(b.active, true),
      imageUrl,
      mobileImageUrl: httpsUrl(b.mobileImageUrl),
      heading,
      subheading: str(b.subheading, 240, ""),
      buttonText: str(b.buttonText, 40, ""),
      buttonLink: linkUrl(b.buttonLink),
    });
  }
  return out;
}

/** wa.me link for the shop's WhatsApp number, or "" if there is no valid number. */
export function whatsappHref(number: string, message: string): string {
  const n = number.replace(/\D/g, "");
  if (n.length < 8) return "";
  const text = message.trim();
  return `https://wa.me/${n}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

function isoDate(v: unknown): string {
  if (typeof v !== "string") return "";
  const s = v.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return "";
  const d = new Date(`${s}T00:00:00Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== s
    ? ""
    : s;
}

function cleanAnnouncement(v: unknown): Announcement {
  const a = obj(v);
  const d = DEFAULT_SETTINGS.home.announcement;
  const tone = (ANNOUNCEMENT_TONES as readonly string[]).includes(
    a.tone as string,
  )
    ? (a.tone as AnnouncementTone)
    : d.tone;
  return {
    enabled: bool(a.enabled, d.enabled),
    message: str(a.message, 200, ""),
    linkText: str(a.linkText, 30, ""),
    linkUrl: linkUrl(a.linkUrl),
    tone,
    dismissible: bool(a.dismissible, d.dismissible),
    marquee: bool(a.marquee, d.marquee),
    startsOn: isoDate(a.startsOn),
    endsOn: isoDate(a.endsOn),
  };
}

function cleanHighlights(v: unknown, fallback: Highlight[]): Highlight[] {
  if (!Array.isArray(v)) return fallback.map((h) => ({ ...h }));
  const out: Highlight[] = [];
  for (const raw of v) {
    if (out.length >= MAX_HIGHLIGHTS) break;
    const h = obj(raw);
    const text = str(h.text, 60, "");
    if (!text) continue;
    out.push({
      id: str(h.id, 40, "") || Math.random().toString(36).slice(2, 10),
      icon: str(h.icon, 8, ""),
      text,
    });
  }
  return out;
}

// ---------------------------------------------------------------- sanitize

/**
 * Turns anything (a database row, a request body, undefined) into a complete,
 * safe SiteSettings object. Missing fields get defaults; invalid values are
 * replaced or dropped. Used for both reading and writing.
 */
export function sanitizeSettings(input: unknown): SiteSettings {
  const d = DEFAULT_SETTINGS;
  const root = obj(input);
  const brand = obj(root.brand);
  const logo = obj(root.logo);
  const colors = obj(root.colors);
  const fonts = obj(root.fonts);
  const home = obj(root.home);
  const productPage = obj(root.productPage);
  const about = obj(root.about);
  const footer = obj(root.footer);
  const socials = obj(footer.socials);

  const cleanSocials = {} as Record<SocialKey, string>;
  for (const k of SOCIAL_KEYS) cleanSocials[k] = httpsUrl(socials[k]);

  return {
    brand: {
      name: requiredStr(brand.name, 60, d.brand.name),
      tagline: str(brand.tagline, 40, d.brand.tagline),
    },
    logo: {
      desktopUrl: httpsUrl(logo.desktopUrl),
      mobileUrl: httpsUrl(logo.mobileUrl),
      desktopHeight: num(
        logo.desktopHeight,
        LOGO_LIMITS.desktop.min,
        LOGO_LIMITS.desktop.max,
        d.logo.desktopHeight,
      ),
      mobileHeight: num(
        logo.mobileHeight,
        LOGO_LIMITS.mobile.min,
        LOGO_LIMITS.mobile.max,
        d.logo.mobileHeight,
      ),
      showName: bool(logo.showName, d.logo.showName),
    },
    faviconUrl: httpsUrl(root.faviconUrl),
    productPage: {
      showWhatsapp: bool(productPage.showWhatsapp, d.productPage.showWhatsapp),
      whatsappLabel: requiredStr(
        productPage.whatsappLabel,
        40,
        d.productPage.whatsappLabel,
      ),
      deliveryNote: str(
        productPage.deliveryNote,
        120,
        d.productPage.deliveryNote,
      ),
      showBulk: bool(productPage.showBulk, d.productPage.showBulk),
      bulkLabel: requiredStr(
        productPage.bulkLabel,
        40,
        d.productPage.bulkLabel,
      ),
    },
    colors: {
      brand: hex(colors.brand, d.colors.brand),
      dark: hex(colors.dark, d.colors.dark),
      accent: hex(colors.accent, d.colors.accent),
      background: hex(colors.background, d.colors.background),
    },
    fonts: {
      heading: font(fonts.heading, d.fonts.heading),
      body: font(fonts.body, d.fonts.body),
    },
    home: {
      banners: cleanBanners(home.banners),
      announcement: cleanAnnouncement(home.announcement),
      whatsappEnquiry: {
        enabled: bool(
          obj(home.whatsappEnquiry).enabled,
          d.home.whatsappEnquiry.enabled,
        ),
        label: requiredStr(
          obj(home.whatsappEnquiry).label,
          30,
          d.home.whatsappEnquiry.label,
        ),
        message: str(
          obj(home.whatsappEnquiry).message,
          300,
          d.home.whatsappEnquiry.message,
        ),
      },
      highlightsEnabled: bool(home.highlightsEnabled, d.home.highlightsEnabled),
      highlights: cleanHighlights(home.highlights, d.home.highlights),
      categoriesHeading: requiredStr(
        home.categoriesHeading,
        80,
        d.home.categoriesHeading,
      ),
      featuredHeading: requiredStr(
        home.featuredHeading,
        80,
        d.home.featuredHeading,
      ),
    },
    about: {
      eyebrow: str(about.eyebrow, 60, d.about.eyebrow),
      title: requiredStr(about.title, 120, d.about.title),
      intro: str(about.intro, 400, d.about.intro),
      mission: str(about.mission, 400, d.about.mission),
      storyTitle: str(about.storyTitle, 80, d.about.storyTitle),
      story: str(about.story, 6000, d.about.story),
      imageUrl: httpsUrl(about.imageUrl),
    },
    footer: {
      description: str(footer.description, 300, d.footer.description),
      address: str(footer.address, 160, d.footer.address),
      phone: str(footer.phone, 30, d.footer.phone),
      whatsapp: digits(footer.whatsapp, 15, d.footer.whatsapp),
      email: email(footer.email),
      tagline: str(footer.tagline, 120, d.footer.tagline),
      socials: cleanSocials,
    },
  };
}

// ---------------------------------------------------------------- colours

const DEFAULT_PALETTE: Record<string, string> = {
  "50": "#f0faf0",
  "100": "#d4f0d2",
  "200": "#a8e0a4",
  "300": "#72c870",
  "400": "#4ea84e",
  "500": "#3d8f3d",
  "600": "#2a7a2a",
  "700": "#1f5e1f",
  "800": "#163e16",
  "900": "#0c260c",
};
const DEFAULT_EARTH_500 = "#8b6035";

export const PALETTE_STEPS = [
  "50",
  "100",
  "200",
  "300",
  "400",
  "500",
  "600",
  "700",
  "800",
  "900",
] as const;

function toRgb(h: string): [number, number, number] {
  return [
    parseInt(h.slice(1, 3), 16),
    parseInt(h.slice(3, 5), 16),
    parseInt(h.slice(5, 7), 16),
  ];
}

function toHex([r, g, b]: [number, number, number]): string {
  return (
    "#" +
    [r, g, b].map((c) => Math.round(c).toString(16).padStart(2, "0")).join("")
  );
}

/** t = 0 gives a, t = 1 gives b. */
export function mix(a: string, b: string, t: number): string {
  const x = toRgb(a);
  const y = toRgb(b);
  return toHex([
    x[0] + (y[0] - x[0]) * t,
    x[1] + (y[1] - x[1]) * t,
    x[2] + (y[2] - x[2]) * t,
  ]);
}

/**
 * Builds the 10-step green scale used all over the site from two colours:
 * the main brand colour (buttons, links) and the dark colour (navbar,
 * footer, headings). The default colours return the original scale exactly.
 */
export function buildPalette(
  brand: string,
  dark: string,
): Record<string, string> {
  if (
    brand === DEFAULT_SETTINGS.colors.brand &&
    dark === DEFAULT_SETTINGS.colors.dark
  ) {
    return { ...DEFAULT_PALETTE };
  }
  const white = "#ffffff";
  return {
    "50": mix(brand, white, 0.94),
    "100": mix(brand, white, 0.85),
    "200": mix(brand, white, 0.7),
    "300": mix(brand, white, 0.5),
    "400": mix(brand, white, 0.28),
    "500": mix(brand, white, 0.12),
    "600": brand,
    "700": mix(brand, dark, 0.5),
    "800": dark,
    "900": mix(dark, "#000000", 0.4),
  };
}

// ---------------------------------------------------------------- theme CSS

/**
 * CSS custom properties for the whole site. Every value comes from the
 * sanitised settings (validated hex colours, whitelisted font names), so it
 * is safe to inject into a <style> tag.
 */
export function themeCss(s: SiteSettings): string {
  const palette = buildPalette(s.colors.brand, s.colors.dark);
  const accentChanged = s.colors.accent !== DEFAULT_SETTINGS.colors.accent;
  const earth500 = accentChanged
    ? mix(s.colors.accent, "#000000", 0.35)
    : DEFAULT_EARTH_500;

  const lines: string[] = [];
  for (const step of PALETTE_STEPS) {
    const h = palette[step];
    lines.push(`--green-${step}:${h};`);
    lines.push(`--green-${step}-rgb:${toRgb(h).join(" ")};`);
  }
  lines.push(`--earth-300:${s.colors.accent};`);
  lines.push(`--earth-500:${earth500};`);
  lines.push(`--cream:${s.colors.background};`);
  lines.push(
    `--font-heading:"${s.fonts.heading}",${FONT_OPTIONS[s.fonts.heading].fallback};`,
  );
  lines.push(
    `--font-body:"${s.fonts.body}",${FONT_OPTIONS[s.fonts.body].fallback};`,
  );
  return `html:root{${lines.join("")}}`;
}
