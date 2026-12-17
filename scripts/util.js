const path=require('path');
exports.MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.gif':'image/gif','.mp4':'video/mp4','.webm':'video/webm','.mp3':'audio/mpeg','.ogg':'audio/ogg','.wav':'audio/wav','.m4a':'audio/mp4','.xml':'application/xml','.txt':'text/plain; charset=utf-8'};
// Resuelve una ruta relativa dentro de base; nunca puede salir de ella.
exports.safe=(base,rel)=>{try{rel=decodeURIComponent(rel)}catch{return null}if(rel.includes('\0'))return null;return path.join(base,path.normalize('/'+rel))};
