import {readFile,writeFile,mkdir,cp,readdir,rm} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const project=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const source=path.join(project,'dist');
const output=path.join(project,'site-public');
if(path.dirname(output)!==project||path.basename(output)!=='site-public')throw new Error('Invalid output directory');
await rm(output,{recursive:true,force:true});
await mkdir(output,{recursive:true});
const rawBase=process.env.PUBLIC_BASE_PATH||'';
const base=rawBase==='/'?'':rawBase.replace(/\/$/,'');
if(base&&!/^\/[A-Za-z0-9._/-]+$/.test(base))throw new Error('Invalid PUBLIC_BASE_PATH');
const pages=['index.html','17.html','21.html','22.html','23.html','27.html','28.html','29.html','privacy.html'];
function rewrite(text){
  return text.replace(/(href|src)="\/(?!\/)([^"#]*)"/g,(_,attribute,target)=>{
    if(/^\d+$/.test(target))target+='.html';
    return `${attribute}="${base}/${target}"`;
  }).replace(/url\((['"]?)\/(?!\/)/g,(_,quote)=>`url(${quote}${base}/`);
}
for(const filename of [...pages,'bus.css','bus-fonts.css','bus.js']){
  const content=await readFile(path.join(source,filename),'utf8');
  await writeFile(path.join(output,filename),rewrite(content));
}
await mkdir(path.join(output,'bus-assets'),{recursive:true});
for(const filename of ['bus-tour-wash.webp','bus-tour-interior.webp','bus-tour-fleet.webp','fonts'])await cp(path.join(source,'bus-assets',filename),path.join(output,'bus-assets',filename),{recursive:true});
await writeFile(path.join(output,'.nojekyll'),'');
if((await readdir(output)).some(name=>name.startsWith('admin')||name==='data'))throw new Error('Private admin data in public build');
console.log(`Public website prepared at site-public/ (base: ${base||'/'})`);
