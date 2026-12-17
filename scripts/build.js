// Genera dist/: solo sitio público + contenido publicado + medios referenciados + SEO / CNAME.
const fs=require('fs'),path=require('path');
const R=path.join(__dirname,'..'),D=path.join(R,'dist'),M=path.join(R,'content','media');
const E=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const c=JSON.parse(fs.readFileSync(path.join(R,'content','site.json'),'utf8'));
fs.rmSync(D,{recursive:true,force:true});fs.cpSync(path.join(R,'site'),D,{recursive:true});

const ok=x=>x.status!=='draft',ids=new Set(c.sections.filter(s=>ok(s)&&!s.parent).map(s=>s.id));
c.sections=c.sections.filter(s=>ok(s)&&(!s.parent||ids.has(s.parent)));
c.sections.forEach(s=>s.items=(s.items||[]).filter(ok));

const j=JSON.stringify(c);
fs.writeFileSync(path.join(D,'content.json'),j);
fs.writeFileSync(path.join(D,'.nojekyll'),'');

const dom=String(c.meta?.domain||'').trim().replace(/^https?:\/\//i,'').replace(/\/+$/,'');
const origin=dom?`https://${dom}`:'';
if(dom)fs.writeFileSync(path.join(D,'CNAME'),dom+'\n');

// Copiar solo medios publicados y referenciados
fs.mkdirSync(path.join(D,'media'),{recursive:true});
const refs=new Set(j.match(/media\/[\w.\-]+/g)||[]);
for(const s of c.sections)for(const it of s.items||[])for(const k of ['img','thumb','url']){
 if(typeof it[k]==='string'&&it[k].startsWith('media/'))refs.add(it[k]);
}
let n=0,firstImg='';
for(const m of refs){
 const base=path.basename(m),f=path.join(M,base);
 if(fs.existsSync(f)){fs.copyFileSync(f,path.join(D,'media',base));n++;if(!firstImg&&/\.(webp|jpg|jpeg|png|gif|svg)$/i.test(base))firstImg='media/'+base}
 else console.warn('Aviso: falta',m);
}

// Actualizar SEO, Open Graph y bloque <noscript> en dist/index.html
const fullTitle=`${c.meta.title||'RUIIDOTIBIO'} — ${c.meta.subtitle||'DIGITAL LIFE ARCHIVE'}`;
const coverIntro=c.sections.find(s=>s.kind==='cover')?.intro||'';
const desc=(c.meta.description||coverIntro||fullTitle).replace(/\s+/g,' ').trim().slice(0,165);
const ogAsset=fs.existsSync(path.join(D,'og-ruiidotibio.svg'))?'og-ruiidotibio.svg':(firstImg||'favicon.svg');
const ogImg=origin?`${origin}/${ogAsset}`:ogAsset;

const noscript=`<noscript><section class="sr-noscript"><h1>${E(fullTitle)}</h1><p>${E(desc)}</p>${
 c.sections.filter(s=>s.kind!=='cover').map(s=>`<article><h2>${E(s.title)}</h2>${s.intro?`<p>${E(s.intro)}</p>`:''}${
  (s.items||[]).length?`<ul>${s.items.map(it=>`<li><strong>${E(it.title)}</strong>${it.text?' — '+E(it.text):''}</li>`).join('')}</ul>`:''
 }</article>`).join('')
}</section></noscript>`;

let html=fs.readFileSync(path.join(D,'index.html'),'utf8');
html=html
 .replace(/<title>[\s\S]*?<\/title>/,`<title>${E(fullTitle)}</title>`)
 .replace(/(<meta name="description" content=")[^"]*(")/,`$1${E(desc)}$2`)
 .replace(/(<meta property="og:site_name" content=")[^"]*(")/,`$1${E(c.meta.title||'RUIIDOTIBIO')}$2`)
 .replace(/(<meta property="og:title" content=")[^"]*(")/,`$1${E(fullTitle)}$2`)
 .replace(/(<meta property="og:description" content=")[^"]*(")/,`$1${E(desc)}$2`)
 .replace(/(<meta name="twitter:title" content=")[^"]*(")/,`$1${E(fullTitle)}$2`)
 .replace(/(<meta name="twitter:description" content=")[^"]*(")/,`$1${E(desc)}$2`)
 .replace('<!--NOSCRIPT-->',noscript);
if(origin){
 html=html
  .replace(/(<link rel="canonical" href=")[^"]*(")/,`$1${E(origin)}/$2`)
  .replace(/(<meta property="og:url" content=")[^"]*(")/,`$1${E(origin)}/$2`);
}
if(!html.includes('og:image'))html=html.replace('</head>',`<meta property="og:image" content="${E(ogImg)}"></head>`);
fs.writeFileSync(path.join(D,'index.html'),html);

if(origin){
 fs.writeFileSync(path.join(D,'robots.txt'),`User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`);
 const today=new Date().toISOString().slice(0,10);
 fs.writeFileSync(path.join(D,'sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n <url><loc>${E(origin)}/</loc><lastmod>${today}</lastmod></url>\n</urlset>\n`);
}

// Verificación de privacidad
const bad=/_history|control-center|server\.js|edit\.js|\.env|admin\.html/i;
(function w(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name);if(bad.test(e.name)){console.error('PRIVADO en dist:',p);process.exit(1)}if(e.isDirectory())w(p)}})(D);
console.log(`Build OK → dist/  (${c.sections.length} páginas, ${n} medios${dom?', CNAME: '+dom:''})`);
