import type {Row,Settings} from '../series/model.ts';
export function validatePictogramRows(input:unknown,num:(v:unknown)=>number):Row[]{
  if(!Array.isArray(input)||!input.length||input.length>24)throw Error('بین ۱ تا ۲۴ دسته لازم است.');
  const rows=input.map((raw,i)=>{if(!raw||typeof raw!=='object')throw Error('ردیف معتبر نیست.');const r=raw as Record<string,unknown>,group=String(r.group??r.name??r.x??'').trim(),value=num(r.value);if(!group||group.length>80||!Number.isFinite(value)||value<0||value>1e12)throw Error(`ردیف ${i+1}: نام و مقدار نامنفی و متناهی لازم است.`);return {x:group,group,value};});
  if(new Set(rows.map(r=>r.group)).size!==rows.length)throw Error('نام دسته‌ها باید یکتا باشد.');if(!rows.some(r=>r.value>0))throw Error('حداقل یک مقدار مثبت لازم است.');return rows;
}
export function pictogramUnit(rows:Row[],s:Settings):number{
  if(!s.pictogramAutoUnit){if(!Number.isFinite(s.pictogramUnit)||s.pictogramUnit<1e-6||s.pictogramUnit>1e12)throw Error('ارزش آیکون باید مثبت و بین یک میلیونیم و یک تریلیون باشد.');return s.pictogramUnit;}
  const wanted=Math.max(1e-6,Math.max(...rows.map(r=>r.value))/50),power=10**Math.floor(Math.log10(wanted)),fraction=wanted/power;return (fraction<=1?1:fraction<=2?2:fraction<=5?5:10)*power;
}
export function pictogramParts(rows:Row[],s:Settings):{unit:number;parts:{row:Row;amount:number;fills:number[]}[]}{
  const unit=pictogramUnit(rows,s),ordered=[...rows];if(s.pictogramSort==='value')ordered.sort((a,b)=>b.value-a.value);if(s.pictogramSort==='name')ordered.sort((a,b)=>a.group.localeCompare(b.group,'fa'));
  let total=0;const parts=ordered.map(row=>{let amount=row.value/unit;const nearest=Math.round(amount);if(nearest>0&&Math.abs(nearest-amount)<1e-9)amount=nearest;const count=Math.ceil(amount);total+=count;if(count>400||total>2000)throw Error('تعداد آیکون‌ها زیاد است؛ ارزش هر آیکون را بیشتر یا حالت خودکار را روشن کنید. حداکثر ۴۰۰ آیکون در هر دسته و ۲۰۰۰ در کل.');return {row,amount,fills:Array.from({length:count},(_,i)=>Math.max(0,Math.min(1,amount-i)))};});return {unit,parts};
}
export function pictogramSamples(alternative=false):Row[]{return (alternative?[['پیاده‌روی',72],['دوچرخه',38],['خودرو',54],['حمل‌ونقل عمومی',91]]:[['آموزش',85],['سلامت',62],['محیط‌زیست',47],['فرهنگ',33]]).map(([group,value])=>({x:String(group),group:String(group),value:Number(value)}));}

