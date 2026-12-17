(()=>{
const $=s=>document.querySelector(s),E=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const FONTS={mono:'"Lucida Console","Courier New",monospace',sans:'Verdana,Tahoma,sans-serif',serif:'Georgia,"Times New Roman",serif'};
const FILTERS=[
 {id:'ccd',name:"CCD '04",css:'contrast(1.15) saturate(1.35) sepia(.2) hue-rotate(-10deg) brightness(1.08)',stamp:['#ff8a1e','#ff5a00']},
 {id:'bw',name:'B&W',css:'grayscale(1) contrast(1.35) brightness(1.05)',stamp:['#f0f2f5','#000000']},
 {id:'sepia',name:'SEPIA',css:'sepia(.85) contrast(1.12) brightness(1.04)',stamp:['#ffb347','#5a2d00']},
 {id:'night',name:'NIGHT',css:'grayscale(1) sepia(1) hue-rotate(72deg) saturate(2.6) contrast(1.25) brightness(.95)',stamp:['#6bff8e','#0b7a28']}
];
let C,on=false,mode='REC',disp=0,zoom=1,path=[],item=null,sel=0,help=false,vid=false,boot=false,busy=false;
let cam=null,facing='user',flt=0,timerOn=false,cdown=0,roll=[],rollIdx=null,snd=false,ac=null,toastMsg='',toastTm=null,dir='fw',lv='',skipHash=false;

function beep(type){
 if(!snd)return;
 try{
  ac=ac||new(window.AudioContext||window.webkitAudioContext)();
  if(ac.state==='suspended')ac.resume();
  const t=ac.currentTime,tone=(f,d,w='square',g=.045,dt=0)=>{
   const o=ac.createOscillator(),v=ac.createGain();o.type=w;o.frequency.setValueAtTime(f,t+dt);
   v.gain.setValueAtTime(g,t+dt);v.gain.exponentialRampToValueAtTime(.0008,t+dt+d);
   o.connect(v);v.connect(ac.destination);o.start(t+dt);o.stop(t+dt+d);
  };
  if(type==='nav')tone(1850,.022,'square',.03);
  else if(type==='ok'){tone(1420,.035,'square',.04);tone(2120,.05,'square',.04,.038)}
  else if(type==='back')tone(920,.04,'triangle',.045);
  else if(type==='tick')tone(1250,.06,'square',.05);
  else if(type==='boot'){tone(880,.07,'triangle',.05,0);tone(1175,.07,'triangle',.05,.08);tone(1760,.13,'triangle',.055,.16)}
  else if(type==='off'){tone(1175,.07,'triangle',.045,0);tone(660,.11,'triangle',.045,.08)}
  else if(type==='shut'){
   const n=ac.sampleRate*.065,b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);
   for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/(n*.28));
   const s=ac.createBufferSource(),v=ac.createGain();s.buffer=b;v.gain.value=.14;s.connect(v);v.connect(ac.destination);s.start(t);
   tone(520,.02,'square',.04,.01);
  }
 }catch{}
}

function toast(m){toastMsg=m;clearTimeout(toastTm);render();toastTm=setTimeout(()=>{toastMsg='';render()},1600)}
const kids=id=>C.sections.filter(s=>s.parent===id),cur=()=>C.sections.find(s=>s.id===path[path.length-1]);
const tag=x=>x.status==='draft'?' [BORRADOR]':'',pad=n=>String(n).padStart(4,'0');
const entries=s=>s?[...kids(s.id).map(k=>({s:k,t:k.title+tag(k)})),...(s.items||[]).map((it,i)=>({it,i,t:it.title+tag(it)}))]
 :C.sections.filter(x=>!x.parent).map(k=>({s:k,t:k.title+tag(k)}));
