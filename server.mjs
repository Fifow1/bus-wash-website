import http from 'node:http';
import {readFile, stat} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createStore} from './admin-store.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), 'dist');
const port = Number(process.env.PORT || 3000);
const store = createStore(path.join(path.dirname(fileURLToPath(import.meta.url)), 'data', 'admin.json'));
async function adminApi(req,res,url) {
  const send=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data));};
  if (!['localhost','127.0.0.1'].includes(url.hostname)) return send(403,{error:'로컬 PC에서만 접근할 수 있습니다.'});
  if(req.headers.origin && req.headers.origin!==url.origin) return send(403,{error:'다른 사이트에서의 요청은 허용되지 않습니다.'});
  if(req.headers['sec-fetch-site']==='cross-site') return send(403,{error:'다른 사이트에서의 요청은 허용되지 않습니다.'});
  if(req.method==='GET') {
    try{return send(200,await store.read());}catch{return send(500,{error:'저장 파일을 읽을 수 없습니다. data/admin.json을 확인해 주세요.'});}
  }
  if(req.method!=='PUT')return send(405,{error:'지원하지 않는 요청입니다.'});
  if(!req.headers['content-type']?.startsWith('application/json'))return send(415,{error:'JSON 형식만 지원합니다.'});
  let body='';
  try{
    for await (const chunk of req){body+=chunk;if(Buffer.byteLength(body)>5*1024*1024)return send(413,{error:'저장할 데이터가 너무 큽니다.'});}
    let input;try{input=JSON.parse(body);}catch{return send(400,{error:'데이터 형식이 올바르지 않습니다.'});}
    return send(200,await store.save(input));
  }catch(error){return send(error.status||400,{error:error.code?'파일 저장에 실패했습니다. 서버의 저장 공간과 권한을 확인해 주세요.':error.message});}
}
const types = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.gif':'image/gif','.svg':'image/svg+xml','.woff':'font/woff','.woff2':'font/woff2','.ttf':'font/ttf','.eot':'application/vnd.ms-fontobject','.ico':'image/x-icon'};
const server = http.createServer(async (req,res) => {
  const host=req.headers.host;
  if(!host || !new RegExp(`^(localhost|127\\.0\\.0\\.1):${port}$`).test(host)){res.writeHead(403);return res.end('Local access only');}
  const url = new URL(req.url, `http://${host}`);
  if(url.pathname==='/api/admin/state')return adminApi(req,res,url);
  if (url.pathname === '/dialog/privacy.cm') {
    res.writeHead(200, {'Content-Type':'text/html; charset=utf-8'});
    return res.end(await readFile(path.join(root,'privacy-dialog.html')));
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(200, {'Content-Type':'application/json'});
    return res.end(JSON.stringify({result:'ERROR',msg:'로컬 복제본에서는 서버 전송 기능을 사용하지 않습니다.'}));
  }
  let pathname;
  try { pathname = decodeURIComponent(url.pathname); } catch { res.writeHead(400); return res.end(); }
  if (pathname === '/') pathname = url.searchParams.get('mode') === 'privacy' ? '/privacy.html' : '/index.html';
  if (pathname === '/admin' || pathname === '/admin/') pathname = '/admin.html';
  if (/^\/\d+$/.test(pathname)) pathname += '.html';
  const target = path.resolve(root, '.'+pathname);
  if (!target.startsWith(root + path.sep)) { res.writeHead(403); return res.end(); }
  try {
    if (!(await stat(target)).isFile()) throw new Error('Not a file');
    const data = await readFile(target);
    res.writeHead(200, {
      'Content-Type': types[path.extname(target)] || 'application/octet-stream',
      'Cache-Control':'no-cache',
      'Content-Security-Policy': "default-src 'self' data: blob:; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob:; connect-src 'self'; frame-src https://www.google.com https://maps.google.com; form-action 'self'; base-uri 'self'",
    });
    res.end(req.method === 'HEAD' ? undefined : data);
  } catch {
    if (/\.(cm|php)$/.test(pathname)) {
      res.writeHead(200, {'Content-Type':'application/json'});
      res.end(JSON.stringify({result:'SUCCESS',count:0,list:[],html:''}));
    } else { res.writeHead(404, {'Content-Type':'text/plain; charset=utf-8'}); res.end('페이지를 찾을 수 없습니다.'); }
  }
});
server.listen(port,'127.0.0.1', () => console.log(`Sechajang local: http://localhost:${port}`));
server.on('error', error => { console.error(error.message); process.exitCode=1; });
