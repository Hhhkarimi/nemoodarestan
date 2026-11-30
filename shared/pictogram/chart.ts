import type {Project} from '../series/model.ts';import type {ChartResult} from '../series/chart.ts';import {colorFor,format} from '../series/model.ts';import {scene,svgNode as node,activate,short,svgTitle} from '../series/svg.ts';import {pictogramParts} from './math.ts';import {symbols,iconChoices} from './icons.ts';import type {SymbolAsset} from './icons.ts';
export function renderPictogram(project:Project,select?:(group:string)=>void):ChartResult{
  const s=project.settings,{svg,text}=scene(project),{parts,unit}=pictogramParts(project.rows,s),columns=Math.min(s.pictogramPanels,parts.length),panelRows=Math.ceil(parts.length/columns),left=55,top=135,gap=38,panelWidth=(s.width-left*2-gap*(columns-1))/columns,bottom=s.height-(s.showLegend?85:40),panelHeight=(bottom-top)/panelRows;
  const iconRows=Math.max(1,...parts.map(p=>Math.ceil(p.fills.length/s.pictogramColumns))),labelHeight=(s.showLabels?s.fontSize+12:0)+(s.showValues?s.valueSize+12:0)+8;
  const size=Math.min(s.pictogramSize,(panelWidth-(s.pictogramColumns-1)*s.pictogramGap)/s.pictogramColumns,(panelHeight-labelHeight-20-(iconRows-1)*s.pictogramGap)/iconRows);
  if(size<8)throw Error('آیکون‌ها در بوم جا نمی‌شوند؛ ارتفاع یا ارزش آیکون را بیشتر، یا تعداد ستون‌های دسته‌ها و نوشته‌ها را کمتر کنید.');
  const quantity=(value:number):string=>value!==0&&Math.abs(value)<10**(-s.decimals)?new Intl.NumberFormat(s.digits==='fa'?'fa-IR':'en-US',{maximumSignificantDigits:3}).format(value):format(project,value);
  const choices=iconChoices(s.pictogramIcons),defs=node('defs');svg.append(defs);
  function mark(asset:SymbolAsset,x:number,y:number,color:string):SVGGElement{const [vx,vy,vw,vh]=asset.viewBox,k=Math.min(size/vw,size/vh),g=node('g',{transform:`translate(${x+(size-vw*k)/2} ${y+(size-vh*k)/2}) scale(${k}) translate(${-vx} ${-vy})`});for(const p of asset.paths)g.append(node('path',{d:p.d,transform:p.transform,'fill-rule':p.fillRule,fill:color,stroke:s.background,'stroke-width':s.strokeWidth,'vector-effect':'non-scaling-stroke'}));return g;}
  parts.forEach((p,i)=>{
    const panelColumn=s.direction==='rtl'?columns-1-i%columns:i%columns,x=left+panelColumn*(panelWidth+gap),y=top+Math.floor(i/columns)*panelHeight,asset=choices[p.row.group]==='custom'&&project.icons?.[p.row.group]?project.icons[p.row.group]:symbols[choices[p.row.group]??s.pictogramIcon]?.asset??symbols.person.asset;
    const g=node('g',{opacity:s.opacity,'data-pictogram-category':p.row.group,'data-icon-count':p.amount}),description=`${p.row.group}؛ ${quantity(p.row.value)} ${s.unit}؛ هر آیکون ${quantity(unit)} ${s.unit}؛ تعداد معادل آیکون ${quantity(p.amount)}`;
    g.append(node('rect',{x,y:y-20,width:panelWidth,height:panelHeight-8,fill:'transparent'}));activate(g,p.row.group,description,()=>select?.(p.row.group));
    const anchor=s.direction==='rtl'?'start':'end',labelX=s.direction==='rtl'?x+panelWidth:x;
    let labelY=y;if(s.showLabels){const title=text(labelX,labelY,short(p.row.group,Math.max(8,Math.floor(panelWidth/(s.fontSize*.6)))),s.fontSize,{'text-anchor':anchor,'font-weight':600});svgTitle(title,p.row.group);g.append(title);labelY+=s.fontSize+12;}
    if(s.showValues)g.append(text(labelX,labelY,`${quantity(p.row.value)} ${s.unit}`,s.valueSize,{'text-anchor':anchor,opacity:.8}));
    const startY=y+labelHeight,count=s.pictogramEmpty?Math.max(s.pictogramColumns,Math.ceil(p.fills.length/s.pictogramColumns)*s.pictogramColumns):p.fills.length;
    for(let j=0;j<count;j++){const col=s.direction==='rtl'?s.pictogramColumns-1-j%s.pictogramColumns:j%s.pictogramColumns,xx=x+(s.direction==='rtl'?panelWidth-s.pictogramColumns*(size+s.pictogramGap)+s.pictogramGap:0)+col*(size+s.pictogramGap),yy=startY+Math.floor(j/s.pictogramColumns)*(size+s.pictogramGap),fill=p.fills[j]??0;
      if(fill<1)g.append(mark(asset,xx,yy,s.pictogramEmptyColor));
      if(fill>0){const painted=mark(asset,xx,yy,colorFor(project,p.row.group));painted.setAttribute('data-fraction',String(fill));if(fill<1){const id=`pictogram-${i}-${j}`,clip=node('clipPath',{id,clipPathUnits:'userSpaceOnUse'});clip.append(node('rect',{x:s.direction==='rtl'?xx+size*(1-fill):xx,y:yy,width:size*fill,height:size}));defs.append(clip);const wrapper=node('g',{'clip-path':`url(#${id})`});wrapper.append(painted);g.append(wrapper);}else g.append(painted);}
    }
    if(s.showGrid)g.append(node('line',{x1:x,x2:x+panelWidth,y1:y+panelHeight-17,y2:y+panelHeight-17,stroke:s.textColor,'stroke-opacity':.1}));svg.append(g);
  });
  if(s.showLegend){svg.append(text(s.width/2,s.height-42,`هر آیکون = ${quantity(unit)} ${s.unit}`,s.legendSize,{'font-weight':600}));if(parts.some(p=>p.amount%1>1e-9))svg.append(text(s.width/2,s.height-18,'بخش رنگی آیکون پایانی، سهم کسری را نشان می‌دهد.',s.legendSize,{opacity:.7}));}
  return {svg,summaries:[{label:'دسته',value:format(project,parts.length)},{label:'ارزش هر آیکون · '+s.unit,value:quantity(unit)},{label:'مجموع · '+s.unit,value:format(project,project.rows.reduce((n,r)=>n+r.value,0))}],note:'ارزش و اندازهٔ آیکون‌ها در همهٔ دسته‌ها یکسان است. مقدارها گرد نمی‌شوند؛ سهم کسری با برش عرضی نمایش داده می‌شود.'};
}



