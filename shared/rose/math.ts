import type {Row} from '../series/model.ts';
export function validateRoseRows(input:unknown,num:(v:unknown)=>number):Row[]{
  if(!Array.isArray(input)||!input.length||input.length>60)throw Error('بین ۱ تا ۶۰ دسته لازم است.');
  const rows=input.map((raw,i)=>{if(!raw||typeof raw!=='object')throw Error('ردیف معتبر نیست.');const r=raw as Record<string,unknown>,group=String(r.group??r.name??r.x??'').trim(),value=num(r.value);if(!group||group.length>80||!Number.isFinite(value)||value<0||value>1e12)throw Error(`ردیف ${i+1}: نام دسته و مقدار نامنفی و متناهی لازم است.`);return {x:group,group,value};});
  if(new Set(rows.map(r=>r.group)).size!==rows.length)throw Error('نام دسته‌ها باید یکتا باشد.');if(!rows.some(r=>r.value>0))throw Error('حداقل یک مقدار مثبت لازم است.');return rows;
}
export function roseSectors(rows:Row[],inner:number,outer:number,rotation=0,clockwise=true,sort='input',gap=2):{row:Row;start:number;end:number;radius:number}[]{
  const ordered=[...rows];if(sort==='value')ordered.sort((a,b)=>b.value-a.value);if(sort==='name')ordered.sort((a,b)=>a.group.localeCompare(b.group,'fa'));
  const max=Math.max(...ordered.map(r=>r.value)),step=2*Math.PI/rows.length,space=Math.min(step*.35,gap*Math.PI/180),sign=clockwise?1:-1;
  return ordered.map((row,i)=>({row,start:rotation*Math.PI/180+sign*(i*step+space/2),end:rotation*Math.PI/180+sign*((i+1)*step-space/2),radius:Math.sqrt(inner*inner+(outer*outer-inner*inner)*row.value/max)}));
}
export function roseSamples(alternative=false):Row[]{const names=alternative?['آموزش','پژوهش','عملیات','فروش','توسعه','پشتیبانی']:['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند'];return names.map((group,i)=>({x:group,group,value:Math.round(35+27*(1+Math.sin(i*.8-1))+i*3)}));}
