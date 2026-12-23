// Robot de Búfalos Pro (Vibras Positivas HM): noticias cada 30 minutos ; las fotos de Wikimedia Commons ya están revisadas y fijas.
import { writeFileSync, readFileSync, existsSync, mkdirSync, rmSync, readdirSync } from "node:fs";
import { execSync } from "node:child_process";
const BUSQUEDAS=[["búfalos ganadería Colombia","es"],["Asobúfalos","es"],["precio búfalos subasta","es"],["leche de búfala","es"],["bufalinos ICA","es"],["bufaleros Córdoba OR Sucre OR Antioquia OR Santander","es"],["water buffalo farming","en"],["buffalo milk mozzarella producers","en"]];
const B=/buffal|b[uú]fal|bufal|bubal|carabao|kerbau|kalabaw|murrah/i;
const FOTOS=[["Murrah buffalo","murrah",/murrah/i],["Murrah","murrah",/murrah/i],["bufala mediterranea italiana","mediterranea",/buf[ae]l/i],["bufale Paestum OR Caserta OR Battipaglia","mediterranea",/bufal[aei]/i],["Italian water buffalo","mediterranea",/buffalo/i],["Jafarabadi buffalo","jafarabadi",/jaf+[ae]r+abadi/i],["carabao","carabao",/carabao|kalabaw/i],["buffalo calf India","bucerro",/cal(f|ves)|baby/i],["water buffalo calf","bucerro",/cal(f|ves)|baby/i],["milking buffalo","ordeno",/milk/i],["water buffalo herd","hato",B],["domestic water buffalo farm","hato",B],["water buffaloes bathing","bano",B],["water buffalo mud","bano",B],["búfalos de agua","colombia",/b[uú]falos?/i],["búfalo Colombia","colombia",/b[uú]falos?/i]];
// Fotos revisadas que no sirven
const VETADAS=/^(sin vetadas)$/i;
const UA={"User-Agent":"BufalosProBot/1.0 (Vibras Positivas HM; github.com/haroldco45/bufalos-pro)"};
const espera=ms=>new Promise(r=>setTimeout(r,ms));
// Wikimedia limita las descargas seguidas: va despacio y reintenta
async function pedir(u){let r;for(let i=0;i<4;i++){r=await fetch(u,{headers:UA});if(r.ok)return r;if(r.status!==429&&r.status<500)break;await espera(Math.min(30,+r.headers.get("retry-after")||6*(i+1))*1000);}throw new Error(r.status+" "+new URL(u).host);}
const palabras=t=>new Set(t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").split(/[^a-z0-9]+/).filter(w=>w.length>3));
export const parecidas=(a,b)=>{const x=palabras(a),y=palabras(b);let n=0;for(const w of x)if(y.has(w))n++;return n>=3&&n/Math.min(x.size,y.size)>=.5;};
const hora=()=>new Date().toLocaleString("sv-SE",{timeZone:"America/Bogota"}).replace(" ","T")+"-05:00";
const limpiar=s=>(s||"").replace(/<!\[CDATA\[|\]\]>/g,"").replace(/<[^>]+>/g,"").replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&nbsp;/g," ").replace(/&amp;/g,"&").trim();
const tag=(x,t)=>{const m=x.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`));return m?limpiar(m[1]):"";};
export const sirve=t=>/b[uú]fal[oa]s?\b|bufalin|bufaler|asob[uú]falos|bucerr|water buffalo|buffalo (milk|farm|meat|calf|herd|cheese|mozzarella)|murrah/i.test(t)
 &&!/buffalo bill|bills|sabres|buffalo wild|buffalo wings|nueva york|new york|N\.?Y\.?\b|bisonte|bison|grill|f[uú]tbol|baloncesto|rugby|receta|recipe|cape buffalo|b[uú]falo africano|cacer[ií]a/i.test(t);
async function noticias([q,idioma]){
 const en=idioma==="en";
 const r=await fetch(`https://news.google.com/rss/search?q=${encodeURIComponent(q+" when:30d")}&hl=${en?"en-US":"es-419"}&gl=${en?"US":"CO"}&ceid=${en?"US:en":"CO:es-419"}`,{headers:UA});
 if(!r.ok)throw new Error(q+" "+r.status);
 return [...(await r.text()).matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0,12).map(([,it])=>{
  const fuente=tag(it,"source");let titulo=tag(it,"title");
  if(fuente&&titulo.endsWith(" - "+fuente))titulo=titulo.slice(0,-(fuente.length+3));
  return {titulo,enlace:tag(it,"link"),fuente,fecha:new Date(tag(it,"pubDate")).toISOString(),idioma};
 });
}
async function buscarFotos(q,re){
 const pag={};let sigue={},ocupado=0;
 for(let v=0;v<18&&sigue;v++){const r=await pedir("https://commons.wikimedia.org/w/api.php?"+new URLSearchParams({...sigue,action:"query",format:"json",generator:"search",gsrsearch:q+" filetype:bitmap",gsrnamespace:"6",gsrlimit:"30",prop:"imageinfo",iiprop:"url|size|extmetadata|mime",iiextmetadatafilter:"Artist|LicenseShortName",iiurlwidth:"1280"}));
  const j=await r.json();if(j.error){if(/busy|try again/i.test(j.error.info)&&++ocupado<6){await espera(9000);continue;}throw new Error(j.error.info);}for(const p of Object.values(j.query?.pages||{}))pag[p.pageid]={...pag[p.pageid],...p};sigue=j.continue;if(sigue?.gsroffset&&!sigue.iistart&&!sigue.iicontinue)break;}
 return Object.values(pag).sort((a,b)=>a.index-b.index).map(p=>{const i=p.imageinfo?.[0]||{},m=i.extmetadata||{};
  return {titulo:p.title,thumb:i.thumburl,pagina:i.descriptionurl,ancho:i.width,alto:i.height,mime:i.mime,autor:limpiar(m.Artist?.value).slice(0,80)||"Wikimedia Commons",licencia:limpiar(m.LicenseShortName?.value)};
 }).filter(f=>f.thumb&&/jpe?g/i.test(f.mime||"")&&f.ancho>=700&&f.ancho>=f.alto&&/(CC|Public domain|PD)/i.test(f.licencia)&&re.test(f.titulo)
  &&!/\b(map|logo|drawing|painting|stamp|statue|sculpture|skull|skeleton|syncerus|cape|african|africa|bison|wild|zoo|bill|new york|ny|slaughter\w*|carcass|curry|cheese|mozzarella|museum|beetle|toy|poster|coin|festival|race|racing|fight\w*)\b/i.test(f.titulo));
}
async function main(){
 const prev=existsSync("data/noticias.json")?JSON.parse(readFileSync("data/noticias.json","utf8")):{noticias:[]};
 const nuevas=[];
 for(const b of BUSQUEDAS){try{nuevas.push(...await noticias(b));}catch(e){console.error("Noticias:",e.message);}}
 if(nuevas.length){
  const vistos=new Set(),limite=Date.now()-45*864e5;
  const lista=[...nuevas,...(prev.noticias||[])].filter(n=>{const k=n.titulo.toLowerCase();return sirve(n.titulo)&&new Date(n.fecha)>limite&&!vistos.has(k)&&vistos.add(k);})
   .sort((a,b)=>b.fecha.localeCompare(a.fecha)).reduce((l,n)=>l.some(x=>parecidas(x.titulo,n.titulo))?l:[...l,n],[]).slice(0,40);
  writeFileSync("data/noticias.json",JSON.stringify({actualizado:hora(),noticias:lista},null,1));
  console.log("Noticias:",lista.length);
 }
 const fp=existsSync("data/fotos.json")?JSON.parse(readFileSync("data/fotos.json","utf8")):null;
 // Fotos ya revisadas a mano: no se tocan, salvo que se pida con forzar_fotos=1
 if(fp?.revisadas&&process.env.FORZAR_FOTOS!=="1")return;
 // Las fotos que ya sirven se quedan; solo se buscan los temas que tengan menos de 2
 const forzar=process.env.FORZAR_FOTOS==="1";
 const out=forzar?[]:(fp?.fotos||[]).filter(f=>existsSync(f.archivo)&&!VETADAS.test(f.titulo));
 const faltan=t=>out.filter(f=>f.tema===t).length<2;
 if(!FOTOS.some(f=>faltan(f[1])))return;
 mkdirSync("fotos/web",{recursive:true});
 const antes=out.length,usados=new Set(out.map(f=>f.titulo)),fallos=[];
 for(const [q,tema,re] of FOTOS){if(!faltan(tema))continue;try{
  for(const f of await buscarFotos(q,re)){
   const titulo=f.titulo.replace(/^File:|\.jpe?g$/gi,"");
   if(!faltan(tema))break;if(usados.has(titulo)||VETADAS.test(titulo))continue;
   let r;try{await espera(2500);r=await pedir(f.thumb);}catch(e){fallos.push(tema+": "+e.message);continue;}
   usados.add(titulo);let k=1;while(out.some(x=>x.archivo===`fotos/web/${tema}-${k}.jpg`))k++;const archivo=`fotos/web/${tema}-${k}.jpg`;
   writeFileSync(archivo,Buffer.from(await r.arrayBuffer()));out.push({archivo,tema,titulo,autor:f.autor,licencia:f.licencia,pagina:f.pagina});}
 }catch(e){console.error("Fotos:",q,e.message);fallos.push(tema+": "+e.message);}}
 console.log("Fallos:",fallos);if(!out.length||(out.length===antes&&!forzar))return;
 for(const a of readdirSync("fotos/web"))if(!out.some(f=>f.archivo.endsWith("/"+a)))rmSync("fotos/web/"+a);
 try{execSync("command -v mogrify||(sudo apt-get update -qq&&sudo apt-get install -y -qq imagemagick)",{shell:"/bin/bash"});execSync("mogrify -resize '1100x1100>' -strip -quality 78 fotos/web/*.jpg",{shell:"/bin/bash"});}catch(e){console.error("ImageMagick:",e.message);}
 writeFileSync("data/fotos.json",JSON.stringify({v:5,fecha:new Date().toISOString(),fotos:out},null,1));console.log("Fotos:",out.length);
}
if(process.argv[1]?.endsWith("robot.mjs"))await main();
