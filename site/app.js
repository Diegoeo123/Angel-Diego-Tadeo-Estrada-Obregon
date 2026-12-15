(()=>{
const $=s=>document.querySelector(s),E=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const FONTS={mono:'"Lucida Console","Courier New",monospace',sans:'Verdana,Tahoma,sans-serif',serif:'Georgia,"Times New Roman",serif'};
let C,on=false,mode='REC',disp=0,zoom=1,path=[],item=null,sel=0,help=false,vid=false;
const kids=id=>C.sections.filter(s=>s.parent===id),cur=()=>C.sections.find(s=>s.id===path[path.length-1]);
const tag=x=>x.status==='draft'?' [BORRADOR]':'',pad=n=>String(n).padStart(4,'0');
const entries=s=>s?[...kids(s.id).map(k=>({s:k,t:k.title+tag(k)})),...(s.items||[]).map((it,i)=>({it,i,t:it.title+tag(it)}))]
 :C.sections.filter(x=>!x.parent).map(k=>({s:k,t:k.title+tag(k)}));
const isGrid=s=>s&&s.kind==='album'&&!kids(s.id).length;
const safeUrl=u=>/^(https?:|mailto:)/i.test(u||'');
const txt=t=>E(t).replace(/\n/g,'<br>');
function embed(u){const y=/(?:youtu\.be\/|v=)([\w-]{11})/.exec(u);return y?`<iframe src="https://www.youtube-nocookie.com/embed/${y[1]}" allowfullscreen></iframe>`:`<video controls preload="none" src="${E(u)}"></video>`}
function cover(s){return `<div class="cover"><h2>${E(C.meta.title)}</h2><small>${E(C.meta.subtitle)}</small><p>${txt(s.intro)}</p><small>OK = ENTRAR</small></div>`}
function list(s){const en=entries(s);sel=Math.max(0,Math.min(en.length-1,sel));
 const head=s&&s.intro?`<p>${txt(s.intro)}</p>`:'';
 if(isGrid(s))return head+`<div class="grid">${en.map((e,i)=>`<div class="g${i===sel?' sel':''}"><img loading="lazy" alt="${E(e.it.title)}" src="${E(e.it.thumb||e.it.img)}"></div>`).join('')}</div><p>${E(en[sel]?.t||'')}</p>`;
 return head+`<ul>${en.map((e,i)=>`<li class="${i===sel?'sel':''}">${e.s?'▸ ':'· '}${E(e.t)}</li>`).join('')}</ul>`}
function detail(s,it){const w=Math.min(100,zoom*33);
 return `<h3>${E(it.title)}${tag(it)}</h3>`+(it.img?(vid&&it.url?embed(it.url):`<img loading="lazy" style="width:${w}%" alt="" src="${E(it.img)}">`):vid&&it.url?embed(it.url):'')+`<p>${txt(it.text)}</p>`+
 (it.url?`<p>${s.kind==='video'?(vid?'':'OK = CARGAR VIDEO'):safeUrl(it.url)?'OK = ABRIR ENLACE':''}</p>`:'')+`<p>◀ ${item+1}/${s.items.length} ▶</p>`}
function render(){const L=$('#lcd');document.body.classList.toggle('on',on);if(!on){L.innerHTML='';return}
 const s=cur(),n=C.sections.reduce((a,x)=>a+(x.items||[]).filter(i=>i.img).length,0);let b;
 if(help)b='<h3>AYUDA</h3><p>▲▼◀▶ mover<br>OK entrar<br>MENU volver<br>MODE REC/PLAY<br>DISP info<br>ZOOM W/T tamaño</p>';
 else if(mode==='REC')b=cover(C.sections.find(x=>x.kind==='cover')||{intro:''});
 else b=item!=null?detail(s,s.items[item]):list(s);
 L.style.setProperty('--fs',[.85,1,1.2][zoom-1]);
 L.innerHTML=(disp<2?`<div class="bar"><span>${mode==='REC'?'● REC':'▶ PLAY'}</span><span>5M</span><span>${pad(n)}/9999</span><span>🔋▮▮▮</span></div>`:'')+`<div class="main">${b}</div>`+
 (disp<1?`<div class="bar"><span id="clk"></span><span>${E(path.map(id=>C.sections.find(x=>x.id===id)?.title).join(' / ')||C.meta.subtitle)}</span></div>`:'');
 clock();const e=L.querySelector('.sel');e&&e.scrollIntoView({block:'nearest'})}
function clock(){const c=$('#clk');if(c)c.textContent=new Date().toLocaleString('sv-SE').replace(/-/g,'/')}
function back(){const s=cur();if(item!=null){sel=kids(s.id).length+item;item=null;vid=false}else if(path.length){const id=path.pop(),p=cur();sel=Math.max(0,entries(p).findIndex(e=>e.s&&e.s.id===id))}else help=!help}
function act(k){
 if(k==='pw'){on=!on;mode='REC';path=[];item=null;sel=0;help=false;vid=false;return render()}
 if(!on)return;
 if(help&&k!=='menu')help=false;
 const s=cur(),en=entries(s);
 if(k==='mode'){mode=mode==='REC'?'PLAY':'REC';vid=false}
 else if(k==='disp')disp=(disp+1)%3;
 else if(k==='zin')zoom=Math.min(3,zoom+1);
 else if(k==='zout')zoom=Math.max(1,zoom-1);
 else if(k==='menu'){if(mode==='REC')mode='PLAY';else back()}
 else if(mode==='REC'){if(k==='ok')mode='PLAY'}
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
 if(e.target.closest&&e.target.closest('button')&&(e.key==='Enter'))return;e.preventDefault();act(k)});
setInterval(clock,1000);
fetch('content.json').then(r=>r.json()).then(d=>{C=d;
 const t=d.theme||{},r=document.documentElement.style;['body','plastic','lcd','ink'].forEach(k=>t[k]&&r.setProperty('--'+k,t[k]));r.setProperty('--font',FONTS[t.font]||FONTS.mono);
 document.title=d.meta.title+' — '+d.meta.subtitle;$('#brand').textContent=d.meta.title;render()})
 .catch(()=>{$('#hint').textContent='No se pudo cargar content.json'});
})();
