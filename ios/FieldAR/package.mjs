// Bundle only the showroom's public rendering modules. No CRM, lead endpoints,
// customer files or website scripts are copied into the iPhone application.
import {mkdtemp,copyFile,readFile,writeFile,rm,mkdir,cp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {execFileSync} from 'node:child_process';
import {resolve,basename} from 'node:path';
import {fileURLToPath} from 'node:url';

const dir=fileURLToPath(new URL('.',import.meta.url));
const web=resolve(dir,'Web'),site=resolve(dir,'../../public');
const tmp=await mkdtemp(resolve(tmpdir(),'field-build-'));
try {
 const input=process.argv[2];
 if(input)await cp(resolve(input,'gfs'),resolve(tmp,'x3d/gfs'),{recursive:true});
 else execFileSync(process.execPath,['tools/e2e-site/fetch-viewer-fixtures.mjs',resolve(tmp,'x3d')],{cwd:resolve(dir,'../..'),stdio:'inherit'});
 await cp(resolve(site,'field'),resolve(tmp,'field'),{recursive:true});
 for(const file of ['gfs/studio-catalog.mjs','gfs/owner-model-corrections.mjs','showroom/style-labels.mjs','showroom/model-variants.mjs','showroom/style-finishes.mjs']){
   await mkdir(resolve(tmp,file,'..'),{recursive:true});
   await copyFile(resolve(site,file),resolve(tmp,file));
 }
 await mkdir(web,{recursive:true});
 // Native AR renders the scene directly. Quick Look's dynamic exporter is web-only.
 const build=process.env.ESBUILD||'esbuild';
 execFileSync(build,['field/field.mjs','--bundle','--minify','--platform=browser','--target=safari16','--format=iife','--define:import.meta.url=location.href','--outfile='+resolve(web,'field.js')],{cwd:tmp,stdio:'inherit'});
 for(const file of ['index.html','field.css']){
   let text=await readFile(resolve(site,'field',file),'utf8');
   text=text.replace(/<link rel="manifest".*?>/,'').replace('type="module" src="./field.mjs"','src="field.js"');
   for(const [path] of text.matchAll(/\.\.\/(?:assets|showroom)\/[\w.\/-]+/g)){
     await copyFile(resolve(site,'field',path),resolve(web,basename(path)));
     text=text.replaceAll(path,basename(path));
   }
   await writeFile(resolve(web,file),text);
 }
} finally {await rm(tmp,{recursive:true,force:true});}
