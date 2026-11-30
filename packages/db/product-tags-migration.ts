import type Database from 'better-sqlite3';
import {normalizeProductTags} from '../core/product-tags';

/** Add multi-tag storage and migrate each existing single category to its first tag. */
export function migrateProductTagsColumn(d: Database.Database): void {
  d.transaction(() => {
    const existing = new Set(
      (d.pragma('table_info(products)') as Array<{name: string}>).map(row => row.name)
    );
    if (!existing.has('tags_json')) {
      d.exec("ALTER TABLE products ADD COLUMN tags_json TEXT NOT NULL DEFAULT '[]'");
    }

    const rows = d.prepare('SELECT id,category,tags_json FROM products')
      .all() as Array<{id: string; category: string | null; tags_json: string | null}>;
    const update = d.prepare('UPDATE products SET tags_json=?,category=? WHERE id=?');
    for (const row of rows) {
      let stored: unknown = [];
      try { stored = JSON.parse(row.tags_json || '[]'); } catch { stored = []; }
      let tags: string[] = [];
      try {
        tags = Array.isArray(stored) && stored.length
          ? normalizeProductTags(stored)
          : normalizeProductTags(row.category ? [row.category] : []);
      } catch {
        tags = normalizeProductTags(row.category ? [row.category] : []);
      }
      const category = tags[0] ?? '';
      const serialized = JSON.stringify(tags);
      if (row.tags_json !== serialized || (row.category ?? '') !== category) {
        update.run(serialized, category, row.id);
      }
    }
  }).immediate();
}
