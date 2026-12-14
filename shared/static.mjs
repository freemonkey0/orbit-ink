import {FILES} from './files.mjs';
import {cp, mkdir, rm, writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import path from 'node:path';

const root = path.resolve(import.meta.dirname,'..');
export async function assemble(target) {
  if (!['web','steam'].includes(target)) throw Error('Unknown platform');
  const out = path.join(root, 'release', target);
  const dir = target === 'web' ? out : path.join(out, 'app');
  await rm(out, {recursive:true,force:true});
  await mkdir(dir,{recursive:true});
  for (const name of [...FILES,'LICENSE','NOTICE']) await cp(path.join(root,name),path.join(dir,name));
  await cp(path.join(root,'assets'),path.join(dir,'assets'),{
    recursive:true,
    filter: file => !path.basename(file).startsWith('.') && path.basename(file)!=='fleet-preview.png'
  });
  if (target === 'steam') {
    await cp(path.join(root,'steam/main.cjs'),path.join(out,'main.cjs'));
    await writeFile(path.join(out,'package.json'),JSON.stringify({name:'orbit-ink',main:'main.cjs',private:true}));
  } else {
    const zip=path.join(root,'release/orbit-ink-web.zip');
    await rm(zip,{force:true});
    execFileSync('zip',['-0qr',zip,'.'],{cwd:dir});
    execFileSync('unzip',['-tq',zip]);
  }
  console.log(target,dir);
}
