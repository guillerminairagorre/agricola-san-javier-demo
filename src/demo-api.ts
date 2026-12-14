// Reemplaza al servidor en la demo: todo queda en el navegador, sin usuarios ni contraseñas.
import {bounds,shift,today,day,CONCEPTS,VARIETIES,PRESENTATIONS,type Movement} from '../lib/domain';

type Store={movements:Movement[];customers:any[];reviews:any[];settings:Record<string,string>};
const KEY='sj-demo-v1';
const ACTOR='Demo';
const fail=(status:number,message:string):never=>{throw Object.assign(new Error(message),{status});};

function exampleMovements():Movement[]{
  const out:Movement[]=[];
  const now=today();
  const monday=new Date(bounds('week',now).start+'T12:00:00');
  for(let k=0;k<60;k++){
    const at=(offset:number)=>{const d=new Date(monday);d.setDate(d.getDate()-7*k+offset);const s=day(d);return s>now?now:s;};
    const n=60-k,w=n%4;
    const base=(type:string,i:number,date:string):Movement=>({id:`ejemplo-${n}-${i}`,date,type,market:'',party:'',destination:'',variety:VARIETIES[n%5],caliber:'5–6',presentation:type==='exit'?'Caja 10 kg':'',kg:0,boxes:0,price:0,net:0,currency:'ARS',concept:'',quantity:0,reference:`E-${n}${i}`,shipment:'',vehicle:'',note:'Dato inventado para la demo',example:1,version:1,created_by:'Ejemplo',updated_by:'Ejemplo',created_at:date+'T12:00:00.000Z',updated_at:date+'T12:00:00.000Z'});
    const kg=18000+(n*823)%8000,national=4200+w*400,ship=`${w===3?'Chile':'Brasil'} #${n}`;
    out.push({...base('entry',0,at(0)),party:['Finca Los Álamos','Finca El Mirador','Finca La Esperanza','Finca Don Pedro'][w],kg:kg+5500,boxes:Math.round((kg+5500)/20),price:82000,net:(kg+5500)*82000});
    out.push({...base('exit',1,at(1)),market:'international',party:['Comprador Brasil A','Comprador Brasil B','Comprador Brasil C','Comprador Chile A'][w],destination:w===3?'Chile':'Brasil',kg,boxes:Math.round(kg/10),price:215,net:kg*215,currency:'USD',shipment:ship,vehicle:`CAM-${n}`});
    out.push({...base('exit',2,at(3)),market:'national',party:['Cliente Neuquén','Cliente Buenos Aires','Cliente Bariloche','Cliente Comodoro'][w],destination:['Neuquén','Buenos Aires','Bariloche','Comodoro Rivadavia'][w],kg:national,boxes:national/10,price:135000,net:national*135000});
    out.push({...base('expense',3,at(0)),party:'Proveedor de pallets',concept:'Pallets',quantity:28,net:38600000,shipment:ship});
    out.push({...base('expense',4,at(1)),party:'Transportista',concept:'Flete',quantity:1,net:87500000,shipment:ship});
    out.push({...base('expense',5,at(4)),party:'Equipo del galpón',concept:'Mano de obra',quantity:1,net:24000000});
  }
  return out;
}
const exampleCustomers=()=>['Neuquén','Buenos Aires','Bariloche','Comodoro Rivadavia'].map((location,i)=>({id:`ejemplo-cliente-${i}`,number:String(i+1).padStart(4,'0'),name:['Cliente Neuquén','Cliente Buenos Aires','Cliente Bariloche','Cliente Comodoro'][i],phone:'',tax_id:'',location,stall:'',note:'Cliente inventado para la demo',example:1}));
const fresh=(withExamples:boolean):Store=>({movements:withExamples?exampleMovements():[],customers:withExamples?exampleCustomers():[],reviews:[],settings:{vat:'21',seasonMonth:'11'}});

