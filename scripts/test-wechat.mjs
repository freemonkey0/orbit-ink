import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(new URL('../wechat/game.js',import.meta.url));
const load=()=>readFileSync('wechat/game.js','utf8');
let save, now=100000;
const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}})}, {get:(t,k)=>t[k]||(()=>{})});
const hooks={};
const wx={
  createCanvas:()=>({getContext:()=>ctx}),
  getWindowInfo:()=>({windowWidth:400,windowHeight:800,pixelRatio:2}),
  setStorageSync:(_,v)=>{save=JSON.parse(JSON.stringify(v));},getStorageSync:()=>save,
};
for(const event of ['TouchStart','TouchMove','TouchEnd','TouchCancel','Show','Hide'])wx['on'+event]=f=>hooks[event]=f;
const run=()=>vm.runInNewContext(load(),{wx,require,Date:{now:()=>now},setInterval(){}});
const touch=(clientX,clientY)=>({touches:[{clientX,clientY}]});
run();
hooks.TouchStart(touch(200,290));
for(const p of [[260,495],[200,460],[140,495],[200,290]])hooks.TouchMove(touch(...p));
hooks.TouchEnd();
hooks.TouchStart(touch(250,740));
assert.ok(save.flight);
now+=1000;hooks.TouchStart(touch(250,740));hooks.Hide();
assert.equal(save.flight.pulseCount,1);
const dist=save.flight.distanceKm;
now+=60000;run();hooks.Hide();
assert.ok(save.flight.distanceKm>dist);
assert.equal(save.strokes.length,1);
console.log('Orbit Ink WeChat simulation passed: draw, launch, pulse, save and resume.');
