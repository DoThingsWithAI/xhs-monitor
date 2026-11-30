export const MAX_PRODUCT_TAGS = 12;
export const MAX_PRODUCT_TAG_LENGTH = 24;

export type TaggedProduct = {
  tags?: readonly string[] | null;
};

function normalizeTag(value: string): string {
  return value.normalize('NFKC').trim().replace(/\\s+/g, ' ');
}

/** Normalize tags, remove duplicates (case-insensitive), and enforce UI limits. */
export function normalizeProductTags(values: readonly unknown[]): string[] {
  const tags: string[] = [];
  const seen = new Set<string>();
  for (const value of values) {
    if (typeof value !== 'string') throw new Error('标签必须是文字');
    const tag = normalizeTag(value);
    if (!tag) continue;
    if (tag.length > MAX_PRODUCT_TAG_LENGTH) {
      throw new Error('每个标签最多 ' + MAX_PRODUCT_TAG_LENGTH + ' 个字符');
    }
    const key = tag.toLocaleLowerCase();
    if (seen.has(key)) continue;
    if (tags.length >= MAX_PRODUCT_TAGS) {
      throw new Error('每个商品最多添加 ' + MAX_PRODUCT_TAGS + ' 个标签');
    }
    seen.add(key);
    tags.push(tag);
  }
  return tags;
}

/** Accept common Chinese and English separators in the tag editor. */
export function parseProductTagsDraft(value: string): string[] {
  return normalizeProductTags(value.split(/[,，、;；\\n\\r]+/));
}

/** Parse persisted JSON and fall back to the legacy single category field. */
export function parseStoredProductTags(value: unknown, legacyCategory?: unknown): string[] {
  let parsed: unknown = [];
  if (typeof value === 'string') {
    try { parsed = JSON.parse(value); } catch { parsed = []; }
  }
  try {
    if (Array.isArray(parsed) && parsed.length) return normalizeProductTags(parsed);
  } catch {
    // Keep malformed legacy data from breaking the product list.
  }
  if (typeof legacyCategory === 'string' && legacyCategory.trim()) {
    try { return normalizeProductTags([legacyCategory]); } catch { return []; }
  }
  return [];
}

export function filterProductsByTag<T extends TaggedProduct>(
  products: readonly T[],
  selectedTag?: string | null
): T[] {
  if (selectedTag === undefined) return [...products];
  if (selectedTag === null) return products.filter(product => !product.tags?.length);
  const key = selectedTag.toLocaleLowerCase();
  return products.filter(product =>
    (product.tags ?? []).some(tag => tag.toLocaleLowerCase() === key)
  );
}

export function getProductTagCounts<T extends TaggedProduct>(
  products: readonly T[]
): Array<{tag: string; count: number}> {
  const counts = new Map<string, {tag: string; count: number}>();
  for (const product of products) {
    const seen = new Set<string>();
    for (const raw of product.tags ?? []) {
      const tag = normalizeTag(raw);
      const key = tag.toLocaleLowerCase();
      if (!tag || seen.has(key)) continue;
      seen.add(key);
      const current = counts.get(key);
      if (current) current.count += 1;
      else counts.set(key, {tag, count: 1});
    }
  }
  return [...counts.values()].sort((a, b) => a.tag.localeCompare(b.tag, 'zh-CN'));
}
