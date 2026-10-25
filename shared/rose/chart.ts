import {arc} from 'd3-shape';
import type {Project} from '../series/model.ts';
import type {ChartResult} from '../series/chart.ts';
import {colorFor,format} from '../series/model.ts';
import {scene,svgNode as node,activate,short,svgTitle} from '../series/svg.ts';
import {roseSectors} from './math.ts';
export function renderRose(project:Project,select?:(group:string)=>void):ChartResult{
  const s=project.settings,{svg,text}=scene(project),rows=project.rows,cols=Math.max(1,Math.floor((s.width-90)/175)),legendRows=s.showLegend?Math.ceil(rows.length/cols):0,legendTop=s.height-30-legendRows*(s.legendSize+20),top=130,bottom=legendTop-50,cx=s.width/2,cy=(top+bottom)/2;
  const outside=s.showLabels&&s.roseLabels==='outside',radius=Math.min(s.width/2-(outside?170:70),(bottom-top)/2-(outside?20:0)),inner=radius*s.innerRadius;
  if(radius<85)throw Error('بوم برای گلبرگ‌ها کوچک است؛ ارتفاع را بیشتر یا راهنمای رنگ را خاموش کنید.');
  const sectors=roseSectors(rows,inner,radius,s.rotation,s.clockwise,s.roseSort,s.roseGap),max=Math.max(...rows.map(r=>r.value)),total=rows.reduce((n,r)=>n+r.value,0);
  if(s.showGrid||s.showAxes)for(let i=1;i<=4;i++){const value=max*i/4,r=Math.sqrt(inner*inner+(radius*radius-inner*inner)*i/4);if(s.showGrid)svg.append(node('circle',{cx,cy,r,fill:'none',stroke:s.textColor,'stroke-opacity':.15,'stroke-dasharray':'3 4'}));if(s.showAxes)svg.append(text(cx+5,cy-r-4,format(project,value),s.valueSize,{'text-anchor':'start',opacity:.7}));}
  const labelBoxes:{y:number;side:number}[]=[];let omitted=0;
  for(const sector of sectors){const{row,start,end,radius:r}=sector,a=(start+end)/2,d=arc().innerRadius(inner).outerRadius(r).startAngle(start).endAngle(end)({innerRadius:inner,outerRadius:r,startAngle:start,endAngle:end}),g=node('g',{transform:`translate(${cx},${cy})`,opacity:s.opacity,'data-value':row.value,'data-radius':r});
    g.append(node('path',{d:d??'',fill:colorFor(project,row.group),stroke:s.background,'stroke-width':s.strokeWidth}));activate(g,row.group,`${row.group}؛ ${format(project,row.value)} ${s.unit}؛ ${format(project,row.value/total*100)}٪`,()=>select?.(row.group));svg.append(g);
    if(!s.showLabels||s.roseLabels==='none'||row.value===0)continue;
    const side=Math.sin(a)>=0?1:-1,label=short(row.group,22),value=s.valueMode==='percent'?format(project,row.value/total*100)+'٪':format(project,row.value),width=Math.max(label.length*s.fontSize*.6,value.length*s.valueSize*.6),rr=outside?radius+20:(inner+r)/2,x=cx+Math.sin(a)*rr,y=cy-Math.cos(a)*rr;
    if(outside){if(labelBoxes.some(b=>b.side===side&&Math.abs(b.y-y)<s.fontSize+(s.showValues?s.valueSize:0)+13)){omitted++;continue;}labelBoxes.push({y,side});svg.append(node('path',{d:`M${cx+Math.sin(a)*r} ${cy-Math.cos(a)*r}L${x} ${y}h${side*8}`,fill:'none',stroke:colorFor(project,row.group),'stroke-width':1}));}
    else if(r-inner<s.fontSize+(s.showValues?s.valueSize+5:0)+8||Math.abs(end-start)*rr<width+8){omitted++;continue;}
    const attrs={'text-anchor':outside?(side>0?'start':'end'):'middle','pointer-events':'none'};const labelNode=text(x+(outside?side*13:0),y,label,s.fontSize,attrs);svgTitle(labelNode,row.group);svg.append(labelNode);if(s.showValues)svg.append(text(x+(outside?side*13:0),y+s.valueSize+6,value,s.valueSize,attrs));
  }
  if(s.showLegend)rows.forEach((row,i)=>{const x=s.width-55-(i%cols)*(s.width-90)/cols,y=legendTop+Math.floor(i/cols)*(s.legendSize+20)+15,g=node('g');g.append(node('rect',{x:x-9,y:y-9,width:9,height:9,rx:2,fill:colorFor(project,row.group)}),text(x-17,y,short(row.group,20),s.legendSize,{'text-anchor':'end'}));activate(g,row.group,`${row.group}؛ ${format(project,row.value)} ${s.unit}`,()=>select?.(row.group));svg.append(g);});
  return {svg,summaries:[{label:'دسته',value:format(project,rows.length)},{label:'مجموع · '+s.unit,value:format(project,total)},{label:'بیشترین مقدار',value:format(project,max)}],note:`زاویهٔ گلبرگ‌ها برابر است؛ مساحت رنگی با مقدار تناسب دارد. دایره‌های راهنما مقدار را نشان می‌دهند.${omitted?' '+format(project,omitted)+' برچسب برای جلوگیری از تداخل پنهان است؛ جزئیات در راهنما و انتخاب گلبرگ باقی می‌ماند.':''}`};
}
