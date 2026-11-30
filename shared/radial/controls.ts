import {pictogramInfo} from '../pictogram/controls.ts';
import {upSetInfo} from '../upset/controls.ts';
import {bubbleInfo} from '../bubble/controls.ts';
import {roseInfo} from '../rose/controls.ts';
import {calendarInfo} from '../calendar/controls.ts';
import {ternaryInfo} from '../ternary/controls.ts';
import {networkInfo} from '../network/controls.ts';
import {waterfallInfo} from '../waterfall/controls.ts';
import {multiInfo} from '../multivariate/controls.ts';
import type { Kind, Project, Row, Settings } from '../series/model.ts';
import { flatten, hierarchy } from './math.ts';
import { comparisonInfo } from '../comparison/controls.ts';
import { businessInfo } from '../business/controls.ts';
import {motionInfo} from '../motion/controls.ts';
interface Controls {
  field:(label:string,key:keyof Settings,type?:string,extra?:string)=>string;
  choice:(label:string,key:keyof Settings,items:[string,string][])=>string;
  toggle:(label:string,key:keyof Settings)=>string;
}
export function editorInfo(kind:Kind):{noun:string;samples:[string,string];help:string;columns:string[];keys:(keyof Row)[];guide:string}{
  if(kind==='pictogram')return pictogramInfo();
  if(kind==='upset')return upSetInfo();
  if(kind==='animated-bubble')return bubbleInfo();
  if(kind==='rose')return roseInfo();
  if(kind==='calendar-heatmap')return calendarInfo();
  if(kind==='ternary')return ternaryInfo();
  if(kind==='network')return networkInfo();
  if(kind==='waterfall')return waterfallInfo();
  if(kind==='waffle'||kind==='parallel-coordinates')return multiInfo(kind);
  if(kind==='bar-chart-race'||kind==='circle-packing')return motionInfo(kind);
  if(kind==='marimekko'||kind==='dumbbell')return businessInfo(kind);
  if(kind==='bump'||kind==='beeswarm')return comparisonInfo(kind);
  if(kind==='sunburst')return {noun:'بخش',samples:['ترکیب فروش بازارها','سبد هزینهٔ سازمان'],columns:['مسیر','مقدار'],keys:['x','value'],help:'هر ردیف یک برگ است؛ مسیر را با / جدا کنید، مانند داخلی/دیجیتال/اشتراک. جمع شاخه‌ها خودکار است؛ ردیف‌های یک مسیر جمع می‌شوند. JSON درختی با name، children و value نیز پذیرفته می‌شود.',guide:'اندازهٔ زاویهٔ هر بخش متناسب با مقدار آن است. فقط برگ‌ها مقدار دارند. از «نمایش شاخه» به زیرمجموعه بروید؛ مرکز نمودار شما را یک سطح بالا می‌برد. دوبار کلیک روی شاخه نیز آن را باز می‌کند.'};
  if(kind==='spiral-heatmap')return {noun:'خانه',samples:['فعالیت روزانه؛ چرخهٔ ۳۰ روزه','فعالیت روزانه؛ چرخهٔ هفتگی'],columns:['تاریخ','مقدار'],keys:['x','value'],help:'ستون‌ها: تاریخ میلادی (YYYY-MM-DD) و مقدار. ساعت با YYYY-MM-DDTHH:mm پذیرفته می‌شود. نمایش تاریخ می‌تواند شمسی باشد. فاصله‌های بدون داده خاکستری می‌مانند؛ مقدار صفر با نبود داده متفاوت است.',guide:'مسیر از داخل به بیرون، به ترتیب زمان پیش می‌رود. رنگ مقدار را نشان می‌دهد؛ هر دور تعداد ثابتی خانه دارد. تعداد خانهٔ هر دور، واحد زمان و روش تجمیع زمان‌های تکراری قابل تنظیم است. هر دور ۳۰ روز الزاماً یک ماه تقویمی نیست.'};
  return kind==='streamgraph'?{noun:'لایه',samples:['کانال‌های ارتباطی','فروش محصولات'],columns:['دوره','گروه','مقدار'],keys:['x','group','value'],help:'هر ردیف یک مقدار در یک دوره و گروه است. دوره‌ها به ترتیب ورود و با فاصلهٔ یکسان نمایش داده می‌شوند؛ ردیف‌های تکراری جمع می‌شوند.',guide:'مقادیر منفی برای نمودار رودخانه‌ای پذیرفته نمی‌شوند. در مبنای رودخانه‌ای، ضخامت هر لایه معنا دارد و موقعیت عمودی آن مقدار مطلق نیست.'}:{noun:'قله',samples:['زمان پاسخ‌گویی تیم‌ها','مقایسهٔ دوره‌ها'],columns:['گروه','مقدار','وزن'],keys:['group','x','value'],help:'هر ردیف یک مشاهده از یک گروه است. برای فراوانی یا اهمیت متفاوت، وزن را تغییر دهید؛ وزن پیش‌فرض یک است.',guide:'منحنی‌ها برآورد چگالی هستند؛ پهنای بیشتر توزیع را نرم‌تر می‌کند. برای مقایسهٔ ارتفاع قله‌ها، مقیاس مشترک را نگه دارید.'};
}
export function radialControls(project:Project,c:Controls):string{
  const {field,choice,toggle}=c;
  if(project.kind==='sunburst'){
    const branches=flatten(hierarchy(project.rows,'input')).filter(n=>n.children.length&&n.value>0);
    return `<details open><summary>حلقه‌ها و سلسله‌مراتب</summary><div>${choice('نمایش شاخه','focusPath',[['','همهٔ داده‌ها'],...branches.map(n=>[n.path,n.path] as [string,string])])}${choice('ترتیب زیرشاخه‌ها','sunSort',[['input','ترتیب ورود'],['value','مقدار؛ نزولی'],['name','نام؛ الفبایی']])}${field('اندازهٔ فضای مرکزی','innerRadius','range','min="0.08" max="0.45" step="0.01"')}${field('فاصلهٔ حلقه‌ها','ringGap','range','min="0" max="8" step="0.5"')}${field('چرخش نمودار','rotation','range','min="-180" max="180" step="5"')}${choice('جهت نوشتهٔ بخش‌ها','labelMode',[['horizontal','افقی؛ با حذف برچسب‌های جا‌نشده'],['radial','در راستای شعاع'],['none','بدون برچسب']])}${toggle('نمایش مقدار در برچسب‌ها','showValues')}${choice('مقدار کنار نام','valueMode',[['percent','درصد از کل داده‌ها'],['parent','درصد از شاخهٔ والد'],['value','مقدار داده']])}<p class="help">فقط برگ‌ها مقدار می‌گیرند. جمع هر شاخه و سهم آن خودکار محاسبه می‌شود. دوبار کلیک روی یک شاخه برای ورود به آن.</p></div></details>`;
  }
  return `<details open><summary>ساختار مارپیچ</summary><div>${choice('واحد هر خانه','timeUnit',[['hour','ساعت'],['day','روز'],['month','ماه میلادی']])}${field('تعداد خانه در هر دور','slotsPerTurn','number','min="3" max="366" step="1"')}${choice('تجمیع داده در یک زمان','aggregation',[['mean','میانگین'],['sum','مجموع'],['max','بیشترین مقدار']])}${choice('تقویم نمایش تاریخ','calendar',[['persian','هجری شمسی'],['gregory','میلادی']])}${field('اندازهٔ فضای مرکزی','innerRadius','range','min="0.08" max="0.45" step="0.01"')}${field('فاصلهٔ دورها','ringGap','range','min="0" max="8" step="0.5"')}${field('چرخش مارپیچ','rotation','range','min="-180" max="180" step="5"')}${toggle('حرکت ساعت‌گرد','clockwise')}${toggle('مقدار داخل خانه‌های بزرگ','showValues')}<p class="help">هر دور تعداد ثابتی خانه دارد؛ مثلاً ۷ روز برای چرخهٔ هفتگی. ماه‌ها میلادی تجمیع می‌شوند. خانهٔ بدون داده خاکستری است.</p></div></details><details open><summary>مقیاس رنگ</summary><div>${choice('طیف رنگ','heatPalette',[['teal','سبزآبی'],['amber','کهربایی'],['purple','بنفش'],['diverging','آبی تا قرمز'],['custom','دو رنگ دلخواه']])}<div class="field-row">${field('رنگ کمینهٔ دلخواه','lowColor','color')}${field('رنگ بیشینهٔ دلخواه','highColor','color')}</div>${toggle('معکوس کردن طیف','reverseColors')}${toggle('محدودهٔ رنگ خودکار','autoDomain')}<div class="field-row">${field('کمینهٔ دستی رنگ','domainMin','number','min="-1000000000000" max="1000000000000" step="any"')}${field('بیشینهٔ دستی رنگ','domainMax','number','min="-1000000000000" max="1000000000000" step="any"')}</div>${field('رنگ بدون داده','missingColor','color')}<p class="help">کمینه و بیشینهٔ دستی با خاموش کردن محدودهٔ خودکار اعمال می‌شوند. مقادیر بیرون محدوده با رنگ لبه نمایش داده می‌شوند؛ مقدار اصلی در راهنمای خانه حفظ می‌شود.</p></div></details>`;
}
