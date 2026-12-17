// RUIIDOTIBIO CONTROL CENTER — servidor local. Escucha SOLO en 127.0.0.1.
const http=require('http'),fs=require('fs'),path=require('path'),cp=require('child_process'),{MIME,safe}=require('../scripts/util');
let sharp;try{sharp=require('sharp')}catch{}
const R=path.join(__dirname,'..'),CT=path.join(R,'content'),CF=path.join(CT,'site.json'),MD=path.join(CT,'media'),HD=path.join(CT,'_history'),SITE=path.join(R,'site');
const HOST='127.0.0.1',PORT=4174,ORIGINS=[`http://127.0.0.1:${PORT}`,`http://localhost:${PORT}`];
fs.mkdirSync(HD,{recursive:true});fs.mkdirSync(MD,{recursive:true});
const json=(r,c,o)=>{r.writeHead(c,{'content-type':'application/json'});r.end(JSON.stringify(o))};
const file=(r,p)=>fs.stat(p||'',(e,st)=>{if(e||!st.isFile()){r.writeHead(404);return r.end('404')}
 r.writeHead(200,{'content-type':MIME[path.extname(p).toLowerCase()]||'application/octet-stream','x-content-type-options':'nosniff','cache-control':'no-store'});fs.createReadStream(p).pipe(r)});
const body=(q,max)=>new Promise((ok,no)=>{const b=[];let n=0;q.on('data',c=>{n+=c.length;if(n>max){no(new Error('Archivo demasiado grande'));q.destroy()}else b.push(c)});q.on('end',()=>ok(Buffer.concat(b)))});
const write=(p,d)=>{fs.writeFileSync(p+'.tmp',d);fs.renameSync(p+'.tmp',p)};
const snap=l=>{if(!fs.existsSync(CF))return;fs.copyFileSync(CF,path.join(HD,new Date().toISOString().replace(/[:.]/g,'-')+'-'+l+'.json'));
 fs.readdirSync(HD).filter(f=>f.endsWith('-auto.json')).sort().slice(0,-60).forEach(f=>fs.unlinkSync(path.join(HD,f)))};
function valid(c){if(!c||typeof c!=='object'||!Array.isArray(c.sections)||!c.meta||!c.theme)throw new Error('Formato inválido');const ids=new Set();
 for(const s of c.sections){if(!/^[a-z0-9-]+$/.test(s.id||'')||ids.has(s.id)||typeof s.title!=='string')throw new Error('Página inválida: '+s.id);ids.add(s.id);if(!Array.isArray(s.items))s.items=[]}
 for(const s of c.sections)if(s.parent&&!ids.has(s.parent))s.parent='';return c}
