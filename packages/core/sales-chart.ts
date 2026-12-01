/** Coordinates for a daily-sales chart; null values create visible gaps, never zeroes. */
export type DailySalesChartValue={sales:number|null};
export type ChartCoordinate={x:number;y:number};
export type SalesChart={
 coords:(ChartCoordinate|null)[];
 segments:ChartCoordinate[][];
 min:number;
 max:number;
 validCount:number;
};
export function buildSalesChart(points:readonly DailySalesChartValue[]):SalesChart{
 const values=points.map(point=>point.sales!==null&&Number.isFinite(point.sales)?point.sales:null);
 const finite=values.filter((value):value is number=>value!==null);
 if(finite.length===0){
  return {coords:values.map(()=>null),segments:[],min:0,max:0,validCount:0};
 }
 const min=Math.min(...finite),max=Math.max(...finite);
 const coords=values.map((value,index)=>{
  if(value===null)return null;
  const x=Math.round(60+(points.length===1?0.5:index/(points.length-1))*566);
  const y=Math.round(max===min?81:137-((value-min)/(max-min))*112);
  return {x,y};
 });
 const segments:ChartCoordinate[][]=[];
 let current:ChartCoordinate[]=[];
 for(const point of coords){
  if(point)current.push(point);
  else if(current.length){segments.push(current);current=[];}
 }
 if(current.length)segments.push(current);
 return {coords,segments,min,max,validCount:finite.length};
}