const isGrid=s=>s&&s.kind==='album'&&!kids(s.id).length;
const safeUrl=u=>/^(https?:|mailto:)/i.test(u||'');
const isAudio=u=>/\.(mp3|ogg|wav|m4a)(\?|$)/i.test(u||'');
const emailOf=(it)=>{const m=/mailto:([^\s?]+)/i.exec(it.url||'')||/([a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,})/i.exec((it.url||'')+' '+(it.text||''));return m?m[1]:''};
const txt=t=>E(t).replace(/\n/g,'<br>');

function applyTheme(t={}){
 const r=document.documentElement.style;
 ['body','plastic','lcd','ink'].forEach(k=>t[k]&&r.setProperty('--'+k,t[k]));
 r.setProperty('--font',FONTS[t.font]||FONTS.mono);
 const hex=(t.body||'#c9cbcf').replace('#','');
 if(hex.length===6){
  const [R,G,B]=[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16)/255);
  const lum=.2126*R+.7152*G+.0722*B;
  $('#cam')?.classList.toggle('dark-body',lum<.42);
 }
}

function syncHash(){
 if(skipHash||!C)return;
 let h='';
 if(on&&!boot){
  if(mode==='CAM')h='#cam';
  else if(mode==='PLAY'){
   const seg=[...path];const s=cur();
   if(s&&item!=null&&s.items[item])seg.push(s.items[item].id||String(item));
   h=seg.length?'#'+seg.join('/'):'#menu';
  }
 }
 if((location.hash||'')!==h){try{history.replaceState(null,'',h||location.pathname+location.search)}catch{}}
}

