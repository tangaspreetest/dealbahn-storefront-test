import type { LocaleCode } from "@spree/sdk";
import type { Metadata } from "next";
import { Suspense } from "react";
import { CollectionCarouselsSection } from "@/components/home/CollectionCarouselsSection";
import { FeaturedCategoriesSection } from "@/components/home/FeaturedCategoriesSection";
import { HeroSection } from "@/components/home/HeroSection";
import { WholesaleSection } from "@/components/home/WholesaleSection";
import { ProductCarouselSkeleton } from "@/components/products/LazyProductCarousel";
import { JsonLd } from "@/components/seo/JsonLd";
import { routeParams } from "@/i18n/route-params";
import { type RouteCountry, storeApiOptions } from "@/lib/codes";
import { getHeroCollection } from "@/lib/data/collections";
import { getStore } from "@/lib/data/store";
import { generateHomeMetadata } from "@/lib/metadata/home";
import { buildWebSiteJsonLd } from "@/lib/seo";
import { getStoreUrl } from "@/lib/store";

interface HomePageProps {
  params: Promise<{
    country: string;
    locale: string;
  }>;
}

export async function generateMetadata({
  params,
}: HomePageProps): Promise<Metadata> {
  const { country, locale } = routeParams(await params);
  return generateHomeMetadata({ country, locale });
}

/** Let the hero and the shelves fetch independently on a cold cache. */
async function HomeHero({
  basePath,
  country,
  locale,
}: {
  basePath: string;
  country: RouteCountry;
  locale: LocaleCode;
}) {
  const collection = await getHeroCollection(
    storeApiOptions({ country, locale }),
  );
  return (
    <HeroSection basePath={basePath} locale={locale} collection={collection} />
  );
}

export default async function HomePage({ params }: HomePageProps) {
  const { country, locale } = routeParams(await params);
  const basePath = `/${country}/${locale}`;
  const storeUrl = getStoreUrl();
  const store = await getStore(locale);

  return (
    <div>
      {/* No id means getStore fell back to a placeholder name. */}
      {storeUrl && store.id && (
        <JsonLd data={buildWebSiteJsonLd(store, basePath, storeUrl)} />
      )}
      <Suspense
        fallback={
          <div
            aria-hidden="true"
            className="min-h-[60svh] bg-muted motion-safe:animate-pulse"
          />
        }
      >
        <HomeHero basePath={basePath} country={country} locale={locale} />
      </Suspense>
      <Suspense
        fallback={
          <div className="py-16 md:py-24">
            <ProductCarouselSkeleton />
          </div>
        }
      >
        <CollectionCarouselsSection
          basePath={basePath}
          locale={locale}
          country={country}
        />
      </Suspense>
      <Suspense>
        <FeaturedCategoriesSection
          basePath={basePath}
          locale={locale}
          country={country}
        />
      </Suspense>
      <WholesaleSection basePath={basePath} locale={locale} />
    </div>
  );
}
