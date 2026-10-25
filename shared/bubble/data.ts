import {numberValue,validateRows} from '../series/model.ts';
import type {Row} from '../series/model.ts';
export function bubbleMatrix(matrix:unknown[][]):Row[]{
  const lines=matrix.filter(r=>r.some(c=>String(c??'').trim()!==''));if(!lines.length)throw Error('داده خالی است.');
  const norm=(v:unknown):string=>String(v??'').trim().replace(/[\s\u200c_-]/g,'').toLowerCase(),header=lines[0].map(norm);
  const find=(names:string[]):number=>header.findIndex(c=>names.map(norm).includes(c));
  const indices=[find(['نام','name','entity']),find(['گروه','group','category']),find(['دوره','زمان','period','time','year']),find(['x','محورx','مقدارx']),find(['y','محورy','مقدارy']),find(['اندازه','size','population'])];
  const hasHeader=indices[0]>=0||indices[2]>=0;
  if(hasHeader&&[0,2,3,4].some(i=>indices[i]<0))throw Error('ستون‌های نام، دوره، X و Y لازم‌اند؛ گروه و اندازه اختیاری‌اند.');
  return validateRows((hasHeader?lines.slice(1):lines).map(c=>{
    const get=(i:number):unknown=>c[hasHeader?indices[i]:i];return {x:String(get(0)??''),group:String(get(1)??'همه'),axis:String(get(2)??''),value:numberValue(get(3)),second:numberValue(get(4)),size:String(get(5)??'').trim()===''?1:numberValue(get(5))};
  }),'animated-bubble');
}
