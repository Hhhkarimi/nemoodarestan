import type {Project} from '../series/model.ts';
import {bubbleTable,bubbleFrame} from './math.ts';
import {paintBubble} from './runtime.ts';
import type {BubbleView} from './runtime.ts';
import {raceVideo} from '../motion/export.ts';
const escape=(s:string):string=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const safeJSON=(v:unknown):string=>JSON.stringify(v).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026');
function readView(content:string):BubbleView{const doc=new DOMParser().parseFromString(content,'image/svg+xml'),view=JSON.parse(doc.documentElement.getAttribute('data-bubble-view')??'null') as BubbleView|null;if(!view||doc.querySelector('parsererror'))throw Error('نمودار برای خروجی متحرک آماده نیست.');return view;}
export function bubbleHTML(content:string,project:Project,view:BubbleView=readView(content)):string{
  const s=project.settings,table=bubbleTable(project.rows);
  return `<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(s.title)}</title><style>body{margin:0;background:${s.background};color:${s.textColor};font-family:Vazirmatn,Tahoma,sans-serif}svg{display:block;width:100%;height:auto}nav{display:flex;gap:12px;align-items:center;padding:16px}button{font:inherit;min-height:44px;padding:8px 16px;border:1px solid #a9bdb5;border-radius:4px;background:transparent;color:inherit;cursor:pointer}input{flex:1;min-width:40px}button:focus-visible,input:focus-visible{outline:2px solid #168879;outline-offset:3px}p{text-align:center;font-size:12px}</style>${content}<nav aria-label="کنترل زمان نمودار"><button id="play" aria-pressed="false">پخش</button><button id="reset">از ابتدا</button><input id="seek" type="range" min="0" max="${table.periods.length-1}" step="0.01" value="${s.racePosition}" aria-label="زمان نمودار"></nav><p>مقدارهای بین دوره‌ها برآورد خطی‌اند؛ مقیاس‌ها ثابت‌اند · ساخته‌شده با نمودارستان</p><script>
const frame=${bubbleFrame.toString()},paint=${paintBubble.toString()},table=${safeJSON(table)},view=${safeJSON(view)},config=${safeJSON({duration:s.raceDuration,loop:s.raceLoop,position:s.racePosition})};
const svg=document.querySelector('svg'),seek=document.querySelector('#seek'),button=document.querySelector('#play');let position=config.position,running=false,last=0,raf=0;
function show(){const f=frame(table,position);paint(svg,f,view,table);seek.value=String(position);seek.setAttribute('aria-valuetext',f.fraction===0?f.from:f.from+' تا '+f.to);}
function pause(){running=false;cancelAnimationFrame(raf);button.textContent='پخش';button.setAttribute('aria-pressed','false');}
function tick(now){if(!running)return;position+=(now-last)/(config.duration*1000);last=now;if(position>=table.periods.length-1){position=table.periods.length-1;show();if(config.loop)position=0;else{pause();return;}}show();raf=requestAnimationFrame(tick);}
button.onclick=()=>{if(running){pause();return;}if(position>=table.periods.length-1)position=0;running=true;last=performance.now();button.textContent='توقف';button.setAttribute('aria-pressed','true');raf=requestAnimationFrame(tick);};seek.oninput=()=>{pause();position=Number(seek.value);show();};document.querySelector('#reset').onclick=()=>{pause();position=0;show();};document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});show();
</script></html>`;
}
export const bubbleVideo=raceVideo;
