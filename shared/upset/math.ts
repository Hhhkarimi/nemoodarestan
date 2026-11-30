import type {Row,Settings} from '../series/model.ts';
export const noSets='هیچ‌کدام';
export function members(input:unknown):string[]{
  const values=Array.isArray(input)?input:String(input??'').trim()===noSets?[]:String(input??'').split('|');
  const names=values.map(v=>String(v).trim());if(names.some(n=>!n||n.length>80||n.includes('|')||n===noSets))throw Error('نام مجموعه‌ها را با | جدا کنید؛ برای بیرون همهٔ مجموعه‌ها «هیچ‌کدام» بنویسید.');if(new Set(names).size!==names.length)throw Error('در یک ترکیب، نام مجموعه نباید تکرار شود.');return names;
}
export function validateUpSetRows(input:unknown,num:(v:unknown)=>number):Row[]{
  if(!Array.isArray(input)||!input.length||input.length>1000)throw Error('بین ۱ تا ۱۰۰۰ ترکیب داده لازم است.');
  const rows=input.map((raw,i)=>{if(!raw||typeof raw!=='object')throw Error('ردیف معتبر نیست.');const r=raw as Record<string,unknown>,names=members(r.sets??r.x),value=num(r.count??r.value);if(!Number.isFinite(value)||value<0||value>1e12)throw Error(`ردیف ${i+1}: تعداد نامنفی و متناهی لازم است؛ مقدار خالی صفر نیست.`);return {x:names.length?names.join(' | '):noSets,group:'اشتراک',value};});
  const sets=new Set(rows.flatMap(r=>members(r.x)));if(sets.size<2||sets.size>12)throw Error('بین ۲ تا ۱۲ مجموعهٔ متفاوت لازم است.');if(!rows.some(r=>r.value>0))throw Error('حداقل یک تعداد مثبت لازم است.');return rows;
}
export function upSetSets(rows:Row[]):string[]{return [...new Set(rows.flatMap(r=>members(r.x)))];}
export function upSetScale(peak:number):{max:number;ticks:number[]}{
  const value=peak>0?peak:1,raw=value/4,power=10**Math.floor(Math.log10(raw)),fraction=raw/power,step=([1,2,2.5,5,10].find(v=>v>=fraction)??10)*power,max=Number((Math.ceil(value/step)*step).toPrecision(12));
  return {max,ticks:Array.from({length:Math.round(max/step)+1},(_,i)=>Number((i*step).toPrecision(12)))};
}
export interface Intersection{key:string;members:string[];value:number;degree:number;index:number}
export function upSetTable(rows:Row[],s:Settings):{sets:string[];totals:Map<string,number>;all:Intersection[];visible:Intersection[];total:number;omitted:number}{
  if(s.upsetMinDegree>s.upsetMaxDegree)throw Error('کمینهٔ تعداد مجموعه‌ها باید از بیشینه بیشتر نباشد.');
  const inputSets=upSetSets(rows),totals=new Map(inputSets.map(n=>[n,0])),lookup=new Map<string,Intersection>();let total=0;
  rows.forEach((r,index)=>{const names=members(r.x),sorted=[...names].sort((a,b)=>inputSets.indexOf(a)-inputSets.indexOf(b)),key=JSON.stringify(sorted);total+=r.value;for(const n of names)totals.set(n,totals.get(n)!+r.value);const previous=lookup.get(key);if(previous)previous.value+=r.value;else lookup.set(key,{key,members:sorted,value:r.value,degree:names.length,index});});
  const all=[...lookup.values()],sets=[...inputSets];if(s.upsetSetSort==='size')sets.sort((a,b)=>totals.get(b)!-totals.get(a)!);if(s.upsetSetSort==='name')sets.sort((a,b)=>a.localeCompare(b,'fa'));
  const eligible=all.filter(r=>r.value>=s.upsetMinSize&&r.degree>=s.upsetMinDegree&&r.degree<=s.upsetMaxDegree&&(s.upsetShowEmpty||r.degree>0));if(s.upsetSort==='size')eligible.sort((a,b)=>b.value-a.value||a.index-b.index);if(s.upsetSort==='degree')eligible.sort((a,b)=>b.degree-a.degree||b.value-a.value||a.index-b.index);
  const visible=eligible.slice(0,s.upsetTopN);return {sets,totals,all,visible,total,omitted:all.length-visible.length};
}
export function upSetSamples(alternative=false):Row[]{const sets=alternative?['ریاضی','برنامه‌نویسی','طراحی','تحلیل داده']:['اینستاگرام','تلگرام','یوتیوب','لینکدین'];return [[0],[1],[2],[3],[0,1],[0,2],[1,2],[0,1,2],[0,3],[1,3],[0,1,3],[0,1,2,3],[]].map((indices,i)=>({x:indices.length?indices.map(j=>sets[j]).join(' | '):noSets,group:'اشتراک',value:[110,85,68,42,135,64,56,92,35,28,45,22,53][i]}));}

