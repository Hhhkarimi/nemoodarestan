import type {Row,Settings} from '../series/model.ts';
export interface BubbleTable {periods:string[];entities:{name:string;group:string;values:({x:number;y:number;size:number}|null)[]}[];xDomain:[number,number];yDomain:[number,number];maxSize:number}
export interface BubbleFrame {from:string;to:string;fraction:number;points:{name:string;group:string;x:number;y:number;size:number}[]}
export function validateBubbleRows(input:unknown,num:(v:unknown)=>number):Row[]{
  if(!Array.isArray(input)||input.length<2||input.length>5000)throw Error('بین ۲ تا ۵۰۰۰ ردیف و حداقل دو دوره لازم است.');
  const seen=new Set<string>(),groups=new Map<string,string>();
  const rows=input.map((raw,i)=>{
    if(!raw||typeof raw!=='object')throw Error(`ردیف ${i+1} معتبر نیست.`);const r=raw as Record<string,unknown>;
    const x=String(r.name??r.x??'').trim(),group=String(r.group??'همه').trim(),axis=String(r.period??r.time??r.axis??'').trim();
    const value=num(r.name!==undefined&&r.value===undefined?r.x:r.value),second=num(r.y??r.second),size=num(r.size??1);
    if([x,group,axis].some(v=>!v||v.length>80))throw Error(`ردیف ${i+1}: نام، گروه و دوره بین ۱ تا ۸۰ حرف لازم‌اند.`);
    if(![value,second,size].every(v=>Number.isFinite(v)&&Math.abs(v)<=1e12)||size<0)throw Error(`ردیف ${i+1}: X و Y عدد متناهی و اندازه نامنفی لازم است؛ خانهٔ خالی پذیرفته نیست.`);
    const key=JSON.stringify([axis,x]);if(seen.has(key))throw Error('نام هر حباب در یک دوره باید یکتا باشد.');seen.add(key);
    if(groups.has(x)&&groups.get(x)!==group)throw Error('گروه هر حباب باید در تمام دوره‌ها ثابت بماند.');groups.set(x,group);
    return {x,group,axis,value,second,size};
  });
  const periods=new Set(rows.map(r=>r.axis)),categories=new Set(rows.map(r=>r.group));
  if(periods.size<2||periods.size>120)throw Error('بین ۲ تا ۱۲۰ دورهٔ متفاوت لازم است.');
  if(groups.size>100||categories.size>24)throw Error('حداکثر ۱۰۰ حباب و ۲۴ گروه پشتیبانی می‌شود.');return rows;
}
export function validateBubbleSettings(rows:Row[],s:Settings):void{
  if(!s.bubbleX.trim()||!s.bubbleY.trim())throw Error('نام هر دو محور لازم است.');
  if(s.bubbleXScale==='log'&&rows.some(r=>r.value<=0)||s.bubbleYScale==='log'&&rows.some(r=>r.second!<=0))throw Error('مقیاس لگاریتمی فقط مقدارهای مثبت را می‌پذیرد.');
}
export function bubbleTable(rows:Row[]):BubbleTable{
  const periods=[...new Set(rows.map(r=>r.axis!))],names=[...new Set(rows.map(r=>r.x))],lookup=new Map(rows.map(r=>[JSON.stringify([r.axis,r.x]),r]));
  const domain=(values:number[]):[number,number]=>[Math.min(...values),Math.max(...values)];
  return {periods,entities:names.map(name=>({name,group:rows.find(r=>r.x===name)!.group,values:periods.map(p=>{const r=lookup.get(JSON.stringify([p,name]));return r?{x:r.value,y:r.second!,size:r.size??1}:null;})})),xDomain:domain(rows.map(r=>r.value)),yDomain:domain(rows.map(r=>r.second!)),maxSize:Math.max(...rows.map(r=>r.size??1))};
}
// Self-contained: this function is also embedded in standalone animated HTML.
export function bubbleFrame(table:BubbleTable,position:number):BubbleFrame{
  const at=Math.max(0,Math.min(table.periods.length-1,Number.isFinite(position)?position:0)),i=Math.floor(at),j=Math.min(i+1,table.periods.length-1),fraction=at-i;
  const points:BubbleFrame['points']=[];
  for(const e of table.entities){const a=e.values[i],b=e.values[j];if(!a||(fraction>0&&!b))continue;points.push({name:e.name,group:e.group,x:a.x+((b?.x??a.x)-a.x)*fraction,y:a.y+((b?.y??a.y)-a.y)*fraction,size:a.size+((b?.size??a.size)-a.size)*fraction});}
  return {from:table.periods[i],to:table.periods[j],fraction,points};
}
export function bubbleSamples(alternative=false):Row[]{
  const names=alternative?['محصول آوا','محصول باران','محصول ترنج','محصول دنا','محصول رها','محصول مانا']:['کشور آوا','کشور باران','کشور ترنج','کشور دنا','کشور رها','کشور مانا','کشور نوا','کشور هامون','کشور کیان'];
  return Array.from({length:7},(_,t)=>names.map((x,i)=>({x,group:['گروه یک','گروه دو','گروه سه'][i%3],axis:String(1398+t),value:Math.round(1800+650*i+220*t+50*t*i),second:Math.round((48+i*2.7+t*(.7+i*.1))*10)/10,size:12+i*8+t*(1+i*.5)}))).flat();
}
