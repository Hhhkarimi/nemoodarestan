export interface SymbolAsset{viewBox:[number,number,number,number];paths:{d:string;transform:string;fillRule:string}[]}
const transformPattern=/^(?:\s*(?:matrix|translate|scale|rotate|skewX|skewY)\(\s*[-+\d.eE,\s]+\)\s*)*$/;
export const symbols:Record<string,{label:string;asset:SymbolAsset}>={
  person:{label:'آدمک',asset:{viewBox:[0,0,24,24],paths:[{d:'M12 1a3 3 0 1 1 0 6 3 3 0 0 1 0-6ZM8 8h8l2 8h-3v7h-3v-7h-1v7H8v-7H5Z',transform:'',fillRule:'nonzero'}]}},
  heart:{label:'قلب',asset:{viewBox:[0,0,24,24],paths:[{d:'M12 22 2 12C-4 4 6-2 12 5 18-2 28 4 22 12Z',transform:'',fillRule:'nonzero'}]}},
  house:{label:'خانه',asset:{viewBox:[0,0,24,24],paths:[{d:'M1 11 12 1l11 10-2 2-1-1v11h-6v-8h-4v8H4V12l-1 1Z',transform:'',fillRule:'nonzero'}]}},
  leaf:{label:'برگ',asset:{viewBox:[0,0,24,24],paths:[{d:'M2 23 5 16C-1 6 8 1 23 1 23 16 17 23 8 18L4 24ZM7 16 19 5 6 14Z',transform:'',fillRule:'evenodd'}]}},
  star:{label:'ستاره',asset:{viewBox:[0,0,24,24],paths:[{d:'m12 1 3.4 7 7.6 1.1-5.5 5.4 1.3 7.5-6.8-3.6L5.2 22l1.3-7.5L1 9.1 8.6 8Z',transform:'',fillRule:'nonzero'}]}},
  circle:{label:'دایره',asset:{viewBox:[0,0,24,24],paths:[{d:'M12 1a11 11 0 1 1 0 22 11 11 0 0 1 0-22Z',transform:'',fillRule:'nonzero'}]}}
};
export function parseSymbol(input:unknown):SymbolAsset{
  if(!input||typeof input!=='object')throw Error('آیکون معتبر نیست.');const a=input as SymbolAsset;
  if(!Array.isArray(a.viewBox)||a.viewBox.length!==4||!a.viewBox.every(v=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=100000)||a.viewBox[2]<=0||a.viewBox[3]<=0||!Array.isArray(a.paths)||!a.paths.length||a.paths.length>64)throw Error('ابعاد یا مسیر آیکون معتبر نیست.');
  const paths=a.paths.map(p=>{if(!p||typeof p.d!=='string'||p.d.length>30000||!p.d.trim()||!/^[\sMmZzLlHhVvCcSsQqTtAa\d.,eE+\-]+$/.test(p.d)||typeof p.transform!=='string'||p.transform.length>1000||!transformPattern.test(p.transform)||!['evenodd','nonzero'].includes(p.fillRule))throw Error('آیکون باید مسیر برداری ساده و معتبر داشته باشد.');return {d:p.d,transform:p.transform,fillRule:p.fillRule};});
  if(JSON.stringify(paths).length>64000)throw Error('آیکون بیش از حد پیچیده است.');return {viewBox:[...a.viewBox],paths};
}
export function parseSymbols(input:unknown):Record<string,SymbolAsset>{const result:Record<string,SymbolAsset>={};if(input&&typeof input==='object'&&!Array.isArray(input))for(const [key,v] of Object.entries(input)){if(!key||key.length>80||['__proto__','constructor','prototype'].includes(key))throw Error('نام دستهٔ آیکون معتبر نیست.');result[key]=parseSymbol(v);}if(Object.keys(result).length>24||JSON.stringify(result).length>240000)throw Error('مجموع آیکون‌ها بیش از حد مجاز است.');return result;}
export function iconChoices(input:string):Record<string,string>{try{const obj:unknown=JSON.parse(input);if(!obj||typeof obj!=='object'||Array.isArray(obj))return {};const result:Record<string,string>={};for(const [k,v] of Object.entries(obj))if(!['__proto__','constructor','prototype'].includes(k)&&k.length<=80&&typeof v==='string'&&(Object.hasOwn(symbols,v)||v==='custom'))result[k]=v;return result;}catch{return {};}}
export async function readSymbol(file:File):Promise<SymbolAsset>{
  if(!/\.svg$/i.test(file.name)||file.size>100000)throw Error('آیکون باید SVG و حداکثر ۱۰۰ کیلوبایت باشد.');const source=await file.text();
  if(/<!DOCTYPE|<!ENTITY/i.test(source))throw Error('این ساختار SVG پشتیبانی نمی‌شود.');const doc=new DOMParser().parseFromString(source,'image/svg+xml'),root=doc.documentElement;
  if(root.localName!=='svg'||doc.querySelector('parsererror'))throw Error('فایل SVG معتبر نیست.');
  const allowed=new Set(['svg','g','path','title','desc']);for(const el of [root,...root.querySelectorAll('*')]){if(!allowed.has(el.localName)||[...el.attributes].some(a=>/^on/i.test(a.name)||/href/i.test(a.name)))throw Error('SVG باید فقط مسیرهای ساده و گروه‌ها را داشته باشد؛ تصویر، متن و ارجاع خارجی پذیرفته نمی‌شود.');}
  const box=(root.getAttribute('viewBox')??'').trim().split(/[\s,]+/).map(Number);if(box.length!==4)throw Error('SVG باید viewBox داشته باشد.');
  const paths=[...root.querySelectorAll('path')].map(el=>{const transforms:string[]=[];let parent:Element|null=el;while(parent){if(parent.getAttribute('transform'))transforms.unshift(parent.getAttribute('transform')!);if(parent===root)break;parent=parent.parentElement;}return {d:el.getAttribute('d')??'',transform:transforms.join(' '),fillRule:el.getAttribute('fill-rule')??'nonzero'};});
  return parseSymbol({viewBox:box,paths});
}
