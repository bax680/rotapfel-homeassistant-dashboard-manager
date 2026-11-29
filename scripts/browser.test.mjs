import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const base='custom_components/rotapfel_dashboard_manager/frontend/';
const server=createServer(async(req,res)=>{try{if(req.url==='/'){res.setHeader('Content-Type','text/html');res.end('<html><body></body></html>');return;}const file=req.url.slice(1);if(!/^[a-z0-9-]+\\.js$/.test(file)){res.writeHead(404).end();return;}res.setHeader('Content-Type','text/javascript');res.end(await readFile(base+file));}catch{res.writeHead(404).end();}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try{
 browser=await chromium.launch({headless:true});
 const page=await browser.newPage();
 await page.goto('http://127.0.0.1:'+server.address().port);
 const result=await page.evaluate(async()=>{
  await import('/rotapfel-manager.js');
  const C=customElements.get('rotapfel-dashboard-manager');
  if(!C)throw Error('Manager not registered');
  const m=new C();
  if(!m.shadowRoot)m.attachShadow({mode:'open'});
  const card={id:'light-a',type:'entity',entity_id:'light.test',title:'Light'};
  m.layout=[{rooms:[{cards:[card]}]}];
  Object.assign(m,{refreshUpdateInfo(){},bindToggles(){},bindClimateControls(){},updateExternalCards(){},externalVariant:()=>null,renderPreview:()=>'<div class="nexus-preview light" data-preview="light-a"><span>On</span></div>'});
  m.shadowRoot.innerHTML='<div class="position-tile" style="width:200px;height:80px"><div class="nexus-preview" data-preview="light-a" style="height:100%;display:flex"><span>Off</span></div></div>';
  const before=m.shadowRoot.querySelector('[data-preview]');
  m.refreshStates();
  const after=m.shadowRoot.querySelector('[data-preview]');
  return {same:before===after,height:after.style.height,text:after.textContent};
 });
 assert.deepEqual(result,{same:true,height:'100%',text:'On'});
 console.log('Browser: native preview identity and fitted style preserved');
}finally{await browser?.close();server.close();}
