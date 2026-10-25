import type {Project} from '../series/model.ts';
import type {ChartResult} from '../series/chart.ts';
import {colorFor,format} from '../series/model.ts';
import {scene,svgNode as node,activate,short} from '../series/svg.ts';
import {bubbleTable,bubbleFrame,validateBubbleSettings} from './math.ts';
import {paintBubble} from './runtime.ts';
import type {BubbleView} from './runtime.ts';
export function renderBubble(project:Project,select?:(group:string)=>void):ChartResult{
  const s=project.settings,{svg,text}=scene(project);validateBubbleSettings(project.rows,s);const table=bubbleTable(project.rows),groups=[...new Set(project.rows.map(r=>r.group))],cols=Math.max(1,Math.floor((s.width-100)/180)),legendRows=s.showLegend?Math.ceil(groups.length/cols):0;
  const left=100+s.bubbleRadius,right=s.width-65-s.bubbleRadius,top=155+s.bubbleRadius,bottom=s.height-150-legendRows*(s.legendSize+20)-s.bubbleRadius;
  if(right-left<140||bottom-top<120)throw Error('بوم برای حباب‌ها کوچک است؛ ابعاد را بیشتر یا شعاع و نوشته‌ها را کمتر کنید.');
  const view:BubbleView={left,right,top,bottom,xDomain:table.xDomain,yDomain:table.yDomain,xLog:s.bubbleXScale==='log',yLog:s.bubbleYScale==='log',rtl:s.direction==='rtl',radius:s.bubbleRadius,maxSize:table.maxSize,digits:s.digits,decimals:s.decimals,xLabel:s.bubbleX,yLabel:s.bubbleY,sizeUnit:s.unit,labels:s.showLabels?s.bubbleLabels:'none',fontSize:s.fontSize,showValues:s.showValues,trails:s.bubbleTrails};svg.setAttribute('data-bubble-view',JSON.stringify(view));
  const valueAt=(d:[number,number],t:number,log:boolean):number=>log?10**(Math.log10(d[0])+(Math.log10(d[1])-Math.log10(d[0]))*t):d[0]+(d[1]-d[0])*t;
  for(let i=0;i<=4;i++){const t=i/4,x=s.direction==='rtl'?right-(right-left)*t:left+(right-left)*t,y=bottom-(bottom-top)*t;
    if(s.showGrid)svg.append(node('line',{x1:x,x2:x,y1:top-s.bubbleRadius,y2:bottom+s.bubbleRadius,stroke:s.textColor,'stroke-opacity':.1}),node('line',{x1:left-s.bubbleRadius,x2:right+s.bubbleRadius,y1:y,y2:y,stroke:s.textColor,'stroke-opacity':.1}));
    if(s.showAxes){if(table.xDomain[0]!==table.xDomain[1]||i===2)svg.append(text(table.xDomain[0]===table.xDomain[1]?(left+right)/2:x,bottom+s.bubbleRadius+25,format(project,valueAt(table.xDomain,t,view.xLog)),s.valueSize,{direction:'ltr'}));if(table.yDomain[0]!==table.yDomain[1]||i===2)svg.append(text(left-s.bubbleRadius-12,table.yDomain[0]===table.yDomain[1]?(top+bottom)/2+4:y+4,format(project,valueAt(table.yDomain,t,view.yLog)),s.valueSize,{'text-anchor':'end',direction:'ltr'}));}
  }
  if(s.showAxes)svg.append(text((left+right)/2,bottom+s.bubbleRadius+52,s.bubbleX,s.fontSize),text(left-s.bubbleRadius,top-s.bubbleRadius-23,s.bubbleY,s.fontSize,{'text-anchor':'start'}));
  if(s.bubbleTrails)table.entities.forEach((e,i)=>svg.append(node('path',{'data-bubble-trail':i,fill:'none',stroke:colorFor(project,e.group),'stroke-width':s.lineWidth,'stroke-opacity':.3,'pointer-events':'none'})));
  table.entities.forEach((e,i)=>{const g=node('g',{'data-bubble-index':i,opacity:s.opacity});g.append(node('circle',{fill:colorFor(project,e.group),stroke:s.textColor,'stroke-opacity':.45,'stroke-width':s.strokeWidth}));activate(g,e.group,e.name,()=>select?.(e.group));if(s.showLabels&&s.bubbleLabels!=='none'){g.append(text(0,0,'',s.fontSize,{'data-bubble-label':'','pointer-events':'none'}));if(s.showValues)g.append(text(0,0,'',s.valueSize,{'data-bubble-value':'','pointer-events':'none',direction:'ltr'}));}svg.append(g);});
  svg.append(text(s.width/2,s.height-60-legendRows*(s.legendSize+20),'',s.raceTimeSize,{'data-bubble-time':'','font-weight':700}));
  svg.append(text(s.width/2,s.height-34-legendRows*(s.legendSize+20),'مساحت حباب: اندازه'+(s.unit?' · '+s.unit:''),s.fontSize,{opacity:.7}));
  if(s.showLegend)groups.forEach((group,i)=>{const x=s.width-70-(i%cols)*(s.width-100)/cols,y=s.height-25-(legendRows-1-Math.floor(i/cols))*(s.legendSize+20);const g=node('g');g.append(node('circle',{cx:x,cy:y-4,r:5,fill:colorFor(project,group)}),text(x-12,y,short(group,22),s.legendSize,{'text-anchor':'end'}));activate(g,group,group,()=>select?.(group));svg.append(g);});
  const paint=(position:number):void=>paintBubble(svg,bubbleFrame(table,position),view,table);paint(s.racePosition);svg.addEventListener('race-frame',e=>paint(Number((e as CustomEvent<number>).detail)));
  return {svg,summaries:[{label:'حباب',value:format(project,table.entities.length)},{label:'دوره',value:format(project,table.periods.length)},{label:'بیشترین اندازه · '+s.unit,value:format(project,table.maxSize)}],note:'جای حباب: X و Y؛ مساحت: اندازه. مقیاس‌ها در تمام دوره‌ها ثابت‌اند. دادهٔ غایب صفر فرض نمی‌شود؛ مقدارهای بین دو دوره برآورد خطی‌اند.'};
}
