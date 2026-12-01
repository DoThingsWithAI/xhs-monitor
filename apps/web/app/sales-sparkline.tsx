'use client';
import {buildSalesChart} from '@/packages/core/sales-chart';

export type SalesTrendPoint={
 t:number;
 sales:number;
 sales_raw_text:string|null;
 precision:'exact'|'lower_bound'|'approximate';
};
export type DailySalesTrendPoint={
 date:string;
 sales:number|null;
};

export function SalesSparkline({points}:{points:readonly DailySalesTrendPoint[]}){
 const chart=buildSalesChart(points);
 if(chart.validCount===0)return <div className="sparkline-empty" role="status">
  <strong>暂无可计算的日销量数据</strong>
  <span>需要相邻两天的精确累计销量快照；失败、缺失或近似数据不会按 0 计算</span>
 </div>;
 return <div className="sparkline-wrap">
  <div className="sparkline-caption">
   <strong>每日销量走势</strong>
   <small>最近 {points.length} 个采集日 · 有效 {chart.validCount} 天</small>
  </div>
  <svg className="sales-sparkline" viewBox="0 0 640 166" role="img" aria-label={'每日销量折线图，'+chart.validCount+' 个有效日数据点；纵轴为当日新增销量'}>
   <line x1="60" x2="626" y1="25" y2="25" className="sparkline-guide"/>
   <line x1="60" x2="626" y1="137" y2="137" className="sparkline-guide"/>
   <text x="6" y="29" className="sparkline-axis">{chart.max.toLocaleString('zh-CN')}</text>
   <text x="6" y="141" className="sparkline-axis">{chart.min.toLocaleString('zh-CN')}</text>
   {chart.segments.map((segment,i)=>segment.length>1&&<polyline key={i} points={segment.map(p=>p.x+','+p.y).join(' ')} className="sparkline-line" fill="none" strokeLinejoin="round" strokeLinecap="round"/>)}
   {chart.coords.map((pt,i)=>pt&&<circle key={i} cx={pt.x} cy={pt.y} r={3.5} className="sparkline-dot">
    <title>{points[i].date}　日销量 {points[i].sales?.toLocaleString('zh-CN')}</title>
   </circle>)}
  </svg>
  <div className="sparkline-dates">
   <span>{points[0].date}</span>
   {points.length===1?<span>仅 1 个采集日</span>:<span>{points[points.length-1].date}</span>}
  </div>
 </div>;
}
