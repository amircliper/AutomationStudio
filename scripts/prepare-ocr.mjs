// Build-time only: all executable OCR assets and language data are packaged locally.
import {copyFileSync,existsSync,mkdirSync,readdirSync,rmSync,statSync} from 'node:fs';
import {resolve,join} from 'node:path';
const root=resolve(import.meta.dirname,'..');
const out=join(root,'src/public/ocr');
const pkg=name=>join(root,'node_modules',name);
const core=pkg('tesseract.js-core'), engine=pkg('tesseract.js'), lang=pkg('@tesseract.js-data/eng');
for(const folder of [core,engine,lang])if(!existsSync(folder))throw Error(`Missing OCR dependency ${folder}. Install pinned dependencies before building.`);
const files=[['worker.min.js',join(engine,'dist/worker.min.js')],['eng.traineddata.gz',join(lang,'4.0.0_best_int/eng.traineddata.gz')]];
for(const f of readdirSync(core))if(/^tesseract-core.*\.wasm(?:\.js)?$/.test(f))files.push([f,join(core,f)]);
for(const f of ['tesseract-core-lstm.wasm.js','tesseract-core-simd-lstm.wasm.js'])if(!files.some(([n])=>n===f))throw Error(`Missing OCR core: ${f}`);
for(const [n,p] of files)if(!existsSync(p)||!statSync(p).size)throw Error(`Missing OCR asset ${n}: install pinned dependencies first.`);
rmSync(out,{recursive:true,force:true});mkdirSync(out,{recursive:true});
for(const [n,p] of files)copyFileSync(p,join(out,n));
for(const [name,path] of [['tesseract',engine],['tesseract-core',core],['eng-data',lang]])for(const filename of ['LICENSE','LICENSE.md','LICENSE.txt','NOTICE','NOTICE.md','README.md','package.json'])if(existsSync(join(path,filename)))copyFileSync(join(path,filename),join(out,`${name}-${filename}`));
console.log(`Prepared ${files.length} local OCR assets.`);
