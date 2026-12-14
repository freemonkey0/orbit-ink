// Generate a self-contained CommonJS module from the canonical flight rules and hull geometry.
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..');
execFileSync(process.execPath,['scripts/check-rules-sync.mjs'],{cwd:root,env:{...process.env,ORBIT_SYNC_RULES:'1'},stdio:'inherit'});
const read = name=>readFileSync(path.join(root,name),'utf8');
const rules=read('rules.js').replace('globalThis.OrbitRules =','window.OrbitRules =');
writeFileSync(path.join(root,'wechat/engine.js'), '// Generated from logic.js and hull.js. Do not edit.\nconst window = {};\n'+rules+'\n'+read('hull.js')+'\nmodule.exports = window;\n');
