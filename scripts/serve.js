// Sirve dist/ en 127.0.0.1:4173 para revisar la versión pública antes de publicar.
const http=require('http'),fs=require('fs'),path=require('path'),{MIME,safe}=require('./util');
const D=path.join(__dirname,'..','dist');
if(!fs.existsSync(D)){console.error('Falta dist/. Ejecuta: npm run build');process.exit(1)}
http.createServer((q,r)=>{let p=safe(D,new URL(q.url,'http://x').pathname);if(p&&fs.existsSync(p)&&fs.statSync(p).isDirectory())p=path.join(p,'index.html');
if(!p||!fs.existsSync(p)){r.writeHead(404);return r.end('404')}r.writeHead(200,{'content-type':MIME[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r)}).listen(4173,'127.0.0.1',()=>console.log('Sitio público: http://127.0.0.1:4173'));
