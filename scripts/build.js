// Genera dist/: solo sitio público + contenido publicado + medios referenciados.
const fs=require('fs'),path=require('path');
const R=path.join(__dirname,'..'),D=path.join(R,'dist'),M=path.join(R,'content','media');
const c=JSON.parse(fs.readFileSync(path.join(R,'content','site.json'),'utf8'));
fs.rmSync(D,{recursive:true,force:true});fs.cpSync(path.join(R,'site'),D,{recursive:true});
if(fs.existsSync(path.join(R,'CNAME')))fs.copyFileSync(path.join(R,'CNAME'),path.join(D,'CNAME'));
const ok=x=>x.status!=='draft',ids=new Set(c.sections.filter(s=>ok(s)&&!s.parent).map(s=>s.id));
c.sections=c.sections.filter(s=>ok(s)&&(!s.parent||ids.has(s.parent)));
c.sections.forEach(s=>s.items=(s.items||[]).filter(ok));
const j=JSON.stringify(c);fs.writeFileSync(path.join(D,'content.json'),j);fs.writeFileSync(path.join(D,'.nojekyll'),'');
fs.mkdirSync(path.join(D,'media'),{recursive:true});let n=0;
for(const m of new Set(j.match(/media\/[\w.\-]+/g)||[])){const f=path.join(M,path.basename(m));if(fs.existsSync(f)){fs.copyFileSync(f,path.join(D,'media',path.basename(m)));n++}else console.warn('Aviso: falta',m)}
// Verificación de privacidad
const bad=/_history|control-center|server\.js|\.env|admin\.html/i;
(function w(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name);if(bad.test(e.name)){console.error('PRIVADO en dist:',p);process.exit(1)}if(e.isDirectory())w(p)}})(D);
console.log(`Build OK → dist/  (${c.sections.length} páginas, ${n} medios)`);
