import type { Collection, Product } from "@spree/sdk";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { getCollections, cachedListCollectionProducts, getLiveAccessToken } =
  vi.hoisted(() => ({
    getCollections: vi.fn(),
    cachedListCollectionProducts: vi.fn(),
    getLiveAccessToken: vi.fn(),
  }));

vi.mock("@/lib/data/collections", () => ({
  getCollections,
  cachedListCollectionProducts,
}));
vi.mock("@/lib/spree", () => ({ getLiveAccessToken }));
vi.mock("@/lib/data/markets", () => ({
  resolveCurrency: async () => "USD",
}));
vi.mock("next-intl/server", () => ({
  getTranslations: async () => (key: string) => key,
}));
vi.mock("@/components/products/LazyProductCarousel", () => ({
  LazyProductCarousel: ({ products }: { products: Product[] }) => (
    <div>{products.map((product) => product.name).join(", ")}</div>
  ),
}));
vi.mock("@/components/home/FeaturedProductsSection", () => ({
  FeaturedProductsSection: () => <div>Generic shelf</div>,
}));

import { CollectionCarouselsSection } from "@/components/home/CollectionCarouselsSection";

function collection(id: string, products_count = 1): Collection {
  return {
    id,
    name: `Shelf ${id}`,
    permalink: id,
    products_count,
  } as Collection;
}

function result(id: string) {
  return { data: [{ id, name: `Product ${id}` }] };
}

async function renderSection() {
  render(
    await CollectionCarouselsSection({
      basePath: "/us/en",
      locale: "en",
      country: "us",
    }),
  );
}

describe("CollectionCarouselsSection", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    getLiveAccessToken.mockResolvedValue(undefined);
    getCollections.mockResolvedValue({
      data: [
        collection("empty", 0),
        ...["a", "b", "c", "d", "e", "f"].map((id) => collection(id)),
      ],
    });
    cachedListCollectionProducts.mockImplementation(async (id) => result(id));
  });

  it("requests only the first three nonempty collection candidates", async () => {
    await renderSection();

    expect(cachedListCollectionProducts.mock.calls.map(([id]) => id)).toEqual([
      "a",
      "b",
      "c",
    ]);
    expect(
      screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent),
    ).toEqual(["Shelf a", "Shelf b", "Shelf c"]);
    expect(cachedListCollectionProducts).toHaveBeenCalledWith(
      "a",
      expect.objectContaining({ limit: 12 }),
      { country: "US", locale: "en" },
      undefined,
    );
  });

  it("loads at most two spare collections when a primary shelf has no market products", async () => {
    cachedListCollectionProducts.mockImplementation(async (id) =>
      id === "b" ? { data: [] } : result(id),
    );
    getLiveAccessToken.mockResolvedValue("customer-jwt");

    await renderSection();

    expect(cachedListCollectionProducts.mock.calls.map(([id]) => id)).toEqual([
      "a",
      "b",
      "c",
      "d",
      "e",
    ]);
    expect(
      screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent),
    ).toEqual(["Shelf a", "Shelf c", "Shelf d"]);
    for (const call of cachedListCollectionProducts.mock.calls) {
      expect(call[2]).toEqual({ country: "US", locale: "en" });
      expect(call[3]).toBe("customer-jwt");
    }
  });

  it("keeps the generic shelf when no products are sold in this market", async () => {
    cachedListCollectionProducts.mockResolvedValue({ data: [] });

    await renderSection();

    expect(screen.getByText("Generic shelf")).toBeInTheDocument();
  });
});