let memory:Store|null=null;
function load():Store{
  try{const raw=localStorage.getItem(KEY);if(raw)return JSON.parse(raw);}catch{}
  if(!memory){memory=fresh(true);store(memory);}
  return memory;
}
function store(s:Store){memory=s;try{localStorage.setItem(KEY,JSON.stringify(s));}catch{}}
export function resetDemo(withExamples:boolean){store(fresh(withExamples));}

const GROUP=['date','type','market','currency','destination','party','concept','shipment'] as const;
function aggregate(rows:Movement[]){
  const map=new Map<string,any>();
  for(const r of rows){const key=JSON.stringify(GROUP.map(k=>r[k]));const g=map.get(key)||{...Object.fromEntries(GROUP.map(k=>[k,r[k]])),kg:0,net:0,count:0};g.kg+=r.kg;g.net+=r.net;g.count++;map.set(key,g);}
  return [...map.values()].sort((a,b)=>a.date.localeCompare(b.date));
}
const stockAt=(rows:Movement[],end:string)=>({stock:rows.reduce((n,r)=>r.date>end?n:r.type==='entry'?n+r.kg:r.type==='exit'?n-r.kg:n,0)});

function read(url:string){
  const s=load(),q=new URL(url,location.origin).searchParams,all=s.movements;
  const period=['week','month','year'].includes(q.get('period')||'')?q.get('period')!:'week',anchor=q.get('anchor')||today(),season=q.get('season')==='1',seasonMonth=Number(s.settings.seasonMonth||11);
  const range=bounds(period,anchor,season,seasonMonth),previous=bounds(period,shift(period,anchor,-1),season,seasonMonth),lastYear=bounds(period,shift('year',anchor,-1),season,seasonMonth);
  const within=(r:{start:string;end:string})=>all.filter(m=>m.date>=r.start&&m.date<=r.end);
  if(q.get('action')==='export')return {rows:within(range).sort((a,b)=>a.date.localeCompare(b.date)),range};
  const has=(v:string|undefined,key:string)=>(v||'').toLowerCase().includes((q.get(key)||'').toLowerCase());
  const filtered=all.filter(m=>(!q.get('search')||[m.party,m.destination,m.reference,m.concept,m.shipment].some(v=>has(v,'search')))&&(!q.get('type')||m.type===q.get('type'))&&has(m.destination,'destination')&&has(m.party,'party')&&(!q.get('from')||m.date>=q.get('from')!)&&(!q.get('to')||m.date<=q.get('to')!)).sort((a,b)=>b.date.localeCompare(a.date)||(b.created_at||'').localeCompare(a.created_at||''));
  const offset=Math.max(0,Number(q.get('offset')||0));
  const seasonOf=(d:string)=>Number(d.slice(0,4))-(Number(d.slice(5,7))<seasonMonth?1:0);
  const loads=all.map(m=>({...m,linked:!!m.shipment,shipment:m.shipment?`${m.shipment} · temporada ${seasonOf(m.date)}`:`${m.destination} · ${m.date} · ${m.id.slice(-8)}`}));
  const inRange=(m:{date:string})=>m.date>=range.start&&m.date<=range.end;
  const names=new Set(loads.filter(m=>m.linked&&inRange(m)).map(m=>m.shipment));
  return {
    customers:[...s.customers].sort((a,b)=>a.name.localeCompare(b.name)),
    shipments:aggregate(loads.filter(m=>m.linked?names.has(m.shipment):m.type==='exit'&&inRange(m))),
    priorStock:stockAt(all,previous.end),stock:stockAt(all,range.end),
    user:{email:ACTOR,name:'Versión demo',role:'admin',canManageUsers:false},
    settings:s.settings,range,previous,lastYear,
    current:aggregate(within(range)),prev:aggregate(within(previous)),year:aggregate(within(lastYear)),
    rows:filtered.slice(offset,offset+100),count:filtered.length,reviews:s.reviews,
    options:[...new Map(all.map(m=>[m.party+'|'+m.destination+'|'+m.shipment,{party:m.party,destination:m.destination,shipment:m.shipment}])).values()],
    missing:within(range).filter(m=>m.type==='exit'&&!m.net).length
  };
}

