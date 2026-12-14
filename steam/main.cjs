const {app, BrowserWindow, protocol, net, session} = require('electron');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const base = path.join(__dirname, 'app');
const test = process.env.PORT_TEST === '1';
protocol.registerSchemesAsPrivileged([{scheme:'orbit', privileges:{standard:true,secure:true,supportFetchAPI:true}}]);
app.setName('Orbit Ink');
app.whenReady().then(async () => {
  (test ? session.fromPartition('orbit-test').protocol : protocol).handle('orbit', req => {
    const url = new URL(req.url);
    const file = path.resolve(base, '.' + decodeURIComponent(url.pathname));
    if (url.host !== 'local' || !file.startsWith(base+path.sep)) return new Response(null,{status:403});
    if (url.pathname.startsWith('/api/')) return new Response(null,{status:404});
    return net.fetch(pathToFileURL(file).href);
  });
  const win=new BrowserWindow({width:1280,height:800,show:!test,backgroundColor:'#070e1b',
    webPreferences:{nodeIntegration:false,contextIsolation:true,sandbox:true, ...(test ? {partition:'orbit-test'} : {})}});
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  win.webContents.on('will-navigate', e=>e.preventDefault());
  win.webContents.on('before-input-event',(_,e)=>{
    if(e.type==='keyDown' && e.key==='F11') win.setFullScreen(!win.isFullScreen());
  });
  await win.loadURL('orbit://local/index.html?practice=1');
  if(test) {
    const result=await win.webContents.executeJavaScript("!!(document.getElementById('space') && window.Hangar && window.OrbitRules && window.PracticeFleet && !window.require)");
    console.log('Orbit Ink desktop',result);
    app.exit(result?0:1);
  }
}).catch(e=>{console.error(e);app.exit(1)});
app.on('window-all-closed',()=>app.quit());
