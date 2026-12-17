// MODO EDICIÓN — solo se inyecta en http://127.0.0.1:4174/preview/ (nunca en dist/).
(()=>{const demo=!!window.__DEMO__;let open=false,skip=false;
const $=(t,p={},...k)=>{const e=document.createElement(t);for(const[a,v]of Object.entries(p))a==='value'?0:a.startsWith('on')?e.addEventListener(a.slice(2),v):e.setAttribute(a,v);for(const c of k.flat())e.append(c?.nodeType?c:document.createTextNode(c??''));if(p.value!==undefined)e.value=p.value;return e};
document.head.append($('style',{},"#eb{position:fixed;right:12px;bottom:12px;z-index:50;font:700 12px Arial;padding:10px 14px;background:#1f5fa8;color:#fff;border:0;border-radius:4px;cursor:pointer}#ep{position:fixed;right:0;top:0;bottom:0;width:310px;max-width:100%;z-index:49;background:#f3f4f6;color:#1d2024;font:13px system-ui;padding:12px 12px 70px;overflow:auto;border-left:3px solid #1f5fa8;display:none}#ep.on{display:block}#ep label{display:block;font-weight:600;margin-top:8px}#ep input:not([type=file]),#ep textarea,#ep select{width:100%;padding:5px;border:1px solid #999;font:400 13px system-ui}#ep textarea{min-height:80px}#ep button{margin:6px 4px 0 0;padding:5px 9px}#ep h4{margin:12px 0 0}#ep small{color:#555}@media(max-width:700px){#ep{top:auto;height:55vh;width:100%;border-left:0;border-top:3px solid #1f5fa8}}"));
const P=$('aside',{id:'ep'}),B=$('button',{id:'eb',onclick:()=>{open=!open;P.classList.toggle('on',open);B.textContent=open?'✕ CERRAR':'✎ EDITAR';build()}},'✎ EDITAR');document.body.append(P,B);
const msg=t=>{const m=document.getElementById('em');if(m)m.textContent=t};
const ed=fn=>{fn();skip=true;__cam.redraw();skip=false;msg('● cambios sin guardar')};
const F=(o,k,l,a)=>$('label',{},l,$(a?'textarea':'input',{value:o[k]||'',oninput:e=>ed(()=>{o[k]=e.target.value;if(k==='img')o.thumb=''})}));
const S=(o,k,l,opts)=>$('label',{},l,$('select',{value:o[k]||'',onchange:e=>ed(()=>o[k]=e.target.value)},opts.map(x=>$('option',{value:x[0]},x[1]))));
const ST=[['published','Publicado'],['draft','Borrador (oculto)']];
async function up(f,it){if(!f)return;try{let p,th='',tp='image';
 if(demo){if(f.size>1.5e6)return alert('En la vista previa el límite es 1.5 MB');p=await new Promise(r=>{const fr=new FileReader();fr.onload=()=>r(fr.result);fr.readAsDataURL(f)})}
 else{const r=await fetch('/api/upload?name='+encodeURIComponent(f.name),{method:'POST',headers:{'X-RCC':'1'},body:f}).then(async r=>{if(!r.ok)throw Error(await r.text());return r.json()});p=r.path;th=r.thumb||'';tp=r.type||'image'}
 ed(()=>{if(tp==='image'){it.img=p;it.thumb=th}else it.url=p});build()}catch(e){alert(e.message)}}
async function save(){if(demo)return msg('Demo: en tu computadora esto se guarda en content/site.json');
 try{const r=await fetch('/api/content',{method:'PUT',headers:{'X-RCC':'1'},body:JSON.stringify(__cam.st().C)});if(!r.ok)throw Error(await r.text());msg('Guardado ✓')}catch(e){msg('Error: '+e.message)}}
function build(){if(!open||!window.__cam)return;const{C,path,item}=__cam.st(),si=C.sections.findIndex(x=>x.id===path[path.length-1]),s=C.sections[si],it=s&&item!=null?s.items[item]:null;
 const k=[$('b',{},'MODO EDICIÓN'),$('br'),$('small',{},demo?'Vista previa: los cambios viven solo en esta página.':'Editas lo que ves en la cámara. Pulsa Guardar para escribir content/site.json.')];
 if(!s)k.push($('h4',{},'Sitio'),F(C.meta,'title','Nombre'),F(C.meta,'subtitle','Subtítulo'),F(C.meta,'description','Descripción SEO',1),$('br'),$('small',{},'Entra a una sección con la cámara (MODE → PLAY) para editarla.'));
 else{k.push($('h4',{},'Página: '+s.title),F(s,'title','Título'),F(s,'intro','Introducción',1),S(s,'kind','Tipo',[['cover','Portada'],['text','Texto'],['list','Lista'],['album','Álbum'],['video','Video'],['music','Música'],['notes','Notas'],['contact','Contacto']]),S(s,'status','Estado',ST),
  $('button',{onclick:()=>{if(si>0){ed(()=>{[C.sections[si],C.sections[si-1]]=[C.sections[si-1],C.sections[si]]});build()}}},'Página ↑'),
  $('button',{onclick:()=>{if(si<C.sections.length-1){ed(()=>{[C.sections[si],C.sections[si+1]]=[C.sections[si+1],C.sections[si]]});build()}}},'Página ↓'),
  $('button',{onclick:()=>{ed(()=>s.items.push({id:Math.random().toString(36).slice(2,8),title:'Nuevo',text:'',status:'published'}));__cam.go(s.items.length-1);build()}},'+ Elemento'));
  if(it)k.push($('h4',{},'Elemento: '+it.title),F(it,'title','Título'),s.kind==='notes'?F(it,'date',"Fecha (ej. '26 12 16)"):'',F(it,'text','Texto',1),F(it,'url','Enlace (https:// o mailto:), video o audio'),F(it,'img','Imagen o GIF (ruta)'),F(it,'alt','Texto alternativo (accesibilidad)'),
   $('label',{},'Subir imagen, GIF o audio',$('input',{type:'file',accept:'image/*,audio/*',onchange:e=>up(e.target.files[0],it)})),S(it,'status','Estado',ST),
   $('button',{onclick:()=>{const i=item+1;if(i<s.items.length){ed(()=>{[s.items[item],s.items[i]]=[s.items[i],s.items[item]]});__cam.go(i)}}},'↓'),
   $('button',{onclick:()=>{const i=item-1;if(i>=0){ed(()=>{[s.items[item],s.items[i]]=[s.items[i],s.items[item]]});__cam.go(i)}}},'↑'),
   $('button',{onclick:()=>{if(confirm('¿Eliminar elemento?')){ed(()=>s.items.splice(item,1));__cam.go(null)}}},'Eliminar'))}
 k.push($('br'),$('button',{onclick:save,style:'background:#1f5fa8;color:#fff;border:0'},'Guardar'),$('small',{id:'em'},''));P.replaceChildren(...k)}
document.addEventListener('camchange',()=>{if(open&&!skip)build()});
})();
