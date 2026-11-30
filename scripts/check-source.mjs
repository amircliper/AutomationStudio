import ts from 'typescript';
import fs from 'node:fs';
import path from 'node:path';
function files(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(path.join(dir,e.name)):[path.join(dir,e.name)]);}
const sources=[...files('src'),...files('tests')].filter(p=>/\.tsx?$/.test(p)).concat(['wxt.config.ts','vitest.config.ts']);
let errors=0;
for(const filename of sources){const source=fs.readFileSync(filename,'utf8');const result=ts.transpileModule(source,{fileName:filename,reportDiagnostics:true,compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.ReactJSX}});for(const d of result.diagnostics??[]){if(d.category===ts.DiagnosticCategory.Error){console.error(filename,ts.flattenDiagnosticMessageText(d.messageText,'\n'));errors++;}}const ast=ts.createSourceFile(filename,source,ts.ScriptTarget.Latest,true);for(const node of ast.statements){if(ts.isImportDeclaration(node)&&ts.isStringLiteral(node.moduleSpecifier)&&node.moduleSpecifier.text.startsWith('.')){const resolved=path.resolve(path.dirname(filename),node.moduleSpecifier.text);if(!fs.existsSync(resolved)){console.error(filename,'missing',node.moduleSpecifier.text);errors++;}}}}
if(errors)process.exitCode=1;else console.log(`Syntax/transpile and relative import existence: ${sources.length} TypeScript files passed (not full typecheck).`);