const used=f=>fs.readFileSync(CF,'utf8').includes('media/'+f);
http.createServer(async(q,r)=>{try{
 const u=new URL(q.url,ORIGINS[0]),p=u.pathname,m=q.method;
 if(![`127.0.0.1:${PORT}`,`localhost:${PORT}`].includes(q.headers.host))return json(r,403,{error:'host no permitido'});
 if(m!=='GET'&&(!ORIGINS.includes(q.headers.origin)||q.headers['x-rcc']!=='1'))return json(r,403,{error:'origen no permitido'});
 if(p==='/'){r.writeHead(302,{location:'/admin'});return r.end()}
 if(p==='/__edit.js')return file(r,path.join(__dirname,'edit.js'));
 if(p==='/admin')return file(r,path.join(__dirname,'admin.html'));
 if(p==='/preview'){r.writeHead(302,{location:'/preview/'});return r.end()}
 if(p==='/preview/content.json')return file(r,CF);
 if(p.startsWith('/preview/media/'))return file(r,safe(MD,p.slice(15)));
 if(p.startsWith('/preview/')){let f=safe(SITE,p.slice(9)||'index.html');if(f&&fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(f&&f.endsWith('index.html')&&fs.existsSync(f)){r.writeHead(200,{'content-type':MIME['.html'],'cache-control':'no-store'});return r.end(fs.readFileSync(f,'utf8').replace('</body>','<script src="/__edit.js"></script></body>'))}return file(r,f)}
 if(p.startsWith('/media/'))return file(r,safe(MD,p.slice(7)));
 if(p==='/api/content'&&m==='GET')return file(r,CF);
 if(p==='/api/export'){r.writeHead(200,{'content-type':'application/json','content-disposition':'attachment; filename="ruiidotibio-content.json"'});return r.end(fs.readFileSync(CF))}
 if(p==='/api/content'&&m==='PUT'){const c=valid(JSON.parse((await body(q,5e6)).toString()));snap('auto');write(CF,JSON.stringify(c,null,1));return json(r,200,{ok:1})}
 if(p==='/api/backup'&&m==='POST'){snap('manual');return json(r,200,{ok:1})}
 if(p==='/api/history')return json(r,200,fs.readdirSync(HD).filter(f=>f.endsWith('.json')).sort().reverse());
 if(p==='/api/restore'&&m==='POST'){const f=u.searchParams.get('f')||'';if(!/^[\w.-]+\.json$/.test(f))throw new Error('Nombre inválido');const c=valid(JSON.parse(fs.readFileSync(path.join(HD,f),'utf8')));snap('pre-restore');write(CF,JSON.stringify(c,null,1));return json(r,200,{ok:1})}
 if(p==='/api/media'&&m==='GET')return json(r,200,fs.readdirSync(MD).map(f=>({f,used:used(f)})));
 if(p==='/api/media'&&m==='DELETE'){const f=u.searchParams.get('f')||'';if(!/^[\w.-]+$/.test(f))throw new Error('Nombre inválido');fs.rmSync(path.join(MD,f),{force:true});return json(r,200,{ok:1})}
 if(p==='/api/upload'&&m==='POST'){
  const name=path.basename(u.searchParams.get('name')||'file').replace(/[^\w.-]/g,'_'),ext=path.extname(name).toLowerCase();
  if(!['.jpg','.jpeg','.png','.webp','.gif','.mp4','.webm','.mp3','.ogg','.wav','.m4a'].includes(ext))throw new Error('Tipo de archivo no permitido');
  const buf=await body(q,80e6),id=Date.now().toString(36)+'-'+path.basename(name,ext);
  if(['.mp4','.webm'].includes(ext)){fs.writeFileSync(path.join(MD,id+ext),buf);return json(r,200,{type:'video',path:'media/'+id+ext})}
  if(['.mp3','.ogg','.wav','.m4a'].includes(ext)){fs.writeFileSync(path.join(MD,id+ext),buf);return json(r,200,{type:'audio',path:'media/'+id+ext})}
  if(sharp&&ext!=='.gif'){await sharp(buf).rotate().resize({width:1600,withoutEnlargement:true}).webp({quality:80}).toFile(path.join(MD,id+'.webp'));
   await sharp(buf).rotate().resize({width:480}).webp({quality:70}).toFile(path.join(MD,id+'-t.webp'));return json(r,200,{type:'image',path:`media/${id}.webp`,thumb:`media/${id}-t.webp`})}
  fs.writeFileSync(path.join(MD,id+ext),buf);return json(r,200,{type:'image',path:'media/'+id+ext,thumb:'media/'+id+ext,note:sharp?'':'sin optimizar (instala sharp: npm install)'})}
 if(p==='/api/build'&&m==='POST')return cp.execFile(process.execPath,[path.join(R,'scripts','build.js')],{cwd:R},(e,so,se)=>json(r,e?500:200,{out:so+se}));
 r.writeHead(404);r.end('404');
}catch(e){json(r,400,{error:e.message});}}).listen(PORT,HOST,()=>console.log(`CONTROL CENTER: http://${HOST}:${PORT}/admin  (sharp: ${sharp?'sí':'no'})`));
