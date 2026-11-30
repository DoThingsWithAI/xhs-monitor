import test from 'node:test';
import assert from 'node:assert/strict';
import {filterProductsByTitle} from '../packages/core/product-search';

const products = [
  {id:'safety',title:'小学班会课件：防溺水安全教育'},
  {id:'ai',title:'AI 工具效率指南'},
  {id:'english',title:'English Learning Cards'},
  {id:'pending',title:null}
];

test('matches a partial Chinese product title without requiring the full name',()=>{
  assert.deepEqual(filterProductsByTitle(products,'防溺水').map(product=>product.id),['safety']);
});

test('matches English titles without case sensitivity',()=>{
  assert.deepEqual(filterProductsByTitle(products,'eNgLiSh').map(product=>product.id),['english']);
});

test('trims the query and normalizes full-width compatibility characters',()=>{
  assert.deepEqual(filterProductsByTitle(products,'  ＡＩ  ').map(product=>product.id),['ai']);
});

test('an empty or whitespace-only query returns all products in their original order',()=>{
  assert.deepEqual(filterProductsByTitle(products,'  ').map(product=>product.id),['safety','ai','english','pending']);
  assert.deepEqual(products.map(product=>product.id),['safety','ai','english','pending']);
});

test('products without a title do not match a non-empty query',()=>{
  assert.deepEqual(filterProductsByTitle(products,'待采集'),[]);
});
