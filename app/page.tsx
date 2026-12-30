import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { ProductCard } from "@/components/shop/ProductCard";
import { CategoryCard } from "@/components/shop/CategoryCard";
import { generateLocalBusinessJsonLd } from "@/lib/seo";
import { getWeather } from "@/lib/weather";
import { getHeroByWeather } from "@/lib/hero-intelligence";
import HomeBlogSection from "@/components/blog/HomeBlogSection";
import HomeBanners from "@/components/home/HomeBanners";
import { getSiteSettings } from "@/lib/site-settings-server";
import { whatsappHref } from "@/lib/site-settings";
import WhatsAppIcon from "@/components/ui/WhatsAppIcon";
import AnnouncementBar from "@/components/home/AnnouncementBar";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://www.mkulimasupply.store";

export const metadata: Metadata = {
  title: {
    absolute: "Mkulima Supply Store Agrovet | Buy Farm Inputs Online Kenya",
  },
  description:
    "Buy certified seeds, fertilisers, pesticides & vet supplies online in Kenya. KEPHIS approved. Countrywide delivery. Pay via M-Pesa.",
  alternates: { canonical: SITE_URL },
  openGraph: {
    url: SITE_URL,
    type: "website",
  },
};

async function getFeaturedProducts() {
  return prisma.product.findMany({
    where: { featured: true, isActive: true },
    include: { category: true },
    take: 6,
    orderBy: { createdAt: "desc" },
  });
}

async function getCategories() {
  return prisma.category.findMany({
    include: { _count: { select: { products: true } } },
    orderBy: { name: "asc" },
  });
}

export default async function HomePage() {
  const [featured, categories] = await Promise.all([
    getFeaturedProducts(),
    getCategories(),
  ]);

  const localBusinessJsonLd = generateLocalBusinessJsonLd();

  const settings = await getSiteSettings();
  const banners = settings.home.banners.filter((b) => b.active && b.imageUrl);

  const enquiry = settings.home.whatsappEnquiry;
  const enquiryHref = enquiry.enabled
    ? whatsappHref(settings.footer.whatsapp, enquiry.message)
    : "";
  const whatsapp = enquiryHref
    ? { href: enquiryHref, label: enquiry.label }
    : null;

  // The weather message is only used when no banner is showing, so skip the
  // request (and any chance of it failing) when banners are active.
  const weather = banners.length > 0 ? null : await getWeather();
  const hero = getHeroByWeather(weather);

  return (
    <>
      {/* Local Business structured data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(localBusinessJsonLd),
        }}
      />

      {/* Announcement bar (editable in Website Settings) */}
      {settings.home.announcement.enabled &&
        settings.home.announcement.message && (
          <AnnouncementBar
            message={settings.home.announcement.message}
            linkText={settings.home.announcement.linkText}
            linkUrl={settings.home.announcement.linkUrl}
            tone={settings.home.announcement.tone}
            dismissible={settings.home.announcement.dismissible}
            marquee={settings.home.announcement.marquee}
            startsOn={settings.home.announcement.startsOn}
            endsOn={settings.home.announcement.endsOn}
          />
        )}

      {/* Hero */}
      {banners.length > 0 ? (
        <HomeBanners banners={banners} whatsapp={whatsapp} />
      ) : (() => {
        const bg =
          hero.theme === "rain"
            ? "from-sky-950 via-blue-900 to-green-900"
            : hero.theme === "sun"
              ? "from-orange-900 via-amber-700 to-green-800"
              : "from-[color:var(--green-800)] via-[color:var(--green-700)] to-[#2a5e2a]";

        return (
          <section
            className={`relative overflow-hidden bg-gradient-to-br ${bg} py-20 px-4 text-center transition-all duration-700`}
          >
            {/* Background Pattern */}
            <div
              className="absolute inset-0 opacity-[0.04]"
              style={{
                backgroundImage:
                  "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='%23fff' fill-rule='evenodd'%3E%3Ccircle cx='30' cy='30' r='2'/%3E%3C/g%3E%3C/svg%3E\")",
              }}
            />

            {/* Decorative Blobs */}
            <div className="absolute -top-24 -left-24 h-72 w-72 rounded-full bg-white/5 blur-3xl" />
            <div className="absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-green-300/10 blur-3xl" />

            <div className="relative mx-auto max-w-3xl">
              {/* Weather Badge */}
              <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-5 py-2 text-xs font-semibold uppercase tracking-widest text-green-100 backdrop-blur">
                {hero.tag}
              </div>

              {/* Heading */}
              <h1 className="mt-6 font-display text-4xl font-bold leading-tight text-white md:text-5xl lg:text-6xl">
                {hero.title}
              </h1>

              {/* Subtitle */}
              <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-white/80">
                {hero.subtitle}
              </p>

              {/* CTA Buttons */}
              <div className="mt-10 flex flex-wrap justify-center gap-4">
                <Link
                  href={hero.cta}
                  className="rounded-xl bg-green-500 px-8 py-3.5 font-semibold text-white shadow-xl transition-all hover:-translate-y-1 hover:bg-green-400"
                >
                  Explore Solutions →
                </Link>

                {whatsapp && (
                  <a
                    href={whatsapp.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2.5 rounded-xl bg-[#1ebe5d] px-8 py-3.5 font-semibold text-white shadow-xl ring-1 ring-white/25 transition-all hover:-translate-y-1 hover:bg-[#17a34f]"
                  >
                    <WhatsAppIcon size={22} />
                    {whatsapp.label}
                  </a>
                )}
              </div>

              {/* Weather Info (only when the weather service answered) */}
              {weather && (
                <div className="mt-12 flex flex-wrap justify-center gap-6 text-sm text-white/70">
                  <div>🌡️ {weather.current.temperature_2m}°C</div>

                  <div>🌧️ {weather.current.precipitation} mm</div>

                  <div>💨 {weather.current.wind_speed_10m} km/h</div>
                </div>
              )}
            </div>
          </section>
        );
      })()}

      {/* Highlights strip (editable in Website Settings) */}
      {settings.home.highlightsEnabled &&
        settings.home.highlights.length > 0 && (
          <div className="bg-[#fdf8f0] border-y border-[#e8ddd0] py-3 px-4">
            <div className="max-w-5xl mx-auto flex flex-wrap justify-center gap-6">
              {settings.home.highlights.map(({ id, icon, text }) => (
                <div
                  key={id}
                  className="flex items-center gap-2 text-sm text-gray-500 font-medium"
                >
                  {icon && <span>{icon}</span>}
                  <span>{text}</span>
                </div>
              ))}
            </div>
          </div>
        )}

      {/* Categories */}
      <section className="max-w-6xl mx-auto px-4 py-12">
        <h2 className="font-display text-2xl text-[color:var(--green-800)] mb-6">
          {settings.home.categoriesHeading}
        </h2>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
          {categories.map((cat) => (
            <CategoryCard key={cat.id} category={cat as never} />
          ))}
        </div>
      </section>

      {/* Featured Products */}
      <section className="max-w-6xl mx-auto px-4 pb-16">
        <div className="flex items-baseline justify-between mb-6">
          <h2 className="font-display text-2xl text-[color:var(--green-800)]">
            {settings.home.featuredHeading}
          </h2>
          <Link
            href="/shop"
            className="text-sm text-green-700 hover:text-green-800 font-semibold"
          >
            View all →
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {featured.map((p) => (
            <ProductCard key={p.id} product={p as never} />
          ))}
        </div>
      </section>
      <HomeBlogSection />
    </>
  );
}