function write(body:any){
  const s=load(),now=new Date().toISOString();
  const closed=(date:string)=>s.reviews.some(r=>r.period==='month'&&r.closed&&r.start===date.slice(0,7)+'-01');
  const unreview=(date:string)=>{const start=bounds('week',date).start;s.reviews=s.reviews.filter(r=>!(r.period==='week'&&r.start===start));};
  if(body.action==='save'){
    const m=body.movement as Movement;
    if(!/^\d{4}-\d{2}-\d{2}$/.test(m.date))fail(400,'Elegí una fecha válida.');
    if(!m.party)fail(400,'Completá el productor, cliente o proveedor.');
    if(m.type!=='expense'&&(!(m.kg>0)||!VARIETIES.includes(m.variety)))fail(400,'Poné los kilos y elegí una variedad.');
    if(m.type==='exit'&&(!m.destination||!PRESENTATIONS.includes(m.presentation||'')))fail(400,'Completá el destino y la presentación.');
    if(m.type==='expense'&&(!CONCEPTS.includes(m.concept)||!m.net))fail(400,'Elegí el concepto y poné el importe sin IVA.');
    const i=s.movements.findIndex(x=>x.id===m.id),old=s.movements[i];
    if(closed(m.date)||(old&&closed(old.date)))fail(409,'Ese mes está cerrado con Andrea. Reabrilo desde Reportes.');
    const row={...m,example:0,created_by:old?.created_by||ACTOR,updated_by:ACTOR,created_at:old?.created_at||now,updated_at:now,version:(old?.version||0)+1};
    if(old){unreview(old.date);s.movements[i]=row;}else s.movements.push(row);
    unreview(row.date);
  }else if(body.action==='delete'){
    const old=s.movements.find(x=>x.id===body.id);
    if(!old)return fail(404,'El movimiento ya no existe.');
    if(closed(old.date))fail(409,'Ese mes está cerrado. Reabrilo antes de borrar.');
    s.movements=s.movements.filter(x=>x.id!==body.id);unreview(old.date);
  }else if(body.action==='customer'){
    const c=body.customer,name=String(c.name||'').trim(),number=String(c.number||'').trim(),tax_id=String(c.tax_id||'').replace(/\D/g,'');
    if(!name||!number)fail(400,'Poné el nombre y el número de cliente.');
    if(tax_id){const d=tax_id.split('').map(Number),v=11-d.slice(0,10).reduce((n,x,i)=>n+x*[5,4,3,2,7,6,5,4,3,2][i],0)%11;if(d.length!==11||(v===11?0:v===10?9:v)!==d[10])fail(400,'Revisá el CUIL/CUIT: debe tener 11 dígitos y un verificador válido.');}
    if(s.customers.some(x=>x.number===number&&x.id!==c.id))fail(409,'Ese número de cliente ya está en uso.');
    const row={...c,id:c.id||crypto.randomUUID(),name,number,tax_id,example:0},i=s.customers.findIndex(x=>x.id===row.id);
    if(i>=0)s.customers[i]=row;else s.customers.push(row);
  }else if(body.action==='review'){
    const start=bounds(body.period,body.start).start,id=`${body.period}-${start}`;
    s.reviews=s.reviews.filter(r=>r.id!==id);
    if(!body.reopen)s.reviews.push({id,period:body.period,start,closed:body.period==='month'?1:0,difference:String(body.difference||''),reviewed_by:ACTOR,reviewed_at:now});
  }else if(body.action==='settings'){
    if(!(body.vat>=0&&body.vat<=100))fail(400,'Revisá el IVA.');
    s.settings={vat:String(body.vat),seasonMonth:String(body.seasonMonth)};
  }else fail(400,'Esta función no está en la demo.');
  store(s);
  return {ok:true};
}
export async function demoApi(body?:unknown,url='/api/gestion'):Promise<any>{return body?write(body):read(url);}
