export type Movement={id:string;date:string;type:string;market:string;party:string;destination:string;variety:string;caliber:string;presentation?:string;kg:number;boxes:number;price:number;net:number;currency:string;concept:string;quantity:number;reference:string;shipment:string;vehicle:string;note:string;example:number;created_by?:string;updated_by?:string;created_at?:string;updated_at?:string;version:number};
export const VARIETIES=['Morado','Colorado','Blanco','Castaño','Chino'];
export const PRESENTATIONS=['Ristra','Bolsa 50 unidades','Caja 5 kg','Caja 10 kg','Bolsa industria 5 kg','Bolsa industria 10 kg','Bolsa industria 20 kg'];
export const CONCEPTS=['Pallets','Cajas','Mallas/bolsas','Flete','Mano de obra','Combustible','Energía','Otros'];
export const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Argentina/Buenos_Aires',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
export const day=(d:Date)=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
export function bounds(period:string,anchor:string,season=false,seasonMonth=11){let d=new Date(anchor+'T12:00:00');let a=new Date(d),b=new Date(d);if(period==='week'){a.setDate(d.getDate()-((d.getDay()+6)%7));b=new Date(a);b.setDate(a.getDate()+6);}else if(period==='month'){a=new Date(d.getFullYear(),d.getMonth(),1);b=new Date(d.getFullYear(),d.getMonth()+1,0);}else{let y=d.getFullYear()-(season&&d.getMonth()+1<seasonMonth?1:0);a=new Date(y,season?seasonMonth-1:0,1);b=new Date(y+1,season?seasonMonth-1:0,0);}return {start:day(a),end:day(b)};}
export function shift(period:string,anchor:string,n:number){let d=new Date(anchor+'T12:00:00');if(period==='week')d.setDate(d.getDate()+7*n);else if(period==='month'){d.setDate(1);d.setMonth(d.getMonth()+n);}else d.setFullYear(d.getFullYear()+n);return day(d);}
export const nf=(n:number,d=0)=>new Intl.NumberFormat('es-AR',{maximumFractionDigits:d}).format(n||0);
export const money=(n:number,c='ARS')=>(c==='USD'?'US$ ':'$ ')+nf(n/100,2);
export const fmtDate=(s:string)=>new Date(s+'T12:00:00').toLocaleDateString('es-AR',{day:'numeric',month:'short'});
