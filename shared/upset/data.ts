import {validateRows,numberValue} from '../series/model.ts';
import type {Row} from '../series/model.ts';
const norm=(v:unknown):string=>String(v??'').trim().replace(/^\uFEFF/,'').replace(/[\s\u200c_-]/g,'').toLowerCase();
export function upSetMatrix(matrix:unknown[][]):Row[]{
  const lines=matrix.filter(r=>r.some(c=>String(c??'').trim()!==''));if(!lines.length)throw Error('داده خالی است.');const h=lines[0].map(norm),find=(names:string[]):number=>h.findIndex(v=>names.map(norm).includes(v));
  const combo=find(['مجموعه‌ها','ترکیب','اشتراک','sets','combination','intersection']),count=find(['تعداد','مقدار','وزن','count','value','weight']),id=find(['شناسه','نام','id','name','item']);
  if(combo>=0){if(count<0)throw Error('ستون تعداد یا count لازم است.');return validateRows(lines.slice(1).map(r=>({x:r[combo],value:numberValue(r[count])})),'upset');}
  const columns=lines[0].map((v,i)=>({name:String(v??'').trim(),i})).filter(c=>c.i!==count&&c.i!==id);
  if(columns.length<2||columns.length>12||columns.some(c=>!c.name)||new Set(columns.map(c=>norm(c.name))).size!==columns.length)throw Error('جدول عضویت باید ۲ تا ۱۲ ستون مجموعه با نام یکتا داشته باشد.');
  const seen=new Set<string>(),flag=(v:unknown):boolean=>{const n=norm(v);if(['1','۱','١','true','yes','بله'].includes(n))return true;if(['0','۰','٠','false','no','خیر'].includes(n))return false;throw Error('عضویت باید صفر یا یک باشد؛ خانهٔ خالی پذیرفته نیست.');};
  return validateRows(lines.slice(1).map(r=>{if(id>=0){const key=String(r[id]??'').trim();if(!key||seen.has(key))throw Error('شناسهٔ هر مورد باید غیرخالی و یکتا باشد.');seen.add(key);}return {sets:columns.filter(c=>flag(r[c.i])).map(c=>c.name),value:count>=0?numberValue(r[count]):1};}),'upset');
}
