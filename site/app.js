(()=>{
const $=s=>document.querySelector(s),E=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const FONTS={mono:'"Lucida Console","Courier New",monospace',sans:'Verdana,Tahoma,sans-serif',serif:'Georgia,"Times New Roman",serif'};
let C,on=false,mode='REC',disp=0,zoom=1,path=[],item=null,sel=0,help=false,vid=false,boot=false,busy=false,cam=null,shot=null,dir='fw',lv='';
const kids=id=>C.sections.filter(s=>s.parent===id),cur=()=>C.sections.find(s=>s.id===path[path.length-1]);
const tag=x=>x.status==='draft'?' [BORRADOR]':'',pad=n=>String(n).padStart(4,'0');
const entries=s=>s?[...kids(s.id).map(k=>({s:k,t:k.title+tag(k)})),...(s.items||[]).map((it,i)=>({it,i,t:it.title+tag(it)}))]
 :C.sections.filter(x=>!x.parent).map(k=>({s:k,t:k.title+tag(k)}));
const isGrid=s=>s&&s.kind==='album'&&!kids(s.id).length;
const emptyLabel=s=>s.id==='music'?'NO TRACKS':s.kind==='album'?'NO FILES':s.kind==='video'?'NO VIDEO FILES':s.kind==='notes'?'EMPTY NOTE':'EMPTY';
const emptyState=s=>`<p class="empty" role="status">${emptyLabel(s)}</p>`;
const safeUrl=u=>/^(https?:|mailto:)/i.test(u||'');
const txt=t=>E(t).replace(/\n/g,'<br>');
function embed(u){const y=/(?:youtu\.be\/|v=)([\w-]{11})/.exec(u);return y?`<iframe src="https://www.youtube-nocookie.com/embed/${y[1]}" allowfullscreen></iframe>`:`<video controls preload="none" src="${E(u)}"></video>`}
function cover(s){return `<div class="cover"><h2>${E(C.meta.title)}</h2><small>${E(C.meta.subtitle)}</small><p>${txt(s.intro)}</p><small>OK = ENTRAR</small></div>`}
function list(s){const en=entries(s);sel=Math.max(0,Math.min(en.length-1,sel));
 const head=s&&s.intro?`<p>${txt(s.intro)}</p>`:'';
 if(!en.length)return head+emptyState(s);
 if(isGrid(s))return head+`<div class="grid">${en.map((e,i)=>`<div class="g${i===sel?' sel':''}" style="--i:${i}"><img loading="lazy" alt="${E(e.it.title)}" src="${E(e.it.thumb||e.it.img)}"></div>`).join('')}</div><p>${E(en[sel]?.t||'')}</p>`;
 return head+`<ul>${en.map((e,i)=>`<li class="${i===sel?'sel':''}">${e.s?'▸ ':'· '}${E(e.t)}</li>`).join('')}</ul>`}
function detail(s,it){const w=Math.min(100,zoom*33);
 const body=it.text?`<p>${txt(it.text)}</p>`:s.id==='music'?emptyState(s):'';
 return `<h3>${E(it.title)}${tag(it)}</h3>`+(it.img?(vid&&it.url?embed(it.url):`<img loading="lazy" style="width:${w}%" alt="" src="${E(it.img)}">`):vid&&it.url?embed(it.url):'')+body+
 (it.url?`<p>${s.kind==='video'?(vid?'':'OK = CARGAR VIDEO'):safeUrl(it.url)?'OK = ABRIR ENLACE':''}</p>`:'')+`<p>◀ ${item+1}/${s.items.length} ▶</p>`}
function render(){const L=$('#lcd');document.body.classList.toggle('on',on);if(!on){L.innerHTML='';return}
 if(boot){L.innerHTML='<div class="boot"><h2>'+E(C.meta.title)+'</h2><small>'+E(C.meta.subtitle)+'</small><div class="ld"><i></i></div></div>';return}
 const s=cur(),n=C.sections.reduce((a,x)=>a+(x.items||[]).filter(i=>i.img).length,0);let b;
 if(help)b='<h3>AYUDA</h3><p>▲▼◀▶ mover<br>OK entrar<br>MENU volver<br>MODE REC/PLAY/CAM<br>DISP info<br>ZOOM W/T tamaño</p>';
 else if(mode==='CAM')b=camView();
 else if(mode==='REC')b=cover(C.sections.find(x=>x.kind==='cover')||{intro:''});
 else b=item!=null?detail(s,s.items[item]):list(s);
 L.style.setProperty('--fs',[.85,1,1.2][zoom-1]);L.style.setProperty('--z',zoom);
 L.innerHTML=(disp<2?`<div class="bar"><span>${mode==='REC'?'<b class="rec">●</b> REC':mode==='CAM'?'◉ CAM':'▶ PLAY'}</span><span>5M</span><span>${pad(n)}/9999</span><span>🔋▮▮▮</span></div>`:'')+`<div class="main${mode==='CAM'&&!help?' cam':''}">${b}</div>`+
 (disp<1?`<div class="bar"><span id="clk"></span><span>${E(path.map(id=>C.sections.find(x=>x.id===id)?.title).join(' / ')||C.meta.subtitle)}</span></div>`:'');
 const vk=mode+'|'+path+'|'+item+'|'+help,mn=L.querySelector('.main');if(vk!==lv&&mn){mn.classList.add(dir);lv=vk}dir='fw';
 clock();const e=L.querySelector('.sel');e&&e.scrollIntoView({block:'nearest'});const v=$('#cv');if(v&&cam)v.srcObject=cam;
 window.__cam={st:()=>({C,path,item}),redraw:render,go:i=>{item=i;vid=false;render()}};document.dispatchEvent(new Event('camchange'))}
function clock(){const c=$('#clk');if(c)c.textContent=new Date().toLocaleString('sv-SE').replace(/-/g,'/')}
function back(){const s=cur();if(item!=null){sel=kids(s.id).length+item;item=null;vid=false}else if(path.length){const id=path.pop(),p=cur();sel=Math.max(0,entries(p).findIndex(e=>e.s&&e.s.id===id))}else help=!help}
const stamp=()=>{const d=new Date(),z=n=>String(n).padStart(2,'0');return "'"+z(d.getFullYear()%100)+' '+z(d.getMonth()+1)+' '+z(d.getDate())};
const fi=document.createElement('input');fi.type='file';fi.accept='image/*';fi.setAttribute('capture','environment');
fi.onchange=()=>{const f=fi.files[0];if(!f)return;const im=new Image();im.onload=()=>{retro(im,im.naturalWidth,im.naturalHeight);URL.revokeObjectURL(im.src)};im.src=URL.createObjectURL(f);fi.value=''};
async function startCam(){try{cam=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user'},audio:false});render()}catch{cam=null;render()}}
function stopCam(){cam&&cam.getTracks().forEach(t=>t.stop());cam=null}
function setMode(m){if(mode==='CAM'&&m!=='CAM'){stopCam();shot=null}mode=m;vid=false;if(m==='CAM'&&navigator.mediaDevices&&navigator.mediaDevices.getUserMedia)startCam()}
function flash(){const f=$('.frame');f.classList.remove('shot');void f.offsetWidth;f.classList.add('shot')}
function camOk(){if(shot){const a=document.createElement('a');a.href=shot;a.download='ruiidotibio-'+Date.now()+'.jpg';a.click();return}
 const v=$('#cv');if(cam&&v&&v.videoWidth){flash();retro(v,v.videoWidth,v.videoHeight)}else fi.click()}
function camView(){return shot?`<img class="shotimg" alt="Foto tomada" src="${shot}"><div class="bar sb"><span>OK = DESCARGAR</span><span>MENU = VOLVER</span></div>`
 :`<div class="vf">${cam?'<video id="cv" autoplay playsinline muted></video>':'<p class="nocam">SIN CÁMARA<br>OK = ELEGIR FOTO</p>'}<i class="cross"></i><span class="stamp">${stamp()}</span></div>`}
// Filtro de cámara antigua: recorte 4:3 + zoom digital, baja resolución, color cálido, ruido, viñeta y fecha naranja.
function retro(src,w,h){const z=zoom;let sw=w/z,sh=sw*3/4;if(sh>h/z){sh=h/z;sw=sh*4/3}
 const c1=document.createElement('canvas');c1.width=320;c1.height=240;const x1=c1.getContext('2d');
 if('filter' in x1)x1.filter='contrast(1.15) saturate(1.35) sepia(.2) hue-rotate(-10deg) brightness(1.08)';
 x1.drawImage(src,(w-sw)/2,(h-sh)/2,sw,sh,0,0,320,240);
 const c=document.createElement('canvas');c.width=640;c.height=480;const x=c.getContext('2d');x.imageSmoothingEnabled=false;x.drawImage(c1,0,0,640,480);
 const d=x.getImageData(0,0,640,480),p=d.data;for(let i=0;i<p.length;i+=4){const n=(Math.random()-.5)*28;p[i]+=n+6;p[i+1]+=n;p[i+2]+=n-6}x.putImageData(d,0,0);
 const g=x.createRadialGradient(320,240,150,320,240,400);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.5)');x.fillStyle=g;x.fillRect(0,0,640,480);
 x.font='bold 26px "Courier New",monospace';x.fillStyle='#ff8a1e';x.shadowColor='#ff5a00';x.shadowBlur=6;x.fillText(stamp(),640-190,480-22);
 shot=c.toDataURL('image/jpeg',.6);render()}
function act(k){
 if(k==='pw'){if(busy)return;busy=true;const L=$('#lcd');
  if(!on){on=true;boot=true;mode='REC';path=[];item=null;sel=0;help=false;vid=false;lv='';render();setTimeout(()=>{boot=false;busy=false;render()},1500)}
  else{L.classList.add('closing');setTimeout(()=>{L.classList.remove('closing');on=false;busy=false;stopCam();shot=null;render()},350)}
  return}
 if(!on||busy)return;
 if(help&&k!=='menu')help=false;
 dir={menu:'bk',left:'l',up:'l',right:'r',down:'r'}[k]||'fw';
 const s=cur(),en=entries(s);
 if(k==='mode')setMode(mode==='REC'?'PLAY':mode==='PLAY'?'CAM':'REC')
 else if(k==='disp')disp=(disp+1)%3;
 else if(k==='zin')zoom=Math.min(3,zoom+1);
 else if(k==='zout')zoom=Math.max(1,zoom-1);
 else if(k==='menu'){if(mode==='CAM'){if(shot)shot=null;else setMode('PLAY')}else if(mode==='REC')mode='PLAY';else back()}
 else if(mode==='REC'){if(k==='ok'){busy=true;const f=$('.frame');f.classList.remove('shot');void f.offsetWidth;f.classList.add('shot');setTimeout(()=>{mode='PLAY';busy=false;dir='fw';render()},260);return}}
 else if(mode==='CAM'){if(k==='ok'){camOk();return}}
 else if(['up','down','left','right'].includes(k)){
  if(item!=null){const n=s.items.length;item=(item+(k==='left'||k==='up'?-1:1)+n)%n;vid=false}
  else{const d=(isGrid(s)?{left:-1,right:1,up:-3,down:3}:{up:-1,down:1,left:-1,right:1})[k];sel=Math.max(0,Math.min(en.length-1,sel+d))}}
 else if(k==='ok'){
  if(item!=null){const it=s.items[item];if(it.url&&s.kind==='video')vid=true;else if(safeUrl(it.url))window.open(it.url,'_blank','noopener')}
  else{const e=en[sel];if(!e)return;if(e.s){path.push(e.s.id);sel=0}else item=e.i}}
 render()}
document.addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(b)act(b.dataset.k)});
const KM={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',Enter:'ok',Escape:'menu',Backspace:'menu',m:'mode',M:'mode',d:'disp',D:'disp','+':'zin','=':'zin','-':'zout',p:'pw',P:'pw'};
document.addEventListener('keydown',e=>{const k=KM[e.key];if(!k||e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.target.closest&&(e.target.closest('input,textarea,select')||e.target.closest('button')&&e.key==='Enter'))return;e.preventDefault();act(k)});
setInterval(clock,1000);
fetch('content.json').then(r=>r.json()).then(d=>{C=d;
 const t=d.theme||{},r=document.documentElement.style;['body','plastic','lcd','ink'].forEach(k=>t[k]&&r.setProperty('--'+k,t[k]));r.setProperty('--font',FONTS[t.font]||FONTS.mono);
 document.title=d.meta.title+' — '+d.meta.subtitle;$('#brand').textContent=d.meta.title;render()})
 .catch(()=>{$('#hint').textContent='No se pudo cargar content.json'});
})();
