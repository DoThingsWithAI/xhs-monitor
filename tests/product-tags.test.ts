import test from 'node:test';
import assert from 'node:assert/strict';
import {
  filterProductsByTag,
  getProductTagCounts,
  normalizeProductTags,
  parseProductTagsDraft,
  parseStoredProductTags
} from '../packages/core/product-tags';

test('normalizes tags, trims whitespace and removes case-insensitive duplicates',()=>{
  assert.deepEqual(normalizeProductTags([' 班主任资料 ','班主任资料','ＡＩ','ai']),['班主任资料','AI']);
});

test('tag editor accepts Chinese punctuation, semicolons and line breaks',()=>{
  assert.deepEqual(parseProductTagsDraft('班主任资料，安全教育;AI\nAI'),['班主任资料','安全教育','AI']);
});

test('tag limits reject too many tags and overlong names',()=>{
  assert.throws(()=>normalizeProductTags(Array.from({length:13},(_,i)=>'标签'+i)),/最多添加/);
  assert.throws(()=>normalizeProductTags(['这是一个超过一百个字符的标签名称这是一个超过一百个字符的标签名称这是一个超过一百个字符的标签名称这是一个超过一百个字符的标签名称这是一个超过一百个字符的标签名称']),/最多 100 个字符/);
  assert.throws(()=>normalizeProductTags([1]),/必须是文字/);
});

test('stored tags fall back to the legacy single category when JSON is missing or empty',()=>{
  assert.deepEqual(parseStoredProductTags(null,'旧分类'),['旧分类']);
  assert.deepEqual(parseStoredProductTags('[]','旧分类'),['旧分类']);
  assert.deepEqual(parseStoredProductTags('["新分类","高销量"]','旧分类'),['新分类','高销量']);
});

test('quick filtering supports all, untagged and one selected tag',()=>{
  const products=[
    {id:'a',tags:['安全教育','班主任资料']},
    {id:'b',tags:['AI工具']},
    {id:'c',tags:[]}
  ];
  assert.deepEqual(filterProductsByTag(products).map(p=>p.id),['a','b','c']);
  assert.deepEqual(filterProductsByTag(products,null).map(p=>p.id),['c']);
  assert.deepEqual(filterProductsByTag(products,'安全教育').map(p=>p.id),['a']);
});

test('tag counts count each product once per tag',()=>{
  const products=[
    {tags:['安全教育','安全教育','班主任资料']},
    {tags:['安全教育']},
    {tags:[]}
  ];
  assert.deepEqual(getProductTagCounts(products),[
    {tag:'安全教育',count:2},
    {tag:'班主任资料',count:1}
  ]);
});
