export type ProductTitleSearchable = {
  title?: string | null;
};

function normalizeSearchText(value: string): string {
  return value.normalize('NFKC').trim().toLowerCase();
}

/**
 * Filter products by a partial title match.
 * Matching is case-insensitive and Unicode-normalized; an empty query preserves
 * the incoming order and returns every product.
 */
export function filterProductsByTitle<T extends ProductTitleSearchable>(
  products: readonly T[],
  query: string
): T[] {
  const keyword = normalizeSearchText(query);
  if (!keyword) return [...products];

  return products.filter(product =>
    normalizeSearchText(product.title ?? '').includes(keyword)
  );
}
