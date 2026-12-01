import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSalesChart} from '../packages/core/sales-chart';

test('chart handles empty, zero, one-day, and flat daily sales',()=>{
 assert.deepEqual(buildSalesChart([]),{
  coords:[],segments:[],min:0,max:0,validCount:0
 });
 assert.deepEqual(buildSalesChart([{sales:null},{sales:null}]),{
  coords:[null,null],segments:[],min:0,max:0,validCount:0
 });
 const one=buildSalesChart([{sales:0}]);
 assert.deepEqual(one,{
  coords:[{x:343,y:81}],segments:[[{x:343,y:81}]],min:0,max:0,validCount:1
 });
 const flat=buildSalesChart([{sales:431},{sales:431}]);
 assert.deepEqual(flat.coords,[{x:60,y:81},{x:626,y:81}]);
 assert.equal(flat.min,431);
 assert.equal(flat.max,431);
});

test('chart keeps calendar slots and breaks the line across missing daily values',()=>{
 const chart=buildSalesChart([
  {sales:10},
  {sales:null},
  {sales:30},
  {sales:20}
 ]);
 assert.deepEqual(chart.coords,[
  {x:60,y:137},
  null,
  {x:437,y:25},
  {x:626,y:81}
 ]);
 assert.deepEqual(chart.segments,[
  [{x:60,y:137}],
  [{x:437,y:25},{x:626,y:81}]
 ]);
 assert.equal(chart.min,10);
 assert.equal(chart.max,30);
 assert.equal(chart.validCount,3);
});
