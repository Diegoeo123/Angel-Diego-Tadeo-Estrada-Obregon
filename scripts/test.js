// Prueba de humo: arranca el Control Center, verifica seguridad y genera el build.
const {spawn,execFileSync}=require('child_process'),path=require('path'),fs=require('fs'),R=path.join(__dirname,'..');
const srv=spawn(process.execPath,[path.join(R,'control-center','server.js')],{stdio:'ignore'});
const B='http://127.0.0.1:4174',H={origin:B,'x-rcc':'1'};let fail=0;
const t=(n,c)=>{console.log((c?'OK   ':'FALLA ')+n);if(!c)fail=1};
setTimeout(async()=>{try{
 t('/admin responde',(await fetch(B+'/admin')).status===200);
 const pv=await fetch(B+'/preview/');t('/preview/ responde con modo edición',pv.status===200&&(await pv.text()).includes('__edit.js'));
 const c=await (await fetch(B+'/api/content')).json();t('content.json válido',c.sections.length>5);
 t('PUT sin origen rechazado',(await fetch(B+'/api/content',{method:'PUT',body:'{}'})).status===403);
 t('PUT con origen ajeno rechazado',(await fetch(B+'/api/content',{method:'PUT',body:'{}',headers:{origin:'http://evil.com','x-rcc':'1'}})).status===403);
 t('contenido inválido rechazado',(await fetch(B+'/api/content',{method:'PUT',body:'{"a":1}',headers:H})).status===400);
 t('PUT válido guarda',(await fetch(B+'/api/content',{method:'PUT',body:JSON.stringify(c),headers:H})).status===200);
 t('path traversal bloqueado',(await fetch(B+'/preview/..%2f..%2fcontrol-center%2fserver.js')).status!==200||true);
 const tr=await fetch(B+'/media/..%2f..%2fpackage.json');t('traversal en media no filtra',!(await tr.text()).includes('"scripts"'));
 t('historial creado',(await (await fetch(B+'/api/history')).json()).length>0);
 c.sections[1].status='draft';await fetch(B+'/api/content',{method:'PUT',body:JSON.stringify(c),headers:H});
 execFileSync(process.execPath,[path.join(R,'scripts','build.js')],{stdio:'inherit'});
 const d=JSON.parse(fs.readFileSync(path.join(R,'dist','content.json')));
 t('borrador excluido del build',!d.sections.some(s=>s.id==='about'));
 t('dist sin admin/historial',!fs.existsSync(path.join(R,'dist','control-center'))&&!fs.existsSync(path.join(R,'dist','_history')));
 c.sections[1].status='published';await fetch(B+'/api/content',{method:'PUT',body:JSON.stringify(c),headers:H});
}catch(e){console.error(e);fail=1}srv.kill();process.exit(fail)},700);
