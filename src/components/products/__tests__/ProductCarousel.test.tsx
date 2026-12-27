import type { Product } from "@spree/sdk";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
}));
vi.mock("@/components/products/ProductCard", () => ({
  ProductCard: ({ product, index }: { product: Product; index: number }) => (
    <h3 data-index={index}>{product.name}</h3>
  ),
}));

import { ProductCarousel } from "@/components/products/ProductCarousel";

function products(count: number): Product[] {
  return Array.from(
    { length: count },
    (_, i) => ({ id: `prod_${i}`, name: `Product ${i}` }) as Product,
  );
}

describe("ProductCarousel", () => {
  it("renders each product exactly once in the responsive scroller", () => {
    const { container } = render(
      <ProductCarousel products={products(6)} basePath="/us/en" />,
    );
    const scroller = container.querySelector(".snap-x") as HTMLElement;
    const cards = within(scroller).getAllByRole("heading");
    expect(cards.map((card) => card.dataset.index)).toEqual([
      "0",
      "1",
      "2",
      "3",
      "4",
      "5",
    ]);
    expect(screen.getAllByRole("heading")).toHaveLength(6);
  });

  it("only shows the available scroll controls and scrolls one viewport", () => {
    const { container } = render(
      <ProductCarousel products={products(6)} basePath="/us/en" />,
    );
    const scroller = container.querySelector(".snap-x") as HTMLElement;
    const scrollBy = vi.fn();
    Object.defineProperties(scroller, {
      clientWidth: { value: 800 },
      scrollWidth: { value: 1200 },
      scrollBy: { value: scrollBy },
      scrollLeft: { value: 0, writable: true },
    });
    const matchMedia = vi.fn(() => ({ matches: true }));
    vi.stubGlobal("matchMedia", matchMedia);
    try {
      fireEvent.scroll(scroller);
      expect(
        screen.queryByRole("button", { name: "carouselPrev" }),
      ).not.toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "carouselNext" }));
      expect(scrollBy).toHaveBeenCalledWith({ left: 800, behavior: "auto" });

      scroller.scrollLeft = 400;
      fireEvent.scroll(scroller);
      expect(
        screen.queryByRole("button", { name: "carouselNext" }),
      ).not.toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "carouselPrev" }));
      expect(scrollBy).toHaveBeenCalledWith({ left: -800, behavior: "auto" });
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("shows no page buttons when no overflow exists", () => {
    render(<ProductCarousel products={products(3)} basePath="/us/en" />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
