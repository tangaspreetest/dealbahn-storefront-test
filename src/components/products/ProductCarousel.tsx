"use client";

import type { CurrencyCode, Product } from "@spree/sdk";
import { useTranslations } from "next-intl";
import { type ReactElement, useEffect, useRef, useState } from "react";
import { ProductCard } from "@/components/products/ProductCard";
import { ArrowLeft, ArrowRight } from "@/components/ui/icons";

interface ProductCarouselProps {
  products: Product[];
  basePath: string;
  /** Optional currency used for analytics in each ProductCard. */
  currency?: CurrencyCode;
  /** Analytics list the cards belong to. */
  listId?: string;
  listName?: string;
  /** Fetch the first card's image at high priority. */
  prioritizeFirst?: boolean;
}

const PAGE_BUTTON_CLASS =
  "absolute top-[calc(50%-2.5rem)] z-30 hidden size-12 -translate-y-1/2 items-center justify-center rounded-full bg-background text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-foreground lg:flex";

/** One native scroll-snap shelf for both mobile and desktop. */
export function ProductCarousel({
  products,
  basePath,
  currency,
  listId = "featured-products",
  listName = "Featured Products",
  prioritizeFirst = true,
}: ProductCarouselProps): ReactElement {
  const t = useTranslations("products");
  const scrollerRef = useRef<HTMLDivElement>(null);
  const indicatorRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  const [hasPrevious, setHasPrevious] = useState(false);
  const [hasNext, setHasNext] = useState(products.length > 4);

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;

    const update = () => {
      const maxScroll = scroller.scrollWidth - scroller.clientWidth;
      const position = Math.min(
        Math.abs(scroller.scrollLeft),
        Math.max(maxScroll, 0),
      );
      setHasPrevious(position > 4);
      setHasNext(maxScroll - position > 4);

      const indicator = indicatorRef.current;
      const thumb = thumbRef.current;
      if (!indicator || !thumb) return;
      if (maxScroll <= 4) {
        indicator.style.opacity = "0";
        thumb.style.insetInlineStart = "0%";
        thumb.style.width = "100%";
        return;
      }
      const thumbWidth = Math.max(
        (scroller.clientWidth / scroller.scrollWidth) * 100,
        20,
      );
      indicator.style.opacity = "1";
      thumb.style.width = `${thumbWidth}%`;
      thumb.style.insetInlineStart = `${(position / maxScroll) * (100 - thumbWidth)}%`;
    };

    update();
    scroller.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(scroller);
    return () => {
      scroller.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, []);

  const page = (direction: -1 | 1) => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const style = window.getComputedStyle(scroller);
    const gap = Number.parseFloat(style.columnGap) || 0;
    const rtl = style.direction === "rtl" ? -1 : 1;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    scroller.scrollBy({
      left: direction * rtl * (scroller.clientWidth + gap),
      behavior: reducedMotion ? "auto" : "smooth",
    });
  };

  return (
    <div className="relative isolate space-y-6 lg:px-8">
      <div
        ref={scrollerRef}
        className="flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:scroll-px-0 lg:gap-5 lg:px-0"
      >
        {products.map((product, index) => (
          <div
            key={product.id}
            className="w-[72vw] max-w-80 shrink-0 snap-start sm:w-[42vw] lg:w-[calc((100%_-_3.75rem)/4)] lg:max-w-none"
          >
            <ProductCard
              product={product}
              basePath={basePath}
              index={index}
              listId={listId}
              listName={listName}
              currency={currency}
              fetchPriority={
                prioritizeFirst && index === 0 ? "high" : undefined
              }
            />
          </div>
        ))}
      </div>

      {hasPrevious && (
        <button
          type="button"
          aria-label={t("carouselPrev")}
          className={`${PAGE_BUTTON_CLASS} start-11`}
          onClick={() => page(-1)}
        >
          <ArrowLeft aria-hidden="true" className="size-5 rtl:rotate-180" />
        </button>
      )}

      {hasNext && (
        <button
          type="button"
          aria-label={t("carouselNext")}
          className={`${PAGE_BUTTON_CLASS} end-11`}
          onClick={() => page(1)}
        >
          <ArrowRight aria-hidden="true" className="size-5 rtl:rotate-180" />
        </button>
      )}

      {products.length > 1 && (
        <div className="flex justify-center lg:hidden">
          <div
            ref={indicatorRef}
            aria-hidden="true"
            className="relative h-px w-24 overflow-hidden bg-border opacity-0 transition-opacity duration-200 motion-reduce:transition-none"
          >
            <div ref={thumbRef} className="absolute inset-y-0 bg-foreground" />
          </div>
        </div>
      )}
    </div>
  );
}
