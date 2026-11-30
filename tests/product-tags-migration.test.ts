import test from 'node:test';
import assert from 'node:assert/strict';
import Database from 'better-sqlite3';
import {migrateProductTagsColumn} from '../packages/db/product-tags-migration';

test('product tag migration preserves old categories and is idempotent',()=>{
  const d=new Database(':memory:');
  try {
    d.exec("CREATE TABLE products (id TEXT PRIMARY KEY, category TEXT DEFAULT ''); INSERT INTO products (id,category) VALUES ('legacy','班主任资料'),('empty','');");
    migrateProductTagsColumn(d);
    migrateProductTagsColumn(d);
    const columns=(d.pragma('table_info(products)') as Array<{name:string}>).map(row=>row.name);
    assert.ok(columns.includes('tags_json'));
    assert.deepEqual(d.prepare('SELECT id,tags_json,category FROM products ORDER BY id').all(),[
      {id:'empty',tags_json:'[]',category:''},
      {id:'legacy',tags_json:'["班主任资料"]',category:'班主任资料'}
    ]);
    d.prepare('UPDATE products SET tags_json=?,category=? WHERE id=?').run(JSON.stringify(['安全教育','AI工具']),'安全教育','legacy');
    migrateProductTagsColumn(d);
    const saved=d.prepare('SELECT tags_json,category FROM products WHERE id=?').get('legacy') as {tags_json:string;category:string};
    assert.equal(saved.tags_json,'["安全教育","AI工具"]');
    assert.equal(saved.category,'安全教育');
  } finally {
    d.close();
  }
});
