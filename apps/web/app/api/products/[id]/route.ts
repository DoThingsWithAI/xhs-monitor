import {NextRequest,NextResponse} from 'next/server';
import {getAdmin,sameOrigin} from '@/packages/core/auth';
import {db} from '@/packages/db';
import {parseStoredProductImageUrls} from '@/packages/core/product-images';
import {getProductDailySalesTrends} from '@/packages/db/product-trends';
import {getRankingBatches} from '@/packages/db/ranking-batches';
import {normalizeProductTags,parseStoredProductTags} from '@/packages/core/product-tags';
export const runtime='nodejs';export const dynamic='force-dynamic';
export async function GET(req:NextRequest,ctx:{params:Promise<{id:string}>}){
 if(!getAdmin(req))return NextResponse.json({error:'UNAUTHORIZED'},{status:401});
 const {id}=await ctx.params;
 const d=db();
 const p=d.prepare('SELECT * FROM products WHERE id=? AND monitor_status<>?').get(id,'deleted');
 if(!p)return NextResponse.json({error:'NOT_FOUND'},{status:404});
 const observations=d.prepare('SELECT * FROM product_observations WHERE product_id=? ORDER BY observed_at DESC LIMIT 240').all(id);
 const ranking=getRankingBatches(d,req.nextUrl.searchParams.get('date'));
 const dailySalesTrend=getProductDailySalesTrends(d,[id],'xhs-browser',30,ranking.cutoff)[id]??[];
 const {image_urls_json,tags_json,...product}=p as Record<string,unknown>;
 return NextResponse.json({data:{product:{...product,tags:parseStoredProductTags(tags_json,product.category),image_urls:parseStoredProductImageUrls(image_urls_json)},observations,daily_sales_trend:dailySalesTrend}});
}
export async function PATCH(req:NextRequest,ctx:{params:Promise<{id:string}>}){
 if(!getAdmin(req))return NextResponse.json({error:'UNAUTHORIZED'},{status:401});
 if(!sameOrigin(req))return NextResponse.json({error:'BAD_ORIGIN'},{status:403});
 const {id}=await ctx.params;
 let body:any;try{body=await req.json();}catch{return NextResponse.json({error:'INVALID_JSON'},{status:400});}
 if(Object.prototype.hasOwnProperty.call(body,'tags')){
  if(!Array.isArray(body.tags))return NextResponse.json({error:'INVALID_TAGS'},{status:400});
  let tags:string[];
  try{tags=normalizeProductTags(body.tags);}catch(e){return NextResponse.json({error:e instanceof Error?e.message:'INVALID_TAGS'},{status:400});}
  const changed=db().prepare("UPDATE products SET tags_json=?,category=?,updated_at=? WHERE id=? AND monitor_status<>'deleted'")
   .run(JSON.stringify(tags),tags[0]??'',Date.now(),id);
  if(!changed.changes)return NextResponse.json({error:'NOT_FOUND'},{status:404});
  return NextResponse.json({data:{ok:true,tags}});
 }
 if(Object.prototype.hasOwnProperty.call(body,'hot_threshold')){
  const threshold=body.hot_threshold;
  if(!Number.isSafeInteger(threshold)||threshold<0||threshold>1000000)
   return NextResponse.json({error:'INVALID_HOT_THRESHOLD'},{status:400});
  const changed=db().prepare("UPDATE products SET hot_threshold=?,updated_at=? WHERE id=? AND monitor_status<>'deleted'")
   .run(threshold,Date.now(),id);
  if(!changed.changes)return NextResponse.json({error:'NOT_FOUND'},{status:404});
  return NextResponse.json({data:{ok:true,hot_threshold:threshold}});
 }
 const status=body.monitor_status;
 if(!['active','paused','deleted'].includes(status))return NextResponse.json({error:'INVALID_STATUS'},{status:400});
 const result=db().prepare('UPDATE products SET monitor_status=?,updated_at=?,deleted_at=? WHERE id=?')
 .run(status,Date.now(),status==='deleted'?Date.now():null,id);
 if(!result.changes)return NextResponse.json({error:'NOT_FOUND'},{status:404});
 if(status==='deleted'||status==='paused')db().prepare("UPDATE collection_jobs SET status='cancelled' WHERE status IN ('queued','retry_wait') AND binding_id IN (SELECT id FROM product_source_bindings WHERE product_id=?)").run(id);
 return NextResponse.json({data:{ok:true}});
}
