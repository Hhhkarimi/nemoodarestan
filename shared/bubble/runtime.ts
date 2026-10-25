import type {BubbleFrame,BubbleTable} from './math.ts';
export interface BubbleView{left:number;right:number;top:number;bottom:number;xDomain:[number,number];yDomain:[number,number];xLog:boolean;yLog:boolean;rtl:boolean;radius:number;maxSize:number;digits:string;decimals:number;xLabel:string;yLabel:string;sizeUnit:string;labels:string;fontSize:number;showValues:boolean;trails:boolean}
// Keep all helpers local: HTML export embeds this function without module imports.
export function paintBubble(svg:SVGSVGElement,frame:BubbleFrame,view:BubbleView,table:BubbleTable):void{
  const scale=(v:number,domain:[number,number],a:number,b:number,log:boolean):number=>{const f=(n:number):number=>log?Math.log10(n):n,lo=f(domain[0]),hi=f(domain[1]);return hi===lo?(a+b)/2:a+(f(v)-lo)/(hi-lo)*(b-a);};
  const px=(v:number):number=>scale(v,view.xDomain,view.rtl?view.right:view.left,view.rtl?view.left:view.right,view.xLog),py=(v:number):number=>scale(v,view.yDomain,view.bottom,view.top,view.yLog);
  const fmt=(v:number):string=>new Intl.NumberFormat(view.digits==='fa'?'fa-IR':'en-US',{maximumFractionDigits:view.decimals}).format(v),boxes:{x:number;y:number;w:number;h:number}[]=[];
  const points=new Map(frame.points.map(p=>[p.name,p]));
  svg.querySelectorAll<SVGGElement>('[data-bubble-index]').forEach(el=>{
    const index=Number(el.getAttribute('data-bubble-index')),entity=table.entities[index],p=points.get(entity.name),circle=el.querySelector('circle')!,label=el.querySelector<SVGTextElement>('[data-bubble-label]'),value=el.querySelector<SVGTextElement>('[data-bubble-value]');
    const trail=svg.querySelector<SVGPathElement>(`[data-bubble-trail="${index}"]`);if(trail){let d='',open=false;for(let i=0;i<=table.periods.indexOf(frame.from);i++){const v=entity.values[i];if(!v){open=false;continue;}d+=(open?'L':'M')+px(v.x)+' '+py(v.y);open=true;}if(frame.fraction>0&&open&&p)d+='L'+px(p.x)+' '+py(p.y);trail.setAttribute('d',d);}
    el.setAttribute('display',p?'inline':'none');el.setAttribute('tabindex',p?'0':'-1');if(!p)return;
    const x=px(p.x),y=py(p.y),r=view.radius*Math.sqrt(p.size/(view.maxSize||1));circle.setAttribute('cx',String(x));circle.setAttribute('cy',String(y));circle.setAttribute('r',String(r));
    el.setAttribute('data-x',String(p.x));el.setAttribute('data-y',String(p.y));el.setAttribute('data-size',String(p.size));
    const description=`${p.name}؛ ${p.group}؛ ${view.xLabel}: ${fmt(p.x)}؛ ${view.yLabel}: ${fmt(p.y)}؛ اندازه: ${fmt(p.size)} ${view.sizeUnit}؛ ${frame.fraction===0?frame.from:frame.from+' تا '+frame.to+'؛ برآورد بین دو دوره'}`;
    el.setAttribute('aria-label',description);const title=el.querySelector('title');if(title)title.textContent=description;
    if(label){const name=p.name.length>24?p.name.slice(0,23)+'…':p.name,width=name.length*view.fontSize*.6,yy=y-r-9-(value?view.fontSize+3:0),box={x:x-width/2,y:yy-view.fontSize,w:width,h:view.fontSize+(value?view.fontSize:0)+8};
      const visible=view.labels==='all'||view.labels==='auto'&&box.y>view.top-35&&box.x>10&&box.x+box.w<view.right+45&&!boxes.some(b=>box.x<b.x+b.w&&box.x+box.w>b.x&&box.y<b.y+b.h&&box.y+box.h>b.y);
      label.setAttribute('display',visible?'inline':'none');label.setAttribute('x',String(x));label.setAttribute('y',String(yy));label.textContent=name;
      if(value){value.setAttribute('display',visible?'inline':'none');value.setAttribute('x',String(x));value.setAttribute('y',String(yy+view.fontSize+3));value.textContent=fmt(p.x)+' · '+fmt(p.y);}if(visible)boxes.push(box);
    }
  });
  const time=svg.querySelector('[data-bubble-time]');if(time){const local=(v:string):string=>view.digits==='fa'?v.replace(/\d/g,c=>'۰۱۲۳۴۵۶۷۸۹'[Number(c)]):v;time.textContent=local(frame.from)+(frame.fraction>0?' ← '+local(frame.to):'');}
}