function applyHash(){
 if(!C)return false;
 const raw=decodeURIComponent((location.hash||'').replace(/^#/,'')).trim();
 if(!raw)return false;
 skipHash=true;
 on=true;boot=false;help=false;vid=false;
 if(raw==='cam'){setMode('CAM');skipHash=false;render();return true}
 setMode('PLAY');path=[];item=null;sel=0;
 if(raw!=='menu'){
  const parts=raw.split('/').filter(Boolean);
  for(let i=0;i<parts.length;i++){
   const p=parts[i],sec=C.sections.find(x=>x.id===p);
   if(sec&&(!sec.parent||sec.parent===path[path.length-1])){path.push(sec.id);sel=0}
   else{
    const s=cur();
    if(s&&s.items){const idx=s.items.findIndex((it,k)=>it.id===p||String(k)===p);if(idx>=0)item=idx}
   }
  }
 }
 skipHash=false;render();return true;
}

function embed(u){
 const y=/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/.exec(u||'');
 return y?`<iframe title="Video" src="https://www.youtube-nocookie.com/embed/${y[1]}" allowfullscreen></iframe>`:`<video controls preload="none" src="${E(u)}"></video>`;
}

function cover(s){
 return `<div class="cover" data-act="enter"><h2>${E(C.meta.title)}</h2><small>${E(C.meta.subtitle)}</small><p>${txt(s.intro)}</p><small>OK o TOCA = ENTRAR</small></div>`;
}

function list(s){
 const en=entries(s);sel=Math.max(0,Math.min(en.length-1,sel));
 const head=s&&s.intro?`<p>${txt(s.intro)}</p>`:'';
 if(!en.length)return head+'<p><small>[ SIN ARCHIVOS EN TARJETA ]</small></p>';
 if(isGrid(s))return head+`<div class="grid">${en.map((e,i)=>`<div class="g${i===sel?' sel':''}" data-i="${i}" style="--i:${i}"><img loading="lazy" decoding="async" alt="${E(e.it.alt||e.it.title)}" src="${E(e.it.thumb||e.it.img)}"></div>`).join('')}</div><p>${E(en[sel]?.t||'')}</p>`;
 return head+`<ul>${en.map((e,i)=>{
  const icon=e.s?'▸ ':s?.kind==='music'?'♪ ':s?.kind==='notes'?'✎ ':s?.kind==='contact'?'✉ ':'· ';
  const cleanU=e.it?.url?e.it.url.replace(/^https?:\/\/(www\.)?/i,'').split('?')[0].slice(0,24):'';
  const meta=e.it?(s?.kind==='notes'?(e.it.date||`#${String(e.i+1).padStart(3,'0')}`):s?.kind==='contact'?(e.it.text?e.it.text.slice(0,22):cleanU):''):'';
  return `<li data-i="${i}" class="${i===sel?'sel':''}"><span>${icon}${E(e.t)}</span>${meta?`<small>${E(meta)}</small>`:''}</li>`;
 }).join('')}</ul>`;
}

function detail(s,it){
 const w=Math.min(100,zoom*34),alt=E(it.alt||it.title);
 const media=it.img?(vid&&it.url?`<div class="det-media">${embed(it.url)}</div>`:`<div class="det-media"><img class="det-img" loading="lazy" decoding="async" style="width:${w}%" alt="${alt}" src="${E(it.img)}"></div>`):vid&&it.url?`<div class="det-media">${embed(it.url)}</div>`:'';
 let body=`<h3>${E(it.title)}${tag(it)}</h3>`+media+`<p>${txt(it.text)}</p>`;
 if(s.kind==='notes'){
  body=`<div class="note-card"><div class="note-meta">NOTA ${String(item+1).padStart(3,'0')}${it.date?' · '+E(it.date):''}</div><h3>${E(it.title)}${tag(it)}</h3>${media}<p>${txt(it.text)}</p></div>`;
 }else if(s.kind==='music'){
  const mtxt=it.text?`<p>${txt(it.text)}</p>`:(!it.url?'<p><small>ARCHIVO DE SONIDO · EN ROTACIÓN</small></p>':'');
  body=`<div class="music-box"><div class="music-hd"><span>♪ TRK ${String(item+1).padStart(2,'0')} · ${E(it.title)}${tag(it)}</span><span class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span></div>${media}${mtxt}${isAudio(it.url)?`<audio controls preload="none" src="${E(it.url)}"></audio>`:''}</div>`;
 }
 let actions='';
 if(s.kind==='video'&&it.url&&!vid)actions+=`<button type="button" class="act-btn" data-k="ok">▶ CARGAR VIDEO</button>`;
 else if(s.kind==='contact'){
  const em=emailOf(it),cp=em||it.text||'',cleanU=it.url?it.url.replace(/^https?:\/\/(www\.)?/i,'').split('?')[0]:'';
  if(!it.text&&cleanU)body+=`<p><small>${E(cleanU)}</small></p>`;
  if(cp)actions+=`<button type="button" class="act-btn" data-act="copy" data-val="${E(cp)}">COPIAR ${em?'CORREO':'DATO'}</button>`;
  if(safeUrl(it.url))actions+=`<button type="button" class="act-btn${cp?' sec':''}" data-k="ok">OK = ABRIR ENLACE ↗</button>`;
 }else if(it.url&&!isAudio(it.url)&&safeUrl(it.url)&&s.kind!=='video'){
  actions+=`<button type="button" class="act-btn" data-k="ok">OK = ABRIR ENLACE ↗</button>`;
 }
 const pager=s.items.length>1?`<div class="pager"><button type="button" data-k="left" aria-label="Anterior">◀</button><span>${item+1}/${s.items.length}</span><button type="button" data-k="right" aria-label="Siguiente">▶</button></div>`:'';
 return body+(actions?`<div>${actions}</div>`:'')+pager;
}

function expose(){
 window.__cam={st:()=>({C,path,item}),redraw:render,go:i=>{item=i;vid=false;render()}};
}

function render(){
 expose();
 const L=$('#lcd');document.body.classList.toggle('on',on);
 $('.grille')?.classList.toggle('snd-on',snd);
 if(!on){L.innerHTML='';syncHash();return}
 if(boot){L.innerHTML='<div class="boot"><h2>'+E(C.meta.title)+'</h2><small>'+E(C.meta.subtitle)+'</small><div class="ld"><i></i></div></div>';return}
 const s=cur(),n=C.sections.reduce((a,x)=>a+(x.items||[]).filter(i=>i.img).length,0)+roll.length;let b;
 if(help)b='<h3>AYUDA</h3><p>▲▼◀▶ o toca para navegar<br>OK / Enter entrar · MENU / Esc volver<br>MODE: REC / PLAY / CAM<br>CAM: ◀▶ filtro · ▲ cámara · ▼ timer 3s<br>DISP info · ZOOM W/T · S sonido</p>';
 else if(mode==='CAM')b=camView();
 else if(mode==='REC')b=cover(C.sections.find(x=>x.kind==='cover')||{intro:''});
 else b=item!=null&&s&&s.items[item]?detail(s,s.items[item]):list(s);
 L.style.setProperty('--fs',[.86,1,1.18][zoom-1]);L.style.setProperty('--z',zoom);L.style.setProperty('--mx',facing==='user'?-1:1);
 const backBtn=(mode==='PLAY'&&(path.length||item!=null))||(mode==='CAM'&&rollIdx!=null)?`<button type="button" class="bar-b" data-k="menu">↩ VOLVER</button>`:'';
 const sndBtn=`<button type="button" class="bar-b" data-k="snd" title="Sonido (S)">${snd?'🔊':'🔇'}</button>`;
 L.innerHTML=(disp<2?`<div class="bar"><span>${mode==='REC'?'<b class="rec">●</b> REC':mode==='CAM'?'◉ CAM':'▶ PLAY'}</span><span>5M</span><span>${pad(n)}/9999</span><span>${sndBtn} 🔋▮▮▮</span></div>`:'')+
  `<div class="main${mode==='CAM'&&!help?' cam':''}">${b}</div>`+
  (toastMsg?`<div class="toast">${E(toastMsg)}</div>`:'')+
  (disp<1?`<div class="bar"><span id="clk"></span><span>${backBtn||E(path.map(id=>C.sections.find(x=>x.id===id)?.title).join(' / ')||C.meta.subtitle)}</span></div>`:'');
 const vk=mode+'|'+path+'|'+item+'|'+help+'|'+rollIdx,mn=L.querySelector('.main');if(vk!==lv&&mn){mn.classList.add(dir);lv=vk}dir='fw';
 clock();const e=L.querySelector('.sel');e&&e.scrollIntoView({block:'nearest'});const v=$('#cv');if(v&&cam)v.srcObject=cam;
 syncHash();document.dispatchEvent(new Event('camchange'));
}

function clock(){const c=$('#clk');if(c)c.textContent=new Date().toLocaleString('sv-SE').replace(/-/g,'/')}
function back(){
 const s=cur();
 if(item!=null&&s){sel=kids(s.id).length+item;item=null;vid=false}
 else if(path.length){const id=path.pop(),p=cur();sel=Math.max(0,entries(p).findIndex(e=>e.s&&e.s.id===id))}
 else help=!help;
}
const stamp=()=>{const d=new Date(),z=n=>String(n).padStart(2,'0');return "'"+z(d.getFullYear()%100)+' '+z(d.getMonth()+1)+' '+z(d.getDate())};
const fi=document.createElement('input');fi.type='file';fi.accept='image/*';fi.setAttribute('capture','environment');
fi.onchange=()=>{const f=fi.files[0];if(!f)return;const im=new Image();im.onload=()=>{beep('shut');retro(im,im.naturalWidth,im.naturalHeight,false);URL.revokeObjectURL(im.src)};im.src=URL.createObjectURL(f);fi.value=''};

async function startCam(){
 stopCam();
 if(!navigator.mediaDevices?.getUserMedia){cam=null;render();return}
 try{cam=await navigator.mediaDevices.getUserMedia({video:{facingMode:facing},audio:false});render()}
 catch{cam=null;render()}
}
function stopCam(){cam&&cam.getTracks().forEach(t=>t.stop());cam=null;cdown=0}
function setMode(m){if(mode==='CAM'&&m!=='CAM'){stopCam();rollIdx=null}mode=m;vid=false;if(m==='CAM')startCam()}
function flash(){const f=$('.frame');f.classList.remove('shot');void f.offsetWidth;f.classList.add('shot')}

function shootNow(){
 const v=$('#cv');
 if(cam&&v&&v.videoWidth){beep('shut');flash();retro(v,v.videoWidth,v.videoHeight,facing==='user')}
 else fi.click();
}
function camOk(){
 if(cdown>0)return;
 if(rollIdx!=null&&roll[rollIdx]){
  beep('ok');const a=document.createElement('a');a.href=roll[rollIdx].url;a.download=`ruiidotibio-${roll[rollIdx].ts}.jpg`;a.click();toast('DESCARGANDO JPG');return;
 }
 if(timerOn&&cam){
  cdown=3;beep('tick');render();
  const iv=setInterval(()=>{
   if(mode!=='CAM'||!on){clearInterval(iv);cdown=0;return}
   cdown--;
   if(cdown>0){beep('tick');render()}
   else{clearInterval(iv);render();shootNow()}
  },900);
  return;
 }
 shootNow();
}

function camView(){
 if(rollIdx!=null&&roll[rollIdx]){
  const curShot=roll[rollIdx];
  return `<img class="shotimg" alt="Foto capturada ${rollIdx+1}" src="${curShot.url}"><div class="bar sb"><button type="button" class="bar-b" data-k="ok">OK = DESCARGAR</button><span>${roll.length>1?`◀ ${rollIdx+1}/${roll.length} ▶`:'1/1'}</span><button type="button" class="bar-b" data-k="menu">MENU = VISOR</button></div>`;
 }
 const f=FILTERS[flt];
 return `<div class="vf f-${f.id}">${cam?'<video id="cv" autoplay playsinline muted></video>':'<p class="nocam" data-act="pick">SIN CÁMARA<br>OK o TOCA = ELEGIR FOTO</p>'}
  <div class="cam-hud">
   <button type="button" class="cam-pill" data-act="filter">◀ ${f.name} ▶</button>
   <span>
    <button type="button" class="cam-pill${timerOn?' on':''}" data-act="timer">⏱ ${timerOn?'3S':'OFF'}</button>
    ${cam?'<button type="button" class="cam-pill" data-act="flip" title="Cambiar cámara">⟳</button>':''}
    ${roll.length?`<button type="button" class="cam-pill" data-act="roll">🎞 ${roll.length}</button>`:''}
   </span>
  </div>
  ${cdown>0?`<div class="cdown">${cdown}</div>`:'<i class="cross"></i>'}
  <span class="stamp">${stamp()}</span></div>`;
}

function retro(src,w,h,mirror){
 const z=zoom,F=FILTERS[flt];let sw=w/z,sh=sw*3/4;if(sh>h/z){sh=h/z;sw=sh*4/3}
 const c1=document.createElement('canvas');c1.width=320;c1.height=240;const x1=c1.getContext('2d');
 if('filter' in x1)x1.filter=F.css;
 if(mirror){x1.translate(320,0);x1.scale(-1,1)}
 x1.drawImage(src,(w-sw)/2,(h-sh)/2,sw,sh,0,0,320,240);
 const c=document.createElement('canvas');c.width=640;c.height=480;const x=c.getContext('2d');x.imageSmoothingEnabled=false;x.drawImage(c1,0,0,640,480);
 const d=x.getImageData(0,0,640,480),p=d.data;
 for(let i=0;i<p.length;i+=4){
  const n=(Math.random()-.5)*26;let r=p[i],g=p[i+1],b=p[i+2];
  if(F.id==='bw'){const y=.299*r+.587*g+.114*b;r=g=b=y+n}
  else if(F.id==='sepia'){const y=.299*r+.587*g+.114*b;r=y+34+n;g=y+12+n;b=y-22+n}
  else if(F.id==='night'){const y=.299*r+.587*g+.114*b;r=y*.35+n;g=y*1.25+18+n;b=y*.45+n}
  else{r+=n+6;g+=n;b+=n-6}
  p[i]=r;p[i+1]=g;p[i+2]=b;
 }
 x.putImageData(d,0,0);
 const g=x.createRadialGradient(320,240,150,320,240,400);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.5)');x.fillStyle=g;x.fillRect(0,0,640,480);
 x.font='bold 26px "Courier New",monospace';x.fillStyle=F.stamp[0];x.shadowColor=F.stamp[1];x.shadowBlur=6;x.fillText(stamp(),640-190,480-22);
 roll.push({url:c.toDataURL('image/jpeg',.65),ts:Date.now(),filter:F.id});
 if(roll.length>20)roll.shift();
 rollIdx=roll.length-1;render();
}

function openEntry(idx){
 const s=cur(),en=entries(s);if(!en[idx])return;
 sel=idx;const e=en[sel];beep('ok');dir='fw';
 if(e.s){path.push(e.s.id);sel=0}else item=e.i;
 render();
}

function copyText(val){
 if(!val)return;
 const done=()=>{beep('ok');toast('COPIADO ✓')};
 if(navigator.clipboard?.writeText)navigator.clipboard.writeText(val).then(done).catch(()=>prompt('Copia este dato:',val));
 else prompt('Copia este dato:',val);
}

function act(k){
 if(k==='snd'){snd=!snd;if(snd)beep('ok');toast(snd?'SONIDO ON':'SONIDO OFF');return}
 if(k==='shut'){
  const sh=$('.shut');if(sh){sh.classList.add('down');setTimeout(()=>sh.classList.remove('down'),140)}
  if(!on)return act('pw');
  if(mode==='CAM'){if(rollIdx!=null){rollIdx=null;beep('back');render();return}return camOk()}
  if(mode==='REC')return act('ok');
  setMode('CAM');beep('ok');render();return;
 }
 if(k==='pw'){if(busy||!C)return;busy=true;const L=$('#lcd');
  if(!on){on=true;boot=true;mode='REC';path=[];item=null;sel=0;help=false;vid=false;lv='';beep('boot');render();setTimeout(()=>{boot=false;busy=false;render()},1350)}
  else{beep('off');L.classList.add('closing');setTimeout(()=>{L.classList.remove('closing');on=false;busy=false;stopCam();rollIdx=null;render()},350)}
  return}
 if(!on||busy)return;
 if(help&&k!=='menu')help=false;
 dir={menu:'bk',left:'l',up:'l',right:'r',down:'r'}[k]||'fw';
 const s=cur(),en=entries(s);
 if(k==='mode'){beep('ok');setMode(mode==='REC'?'PLAY':mode==='PLAY'?'CAM':'REC')}
 else if(k==='disp'){beep('nav');disp=(disp+1)%3}
 else if(k==='zin'){beep('nav');zoom=Math.min(3,zoom+1)}
 else if(k==='zout'){beep('nav');zoom=Math.max(1,zoom-1)}
 else if(k==='menu'){beep('back');if(mode==='CAM'){if(rollIdx!=null)rollIdx=null;else setMode('PLAY')}else if(mode==='REC')mode='PLAY';else back()}
 else if(mode==='REC'){if(k==='ok'){busy=true;beep('shut');flash();setTimeout(()=>{mode='PLAY';busy=false;dir='fw';render()},250);return}}
 else if(mode==='CAM'){
  if(k==='ok'){camOk();return}
  if(rollIdx!=null){
   if(k==='left'||k==='up'){beep('nav');rollIdx=(rollIdx-1+roll.length)%roll.length}
   else if(k==='right'||k==='down'){beep('nav');rollIdx=(rollIdx+1)%roll.length}
  }else{
   if(k==='left'){beep('nav');flt=(flt-1+FILTERS.length)%FILTERS.length}
   else if(k==='right'){beep('nav');flt=(flt+1)%FILTERS.length}
   else if(k==='up'&&cam){beep('ok');facing=facing==='user'?'environment':'user';startCam();return}
   else if(k==='down'){beep('nav');timerOn=!timerOn}
  }
 }
 else if(['up','down','left','right'].includes(k)){
  beep('nav');
  if(item!=null&&s){const n=s.items.length;if(n>1){item=(item+(k==='left'||k==='up'?-1:1)+n)%n;vid=false}}
  else if(en.length){const d=(isGrid(s)?{left:-1,right:1,up:-3,down:3}:{up:-1,down:1,left:-1,right:1})[k];sel=Math.max(0,Math.min(en.length-1,sel+d))}
 }
 else if(k==='ok'){
  if(item!=null&&s){
   const it=s.items[item];beep('ok');
   if(it.url&&s.kind==='video')vid=true;
   else if(safeUrl(it.url))window.open(it.url,'_blank','noopener');
   else if(s.kind==='contact'){const em=emailOf(it);if(em||it.text){copyText(em||it.text);return}}
  }else{const e=en[sel];if(!e)return;beep('ok');if(e.s){path.push(e.s.id);sel=0}else item=e.i}
 }
 render();
}

document.addEventListener('click',e=>{
 const actEl=e.target.closest('[data-act]');
 if(actEl){
  const a=actEl.dataset.act;
  if(a==='enter')return act('ok');
  if(a==='copy')return copyText(actEl.dataset.val);
  if(a==='filter'){beep('nav');flt=(flt+1)%FILTERS.length;return render()}
  if(a==='timer'){beep('nav');timerOn=!timerOn;return render()}
  if(a==='flip'){beep('ok');facing=facing==='user'?'environment':'user';return startCam()}
  if(a==='roll'&&roll.length){beep('ok');rollIdx=roll.length-1;return render()}
  if(a==='pick')return fi.click();
 }
 const idxEl=e.target.closest('#lcd [data-i]');
 if(idxEl&&on&&!boot&&mode==='PLAY'&&item==null)return openEntry(Number(idxEl.dataset.i));
 const b=e.target.closest('[data-k]');if(b)return act(b.dataset.k);
 if(!on&&e.target.closest('.frame'))return act('pw');
});

let tx=0,ty=0;
document.addEventListener('touchstart',e=>{const t=e.touches[0];if(t&&e.target.closest('#lcd')){tx=t.clientX;ty=t.clientY}else tx=0},{passive:true});
document.addEventListener('touchend',e=>{
 if(!tx||!on||boot)return;
 const t=e.changedTouches[0];if(!t)return;
 const dx=t.clientX-tx,dy=t.clientY-ty;tx=0;
 if(Math.abs(dx)>44&&Math.abs(dx)>Math.abs(dy)*1.3){
  if(mode==='CAM'||(mode==='PLAY'&&item!=null))act(dx<0?'right':'left');
 }
},{passive:true});

const KM={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',Enter:'ok',Escape:'menu',Backspace:'menu',m:'mode',M:'mode',d:'disp',D:'disp','+':'zin','=':'zin','-':'zout',p:'pw',P:'pw',s:'snd',S:'snd'};
document.addEventListener('keydown',e=>{
 const k=KM[e.key];if(!k||e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.target.closest&&(e.target.closest('input,textarea,select,audio,video')||e.target.closest('button,a')&&e.key==='Enter'))return;
 e.preventDefault();act(k);
});
window.addEventListener('hashchange',()=>{if(C)applyHash()});
setInterval(clock,1000);

fetch('content.json').then(r=>r.json()).then(d=>{
 C=d;applyTheme(d.theme);
 document.title=d.meta.title+' — '+d.meta.subtitle;
 $('#brand').textContent=d.meta.title;
 if($('#sub'))$('#sub').textContent=d.meta.subtitle;
 if(!applyHash())render();
}).catch(()=>{const h=$('#hint');if(h)h.textContent='No se pudo cargar content.json'});
})();
