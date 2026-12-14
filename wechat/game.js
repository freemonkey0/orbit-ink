'use strict';
const {OrbitRules: rules, OrbitHull: hull} = require('./engine.js');
const canvas = wx.createCanvas();
const c = canvas.getContext('2d');
const info = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
const W = info.windowWidth, H = info.windowHeight, scale = Math.min(3,info.pixelRatio || 1);
canvas.width = W*scale;
canvas.height = H*scale;
c.scale(scale,scale);
const top = (info.safeArea?.top || 18)+46;
const bottom = (info.safeArea?.bottom || H)-78;
const mid = (top+bottom)/2;
const span = Math.min(W-48,bottom-top-142);
const key = 'orbit-ink.wechat.v1';
const mint = '#83f1d5', sky='#a8bde0', orange='#ffbd78';
let strokes=[], drawing, flight=null, last=Date.now(), saved=0, note='', until=0;
let design=hull.measure([]), suspended=false;
const stars=Array.from({length:120},()=>[Math.random()*W,Math.random()*H,Math.random()+0.25]);
function message(s) {note=s;until=Date.now()+2100;}
function persist() {
  saved=last;
  try { wx.setStorageSync(key, {strokes,flight,last}); } catch {message('本地存储空间不足');}
}
try {
  const data=wx.getStorageSync(key);
  if(data && Array.isArray(data.strokes)) {
    strokes=data.strokes;
    design=hull.measure(strokes);
    flight=rules.migrateFlight(data.flight);
    last=Math.min(Date.now(),Number(data.last)||Date.now());
  }
} catch {message('存档无法加载');}
function advance() {
  const now=Date.now();
  if(flight) rules.advanceRealSeconds(flight,Math.max(0,now-last)/1000);
  last=now;
}
function text(s,x,y,size,color=mint,align='center') {
  c.font='bold '+size+'px sans-serif';
  c.fillStyle=color;
  c.textAlign=align;
  c.textBaseline='middle';
  c.fillText(s,x,y);
}
function dot(x,y,r,color) {
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
}
function ship(x,y,w) {
  c.save();c.translate(x,y);c.scale(w/300,w/300);c.translate(-150,-150);
  c.lineCap='round';c.lineJoin='round';c.strokeStyle=mint;c.shadowColor='#4ce1be';c.shadowBlur=8;
  for(const stroke of strokes) {
    c.lineWidth=stroke.width;c.beginPath();
    stroke.points.forEach(([u,v],i)=>i?c.lineTo(u,v):c.moveTo(u,v));c.stroke();
  }
  c.restore();
}
function button(x,w,label,primary) {
  c.fillStyle=primary?mint:'#1d314d';c.fillRect(x,bottom,w,52);
  text(label,x+w/2,bottom+26,16,primary?'#0a2230':'#e2edff');
}
function draw(){
  if(suspended)return;
  advance();
  const now=last;
  const bg=c.createLinearGradient(0,0,W,H);
  bg.addColorStop(0,'#071328');bg.addColorStop(0.55,'#102342');bg.addColorStop(1,'#080f24');
  c.fillStyle=bg;c.fillRect(0,0,W,H);
  for(const [x,y,r] of stars) dot(x,(y+(flight?now*0.009*r:0))%H,r,'#9abfe283');
  text('ORBIT  /  INK',22,top,13,mint,'left');
  text('星际手稿',W-22,top,17,'#edf5ff','right');
  if(!flight) {
    text('画一艘飞船',W/2,top+48,24,'#fff');
    text('在方格里画出闭合轮廓，尖端朝上',W/2,top+78,13,sky);
    const left=(W-span)/2, y=mid+12-span/2;
    c.fillStyle='#081629b0';c.fillRect(left,y,span,span);
    for(let i=0;i<=16;i++)for(let j=0;j<=16;j++)dot(left+i*span/16,y+j*span/16,1,'#386080');
    ship(W/2,mid+12,span);
    text(design.valid?'航速 '+design.speed+'   效率 '+design.efficiency+'   稳定 '+design.stability:'轮廓决定飞行性能',W/2,bottom-48,14,sky);
  } else {
    const from=rules.waypoints[flight.index], to=rules.waypoints[flight.nextIndex];
    text(to?from.name+'  →  '+to.name:'抵达终点',W/2,top+54,21,'#fff');
    text('已飞行 '+flight.distanceKm.toFixed(2)+' km',W/2,top+86,14,sky);
    dot(W/2,mid+135,68,'#244a79');dot(W/2-12,mid+146,66,'#0b1832');
    dot(W/2,mid+39,9+Math.sin(now/120)*2,orange);
    ship(W/2,mid-16,span*0.43);
    text('脉冲 × '+flight.pulseCount+'     '+(flight.speed*1000).toFixed(1)+' m/s',W/2,bottom-48,15,mint);
    if(now-saved>10000)persist();
  }
  if(now<until)text(note,W/2,bottom-19,13,orange);
  button(20,W*.33,flight?'新航程':'清空',false);
  button(W*.33+32,W*.67-52,flight?'脉冲推进':'发射',true);
}
function point(t) {
  return [(t.clientX-W/2)*300/span+150,(t.clientY-mid-12)*300/span+150];
}
wx.onTouchStart(e=>{
  const t=e.touches[0];
  if(!t)return;
  drawing=null;
  if(t.clientY>=bottom && t.clientY<=bottom+52) {
    if(t.clientX>=20 && t.clientX<20+W*.33) {
      if(flight)wx.showModal({title:'开始新航程？',content:'保留船体，结束当前飞行。',success:r=>{if(r.confirm){flight=null;persist();}}});
      else { strokes=[];design=hull.measure(strokes);persist(); }
    } else if(t.clientX>=W*.33+32 && t.clientX<=W-20){
      if(flight) {
        advance();
        const boost={type:'boost'};
        if(rules.validateAction(flight,flight.selfId,boost)) rules.applyAction(flight,flight.selfId,boost,{tick:flight.tick});
        else message('当前航段无法推进');
      } else if(design.valid){
        flight=rules.setup({tick:0},['local']);flight.rivals=[];
        rules.applyAction(flight,'local',{type:'design',...design},{tick:0});
        last=Date.now();
      } else {message('请画一个闭合的船体');return;}
      persist();
    }
    return;
  }
  const p=point(t);
  if(!flight && strokes.length<32 && p.every(n=>n>=0 && n<=300)){
    drawing={width:5,points:[p]};strokes.push(drawing);
  }
});
wx.onTouchMove(e=>{
  if(!drawing || !e.touches[0] || drawing.points.length>=1000)return;
  const p=point(e.touches[0]).map(n=>Math.max(0,Math.min(300,n)));
  drawing.points.push(p);
});
function end(){
  if(!drawing)return;
  const pts=drawing.points,a=pts[0],b=pts[pts.length-1];
  if(pts.length<2)strokes.pop();
  else if(Math.hypot(a[0]-b[0],a[1]-b[1])<18)pts.push(a);
  drawing=null;design=hull.measure(strokes);persist();
}
wx.onTouchEnd(end);
wx.onTouchCancel(end);
wx.onHide(()=>{end();advance();persist();suspended=true;});
wx.onShow(()=>{suspended=false;draw();});
draw();
setInterval(draw,1000/30);
