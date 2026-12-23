/* Búfalos Pro · Vibras Positivas HM */
{
const RAW='https://raw.githubusercontent.com/haroldco45/bufalos-pro/main/';
const $=(q,e=document)=>e.querySelector(q), $$=(q,e=document)=>[...e.querySelectorAll(q)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let idi='es';try{idi=localStorage.getItem('bp-idioma')||'es'}catch{}
const L=(es,en)=>idi==='en'?en:es, T=a=>Array.isArray(a)?a[idi==='en'?1:0]:a;
const num=(n,d=0)=>Number(n||0).toLocaleString(idi==='en'?'en-US':'es-CO',{maximumFractionDigits:d});
const pesos=n=>(n<0?'-':'')+'$'+num(Math.abs(n));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);

/* ---------- Fechas (hora de Colombia) ---------- */
const hoy=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'America/Bogota'});
const dn=f=>Math.round(Date.parse(f+'T00:00:00Z')/864e5);
const mas=(f,d)=>new Date((dn(f)+d)*864e5).toISOString().slice(0,10);
const dif=(a,b)=>dn(b)-dn(a);
const ff=f=>f?new Date(f+'T00:00:00Z').toLocaleDateString(idi==='en'?'en-GB':'es-CO',{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'}):'';
const meses=a=>a.nac?dif(a.nac,hoy())/30.44:null;
const edad=a=>{const m=meses(a);if(m==null)return L('edad sin anotar','age not recorded');if(m<1){const d=Math.max(0,Math.round(m*30.44));return d+' '+L(d===1?'día':'días',d===1?'day':'days')}if(m<24)return Math.floor(m)+' '+L(Math.floor(m)===1?'mes':'meses','mo');return num(m/12,1)+' '+L('años','yr')};

/* ---------- Datos: IndexedDB, con respaldo en localStorage ---------- */
const VACIO=()=>({v:1,finca:'',cfg:{gest:310,litro:3600,kilo:9000},an:[],leche:[],cuentas:[]});
let db=VACIO(), idb=null;
const abrir=()=>new Promise(r=>{try{const q=indexedDB.open('bufalos-pro',1);q.onupgradeneeded=()=>q.result.createObjectStore('kv');q.onsuccess=()=>r(q.result);q.onerror=()=>r(null)}catch{r(null)}});
const leer=()=>new Promise(r=>{const ls=()=>{try{r(JSON.parse(localStorage.getItem('bp-datos')))}catch{r(null)}};if(!idb)return ls();const q=idb.transaction('kv').objectStore('kv').get('db');q.onsuccess=()=>q.result?r(q.result):ls();q.onerror=ls});
function guardar(){
  const mal=()=>avisar(L('No se pudo guardar. Saque una copia en Informes.','Could not save. Make a backup in Reports.'));
  if(idb){const t=idb.transaction('kv','readwrite');t.objectStore('kv').put(JSON.parse(JSON.stringify(db)),'db');t.onerror=t.onabort=mal}
  else try{localStorage.setItem('bp-datos',JSON.stringify(db))}catch{mal()}
}
const valido=d=>d&&Array.isArray(d.an)&&Array.isArray(d.leche)&&Array.isArray(d.cuentas)&&d.an.every(a=>a&&a.id&&Array.isArray(a.ev));
const norm=d=>({...VACIO(),...d,cfg:{...VACIO().cfg,...d.cfg}});

/* ---------- Lógica del hato ---------- */
const act=()=>db.an.filter(a=>a.estado==='activo');
const por=id=>db.an.find(a=>a.id===id);
const evs=(a,t)=>a.ev.filter(e=>e.t===t).sort((x,y)=>x.f.localeCompare(y.f));
const ult=(a,t)=>evs(a,t).at(-1);
const nom=a=>a?a.num+(a.nombre?' · '+a.nombre:''):'';
const gest=a=>a.raza==='Carabao'?330:(+db.cfg.gest||310);
function repro(a){
  const p=ult(a,'parto'),ab=ult(a,'aborto'),fin=[p?.f,ab?.f].filter(Boolean).sort().at(-1)||'';
  const s=evs(a,'servicio').filter(e=>e.f>fin).at(-1);
  const pal=evs(a,'palpa').filter(e=>s?e.f>=s.f:e.f>fin).at(-1);
  const sec=ult(a,'secado');
  const lact=!!p&&!(sec&&sec.f>=p.f)&&dif(p.f,hoy())<=330;
  let e='vacia',pp=null;
  if(pal?.res==='P'){e='prenada';if(s)pp=mas(s.f,gest(a));else if(+pal.dias)pp=mas(pal.f,gest(a)-pal.dias)}
  else if(pal?.res==='V')e='vacia';
  else if(s){e='servida';pp=mas(s.f,gest(a))}
  return {e,s,pal,p,pp,lact,fin};
}
const cat=a=>{const m=meses(a)??30;if(a.sexo==='M')return m<10?L('Bucerro','Male calf'):m<24?L('Macho de levante','Growing male'):a.repro==='si'?L('Butoro','Breeding bull'):L('Macho de ceba','Finishing male');
  return evs(a,'parto').length?L('Búfala','Cow'):m<10?L('Bucerra','Female calf'):L('Buvilla','Heifer')};
const estado=a=>{if(a.estado==='vendido')return[L('Vendido','Sold'),1];if(a.estado==='muerto')return[L('Murió','Died'),1];
  if(a.sexo==='M'||(!evs(a,'parto').length&&!evs(a,'servicio').length&&!evs(a,'palpa').length))return[cat(a),0];
  const r=repro(a);return[{prenada:L('Preñada','Pregnant'),servida:L('Servida','Served'),vacia:L('Vacía','Open')}[r.e]+(r.lact?L(', en leche',', milking'):''),r.e==='vacia'?1:0]};
const pesosA=a=>[...(a.pesoNac&&a.nac?[{f:a.nac,kg:+a.pesoNac}]:[]),...a.ev.filter(e=>+e.kg>0&&['peso','destete','venta'].includes(e.t)).map(e=>({f:e.f,kg:+e.kg}))].sort((x,y)=>x.f.localeCompare(y.f));
const peso=a=>a.ev.some(e=>+e.kg>0)||(meses(a)??9)<1?pesosA(a).at(-1)?.kg:null;
const gdp=a=>{const p=pesosA(a);if(p.length<2)return null;const[x,y]=p.slice(-2),d=dif(x.f,y.f);return d>0?(y.kg-x.kg)*1000/d:null};
const retiro=a=>a.ev.filter(e=>+e.retiro>0).map(e=>mas(e.f,+e.retiro)).filter(f=>f>hoy()).sort().at(-1);
const vac=(a,re)=>a.ev.some(e=>e.t==='vacuna'&&re.test(e.prod||''));

function avisos(){
  const H=hoy(),o=[],ad=(a,f,t,n)=>o.push({a,f,d:dif(H,f),t,n});
  for(const a of act()){
    const m=meses(a);
    if(a.sexo==='H'){
      const r=repro(a);
      if(r.pp){
        const d=dif(H,r.pp);
        if(d<=30)ad(a,r.pp,L('Parto probable','Calving due'),L('Téngala en maternidad y revísela mañana y tarde.','Keep her in the maternity paddock and check twice a day.'));
        if(d>15&&d<=75&&r.lact)ad(a,mas(r.pp,-60),L('Secar','Dry off'),L('Deje de ordeñarla para que se recupere.','Stop milking so she can recover.'));
        if(r.e==='servida'&&dif(r.s.f,H)>=50)ad(a,mas(r.s.f,60),L('Palpar o ecografía','Pregnancy check'),L('Confirme si quedó preñada.','Confirm whether she is pregnant.'));
      }
      if(r.e==='vacia'&&r.p&&dif(r.fin,H)>=80)ad(a,mas(r.fin,90),L('Sigue vacía','Still open'),L(`Lleva ${dif(r.fin,H)} días sin preñarse. Revise peso y celo.`,`${dif(r.fin,H)} days without conceiving. Check condition and heat.`));
      if(m!=null&&m>=3&&m<9&&!vac(a,/bruc/i))ad(a,mas(a.nac,273),L('Vacuna de brucelosis','Brucellosis vaccine'),L('Solo se puede entre los 3 y 9 meses, en el ciclo oficial.','Only allowed at 3 to 9 months, in the official cycle.'));
      if(m!=null&&m>=18&&m<48&&!evs(a,'parto').length&&!evs(a,'servicio').length&&!evs(a,'palpa').length&&(pesosA(a).at(-1)?.kg||0)>=320)ad(a,H,L('Lista para servicio','Ready to breed'),L('Tiene edad y peso.','She has the age and weight.'));
    }
    if(m!=null&&m<1.5&&!ult(a,'purga'))ad(a,mas(a.nac,15),L('Primera purga','First deworming'),L('Pida producto y dosis al veterinario.','Ask your vet for product and dose.'));
    if(m!=null&&m>=8&&m<14&&!ult(a,'destete'))ad(a,mas(a.nac,274),L('Destetar','Wean'),L('Pésele ese mismo día.','Weigh it the same day.'));
    const rt=retiro(a);if(rt)ad(a,rt,L('En retiro','Withdrawal period'),L('No venda su leche ni su carne hasta esa fecha.','Do not sell its milk or meat until that date.'));
  }
  return o.filter(x=>x.d<=45).sort((x,y)=>x.d-y.d);
}

/* ---------- Ventanas ---------- */
const avisar=t=>{const e=$('#aviso');e.textContent=t;e.classList.add('on');clearTimeout(avisar.t);avisar.t=setTimeout(()=>e.classList.remove('on'),3200)};
const dlg=$('#dlg');
function preguntar(t,si,fn){dlg.innerHTML=`<h2>${esc(t)}</h2><div class="fila"><button class="p" id="d-si">${esc(si)}</button><button id="d-no">${L('Cancelar','Cancel')}</button></div>`;dlg.showModal();$('#d-si').onclick=()=>{dlg.close();fn()};$('#d-no').onclick=()=>dlg.close()}
function forma(titulo,campos,val,fn,nota=''){
  let foto=val.foto;
  dlg.innerHTML=`<h2>${esc(titulo)}</h2>${nota?`<p class="mut">${esc(nota)}</p>`:''}<form>${campos.map(c=>{
    const v=val[c.k]??c.v??'',id='f-'+c.k,r=c.req?'required':'';
    if(c.o)return`<label>${esc(c.l)}<select id="${id}" ${r}>${c.o.map(([a,b])=>`<option value="${esc(a)}" ${a==v?'selected':''}>${esc(b)}</option>`).join('')}</select></label>`;
    if(c.t==='foto')return`<label>${esc(c.l)}<input type="file" accept="image/*" id="${id}"></label>`;
    if(c.t==='area')return`<label>${esc(c.l)}<textarea id="${id}" rows="2">${esc(v)}</textarea></label>`;
    return`<label>${esc(c.l)}<input id="${id}" type="${c.t||'text'}" value="${esc(v)}" ${r} ${c.t==='number'?`step="any" min="${c.min??0}" inputmode="decimal"`:''} ${c.max?`max="${c.max}"`:''}></label>`}).join('')}
    <p id="f-err" style="color:var(--barro);font-weight:600"></p><div class="fila"><button class="p">${L('Guardar','Save')}</button><button type="button" id="d-no">${L('Cancelar','Cancel')}</button></div></form>`;
  const ft=campos.find(c=>c.t==='foto');
  if(ft)$('#f-'+ft.k).onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const b=await createImageBitmap(f),k=Math.min(1,640/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=b.width*k;c.height=b.height*k;c.getContext('2d').drawImage(b,0,0,c.width,c.height);foto=c.toDataURL('image/jpeg',.78)}catch{avisar(L('No pude leer esa foto','Could not read that photo'))}};
  $('#d-no').onclick=()=>dlg.close();
  $('form',dlg).onsubmit=e=>{e.preventDefault();const o={};campos.forEach(c=>{if(c.t!=='foto')o[c.k]=$('#f-'+c.k).value.trim()});if(ft)o.foto=foto;const er=fn(o);if(er){$('#f-err').textContent=er;return}dlg.close();guardar();pintar();avisar(L('Guardado','Saved'))};
  dlg.showModal();
}
const F=(l)=>({k:'f',l:l||L('Fecha','Date'),t:'date',v:hoy(),max:hoy(),req:1});
const nota=()=>({k:'nota',l:L('Nota','Note'),t:'area'});

function formaAnimal(a){
  const otros=s=>[['',L('No sé o no está en el hato','Unknown or not in the herd')],...db.an.filter(x=>x.sexo===s&&x.id!==a?.id).map(x=>[x.id,nom(x)])];
  forma(a?L('Editar animal','Edit animal'):L('Nuevo animal','New animal'),[
    {k:'num',l:L('Número o chapeta','Tag number'),req:1},{k:'nombre',l:L('Nombre','Name')},{k:'din',l:L('Código DIN','DIN code')},
    {k:'sexo',l:L('Sexo','Sex'),o:[['H',L('Hembra','Female')],['M',L('Macho','Male')]]},
    {k:'raza',l:L('Raza','Breed'),o:[...RAZAS.map(r=>[r[0],r[0]]),['Mestizo',L('Mestizo o cruzado','Crossbred')]],v:'Murrah'},
    {k:'nac',l:L('Fecha de nacimiento (aproximada si no la sabe)','Birth date (approximate if unknown)'),t:'date',max:hoy()},
    {k:'pesoNac',l:L('Peso al nacer, kg','Birth weight, kg'),t:'number'},
    {k:'madre',l:L('Madre','Dam'),o:otros('H')},{k:'padre',l:L('Padre','Sire'),o:otros('M')},
    {k:'repro',l:L('¿Es reproductor?','Breeding bull?'),o:[['no','No'],['si',L('Sí','Yes')]]},
    {k:'lote',l:L('Lote o potrero','Group or paddock')},{k:'foto',l:L('Foto','Photo'),t:'foto'},nota()
  ],a||{},o=>{
    if(db.an.some(x=>x.num===o.num&&x.id!==a?.id&&x.estado==='activo'))return L('Ya hay un animal activo con ese número.','An active animal already has that number.');
    if(a)Object.assign(a,o);else{const n={id:uid(),estado:'activo',ev:[],...o};db.an.push(n);ficha=n.id}
  });
}
const EV=()=>({
  servicio:[L('Servicio o monta','Service'),'H'],palpa:[L('Palpación','Pregnancy check'),'H'],parto:[L('Parto','Calving'),'H'],aborto:[L('Aborto','Abortion'),'H'],secado:[L('Secado','Dry-off'),'H'],
  destete:[L('Destete','Weaning'),''],peso:[L('Pesaje','Weighing'),''],vacuna:[L('Vacuna','Vaccine'),''],purga:[L('Purga o baño','Deworming or dip'),''],trat:[L('Enfermedad o tratamiento','Illness or treatment'),''],venta:[L('Venta','Sale'),''],muerte:[L('Muerte','Death'),'']});
function formaEvento(a,t){
  const kg={k:'kg',l:L('Peso, kg','Weight, kg'),t:'number'},ret={k:'retiro',l:L('Días de retiro según el rótulo','Withdrawal days on the label'),t:'number'};
  const machos=db.an.filter(x=>x.sexo==='M'&&x.estado==='activo'&&(meses(x)??30)>=18).map(x=>[x.id,nom(x)]);
  const C={
    servicio:[F(),{k:'tipo',l:L('Tipo','Type'),o:[['monta',L('Monta natural','Natural mating')],['ia',L('Inseminación','AI')]]},{k:'toro',l:L('Butoro','Bull'),o:[['',L('Otro o semen','Other or semen')],...machos]},{k:'semen',l:L('Nombre del butoro o pajilla, si es otro','Name of other bull or straw')}],
    palpa:[F(),{k:'res',l:L('Resultado','Result'),o:[['P',L('Preñada','Pregnant')],['V',L('Vacía','Open')]]},{k:'dias',l:L('Días de preñez que calculó el técnico','Days pregnant estimated by the technician'),t:'number'}],
    parto:[F(),{k:'res',l:L('La cría','The calf'),o:[['viva',L('Nació viva','Born alive')],['muerta',L('Nació muerta','Stillborn')]]},{k:'csexo',l:L('Sexo de la cría','Calf sex'),o:[['H',L('Hembra','Female')],['M',L('Macho','Male')]]},{k:'cnum',l:L('Número de la cría','Calf tag'),v:a.num+'-'+(evs(a,'parto').length+1)},{k:'ckg',l:L('Peso al nacer, kg','Birth weight, kg'),t:'number'}],
    aborto:[F()],secado:[F()],destete:[F(),kg],peso:[F(),{...kg,req:1}],
    vacuna:[F(),{k:'prod',l:L('Vacuna','Vaccine'),o:[['Aftosa',L('Aftosa','Foot-and-mouth')],['Brucelosis',L('Brucelosis','Brucellosis')],['Rabia',L('Rabia','Rabies')],['Leptospira','Leptospira'],['Clostridiales',L('Clostridiales (carbón)','Clostridial')],['Otra',L('Otra','Other')]]},{k:'lote',l:L('Lote de la vacuna','Batch number')}],
    purga:[F(),{k:'prod',l:L('Producto','Product'),req:1},{k:'dosis',l:L('Dosis','Dose')},ret],
    trat:[F(),{k:'diag',l:L('Qué tenía','Problem'),req:1},{k:'prod',l:L('Medicamento','Medicine')},{k:'dosis',l:L('Dosis','Dose')},ret],
    venta:[F(),kg,{k:'valor',l:L('Valor total, $','Total price, COP'),t:'number',req:1},{k:'cliente',l:L('Comprador','Buyer')}],
    muerte:[F(),{k:'causa',l:L('Causa','Cause'),req:1}]}[t];
  forma(EV()[t][0]+' · '+nom(a),[...C,nota()],{},o=>{
    if(o.f>hoy())return L('La fecha no puede ser futura.','The date cannot be in the future.');
    if(a.nac&&o.f<a.nac)return L('La fecha es anterior al nacimiento.','The date is before its birth.');
    if(t==='servicio'&&o.toro&&(o.toro===a.padre))return L('Ese butoro es el padre de ella: hay consanguinidad. Escoja otro.','That bull is her sire: this is inbreeding. Choose another.');
    if(t==='vacuna'&&o.prod==='Brucelosis'){if(a.sexo==='M')return L('La brucelosis no se vacuna en machos.','Males are not vaccinated against brucellosis.');const m=a.nac?dif(a.nac,o.f)/30.44:null;if(m!=null&&(m<3||m>15))return L('Va de los 3 a los 9 meses; de los 9 a los 15 solo es revacunación con RB51. Consulte al ICA.','It is given at 3 to 9 months; from 9 to 15 months only as an RB51 booster. Ask ICA.')}
    const e={id:uid(),t,...o};
    if(t==='parto'){
      const s=repro(a).s;
      if(o.res==='viva'){
        if(!o.cnum)return L('Póngale número a la cría.','Give the calf a tag number.');
        if(db.an.some(x=>x.num===o.cnum&&x.estado==='activo'))return L('Ese número ya lo tiene otro animal.','Another animal already has that number.');
        const c={id:uid(),estado:'activo',num:o.cnum,nombre:'',sexo:o.csexo,raza:a.raza,nac:o.f,pesoNac:o.ckg,madre:a.id,padre:s?.toro||'',lote:a.lote||'',ev:[]};db.an.push(c);e.cria=c.id}
    }
    if(t==='venta'){const r=retiro(a);if(r)return L('Está en retiro hasta el ','Under withdrawal until ')+ff(r)+'.';a.estado='vendido';db.cuentas.push({id:uid(),ev:e.id,f:o.f,tipo:'i',cat:'Venta de animales',det:nom(a),valor:+o.valor})}
    if(t==='muerte')a.estado='muerto';
    a.ev.push(e);
  });
}
function borrarEvento(a,id){const e=a.ev.find(x=>x.id===id);a.ev=a.ev.filter(x=>x.id!==id);if(e.t==='venta'){a.estado='activo';db.cuentas=db.cuentas.filter(c=>c.ev!==id)}if(e.t==='muerte')a.estado='activo';guardar();pintar()}
const detalle=e=>[e.res&&{P:L('Preñada','Pregnant'),V:L('Vacía','Open'),viva:L('Cría viva','Live calf'),muerta:L('Cría muerta','Stillborn')}[e.res],e.cria&&nom(por(e.cria)),e.toro&&nom(por(e.toro)),e.semen,e.diag,e.prod,e.dosis,+e.kg&&e.kg+' kg',+e.valor&&pesos(e.valor),e.cliente,e.causa,+e.retiro&&L('retiro ','withdrawal ')+e.retiro+L(' días',' days'),e.nota].filter(Boolean).join(' · ');

/* ---------- Vistas ---------- */
let vista='hoy',sub='animales',ficha=null,modulo=null,filtro='todos',busca='',noticias=null,fotos=[],cargando=false;
const foto=t=>fotos.find(f=>f.tema===t);
const src=f=>f.archivo;

function vHoy(){
  const A=act(),av=avisos(),H=A.filter(a=>a.sexo==='H'),pre=H.filter(a=>repro(a).e==='prenada').length,lec=H.filter(a=>repro(a).lact).length;
  const n=(noticias?.noticias||[]).slice(0,4);
  return`<section class="hero" id="hero">${['sombra','laguna','inundado','manso'].map((f,i)=>`<img src="fotos/${f}.jpg" alt="" class="${i?'':'on'}">`).join('')}<div class="w"><h1>${db.finca?esc(db.finca):L('Su hato de búfalos, al día','Your buffalo herd, up to date')}</h1><p id="reloj"></p></div></section>
  <div class="cifras">${[[A.length,L('búfalos','buffalo'),'todos'],[pre,L('preñadas','pregnant'),'prenada'],[lec,L('en leche','milking'),'leche'],[A.filter(a=>(meses(a)??99)<10).length,L('bucerros','calves'),'crias']].map(c=>`<button data-fil="${c[2]}"><b>${num(c[0])}</b>${c[1]}</button>`).join('')}</div>
  <section class="sec"><div class="w"><h2>${L('Qué hay que hacer','What needs doing')}</h2>${!db.an.length?`<p>${L('Registre sus animales y la app le avisa de partos, secados, vacunas y destetes.','Add your animals and the app will remind you of calvings, dry-offs, vaccines and weanings.')}</p><div class="fila"><button class="p" data-a="nuevo">${L('Registrar el primero','Add the first one')}</button><button data-a="demo">${L('Ver con un hato de ejemplo','Try a sample herd')}</button></div>`:
   av.length?`<ul class="lista">${av.slice(0,12).map(x=>`<li class="aviso ${x.d<=0?'ya':''}"><div class="d">${x.d===0?L('Hoy','Today'):Math.abs(x.d)}<small>${x.d===0?'':x.d<0?L('días tarde','days late'):L('días','days')}</small></div><div><h3 style="margin:0">${x.t}: ${esc(nom(x.a))}</h3><small>${x.n} ${ff(x.f)}</small></div><button data-ver="${x.a.id}">${L('Abrir','Open')}</button></li>`).join('')}</ul>${av.length>12?`<p class="mut">${L(`Hay ${av.length-12} avisos más.`,`${av.length-12} more reminders.`)}</p>`:''}`:`<p>${L('No hay nada pendiente en los próximos 45 días.','Nothing due in the next 45 days.')}</p>`}
   ${db.demo?`<p class="mut">${L('Está viendo un hato de ejemplo.','You are viewing a sample herd.')} <button class="x" data-a="borrardemo">${L('Borrarlo y empezar el mío','Delete it and start mine')}</button></p>`:''}</div></section>
  <section class="sec pasto"><div class="w two"><div><h2>${L('Precio en subasta, por kilo en pie','Auction price per live kilo')}</h2>${PRECIOS.f.map(p=>`<div class="bar"><span>${T(p[0])}</span><i style="width:${p[1]/128}%"></i><b>$${num(p[1])}</b></div>`).join('')}<small>${L('Sugasam, San Marcos (Sucre), semana del ','Sugasam, San Marcos (Sucre), week of ')}${T(PRECIOS.semana)}. <a href="${PRECIOS.u}" target="_blank" rel="noopener">CONtexto Ganadero</a></small></div>
   <div><h2>${L('Lo último','Latest news')}</h2>${lista(n)}<button data-v="noticias">${L('Ver todas','See all')}</button></div></div></section>`;
}
const lista=n=>n.length?`<ul class="lista">${n.map(x=>`<li><a href="${/^https?:/.test(x.enlace)?esc(x.enlace):'#'}" target="_blank" rel="noopener"><b>${esc(x.titulo)}</b></a><br><small>${esc(x.fuente)} · ${hace(x.fecha)}</small></li>`).join('')}</ul>`:`<p class="mut">${cargando?L('Buscando noticias…','Looking for news…'):L('No hay noticias guardadas. Toque Actualizar cuando tenga señal.','No saved news. Tap Refresh when you have signal.')}</p>`;
const hace=f=>{const h=Math.max(0,(Date.now()-new Date(f))/36e5);return h<1?L('hace menos de una hora','under an hour ago'):h<24?L(`hace ${Math.floor(h)} h`,`${Math.floor(h)} h ago`):h<48?L('ayer','yesterday'):L(`hace ${Math.floor(h/24)} días`,`${Math.floor(h/24)} days ago`)};

function vHato(){
  if(ficha&&por(ficha))return vFicha(por(ficha));
  const S={animales:L('Animales','Animals'),leche:L('Leche','Milk'),cuentas:L('Cuentas','Accounts'),informes:L('Informes','Reports')};
  return`<section class="sec"><div class="w"><h2>${L('Mi hato','My herd')}</h2><div class="tabs">${Object.entries(S).map(([k,v])=>`<button data-sub="${k}" class="${k===sub?'on':''}">${v}</button>`).join('')}</div>${{animales:sAnimales,leche:sLeche,cuentas:sCuentas,informes:sInformes}[sub]()}</div></section>`;
}
const FIL=()=>({todos:L('Todos los activos','All active'),hembras:L('Hembras','Females'),machos:L('Machos','Males'),crias:L('Bucerros','Calves'),prenada:L('Preñadas','Pregnant'),servida:L('Servidas','Served'),vacia:L('Vacías','Open'),leche:L('En leche','Milking'),salidas:L('Vendidos y muertos','Sold and dead')});
function filtrados(){
  const q=busca.toLowerCase();
  return db.an.filter(a=>{
    if((filtro==='salidas')===(a.estado==='activo'))return false;
    if(q&&![a.num,a.nombre,a.din,a.lote,a.raza].join(' ').toLowerCase().includes(q))return false;
    if(filtro==='hembras')return a.sexo==='H';if(filtro==='machos')return a.sexo==='M';if(filtro==='crias')return(meses(a)??99)<10;
    if(filtro==='leche')return a.sexo==='H'&&repro(a).lact;
    if(filtro==='vacia')return a.sexo==='H'&&evs(a,'parto').length&&repro(a).e==='vacia';
    if(['prenada','servida'].includes(filtro))return a.sexo==='H'&&repro(a).e===filtro;return true}).sort((x,y)=>x.num.localeCompare(y.num,'es',{numeric:true}));
}
const mini=a=>a.foto&&a.foto.startsWith('data:image/')?`<img class="f" src="${esc(a.foto)}" alt="">`:`<span class="f">${esc(a.num.slice(0,6))}</span>`;
const filas=()=>{const l=filtrados();return l.length?`<ul class="lista">${l.map(a=>{const e=estado(a);return`<li><button class="an" data-ver="${a.id}">${mini(a)}<span><b>${esc(nom(a))}</b><br><small>${cat(a)} · ${esc(a.raza)} · ${edad(a)}${a.lote?' · '+esc(a.lote):''}</small></span><span class="et ${e[1]?'r':''}">${e[0]}</span></button></li>`}).join('')}</ul>`:`<p class="mut">${L('No hay animales en esta lista.','No animals in this list.')}</p>`};
const sAnimales=()=>`<div class="fila" style="margin-bottom:14px"><button class="p" data-a="nuevo">${L('Nuevo animal','New animal')}</button><button data-a="vacunar">${L('Vacunar o purgar a todos','Vaccinate or deworm all')}</button></div>
  <div class="g2"><label>${L('Buscar','Search')}<input id="busca" type="search" value="${esc(busca)}"></label><label>${L('Mostrar','Show')}<select id="filtro">${Object.entries(FIL()).map(([k,v])=>`<option value="${k}" ${k===filtro?'selected':''}>${v}</option>`).join('')}</select></label></div><div id="filas">${filas()}</div>`;

function vFicha(a){
  const e=estado(a),r=a.sexo==='H'?repro(a):null,p=pesosA(a),g=gdp(a),crias=db.an.filter(x=>x.madre===a.id||x.padre===a.id),max=Math.max(1,...p.map(x=>x.kg));
  const le=db.leche.filter(x=>x.a===a.id).sort((x,y)=>y.f.localeCompare(x.f));
  const dat=[[L('Estado','Status'),e[0]],[L('Edad','Age'),edad(a)],[L('Último peso','Last weight'),peso(a)?num(peso(a))+' kg':L('sin pesar','not weighed')],g!=null&&[L('Ganancia diaria','Daily gain'),num(g)+' g'],r?.pp&&[L('Parto probable','Calving due'),ff(r.pp)],le.length&&[L('Última leche','Last milk'),num(le[0].l,1)+' L']].filter(Boolean);
  return`<section class="sec"><div class="w"><button data-a="volver">${L('Volver al hato','Back to herd')}</button>
  <div class="fila" style="margin:18px 0">${a.foto&&a.foto.startsWith('data:image/')?`<img src="${esc(a.foto)}" alt="" style="width:120px;height:120px;object-fit:cover;border-radius:12px">`:''}<div><h2 style="margin:0">${esc(nom(a))}</h2><small>${cat(a)} · ${esc(a.raza)}${a.din?' · DIN '+esc(a.din):''}</small></div></div>
  <div class="kpi">${dat.map(d=>`<div><b style="font-size:20px">${d[1]}</b>${d[0]}</div>`).join('')}</div>
  ${a.estado==='activo'?`<h3>${L('Anotar','Record')}</h3><div class="fila" style="margin-bottom:26px">${Object.entries(EV()).filter(([k,v])=>!v[1]||v[1]===a.sexo).map(([k,v])=>`<button data-ev="${k}">${v[0]}</button>`).join('')}</div>`:''}
  <div class="two"><div><h3>${L('Historia','History')}</h3>${a.ev.length?`<ul class="lista">${[...a.ev].sort((x,y)=>y.f.localeCompare(x.f)).map(x=>`<li class="fila entre" style="flex-wrap:nowrap"><span><b>${EV()[x.t]?.[0]||''}</b> <small>${ff(x.f)}</small><br><small>${esc(detalle(x))}</small></span><button class="x" data-bev="${x.id}">${L('Quitar','Remove')}</button></li>`).join('')}</ul>`:`<p class="mut">${L('Todavía no hay nada anotado.','Nothing recorded yet.')}</p>`}</div>
  <div>${p.length?`<h3>${L('Pesos','Weights')}</h3>${p.map(x=>`<div class="bar"><span>${ff(x.f)}</span><i style="width:${x.kg/max*100}%"></i><b>${num(x.kg)} kg</b></div>`).join('')}`:''}
  <h3 style="margin-top:20px">${L('Familia','Family')}</h3><p>${L('Madre','Dam')}: ${por(a.madre)?`<button class="x" data-ver="${a.madre}">${esc(nom(por(a.madre)))}</button>`:L('sin anotar','not recorded')}<br>${L('Padre','Sire')}: ${por(a.padre)?`<button class="x" data-ver="${a.padre}">${esc(nom(por(a.padre)))}</button>`:L('sin anotar','not recorded')}</p>${crias.length?`<p>${L('Crías','Offspring')}: ${crias.map(c=>`<button class="x" data-ver="${c.id}">${esc(nom(c))}</button>`).join('')}</p>`:''}${a.nota?`<p>${esc(a.nota)}</p>`:''}</div></div>
  <div class="fila" style="margin-top:24px"><button data-a="editar">${L('Editar datos','Edit details')}</button><button class="x" data-a="borrar">${L('Borrar animal','Delete animal')}</button></div></div></section>`;
}
const porDia=()=>{const m={};db.leche.forEach(x=>m[x.f]=(m[x.f]||0)+ +x.l);return m};
function sLeche(){
  const H=act().filter(a=>a.sexo==='H'&&repro(a).lact),m=porDia(),dias=Array.from({length:30},(_,i)=>mas(hoy(),i-29)),mx=Math.max(1,...dias.map(d=>m[d]||0)),con=dias.filter(d=>m[d]),tot=con.reduce((s,d)=>s+m[d],0);
  const ran=H.map(a=>{const l=db.leche.filter(x=>x.a===a.id&&x.f>=dias[0]);return[a,l.length?l.reduce((s,x)=>s+ +x.l,0)/l.length:0]}).filter(x=>x[1]).sort((x,y)=>y[1]-x[1]);
  return`<div class="fila" style="margin-bottom:18px"><button class="p" data-a="leche">${L('Anotar ordeño por búfala','Record milk per cow')}</button><button data-a="lechetot">${L('Anotar solo el total','Record total only')}</button></div>
  <div class="kpi"><div><b>${num(tot,0)} L</b>${L('en los últimos 30 días','in the last 30 days')}</div><div><b>${num(con.length?tot/con.length:0,1)} L</b>${L('por día anotado','per recorded day')}</div><div><b>${H.length}</b>${L('búfalas en leche','cows milking')}</div><div><b>${pesos(tot*db.cfg.litro)}</b>${L('a $'+num(db.cfg.litro)+' el litro','at COP '+num(db.cfg.litro)+' per litre')}</div></div>
  ${con.length?`<h3>${L('Litros por día','Litres per day')}</h3><div class="barras" role="img" aria-label="${L('Litros por día, últimos 30 días','Litres per day, last 30 days')}">${dias.map(d=>`<i title="${ff(d)}: ${num(m[d]||0,1)} L" style="height:${(m[d]||0)/mx*100}%"></i>`).join('')}</div><div class="fila entre"><small>${ff(dias[0])}</small><small>${L('Máximo','Peak')}: ${num(mx,1)} L</small><small>${L('Hoy','Today')}</small></div>`:`<p class="mut">${L('Aún no hay ordeños anotados.','No milkings recorded yet.')}</p>`}
  ${ran.length?`<h3 style="margin-top:26px">${L('Promedio por búfala','Average per cow')}</h3>${ran.map(([a,l])=>`<div class="bar"><span>${esc(nom(a))}</span><i style="width:${l/ran[0][1]*100}%"></i><b>${num(l,1)} L</b></div>`).join('')}`:''}`;
}
function formaLeche(){
  const H=act().filter(a=>a.sexo==='H'&&repro(a).lact);
  if(!H.length)return avisar(L('No hay búfalas en leche. Anote primero un parto.','No cows are milking. Record a calving first.'));
  forma(L('Ordeño por búfala','Milk per cow'),[F(),...H.map(a=>({k:'l_'+a.id,l:nom(a)+L(', litros del día',', litres that day'),t:'number'}))],{},o=>{
    const x=H.filter(a=>+o['l_'+a.id]>0);if(!x.length)return L('Escriba los litros de al menos una.','Enter litres for at least one.');
    x.forEach(a=>{db.leche=db.leche.filter(y=>!(y.a===a.id&&y.f===o.f));db.leche.push({id:uid(),a:a.id,f:o.f,l:+o['l_'+a.id]})});db.leche=db.leche.filter(y=>!(y.a==='T'&&y.f===o.f))},L('Si ya había anotado ese día, se reemplaza.','If that day was already recorded, it is replaced.'));
}
const CATS=()=>({'Venta de leche':L('Venta de leche','Milk sales'),'Venta de animales':L('Venta de animales','Animal sales'),'Venta de queso':L('Venta de queso','Cheese sales'),'Compra de animales':L('Compra de animales','Animal purchases'),'Comida y sal':L('Comida y sal','Feed and salt'),'Droga y veterinario':L('Droga y veterinario','Medicine and vet'),'Jornales':L('Jornales','Wages'),'Cercas y arreglos':L('Cercas y arreglos','Fences and repairs'),'Otro':L('Otro','Other')});
function sCuentas(){
  const y=hoy().slice(0,4),c=db.cuentas.filter(x=>x.f.startsWith(y)),i=c.filter(x=>x.tipo==='i').reduce((s,x)=>s+ +x.valor,0),g=c.filter(x=>x.tipo==='g').reduce((s,x)=>s+ +x.valor,0);
  return`<div class="fila" style="margin-bottom:18px"><button class="p" data-a="ingreso">${L('Anotar entrada','Add income')}</button><button data-a="gasto">${L('Anotar gasto','Add expense')}</button></div>
  <div class="kpi"><div><b>${pesos(i)}</b>${L('entró en ','income in ')+y}</div><div><b>${pesos(g)}</b>${L('se gastó','spent')}</div><div><b style="color:${i-g<0?'var(--barro)':'inherit'}">${pesos(i-g)}</b>${L('quedó','balance')}</div></div>
  ${db.cuentas.length?`<ul class="lista">${[...db.cuentas].sort((a,b)=>b.f.localeCompare(a.f)).slice(0,100).map(x=>`<li class="fila entre" style="flex-wrap:nowrap"><span><b>${esc(CATS()[x.cat]||x.cat)}</b><br><small>${ff(x.f)}${x.det?' · '+esc(x.det):''}</small></span><span style="text-align:right;white-space:nowrap"><b style="color:${x.tipo==='g'?'var(--barro)':'var(--verde2)'}">${x.tipo==='g'?'-':''}${pesos(x.valor)}</b><br>${x.ev?'':`<button class="x" data-bcu="${x.id}">${L('Quitar','Remove')}</button>`}</span></li>`).join('')}</ul>`:`<p class="mut">${L('Las ventas de animales entran solas. Lo demás, anótelo aquí.','Animal sales are added automatically. Record everything else here.')}</p>`}`;
}
function formaCuenta(tipo){const ks=Object.entries(CATS());forma(tipo==='i'?L('Entrada','Income'):L('Gasto','Expense'),[F(),{k:'cat',l:L('Concepto','Category'),o:tipo==='i'?[ks[0],ks[2],ks[8]]:ks.slice(3)},{k:'valor',l:L('Valor, $','Amount, COP'),t:'number',req:1,min:1},{k:'det',l:L('Detalle','Detail')}],{},o=>{db.cuentas.push({id:uid(),tipo,...o,valor:+o.valor})},tipo==='i'?L('Las ventas de animales se anotan en la ficha de cada uno.','Animal sales are recorded on each animal’s page.'):'')}
function indicadores(){
  const H=db.an.filter(a=>a.sexo==='H'),ie=[],pp=[],Y=mas(hoy(),-365);let partos=0;
  H.forEach(a=>{const p=evs(a,'parto');p.forEach((x,i)=>{if(i)ie.push(dif(p[i-1].f,x.f));if(x.f>Y)partos++});if(p[0]&&a.nac)pp.push(dif(a.nac,p[0].f)/30.44)});
  const ad=act().filter(a=>a.sexo==='H'&&(evs(a,'parto').length||(meses(a)??0)>=30)),pr=ad.filter(a=>repro(a).e==='prenada').length;
  const cr=db.an.filter(a=>a.nac&&a.nac>Y),mu=cr.filter(a=>a.estado==='muerto').length,g=act().map(gdp).filter(x=>x!=null),pm=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:null;
  return[[L('Intervalo entre partos','Calving interval'),pm(ie),L(' días',' days'),L('meta: menos de 420','target: under 420')],[L('Natalidad en 12 meses','Calving rate, 12 months'),ad.length?Math.min(100,partos/ad.length*100):null,' %',L('referencia: 82 %','benchmark: 82%')],[L('Preñadas hoy','Pregnant today'),ad.length?pr/ad.length*100:null,' %',L('sobre las hembras adultas','of adult females')],[L('Edad al primer parto','Age at first calving'),pm(pp),L(' meses',' months'),L('referencia: 32','benchmark: 32')],[L('Muerte de crías en 12 meses','Calf deaths, 12 months'),cr.length?mu/cr.length*100:null,' %',L('meta: menos de 5 %','target: under 5%')],[L('Ganancia diaria','Daily gain'),pm(g),' g',L('promedio del hato','herd average')]];
}
const sInformes=()=>`<h3>${L('Cómo va el hato','How the herd is doing')}</h3><div class="kpi">${indicadores().map(k=>`<div><b>${k[1]==null?L('Sin datos','No data'):num(k[1])+k[2]}</b>${k[0]}<br><small>${k[3]}</small></div>`).join('')}</div>
  <h3>${L('Compartir y descargar','Share and download')}</h3><div class="fila" style="margin-bottom:26px"><button class="p" data-a="wa">${L('Enviar resumen por WhatsApp','Send summary by WhatsApp')}</button><button data-a="csv">${L('Inventario para Excel','Inventory for Excel')}</button><button data-a="csvev">${L('Historia para Excel','History for Excel')}</button><button data-a="imprimir">${L('Imprimir','Print')}</button></div>
  <h3>${L('Copia de seguridad','Backup')}</h3><p>${L('Los datos viven solo en este celular. Si lo pierde o borra el navegador, se van con él. Guarde una copia cada semana; también sirve para pasar el hato a otro celular.','Your data lives only on this phone. If you lose it or clear the browser, the data is gone. Save a backup every week; it also moves the herd to another phone.')}</p><div class="fila"><button data-a="copia">${L('Guardar copia','Save backup')}</button><label style="margin:0">${L('Recuperar copia','Restore backup')}<input type="file" id="restaurar" accept=".json,application/json"></label></div>
  <h3 style="margin-top:26px">${L('Ajustes','Settings')}</h3><p>${L('Finca','Farm')}: <b>${esc(db.finca)||L('sin nombre','no name')}</b> · ${L('Gestación','Gestation')}: <b>${db.cfg.gest} ${L('días','days')}</b> · ${L('Litro','Litre')}: <b>${pesos(db.cfg.litro)}</b></p><div class="fila"><button data-a="ajustes">${L('Cambiar','Change')}</button><button class="x" data-a="todo">${L('Borrar todo','Delete everything')}</button></div>`;

function vAprender(){
  if(modulo==='quiz')return vQuiz();
  const m=MODULOS.find(x=>x.id===modulo);
  if(m){const i=MODULOS.indexOf(m),s=MODULOS[i+1],w={parto:'bucerro',leche:'ordeno',finca:'bano',conocer:'hato'}[m.id],fw=w&&foto(w);
    return`<section class="sec"><div class="w lec"><button data-mod="">${L('Todos los temas','All topics')}</button><h1 style="margin-top:18px">${T(m.t)}</h1><img class="foto" src="fotos/${m.foto}.jpg" alt="">
    ${m.razas?`<ul class="lista">${RAZAS.map(r=>{const f=foto(r[3]);return`<li class="raza ${f?'':'sin'}">${f?`<img src="${esc(src(f))}" alt="${esc(r[0])}" loading="lazy" data-q>`:''}<div><h3 style="margin:0">${r[0]}</h3><small>${T(r[1])}</small><br>${T(r[2])}</div></li>`}).join('')}</ul>`:''}
    ${m.plan?`<h3>${L('Calendario sanitario de guía','Guide health calendar')}</h3><table>${PLAN.map(p=>`<tr><th style="width:38%">${T(p[0])}</th><td>${T(p[1])}</td></tr>`).join('')}</table><p class="mut">${L('Es una guía. El plan de su finca lo hace un médico veterinario.','This is a guide. A veterinarian should write your farm’s plan.')}</p>`:''}
    ${m.s.map((x,j)=>`<h3>${T(x[0])}</h3><p>${T(x[1])}</p>${j===1&&fw?`<img class="foto" src="${esc(src(fw))}" alt="" loading="lazy" data-q>`:''}`).join('')}
    <div class="fila" style="margin-top:26px"><button class="p" data-mod="${s?s.id:'quiz'}">${s?L('Sigue: ','Next: ')+T(s.t):L('Hacer el examen','Take the test')}</button></div></div></section>`}
  return`<section class="sec"><div class="w"><h2>${L('Aprender a criar búfalos','Learn to raise buffalo')}</h2><div class="mods">${MODULOS.map(m=>`<button class="mod" data-mod="${m.id}"><img src="fotos/${m.foto}.jpg" alt="" loading="lazy"><span><b>${T(m.t)}</b>${T(m.r)}</span></button>`).join('')}<button class="mod" data-mod="quiz"><img src="fotos/manso.jpg" alt="" loading="lazy"><span><b>${L('Examen','Test')}</b>${L(QUIZ.length+' preguntas para saber cuánto aprendió.',QUIZ.length+' questions to see how much you learned.')}</span></button></div>
  ${fotos.length?`<h2 style="margin-top:34px">${L('Búfalos del mundo','Buffalo around the world')}</h2><div class="gal">${fotos.map(f=>`<figure><img src="${esc(src(f))}" alt="${esc(f.titulo)}" loading="lazy" data-q><small>${esc(f.autor)}, <a href="${esc(f.pagina)}" target="_blank" rel="noopener">${esc(f.licencia)}</a></small></figure>`).join('')}</div>`:''}
  <h2 style="margin-top:34px">${L('Fuentes','Sources')}</h2><ul>${FUENTES.map(f=>`<li>${f[1]?`<a href="${f[1]}" target="_blank" rel="noopener">${f[0]}</a>`:f[0]}</li>`).join('')}</ul></div></section>`;
}
let qi=0,qb=0,qr=null;
function vQuiz(){
  if(qi>=QUIZ.length)return`<section class="sec"><div class="w lec"><h1>${qb} ${L('de','out of')} ${QUIZ.length}</h1><p>${qb>=QUIZ.length*.8?L('Muy bien. Ya maneja lo principal de la cría de búfalos.','Very good. You know the essentials of raising buffalo.'):L('Repase los temas y vuelva a intentarlo.','Review the topics and try again.')}</p><div class="fila"><button class="p" data-a="otra">${L('Repetir','Try again')}</button><button data-mod="">${L('Volver a los temas','Back to topics')}</button></div></div></section>`;
  const q=QUIZ[qi];return`<section class="sec"><div class="w lec"><button data-mod="">${L('Todos los temas','All topics')}</button><p class="mut" style="margin-top:18px">${L('Pregunta','Question')} ${qi+1} ${L('de','of')} ${QUIZ.length}</p><h2>${T(q[0])}</h2>${q[1].map((o,i)=>`<button class="op ${qr==null?'':i===q[2]?'ok':i===qr?'no':''}" data-op="${i}" ${qr==null?'':'disabled'}>${T(o)}</button>`).join('')}${qr!=null?`<p><b>${qr===q[2]?L('Correcto.','Correct.'):L('No es esa.','Not that one.')}</b> ${T(q[3])}</p><button class="p" data-a="sig">${L('Seguir','Continue')}</button>`:''}</div></section>`;
}

/* ---------- Calculadoras ---------- */
let cv={};
const inp=(id,l,v,t='number')=>`<label>${l}<input id="${id}" type="${t}" ${t==='number'?'min="0" step="any" inputmode="decimal"':''} value="${esc(cv[id]??v)}"></label>`;
const CALC=()=>[
 ['parto',L('¿Cuándo pare la búfala?','When will she calve?'),inp('c1f',L('Fecha del servicio','Service date'),hoy(),'date')+`<label>${L('Tipo','Type')}<select id="c1t"><option value="r">${L('De río (Murrah, Mediterránea, Jafarabadi)','River (Murrah, Mediterranean, Jafarabadi)')}</option><option value="p" ${cv.c1t==='p'?'selected':''}>Carabao</option></select></label>`,g=>{const f=g('c1f');if(!f)return'';const p=mas(f,g('c1t')==='p'?330:+db.cfg.gest||310);return`<p>${L('Parto probable','Calving due')}<br><b>${ff(p)}</b></p><p>${L('Palpar desde el','Check from')} ${ff(mas(f,60))}</p><p>${L('Secar el','Dry off on')} ${ff(mas(p,-60))}</p><p>${L('A maternidad el','To maternity on')} ${ff(mas(p,-15))}</p><small>${L('Puede adelantarse o atrasarse unos 10 días.','It can come about 10 days early or late.')}</small>`}],
 ['leche',L('Leche de búfala o de vaca','Buffalo or cow milk'),`<div class="g2">${inp('c2l',L('Litros al día','Litres a day'),50)+inp('c2b',L('Precio litro búfala','Buffalo price per litre'),db.cfg.litro)+inp('c2v',L('Precio litro vaca','Cow price per litre'),1900)+inp('c2q',L('Precio kilo de queso','Cheese price per kilo'),28000)}</div>`,g=>{const l=+g('c2l'),b=l*30*g('c2b'),v=l*30*g('c2v'),m=Math.max(b,v,1);return`<div class="bar"><span>${L('Búfala, al mes','Buffalo, monthly')}</span><i style="width:${b/m*100}%"></i><b style="font-size:16px">${pesos(b)}</b></div><div class="bar"><span>${L('Vaca, al mes','Cow, monthly')}</span><i style="width:${v/m*100}%"></i><b style="font-size:16px">${pesos(v)}</b></div><p style="margin-top:10px">${L('Si hace queso con esa leche de búfala, vende','If you turn the buffalo milk into cheese, you sell')} <b>${pesos(l/5*30*g('c2q'))}</b> ${L('al mes, antes de gastos','a month, before costs')} (${num(l/5,1)} kg ${L('al día','a day')}).</p><small>${L('Los precios de vaca y queso son de ejemplo: ponga los de su zona.','Cow and cheese prices are examples: use your local ones.')}</small>`}],
 ['ceba',L('¿Me deja la ceba?','Does finishing pay?'),`<div class="g2">${inp('c3p',L('Peso de compra, kg','Purchase weight, kg'),220)+inp('c3c',L('Compra, $ por kilo','Purchase price per kg'),12000)+inp('c3g',L('Ganancia, g al día','Daily gain, g'),600)+inp('c3d',L('Días de ceba','Days on feed'),420)+inp('c3k',L('Costo por animal al día, $','Daily cost per head'),2500)+inp('c3v',L('Venta, $ por kilo','Sale price per kg'),9000)}</div>`,g=>{const pf=+g('c3p')+g('c3g')*g('c3d')/1000,co=g('c3p')*g('c3c'),ga=g('c3k')*g('c3d'),ve=pf*g('c3v'),u=ve-co-ga,mes=g('c3d')/30.4,eq=pf?(co+ga)/pf:0;return`<p>${L('Queda por animal','Profit per head')}<br><b style="color:${u<0?'var(--barro)':'inherit'}">${pesos(u)}</b></p><p>${L('Sale con','Finishes at')} ${num(pf)} kg. ${L('Venta','Sale')} ${pesos(ve)}, ${L('compra','purchase')} ${pesos(co)}, ${L('sostenimiento','upkeep')} ${pesos(ga)}.</p><p>${mes&&co?L('Rinde ','Returns ')+num(u/(co+ga)/mes*100,1)+L(' % mensual sobre lo invertido.','% a month on the money invested.'):''}</p><p>${L('Para no perder, venda a','To break even, sell at')} ${pesos(eq)} ${L('el kilo o más','per kilo or more')}.</p><small>${L('El flaco vale más por kilo que el gordo; por eso el precio de compra manda. No incluye animales muertos ni el valor de la tierra.','Light animals cost more per kilo than finished ones, so purchase price rules. Deaths and land cost are not included.')}</small>`}],
 ['carga',L('¿Cuántos búfalos me caben?','How many can I carry?'),`<div class="g2">${inp('c4h',L('Hectáreas de pasto','Hectares of grass'),30)+inp('c4k',L('Pasto verde por m², kg','Green grass per m², kg'),1)+inp('c4r',L('Días que descansa el potrero','Paddock rest days'),35)+inp('c4p',L('Peso promedio, kg','Average weight, kg'),450)}</div>`,g=>{const n=g('c4p')&&g('c4r')?g('c4h')*10000*g('c4k')*.5/(+g('c4r'))/(g('c4p')*.12):0;return`<p>${L('Le caben unos','You can carry about')}<br><b>${num(Math.floor(n))} ${L('búfalos','buffalo')}</b></p><p>${num(g('c4h')>0?n/g('c4h'):0,1)} ${L('por hectárea','per hectare')}. ${L('En verano calcule otra vez con el pasto que haya.','Recalculate in the dry season with the grass available.')}</p><small>${L('Corte y pese varios cuadros de 1 m². Se cuenta que comen 12 % de su peso en pasto verde y que aprovechan la mitad.','Cut and weigh several 1 m² squares. Assumes they eat 12% of body weight in green grass and use half of it.')}</small>`}],
 ['hato',L('¿Cuánto crece el hato?','How will the herd grow?'),`<div class="g2">${inp('c5b',L('Búfalas hoy','Cows today'),20)+inp('c5n',L('Natalidad, %','Calving rate, %'),80)+inp('c5m',L('Muerte de crías, %','Calf deaths, %'),6)+inp('c5d',L('Descarte de búfalas al año, %','Cows culled a year, %'),8)}</div>`,g=>{let b=+g('c5b'),j=[0,0,0],machos=0,h='';for(let y=1;y<=6;y++){const c=b*g('c5n')/100*(1-g('c5m')/100);machos+=c/2;b=b*(1-g('c5d')/100)+j[2];j=[c/2,j[0],j[1]];h+=`<tr><td>${L('Año','Year')} ${y}</td><td class="n">${num(b)}</td><td class="n">${num(j[0]+j[1]+j[2])}</td><td class="n">${num(c/2)}</td></tr>`}return`<table><tr><th></th><th class="n">${L('Búfalas','Cows')}</th><th class="n">${L('Hembras jóvenes','Young females')}</th><th class="n">${L('Machos para vender','Males to sell')}</th></tr>${h}</table><small>${L('Deja todas las hembras y las cuenta como búfalas a los 3 años.','Keeps every female and counts them as cows at 3 years.')}</small>`}],
 ['calostro',L('Calostro y butoros','Colostrum and bulls'),`<div class="g2">${inp('c6k',L('Peso del bucerro, kg','Calf weight, kg'),38)+inp('c6b',L('Búfalas para servicio','Cows to breed'),60)}</div>`,g=>`<p>${L('Calostro en las primeras 24 horas','Colostrum in the first 24 hours')}<br><b>${num(g('c6k')*.1,1)} L</b></p><p>${L('Butoros que necesita','Bulls you need')}<br><b>${Math.ceil(g('c6b')/30)}</b></p><small>${L('El calostro, en varias tomas y la primera antes de 6 horas. Un butoro por cada 30 búfalas.','Give colostrum in several feeds, the first within 6 hours. One bull per 30 cows.')}</small>`]];
const vCalc=()=>`<section class="sec"><div class="w"><h2>${L('Calculadoras','Calculators')}</h2><div class="two">${CALC().map(c=>`<div><h3>${c[1]}</h3>${c[2]}<div class="res" id="r-${c[0]}"></div></div>`).join('')}</div></div></section>`;
const calcular=()=>{const g=id=>$('#'+id)?.value??'';CALC().forEach(c=>{const r=$('#r-'+c[0]);if(r)r.innerHTML=c[3](g)})};

const vNoticias=()=>`<section class="sec"><div class="w"><div class="fila entre"><h2>${L('Noticias de búfalos','Buffalo news')}</h2><button data-a="refrescar">${L('Buscar de nuevo','Search again')}</button></div><p class="mut">${noticias?.actualizado?L('Actualizado ','Updated ')+hace(noticias.actualizado):''}</p>${lista((noticias?.noticias||[]).slice().sort((a,b)=>(b.idioma===idi)-(a.idioma===idi)||b.fecha.localeCompare(a.fecha)))}
 <p><a href="https://news.google.com/search?q=${encodeURIComponent(L('búfalos ganadería Colombia','water buffalo farming'))}&hl=${idi==='en'?'en-US':'es-419'}" target="_blank" rel="noopener">${L('Buscar en vivo en Google Noticias','Search live on Google News')}</a></p></div></section>`;

/* ---------- Pintar ---------- */
const MENU=()=>[['hoy',L('Hoy','Today'),'sombra'],['hato',L('Mi hato','My herd'),'corral'],['aprender',L('Aprender','Learn'),'manso'],['calc',L('Cálculos','Calculators'),'inundado'],['noticias',L('Noticias','News'),'laguna']];
let tHero;
function pintar(){
  document.documentElement.lang=idi;
  $('#b-idi').textContent=idi==='es'?'English':'Español';$('#b-act').textContent=cargando?L('Buscando…','Loading…'):L('Actualizar','Refresh');
  $('#menu').innerHTML=MENU().map(m=>`<button data-v="${m[0]}" class="${m[0]===vista?'on':''}" ${m[0]===vista?'aria-current="page"':''}><img src="fotos/${m[2]}.jpg" alt="">${m[1]}</button>`).join('');
  $('#vista').innerHTML={hoy:vHoy,hato:vHato,aprender:vAprender,calc:vCalc,noticias:vNoticias}[vista]();
  $('#pie').innerHTML=`${L('Hecho por Vibras Positivas HM, Caucasia, Antioquia.','Made by Vibras Positivas HM, Caucasia, Antioquia.')} <a href="https://wa.me/573117700431" target="_blank" rel="noopener">WhatsApp 311 770 0431</a><br><small style="color:#cfe3d5">${L('Esta app orienta; no reemplaza al médico veterinario ni al ICA.','This app is a guide; it does not replace a veterinarian or ICA.')}</small>`;
  $$('img[data-q]').forEach(i=>i.onerror=()=>i.closest('figure')?i.closest('figure').remove():i.remove());
  if(vista==='calc')calcular();
  clearInterval(tHero);
  if(vista==='hoy'){let k=0;const im=$$('#hero img'),rl=()=>{const e=$('#reloj');if(e)e.textContent=new Date().toLocaleString(idi==='en'?'en-GB':'es-CO',{timeZone:'America/Bogota',weekday:'long',day:'numeric',month:'long',hour:'numeric',minute:'2-digit'})};rl();tHero=setInterval(()=>{im[k].classList.remove('on');k=(k+1)%im.length;im[k].classList.add('on');rl()},5000)}
}
const ir=(v,o={})=>{vista=v;ficha=o.ficha||null;modulo=o.mod||null;pintar();scrollTo(0,0)};
async function traer(){
  if(cargando)return;cargando=true;$('#b-act').textContent=L('Buscando…','Loading…');
  const j=async f=>{for(const b of[RAW,''])try{const r=await fetch(b+f+(b?'?t='+Date.now():''),{cache:'no-store'});if(r.ok)return await r.json()}catch{}return null};
  const[n,f]=await Promise.all([j('data/noticias.json'),j('data/fotos.json')]);
  if(Array.isArray(n?.noticias))noticias=n;if(Array.isArray(f?.fotos))fotos=f.fotos;cargando=false;
  if(['hoy','noticias'].includes(vista)||(vista==='aprender'&&modulo!=='quiz'))pintar();else $('#b-act').textContent=L('Actualizar','Refresh');
}
function bajar(nombre,txt,tipo){const u=URL.createObjectURL(new Blob([txt],{type:tipo})),a=document.createElement('a');a.href=u;a.download=nombre;a.click();setTimeout(()=>URL.revokeObjectURL(u),2e4)}
const csv=f=>'\ufeff'+f.map(r=>r.map(c=>{c=String(c??'');if(/^[=+\-@]/.test(c)&&isNaN(c))c="'"+c;return'"'+c.replace(/"/g,'""')+'"'}).join(';')).join('\r\n');
function demo(){
  const H=hoy(),n=(num,nombre,sexo,raza,d,x={})=>({id:uid(),estado:'activo',num,nombre,sexo,raza,nac:mas(H,-d),pesoNac:'38',madre:'',padre:'',lote:x.lote||'La Vega',din:'',repro:x.repro||'no',ev:(x.ev||[]).map(e=>({id:uid(),...e}))});
  const e=(t,d,x)=>({t,f:mas(H,-d),...x});
  const T1=n('001','Sultán','M','Murrah',2000,{repro:'si',ev:[e('peso',40,{kg:'780'})]});
  const l=[T1,n('010','Lucero','H','Murrah',1700,{ev:[e('parto',700,{res:'viva'}),e('parto',330,{res:'viva'}),e('secado',62),e('servicio',298,{tipo:'monta',toro:T1.id}),e('palpa',230,{res:'P'})]}),
   n('011','Canela','H','Mediterránea',1480,{ev:[e('parto',500,{res:'viva'}),e('parto',120,{res:'viva'})]}),n('012','Mora','H','Murrah',1270,{ev:[e('parto',290,{res:'viva'}),e('servicio',245,{tipo:'monta',toro:T1.id}),e('palpa',180,{res:'P'})]}),
   n('013','Estrella','H','Murrah',1080,{ev:[e('parto',95,{res:'viva'}),e('servicio',58,{tipo:'monta',toro:T1.id})]}),n('020','Niebla','H','Murrah',620,{lote:'El Alto',ev:[e('peso',90,{kg:'290'}),e('peso',10,{kg:'338'})]}),
   n('030','','H','Mediterránea',120),n('031','','M','Murrah',95),n('032','','M','Murrah',290,{lote:'El Alto',ev:[e('peso',60,{kg:'150'}),e('peso',5,{kg:'186'})]})];
  l[6].madre=l[2].id;l[7].madre=l[4].id;l[7].padre=l[6].padre=T1.id;l[8].madre=l[3].id;l[8].padre=T1.id;
  const le=[];for(let d=0;d<30;d++)[[2,7.2],[3,3.6],[4,8.1]].forEach(([i,b])=>le.push({id:uid(),a:l[i].id,f:mas(H,-d),l:+(b+Math.sin(d*1.7+i)*.7).toFixed(1)}));
  db={...VACIO(),demo:1,finca:L('Bufalera de ejemplo','Sample buffalo farm'),an:l,leche:le,cuentas:[{id:uid(),tipo:'i',f:H,cat:'Venta de leche',det:'',valor:1980000},{id:uid(),tipo:'g',f:H,cat:'Comida y sal',det:'',valor:420000},{id:uid(),tipo:'g',f:H,cat:'Jornales',det:'',valor:650000}]};guardar();ir('hoy');
}
const vaciar=()=>{db=VACIO();guardar();ir('hoy')};
const ACC={
 nuevo:()=>{if(db.demo){preguntar(L('Está en el hato de ejemplo. ¿Lo borro y empieza el suyo?','You are in the sample herd. Delete it and start yours?'),L('Sí, empezar el mío','Yes, start mine'),()=>{vaciar();ir('hato');formaAnimal()});return}vista='hato';sub='animales';formaAnimal()},
 demo,borrardemo:vaciar,volver:()=>ir('hato'),editar:()=>formaAnimal(por(ficha)),
 borrar:()=>{const a=por(ficha);preguntar(L('¿Borrar a ','Delete ')+nom(a)+L(' y toda su historia? No se puede deshacer.',' and its whole history? This cannot be undone.'),L('Borrar','Delete'),()=>{const ids=a.ev.map(e=>e.id);db.an=db.an.filter(x=>x!==a);db.leche=db.leche.filter(x=>x.a!==a.id);db.cuentas=db.cuentas.filter(c=>!c.ev||!ids.includes(c.ev));guardar();ir('hato')})},
 vacunar:()=>forma(L('Anotar a todo el hato','Record for the whole herd'),[F(),{k:'t',l:L('Qué se hizo','What was done'),o:[['vacuna',L('Vacuna','Vaccine')],['purga',L('Purga o baño','Deworming or dip')]]},{k:'prod',l:L('Producto','Product'),v:'Aftosa',req:1},{k:'gr',l:L('A quiénes','Which animals'),o:[['todos',L('Todos los activos','All active')],['crias',L('Solo bucerros','Calves only')],['adultos',L('Mayores de 10 meses','Over 10 months')]]},{k:'retiro',l:L('Días de retiro según el rótulo','Withdrawal days on the label'),t:'number'}],{},o=>{
   if(/bruc/i.test(o.prod))return L('La de brucelosis se anota animal por animal: solo va en hembras de 3 a 9 meses.','Record brucellosis one by one: only for females of 3 to 9 months.');
   const x=act().filter(a=>(!a.nac||a.nac<=o.f)&&(o.gr==='todos'||((meses(a)??99)<10)===(o.gr==='crias')));if(!x.length)return L('No hay animales en ese grupo.','No animals in that group.');x.forEach(a=>a.ev.push({id:uid(),t:o.t,f:o.f,prod:o.prod,retiro:o.retiro}))}),
 leche:formaLeche,lechetot:()=>forma(L('Total del día','Daily total'),[F(),{k:'l',l:L('Litros','Litres'),t:'number',req:1,min:.1}],{},o=>{if(db.leche.some(x=>x.f===o.f&&x.a!=='T'))return L('Ese día ya tiene ordeño por búfala.','That day already has per-cow records.');db.leche=db.leche.filter(x=>!(x.a==='T'&&x.f===o.f));db.leche.push({id:uid(),a:'T',f:o.f,l:+o.l})}),
 ingreso:()=>formaCuenta('i'),gasto:()=>formaCuenta('g'),imprimir:()=>print(),refrescar:traer,
 ajustes:()=>forma(L('Ajustes','Settings'),[{k:'finca',l:L('Nombre de la finca','Farm name')},{k:'gest',l:L('Días de gestación (305 a 315)','Gestation days (305 to 315)'),t:'number',req:1},{k:'litro',l:L('Precio del litro, $','Price per litre, COP'),t:'number',req:1}],{finca:db.finca,...db.cfg},o=>{if(o.gest<290||o.gest>345)return L('La gestación va de 290 a 345 días.','Gestation runs from 290 to 345 days.');db.finca=o.finca;db.cfg.gest=+o.gest;db.cfg.litro=+o.litro}),
 todo:()=>preguntar(L('¿Borrar todo el hato, la leche y las cuentas? No se puede deshacer.','Delete the whole herd, milk and accounts? This cannot be undone.'),L('Borrar todo','Delete everything'),vaciar),
 csv:()=>bajar('inventario-bufalos-'+hoy()+'.csv',csv([['Número','Nombre','DIN','Sexo','Raza','Nacimiento','Categoría','Estado','Último peso kg','Parto probable','Madre','Padre','Lote'],...db.an.map(a=>[a.num,a.nombre,a.din,a.sexo,a.raza,a.nac,cat(a),estado(a)[0],peso(a),a.sexo==='H'&&a.estado==='activo'?repro(a).pp:'',por(a.madre)?.num,por(a.padre)?.num,a.lote])]),'text/csv'),
 csvev:()=>bajar('historia-bufalos-'+hoy()+'.csv',csv([['Fecha','Animal','Qué','Detalle'],...db.an.flatMap(a=>a.ev.map(e=>[e.f,nom(a),EV()[e.t]?.[0],detalle(e)])).sort((x,y)=>y[0].localeCompare(x[0]))]),'text/csv'),
 copia:()=>bajar('copia-bufalos-pro-'+hoy()+'.json',JSON.stringify(db),'application/json'),
 wa:()=>{const A=act(),av=avisos().slice(0,6),t=[`*${db.finca||'Búfalos Pro'}* ${ff(hoy())}`,`${L('Búfalos','Buffalo')}: ${A.length}`,`${L('Preñadas','Pregnant')}: ${A.filter(a=>a.sexo==='H'&&repro(a).e==='prenada').length}`,`${L('En leche','Milking')}: ${A.filter(a=>a.sexo==='H'&&repro(a).lact).length}`,av.length?'\n'+L('Pendiente:','To do:'):'',...av.map(x=>`- ${x.t}: ${nom(x.a)} (${ff(x.f)})`)].filter(Boolean).join('\n');open('https://wa.me/?text='+encodeURIComponent(t),'_blank','noopener')},
 otra:()=>{qi=qb=0;qr=null;pintar()},sig:()=>{qi++;qr=null;pintar()}
};
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||b.closest('dialog'))return;const d=b.dataset;
  if(b.id==='b-idi'){idi=idi==='es'?'en':'es';try{localStorage.setItem('bp-idioma',idi)}catch{}pintar()}
  else if(b.id==='b-act')traer();
  else if(d.v)ir(d.v);else if(d.a)ACC[d.a]?.();
  else if(d.fil){filtro=d.fil;busca='';sub='animales';ir('hato')}
  else if(d.sub){sub=d.sub;pintar()}
  else if(d.ver)ir('hato',{ficha:d.ver});
  else if('mod'in d){if(d.mod==='quiz'){qi=qb=0;qr=null}ir('aprender',{mod:d.mod})}
  else if(d.ev)formaEvento(por(ficha),d.ev);
  else if(d.bev)preguntar(L('¿Quitar este registro?','Remove this record?'),L('Quitar','Remove'),()=>borrarEvento(por(ficha),d.bev));
  else if(d.bcu)preguntar(L('¿Quitar esta cuenta?','Remove this entry?'),L('Quitar','Remove'),()=>{db.cuentas=db.cuentas.filter(x=>x.id!==d.bcu);guardar();pintar()});
  else if(d.op){qr=+d.op;if(qr===QUIZ[qi][2])qb++;pintar()}
});
document.addEventListener('input',e=>{const t=e.target;if(t.id==='busca'){busca=t.value;$('#filas').innerHTML=filas()}else if(t.id==='filtro'){filtro=t.value;$('#filas').innerHTML=filas()}else if(/^c\d/.test(t.id)){cv[t.id]=t.value;calcular()}});
document.addEventListener('change',async e=>{if(e.target.id!=='restaurar')return;const f=e.target.files[0];e.target.value='';if(!f)return;let d;try{d=JSON.parse(await f.text())}catch{}if(!valido(d))return avisar(L('Ese archivo no es una copia de Búfalos Pro','That file is not a Búfalos Pro backup'));preguntar(L(`La copia trae ${d.an.length} animales y reemplaza lo que hay ahora. ¿Seguir?`,`The backup has ${d.an.length} animals and replaces what is here now. Continue?`),L('Recuperar','Restore'),()=>{db=norm(d);guardar();ir('hoy');avisar(L('Copia recuperada','Backup restored'))})});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!dlg.open&&['hoy','noticias'].includes(vista))traer()});
(async()=>{idb=await abrir();const d=await leer();if(valido(d))db=norm(d);cargando=true;pintar();cargando=false;traer();try{navigator.storage?.persist?.()}catch{}
 if('serviceWorker'in navigator&&/^(localhost|.*\.(netlify\.app|github\.io))$/.test(location.hostname))navigator.serviceWorker.register('sw.js').catch(()=>{})})();
}
