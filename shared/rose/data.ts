import {validateRows,numberValue} from '../series/model.ts';
import type {Row} from '../series/model.ts';
export function roseMatrix(matrix:unknown[][]):Row[]{
  const lines=matrix.filter(r=>r.some(c=>String(c??'').trim()!==''));if(!lines.length)throw Error('فایل داده خالی است.');
  const norm=(v:unknown):string=>String(v??'').trim().replace(/^\uFEFF/,'').replace(/[\s\u200c_-]/g,'').toLowerCase(),h=lines[0].map(norm);
  const gi=h.findIndex(v=>['گروه','نام','دسته','group','name','category'].includes(v)),vi=h.findIndex(v=>['مقدار','value','amount'].includes(v)),header=gi>=0;
  if(header&&vi<0)throw Error('ستون مقدار لازم است.');return validateRows((header?lines.slice(1):lines).map(r=>({group:String(r[header?gi:0]??''),value:numberValue(r[header?vi:1])})),'rose');
}
