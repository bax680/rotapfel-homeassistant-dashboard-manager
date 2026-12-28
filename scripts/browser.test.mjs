import {chromium} from 'playwright';
import {checkFeedback} from './feedback.browser.mjs';
import {checkLayout} from './layout.browser.mjs';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const base='custom_components/rotapfel_dashboard_manager/frontend/';
const server=createServer(async(req,res)=>{try{if(req.url==='/rotapfel_dashboard_manager/red-apple-logo.png'){res.setHeader('Content-Type','image/png');res.end(await readFile(base+'red-apple-logo.png'));return;}if(req.url==='/favicon.ico'){res.writeHead(204).end();return;}if(req.url==='/'){res.setHeader('Content-Type','text/html');res.end('<html><body></body></html>');return;}const file=req.url.slice(1);if(!/^[a-z0-9-]+[.]js$/.test(file)){res.writeHead(404).end();return;}res.setHeader('Content-Type','text/javascript');res.end(await readFile(base+file));}catch{res.writeHead(404).end();}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
 await checkLayout(browser,'http://127.0.0.1:'+server.address().port);
 const page=await browser.newPage({viewport:{width:1440,height:1000}});
 page.on('console',m=>console.log('Browser console:',m.text()));
 page.on('pageerror',e=>console.error('Page error:',e));
 page.on('response',r=>{if(r.status()>=400)console.error('HTTP',r.status(),r.url());});
 await page.goto('http://127.0.0.1:'+server.address().port);
 const backgroundPath='/rotapfel_dashboard_manager/backgrounds/'+'a'.repeat(64)+'.png';
 const backgroundRequests=[];
 const backgroundRoute=async route=>{
   const signature=new URL(route.request().url()).searchParams.get('authSig');
   backgroundRequests.push(signature);
   if(signature==='expired')return route.fulfill({status:401});
   return route.fulfill({contentType:'image/png',body:await readFile(base+'red-apple-logo.png')});
 };
 await page.route('**'+backgroundPath+'?*',backgroundRoute);
 const background=await page.evaluate(async path=>{
   await import('/rotapfel-canvas-card.js');
   const canvas=document.createElement('rotapfel-canvas-card');
   canvas.connectedCallback=()=>{};
   document.body.append(canvas);
   const layer=document.createElement('div');
   canvas.attachShadow({mode:'open'}).append(layer);
   const requests=[];
   await canvas._setBackground(layer,{image:path});
   const before=layer.style.backgroundImage;
   canvas._hass={user:{is_admin:false},callWS:async request=>{
     requests.push(request);
     return {path:path+'?authSig='+(requests.length===1?'expired':'valid')};
   }};
   await canvas._setBackground(layer,{image:path});
   const displayed=layer.style.backgroundImage;
   const objectUrl=canvas._backgroundObjectUrl;
   const renderable=(await fetch(objectUrl)).ok;
   canvas.remove();
   const revoked=await fetch(objectUrl).then(()=>false,()=>true);
   return {before,displayed,requests,renderable,revoked};
 },backgroundPath);
 assert.equal(background.before,'');
 assert.match(background.displayed,/^url\("blob:/);
 assert.ok(background.renderable&&background.revoked);
 assert.deepEqual(background.requests,Array(2).fill({type:'auth/sign_path',path:backgroundPath}));
 assert.deepEqual(backgroundRequests,['expired','valid']);
 const editorBackground=await page.evaluate(async path=>{
   await import('/rotapfel-manager.js');
   const manager=document.createElement('rotapfel-dashboard-manager');
   manager._loaded=true;manager.items=[];manager.refreshCustomCardCatalog=async()=>[];
   const calls=[];
   manager._hass={states:{},selectedLanguage:'en',callWS:async request=>{
     calls.push(request.type);
     return {path:path+'?authSig=valid'};
   }};
   document.body.append(manager);
   const result=[];
   for(const key of ['_editorImage','_positionImage']){
     const container=document.createElement('div');
     manager.shadowRoot.append(container);
     manager.editorBackground(container,{background:{image:path,opacity:65,size:'contain'}},key);
     const layer=container.firstElementChild;
     for(let i=0;i<80&&!layer.style.backgroundImage;i++)await new Promise(r=>setTimeout(r,25));
     result.push([layer.style.backgroundImage.includes('blob:'),layer.style.opacity,layer.style.backgroundSize]);
     manager[key]();
     if(container.children.length)throw Error('Stale editor background');
   }
   manager.remove();
   return {result,signatures:calls.filter(type=>type==='auth/sign_path').length};
 },backgroundPath);
 assert.deepEqual(editorBackground,{result:[[true,'0.65','contain'],[true,'0.65','contain']],signatures:2});
 await page.unroute('**'+backgroundPath+'?*',backgroundRoute);
 console.log('Browser: managed background signs, retries once, paints and releases its object URL');
 const result=await page.evaluate(async()=>{
  await import('/rotapfel-manager.js');
  const C=customElements.get('rotapfel-dashboard-manager');
  if(!C)throw Error('Manager not registered');
  const m=new C();
  if(!m.shadowRoot)m.attachShadow({mode:'open'});
  const card={id:'light-a',type:'custom',variant:'ha-native',custom_config:{type:'light',entity:'light.test'},title:'Light'};
  m.layout=[{rooms:[{cards:[card]}]}];
  Object.assign(m,{refreshUpdateInfo(){},updateExternalCards(){},renderPreview:()=>'<div class="card-preview light" data-preview="light-a"><span>On</span></div>'});
  m.shadowRoot.innerHTML='<div class="position-tile" style="width:200px;height:80px"><div class="card-preview" data-preview="light-a" style="height:100%;display:flex"><span>Off</span></div></div>';
  const before=m.shadowRoot.querySelector('[data-preview]');
  m.refreshStates();
  const after=m.shadowRoot.querySelector('[data-preview]');
  return {same:before===after,height:after.style.height,text:after.textContent};
 });
 assert.deepEqual(result,{same:true,height:'100%',text:'Off'});
 console.log('Browser: native preview identity and fitted style preserved');
 const setupEditor=target=>target.evaluate(async()=>{
  await import('/rotapfel-manager.js');
  const C=customElements.get('rotapfel-dashboard-manager');
  const m=new C();
  if(!m.shadowRoot)m.attachShadow({mode:'open'});
  m.connectedCallback=()=>{};
  m._hass={states:{'light.test':{state:'on',attributes:{friendly_name:'Light'}},'light.second':{state:'off',attributes:{friendly_name:'Second'}}},selectedLanguage:'en'};
  m.editing='browser-test';m._deviceLayoutProfile='desktop';
  m.canvas={mode:'fixed',width:800,height:600,columns:12,gap:8};
  m.deviceProfiles={desktop:{width:800,height:600,fixed:true}};
  const cards=[{id:'a',type:'placeholder',title:'Light',position:{x:20,y:30,w:300,h:120}},{id:'b',type:'placeholder',title:'Second',position:{x:350,y:30,w:250,h:110}}];
  const tab={id:'tab',name:'Test',rooms:[{id:'room',name:'Room',cards}]};
  m.layout=[tab];m.tabId=tab.id;m.items=[{id:m.editing,name:'Test',layoutProfile:'desktop'}];m.theme='light';
  Object.assign(m,{refreshCustomCardCatalog:async()=>[],mountExternalCards(){},updateExternalCards(){},presentationFor:()=>({tabs:[],rooms:[],navigation:'none',kiosk:true})});
  document.body.append(m);
  m.openPositionEditor(tab);
  window.testManager=m;
  window.testCards=cards;
 });
 await setupEditor(page);
 page.on('dialog',d=>d.accept());
 const editor=page.locator('rotapfel-dashboard-manager .rotapfel-position-overlay');
 const tile=id=>editor.locator('.position-tile[data-id="'+id+'"]');
 const green=[39,174,96],blue=[0,154,196];
 const checkFrames=async(expected)=>{
   const marks=editor.locator('.position-selection-frame');
   assert.equal(await marks.count(),Object.keys(expected).length);
   const points=await Promise.all(['a','b'].map(async id=>{
     const box=await tile(id).boundingBox();
     return [Math.floor(box.x+box.width/2),Math.floor(box.y+1)];
   }));
   const png=(await page.screenshot({animations:'disabled'})).toString('base64');
   const colors=await page.evaluate(async({png,points})=>{
     const image=new Image();
     image.src='data:image/png;base64,'+png;
     await image.decode();
     const canvas=document.createElement('canvas');
     canvas.width=image.width;canvas.height=image.height;
     const ctx=canvas.getContext('2d',{willReadFrequently:true});
     ctx.drawImage(image,0,0);
     return points.map(([x,y])=>Array.from(ctx.getImageData(x,y,1,1).data).slice(0,3));
   },{png,points});
   for(const [index,id] of ['a','b'].entries()){
     if(expected[id])assert.deepEqual(colors[index],expected[id],id+' painted frame');
     else{
       assert.notDeepEqual(colors[index],green,id+' has no reference pixels');
       assert.notDeepEqual(colors[index],blue,id+' has no selection pixels');
     }
   }
 };
 const geometry=async()=>({
   stored:await page.evaluate(()=>window.testCards.map(card=>card.position)),
   boxes:await Promise.all(['a','b'].map(id=>tile(id).boundingBox())),
   measured:await editor.locator('.position-tile[data-id]').evaluateAll(tiles=>tiles.map(tile=>[tile.clientWidth,tile.clientHeight]))
 });
 const initialGeometry=await geometry();
 for(let i=0;i<3;i++){
   await checkFrames({a:green});
   await tile('b').click({modifiers:['Control']});
   await checkFrames({a:green,b:blue});
   await tile('a').click({modifiers:['Control']});
   await checkFrames({b:green});
   await tile('b').click({modifiers:['Control']});
   await checkFrames({});
   assert.equal(await editor.locator('#selected').inputValue(),'');
   await tile('a').click();
 }
 await editor.locator('#select-all-cards').evaluate(button=>button.click());
 await checkFrames({a:green,b:blue});
 assert.deepEqual(await geometry(),initialGeometry,'Selecting must preserve saved and measured geometry and spacing');
 await page.evaluate(()=>window.testManager.render());
 await checkFrames({a:green,b:blue});
 await tile('a').evaluate(tile=>{
   const lateContent=document.createElement('div');
   Object.assign(lateContent.style,{position:'absolute',inset:'0',zIndex:'99999',pointerEvents:'none'});
   lateContent.attachShadow({mode:'open'}).innerHTML='<div style="position:absolute;inset:0;background:white"></div>';
   tile.append(lateContent);
 });
 await checkFrames({a:green,b:blue});
 console.log('Browser: screenshot pixels confirm repeated selection, reference reassignment and late-content paint');
 await page.locator('rotapfel-dashboard-manager #snap').evaluate(e=>e.checked=false);
 await page.locator('rotapfel-dashboard-manager #magnet').evaluate(e=>e.checked=false);
 const grip=tile('a').locator('[data-resize-axis="xy"]');
 await grip.scrollIntoViewIfNeeded();
 await grip.hover();
 const rect=await grip.boundingBox();
 const hit=await grip.evaluate(el=>{const r=el.getBoundingClientRect();return el.getRootNode().elementFromPoint(r.x+r.width/2,r.y+r.height/2)===el;});
 assert.ok(hit,'Resize handle must receive pointer events');
 await page.mouse.move(rect.x+rect.width/2,rect.y+rect.height/2);await page.mouse.down();await page.mouse.move(rect.x-35,rect.y-15,{steps:5});await page.mouse.up();
 assert.ok(await tile('a').locator('.card-preview').isVisible());
 const resized=(await geometry()).stored[0];
 assert.ok(resized.w<300&&resized.h<120,'Diagonal resize must change both axes');
 await checkFrames({a:green,b:blue});
 for(const axis of ['x','y']){
   const before=(await geometry()).stored[0];
   const edge=tile('a').locator('[data-resize-axis="'+axis+'"]');
   const box=await edge.boundingBox();
   const x=box.x+box.width/2,y=box.y+box.height/2;
   await page.mouse.move(x,y);await page.mouse.down();
   await page.mouse.move(x+(axis==='x'?20:9),y+(axis==='y'?15:8),{steps:5});
   await page.mouse.up();
   const after=(await geometry()).stored[0];
   assert.deepEqual([after.x,after.y],[before.x,before.y]);
   assert.ok(after[axis==='x'?'w':'h']>before[axis==='x'?'w':'h']);
   assert.equal(after[axis==='x'?'h':'w'],before[axis==='x'?'h':'w']);
   await checkFrames({a:green,b:blue});
 }
 const beforeNumeric=(await geometry()).stored[0];
 await editor.locator('#pos-w').fill(String(beforeNumeric.w-12));
 await editor.locator('#apply-pos').evaluate(button=>button.click());
 const widthOnly=(await geometry()).stored[0];
 assert.equal(widthOnly.w,beforeNumeric.w-12);
 assert.equal(widthOnly.h,beforeNumeric.h);
 await editor.locator('#pos-h').fill(String(widthOnly.h+12));
 await editor.locator('#apply-pos').evaluate(button=>button.click());
 assert.equal((await geometry()).stored[0].w,widthOnly.w);
 assert.equal((await geometry()).stored[0].h,widthOnly.h+12);
 await editor.locator('#undo-position').evaluate(button=>button.click());
 await editor.locator('#undo-position').evaluate(button=>button.click());
 const beforeScale=(await geometry()).stored;
 await editor.locator('#bulk-scale-percent').fill('80');
 await editor.locator('#bulk-scale-apply').evaluate(button=>button.click());
 const afterScale=(await geometry()).stored;
 for(const [index,before] of beforeScale.entries()){
   assert.deepEqual(afterScale[index],{...before,w:Math.round(before.w*.8),h:Math.round(before.h*.8)});
 }
 await checkFrames({a:green,b:blue});
 await editor.locator('#undo-position').evaluate(button=>button.click());
 assert.deepEqual((await geometry()).stored,beforeScale);
 console.log('Browser: percentage scaling includes the reference and the other selected card; undo restores both');
 const beforeDrag=(await geometry()).stored;
 const cardBox=await tile('a').boundingBox();
 const x=cardBox.x+cardBox.width/2,y=cardBox.y+cardBox.height/2;
 await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+25,y+35,{steps:5});await page.mouse.up();
 const afterDrag=(await geometry()).stored;
 assert.ok(afterDrag[0].x>beforeDrag[0].x&&afterDrag[0].y>beforeDrag[0].y);
 assert.equal(afterDrag[0].x-beforeDrag[0].x,afterDrag[1].x-beforeDrag[1].x);
 assert.equal(afterDrag[0].y-beforeDrag[0].y,afterDrag[1].y-beforeDrag[1].y);
 await checkFrames({a:green,b:blue});
 await page.evaluate(()=>window.testManager.render());
 await checkFrames({a:green,b:blue});
 await editor.locator('#fit-selected-frames').evaluate(button=>button.click());
 await checkFrames({a:green,b:blue});
 await editor.locator('#close').evaluate(button=>button.click());
 assert.equal(await editor.count(),0);
 await page.evaluate(()=>{
   const manager=window.testManager;
   manager.openPositionEditor(manager.layout[0]);
   manager.openPositionEditor(manager.layout[0]);
 });
 assert.equal(await editor.count(),1);
 await checkFrames({a:green,b:blue});
 console.log('Browser: frames follow all resize axes, group movement, frame fitting, redraw');
 await page.locator('rotapfel-dashboard-manager #selected').selectOption('a');
 await page.locator('rotapfel-dashboard-manager #ideal-size-selected').evaluate(b=>b.click());
 await page.waitForTimeout(500);
 const ideal=await page.evaluate(()=>window.testManager.idealCardDimensions(window.testCards[0],800,null));
 assert.equal(await page.evaluate(()=>window.testCards[0].position.w),ideal.w);
 assert.equal(await page.evaluate(()=>window.testCards[1].position.w),250);
 await checkFrames({a:green});
 const singleBefore=(await geometry()).stored;
 const singleBox=await tile('a').boundingBox();
 const singleX=singleBox.x+singleBox.width/2,singleY=singleBox.y+singleBox.height/2;
 await page.mouse.move(singleX,singleY);await page.mouse.down();
 await page.mouse.move(singleX,singleY+20,{steps:5});await page.mouse.up();
 const singleAfter=(await geometry()).stored;
 assert.ok(singleAfter[0].y>singleBefore[0].y);
 assert.deepEqual(singleAfter[1],singleBefore[1]);
 await checkFrames({a:green});
 console.log('Browser: ideal sizing and individual movement preserve the reference');
 await page.evaluate(()=>{const m=window.testManager;const b=window.testCards[1];b.position.x=window.testCards[0].position.x;b.position.y=window.testCards[0].position.y; m.shadowRoot.querySelector('#selected').value='b';m.shadowRoot.querySelector('#selected').dispatchEvent(new Event('change'));for(const axis of ['x','y']){const f=m.shadowRoot.querySelector('#pos-'+axis);f.value=b.position[axis];f.dispatchEvent(new Event('change'));}});
 await page.locator('rotapfel-dashboard-manager #auto-layout-tab').evaluate(b=>b.click());
 await page.waitForTimeout(500);
 assert.ok(await page.evaluate(()=>{const [a,b]=window.testCards.map(c=>c.position);return a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h<=b.y||b.y+b.h<=a.y;}));
 console.log('Browser: automatic layout without overlap');
 const beforeViewZoom=await page.evaluate(()=>JSON.stringify(window.testCards.map(card=>card.position)));
 await editor.locator('#position-zoom').selectOption('100');
 await page.waitForFunction(()=>document.querySelector('rotapfel-dashboard-manager').shadowRoot
   .querySelector('.position-workspace').style.transform==='scale(1)');
 assert.equal(await page.evaluate(()=>JSON.stringify(window.testCards.map(card=>card.position))),beforeViewZoom);
 await editor.locator('#position-zoom').selectOption('fit');

 await page.evaluate(()=>{
   const manager=window.testManager;
   const tab=manager.layout[0];
   tab.rooms.push({id:'other',name:'Other',cards:[{id:'c',type:'placeholder',title:'Other card'}]});
   manager.layout.push({id:'empty',name:'Empty tab',rooms:[]});
   manager.render();
 });
 await editor.locator('#position-room').selectOption('other');
 assert.deepEqual(await editor.locator('[data-reference]').evaluateAll(frames=>frames.map(frame=>frame.dataset.cardId)),['c']);
 await editor.locator('#position-room').selectOption('room');
 await checkFrames({a:green});
 await editor.locator('#select-all-cards').evaluate(button=>button.click());
 await page.evaluate(()=>{
   window.testCards.shift();
   window.testManager.render();
 });
 assert.deepEqual(await editor.locator('[data-reference]').evaluateAll(frames=>frames.map(frame=>frame.dataset.cardId)),['b']);
 assert.equal(await editor.locator('.position-selection-frame').count(),1);
 await page.evaluate(()=>{
   window.testManager.tabId='empty';
   window.testManager.render();
 });
 assert.equal(await editor.locator('.position-selection-frame').count(),0);
 assert.equal(await editor.locator('#selected').inputValue(),'');
 console.log('Browser: room and tab switches and removal leave no stale frames');

 const thermostat=await page.evaluate(()=>{
   const m=window.testManager;
   const card={id:'thermostat-fixture',type:'custom',variant:'ha-native',custom_config:{type:'thermostat'}};
   const tab={rooms:[{cards:[card]}]};
   const oldLayout=m.layout;m.layout=[tab];
   const wrapper=document.createElement('div');
   wrapper.innerHTML='<div class="position-tile" data-id="thermostat-fixture" style="position:relative;box-sizing:border-box;width:350px;height:200px"><div class="external-card-preview" style="height:100%"><div class="external-card-slot" data-external-card="thermostat-fixture"></div></div></div>';
   m.shadowRoot.append(wrapper);
   const tile=wrapper.firstElementChild,slot=tile.querySelector('.external-card-slot');
   const host=document.createElement('div');host.style.cssText='display:block;width:100%;height:300px';
   const shadow=host.attachShadow({mode:'open'});
   shadow.innerHTML='<ha-card style="display:block;height:300px"><div style="height:220px">Temperature</div><div style="height:40px">HVAC modes</div><div style="height:40px">Presets</div></ha-card>';
   slot.append(host);
   m.fitCanvasCards(wrapper);
   const scale=Number(slot.dataset.fitScale);
   const positions=new Map([[card.id,{x:0,y:0,w:350,h:200}]]);
   m.autoFitExternalFrames(tab,wrapper,positions,(c,q)=>{positions.set(c.id,q);tile.style.width=q.w+'px';tile.style.height=q.h+'px';});
   m.fitCanvasCards(wrapper);
   const q=positions.get(card.id),t=tile.getBoundingClientRect(),h=host.getBoundingClientRect();
   const controls=[...shadow.querySelectorAll('div')].every(el=>{const r=el.getBoundingClientRect();return r.bottom<=t.bottom+1&&r.right<=t.right+1;});
   const transform=new DOMMatrix(getComputedStyle(slot).transform);
   const result={scale,shrunkWidth:q.w<350,controls,fit:h.width<=t.width+1&&h.height<=t.height+1,uniform:transform.a===transform.d};
   wrapper.remove();m.layout=oldLayout;return result;
 });
 assert.ok(thermostat.scale>0&&thermostat.scale<1);
 assert.deepEqual({...thermostat,scale:0},{scale:0,shrunkWidth:true,controls:true,fit:true,uniform:true});
 console.log('Browser: native thermostat fixture retains HVAC and presets after two-axis frame fit');

 await page.evaluate(()=>{
   const manager=window.testManager;
   manager.canvas={mode:'fixed',width:800,height:600,columns:12,gap:8};
   manager._deviceLayoutProfile='fire_hd';
   manager.deviceProfiles={fire_hd:{name:'Fire HD',width:800,height:600,fixed:true}};
   manager.layout=[{id:'spacing',name:'Spacing',rooms:[{id:'space',name:'Space',cards:[
     {id:'a',type:'placeholder',title:'Reference',position:{x:160,y:150,w:101,h:81}},
     {id:'b',type:'placeholder',title:'Second',position:{x:400,y:320,w:80,h:60}},
     {id:'obstacle',type:'placeholder',title:'Obstacle',position:{x:560,y:400,w:180,h:150}}
   ]}]}];
   manager.tabId='spacing';
   window.testCards=manager.layout[0].rooms[0].cards;
   manager.presentationFor=()=>({navigation:'bar',navigationPosition:'left',kiosk:true,showRoomTabs:false,tabs:[{path:'spacing',label:'Navigation'}]});
   manager.render();
 });
 const visibleGeometry=()=>editor.locator('.position-tile[data-id]').evaluateAll(tiles=>{
   const workspace=tiles[0].closest('.position-workspace');
   const canvas=workspace.getBoundingClientRect(),scale=canvas.width/workspace.offsetWidth;
   return Object.fromEntries(tiles.map(tile=>{
     const r=tile.getBoundingClientRect();
     return [tile.dataset.id,[(r.x-canvas.x)/scale,(r.y-canvas.y)/scale,r.width/scale,r.height/scale].map(Math.round)];
   }));
 });
 const clickEditor=selector=>editor.locator(selector).evaluate(button=>button.click());
 const setSpacing=async gap=>{
   await editor.locator('#fixed-card-gap').evaluate((field,value)=>field.value=value,gap);
 };
 await tile('b').click({modifiers:['Control']});
 await checkFrames({a:green,b:blue});
 const starting=await visibleGeometry();
 await clickEditor('[data-align="hcenter"]');
 assert.deepEqual((await visibleGeometry()).b,[171,320,80,60]);
 await clickEditor('#undo-position');
 assert.deepEqual(await visibleGeometry(),starting);
 await clickEditor('#redo-position');
 assert.deepEqual((await visibleGeometry()).b,[171,320,80,60]);
 await clickEditor('#undo-position');
 await clickEditor('[data-align="vcenter"]');
 assert.deepEqual((await visibleGeometry()).b,[400,161,80,60]);
 await clickEditor('#undo-position');
 await editor.locator('#distribution-mode').evaluate(select=>{
   select.value='fixed';select.dispatchEvent(new Event('change'));
 });
 for(const gap of [0,8,20]){
   await setSpacing(gap);
   await clickEditor('[data-distribution-axis="x"]');
   let drawn=await visibleGeometry();
   assert.deepEqual(drawn,{a:starting.a,b:[261+gap,150,80,60],obstacle:starting.obstacle});
   await clickEditor('[data-distribution-axis="x"]');
   assert.deepEqual(await visibleGeometry(),drawn);
   await checkFrames({a:green,b:blue});
   await clickEditor('#undo-position');
   assert.deepEqual(await visibleGeometry(),starting);
   await clickEditor('[data-distribution-axis="y"]');
   drawn=await visibleGeometry();
   assert.deepEqual(drawn,{a:starting.a,b:[160,231+gap,80,60],obstacle:starting.obstacle});
   await clickEditor('[data-distribution-axis="y"]');
   assert.deepEqual(await visibleGeometry(),drawn);
   await checkFrames({a:green,b:blue});
   await clickEditor('#undo-position');
   assert.deepEqual(await visibleGeometry(),starting);
 }

 // Force the horizontal candidate against a stationary card near real navigation.
 await page.evaluate(()=>{
   window.testCards[2].position={x:250,y:145,w:350,h:100};
   window.testManager.render();
 });
 await editor.locator('#distribution-mode').evaluate(select=>select.value='fixed');
 await setSpacing(8);
 await clickEditor('[data-distribution-axis="x"]');
 const aroundObstacles=await visibleGeometry();
 assert.deepEqual(aroundObstacles.obstacle,[250,145,350,100]);
 assert.equal(aroundObstacles.b[0]-aroundObstacles.a[0]-101,8);
 const overlap=await editor.evaluate(root=>{
   const a=root.querySelector('[data-id="a"]').getBoundingClientRect();
   const b=root.querySelector('[data-id="b"]').getBoundingClientRect();
   const obstacles=[...root.querySelectorAll('.rotapfel-tabs,[data-id="obstacle"]')].map(el=>el.getBoundingClientRect());
   const intersects=(r,s)=>r.left<s.right-0.5&&r.right>s.left+0.5&&r.top<s.bottom-0.5&&r.bottom>s.top+0.5;
   return obstacles.some(r=>intersects(a,r)||intersects(b,r));
 });
 assert.equal(overlap,false);
 await checkFrames({a:green,b:blue});

 // Reload through the manager's dashboard entry point with a simulated save_layout API.
 await page.evaluate(async()=>{
   const manager=window.testManager;
   manager.api=async(action,payload)=>{
     if(action!=='save_layout')throw Error(action);
     window.savedArrangement=JSON.parse(JSON.stringify(payload));
     return {dashboards:[{...window.savedArrangement,name:'Test'}]};
   };
   await manager.saveLayout();
   manager.editing=null;
   manager.render();
   manager.shadowRoot.querySelector('[data-action="layout"]').click();
   manager.shadowRoot.querySelector('#position-editor').click();
   window.testCards=manager.layout[0].rooms[0].cards;
 });
 assert.deepEqual(await visibleGeometry(),aroundObstacles);
 await tile('b').click({modifiers:['Control']});
 await checkFrames({a:green,b:blue});

 // A full-size stationary blocker leaves no legal placement or undo entry.
 await page.evaluate(()=>{
   window.testCards[2].position={x:0,y:0,w:800,h:600};
   window.testManager.render();
 });
 const blocked=await visibleGeometry();
 assert.ok(await editor.locator('#undo-position').isDisabled());
 const rejected=page.waitForEvent('dialog');
 await clickEditor('[data-distribution-axis="x"]');
 assert.match((await rejected).message(),/positions are unchanged/);
 assert.deepEqual(await visibleGeometry(),blocked);
 assert.ok(await editor.locator('#undo-position').isDisabled());
 await checkFrames({a:green,b:blue});
 console.log('Browser: AP05 geometry, navigation, undo/redo, atomic rejection and save/reload verified');

 await page.evaluate(()=>{
   const manager=window.testManager;
   const room={id:'late-room',name:'Late room',cards:[
     {id:'late',type:'custom',title:'Late card',custom_config:{type:'custom:late-card'},position:{x:30,y:30,w:350,h:200}},
     {id:'stationary',type:'placeholder',title:'Stationary',position:{x:400,y:30,w:100,h:100}}
   ]};
   manager.layout=[{id:'late-tab',name:'Late tab',rooms:[room]}];
   manager.tabId='late-tab';
   manager.presentationFor=()=>({kiosk:true,navigation:'none',showRoomTabs:false});
   manager.render();
 });
 const lateTile=tile('late');
 const lateSlot=lateTile.locator('.external-card-slot');
 assert.equal(await lateSlot.locator('*').count(),0);
 await clickEditor('#fit-active-frame');
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 await lateSlot.evaluate(slot=>{
   const host=document.createElement('div');
   host.style.cssText='display:block;width:400px;height:300px';
   host.attachShadow({mode:'open'}).innerHTML='<div class="card" style="width:400px;height:300px"></div>';
   slot.replaceChildren(host);
 });
 await page.waitForFunction(()=>{
   const root=window.testManager.shadowRoot;
   return Number.parseFloat(root.querySelector('.position-tile[data-id="late"]').style.width)<350;
 },null,{timeout:4000});
 assert.equal(await tile('stationary').evaluate(el=>el.style.cssText.includes('left: 400px;')),true);
 console.log('Browser: AP12 frame fit resumes when a card mounts after the fit request');

 await page.evaluate(async()=>{
   const manager=window.testManager;
   manager._positionEditor?.close();
   manager._deviceLayoutProfile='iphone';
   manager.deviceProfiles={};
   manager.standardExternalSize=async()=>null;
   const blocker={id:'insert-blocker',type:'placeholder',position:{x:8,y:125,w:380,h:60,positionLocked:true}};
   const below={id:'insert-below',type:'placeholder',position:{x:8,y:750,w:380,h:115}};
   const room={id:'insert-room',name:'Insert room',cards:[blocker,below]};
   const tab={id:'insert-tab',name:'Insert tab',rooms:[room]};
   manager.layout=[tab];
   manager.tabId=tab.id;
   const card={id:'inserted',type:'custom',variant:'ha-native',title:'Native thermostat fixture',custom_config:{type:'thermostat'}};
   if(!await manager.placeNewCard(room,card))throw Error('Could not insert fixture');
   room.cards.push(card);
   window.insertFixture={card,blocker,initial:{...card.position}};
   manager.render();
 });
 const insertedSlot=page.locator('.canvas-preview .external-card-slot[data-external-card="inserted"]');
 await insertedSlot.evaluate(slot=>{
   const host=document.createElement('div');
   host.style.cssText='display:block;width:100%;min-width:500px;height:250px';
   host.attachShadow({mode:'open'}).innerHTML='<div class="card" style="width:100%;height:250px">Native thermostat fixture</div>';
   slot.replaceChildren(host);
 });
 await page.waitForFunction(()=>window.insertFixture.card.position.w===378,null,{timeout:4000});
 const placed=await page.evaluate(()=>window.insertFixture);
 assert.deepEqual(placed.initial,{x:8,y:8,w:320,h:100});
 assert.deepEqual(placed.card.position,{x:8,y:193,w:378,h:191});
 assert.deepEqual(placed.blocker.position,{x:8,y:125,w:380,h:60,positionLocked:true});
 const fitted=await insertedSlot.evaluate(slot=>{
   const frame=slot.closest('.position-tile').getBoundingClientRect(),card=slot.firstElementChild.getBoundingClientRect();
   const matrix=new DOMMatrix(getComputedStyle(slot).transform);
   return card.right<=frame.right+1&&card.bottom<=frame.bottom+1&&matrix.a===matrix.d&&matrix.a>0;
 });
 assert.equal(fitted,true);
 console.log('Browser: F02 newly inserted 402px-profile card fits automatically after late mounting');
 assert.equal(await page.evaluate(()=>window.insertFixture.card.deviceLayouts),undefined);
 await page.evaluate(async()=>{
   const manager=window.testManager;
   const tab=manager.layout[0];
   const direct={id:tab.id+'-direct',name:'Direct tab cards',cards:[{id:'template-obstacle',type:'placeholder',
     position:{x:8,y:125,w:380,h:60}}]};
   tab.rooms.push(direct);
   manager.standardExternalSize=async()=>({w:500,h:250});
   const template=manager.libraryCardData({id:'original',type:'custom',title:'Custom template',position:{x:4,y:4,w:95,h:65},
     custom_config:{type:'custom:template-fixture',settings:{label:'preserved'}}});
   template.id='template-inserted';
   window.templateFixture={direct,template};
   await manager.previewCardInsertion(direct,template,()=>{});
 });
 await page.locator('dialog[open] #insertion-apply').click();
 const templateResult=await page.evaluate(()=>window.templateFixture.template);
 assert.deepEqual(templateResult.position,{x:8,y:392,w:378,h:191});
 assert.equal(templateResult.deviceLayouts,undefined);
 assert.deepEqual(templateResult.custom_config,{type:'custom:template-fixture',settings:{label:'preserved'}});
 const exportedLayouts=await page.evaluate(()=>{
   const m=window.testManager;
   const {yaml}=m.exportDashboard({layoutProfile:'iphone',tabs:m.layout,canvas:m.canvas,deviceProfiles:{iphone:m.deviceProfiles.iphone}});
   return yaml.views[0].cards[0].elements.find(element=>element.card.type==='custom:template-fixture').device_layouts;
 });
 assert.deepEqual(exportedLayouts,{iphone:{...templateResult.position,z:0}});
 await page.evaluate(async()=>{
   const manager=window.testManager;
   const room=window.templateFixture.direct;
   manager.standardExternalSize=async()=>null;
   window.manualInsertion={id:'manual-insertion',type:'custom',title:'Manual insertion',custom_config:{type:'custom:template-fixture'}};
   await manager.previewCardInsertion(room,window.manualInsertion,()=>{});
 });
 await page.locator('dialog[open] #insertion-map').press('ArrowDown');
 await page.locator('dialog[open] #insertion-apply').click();
 assert.deepEqual(await page.evaluate(()=>{
   const manager=window.testManager,card=window.manualInsertion;
   return {pending:manager._insertedCardFits.has(card),h:card.position.h};
 }),{pending:false,h:100});
 console.log('Browser: measured template placement, profile-specific obstacles and manual placement verified');


 await page.setViewportSize({width:390,height:844});
 await page.evaluate(async()=>{
   await import('/rotapfel-canvas-card.js');
   window.loadCardHelpers=async()=>({createCardElement(){
     const el=document.createElement('div');el.style.cssText='display:block;width:100%;min-width:500px;height:220px';
     const root=el.attachShadow({mode:'open'});root.innerHTML='<div class="card" style="height:220px"><svg width="200" height="150"><circle cx="75" cy="75" r="60" fill="orange"/></svg><div>generic SVG fixture</div></div>';return el;
   }});
   window.testManager.remove();
   const main=document.createElement('home-assistant-main');
   main.style.display='block';
   main.narrow=true;
   const shell=main.attachShadow({mode:'open'});
   const drawer=document.createElement('ha-drawer');
   drawer.style.display='block';
   drawer.open=false;
   drawer.append(document.createElement('ha-sidebar'));
   main.addEventListener('hass-toggle-menu',event=>{
     if(!event.composed||!event.bubbles)throw Error('Native menu event must cross shadow roots');
     drawer.open=!drawer.open;
     drawer.toggleAttribute('open',drawer.open);
   });
   const live=document.createElement('rotapfel-canvas-card');
   drawer.append(live);shell.append(drawer);document.body.append(main);
   live.hass={dockedSidebar:'auto',selectedLanguage:'en'};
   window.nativeShell=main;
   live._manualProfile='iphone';
   live.setConfig({canvas_width:800,canvas_height:600,layout_profile:"iphone",device_profiles:{iphone:{width:402,height:844,fixed:false}},rooms:[{id:'a',name:'A'},{id:'b',name:'B'}],presentation:{navigation:'none',showRoomTabs:true},elements:[{x:0,y:100,w:300,h:240,card:{type:'custom:example-svg-card'},device_layouts:{iphone:{x:10,y:100,w:380,h:240}}}]});
   window.liveCanvas=live;
 });
 await page.waitForFunction(()=>window.liveCanvas?.shadowRoot.querySelector('.external-fit')?.style.transform);
 const live=await page.evaluate(()=>{const root=window.liveCanvas.shadowRoot,tile=root.querySelector('.tile'),fit=root.querySelector('.external-fit'),nav=root.querySelector('.rotapfel-room-tabs'),t=tile.getBoundingClientRect(),f=fit.firstElementChild.getBoundingClientRect(),n=nav.getBoundingClientRect();return {roomOverlay:nav.parentElement.classList.contains('rotapfel-navigation-layout'),roomPosition:getComputedStyle(nav).position,cardFits:f.width<=t.width+1&&f.height<=t.height+1,withinViewport:t.right<=innerWidth+1,navClear:n.bottom<=t.top||n.right<=t.left||n.left>=t.right||n.top>=t.bottom};});
 assert.deepEqual(live,{roomOverlay:true,roomPosition:'static',cardFits:true,withinViewport:true,navClear:true});
 console.log('Browser: published iPhone generic SVG fixture fits and compact room navigation is clear');

 const liveCard=page.locator('rotapfel-canvas-card');
 const menu=liveCard.locator('.rotapfel-menu');
 const nativeDrawer=page.locator('home-assistant-main ha-drawer');
 await page.evaluate(()=>{
   window.setSidebarFixture=(position,overrides={},profile='iphone')=>{
     const screens={iphone:{width:390,height:600,fixed:false},fire_hd:{width:1024,height:600,fixed:true},desktop:{width:1440,height:600,fixed:true}};
     window.liveCanvas.setConfig({
       canvas_width:800,canvas_height:600,
       layout_profile:profile,device_profiles:{[profile]:screens[profile]},
       rooms:[{id:'a',name:'Kitchen and dining room'},{id:'b',name:'Living room'}],
       presentation:{
         navigation:'bar',navigationPosition:position,showRoomTabs:true,
         tabs:[{path:'overview',label:'Dashboard overview'},{path:'settings',label:'Settings'}],...overrides
       },
       elements:[{x:0,y:0,w:390,h:600,card:{type:'custom:example-svg-card'}}]
     });
   };
 });
 for(const position of ['top','center','bottom','left','right']){
   await page.evaluate(position=>window.setSidebarFixture(position),position);
   await liveCard.locator('.tile').waitFor({state:'visible'});
   assert.equal(await menu.isVisible(),true);
   const bounds=await liveCard.evaluate(card=>{
     const root=card.shadowRoot;
     const box=selector=>root.querySelector(selector).getBoundingClientRect();
     const tabs=box('.rotapfel-tabs'),rooms=box('.rotapfel-room-tabs'),tile=box('.tile'),button=box('.rotapfel-menu');
     const overlap=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1;
     return {
       clear:!overlap(tabs,rooms)&&!overlap(tabs,tile)&&!overlap(rooms,tile),
       touchTarget:button.width>=44&&button.height>=44,
       placement:tabs.top>=tile.bottom-1?'bottom':tabs.right<=tile.left+1?'left':tabs.left>=tile.right-1?'right':'top',
       centered:Math.abs((tabs.left+tabs.right)-(tile.left+tile.right))<=2
     };
   });
   assert.equal(bounds.clear,true,position);
   assert.equal(bounds.touchTarget,true,position);
   assert.equal(bounds.placement,position==='center'?'top':position);
   if(position==='center'||position==='bottom')assert.equal(bounds.centered,true,position);
   await menu.click();
   assert.equal(await nativeDrawer.getAttribute('open'),'');
   assert.equal(await menu.getAttribute('aria-expanded'),'true');
   await menu.click();
   assert.equal(await nativeDrawer.getAttribute('open'),null);
   assert.equal(await menu.getAttribute('aria-expanded'),'false');
 }
 assert.equal(await page.locator('ha-sidebar').count(),1);
 await page.evaluate(()=>window.liveCanvas.hass={dockedSidebar:'always_hidden'});
 assert.equal(await menu.isVisible(),false);
 await page.evaluate(()=>window.liveCanvas.hass={dockedSidebar:'docked',kioskMode:true});
 assert.equal(await menu.isVisible(),false);
 await page.evaluate(()=>{
   window.liveCanvas.hass={dockedSidebar:'auto'};
   window.setSidebarFixture('top',{kiosk:true});
 });
 assert.equal(await menu.isVisible(),false);
 await page.evaluate(()=>{
   const url=new URL(location.href);url.searchParams.set('rotapfel_exit_kiosk','');
   history.replaceState(null,'',url);window.dispatchEvent(new Event('location-changed'));
 });
 assert.equal(await menu.isVisible(),true);
 await page.evaluate(()=>window.setSidebarFixture('top',{navigation:'none'}));
 assert.equal(await menu.isVisible(),true);
 await page.evaluate(()=>window.setSidebarFixture('top',{shared:true}));
 assert.equal(await menu.count(),0);
 for(const width of [1024,1366,1920]){
   await page.setViewportSize({width,height:900});
   await page.evaluate(profile=>{
     window.nativeShell.narrow=false;
     window.setSidebarFixture('right',{},profile);
   },width===1024?'fire_hd':'desktop');
   assert.equal(await menu.isVisible(),false);
   assert.equal(await liveCard.locator('.rotapfel-tabs').evaluate(nav=>getComputedStyle(nav).position),'absolute');
   assert.equal(await liveCard.locator('.rotapfel-tab-item').first().isVisible(),true);
 }
 const priorViewport=page.viewportSize();
 for(const height of [900,530,900]){
   await page.setViewportSize({width:1024,height});
   await page.evaluate(()=>window.setSidebarFixture('bottom',{},'fire_hd'));
   await page.waitForFunction(()=>{
     const root=window.liveCanvas.shadowRoot;
     const view=root.querySelector('.viewport').getBoundingClientRect();
     return Math.abs(view.bottom-innerHeight)<=1&&root.querySelector('.tile');
   });
   const bounds=await liveCard.evaluate(card=>{
     const root=card.shadowRoot,box=s=>root.querySelector(s).getBoundingClientRect();
     return {bottom:box('.rotapfel-tabs').bottom,inside:box('.canvas').bottom<=box('.viewport').bottom+1,
       profileHeight:root.querySelector('.canvas').offsetHeight};
   });
   assert.ok(Math.abs(bounds.bottom-height)<=1&&bounds.inside);
   assert.equal(bounds.profileHeight,600);
 }
 await page.setViewportSize(priorViewport);
 await page.evaluate(()=>window.setSidebarFixture('right',{},'desktop'));
 console.log('Browser: AP11 native drawer events, preferences, all navigation positions and wide layouts verified');

 const navColors=await page.evaluate(async()=>{
   const {renderRotapfelNavigation,renderRotapfelRoomTabs,rotapfelNavigationCss}=await import('/rotapfel-canvas-card.js');
   const host=document.createElement('div');
   const root=host.attachShadow({mode:'open'});
   root.innerHTML=`<style>${rotapfelNavigationCss}</style>`;
   document.body.append(host);
   const layout=document.createElement('div');
   layout.className='rotapfel-navigation-layout';
   layout.style.setProperty('--primary-background-color','#abcdef');
   root.append(layout);
   const color=node=>getComputedStyle(node).backgroundColor;
   try{
     return [{},{dashboardBackground:{color:'#123456'}},{
       dashboardBackground:{color:'#123456'},navigationStyle:{frameBackground:'#112233',background:'#445566',activeBackground:'#778899'},
       roomTabStyle:{frameBackground:'#223344',background:'#556677',activeBackground:'#8899aa'}
     }].map(presentation=>{
       const settings={...presentation,navigation:'buttons',tabs:[{path:'one',label:'One'},{path:'two',label:'Two'}],path:'one'};
       const nav=renderRotapfelNavigation(settings,{preview:true});
       const rooms=renderRotapfelRoomTabs([{id:'one'},{id:'two'}],'one',settings);
       layout.replaceChildren(nav,rooms);
       return [color(nav),...Array.from(nav.querySelectorAll('.rotapfel-tab-item'),color),
         color(rooms),...Array.from(rooms.querySelectorAll('.rotapfel-tab-item'),color)];
     });
   }finally{host.remove();}
 });
 assert.deepEqual(navColors,[
   Array(6).fill('rgb(171, 205, 239)'),
   Array(6).fill('rgb(18, 52, 86)'),
   ['rgb(17, 34, 51)','rgb(119, 136, 153)','rgb(68, 85, 102)','rgb(34, 51, 68)','rgb(136, 153, 170)','rgb(85, 102, 119)'],
 ]);
 console.log('Browser: navigation frame and button colors inherit the dashboard and preserve explicit overrides');

 for(const [language,labels] of [
   ['de',['Hintergrundfarbe des Navigationsrahmens','Hintergrundfarbe der Navigationsbuttons und -symbole']],
   ['en',['Navigation frame background color','Navigation button and icon background color']],
 ]){
   const dialogState=await page.evaluate(async language=>{
     const manager=new window.testManager.constructor();
     manager.refreshCustomCardCatalog=async()=>[];
     manager.render=()=>{};
     manager.attachShadow({mode:'open'});
     manager._hass={selectedLanguage:language};
     manager.canvas={background:{color:'#123456'},presentation:{navigationStyle:{background:'#112233'}}};
     document.body.append(manager);
     try{
       manager.presentationDialog(null);
       const dialog=manager.shadowRoot.querySelector('dialog:has(#presentation-nav)');
       const frame=dialog.querySelector('#navigation-style-frameBackground');
       const button=dialog.querySelector('#navigation-style-background');
       const label=input=>input.closest('label').textContent.trim();
       const initial=[frame.value,button.value];
       frame.value='#778899';
       frame.dispatchEvent(new Event('input'));
       dialog.querySelector('[data-apply]').click();
       return {initial,labels:[label(frame),label(button)],saved:manager.canvas.presentation.navigationStyle};
     }finally{manager.remove();}
   },language);
   assert.deepEqual(dialogState,{initial:['#123456','#112233'],labels,saved:{frameBackground:'#778899',background:'#112233'}});
 }
 console.log('Browser: navigation color controls are labeled in DE/EN and save both custom values');

 const arrangementDecisions={};
 for(const [profile,roomId] of [['desktop','f04-direct'],['fire_hd','f04-room']]){
   await page.evaluate(({profile,roomId})=>{
     const m=window.testManager;
     m._positionEditor?.close();
     if(!m.isConnected)document.body.append(m);
     m.editing="browser-test";
     m.deviceProfiles[profile]={name:profile,width:480,height:300,fixed:true};
     m._deviceLayoutProfile=profile;
     m.presentationFor=()=>({navigation:'none',showRoomTabs:false});
     const cards=[[310,0,170,210],[0,110,140,190],[150,218,330,70],[142,0,160,60]]
       .map(([x,y,w,h],i)=>({id:'f04-'+i,type:'placeholder',title:'Card '+i,position:{x,y,w,h}}));
     const tab={id:'f04',name:'F04',rooms:[{id:roomId,name:roomId,cards}]};
     m.layout=[tab];m.tabId=tab.id;
     m.openPositionEditor(tab);
   },{profile,roomId});
   await setSpacing(8);
   const before=await visibleGeometry();
   const decision=await editor.locator('#auto-layout-tab').evaluate(async button=>{
     const oldAlert=window.alert,oldConfirm=window.confirm;
     let result='no change';
     window.alert=()=>{result='alert';};
     window.confirm=()=>{result='confirm';return true;};
     try{
       button.click();
       await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
       return result;
     }finally{window.alert=oldAlert;window.confirm=oldConfirm;}
   });
   arrangementDecisions[profile]=decision;
   const after=await visibleGeometry();
   if(decision==='alert'){assert.deepEqual(after,before);continue;}
   assert.notDeepEqual(after,before);
   const entries=Object.values(after);
   for(const [id,[x,y,w,h]] of Object.entries(after)){
     assert.deepEqual([w,h],before[id].slice(2));
     assert.ok(x>=0&&y>=0&&x+w<=480&&y+h<=300);
   }
   for(const [i,[x,y,w,h]] of entries.entries())for(const [a,b,c,d] of entries.slice(i+1)){
     assert.ok(x+w+8<=a||a+c+8<=x||y+h+8<=b||b+d+8<=y);
   }
 }
 assert.deepEqual(arrangementDecisions,{desktop:'confirm',fire_hd:'confirm'},'Both profiles must arrange without prior distribution');
 console.log('Browser: F04 direct automatic arrangement succeeds in bounded Desktop and Fire HD profiles');

 await page.evaluate(()=>{
   const m=window.testManager;
   m._positionEditor?.close();
   m._deviceLayoutProfile='iphone';
   const card={id:'offscreen',title:'Below fold',type:'placeholder',position:{x:10,y:950,w:130,h:80}};
   const tab={id:'miniature-tab',name:'Miniatures',rooms:[
     {id:'miniature-tab-direct',name:'Direct',cards:[]},
     {id:'miniature-room',name:'Inactive room',cards:[card]}
   ]};
   m.layout=[tab,{id:'another-tab',name:'Other tab',rooms:[]}];m.tabId=tab.id;
   window.miniatureCard=card;
   localStorage.removeItem(m.layoutMiniaturesKey());
   m.render();
 });
 const managerPanel=page.locator('rotapfel-dashboard-manager');
 const panes=managerPanel.locator('.rw-layout .rw-body>.rw-pane');
 assert.equal(await panes.count(),3);
 const [scopes,cards,preview]=await Promise.all([0,1,2].map(i=>panes.nth(i).boundingBox()));
 assert.ok(Math.abs(scopes.width/cards.width-1.09)<.01,JSON.stringify({scopes,cards}));
 assert.ok(Math.abs(cards.width-preview.width)<=1);
 assert.ok(scopes.x+scopes.width<=cards.x+1&&cards.x+cards.width<=preview.x+1);
 const headings=await Promise.all([0,1,2].map(i=>panes.nth(i).locator(':scope > h2').boundingBox()));
 assert.ok(Math.max(...headings.map(box=>box.y))-Math.min(...headings.map(box=>box.y))<=2,JSON.stringify(headings));
 assert.equal(await panes.nth(0).locator('.fut-scopes').count(),1);
 assert.equal(await panes.nth(1).locator('.fut-cards .room-card-list').count(),1);
 assert.equal(await panes.nth(2).locator('.room-editor-side').count(),1);
 assert.equal(await panes.nth(0).locator('#direct-library + #position-editor:last-child').count(),1);
 assert.equal(await panes.nth(0).locator('.fut-scopes + .layout-control-panel').count(),1);
 assert.equal(await panes.nth(2).locator('#position-editor,#fut-position,[data-side-action=position]').count(),0);
 assert.equal(await panes.nth(1).locator('#fut-position').isVisible(),false);
 assert.equal(await panes.nth(2).locator('#preview-viewport').isVisible(),true);
 assert.ok((await managerPanel.locator('#save-layout').boundingBox()).y>=cards.y+cards.height-1);
 assert.equal(await managerPanel.locator('.rw-foot #back').count(),1);
 const beforePreview=await managerPanel.locator('#preview-viewport').boundingBox();
 await managerPanel.locator('#fut-open-preview').click();
 assert.equal(await managerPanel.locator('#fut-open-preview').getAttribute('aria-expanded'),'true');
 assert.ok((await managerPanel.locator('#preview-viewport').boundingBox()).width>beforePreview.width);
 assert.equal(await panes.nth(1).isVisible(),false);
 await page.keyboard.press('Escape');
 assert.equal(await managerPanel.locator('#fut-open-preview').getAttribute('aria-expanded'),'false');
 assert.equal(await panes.nth(1).isVisible(),true);
 const miniatures=page.locator('rotapfel-dashboard-manager #layout-miniatures');
 const showMiniatures=page.locator('rotapfel-dashboard-manager #show-layout-miniatures');
 assert.equal(await miniatures.locator('[data-miniature-tab]').count(),0);
 await showMiniatures.check();
 assert.equal(await miniatures.locator('[data-miniature-tab]').count(),2);
 assert.equal(await miniatures.locator('[data-miniature-room]').count(),2);
 const inactive=miniatures.locator('[data-miniature-room="miniature-room"]');
 assert.equal(await inactive.locator('[title="Below fold"]').isVisible(),true);
 assert.equal(await inactive.locator('.layout-miniature-canvas').evaluate(el=>el.style.aspectRatio),'402 / 1046');
 assert.equal(await miniatures.locator('[data-external-card]').count(),0);
 assert.deepEqual(await page.evaluate(()=>window.miniatureCard.position),{x:10,y:950,w:130,h:80});
 await page.evaluate(()=>window.testManager.render());
 assert.equal(await showMiniatures.isChecked(),true);
 await showMiniatures.uncheck();
 assert.equal(await miniatures.locator('[data-miniature-tab]').count(),0);
 console.log('Browser: optional miniature preference survives redraw and preserves below-fold layout without mounting cards');

 for(const [language,thumbnail,spacing,backup] of [
   ['de','Tab- und Raum-Miniaturen anzeigen','Abstand für Anordnung und Verteilung','Projekt sichern'],
   ['en','Show tab and room thumbnails','Arrangement and distribution spacing','Back up project'],
 ]){
   const observed=await page.evaluate(({language})=>{
     const m=window.testManager;
     m._positionEditor?.close();
     m._hass={...m._hass,selectedLanguage:language};
     m.render();
     const root=m.shadowRoot;
     const thumbnail=root.querySelector('#show-layout-miniatures').parentElement.textContent.trim();
     const editing=m.editing;
     m.editing=null;
     m.render();
     const options=root.querySelector('#rw-overview-pane-2');
     const action=options.querySelector('#backup-project');
     if(options.querySelector('summary')||options.querySelectorAll('h2').length!==1)throw Error('Unexpected options disclosure or heading');
     if(!action.getClientRects().length||action.disabled)throw Error('Backup unavailable');
     const backup=action.textContent.trim();
     m.editing=editing;
     m.render();
     m.openPositionEditor(m.layout[0]);
     const field=root.querySelector('#fixed-card-gap');
     const spacing=field.parentElement.textContent.trim();
     field.value=20;
     field.dispatchEvent(new Event('change'));
     return {thumbnail,backup,spacing,arrangementGap:m.canvas.arrangementGap,insertionGap:m.canvas.gap};
   },{language});
   assert.equal(observed.thumbnail,thumbnail);
   assert.equal(observed.backup,backup);
   assert.match(observed.spacing,new RegExp(spacing));
   assert.equal(observed.arrangementGap,20);
   assert.equal(observed.insertionGap,8);
   assert.deepEqual(await page.evaluate(()=>window.miniatureCard.position),{x:10,y:950,w:130,h:80});
 }
 console.log('Browser: DE/EN backup, miniature and spacing controls switch language without changing saved card geometry');

 const uploadLanguages=[
   ['de','Hinweis zu Hintergrundbildern','kurzzeitig signierten Link'],
   ['en','Background image notice','short-lived signed link'],
 ];
 const uploadDialog=page.locator('rotapfel-dashboard-manager dialog').filter({
   has:page.locator('#bg-upload'),
 });
 const activeDialog=page.locator('rotapfel-dashboard-manager dialog[open]');
 const uploadPageErrors=[];
 const recordUploadError=error=>uploadPageErrors.push(error.message);
 page.on('pageerror',recordUploadError);
 try{
   for(let cycle=0;cycle<50;cycle++){
     const [language,heading,warning]=uploadLanguages[cycle%uploadLanguages.length];
     await uploadDialog.waitFor({state:'detached'});
     await page.evaluate(language=>{
       const m=window.testManager;
       m._positionEditor?.close();
       m._hass={...m._hass,selectedLanguage:language};
       m.presentationDialog(null);
     },language);
     assert.equal(await activeDialog.count(),1);
     const notice=activeDialog.locator('#bg-upload-notice');
     const input=activeDialog.locator('#bg-upload');
     assert.equal(await notice.isVisible(),true);
     assert.match(await notice.textContent(),new RegExp(heading));
     assert.match(await notice.textContent(),new RegExp(warning));
     assert.equal(await input.getAttribute('aria-describedby'),'bg-upload-notice');
     assert.equal(await input.isEnabled(),true);
     await activeDialog.evaluate(dialog=>dialog.close());
     await uploadDialog.waitFor({state:'detached'});
     assert.equal(await activeDialog.count(),0);
     assert.deepEqual(uploadPageErrors,[]);
   }
 }finally{
   page.off('pageerror',recordUploadError);
 }
 console.log('Browser: 50 alternating German and English upload dialogs verified and removed');

 for(const [language,corrupt,restore] of [
   ['de','Versionen konnten nicht geladen werden: Ungültiger Versionsverlauf','Wiederherstellung fehlgeschlagen: Ziel geändert'],
   ['en','Could not load versions: Invalid version history','Restore failed: Target changed'],
 ]){
   const messages=await page.evaluate(async({language})=>{
     const m=window.testManager;
     m._positionEditor?.close();
     m._hass={...m._hass,selectedLanguage:language};
     const dashboard={id:'fixture',name:'Fixture',updated_at:'v1'};
     const previousApi=m._hass.callApi,previousManagerApi=m.api,previousAlert=window.alert,previousConfirm=window.confirm;
     const messages=[];
     const backup={format:'rotapfel-dashboard-backup',schema_version:1,dashboard:{name:'Copy'},background_assets:{'fixture.png':'AA=='}};
     window.alert=message=>messages.push(message);
     window.confirm=()=>true;
     try{
       m.api=Object.getPrototypeOf(m).api;
       m._hass.callApi=async(method,path,data)=>{
         assertLanguage(path,language);
         if(path.includes('dashboard_history'))throw {body:language==='de'?'Ungültiger Versionsverlauf':'Invalid version history'};
         if(JSON.stringify(data.backup.background_assets)!==JSON.stringify(backup.background_assets)){
           throw Error('The import lost the portable assets');
         }
         throw {body:{message:language==='de'?'Ziel geändert':'Target changed'}};
       };
       await m.manageDashboardHistory(dashboard);
       await m.importDashboardBackup(new File([JSON.stringify(backup)],'backup.json'),dashboard);
       return messages;
     }finally{
       m._hass.callApi=previousApi;m.api=previousManagerApi;window.alert=previousAlert;window.confirm=previousConfirm;
     }
     function assertLanguage(path,expected){
       if(!path.includes('language='+expected))throw Error('Language is missing from request');
     }
   },{language});
   assert.deepEqual(messages,[corrupt,restore]);
 }
 console.log('Browser: DE/EN corrupt history and restore conflict display backend text; single import forwards assets');

 for(const [language,expected] of [
   ['de',{
     confirm:'Veröffentlichtes Dashboard „Küche 42“ aktualisieren?',
     conflict:'Veröffentlichung fehlgeschlagen:\nEine andere Manager-Sitzung bearbeitet diese Veröffentlichung.',
     nativeError:'Veröffentlichung fehlgeschlagen:\nHA fixture failure',
     foreign:'Veröffentlichung fehlgeschlagen:\nDie Veröffentlichung gehört nicht eindeutig zu diesem Rotapfel-Dashboard.',
     resource:'Ungültige Ressource: invalid-fixture',
     rooms:'Raumauswahl',tabs:'Dashboard-Tabs',menu:'Home Assistant Seitenleiste umschalten',
   }],
   ['en',{
     confirm:'Update published dashboard “Küche 42”?',
     conflict:'Publication failed:\nAnother Manager session is changing this publication.',
     nativeError:'Publication failed:\nHA fixture failure',
     foreign:'Publication failed:\nCould not verify that the publication belongs to this Rotapfel dashboard.',
     resource:'Invalid resource: invalid-fixture',
     rooms:'Select room',tabs:'Dashboard tabs',menu:'Toggle Home Assistant sidebar',
   }],
 ]){
   const observed=await page.evaluate(async language=>{
     const host=window.testManager;
     const manager=new host.constructor();
     const {renderRotapfelRoomTabs,renderRotapfelNavigation}=await import('/rotapfel-canvas-card.js');
     const german=language==='de';
     const rooms=renderRotapfelRoomTabs([{id:'a'},{id:'b'}],'a',{}, {german});
     const nav=renderRotapfelNavigation({navigation:'bar'}, {german});
     const result={rooms:rooms.getAttribute('aria-label'),tabs:nav.getAttribute('aria-label'),
       menu:nav.querySelector('button').getAttribute('aria-label')};
     const dashboard={id:'fixture',name:'Küche 42'};
     const path=manager.publicationPath(dashboard);
     dashboard.publication={url_path:path,dashboard_id:'native',owner_key:'owned-fixture'};
     let scenario='conflict';
     manager._hass={
       selectedLanguage:language,
       callApi:async(method,endpoint)=>{
         if(!endpoint.includes('language='+language))throw Error('No requested language');
         if(endpoint.includes('begin_publication')&&scenario==='conflict'){
           throw {body:{message:german?'Eine andere Manager-Sitzung bearbeitet diese Veröffentlichung.':'Another Manager session is changing this publication.'}};
         }
         return {lease:'fixture'};
       },
       callWS:async({type})=>{
         if(type==='lovelace/dashboards/list')return [{id:scenario==='foreign'?'other':'native',url_path:path}];
         if(type==='lovelace/config')return {rotapfel_publication_id:'owned-fixture'};
         if(type==='lovelace/resources')return [{url:'/rotapfel_dashboard_manager/rotapfel-canvas-card.js',type:'module'}];
         if(type==='lovelace/config/save')throw Error('HA fixture failure');
         throw Error('Unexpected native action: '+type);
       },
     };
     manager.exportDashboard=()=>({yaml:{views:[{}]},warnings:[]});
     const {alert:oldAlert,confirm:oldConfirm}=window;
     try{
       window.alert=message=>{result[scenario]=message;};
       window.confirm=message=>{result.confirm=message;return true;};
       for(scenario of ['conflict','foreign','nativeError'])await manager.publicationAction(dashboard,'update');
       try{await manager.loadCustomResourceModule('invalid-fixture');}
       catch(error){result.resource=error.message;}
       return result;
     }finally{window.alert=oldAlert;window.confirm=oldConfirm;}
   },language);
   assert.deepEqual(observed,expected);
 }
 console.log('Browser: DE/EN publication confirmation, API conflict, identity and native errors, resource detail and ARIA labels');

 for(const [language,expected] of [
   ['de',['Alle angemeldeten Benutzer','Nur Administratoren (Seitenleistensichtbarkeit)','Die individuelle Benutzerfreigabe entfällt.']],
   ['en',['All signed-in users','Administrators only (sidebar visibility)','Individual user sharing is no longer supported.']],
 ]){
   const result=await page.evaluate(async language=>{
     const manager=new window.testManager.constructor();
     manager.refreshCustomCardCatalog=async()=>[];
     manager.render=()=>{};
     manager.attachShadow({mode:'open'});
     manager._hass={selectedLanguage:language};
     document.body.append(manager);
     try{
       const pending=manager.choosePublicationAccess({name:'Migrated fixture',needs_native_publication:true});
       const dialog=manager.shadowRoot.querySelector('dialog:has(select[name=access])');
       const select=dialog.querySelector('select');
       const prompt=dialog.textContent;
       const options=[...select.options].filter(option=>option.value).map(option=>[option.value,option.textContent]);
       const selected=select.value;
       dialog.querySelector('[value=publish]').click();
       const prevented=dialog.open;
       const note=dialog.querySelector('#'+select.getAttribute('aria-describedby'));
       const hiddenBefore=note.hidden;
       select.value='admin';
       select.dispatchEvent(new Event('change'));
       const adminNote={hidden:note.hidden,text:note.textContent};
       dialog.querySelector('[value=publish]').click();
       return {options,selected,prevented,prompt,mode:await pending,hiddenBefore,adminNote,
         legacy:Boolean(customElements.get('rotapfel-shared-dashboards'))};
     }finally{manager.remove();}
   },language);
   assert.deepEqual(result.options,[['users',expected[0]],['admin',expected[1]]]);
   assert.equal(result.selected,'');
   assert.equal(result.prevented,true);
   assert.ok(result.prompt.includes(expected[2]));
   assert.equal(result.mode,'admin');
   assert.equal(result.hiddenBefore,true);
   assert.equal(result.adminNote.hidden,false);
   assert.match(result.adminNote.text,language==='de'?/Konfiguration weiterhin abrufen/:/still retrieve its configuration/);
   assert.equal(result.legacy,false);
 }
 console.log('Browser: native modes require explicit selection in DE/EN and the retired panel has no component');

 for(const [language,expected] of [
   ['de','Ungültiges YAML (Zeile 2, Spalte 7)'],
   ['en','Invalid YAML (line 2, column 7)'],
 ]){
   const result=await page.evaluate(async({language,expected})=>{
     const Manager=window.testManager.constructor;
     const manager=new Manager();
     manager.connectedCallback=()=>{};
     manager.attachShadow({mode:'open'});
     document.body.append(manager);
     manager._hass={selectedLanguage:language};
     const initial={type:'weather-forecast',entity:'weather.fixture',unknown:{enabled:false,items:[0,null,{}]}};
     const card={title:'Weather',custom_config:structuredClone(initial)};
     let saved=0;
     manager.api=async()=>{throw {body:{error:{message:expected},debug:{token:'demo'}}};};
     const previousHelpers=window.loadCardHelpers;
     window.loadCardHelpers=async()=>({createCardElement(){}});
     try{
       await manager.configureNativeCard(card,()=>saved++);
       const dialog=manager.shadowRoot.querySelector('dialog:has([data-config])');
       const field=dialog.querySelector('[data-config]');
       field.value='broken: [}';
       await dialog.querySelector('[data-save]').onclick();
       const status=dialog.querySelector('[data-status]').textContent;
       const unchanged=JSON.stringify(initial)===JSON.stringify(card.custom_config);
       field.value=JSON.stringify({type:'weather-forecast',unknown:{items:[0,null,{},[]]}});
       await dialog.querySelector('[data-save]').onclick();
       return {status,unchanged,saved,final:card.custom_config,
         redacted:manager.cardEditorErrorText({error:{message:'Unlabelled external card data'}}),
         multiline:manager.cardEditorErrorText({message:expected+'\nAdditional data'})};
     }finally{window.loadCardHelpers=previousHelpers;manager.remove();}
   },{language,expected});
   assert.deepEqual(result,{status:expected,unchanged:true,saved:1,
     final:{type:'weather-forecast',unknown:{items:[0,null,{},[]]}},
     redacted:language==='de'?'Kartenkonfiguration konnte nicht verarbeitet werden.':'The card configuration could not be processed.',
     multiline:language==='de'?'Kartenkonfiguration konnte nicht verarbeitet werden.':'The card configuration could not be processed.'});
 }
 console.log('Browser: F07 structured parser errors preserve the card and valid text replacement preserves nested JSON types');

 const nativeNatural=await page.evaluate(async()=>{
   const Manager=window.testManager.constructor;
   const manager=new Manager();
   manager.attachShadow({mode:'open'});
   manager.connectedCallback=()=>{};
   document.body.append(manager);
   const previous=window.loadCardHelpers;
   const observedWidths=[];
   const observedSizes=[];
   const expectedHeights=[225,185,305];
   try{
     for(const [index,type] of ['weather-forecast','light','entities'].entries()){
       window.loadCardHelpers=async()=>({createCardElement(){
         const host=document.createElement('article');
         host.setConfig=()=>{};
         const shadow=host.attachShadow({mode:'open'});
         requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{
           observedWidths.push(parseInt(host.style.width,10));
           shadow.innerHTML='<ha-card style="display:block;width:100%;box-sizing:border-box;padding:0;border:0;height:'+expectedHeights[index]+'px"></ha-card>';
           const surface=shadow.firstElementChild;
           observedSizes.push({w:Math.max(host.offsetWidth,host.scrollWidth,surface.offsetWidth,surface.scrollWidth),
             h:Math.max(host.offsetHeight,host.scrollHeight,surface.offsetHeight,surface.scrollHeight),source:'rendered'});
         })));
         return host;
       }});
       const size=await manager.standardExternalSize({type:'custom',variant:'ha-native',custom_config:{type}},398);
       if(!size||JSON.stringify(size)!==JSON.stringify(observedSizes[index])||size.h<expectedHeights[index])throw Error(type+': '+JSON.stringify({size,observedSizes}));
     }
     return observedWidths;
   }finally{window.loadCardHelpers=previous;manager.remove();}
 });
 assert.deepEqual(nativeNatural,[396,396,396]);
 console.log('Browser: F08 delayed native-card fixtures use the target profile width before measuring content');

 // Hold the second animation-frame callback at the paint boundary. Chromium
 // still composites the first frame, and the real solver runs on release.
 const setupArrangementStatus = async (fits, language) => page.evaluate(({fits, language}) => {
   const m=window.testManager;
   m._positionEditor?.close();
   m._hass={...m._hass,selectedLanguage:language};
   m._deviceLayoutProfile='desktop';
   m.deviceProfiles.desktop={name:'Desktop',width:950,height:fits?720:275,fixed:true};
   m.presentationFor=()=>({navigation:'none',showRoomTabs:false});
   m.canvas.arrangementGap=8;
   const cards=Array.from({length:32},(_,index)=>({
     id:'paint-'+index,title:'Card '+index,type:'placeholder',
     groupId:index<2?'pair':undefined,
     position:{x:(index%8)*110+10,y:Math.floor(index/8)*120+32,w:80,h:100}
   }));
   const tab={id:'paint',name:'Status paint',rooms:[{id:'paint-room',name:'Room',cards}]};
   m.layout=[tab];m.tabId=tab.id;
   m.openPositionEditor(tab);
   const originalSolver=m.packCardArrangement;
   window.arrangementRuns=0;
   window.alertCount=0;
   window.alert=()=>{window.alertCount++;};
   window.confirm=()=>true;
   m.packCardArrangement=(...args)=>{
     window.arrangementRuns++;
     const start=performance.now();
     while(performance.now()-start<90){} // Controlled test-only slow work.
     try{return originalSolver.apply(m,args);}
     finally{m.packCardArrangement=originalSolver;}
   };
   const firstFrame=window.requestAnimationFrame;
   const button=m.shadowRoot.querySelector('#auto-layout-tab');
   window.requestAnimationFrame=first=>firstFrame(time=>{
     const saved=window.requestAnimationFrame;
     window.requestAnimationFrame=second=>{
       window.finishArrangement=()=>firstFrame(second);
       return 0;
     };
     try{first(time);}finally{window.requestAnimationFrame=saved;}
   });
   try{button.click();button.click();}
   finally{window.requestAnimationFrame=firstFrame;}
 },{fits,language});

 for(const [fits,language,label] of [
   [true,'en','Calculating arrangement …'],
   [false,'de','Anordnung wird berechnet …'],
 ]){
   await setupArrangementStatus(fits,language);
   await page.waitForFunction(()=>typeof window.finishArrangement==='function');
   const labelElement=editor.locator("#position-arrangement-status");
   assert.equal(await labelElement.textContent(),label);
   assert.equal(await labelElement.isVisible(),true);
   assert.equal(await editor.locator('#auto-layout-tab').isDisabled(),true);
   assert.equal(await page.evaluate(()=>window.arrangementRuns),0);
   const before=await visibleGeometry();
   await labelElement.scrollIntoViewIfNeeded();
   const box=await labelElement.boundingBox();
   assert.ok(box.width>10&&box.height>5);
   const painted=await page.screenshot({clip:box});
   await labelElement.evaluate(el=>{el.style.visibility='hidden';});
   const background=await page.screenshot({clip:box});
   assert.notDeepEqual(painted,background,'Status text must produce painted pixels before solver start');
   await page.evaluate(()=>{
     const m=window.testManager;
     m.shadowRoot.querySelector('#position-arrangement-status').style.visibility='';
     window.finishArrangement();
     delete window.finishArrangement;
   });
   await page.waitForFunction(()=>window.arrangementRuns===1);
   assert.equal(await labelElement.textContent(),"");
   assert.equal(await editor.locator('#auto-layout-tab').isDisabled(),false);
   assert.equal(await page.evaluate(()=>window.alertCount),fits?0:1);
   const after=await visibleGeometry();
   if(!fits){assert.deepEqual(after,before);}
   else {
     assert.notDeepEqual(after,before);
     for(const id of Object.keys(before))assert.deepEqual(after[id].slice(2),before[id].slice(2));
     const offset=layout=>layout['paint-1'][0]-layout['paint-0'][0];
     assert.equal(offset(after),offset(before));
   }
 }
 console.log('Browser: captured visible DE/EN arrangement status pixels before the slow solver; success and failure clear the status');


 // FUT04 covers the actual positioning editor, saved layout payload and native canvas element.
 const areaResult=await page.evaluate(async()=>{
   const m=window.testManager;
   m._positionEditor?.close();
   m._deviceLayoutProfile='desktop';
   m.deviceProfiles={desktop:{name:'Desktop',width:700,height:500,fixed:true}};
   m.presentationFor=()=>({navigation:'none',showRoomTabs:true,path:'fut04'});
   m.editing='fut04';
   m.items=[{id:'fut04',name:'FUT04',layoutProfile:'desktop'}];
   const direct={id:'direct',name:'Roomless tab',rooms:[]};
   const card=(id,x)=>({id,title:id,type:'custom',variant:'ha-native',custom_config:{type:'light'},position:{x,y:50,w:80,h:80}});
   const room={id:'room',name:'Room',cards:[card('one',20),card('two',120),card('blocker',260),card('late',440)]};
   room.cards.find(card=>card.id==='blocker').position.y=145;
   const tab={id:'room-tab',name:'Room tab',rooms:[room]};
   m.layout=[direct,tab];
   const action=name=>m.shadowRoot.querySelector(`[data-frame-action="${name}"]`).click();
   const field=(name,value)=>{const el=m.shadowRoot.querySelector(`[data-frame-field="${name}"]`);if(name==='shadow'||name==='transparent')el.checked=value;else el.value=value;};
   const open=t=>{m.tabId=t.id;m.openPositionEditor(t);};
   open(direct);
   action('add');
   field('label','Direct frame');action('apply');
   const directFrame=structuredClone(direct.areaFrames.desktop[0]);
   const directScopeWasRoomless=direct.rooms.length===0;
   const extra=room.cards.splice(2);
   open(tab);
   const workspace=m.shadowRoot.querySelector('.position-workspace');
   const rect=workspace.getBoundingClientRect(),scale=rect.width/workspace.offsetWidth;
   const controls=[...workspace.closest('.rotapfel-navigation-layout').querySelectorAll('nav.rotapfel-tabs,nav.rotapfel-room-tabs,.rotapfel-room-tabs')];
   const obstacles=controls.map(el=>el.getBoundingClientRect()).filter(r=>r.width&&r.height&&
     r.left<rect.left+210*scale&&r.right>rect.left+10*scale&&r.top<rect.top+140*scale&&r.bottom>rect.top+20*scale);
   const beforeNear=JSON.stringify(room.cards);
   m.shadowRoot.querySelector('#select-all-cards').click();
   action('from-selection');
   const nearFrame=room.areaFrames?.desktop?.[0];
   const status=m.shadowRoot.querySelector('[data-frame-status]').textContent;
   if(!scale||JSON.stringify(room.cards)!==beforeNear)throw Error('Near-bar selection changed cards or lacked a scale');
   if(obstacles.length){
     if(nearFrame||!status)throw Error('Missing collision warning at y=50');
     const proposal=m.shadowRoot.querySelector('.fut-frame-proposal');
     if(proposal){
       const [apply,cancel]=m.shadowRoot.querySelectorAll('[data-frame-status] button');
       if(!apply||!cancel)throw Error('Missing proposal controls');
       cancel.click();
       if(proposal.isConnected||JSON.stringify(room.cards)!==beforeNear)throw Error('Cancel changed the layout');
       action('from-selection');
       m.shadowRoot.querySelector('[data-frame-status] button').click();
       if(room.areaFrames?.desktop?.[0]?.members.length!==2)throw Error('Confirmation did not create the group');
       m.shadowRoot.querySelector('#undo-position').click();
       if(room.areaFrames?.desktop?.length||JSON.stringify(room.cards)!==beforeNear)throw Error('Undo did not restore both cards and frame');
     }
     for(const el of controls)el.style.display='none';
     action('from-selection');
   }
   if(room.areaFrames?.desktop?.[0]?.y!==20)throw Error('Free area at y=50: '+status);
   action('remove');
   for(const c of room.cards)c.position.y=180;
   open(tab);
   const click=id=>m.shadowRoot.querySelector('#'+id).click();
   click('clear-multi');action('from-selection');
   if(room.areaFrames?.desktop?.length)throw Error('Empty selection created a frame');
   const draft=name=>m.shadowRoot.querySelector(`[data-frame-draft="${name}"]`);
   draft('label').value='Preset group';
   draft('color').value='#006e6a';
   draft('radius').value='16';
   click('select-all-cards');action('from-selection');
   const group=room.areaFrames?.desktop?.[0];
   if(group?.label!=='Preset group'||group.color!=='#006e6a'||group.radius!==16)throw Error('First frame ignored the draft');
   if(!group)throw Error('Missing frame: '+m.shadowRoot.querySelector('[data-frame-status]').textContent+' '+m.shadowRoot.querySelector('#multi-count').textContent);
   if(group.members.length!==2||!group.members.includes('one')||!group.members.includes('two')||
       group.x!==10||group.y!==150||group.w!==200||group.h!==120)throw Error('Selection bounds: '+JSON.stringify(group));
   const membersBefore=JSON.stringify(room.cards);
   m.shadowRoot.querySelector('[data-frame-field="showLabel"]').checked=false;
   action('apply');
   const hidden=room.areaFrames.desktop[0];
   if(hidden.showLabel!==false||hidden.label!=='Preset group'||hidden.y!==170||hidden.h!==100||
      JSON.stringify(room.cards)!==membersBefore)throw Error('Caption inset: '+JSON.stringify(hidden));
   click('undo-position');
   if(room.areaFrames.desktop[0].showLabel===false||room.areaFrames.desktop[0].y!==150)throw Error('Undo caption');
   action('from-selection');
   if(room.areaFrames.desktop.length!==1)throw Error('Duplicate membership');
   click('undo-position');
   if(room.areaFrames?.desktop?.length)throw Error('Undo selection frame');
   click('redo-position');
   field('label','First style');field('stroke',5);action('apply');
   open(tab);
   if(room.areaFrames.desktop[0].label!=='First style'||room.areaFrames.desktop[0].stroke!==5)throw Error('First style lost');
   action('remove');
   for(const c of room.cards)c.position.y=50;
   room.cards.push(...extra);
   open(tab);
   action('add');
   field('label','<Area>');field('color','#123456');field('transparent',false);field('fill','#bada55');field('stroke',5);field('radius',18);field('shadow',true);
   field('x',0);field('y',0);field('w',220);field('h',180);action('apply');action('group');
   const members=structuredClone(room.areaFrames.desktop[0].members);
   const coords=()=>room.cards.map(c=>[c.position.x,c.position.y,c.position.w,c.position.h]);
   const before=coords();
   field('x',140);action('apply');
   const moved=coords();
   const movedFrame=room.areaFrames.desktop[0].x;
   m.shadowRoot.querySelector('#undo-position').click();
   const undone=[room.areaFrames.desktop[0].x,coords()];
   m.shadowRoot.querySelector('#redo-position').click();
   const redone=[room.areaFrames.desktop[0].x,coords()];
   field('x',0);field('y',1);field('w',700);field('h',499);action('apply');
   const blocked=[room.areaFrames.desktop[0].x,room.areaFrames.desktop[0].w,coords(),!!m.shadowRoot.querySelector('[data-frame-status]').textContent];
   field('x',140);field('y',0);field('h',180);
   field('w',80);action('apply');
   const resized=coords();
   field('x',600);action('apply');
   const rejected=[room.areaFrames.desktop[0].x,coords(),!!m.shadowRoot.querySelector('[data-frame-status]').textContent];
   action('ungroup');
   const ungrouped=coords();
   field('x',150);action('apply');
   const opticalMove=[room.areaFrames.desktop[0].x,coords()];
   action('remove');
   const removed=!room.areaFrames;
   m.shadowRoot.querySelector('#undo-position').click();
   const restored=room.areaFrames.desktop[0].label;
   field('w',100);field('h',250);action('apply');action('group');
   const positioned=m.shadowRoot.querySelector('#selected');
   positioned.value='late';positioned.dispatchEvent(new Event('change'));
   m.shadowRoot.querySelector('#pos-x').value=155;
   m.shadowRoot.querySelector('#pos-y').value=160;
   m.shadowRoot.querySelector('#apply-pos').click();
   const beforeRegroup=structuredClone(room.areaFrames.desktop[0].members);
   action('group');
   m._positionEditor.close();
   let saved;
   m.api=async(command,body)=>{if(command!=='save_layout')throw Error(command);saved=structuredClone(body);return {dashboards:[{...saved,name:'FUT04'}]};};
   await m.persistLayout();
   const reloaded=new m.constructor();
   reloaded._deviceLayoutProfile='desktop';
   reloaded.layout=structuredClone(saved.tabs);
   const reloadedFrame=reloaded.areaFramesFor(reloaded.layout[1],reloaded.layout[1].rooms[0])[0];
   const otherProfile=reloaded.areaFramesFor(reloaded.layout[1],reloaded.layout[1].rooms[0],'fire_hd').length;
   const preview=document.createElement('div');
   preview.innerHTML=m.renderCanvasPreview(reloaded.layout[1],m.effectiveCanvas(reloaded.layout[1]));
   const previewFrame=preview.querySelector('.rotapfel-area-frame');
   const config=m.exportDashboard({...saved,name:'FUT04'}).yaml.views[1].cards[0];
   const oldHelpers=window.loadCardHelpers;
   let clicks=0;
   window.loadCardHelpers=async()=>({createCardElement(){
     const button=document.createElement('button');button.textContent='Card';button.onclick=()=>clicks++;return button;
   }});
   const live=document.createElement('rotapfel-canvas-card');
   config.device_profiles.desktop={name:'Desktop',width:700,height:500,fixed:true};
   live.style.cssText='position:fixed;inset:0 auto auto 0;width:700px;z-index:20000';
   document.body.append(live);
   try{
     live.setConfig(config);
     for(let i=0;i<30&&!live.shadowRoot?.querySelector('.rotapfel-area-frame');i++)await new Promise(requestAnimationFrame);
     const liveFrame=live.shadowRoot?.querySelector('.rotapfel-area-frame');
     for(let i=0;i<30&&!live.shadowRoot?.querySelector('.tile button');i++)await new Promise(requestAnimationFrame);
     const button=live.shadowRoot?.querySelector('.tile button');
     const rect=button?.getBoundingClientRect();
     const hit=rect&&live.shadowRoot.elementFromPoint(rect.x+rect.width/2,rect.y+Math.min(rect.height/2,10));
     hit?.click();
     return {directFrame,directScopeWasRoomless,members,before,moved,movedFrame,undone,redone,blocked,resized,rejected,ungrouped,opticalMove,removed,restored,beforeRegroup,reloadedFrame,otherProfile,
       visualMatch:previewFrame?.getAttribute('style')===liveFrame?.getAttribute('style'),
       label:liveFrame?.textContent,pointerEvents:liveFrame?.style.pointerEvents,clicks};
   }finally{live.remove();window.loadCardHelpers=oldHelpers;}
 });
 assert.equal(areaResult.directScopeWasRoomless,true);
 assert.equal(areaResult.directFrame.label,'Direct frame');
 assert.deepEqual(areaResult.members,['one','two']);
 assert.equal(areaResult.movedFrame,140);
 for(let i=0;i<2;i++)assert.deepEqual(areaResult.moved[i],[areaResult.before[i][0]+140,...areaResult.before[i].slice(1)]);
 assert.equal(areaResult.before[2][1],145);
 assert.ok(areaResult.moved.slice(0,2).every(([,y,,h])=>y+h<areaResult.before[2][1]));
 assert.notDeepEqual(areaResult.moved[2],areaResult.before[2]);
 const [blockX,blockY,blockW,blockH]=areaResult.moved[2];
 assert.ok(blockX>=360||blockX+blockW<=140||blockY>=180||blockY+blockH<=0);
 assert.deepEqual(areaResult.blocked,[140,220,areaResult.moved,true]);
 assert.deepEqual(areaResult.moved[3],areaResult.before[3]);
 assert.deepEqual(areaResult.undone,[0,areaResult.before]);
 assert.deepEqual(areaResult.redone,[140,areaResult.moved]);
 assert.deepEqual(areaResult.resized,areaResult.moved);
 assert.deepEqual(areaResult.rejected,[140,areaResult.moved,true]);
 assert.deepEqual(areaResult.ungrouped,areaResult.moved);
 assert.deepEqual(areaResult.opticalMove,[150,areaResult.moved]);
 assert.equal(areaResult.removed,true);
 assert.equal(areaResult.restored,'<Area>');
 assert.equal(areaResult.reloadedFrame.color,'#123456');
 assert.equal(areaResult.reloadedFrame.fill,'#bada55');
 assert.equal(areaResult.directFrame.fill,'');
 assert.equal(areaResult.reloadedFrame.stroke,5);
 assert.equal(areaResult.reloadedFrame.radius,18);
 assert.equal(areaResult.reloadedFrame.shadow,true);
 assert.deepEqual(areaResult.beforeRegroup,['one']);
 assert.deepEqual(areaResult.reloadedFrame.members,['one','late']);
 assert.equal(areaResult.otherProfile,0);
 assert.equal(areaResult.visualMatch,true);
 assert.equal(areaResult.label,'<Area>');
 assert.equal(areaResult.pointerEvents,'none');
 assert.equal(areaResult.clicks,1);
 await page.evaluate(()=>{
   const m=window.testManager;
   m.openPositionEditor(m.layout[0]);
   m.shadowRoot.querySelector('[data-frame-field="x"]').value=40;
   m.shadowRoot.querySelector('[data-frame-field="y"]').value=40;
   m.shadowRoot.querySelector('[data-frame-action="apply"]').click();
 });
 const frameGrip=editor.locator('.area-frame-grip').first();
 await frameGrip.scrollIntoViewIfNeeded();
 const frameBox=await frameGrip.boundingBox();
 await page.mouse.move(frameBox.x+frameBox.width/2,frameBox.y+frameBox.height/2);
 await page.mouse.down();
 await page.mouse.move(frameBox.x+frameBox.width/2+30,frameBox.y+frameBox.height/2+20,{steps:4});
 await page.mouse.up();
 assert.ok(await page.evaluate(()=>window.testManager.layout[0].areaFrames.desktop[0].x>40));
 console.log('Browser: FUT04 direct tab and room frames, explicit membership, collisions, undo, reload and live card hit testing');

 // Use actual pointer input and the on-screen guide, including a roomless tab.
 await page.evaluate(()=>{
   const manager=window.testManager;
   const tab=manager.layout[0];
   Object.assign(tab.areaFrames.desktop[0],{x:40,y:40,w:100,h:100});
   tab.areaFrames.desktop.push({...tab.areaFrames.desktop[0],id:'snap-peer',label:'Snap peer',x:250,y:70});
   manager.openPositionEditor(tab);
 });
 const area=editor.locator('.rotapfel-area-frame').first();
 const horizontalGuide=editor.locator('.rotapfel-snap-guide-x');
 await editor.locator('#fixed-card-gap').evaluate(el=>{el.value='0';});
 const frameDrag=async (resize,dx,expectedEdge)=>{
   const handle=area.locator('.area-frame-grip').nth(resize?1:0);
   await handle.scrollIntoViewIfNeeded();
   const box=await handle.boundingBox();
   const scale=await area.evaluate(el=>el.getBoundingClientRect().width/parseFloat(el.style.width));
   await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
   await page.mouse.down();
   await page.mouse.move(box.x+box.width/2+dx*scale,box.y+box.height/2,{steps:4});
   assert.ok(await horizontalGuide.isVisible());
   assert.equal(await horizontalGuide.evaluate(el=>el.style.left),expectedEdge+'px');
   const geometry=el=>[el.style.left,el.style.top,el.style.width,el.style.height];
   const preview=await area.evaluate(geometry);
   assert.equal(parseFloat(preview[0])+parseFloat(preview[2]),expectedEdge);
   await page.mouse.up();
   assert.deepEqual(await area.evaluate(geometry),preview);
   assert.equal(await horizontalGuide.isVisible(),false);
 };
 await frameDrag(false,103,250);
 await frameDrag(true,94,350);
 console.log('Browser: area frame move and resize snap the preview and committed outer edge to the same guide');

 // The available canvas can shrink when room navigation wraps after creation.
 await page.evaluate(()=>{
   const manager=window.testManager;
   const tab=manager.layout[1];
   tab.rooms.push({id:'extra-room',name:'Extra room',cards:[]});
   manager._activeRoomByTab={[tab.id]:'extra-room'};
   manager.openPositionEditor(tab);
 });
 await editor.locator('details:has([data-frame-action="add"]) > summary').click();
 const draftFrameField=name=>editor.locator(`[data-frame-draft="${name}"]`);
 await draftFrameField('label').fill('Preset');
 await draftFrameField('color').fill('#006e6a');
 await draftFrameField('stroke').fill('4');
 const frameField=name=>editor.locator(`[data-frame-field="${name}"]`);
 const applyArea=editor.locator('[data-frame-action="apply"]');
 await editor.locator('[data-frame-action="add"]').click();
 assert.equal(await frameField('label').inputValue(),'Preset');
 assert.equal(await frameField('color').inputValue(),'#006e6a');
 assert.equal(await frameField('stroke').inputValue(),'4');
 const initialHeight=await frameField('h').inputValue();
 await editor.locator('.rotapfel-room-tabs').evaluate(el=>{el.style.height='300px';});
 await editor.locator('#position-test-toggle').evaluate(button=>{button.click();button.click();});
 assert.ok(Number((await editor.locator('#position-height-label').textContent()).match(/× (\d+)/)[1])<Number(initialHeight));
 await frameField('label').fill('First style');
 await frameField('color').fill('#cc5500');
 await frameField('stroke').fill('7');
 await frameField('radius').fill('22');
 await frameField('shadow').check();
 await frameField('transparent').uncheck();
 await frameField('fill').fill('#aabbcc');
 await applyArea.click();
 assert.equal(await frameField('label').inputValue(),'First style');
 assert.equal(await frameField('color').inputValue(),'#cc5500');
 assert.equal(await frameField('stroke').inputValue(),'7');
 assert.equal(await frameField('radius').inputValue(),'22');
 assert.ok(await frameField('shadow').isChecked());
 assert.equal(await frameField('fill').inputValue(),'#aabbcc');
 assert.equal(await area.evaluate(el=>el.style.backgroundColor),'rgb(170, 187, 204)');
 await frameField('label').fill('Edited style');
 await frameField('stroke').fill('9');
 await applyArea.click();
 const savedArea=await page.evaluate(async()=>{
   const manager=window.testManager;
   const api=manager.api;
   const tabId=manager.layout[1].id;
   manager._positionEditor.close();
   let request;
   manager.api=async(action,body)=>{
     if(action!=='save_layout')throw Error(action);
     request=structuredClone(body);
     return {dashboards:[{...request,name:'FUT04'}]};
   };
   try{await manager.persistLayout();}finally{manager.api=api;}
   manager.layout=structuredClone(request.tabs);
   manager.openPositionEditor(manager.layout.find(tab=>tab.id===tabId));
   return manager.layout[1].rooms.find(room=>room.id==='extra-room').areaFrames.desktop[0];
 });
 assert.deepEqual([savedArea.label,savedArea.color,savedArea.stroke,savedArea.radius,savedArea.shadow,savedArea.fill,savedArea.h],
   ['Edited style','#cc5500',9,22,true,'#aabbcc',Number(initialHeight)]);
 assert.equal(await frameField('label').inputValue(),'Edited style');
 assert.equal(await frameField('h').inputValue(),initialHeight);
 console.log('Browser: first area frame style applies after the available canvas shrinks; subsequent edits survive reopening');

 const profileResult=await page.evaluate(()=>{
   const manager=new window.testManager.constructor();
   manager._hass={selectedLanguage:'en'};
   manager.render=()=>{};
   const frame={id:'area',label:'Area',color:'#123456',fill:'#bada55',members:['c'],x:350,y:60,w:250,h:180};
   const card={id:'c',title:'Fixture card',custom_config:{type:'light',entity:'light.fixture'},
     position:{x:40,y:20,w:70,h:90},deviceLayouts:{desktop:{x:430,y:70,w:80,h:90}}};
   const source={id:'source',name:'Source',layoutProfile:'desktop',canvas:{width:700,height:500,background:{color:'#112233'},
     presentation:{navigationStyle:{fontSize:18,background:'#345678'},roomTabStyle:{color:'#777777'}}},tabs:[
       {id:'tab',name:'Tab',rooms:[{id:'room',name:'Room',cards:[card],areaFrames:{desktop:[frame]}}]}
     ]};
   const before=JSON.stringify(source);
   const preview=manager.profileCopy(source,'iphone');
   const copy=preview.layout;
   const sourceProfiles=Object.keys(manager.profilesForLayout(source));
   const copiedProfiles=Object.keys(manager.profilesForLayout(copy));
   const room=copy.tabs[0].rooms[0],copied=room.areaFrames.iphone[0];
   const startFill=copied.fill;
   const sourceUnchanged=JSON.stringify(source)===before;
   const sourceTab=source.tabs[0], targetTab=copy.tabs[0];
   targetTab.background={color:'#000001',image:'/local/tab.png'};
   sourceTab.background={color:'#223344'};
   sourceTab.areaFrames={desktop:[{...frame,id:'direct',members:[]}]};
   const directFrame={...frame,id:'direct',members:[]};
   targetTab.areaFrames={iphone:[directFrame]};
   copy.tabs.push({id:'missing',background:{color:'#000002'}},{id:'ambiguous',background:{color:'#000003'}});
   source.tabs.push({id:'ambiguous',background:{color:'#000004'}},{id:'ambiguous',background:{color:'#000005'}});
   const copiedCard=room.cards[0];
   const startPosition=structuredClone(copiedCard.position);
   const singleWithDefaultPosition=structuredClone(copy);
   delete singleWithDefaultPosition.tabs[0].rooms[0].cards[0].deviceLayouts;
   const singleFallback=manager.profileCopy(singleWithDefaultPosition,'desktop').layout.tabs[0].rooms[0].cards[0].position;
   const targetCardUnchanged=JSON.stringify(copiedCard.custom_config)===JSON.stringify(card.custom_config);
   copiedCard.position.y=99;
   copied.w=170;copied.members=['c','retained'];
   const unmatched={...copied,id:'other',color:'#fedcba',fill:'#ffffff'};
   const ambiguous={...copied,id:'ambiguous',color:'#654321',fill:'#111111'};
   room.areaFrames.iphone.push(unmatched,ambiguous);
   source.tabs[0].rooms[0].areaFrames.desktop.push({...frame,id:'ambiguous',fill:'#999999'},{...frame,id:'ambiguous',fill:'#888888'});
   manager.canvas=copy.canvas;manager.layout=copy.tabs;manager._deviceLayoutProfile='iphone';
   manager.canvas.background.image='/local/keep.png';
   manager.canvas.presentation.navigationStyle.fontSize=23;
   frame.color='#abcdef';frame.fill='#335577';source.canvas.background.color='#224466';
   Object.assign(source.canvas.presentation.navigationStyle,{color:'#100001',activeColor:'#100002',frameBackground:'#100003',background:'#100004',activeBackground:'#100005'});
   Object.assign(source.canvas.presentation.roomTabStyle,{color:'#200001',activeColor:'#200002',frameBackground:'#200003',background:'#200004',activeBackground:'#200005'});
   Object.assign(sourceTab.areaFrames.desktop[0],{color:'#305060',fill:'#567890'});
   manager.importProfileColors(source,'desktop');
   const updatedFill=copied.fill;
   const unrelated=[unmatched.fill,ambiguous.fill];
   frame.fill='';
   manager.importProfileColors(source,'desktop');
   const element=manager.exportDashboard({...copy,tabs:[targetTab],name:'Copy'}).yaml.views[0].cards[0];
   return {outside:preview.outside,sourceProfiles,copiedProfiles,startPosition,singleFallback,sourceUnchanged,targetCardUnchanged,
     startFill,updatedFill,unrelated,finalFill:copied.fill,finalBorder:copied.color,
     originalY:card.deviceLayouts.desktop.y,copyY:copiedCard.position.y,width:copied.w,members:copied.members,
     color:manager.canvas.background.color,image:manager.canvas.background.image,size:manager.canvas.presentation.navigationStyle.fontSize,
     tabBackground:targetTab.background, unmatchedTabs:copy.tabs.slice(1).map(tab=>tab.background.color),
     navigation:manager.canvas.presentation.navigationStyle, roomTabs:manager.canvas.presentation.roomTabStyle,
     directFrameColors:[directFrame.color,directFrame.fill],
     layoutProfile:element.layout_profile,publishedProfiles:Object.keys(element.device_profiles)};
 });
 assert.deepEqual(profileResult.outside,['Tab · Room · Area','Tab · Room · Fixture card']);
 assert.deepEqual(profileResult.sourceProfiles,['desktop']);
 assert.deepEqual(profileResult.copiedProfiles,['iphone']);
 assert.deepEqual(profileResult.startPosition,{x:430,y:70,w:80,h:90});
 assert.deepEqual(profileResult.singleFallback,profileResult.startPosition);
 assert.equal(profileResult.sourceUnchanged,true);
 assert.equal(profileResult.targetCardUnchanged,true);
 assert.equal(profileResult.startFill,'#bada55');
 assert.equal(profileResult.updatedFill,'#335577');
 assert.deepEqual(profileResult.unrelated,['#ffffff','#111111']);
 assert.equal(profileResult.finalFill,'');
 assert.equal(profileResult.finalBorder,'#abcdef');
 assert.equal(profileResult.originalY,70);
 assert.equal(profileResult.copyY,99);
 assert.equal(profileResult.width,170);
 assert.deepEqual(profileResult.members,['c','retained']);
 assert.equal(profileResult.color,'#224466');
 assert.equal(profileResult.image,'/local/keep.png');
 assert.equal(profileResult.size,23);
 assert.deepEqual(profileResult.tabBackground,{color:'#223344',image:'/local/tab.png'});
 assert.deepEqual(profileResult.unmatchedTabs,['#000002','#000003']);
 assert.deepEqual(profileResult.navigation,{fontSize:23,color:'#100001',activeColor:'#100002',frameBackground:'#100003',background:'#100004',activeBackground:'#100005'});
 assert.deepEqual(profileResult.roomTabs,{color:'#200001',activeColor:'#200002',frameBackground:'#200003',background:'#200004',activeBackground:'#200005'});
 assert.deepEqual(profileResult.directFrameColors,['#305060','#567890']);
 assert.equal(profileResult.layoutProfile,'iphone');
 assert.deepEqual(profileResult.publishedProfiles,['iphone']);
 console.log('Browser: independent profile copy, out-of-bounds preview, and matched-only color import including transparent fill');

 const singleLifecycle=await page.evaluate(async()=>{
   const manager=new window.testManager.constructor();
   manager.connectedCallback=()=>{};
   manager.items=[{id:'legacy',name:'Legacy',tabs:[]}];
   manager.refreshCustomCardCatalog=()=>Promise.resolve([]);
   manager.mountExternalCards=()=>{};
   manager.updateExternalCards=()=>{};
   let native,config;
   const occupied={id:'foreign',url_path:'rotapfel-copy'};
   const resources=[{url:'/local/rotapfel-thermostat.js',type:'module'}];
   manager._hass={selectedLanguage:'en',states:{},callWS:async message=>{
     switch(message.type){
       case 'lovelace/dashboards/list':return native?[occupied,native]:[occupied];
       case 'lovelace/dashboards/create':return native={id:'native',url_path:message.url_path,title:message.title};
       case 'lovelace/resources':return resources;
       case 'lovelace/config':if(!config)throw {code:'config_not_found'};return config;
       case 'lovelace/config/save':config=structuredClone(message.config);return;
       default:throw Error(message.type);
     }
   }};
   manager.api=async(action,body)=>{
     switch(action){
       case 'create':return {dashboards:[...manager.items,{id:'source',name:body.name,layoutProfile:body.profile,tabs:[]}]};
       case 'update':return {dashboards:manager.items.map(item=>item.id===body.id?{...item,name:body.name,profile:body.profile}:item)};
       case 'save_layout':return {dashboards:manager.items.map(item=>item.id===body.id?{...item,...structuredClone(body)}:item)};
       case 'duplicate':return {dashboards:[...manager.items,{...structuredClone(body),id:'copy',name:'Copy'}]};
       case 'ensure_layout_resource':resources.push({url:'/rotapfel_dashboard_manager/rotapfel-canvas-card.js',type:'module'});return {available:true};
       case 'begin_publication':return {lease:'lease'};
       case 'check_publication':case 'end_publication':return {};
       case 'publication':return {dashboards:manager.items.map(item=>item.id===body.id?{...item,publication:body.publication}:item)};
       default:throw Error(action);
     }
   };
   document.body.append(manager);manager.render();
   const root=manager.shadowRoot;
   const click=selector=>root.querySelector(selector).click();
   const action=(id,key)=>click(`[data-id="${id}"] [data-action="${key}"]`);
   const legacyTile=root.querySelector('#dashboard-list [data-id="legacy"]');
   const menu=legacyTile.querySelector('.dashboard-more');
   if(menu.open||!legacyTile.querySelector('.dashboard-thumbnail')||!menu.querySelector('[data-action=delete]'))
     throw Error('Missing collapsed dashboard actions or safe thumbnail');
   menu.querySelector('summary').click();
   if(!menu.open||legacyTile.querySelector('[data-action=layout]').closest('details'))
     throw Error('Primary and secondary dashboard actions are not correctly separated');
   const oldAlert=window.alert;
   let legacyNotice;
   try{window.alert=message=>{legacyNotice=message;};action('legacy','layout');}finally{window.alert=oldAlert;}
   const legacyUnchanged=JSON.stringify(manager.items[0])===JSON.stringify({id:'legacy',name:'Legacy',tabs:[]})&&!manager.editing;
   for(const name of ['', 'Discard this dashboard']){
     click('#create');
     const draft=root.querySelector('dialog[open]');
     if(draft.querySelector('[name=name]').value!==''||
         draft.querySelector('[name=profile]').value!=='fire_hd')throw Error('Dashboard creation reused a cancelled draft');
     draft.querySelector('[name=name]').value=name;
     draft.querySelector('[name=profile]').value='tablet';
     draft.querySelector('button[formnovalidate]').click();
     if(draft.open||root.querySelector('dialog[open]')||manager.items.length!==1)throw Error('Dashboard creation was not cancelled');
   }
   click('#create');root.querySelector('[name=name]').value='Example';root.querySelector('[name=profile]').value='desktop';
   click('#save');await new Promise(requestAnimationFrame);
   action('source','layout');
   const noSelector=!root.querySelector('#device-layout-profile, #manage-device-profiles');
   manager.layout=[{id:'home',name:'Home',rooms:[{id:'room',name:'Room',cards:[{id:'light',type:'custom',custom_config:{type:'light',entity:'light.demo'},position:{x:22,y:44,w:100,h:80}}]}]}];
   await manager.persistLayout();
   manager.editing=null;manager.render();action('source','layout');
   const reopened=manager.layout[0].rooms[0].cards[0].position.x;
   manager.editing=null;manager.render();action('source','duplicate');
   const dialog=root.querySelector('dialog[open]');
   const noSourceSelector=!dialog.querySelector('[data-source]');
   dialog.querySelector('[data-target]').value='iphone';
   dialog.querySelector('[data-target]').dispatchEvent(new Event('change'));
   dialog.querySelector('form').requestSubmit();
   await new Promise(requestAnimationFrame);
   const target=manager.items.find(item=>item.id==='copy');
   manager.choosePublicationAccess=async()=> 'admin';
   await manager.runPublicationAction(target,'publish',manager.publicationPath(target),null);
   if(native.url_path!=='rotapfel-copy-2'||config.views[0].path!=='home')throw Error('Readable publication path was not saved');
   const button=(key)=>root.querySelector(`[data-id="copy"] [data-action="${key}"]`).textContent.trim();
   manager.render();
   assertLabels('Edit layout','Rename Dashboard','Rename Dashboard');
   manager._hass.selectedLanguage='de';manager.render();
   assertLabels('Layout bearbeiten','Dashboard umbenennen','Dashboard umbenennen');
   function assertLabels(layout,metadata,title){
     if(button('layout')!==layout||button('edit')!==metadata)throw Error('Incorrect overview action labels');
     action('copy','edit');
     const modal=root.querySelector('dialog[open]');
     if(modal.querySelector('h2').textContent!==title||modal.querySelector('[name=name]').value!=='Copy')throw Error('Rename dialog did not open');
     modal.close();
   }
   action('copy','layout');
   manager.layout[0].rooms[0].cards[0].custom_config.entity='light.updated';
   manager.dirty=true;
   manager.render();
   click('#save-layout');
   for(let tries=0;manager._savingLayout&&tries<20;tries++)await new Promise(requestAnimationFrame);
   if(manager._savingLayout||manager.dirty||manager.error)throw Error('Layout save did not finish: '+manager.error);
   click('#back');
   const originalConfirm=window.confirm;
   let confirmed=false,releaseUpdate,failUpdate;
   const updateDone=new Promise((resolve,reject)=>{releaseUpdate=resolve;failUpdate=reject;});
   const originalRun=manager.runPublicationAction.bind(manager);
   manager.runPublicationAction=async(...args)=>{try{await originalRun(...args);releaseUpdate();}catch(error){failUpdate(error);}return false;};
   try{
     window.confirm=message=>{confirmed=message.includes('aktualisieren');return true;};
     action('copy','update');
     await updateDone;
   }finally{window.confirm=originalConfirm;}
   if(!confirmed||config.views[0].cards[0].elements[0].card.entity!=='light.updated')throw Error('Saved edit did not reach publication');
   action('copy','edit');
   root.querySelector('dialog[open] [name=name]').value='Wandpanel neu';
   click('#save');
   await new Promise(requestAnimationFrame);
   const renamed=manager.items.find(item=>item.id==='copy');
   if(manager.publicationPath(renamed)!=='rotapfel-copy-2')throw Error('Rename changed a published path');
   if(renamed.name!=='Wandpanel neu'||renamed.profile!=='iphone'||renamed.layoutProfile!=='iphone'||
      root.querySelector('[data-id="copy"] strong').textContent!=='Wandpanel neu')throw Error('Rename did not persist or changed device profile');
   manager._hass.selectedLanguage='en';
   const published=config.views[0].cards[0];
   const live=document.createElement('rotapfel-canvas-card');
   let rejectsLegacy=false;
   try{live.setConfig({...published,layout_profile:undefined});}catch(error){rejectsLegacy=error.message.includes('multi-profile');}
   live.setConfig(published);
   manager.remove();
   return {legacyNotice,legacyUnchanged,noSelector,noSourceSelector,reopened,rejectsLegacy,
     profile:published.layout_profile,dimensions:Object.keys(published.device_profiles),keys:Object.keys(published.elements[0].device_layouts),
     x:published.elements[0].device_layouts.iphone.x,config:published.elements[0].card,noLiveSelector:!live.shadowRoot.querySelector('select')};
 });
 assert.match(singleLifecycle.legacyNotice,/multi-profile/);
 assert.deepEqual({...singleLifecycle,legacyNotice:''},{legacyNotice:'',legacyUnchanged:true,noSelector:true,noSourceSelector:true,reopened:22,
   rejectsLegacy:true,profile:'iphone',dimensions:['iphone'],keys:['iphone'],x:22,config:{type:'light',entity:'light.updated'},noLiveSelector:true});
 console.log('Browser: create, save, reopen, duplicate to selected profile, publish and reject legacy data through real UI handlers');

 const legacyDeletion=await page.evaluate(async()=>{
   const responses=[];
   for(const kind of ['draft','published','missing','stale-missing','foreign']){
     const manager=new window.testManager.constructor();
     const legacy={id:'legacy',name:'Old layout'};
     const publication={url_path:kind==='stale-missing'?'previous-legacy':'rotapfel-legacy',dashboard_id:'native-legacy',owner_key:'legacy-owner'};
     if(kind!=='draft')legacy.publication=publication;
     const native={id:kind==='foreign'?'foreign':'native-legacy',url_path:publication.url_path,title:'Legacy native'};
     const other={id:'other',name:'Other dashboard'};
     manager.items=[legacy,other];
     manager.refreshCustomCardCatalog=()=>Promise.resolve([]);
     manager.load=()=>{};
     const writes=[],otherNative={id:'other-native',url_path:'rotapfel-other'};
     manager._hass={selectedLanguage:'en',states:{},callWS:async message=>{
       if(message.type==='lovelace/dashboards/list')return kind==='published'||kind==='foreign'?[native,otherNative]:[otherNative];
       if(message.type==='lovelace/config')return {rotapfel_publication_id:'legacy-owner'};
       if(message.type==='lovelace/dashboards/delete'){writes.push(message.dashboard_id);return {};}
       throw Error(message.type);
     }};
     manager.api=async(action,body)=>{
       if(body.id!=='legacy')throw Error('wrong manager target');
       if(action==='begin_publication'&&body.delete_only===true)return {lease:'delete-only'};
       if(body.lease!=='delete-only')throw Error('missing deletion lease');
       if(action==='delete'){writes.push('manager:legacy');return {dashboards:[other]};}
       return {};
     };
     const oldConfirm=window.confirm,oldAlert=window.alert;
     let prompt='';
     try{
       window.confirm=message=>{prompt=message;return true;};
       window.alert=()=>{};
       // Prevent navigation in this fixture while retaining the genuine ownership checks.
       const deleteNative=manager.deletePublishedDashboard.bind(manager);
       manager.deletePublishedDashboard=async(...args)=>{await deleteNative(...args);return false;};
       document.body.append(manager);
       manager.render();
       let resolveDelete;
       const done=new Promise(resolve=>{resolveDelete=resolve;});
       const deleteDashboard=manager.deleteManagedDashboard.bind(manager);
       manager.deleteManagedDashboard=async(...args)=>{try{await deleteDashboard(...args);}finally{resolveDelete();}};
       manager.shadowRoot.querySelector('[data-id="legacy"] [data-action="delete"]').click();
       await done;
       manager.remove();
     }finally{window.confirm=oldConfirm;window.alert=oldAlert;}
     responses.push({kind,writes,prompt,remaining:manager.items.map(item=>item.id)});
   }
   return responses;
 });
 for(const {kind,writes,prompt,remaining} of legacyDeletion){
   assert.deepEqual(writes,kind==='foreign'?[]:kind==='published'?['native-legacy','manager:legacy']:['manager:legacy']);
   assert.deepEqual(remaining,kind==='foreign'?['legacy','other']:['other']);
   if(kind==='published')assert.match(prompt,/Legacy native.*rotapfel-legacy.*native-legacy/);
   else if(kind!=='foreign')assert.match(prompt,/Only the Dashboard Manager entry/);
 }

 const frameFixture=async (room,outsider=false,target=page)=>target.evaluate(([room,outsider])=>{
   const m=window.testManager;
   m._positionEditor?.close();
   m._deviceLayoutProfile='desktop';
   m.deviceProfiles={desktop:{name:'Desktop',width:700,height:500,fixed:true}};
   m.presentationFor=()=>({navigation:'none',showRoomTabs:false});
   const card=(id,x,y,groupId,w=80,h=65)=>({id,title:id,groupId,type:'placeholder',position:{x,y,w,h}});
   const frames=[
     {id:'one',label:'Rahmen 1',x:300,y:40,w:180,h:250,color:'#000000',fill:'#fafafa',radius:8,stroke:2,shadow:false,members:['a']},
     {id:'two',label:'Rahmen 2',x:30,y:40,w:220,h:250,color:'#000000',fill:'#4488cc',radius:8,stroke:2,shadow:false,members:['b','c']}
   ];
   const scope={id:room?'room':'test-direct',name:'Test',cards:[card('a',335,180),card('b',50,100,'g',80,70),card('c',145,175,'g',90,110)]};
   if(outsider){
     frames.shift();frames[0].x+=160;
     scope.cards[0].position={x:20,y:90,w:100,h:110};
     for(const member of scope.cards.slice(1))member.position.x+=160;
   }
   const tab={id:'test',name:'Test',rooms:[scope]};
   (room?scope:tab).areaFrames={desktop:frames};
   m.layout=[tab];m.tabId=tab.id;m._activeRoomByTab={[tab.id]:scope.id};
   m.openPositionEditor(tab);
   window.reopenFrameFixture=()=>m.openPositionEditor(tab);
   window.readFrameFixture=()=>{
     const owners=(room?scope:tab).areaFrames?.desktop;
     return {frames:structuredClone(owners),cards:scope.cards.map(c=>({id:c.id,groupId:c.groupId,position:c.position}))};
   };
 },[room,outsider]);
 const fieldGap=()=>editor.locator('#fixed-card-gap').evaluate(el=>{el.value='8';});
 const frameState=()=>page.evaluate(()=>window.readFrameFixture());
 const pressFrame=name=>editor.locator(`[data-frame-action="${name}"]`).evaluate(el=>el.click());
 const dragArea=async(second,offset)=>{
   const handle=second.locator('.area-frame-grip').first();
   await handle.scrollIntoViewIfNeeded();
   const box=await handle.boundingBox();
   const scale=await second.evaluate(el=>el.getBoundingClientRect().width/parseFloat(el.style.width));
   await page.keyboard.down('Alt');
   try{
     await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
     await page.mouse.down();
     await page.mouse.move(box.x+box.width/2+offset*scale,box.y+box.height/2,{steps:4});
     await page.mouse.up();
   }finally{await page.keyboard.up('Alt');}
 };
 // Resizing one member may grow its frame, but does not push any other cards.
 for(const room of [false,true]){
   await frameFixture(room);
   await fieldGap();
   const before=await frameState();
   const resize=async(dx,dy,id='a')=>{
     const handle=tile(id).locator('[data-resize-axis="xy"]');
     await handle.scrollIntoViewIfNeeded();
     const box=await handle.boundingBox();
     const scale=await tile(id).evaluate(el=>el.getBoundingClientRect().width/el.offsetWidth);
     await page.keyboard.down('Alt');
     try{
       await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
       await page.mouse.down();
       await page.mouse.move(box.x+box.width/2+dx*scale,box.y+box.height/2+dy*scale);
       await page.mouse.up();
     }finally{await page.keyboard.up('Alt');}
   };
   await frameFixture(room,true);
   await fieldGap();
   const pushMode=async on=>editor.locator('#auto-push-cards').evaluate((el,on)=>el.checked=on,on);
   await pushMode(false);
   const original=await frameState();
   await resize(130,0);
   assert.deepEqual(await frameState(),original);
   assert.ok(await editor.locator('[data-resize-status]').textContent());
   await pushMode(true);
   await resize(130,0);
   const shifted=await frameState();
   const delta=shifted.frames[0].x-original.frames[0].x;
   assert.ok(delta>0);
   for(const i of [1,2]){
     const q=original.cards[i].position;
     assert.deepEqual(shifted.cards[i].position,{...q,x:q.x+delta});
   }
   await editor.locator('#undo-position').evaluate(el=>el.click());
   assert.deepEqual(await frameState(),original);
   await editor.locator('#redo-position').evaluate(el=>el.click());
   assert.deepEqual(await frameState(),shifted);
   await editor.locator('#selected').selectOption('b');
   await editor.locator('#fit-active-frame').evaluate(el=>el.click());
   try{await page.waitForFunction(()=>{const {frames,cards}=window.readFrameFixture();return frames[0]?.id==='two'&&cards[1]?.id==='b'&&frames[0].x===cards[1].position.x-10&&frames[0].w===205;},null,{timeout:3000});}catch(err){const {frames,cards}=await frameState();console.error('Frame fit',room,frames[0]?.x,frames[0]?.w,cards[1]?.position.x);throw err;}
   const snug=await frameState();
   assert.deepEqual(snug.cards,shifted.cards);
   assert.equal(snug.frames[0].x,snug.cards[1].position.x-10);
   assert.equal(snug.frames[0].w,205);
   // #73: a fixed-aspect custom surface next to a native HA surface.
   await page.evaluate(()=>{
     const m=window.testManager;
     m._positionEditor?.close();
     const [a,b,c]=m.layout[0].rooms[0].cards;
     Object.assign(b,{type:'custom',custom_config:{type:'custom:fixed-frame-demo'}});
     Object.assign(c,{type:'custom',variant:'ha-native',custom_config:{type:'markdown',content:'Demo'}});
     window.previousMount=m.mountExternalCard;
     m.mountExternalCard=async slot=>{
       const host=document.createElement('div');
       host.style.cssText='display:block;width:320px;height:200px';
       host.attachShadow({mode:'open'}).innerHTML='<div class="container" style="width:320px;height:200px"><ha-card style="display:block;width:160px;height:110px"></ha-card></div>';
       slot.replaceChildren(host);
       slot.dataset.mounted='1';
     };
     window.reopenFrameFixture();
     m.shadowRoot.querySelectorAll(".rotapfel-position-overlay .external-card-slot").forEach(slot=>m.mountExternalCard(slot));
   });
   const surface=tile('c').locator('ha-card');
   await surface.waitFor();
   await page.waitForFunction(()=>window.testManager.shadowRoot.querySelector('.position-tile[data-id="c"][data-inset]'));
   const occupied=editor.locator('[data-frame-id="two"]');
   const frameBottom=()=>occupied.evaluate(el=>parseFloat(el.style.top)+parseFloat(el.style.height));
   const initialBottom=await frameBottom();
   await surface.evaluate(el=>el.style.height='180px');
   await page.waitForFunction(y=>{
     const el=window.testManager.shadowRoot.querySelector('[data-frame-id="two"]');
     return parseFloat(el.style.top)+parseFloat(el.style.height)>y;
   },initialBottom,{timeout:3000});
   assert.deepEqual((await frameState()).cards.map(c=>c.position),snug.cards.map(c=>c.position));
   await resize(60,0);
   const pushed=await frameState();
   assert.ok(pushed.cards[1].position.x>snug.cards[1].position.x);
   assert.equal(pushed.cards[1].position.x-pushed.frames[0].x,10);
   await page.evaluate(()=>{window.testManager.mountExternalCard=window.previousMount;});

   await frameFixture(room);
   await fieldGap();
   await resize(97,80);
   const expanded=await frameState();
   assert.deepEqual(expanded.cards.slice(1),before.cards.slice(1));
   assert.deepEqual(expanded.frames[1],before.frames[1]);
   assert.equal(expanded.frames[0].w,expanded.cards[0].position.x+expanded.cards[0].position.w+10-expanded.frames[0].x);
   assert.equal(expanded.frames[0].h,expanded.cards[0].position.y+expanded.cards[0].position.h+10-expanded.frames[0].y);
   assert.deepEqual(expanded.frames[0].members,['a']);
   await resize(230,0);
   assert.deepEqual(await frameState(),expanded);
   assert.match(await editor.locator('[data-resize-status]').textContent(),/room|Platz/);
   await editor.locator('#undo-position').evaluate(el=>el.click());
   assert.deepEqual(await frameState(),before);
   await editor.locator('#redo-position').evaluate(el=>el.click());
   assert.deepEqual(await frameState(),expanded);
   await page.evaluate(()=>window.reopenFrameFixture());
   assert.deepEqual(await frameState(),expanded);
   await resize(-30,-20);
   const smaller=await frameState();
   assert.ok(smaller.cards[0].position.w<expanded.cards[0].position.w);
   assert.ok(smaller.cards[0].position.h<expanded.cards[0].position.h);
   assert.equal(smaller.frames[0].w,smaller.cards[0].position.w+20);
   assert.equal(smaller.frames[0].h,smaller.cards[0].position.h+40);
   assert.ok(smaller.frames[0].w<expanded.frames[0].w&&smaller.frames[0].h<expanded.frames[0].h);
   assert.deepEqual(smaller.frames[1],expanded.frames[1]);
   await editor.locator('#undo-position').evaluate(el=>el.click());
   assert.deepEqual(await frameState(),expanded);
   await editor.locator('#redo-position').evaluate(el=>el.click());
   assert.deepEqual(await frameState(),smaller);
   await frameFixture(room);
   await fieldGap();
   const multiBefore=await frameState();
   await resize(195,0,'b');
   assert.deepEqual(await frameState(),multiBefore);
   await resize(45,0,'b');
   const multi=await frameState();
   assert.deepEqual(multi.cards[2],multiBefore.cards[2]);
   assert.deepEqual(multi.frames[0],multiBefore.frames[0]);
   assert.deepEqual(multi.frames[1].members,['b','c']);
   const bounds=multi.cards.slice(1).map(card=>card.position);
   assert.equal(multi.frames[1].x,Math.min(...bounds.map(q=>q.x))-10);
   assert.equal(multi.frames[1].w,Math.max(...bounds.map(q=>q.x+q.w))+10-multi.frames[1].x);
   assert.equal(multi.frames[1].h,Math.max(...bounds.map(q=>q.y+q.h))+10-multi.frames[1].y);
 }
 console.log('Browser: member resize grows and shrinks tab and room frames atomically and stops at the canvas edge');
 const assertCenteredDistribution=(state,frame,axis,previous)=>{
   const [length,cross,crossLength]=axis==='x'?['w','y','h']:['h','x','w'];
   const inner={x:frame.x+2,y:frame.y+22,w:frame.w-4,h:frame.h-24};
   const cards=state.cards.slice(1).map(card=>card.position);
   const [first,second]=cards;
   const gaps=[first[axis]-inner[axis],second[axis]-first[axis]-first[length],
     inner[axis]+inner[length]-second[axis]-second[length]];
   assert.ok(gaps.every(value=>value>=0)&&Math.max(...gaps)-Math.min(...gaps)<=1);
   for(const q of cards)assert.ok(Math.abs(q[cross]+q[crossLength]/2-inner[cross]-inner[crossLength]/2)<=0.5);
   assert.deepEqual(state.cards.map(({id,position})=>[id,position.w,position.h]),previous.cards.map(({id,position})=>[id,position.w,position.h]));
 };
 for(const room of [false,true]){
   await frameFixture(room);
   await fieldGap();
   const before=await frameState();
   const second=editor.locator('[data-frame-id="two"]');
   await second.getByText('Rahmen 2',{exact:true}).click();
   assert.equal(await second.getAttribute('data-selected'),'');
   assert.equal(await editor.locator('[data-frame-field="selected"]').inputValue(),'two');
   await dragArea(second,75);
   const moved=await frameState();
   const [first,dragged]=moved.frames;
   assert.equal(dragged.x,105);
   assert.equal(first.x,dragged.x+dragged.w+8);
   assert.equal(moved.cards[0].position.x-first.x,before.cards[0].position.x-before.frames[0].x);
   assert.deepEqual(moved.cards.map(c=>[c.position.w,c.position.h]),before.cards.map(c=>[c.position.w,c.position.h]));
   await editor.locator('#undo-position').evaluate(el=>el.click());
   assert.deepEqual(await frameState(),before);
   await editor.locator('#redo-position').evaluate(el=>el.click());
   assert.deepEqual(await frameState(),moved);
   await tile('b').click();
   assert.equal(await editor.locator('#selected').inputValue(),'b');
   await editor.locator('[data-frame-field="selected"]').selectOption('two');
   await pressFrame('distribute-x');
   const horizontal=await frameState();
   assertCenteredDistribution(horizontal,dragged,'x',moved);
   await editor.locator('#undo-position').evaluate(el=>el.click());
   assert.deepEqual(await frameState(),moved);
   await pressFrame('distribute-y');
   const vertical=await frameState();
   assertCenteredDistribution(vertical,dragged,'y',moved);
   await pressFrame('fit');
   const fitted=await frameState();
   assert.deepEqual(fitted.cards,vertical.cards);
   assert.equal(fitted.frames[1].y,vertical.cards[1].position.y-30);
   assert.equal(await editor.locator('#auto-dissolve-groups').isChecked(),false);
   await page.evaluate(()=>{
     window.testManager.cancelAutoFixture=window.confirm;
     window.confirm=()=>true;
     window.testManager.shadowRoot.querySelector('#auto-layout-tab').click();
   });
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))));
   const retained=await frameState();
   assert.deepEqual(retained.frames.map(frame=>frame.members),fitted.frames.map(frame=>frame.members));
   assert.deepEqual(retained.cards.map(card=>card.groupId),fitted.cards.map(card=>card.groupId));
   if(JSON.stringify(retained)!==JSON.stringify(fitted))await editor.locator('#undo-position').evaluate(el=>el.click());
   assert.deepEqual(await frameState(),fitted);

   await page.evaluate(()=>{
     const overlay=window.testManager.shadowRoot.querySelector('.rotapfel-position-overlay');
     overlay.querySelector('#auto-dissolve-groups').checked=true;
     window.confirm=()=>false;
     overlay.querySelector('#auto-layout-tab').click();
   });
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))));
   assert.deepEqual(await frameState(),fitted);
   await page.evaluate(()=>{
     window.confirm=()=>true;
     window.testManager.shadowRoot.querySelector('#auto-layout-tab').click();
   });
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))));
   const dissolved=await frameState();
   assert.ok(dissolved.frames.every(frame=>!frame.members.length));
   assert.ok(dissolved.cards.every(card=>!card.groupId));
   await editor.locator('#undo-position').evaluate(el=>el.click());
   assert.deepEqual(await frameState(),fitted);
   await page.evaluate(()=>{window.confirm=window.testManager.cancelAutoFixture;});
 }
 await frameFixture(true);
 await fieldGap();
 await page.evaluate(()=>{
   const m=window.testManager,overlay=m.shadowRoot.querySelector('.rotapfel-position-overlay');
   overlay.querySelector('[data-frame-field="selected"]').value='one';
   overlay.querySelector('[data-frame-field="selected"]').dispatchEvent(new Event('change'));
   for(const [key,value] of [['w',400],['h',460]])overlay.querySelector(`[data-frame-field="${key}"]`).value=value;
   overlay.querySelector('[data-frame-action="apply"]').click();
 });
 const blockedFrame=await frameState();
 await dragArea(editor.locator('[data-frame-id="two"]'),75);
 assert.deepEqual(await frameState(),blockedFrame);
 await page.evaluate(()=>{
   const m=window.testManager;
   m._positionEditor.close();
   const tab=m.layout[0],card=tab.rooms[0].cards[0];
   card.position={x:0,y:0,w:700,h:500};
   m.openPositionEditor(tab);
 });
 const packedFull=await frameState();
 await page.evaluate(()=>{
   const overlay=window.testManager.shadowRoot.querySelector('.rotapfel-position-overlay');
   overlay.querySelector('#auto-dissolve-groups').checked=true;
   overlay.querySelector('#auto-layout-tab').click();
 });
 assert.deepEqual(await frameState(),packedFull);
 await frameFixture(true);
 const distributionInput=editor.locator('[data-frame-field="selected"]');
 await pressFrame('distribute-x');
 const single=await frameState();
 assert.deepEqual(single.cards[0].position,{x:350,y:143,w:80,h:65});
 await distributionInput.evaluate(el=>{el.value='two';el.dispatchEvent(new Event('change'));});
 await editor.locator('[data-frame-field="h"]').evaluate(el=>{el.value='100';});
 await pressFrame('apply');
 const crowded=await frameState();
 for(const axis of ['x','y']){
   await pressFrame('distribute-'+axis);
   assert.deepEqual(await frameState(),crowded);
 }

 await page.setViewportSize({width:360,height:800});
 // Keep touch emulation isolated from the desktop pointer tests.
 const touchPage=await browser.newPage({viewport:{width:360,height:800},hasTouch:true});
 try{
   await touchPage.goto('http://127.0.0.1:'+server.address().port);
   await setupEditor(touchPage);
   await touchPage.evaluate(()=>{window.testManager._hass.selectedLanguage='de';});
   await frameFixture(true,false,touchPage);
   const touchEditor=touchPage.locator('rotapfel-dashboard-manager .rotapfel-position-overlay');
   const touchState=()=>touchPage.evaluate(()=>window.readFrameFixture());
   await touchEditor.locator('#position-nav-toggle').tap();
   const frameSection=touchEditor.locator('.area-frame-options');
   await frameSection.locator('summary').tap();
   const geometry=await frameSection.locator('.area-frame-existing > .area-frame-actions').evaluate(grid=>{
     const buttons=[...grid.querySelectorAll('button')];
     return {gap:parseFloat(getComputedStyle(grid).gap),height:Math.min(...buttons.map(button=>button.getBoundingClientRect().height)),
       fits:buttons.every(button=>button.scrollWidth<=button.clientWidth&&button.scrollHeight<=button.clientHeight)};
   });
   assert.ok(geometry.gap>=8&&geometry.height>=44&&geometry.fits);
   const beforeTap=await touchState();
   await frameSection.locator('[data-frame-action="distribute-x"]').tap();
   const afterTap=await touchState();
   assert.notDeepEqual(afterTap,beforeTap);
   assert.deepEqual(afterTap.cards[0].position,{x:350,y:143,w:80,h:65});
 }finally{await touchPage.close();}
 console.log('Browser: legacy deletion, frame-to-frame movement in tab and room, in-frame actions, and atomic group dissolution');

 const repairedLayout=await page.evaluate(async()=>{
   const manager=new window.testManager.constructor();
   manager.connectedCallback=()=>{};
   manager._hass={selectedLanguage:'en',states:{},callWS:async()=>[{url:'/local/rotapfel-thermostat.js',type:'module'}]};
   manager.api=async()=>({available:false});
   for(const [language,wording] of [['de','Rotapfel-Layout-Ressource'],['en','Rotapfel layout resource']]){
     manager._hass.selectedLanguage=language;
     let message;
     try{await manager.ensureLayoutResource();}catch(error){message=error.message;}
     if(!message?.includes(wording)||!message.includes('/rotapfel_dashboard_manager/rotapfel-canvas-card.js')||!message.includes('module'))throw Error('Missing YAML remedy for '+language);
   }

   const originalHelpers=window.loadCardHelpers;
   window.loadCardHelpers=async()=>({createCardElement:config=>{
     const card=document.createElement('div');
     card.style.cssText='display:block;width:100%;height:100px';
     card.attachShadow({mode:'open'}).innerHTML='<button style="width:100%;height:95px;background:var(--ha-card-background,#fff)">'+config.type+'</button>';
     return card;
   }});
   document.body.append(manager);
   const live=document.createElement('rotapfel-canvas-card');
   try{
     manager.editing='responsive';
     manager.items=[{id:'responsive',name:'Example',layoutProfile:'iphone'}];
     manager.tabId='tc';
     manager.canvas={mode:'responsive',width:1000,height:550,columns:12,gap:8,
       presentation:{navigation:'bar',navigationPosition:'top',showRoomTabs:true,kiosk:true}};
     const direct={id:'tc-direct',name:'Direct tab cards',cards:[]};
     const room={id:'living',name:'Living room',cards:[]};
     const tab={id:'tc',name:'Example',rooms:[direct,room]};
     manager.layout=[tab,{id:'second',name:'Another tab',rooms:[]}];
     manager.deviceProfiles={desktop:{width:1000,height:550,fixed:true},iphone:{width:402,height:550,fixed:true}};
     const thermostat={id:'climate',title:'Thermostat',type:'custom',variant:'ha-native',custom_config:{type:'thermostat'}};
     const custom={id:'other',title:'Custom',type:'custom',custom_config:{type:'custom:fixture'}};
     const placement={};
     for(const profile of ['desktop','iphone']){
       manager._deviceLayoutProfile=profile;
       const first=manager.planNewCard(direct,thermostat,{w:950,h:370});
       if(!first||first.position.w>320)throw Error('Oversized thermostat in '+profile);
       direct.cards=[thermostat];thermostat.position=first.position;
       const second=manager.planNewCard(room,custom,{w:155,h:100});
       const controls=manager.measurePlacementNavigation(tab,first.width,550,room,profile);
       if(!second||[first,second].some(plan=>controls.some(q=>!manager.rectanglesClear(plan.position,q,8)))
         ||!manager.rectanglesClear(first.position,second.position,8))throw Error('Placement overlaps in '+profile);
       const old=thermostat.position;
       thermostat.position={x:0,y:0,w:manager.deviceProfiles[profile].width,h:550};
       const snapshot=JSON.stringify(tab);
       if(manager.planNewCard(room,custom,{w:155,h:100})||JSON.stringify(tab)!==snapshot)throw Error('Full fixed profile must stay unchanged');
       manager.deviceProfiles[profile].fixed=false;
       const expanded=manager.planNewCard(room,custom,{w:155,h:100});
       if(!expanded||expanded.position.y<550||JSON.stringify(tab)!==snapshot)throw Error('Variable placement must plan below occupied space');
       manager.deviceProfiles[profile].fixed=true;
       thermostat.position=old;
       placement[profile]=controls.length;
       custom.position=second.position;
     }
     room.cards.push(custom);
     thermostat.position={...thermostat.position,w:190,h:140};
     const before=JSON.stringify(thermostat.position);
     manager.api=async()=>({templates:[]});
     const style=manager.shadowRoot;
     for(const mode of ['wrapper','original']){
       manager.editDesign(thermostat,()=>{});
       style.querySelector('#d-external-mode').value=mode;
       style.querySelector('#d-border_width').value='10';
       style.querySelector('#d-background_transparent').checked=true;
       style.querySelector('#d-background_transparency').value='75';
       style.querySelector('#d-save').click();
       if(JSON.stringify(thermostat.position)!==before)throw Error('Design changed saved geometry');
     }
     custom.design={external_mode:'wrapper',border_width:10,border_color:'#003344',bg:'#aa4400',background_transparent:true,background_transparency:50};
     manager.deviceProfiles={iphone:manager.deviceProfiles.iphone};
     let saved;
     manager.api=async(action,body)=>{
       if(action!=='save_layout')throw Error(action);
       saved=structuredClone(body);
       return {dashboards:[saved]};
     };
     await manager.persistLayout();
     const restored={...saved,name:'Example',layoutProfile:'iphone'};
     const published=manager.exportDashboard(restored).yaml.views[0].cards[0];
     if(published.rooms.length!==1||published.rooms[0].id!=='living')throw Error('Virtual room leaked into the room list');
     live.setConfig(published);
     document.body.append(live);
     await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
     const tiles=[...live.shadowRoot.querySelectorAll('.tile')];
     const native=tiles[0].querySelector('.external-fit > *');
     const button=native.shadowRoot.querySelector('button');
     const customButton=tiles[1].querySelector('.external-fit > *').shadowRoot.querySelector('button');
     const colorOf=element=>getComputedStyle(element).backgroundColor;
     const pixels=css=>{
       const context=document.createElement('canvas').getContext('2d');
       context.fillStyle=css;context.fillRect(0,0,1,1);
       return [...context.getImageData(0,0,1,1).data];
     };
     const result={placement,publishedSize:[tiles[0].style.width,tiles[0].style.height],
       rooms:[...live.shadowRoot.querySelectorAll('.rotapfel-room-tabs button')].map(button=>button.textContent),
       native:pixels(colorOf(button)),contentOpacity:getComputedStyle(button).opacity,
       nativeContainer:pixels(colorOf(tiles[0])),customContainer:pixels(colorOf(tiles[1])),
       customContent:pixels(colorOf(customButton)),customWidth:tiles[1].clientWidth,savedCustomWidth:custom.position.w};
     live.setConfig({...published,rooms:[{id:'tc-direct',name:'Direct tab cards'}],elements:published.elements.slice(0,1)});
     await new Promise(requestAnimationFrame);
     result.roomless=!live.shadowRoot.querySelector('.rotapfel-room-tabs')&&live.shadowRoot.querySelectorAll('.tile').length===1;
     return result;
   }finally{window.loadCardHelpers=originalHelpers;live.remove();manager.remove();}
 });
 assert.deepEqual(repairedLayout.publishedSize,['190px','140px']);
 assert.deepEqual(repairedLayout.rooms,['Living room']);
 assert.equal(repairedLayout.roomless,true);
 assert.equal(repairedLayout.placement.desktop,2);
 assert.equal(repairedLayout.placement.iphone,0);
 assert.equal(repairedLayout.native[3],64);
 assert.equal(repairedLayout.contentOpacity,'1');
 assert.equal(repairedLayout.nativeContainer[3],0);
 assert.equal(repairedLayout.customContainer[3],128);
 assert.equal(repairedLayout.customContent[3],255);
 assert.equal(repairedLayout.customWidth,repairedLayout.savedCustomWidth);
 console.log('Browser: bilingual YAML remedy, direct and room cards, responsive thermostat geometry, and separate native and custom backgrounds');

 await page.setViewportSize({width:1440,height:1000});
 await page.exposeFunction("useShortEditorViewport",()=>page.setViewportSize({width:1440,height:620}));
 await page.exposeFunction("useNarrowEditorViewport",()=>page.setViewportSize({width:390,height:844}));
 await page.exposeFunction('designPreviewPixel',async(x,y)=>{
   const png=(await page.screenshot({clip:{x,y,width:1,height:1},animations:'disabled'})).toString('base64');
   return png;
 });
 const liveEditor=await page.evaluate(async()=>{
   const Manager=customElements.get('rotapfel-dashboard-manager');
   const manager=new Manager();
   manager.attachShadow({mode:'open'});
   manager.connectedCallback=()=>{};
   manager._customCardAllowed=['custom:editor-preview-fixture'];
   manager.refreshCustomCardCatalog=async()=>[];
   let applies=0,actions=0;
   manager._hass={selectedLanguage:'en',states:{'light.test':{entity_id:'light.test',state:'on'},'light.second':{entity_id:'light.second',state:'off'}},
     callService:async()=>actions++,
     callWS:async message=>message.type==='get_states'?['states fixture']:message.type==='lovelace/resources'?[]:actions++,
     callApi:async(method,path)=>method==='GET'&&path==='states/light.test'?'state fixture':actions++,
     localize:()=> 'Light',
     formatEntityName(entity){return this.states[entity.entity_id].entity_id;}};
   manager.api=async(action,{yaml}={})=>{
     if(action==='parse_card_yaml'&&yaml==='type: entities\nentities: [light.test]')return {config:{type:'entities',entities:['light.test']}};
     if(action==='parse_card_yaml'&&yaml==='entity: light.second')return {config:{entity:'light.second'}};
     if(action==='parse_card_yaml')throw Error('Invalid YAML');
     return {};
   };
   class PreviewFixture extends HTMLElement{
     setConfig(config){this.config=config;if(!config.entity)throw Error('Missing entity');}
     set hass(hass){
       this.previewHass=hass;
       const entity=hass.states[this.config.entity];
       this.textContent=hass.formatEntityName(entity)+':'+entity.state;
     }
     static getConfigElement(){const editor=document.createElement('div');editor.setConfig=()=>{};return editor;}
   }
   customElements.define('editor-preview-fixture',PreviewFixture);
   customElements.define('hui-editor-preview-fixture-card',class extends PreviewFixture{});
   const oldHelpers=window.loadCardHelpers;
   window.loadCardHelpers=async()=>({createCardElement(config){
     const el=document.createElement('hui-editor-preview-fixture-card');
     if(config.type==='entities')el.setConfig({...config,entity:config.entities[0]});
     else if(config.entity)el.setConfig(config);
     return el;
   }});
   const card={id:'editor-preview',type:'custom',title:'Test light',position:{x:0,y:0,w:226,h:120},
     custom_config:{type:'custom:editor-preview-fixture',entity:'light.test'}};
   const until=async(predicate)=>{
     const end=performance.now()+3000;
     while(!predicate()){
       if(performance.now()>end)throw Error('Editor preview did not update: '+(manager.shadowRoot.querySelector('.editor-card-preview [role="status"]')?.textContent||'no preview error'));
       await new Promise(resolve=>setTimeout(resolve,20));
     }
   };
   const root=manager.shadowRoot;
   const select=selector=>root.querySelector(selector);
   const current=()=>select('.editor-card-preview-stage [data-editor-preview-card][data-mounted="1"]')?.firstElementChild;
   const edit=(selector,value)=>{const field=select(selector);field.value=value;field.dispatchEvent(new Event('input',{bubbles:true}));};
   document.body.append(manager);
   manager.items=[];
   manager.render();
   try{
     manager._customCardAllowed=[];
     manager.configureCustomCard({...card,custom_config:undefined},()=>applies++);
     edit('#custom-config','type: entities\nentities: [light.test]');
     await until(()=>current()?.config?.type==='entities'&&current()?.textContent==='light.test:on');
     select('#custom-cancel').click();
     manager.configureCustomCard(card,()=>applies++);
     await until(()=>current()?.textContent==='light.test:on');
     const customStage=select('.editor-card-preview-stage');
     const image=document.createElement('canvas');
     image.width=800;image.height=500;
     const ctx=image.getContext('2d'),noise=ctx.createImageData(800,500);
     for(let i=0;i<noise.data.length;i++)noise.data[i]=Math.random()*256;
     ctx.putImageData(noise,0,0);
     const original=await new Promise(resolve=>image.toBlob(resolve,'image/png'));
     const optimized=await manager.prepareBackground(original,{width:800,height:500});
     if(original.size<=640*1024||optimized.size>640*1024)throw Error('Background size limit failed');
     const bitmap=await createImageBitmap(optimized);
     if(Math.abs(bitmap.width/bitmap.height-1.6)>.01)throw Error('Image ratio changed');
     bitmap.close();
     await until(()=>select('#custom-config').closest('label').hidden);
     const panes=select('.rw-card .rw-body').children;
     if(!panes[0].contains(select('.embedded-controls'))||!panes[1].contains(select('#custom-title'))||
       !panes[1].contains(select('.mod-designer'))||!panes[2].contains(customStage)||!panes[2].contains(select('#d-template'))||
       !panes[2].contains(select('#d-import'))||root.querySelectorAll('.editor-card-preview').length!==1)throw Error('Incorrect custom editor panes');
     edit('#custom-title','Internal');edit('#d-bg','#222222');
     select('#custom-config').closest('label').previousElementSibling.lastElementChild.firstElementChild.dispatchEvent(new CustomEvent('config-changed',{detail:{config:{entity:'light.second'}}}));
     await until(()=>current()?.textContent==='light.second:off');
     select('#custom-config').closest('label').previousElementSibling.querySelector('button').click();
     edit('#custom-config','invalid: [');
     await until(()=>select('.editor-card-preview [role="status"]').textContent.includes('Invalid YAML'));
     const retainsLast=current().textContent==='light.second:off';
     edit('#custom-config','entity: light.second');
     await until(()=>!select('.editor-card-preview [role="status"]').textContent);
     manager._hass={...manager._hass,states:{...manager._hass.states,'light.second':{entity_id:'light.second',state:'on'}}};
     manager.updateExternalCards();
     const liveState=current().textContent==='light.second:on';
     const reads=[await current().previewHass.callWS({type:'get_states'}),await current().previewHass.callApi('GET','states/light.test')];
     await current().previewHass.callApi('GET','states/../config');
     await current().previewHass.callService('light','turn_off');
     await current().previewHass.callWS({type:'call_service'});
     const access=[];
     manager._hass={...manager._hass,formatEntityStateToParts:()=>['formatted'],
       formatEntityAttributeValueToParts:()=>['attribute'],connection:{
       haVersion:'2026.11.3',
       subscribeMessage:async(_,msg)=>{access.push(msg.type);return ()=>{};},
       sendMessagePromise:async msg=>access.push(msg.type)
     }};
     const previewHass=manager.editorPreviewHass();
     const connection=previewHass.connection;
     if(connection.haVersion!=='2026.11.3'||previewHass.formatEntityStateToParts()[0]!=='formatted'||
       previewHass.formatEntityAttributeValueToParts()[0]!=='attribute')throw Error('Missing read-only card metadata');
     await connection.subscribeMessage(()=>{},{type:'weather/subscribe_forecast'});
     await connection.subscribeMessage(()=>{},{type:'call_service'});
     await connection.sendMessagePromise({type:'recorder/get_statistics_metadata'});
     await connection.sendMessagePromise({type:'recorder/statistic_during_period'});
     await connection.sendMessagePromise({type:'recorder/import_statistics'});
     await connection.sendMessagePromise({type:'call_service'});
     if(access.join()!=='weather/subscribe_forecast,recorder/get_statistics_metadata,recorder/statistic_during_period'){
       throw Error('Incorrect preview connection access');
     }
     await current().previewHass.callApi('POST','services/light/turn_off');
     select('#custom-cancel').click();
     const cancelled=applies===0&&card.custom_config.entity==='light.test'&&card.title==='Test light'&&!card.design;
     const native={...card,variant:'ha-native',custom_config:{type:'editor-preview-fixture',entity:'light.test'}};
     await manager.configureNativeCard(native,()=>applies++);
     await until(()=>current()?.textContent==='light.test:on');
     const nativeEditor=select('[data-editor] .embedded-controls');
     nativeEditor.dispatchEvent(new CustomEvent('config-changed',{detail:{config:{name:'Visible',future:{x:1}}}}));
     select('[data-switch]').click();
     if(JSON.parse(select('[data-config]').value).name!=='Visible')throw Error('Visual edits not reflected in code');
     edit('[data-config]','{ invalid JSON');
     await select('[data-switch]').onclick();
     nativeEditor.dispatchEvent(new CustomEvent('config-changed',{detail:{config:{name:'Stale'}}}));
     if(select('[data-config]').value!=='{ invalid JSON'||select('[data-config]').closest('label').hidden)throw Error('Invalid code lost');
     await until(()=>select('.editor-card-preview [role="status"]').textContent.includes('Invalid YAML'));
     if(current()?.textContent!=='light.test:on')throw Error('Invalid JSON replaced the last valid card');
     edit('[data-config]',JSON.stringify({entity:'light.second',future:{x:1}}));
     await select('[data-switch]').onclick();
     nativeEditor.dispatchEvent(new CustomEvent('config-changed',{detail:{config:{name:'Visible',future:{y:2}}}}));
     edit('[data-title]','Internal');edit('#d-bg','#223344');
     await until(()=>current()?.textContent==='light.second:on');
     const apply=select('[data-save]');apply.click();apply.click();
     await until(()=>applies===1);
     const saved=native.custom_config.entity==='light.second'&&native.custom_config.name==='Visible'&&native.title==='Internal'&&
       native.custom_config.future.x===1&&native.custom_config.future.y===2&&native.design.bg==='#223344'&&native.position.w===226;
     manager.editDesign(card,()=>applies++);
     await until(()=>current()?.textContent==='light.test:on');
     edit('#d-external-mode','wrapper');
     select('#d-external-mode').dispatchEvent(new Event('change',{bubbles:true}));
     await window.useShortEditorViewport();
     const designGrid=select('#d-preview').closest('.rw-body');
     const controls=select('#d-wrapper-options').closest('.rw-pane');
     if(designGrid.children.length!==3||designGrid.children[1]!==controls||!designGrid.lastElementChild.contains(select('#d-preview')))throw Error('Missing three-column card editor');
     const previewTop=select('#d-preview').getBoundingClientRect().top;
     controls.scrollTop=controls.scrollHeight;
     if(controls.scrollTop<=0||Math.abs(select('#d-preview').getBoundingClientRect().top-previewTop)>1)
       throw Error('Long settings scroll must keep the preview in place: '+JSON.stringify([controls.scrollTop,controls.scrollHeight,controls.clientHeight,previewTop,select('#d-preview').getBoundingClientRect().top]));
     edit('#d-bg','#112233');
     select('#d-background_transparent').checked=true;
     edit('#d-background_transparency','50');
     const expectedBackground=document.createElement('div').style;
     expectedBackground.backgroundColor='color-mix(in srgb,#112233 50%,transparent)';
     await until(()=>select('#d-preview .position-tile [data-wrapper="true"]')?.style.backgroundColor===expectedBackground.backgroundColor);
     const size=[select('#d-preview .position-tile').style.width,select('#d-preview .position-tile').style.height];
     const paintedCard=current();
     paintedCard.style.cssText+=';display:block;background:rgb(24,56,88);color:white;min-height:44px';
     const bounds=paintedCard.getBoundingClientRect();
     const sample=await window.designPreviewPixel(Math.floor(bounds.right-16),Math.floor(bounds.top+18));
     const paintedImage=new Image();
     paintedImage.src='data:image/png;base64,'+sample;
     await paintedImage.decode();
     const pixel=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
     pixel.drawImage(paintedImage,0,0);
     if(Array.from(pixel.getImageData(0,0,1,1).data).slice(0,3).join()!=='24,56,88')
       throw Error('A painted design preview pixel is obscured or faded after scrolling');
     select('#d-cancel').click();
     await window.useNarrowEditorViewport();
     manager.editDesign(card,()=>applies++);
     const mobile=select('details.editor-card-preview');
     const collapsed=!mobile.open;
     if(!collapsed)throw Error('Mobile preview should start collapsed');
     select('.rw-card .rw-tabs').lastElementChild.click();
     await until(()=>mobile.open);
     await until(()=>current()?.textContent==='light.test:on');
     mobile.querySelector('summary').click();
     if(mobile.open)throw Error('Mobile preview cannot collapse');
     mobile.querySelector('summary').click();
     await until(()=>current()?.textContent==='light.test:on');
     const visible=mobile.querySelector('.editor-card-preview-stage').getBoundingClientRect().width>0;
     select('#d-cancel').click();
     return {reads,collapsed,visible,inert:customStage.inert,retainsLast,liveState,actions,cancelled,saved,size,designCancelled:!card.design&&applies===1};
   }finally{manager.remove();window.loadCardHelpers=oldHelpers;}
 });
 assert.deepEqual(liveEditor,{reads:[['states fixture'],'state fixture'],collapsed:true,visible:true,inert:true,retainsLast:true,liveState:true,actions:0,cancelled:true,saved:true,size:['226px','120px'],designCancelled:true});
 console.log('Browser: native, custom and design editor previews use unsaved changes without executing card actions');

 // Local files, mock registry, synthetic entities only. Resize the HA content
 // area independently of the viewport, including while a code field has focus.
 {
   const p=await browser.newPage({viewport:{width:1360,height:840}});
   await p.goto('http://127.0.0.1:'+server.address().port);
   await p.evaluate(async()=>{
     await import('/rotapfel-manager.js');
     const check=(ok,message)=>{if(!ok)throw Error(message);};
     const wait=async test=>{
       for(let i=0;i<100;i++){if(test())return;await new Promise(r=>setTimeout(r,25));}
       throw Error('Card workspace did not settle');
     };
     const type='custom:workspace-fixture';
     customElements.define('workspace-fixture',class extends HTMLElement{
       setConfig(config){this.textContent=config.name;}
     });
     window.loadCardHelpers=async()=>({createCardElement:()=>document.createElement('workspace-fixture')});
     window.prompt=()=>'Sample';
     let download;
     HTMLAnchorElement.prototype.click=function(){if(this.download)download=fetch(this.href).then(res=>res.json());};
     for(const language of ['de','en']){
       const manager=document.createElement('rotapfel-dashboard-manager');
       let applied=0,writes=0,release;
       Object.assign(manager,{items:[],layout:[],_loaded:true,_hass:{states:{},selectedLanguage:language},
         _customCardAllowed:[type],refreshCustomCardCatalog:async()=>[type],ensureGenericCustomResource:async()=>{},
         api:async(action,data)=>{
           if(action==='custom_card_policy')return new Promise(resolve=>{release=()=>resolve({allowed:[type]});});
           if(action==='save_design_templates'){writes++;return {templates:data.templates};}
           if(action==='design_templates')return {templates:[]};
           throw Error('Invalid YAML');
         }});
       document.body.append(manager);
       const root=manager.shadowRoot,q=s=>root.querySelector('dialog.card-workspace '+s);
       const card={type:'custom',id:'example',title:'List',position:{x:12,y:14,w:210,h:130},deviceLayouts:{mobile:{w:142}},
         custom_config:{type,name:'Visible',future:{keep:false},card_mod:{style:'/* source */'}},
         design:{width:3,height:125,bg:'#112233',fg:'#ffffff',accent:'#334455',extra:42}};
       const initial=JSON.stringify(card),open=()=>manager.configureCustomCard(card,()=>applied++);
       open();
       await wait(()=>!q('#d-template-save').disabled);
       check(q('h1').textContent===(language==='de'?'Karte konfigurieren':'Configure card'),'Workspace language');
       const code=q('#custom-config'),tabs=q('.rw-tabs').children;
       code.focus();code.setSelectionRange(3,8);
       manager.style.width='390px';
       await wait(()=>q('[data-compact]'));
       tabs[1].click();
       const title=q('#custom-title');title.focus();title.value='Internal';title.dispatchEvent(new Event('input'));
       q('#d-bg').value='#345678';q('#d-bg').dispatchEvent(new Event('input'));
       tabs[2].click();q('#d-template-save').click();q('#d-export').click();
       const file=await download;
       check(file.design.bg==='#345678'&&!['width','height','extra','modSource'].some(key=>key in file.design)&&
         !JSON.stringify(file).includes('Visible')&&!('custom_config' in file),'Backup contains card data');
       tabs[0].click();
       check(root.activeElement===code&&code.selectionStart===3&&code.selectionEnd===8,'Lost code selection');
       tabs[1].click();check(root.activeElement===title&&title.value==='Internal','Lost title or focus');
       manager.style.width='1200px';await wait(()=>!q('[data-compact]'));
       check(root.activeElement===title,'Resize lost focus');
       const save=q('#custom-save');save.click();save.click();await wait(()=>release);
       q('#custom-cancel').click();release();await new Promise(r=>setTimeout(r,30));
       check(!applied&&!writes&&JSON.stringify(card)===initial,'Cancelled policy check committed changes');
       release=null;open();
       const load=async data=>{
         const input=q('#d-import'),dt=new DataTransfer();
         dt.items.add(new File([JSON.stringify(data)],'sample.json',{type:'application/json'}));
         input.files=dt.files;await input.onchange({currentTarget:input});
       };
       await load({...file,design:{...file.design,width:4}});
       check(q('#d-bg').value==='#112233'&&q('#d-width').value==='3','Invalid geometry imported');
       await load(file);
       check(q('#d-bg').value==='#345678'&&JSON.stringify(card)===initial,'File did not stay in draft');
       q('#custom-title').value='Second';q('#d-template-save').click();
       const button=q('#custom-save');button.click();button.click();await wait(()=>release);release();await wait(()=>applied);
       check(applied===1&&writes===1&&card.title==='Second'&&card.custom_config.name==='Visible'&&card.custom_config.future.keep===false&&
         card.design.bg==='#345678'&&card.design.extra===42&&card.design.width===3&&card.design.height===125&&card.position.w===210&&
         card.deviceLayouts.mobile.w===142&&card.custom_config.card_mod.style==='/* source */','Non-atomic card apply');
       manager.remove();
     }
   });
   await p.close();
 }

 await page.setViewportSize({width:1440,height:1000});
 await page.exposeFunction('dragFittedCard',async({x,y,dx,dy=0,id})=>{
   await page.mouse.move(x,y);
   await page.mouse.down();
   await page.mouse.move(x+dx,y+dy,{steps:5});
   const frame=await page.locator('rotapfel-dashboard-manager[data-resize-fixture] .position-tile[data-id="'+id+'"]').evaluate(tile=>[parseFloat(tile.style.width),parseFloat(tile.style.height)]);
   await page.mouse.up();
   return frame;
 });
 const runFrameFit=columns=>page.evaluate(async columns=>{
   const Manager=customElements.get('rotapfel-dashboard-manager');
   const manager=new Manager();
   manager.connectedCallback=()=>{};
   manager.setAttribute('data-resize-fixture','');
   manager.refreshCustomCardCatalog=async()=>[];
   const canvas={mode:'fixed',width:2000,height:1200,columns,gap:8};
   const makeCard=(id,type,position)=>({id,type:'custom',title:id,position,custom_config:{type}});
   const cards=[
     makeCard('pv','custom:energy-cockpit-flow-card',{x:80,y:110,w:720,h:480}),
     {...makeCard('native','thermostat',{x:80,y:740,w:324,h:183}),variant:'ha-native'},
     makeCard('flush','custom:flush-fixture',{x:1250,y:110,w:324,h:183})
   ];
   cards[0].design={width:columns===4?4:2};
   const tab={id:'power',name:'Power',rooms:[{id:'power-direct',name:'Direct',cards}]};
   const fixtureObservers=[];
   let responsive=false,screenshotFrame=false,restoredOverflow=false;
   let heldRedraws=null;
   const fixture=config=>{
     const host=document.createElement('div');
     const pv=config.type==='custom:energy-cockpit-flow-card';
     host.style.cssText='display:block;width:100%;height:'+(pv?'400px':'180px');
     host.attachShadow({mode:'open'}).innerHTML='<ha-card style="display:block;width:'+(pv?'75%':'100%')+';height:'+(pv?'220px':'180px')+';background:#3178ab"><div style="width:100%;height:100%"></div></ha-card>';
     if(pv){
       const observer=new ResizeObserver(([entry])=>{
         const height=restoredOverflow?1400:screenshotFrame?660:responsive&&entry.contentRect.width>=700?650:220;
         // Responsive cards can paint a new surface after the host has resized.
         const redraw=()=>{
           if(!host.isConnected)return;
           const surface=host.shadowRoot.querySelector('ha-card');
           const drawing=surface.firstElementChild.cloneNode();
           drawing.style.height=height+'px';
           if(screenshotFrame){
             surface.style.width='100%';
             surface.style.height=height+'px';
           }
           surface.replaceChildren(drawing);
         };
         if(restoredOverflow&&heldRedraws)heldRedraws.push(redraw);
         else setTimeout(redraw,240);
       });
       observer.observe(host);
       fixtureObservers.push(observer);
     }
     return host;
   };
   const oldHelpers=window.loadCardHelpers;
   window.loadCardHelpers=async()=>({createCardElement:fixture});
   let saved;
   manager.api=async(action,body)=>{
     if(action==='save_layout'){saved=structuredClone(body);return {dashboards:[{...saved,name:'Power'}]};}
     return {};
   };
   manager._hass={selectedLanguage:'en',states:{}};
   manager.presentationFor=()=>({path:'power',navigation:'none',showRoomTabs:false});
   manager.items=[{id:'fit',name:'Power',layoutProfile:'desktop'}];
   manager.editing='fit';manager.canvas=canvas;manager.layout=[tab];manager.tabId=tab.id;
   manager._deviceLayoutProfile='desktop';manager.deviceProfiles={desktop:{width:2000,height:1200,fixed:true}};
   let resizeMounts=0;
   manager.mountExternalCard=async(slot,card)=>{
     resizeMounts++;
     slot.replaceChildren(fixture(card.custom_config));
     slot.dataset.mounted='1';
   };
   manager.mountExternalCards=()=>{
     for(const slot of manager.shadowRoot.querySelectorAll('.external-card-slot[data-external-card]')){
       const card=manager.layout[0].rooms[0].cards.find(c=>c.id===slot.dataset.externalCard);
       if(card&&!slot.firstElementChild){
         slot.replaceChildren(fixture(card.custom_config));
         slot.dataset.mounted='1';
       }
     }
   };
   manager.updateExternalCards=()=>{};
   const live=document.createElement('rotapfel-canvas-card');
   const tick=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   const capture=(tile,zoom,selector)=>{
     const frame=tile.getBoundingClientRect();
     const card=tile.querySelector(selector).firstElementChild.shadowRoot.querySelector('ha-card > div');
     const surface=card.getBoundingClientRect();
     return {frame:[parseFloat(tile.style.width),parseFloat(tile.style.height)],
       card:[surface.width/zoom,surface.height/zoom],
       intrinsicHeight:card.offsetHeight,
       origin:[parseFloat(tile.style.left)+(surface.left-frame.left)/zoom,parseFloat(tile.style.top)+(surface.top-frame.top)/zoom],
       gap:[(frame.right-surface.right)/zoom,(frame.bottom-surface.bottom)/zoom]};
   };
   const readEditor=()=>{
     const workspace=manager.shadowRoot.querySelector('.position-workspace');
     const zoom=workspace.getBoundingClientRect().width/workspace.offsetWidth;
     return [...workspace.querySelectorAll('.position-tile[data-id]')].map(tile=>capture(tile,zoom,'.external-card-slot'));
   };
   document.body.append(manager);
   try{
     manager.render();
     manager.scrollIntoView({block:'start',behavior:'instant'});await tick();
     manager.openPositionEditor(tab);
     manager.mountExternalCards();
     await tick();
     const before=readEditor();
     const fit=()=>manager.shadowRoot.querySelector('#auto-fit-frames').click();
     fit();await tick();
     const first=readEditor();
     fit();await tick();
     const second=readEditor();
     manager._positionEditor.close();
     await manager.persistLayout();
     manager.layout=structuredClone(saved.tabs);
     manager.openPositionEditor(manager.layout[0]);manager.mountExternalCards();await tick();
     const reopened=readEditor();
     const config=manager.exportDashboard({...saved,name:'Power'}).yaml.views[0].cards[0];
     live.setConfig(config);document.body.append(live);await tick();
     const liveCanvas=live.shadowRoot.querySelector('.canvas'),zoom=liveCanvas.getBoundingClientRect().width/liveCanvas.offsetWidth;
     const published=capture(liveCanvas.querySelector('.tile'),zoom,'.external-fit');
     const stored=manager.layout[0].rooms[0].cards.map(card=>structuredClone(card.position));
     const dragFit=async(point,axis)=>{
       const {id,x,y}=point;
       const root=manager.shadowRoot;
       const tile=root.querySelector('.position-tile[data-id="'+id+'"]');
       const handle=axis&&tile?.querySelector('[data-resize-axis="'+axis+'"]');
       const matches=el=>!!tile&&el?.closest?.('.position-tile[data-id]')===tile&&
         (axis?!!handle&&el.closest('[data-resize-axis]')===handle:!el.closest('[data-resize-axis]'));
       const visible=x>=0&&x<innerWidth&&y>=0&&y<innerHeight;
       const managerHit=document.elementFromPoint(x,y)===manager;
       const hit=matches(root.elementFromPoint(x,y));
       const trace={columns,id,axis:axis||'move',x,y,viewport:[innerWidth,innerHeight],
         managerY:manager.getBoundingClientRect().y,visible,managerHit,hit,pointerdown:null};
       const record=e=>{
         trace.pointerdown={x:e.clientX,y:e.clientY,primaryMouse:e.pointerType==='mouse'&&e.button===0,
           targetHit:matches(e.target)};
       };
       try{
         if(!visible||!managerHit||!hit)throw Error('Frame fit: missed '+JSON.stringify(trace));
         root.addEventListener('pointerdown',record,{capture:true,once:true,passive:true});
         const frame=await window.dragFittedCard(point);
         if(!trace.pointerdown?.primaryMouse||!trace.pointerdown.targetHit){
           throw Error('Frame fit: pointerdown missed '+JSON.stringify(trace));
         }
         return frame;
       }finally{
         root.removeEventListener('pointerdown',record,true);
         console.log('Frame fit drag: '+JSON.stringify(trace));
       }
     };
     const drags=[];
     responsive=true;
     for(const [dx,dy] of [[160,90],[-110,-65]]){
       const handle=manager.shadowRoot.querySelector('[data-id="pv"] .position-resize').getBoundingClientRect();
       const releasedFrame=await dragFit({x:handle.x+handle.width/2,y:handle.y+handle.height/2,dx,dy,id:'pv'},'xy');
       await tick();
       const released=readEditor()[0];
       // Allow the fixture's delayed responsive drawing and the next paint.
       await new Promise(resolve=>setTimeout(resolve,320));
       await tick();
       const resized=readEditor()[0];
       const tile=manager.shadowRoot.querySelector('[data-id="pv"]');
       const outline=manager.shadowRoot.querySelector('.position-selection-frame[data-card-id="pv"]').getBoundingClientRect();
       const surface=tile.querySelector('.external-card-slot').firstElementChild.shadowRoot.querySelector('ha-card').getBoundingClientRect();
       const rect=tile.getBoundingClientRect();
       if(rect.bottom-surface.bottom>6||rect.right-surface.right>6){
         if(!tile.style.clipPath)throw Error('Surplus card background and hit area');
       }
       const outlineDelta=['left','top','right','bottom'].map(key=>outline[key]-surface[key]);
       const manualFitCleared=!manager.layout[0].rooms[0].cards[0].position.frameFit;
       manager._positionEditor.close();
       await manager.persistLayout();
       manager.layout=structuredClone(saved.tabs);
       manager.openPositionEditor(manager.layout[0]);manager.mountExternalCards();
       await new Promise(resolve=>setTimeout(resolve,320));await tick();
       const savedAndReopened=readEditor()[0];
       live.setConfig(manager.exportDashboard({...saved,name:'Power'}).yaml.views[0].cards[0]);
       await new Promise(resolve=>setTimeout(resolve,320));await tick();
       const rendered=live.shadowRoot.querySelector('.canvas'),scale=rendered.getBoundingClientRect().width/rendered.offsetWidth;
       const liveResized=capture(rendered.querySelector('.tile'),scale,'.external-fit');
       drags.push({releasedFrame,released,resized,savedAndReopened,liveResized,manualFitCleared,outlineDelta});
     }
     const initialOutlines=[];
     for(const id of ['native','flush']){
       const select=manager.shadowRoot.querySelector('#selected');
       select.value=id;select.dispatchEvent(new Event('change'));
       await tick();
       const tile=manager.shadowRoot.querySelector(`[data-id="${id}"]`);
       const content=tile.querySelector('.external-card-slot').firstElementChild.shadowRoot.querySelector('ha-card').getBoundingClientRect();
       const outline=manager.shadowRoot.querySelector(`[data-card-id="${id}"]`).getBoundingClientRect();
       initialOutlines.push({id,delta:['left','top','right','bottom'].map(key=>outline[key]-content[key])});
     }
     const nativeHandle=manager.shadowRoot.querySelector('[data-id="native"] .position-resize-right').getBoundingClientRect();
     await dragFit({x:nativeHandle.x+nativeHandle.width/2,y:nativeHandle.y+nativeHandle.height/2,dx:25,id:'native'},'x');
     await tick();
     const nativeResized=readEditor()[1];
     // Handle the reported dimensions separately from the drag sequence.
     screenshotFrame=true;
     manager._positionEditor.close();
     const pv=manager.layout[0].rooms[0].cards[0];
     pv.position={x:919,y:223,w:1037,h:977};
     const reopen=async()=>{
       manager.openPositionEditor(manager.layout[0]);manager.mountExternalCards();
       await new Promise(resolve=>setTimeout(resolve,320));await tick();
       return readEditor()[0];
     };
     const screenshotBefore=await reopen();
     manager._positionEditor.close();
     const screenshotReopened=await reopen();
     fit();await tick();
     const screenshotAuto=readEditor()[0];
     fit();await tick();
     const screenshotAutoTwice=readEditor()[0];
     manager._positionEditor.close();
     const screenshotAutoReopened=await reopen();
     // Reopen a saved fit and let the custom card paint a much taller drawing.
     manager._positionEditor.close();
     restoredOverflow=true;
     heldRedraws=[];
     pv.position={x:919,y:223,w:492,h:555,
       frameFit:{stageWidth:615,scale:0.7962356792144026,insetX:1,insetY:1}};
     manager.openPositionEditor(manager.layout[0]);manager.mountExternalCards();await tick();
     const savedFitBeforeRedraw=readEditor()[0];
     const redraws=heldRedraws;
     heldRedraws=null;
     redraws.forEach(redraw=>redraw());
     await new Promise(resolve=>setTimeout(resolve,320));await tick();
     const savedFitAfterRedraw=readEditor()[0];
     const savedFitPosition=structuredClone(pv.position);
     await manager.persistLayout();
     live.setConfig(manager.exportDashboard({...saved,name:'Power'}).yaml.views[0].cards[0]);
     await new Promise(resolve=>setTimeout(resolve,320));await tick();
     const finalCanvas=live.shadowRoot.querySelector('.canvas'),finalZoom=finalCanvas.getBoundingClientRect().width/finalCanvas.offsetWidth;
     const savedFitPublished=capture(finalCanvas.querySelector('.tile'),finalZoom,'.external-fit');
     manager._positionEditor.close();
     restoredOverflow=false;
     pv.position={x:919,y:223,w:1037,h:977};
     await reopen();
     const edgeDrags=[];
     const resizeMountsBeforeEdges=resizeMounts;
     for(const axis of ['x','y','xy']){
       const tile=manager.shadowRoot.querySelector('[data-id="pv"]');
       const handle=tile.querySelector('[data-resize-axis="'+axis+'"]').getBoundingClientRect();
       const before=readEditor()[0];
       const releasedFrame=await dragFit({x:handle.x+handle.width/2,y:handle.y+handle.height/2,
         dx:axis.includes('x')?-100:0,dy:axis.includes('y')?-80:0,id:'pv'},axis);
       await new Promise(resolve=>setTimeout(resolve,320));await tick();
       const outline=manager.shadowRoot.querySelector('.position-selection-frame[data-card-id="pv"]').getBoundingClientRect();
       const surface=tile.querySelector('.external-card-slot').firstElementChild.shadowRoot.querySelector('ha-card').getBoundingClientRect();
       const handleRight=tile.querySelector('[data-resize-axis="x"]').getBoundingClientRect().right;
       const handleBottom=tile.querySelector('[data-resize-axis="y"]').getBoundingClientRect().bottom;
       const grip=tile.querySelector('[data-resize-axis="xy"]').getBoundingClientRect();
       edgeDrags.push({before,releasedFrame,outlineDelta:['left','top','right','bottom'].map(key=>outline[key]-surface[key]),
         handleDelta:[handleRight-outline.right,handleBottom-outline.bottom,grip.right-outline.right,grip.bottom-outline.bottom]});
     }
     const tile=manager.shadowRoot.querySelector('[data-id="pv"]');
     const start=tile.getBoundingClientRect();
     const beforeMove=structuredClone(pv.position);
     await dragFit({x:start.x+24,y:start.y+24,dx:-45,dy:-30,id:'pv'},'');
     await tick();
     const outline=manager.shadowRoot.querySelector('.position-selection-frame[data-card-id="pv"]').getBoundingClientRect();
     const surface=tile.querySelector('.external-card-slot').firstElementChild.shadowRoot.querySelector('ha-card').getBoundingClientRect();
     const moved={position:pv.position,before:beforeMove,delta:['left','top','right','bottom'].map(key=>outline[key]-surface[key])};
     return {before,first,second,reopened,published,stored,drags,nativeResized,initialOutlines,moved,resizeMounts:resizeMountsBeforeEdges,
       savedFitBeforeRedraw,savedFitAfterRedraw,savedFitPublished,savedFitPosition,
       screenshotBefore,screenshotReopened,screenshotAuto,screenshotAutoTwice,screenshotAutoReopened,edgeDrags};
   }finally{
     for(const observer of fixtureObservers)observer.disconnect();
     manager._positionEditor?.close();manager.remove();live.remove();window.loadCardHelpers=oldHelpers;
   }
 },columns);
 const columnResults=[];
 for(const columns of [12,4]){
   const frameFit=await runFrameFit(columns);
   const closeGeometry=(a,b)=>a.forEach((value,i)=>assert.ok(Math.abs(value-b[i])<1.1,`${value} vs ${b[i]}`));
   assert.ok(frameFit.before[0].gap.every(value=>value>100));
   assert.ok(frameFit.first[0].gap.every(value=>value>=0&&value<=2.1));
   assert.ok(frameFit.published.gap.every(value=>value>=0&&value<=2.1));
   for(const fitted of [frameFit.first[0],frameFit.second[0],frameFit.reopened[0],frameFit.published]){
     closeGeometry(fitted.card,frameFit.before[0].card);
     closeGeometry(fitted.origin,frameFit.before[0].origin);
     assert.deepEqual(fitted.frame,frameFit.first[0].frame);
   }
   for(const i of [1,2])assert.deepEqual(frameFit.first[i],frameFit.before[i]);
   assert.ok(frameFit.stored[0].frameFit);
   assert.equal(frameFit.resizeMounts,0);
   for(const {id,delta} of frameFit.initialOutlines)assert.ok(delta.every(v=>Math.abs(v)<1),`initial ${id} outline: ${delta}`);
   const [larger,smaller]=frameFit.drags;
   assert.ok(larger.releasedFrame[0]>frameFit.first[0].frame[0]+100);
   assert.ok(smaller.releasedFrame[0]<larger.releasedFrame[0]-100);
   assert.equal(larger.resized.intrinsicHeight,650);
   assert.equal(smaller.resized.intrinsicHeight,220);
   assert.ok(frameFit.nativeResized.card[0]>frameFit.before[1].card[0]+10);
   assert.ok(frameFit.nativeResized.gap.every(gap=>gap>=-0.1));
   for(const drag of frameFit.drags){
     assert.ok(drag.manualFitCleared);
     assert.ok(drag.outlineDelta.every(delta=>Math.abs(delta)<1),`selection outline after redraw: ${drag.outlineDelta}`);
     for(const current of [drag.released,drag.resized,drag.savedAndReopened,drag.liveResized]){
       assert.deepEqual(current.frame,drag.releasedFrame);
       assert.ok(current.gap.every(gap=>gap>=-0.1),`columns ${columns}, clipped card: ${current.gap}`);
     }
     closeGeometry(drag.resized.card,drag.savedAndReopened.card);
     closeGeometry(drag.resized.origin,drag.savedAndReopened.origin);
     for(const [i,value] of drag.resized.card.entries())assert.ok(Math.abs(value-drag.liveResized.card[i])<6);
   }
   assert.deepEqual(frameFit.screenshotBefore.frame,[1037,977]);
   assert.deepEqual(frameFit.screenshotReopened,frameFit.screenshotBefore);
   for(const [index,drag] of frameFit.edgeDrags.entries()){
     for(const axis of [0,1]){
       if(index===axis||index===2)assert.ok(drag.releasedFrame[axis]<drag.before.frame[axis]);
       else assert.equal(drag.releasedFrame[axis],drag.before.frame[axis]);
     }
     assert.ok(drag.outlineDelta.every(delta=>Math.abs(delta)<1),`edge selection outline: ${drag.outlineDelta}`);
     assert.ok(drag.handleDelta.every(delta=>Math.abs(delta)<2),`edge resize handles: ${drag.handleDelta}`);
   }
   const {position,before:beforeMove,delta}=frameFit.moved;
   assert.ok(position.x<beforeMove.x&&position.y<beforeMove.y);
   assert.deepEqual([position.w,position.h],[beforeMove.w,beforeMove.h]);
   assert.ok(delta.every(value=>Math.abs(value)<1),`selection outline after move: ${delta}`);
   const adjusted=frameFit.screenshotAuto;
   assert.ok(adjusted.frame[1]<frameFit.screenshotBefore.frame[1]-250);
   closeGeometry(adjusted.card,frameFit.screenshotBefore.card);
   closeGeometry(adjusted.origin,frameFit.screenshotBefore.origin);
   assert.deepEqual(frameFit.screenshotAutoTwice,adjusted);
   assert.deepEqual(frameFit.screenshotAutoReopened,adjusted);
   const {savedFitBeforeRedraw,savedFitAfterRedraw,savedFitPublished,savedFitPosition}=frameFit;
   assert.equal(savedFitBeforeRedraw.intrinsicHeight,220);
   assert.ok(savedFitBeforeRedraw.card[1]>170);
   assert.deepEqual([savedFitPosition.x,savedFitPosition.y,savedFitPosition.w,savedFitPosition.h],[919,223,492,555]);
   assert.equal(savedFitPosition.frameFit.scale,0.7962356792144026);
   for(const view of [savedFitAfterRedraw,savedFitPublished]){
     assert.equal(view.intrinsicHeight,1400);
     assert.deepEqual(view.frame,[492,555]);
     assert.ok(view.gap.every(gap=>gap>=-0.1),`stored frame clips: ${view.gap}`);
   }
   columnResults.push(frameFit.drags.map(({releasedFrame,resized})=>[releasedFrame,resized.card]));
 }
 assert.deepEqual(columnResults[0],columnResults[1]);
 console.log('Browser: automatic fit and responsive manual resizing at 12 and 4 columns, including save, reopen and publication');

 await page.evaluate(async()=>{
   const Manager=customElements.get('rotapfel-dashboard-manager');
   const manager=new Manager();
   manager._hass={user:{id:'feedback-test',is_admin:true},config:{version:'2026.11.3'},selectedLanguage:'en'};
   manager.items=[];
   manager._installedVersion='2.0.14a2';
   // The registered connectedCallback runs on append, including catalog discovery.
   manager._hass.callWS=async({type})=>{
     if(type==='lovelace/resources'||type==='marketplace/repositories/list')return [];
     throw Error('Unexpected feedback request: '+type);
   };
   manager.refreshUpdateInfo=()=>{};
   manager.api=async()=>{throw Error('Feedback must not call the server');};
   document.body.append(manager);
   const find=selector=>manager.shadowRoot.querySelector(selector);
   const check=(condition,detail)=>{if(!condition)throw Error(detail);};
   const key='rotapfel-checklist:2.0.14a2:feedback-test';
   localStorage.removeItem(key);
   const urls=[],open=window.open;
   window.open=target=>{urls.push(new URL(target));return {opener:window};};
   const clipboard=Object.getOwnPropertyDescriptor(navigator,'clipboard');
   Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw Error('unavailable');}}});
   const close=async()=>{
     const dialog=find('#feedback-title').closest('dialog');
     const closed=new Promise(resolve=>dialog.addEventListener('close',resolve,{once:true}));
     dialog.close();await closed;
     check(!dialog.isConnected,'Closed draft still mounted');
   };
   try{
     manager.render();
     find('#project-feedback').click();
     check(find('#feedback-title').textContent==='Test changes','Missing prerelease checklist');
     check(!find('[name=bug-action]')&&find('#project-bug').nextElementSibling===find('#project-feedback'),'Bug entry or checklist isolation');
     check(manager.shadowRoot.querySelectorAll('fieldset[data-check]').length===6,'Incomplete checklist');
     find('[name=fut05-direct]').value='passed';
     find('[name=fut05-direct-remark]').value='Independent layout';
     find('#feedback-submit').click();
     const report=urls.at(-1);
     check(report.searchParams.get('template')==='test-report.yml','Wrong test template');
     check(report.searchParams.get('version')==='2.0.14a2'&&report.searchParams.get('environment')==='2026.11.3','Wrong test versions');
     check(report.searchParams.get('results').includes('Passed')&&report.searchParams.get('remarks').includes('Independent layout'),'Missing report fields');
     await close();
     find('#project-feedback').click();
     check(find('[name=fut05-direct]').value==='passed','Checklist not retained');
     {
       await close();
       const bugKey='rotapfel-bug:2.0.14a2:feedback-test',language='rotapfel-language:feedback-test';
       const original=localStorage.getItem(key);
       const field=name=>find('[name=bug-'+name+']');
       const set=(name,value,event='change')=>{
         const el=field(name);el.value=value;
         check(el.value===value,'Missing value '+name);
         el.dispatchEvent(new Event(event,{bubbles:true}));
       };
       const openBug=()=>find('#project-bug').click();
       const actionList=()=>[...field('action').options].map(option=>option.value);
       const legacy={area:'Legacy <sample>',description:'Example & test',evidence:'End of notes'};
       localStorage.setItem(bugKey,JSON.stringify({fields:legacy}));
       openBug();
       check(!find('[data-check]')&&!find('#bug-actions').open&&Object.entries(legacy).every(([k,v])=>field(k).value===v),'Legacy bug draft');
       check(['area','problem','action','location'].every(id=>!field(id).required),'Optional classification required');
       const footer=find('#feedback-submit').parentElement;
       for(const label of ['Review report','Export text','Export JSON','Reset draft'])
         check([...footer.children].some(el=>el.textContent===label),'Report command hidden under diagnostics: '+label);
       const all=actionList();
       check(new Set(all).size===all.length,'Ambiguous action codes');
       for(const code of ['report.record','report.history','report.attach','report.erase','report.saveLog','idea.change','idea.review','idea.github'])
         check(all.includes(code),'Missing feedback action '+code);
       for(const code of ['overview.repair','publication.rule','layout.include','layout.tabDrag','layout.undoInsertion','insertion.fine',
         'position.shift','position.alt','position.right','position.bottom','position.corner','position.touchSelect','position.redoKey',
         'frames.frameProposal','frames.frameLabelMove','card.decode','card.discard','card.multiple','design.trial','design.transfer','design.back',
         'mod.tileUnit.size','library.favorite','library.update','resources.type','versions.delete','report.fallback','other','unsure'])
         check(all.includes(code),'Missing action '+code);
       const sample={area:'layout',action:'layout.tabRename',problem:'unresponsive'};
       for(const order of ['012','021','102','120','201','210']){
         for(const name of Object.keys(sample))set(name,'');
         for(const i of order){const name=Object.keys(sample)[i];set(name,sample[name],'input');}
         check(find('#bug-actions').open&&field('action').value===sample.action&&!actionList().includes('position.corner'),'Action dependencies '+order);
       }
       set('problem','result');
       check(field('action').value===sample.action,'Changing problem cleared valid action');
       const location='More & details\n🙂 <sample>';
       set('location',location,'input');set('area','position');
       check(!field('action').value&&field('location').value===location,'Area did not invalidate just the action');
       set('problem','unresponsive');set('action','position.corner');
       await close();
       localStorage.setItem(language,'de');
       openBug();
       check(find('#bug-actions').open&&field('action').value==='position.corner'&&field('location').value===location,'Restored action or location');
       const expected={area:'Positionierungsfläche',problem:'Aktion reagiert nicht',action:'Größe an der Ecke ändern',location};
       find('#feedback-submit').click();
       const url=urls.at(-1);
       check(url.searchParams.get('template')==='tester-feedback.yml'&&!url.searchParams.has('results'),'Wrong prerelease bug route');
       for(const [name,value] of Object.entries(expected))check(url.searchParams.getAll(name).length===1&&url.searchParams.get(name)===value,'Localized handoff '+name);
       const large='Beispiel & # 🙂'.repeat(800)+' [Ende]';
       set('location',large,'input');
       const count=urls.length;
       find('#feedback-submit').click();
       const full=find('#feedback-copy-text').value;
       check(urls.length===count&&find('#feedback-handoff a')&&full===find('#bug-preview').textContent&&full.split(large).length===2,'Long handoff or preview');
       await find('#feedback-copy').onclick();
       check(find('#feedback-copy-text').value===full,'Manual copy differs');
       const create=URL.createObjectURL,click=HTMLAnchorElement.prototype.click,confirm=window.confirm;
       try{
         const files=[];
         URL.createObjectURL=blob=>{files.push(blob);return 'blob:sample';};
         HTMLAnchorElement.prototype.click=()=>{};
         const action=label=>[...find('.bug-dialog').querySelectorAll('button')].find(b=>b.textContent===label).click();
         action('Text exportieren');action('JSON exportieren');
         check(files.length===2&&await files[0].text()===full,'Missing or duplicate text export');
         const json=JSON.parse(await files[1].text());
         check(json.fields.location===large&&json.fields.action===expected.action&&!json.results,'Structured JSON export');
         window.confirm=()=>true;action('Entwurf zurücksetzen');
         check(!localStorage.getItem(bugKey)&&!field('location').value&&!find('#bug-actions').open&&!find('#feedback-handoff a'),'Reset left stale bug state');
       }finally{URL.createObjectURL=create;HTMLAnchorElement.prototype.click=click;window.confirm=confirm;}
       await close();localStorage.removeItem(language);
       localStorage.setItem(bugKey,JSON.stringify({fields:{...legacy,action:'<retired-action>',location}}));
       openBug();
       check(field('action').value==='<retired-action>'&&find('#bug-preview').textContent.includes('<retired-action>')&&!find('retired-action'),'Unknown action lost or parsed as markup');
       set('area','card');check(!field('action').value&&field('location').value===location,'Stale unknown action');
       await close();localStorage.removeItem(bugKey);
       check(localStorage.getItem(key)===original,'Bug reporting changed checklist data');
       find('#project-feedback').click();
     }
     for(const area of manager.shadowRoot.querySelectorAll('[data-check] textarea'))area.value='ä'.repeat(600);
     const beforeLongReport=urls.length;
     find('#feedback-submit').click();
     check(urls.length===beforeLongReport&&find('#feedback-handoff a'),'Oversized report must wait for an explicit choice');
     find('#feedback-copy').click();
     await new Promise(resolve=>setTimeout(resolve,30));
     check(!find('#feedback-copy-text').hidden&&find('#feedback-copy-text').value.includes('ä'.repeat(600)),'Missing manual copy text');
     await close();
     manager._installedVersion='2.0.15';
     manager.render();
     find('#project-feedback').click();
     check(find('#feedback-title').textContent==='Report a bug'&&!find('[data-check]')&&!find('[name=preview-diagnostic]'),'Wrong Stable entry');
     find('#feedback-submit').click();
     const bug=urls.at(-1);
     check(bug.pathname==='/bax680/rotapfel-homeassistant-dashboard-manager/issues/new','Wrong repository');
     check(bug.searchParams.get('template')==='tester-feedback.yml'&&bug.searchParams.get('version')==='2.0.15'
       &&bug.searchParams.get('environment')==='2026.11.3','Wrong bug template or versions');
     await close();
     manager._installedVersion='2.0.15a2';
     manager.render();
     find('#project-feedback').click();
     const checks=[...manager.shadowRoot.querySelectorAll('fieldset[data-check]')];
     check(checks.length===30,'Wrong a2 checklist count');
     const notes=new Map([[2,'Natürliche Höhe'],[3,'Natürlicher Inhalt'],[9,'Höhe der nativen Karte'],
       [19,'Vorschau scrollt'],[20,'Direktimport volle Breite'],[21,'YAML-Import volle Breite'],[26,'GitHub-Felder leer']]);
     const languageKey='rotapfel-language:feedback-test';
     localStorage.setItem(languageKey,'de');
     await close();
     find('#project-feedback').click();
     for(const [index,field] of [...manager.shadowRoot.querySelectorAll('fieldset[data-check]')].entries()){
       field.querySelector('select').value=index===25?'failed':index===26?'unchecked':'passed';
       field.querySelector('textarea').value=notes.get(index+1)||'';
     }
     find('#feedback-submit').click();
     const fullAlpha=urls.at(-1);
     check(fullAlpha.href.length<=6000&&fullAlpha.searchParams.get('version')==='2.0.15a2','A2 reproduction did not prefill');
     const results=fullAlpha.searchParams.get('results');
     check(results.includes('Bestanden: 28')&&results.includes('Fehlgeschlagen: 1')&&results.includes('Nicht geprüft: 1')&&
       (results.match(/^\d+\. /gm)||[]).length===30,'Wrong a2 status breakdown');
     for(const [n,note] of notes)check(fullAlpha.searchParams.get('remarks').includes('#'+n+' Bemerkung: '+note),'Missing note '+n);
     console.log('Compact DE reproduction URL: '+fullAlpha.href.length+' characters');
     await close();
     localStorage.removeItem(languageKey);
     manager._installedVersion='2.0.15a3';
     manager.render();
     find('#project-feedback').click();
     check(manager.shadowRoot.querySelectorAll('fieldset[data-check]').length===16,'Wrong a3 checklist count');
     check([...manager.shadowRoot.querySelectorAll('button')].some(b=>b.textContent==='Show draft 2.0.15a2'),'Missing historical draft');
     await close();
     manager._installedVersion='2.0.16a1';
     manager.render();
     find('#project-feedback').click();
     check(manager.shadowRoot.querySelectorAll('fieldset[data-check]').length===10&&find('[name=nearbar-failure]'),'Missing frame tests');
     await close();
     manager._installedVersion='2.0.16a2';
     manager.render();
     find('#project-feedback').click();
     check(manager.shadowRoot.querySelectorAll('fieldset[data-check]').length===12,'Wrong FUT06 checklist count');
     const firstCheck=find('fieldset[data-check]');
     check(firstCheck.dataset.check==='update','The HACS update check must appear first');
     firstCheck.querySelector('select').value='passed';
     firstCheck.querySelector('textarea').value='Manual selection only ✓';
     find('#feedback-submit').click();
     const fut06=urls.at(-1);
     check(fut06.searchParams.get('version')==='2.0.16a2'&&fut06.searchParams.get('remarks').includes('Manual selection only ✓'),'FUT06 did not reach the GitHub draft');
     firstCheck.querySelector('textarea').value='ä🙂'.repeat(2200)+' [END]';
     const beforeLongFut06=urls.length;
     find('#feedback-submit').click();
     check(urls.length===beforeLongFut06&&find('#feedback-handoff a')&&find('#feedback-copy-text').value.includes(' [END]'),'FUT06 long draft did not preserve the full report');
     await close();
     manager._installedVersion='2.0.16.4';
     manager._installedChannel='alpha';
     manager.render();
     find('#project-feedback').click();
     check(manager.shadowRoot.querySelectorAll('fieldset[data-check]').length===6,'Wrong Alpha 4 checklist count');
     find('[name=frame]').value='passed';
     find('[name=frame-remark]').value='Styled at creation';
     find('#feedback-submit').click();
     const alpha4=urls.at(-1);
     check(alpha4.searchParams.get('version')==='2.0.16.4'&&alpha4.searchParams.get('remarks').includes('Styled at creation'),'Wrong Alpha 4 handoff');
     await close();
     manager._installedVersion='2.1.6';
     manager.render();
     find('#project-feedback').click();
     check(manager.shadowRoot.querySelectorAll('fieldset[data-check]').length===12,'Alpha 6 checklist size');
     const studio=manager.studioBackup(),second=manager.studioBackup();
     const samples=studio.dashboard.tabs[0].rooms[0].cards;
     check(studio.dashboard.tabs[0].id!==second.dashboard.tabs[0].id&&samples.length===2&&
       samples[0].design.shadow==='none'&&samples[1].design.shadow==='soft'&&
       samples.every(c=>c.design.bg==='#418888'&&c.design.opacity===80&&c.design.radius===16&&
         !c.design.border_width&&!c.custom_config.card_mod&&c.custom_config.tap_action.action==='none'),'Studio sample');
     const yes=window.confirm,api=manager.api;
     let writes=0;
     try{
       manager.api=async()=>{writes++;throw Error('offline');};
       window.confirm=()=>false;
       await find('#studio-create').onclick();
       check(!writes,'Cancellation wrote a dashboard');
       window.confirm=()=>true;
       await Promise.all([find('#studio-create').onclick(),find('#studio-create').onclick()]);
       check(writes===1&&!find('#studio-create').disabled&&find('#studio-status').textContent,'Studio retry');
     }finally{window.confirm=yes;manager.api=api;}
     const pictures=manager.shadowRoot.querySelectorAll('.feedback-dialog img');
     check(pictures.length===9&&[...pictures].every(img=>img.alt),'Missing examples');
     pictures[0].onerror();
     check(find('[data-check=transfer]').textContent.includes('#418888'),'Image failure hid steps');
     const skipped=find('[name=transfer]');
     skipped.value='na';skipped.dispatchEvent(new Event('input',{bubbles:true}));
     const reason=find('[name=transfer-remark]');
     check(!reason.validity.valid,'Missing reason accepted');
     reason.value='No module in Studio';reason.dispatchEvent(new Event('input',{bubbles:true}));
     await close();
     find('#project-feedback').click();
     check(find('[name=transfer]').value==='na'&&find('[name=transfer-remark]').value==='No module in Studio','Reason lost');
     find('#feedback-submit').click();
     const report216=urls.at(-1);
     check(report216.searchParams.get('results').includes('Not applicable: 1')&&report216.searchParams.get('results').includes('Passed: 0'),'Wrong counters');
     check(report216.searchParams.get('remarks').includes('No module in Studio'),'Missing reason in report');
     await close();
     manager._installedVersion='2.0.16.6';
     manager.render();
     find('#project-feedback').click();
     check(manager.shadowRoot.querySelectorAll('fieldset[data-check]').length===3,'Wrong Alpha 6 checklist count');
     find('[name=edges]').value='passed';
     find('[name=edges-remark]').value='Outline matches after reopening';
     find('#feedback-submit').click();
     const alpha6=urls.at(-1);
     check(alpha6.searchParams.get('version')==='2.0.16.6'&&alpha6.searchParams.get('remarks').includes('Outline matches after reopening'),'Wrong Alpha 6 handoff');
     await close();
     manager._installedVersion='2.1.0';
     manager.render();
     check(manager.feedbackKind()==='issue'&&find('#project-feedback').textContent==='Report a bug','Stable feedback');
     check(!manager.shadowRoot.querySelector('fieldset[data-check]'),'No prerelease checklist on Stable');
     {
       const start=urls.length;
       check(find('#project-idea').textContent==='Suggest an improvement','Missing Stable suggestion');
       find('#project-idea').click();
       const change=find('[name=bug-change]');
       find('[name=bug-title]').value='Sample';
       find('[name=bug-kind]').value='speed';
       change.value='x';find('#feedback-submit').click();
       const first=urls.at(-1);
       check(first.searchParams.get('kind')==='Speed up a workflow','Missing suggestion classification');
       change.value='x'.repeat(6001-first.href.length);
       find('#feedback-submit').click();
       check(urls.length===start+2&&urls.at(-1).href.length===6000,'Wrong prefill boundary');
       change.value+='x';find('#feedback-submit').click();
       check(urls.length===start+2&&find('#feedback-copy-text').value.includes(change.value),'6001 must be handed off intact');
       await close();
       localStorage.setItem(languageKey,'de');
       find('#project-idea').click();
       check(find('#feedback-title').textContent==='Verbesserung vorschlagen'&&find('#bug-preview').textContent.includes('Ablauf beschleunigen')&&find('[name=bug-change]').value===change.value,'Localized suggestion draft');
       await close();localStorage.removeItem(languageKey);localStorage.removeItem('rotapfel-idea:2.1.0:feedback-test');
     }
     manager._installedVersion='2.0.15a4';
     manager.render();
     find('#project-feedback').click();
     check(manager.shadowRoot.querySelectorAll('fieldset[data-check]').length===12,'Wrong a4 checklist count');
     const remark=find('[name=contrast-remark]');
     const failure=find('[name=contrast-failure]');
     for(const length of [599,600,601,4500]){
       const ending='\n🙂 & # [END]';
       const sample='ä'.repeat(length-ending.length)+ending;
       for(const field of [remark,failure]){
         check(field.maxLength===-1,'Feedback field still imposes a hard limit');
         field.value=sample;
         field.dispatchEvent(new Event('input',{bubbles:true}));
         check(field.value===sample,'Feedback text changed');
       }
     }
     const longRemark=remark.value;
     const longFailure=failure.value;
     await close();
     find('#project-feedback').click();
     check(find('[name=contrast-remark]').value===longRemark&&find('[name=contrast-failure]').value===longFailure,'Long feedback did not round-trip');
     const first=find('fieldset select');
     check(first.value==='unchecked','Earlier ratings must not transfer');
     first.value='passed';first.dispatchEvent(new Event('input',{bubbles:true}));
     await close();
     find('#project-feedback').click();
     check(find('fieldset select').value==='passed','New draft did not persist');
     const originalConfirm=window.confirm;
     const originalCreateURL=URL.createObjectURL;
     const originalClick=HTMLAnchorElement.prototype.click;
     let exported;
     try{
       window.confirm=()=>false;
       [...manager.shadowRoot.querySelectorAll('button')].find(b=>b.textContent==='Reset draft').click();
       check(find('fieldset select').value==='passed','Cancel reset erased the draft');
       URL.createObjectURL=blob=>{exported=blob;return 'blob:fixture';};
       HTMLAnchorElement.prototype.click=()=>{};
       [...manager.shadowRoot.querySelectorAll('button')].find(b=>b.textContent==='Export JSON').click();
       const json=JSON.parse(await exported.text());
       check(json.version==='2.0.15a4'&&json.results.length===12&&json.results[0].status==='passed'&&json.results[0].remark===longRemark&&json.results[0].failure===longFailure,'Incomplete JSON export');
     }finally{
       window.confirm=originalConfirm;
       URL.createObjectURL=originalCreateURL;
       HTMLAnchorElement.prototype.click=originalClick;
     }
     await close();
     find('#project-feedback').nextElementSibling.click();
     check(find('#feedback-title').textContent==='Test bug report','Missing Stable test entry');
     const bugData={title:'Größe & Vorschau?',area:'Karteneditor',description:'Erste Zeile\nÄnderung + # ✓',
       steps:'1. Öffnen\n2. Größe ändern',expected:'Ganz sichtbar',observed:'Rand überdeckt',evidence:'Keine privaten Daten'};
     for(const [name,value] of Object.entries(bugData))find('[name=bug-'+name+']').value=value;
     find('#feedback-submit').click();
     const filled=urls.at(-1);
     for(const [name,value] of Object.entries(bugData))check(filled.searchParams.get(name)===value,'Missing bug field '+name);
     check(filled.searchParams.get('version')==='2.0.15a4','Wrong a4 bug-report version');
     const long='Ä & # '.repeat(2000);
     find('[name=bug-description]').value=long;
     const beforeLongBug=urls.length;
     find('#feedback-submit').click();
     check(urls.length===beforeLongBug&&find('#feedback-handoff a'),'Oversized bug report opened unexpectedly');
     find('#feedback-copy').click();
     await new Promise(resolve=>setTimeout(resolve,30));
     check(find('#feedback-copy-text').value.includes(long)&&find('#feedback-handoff a'),'Bug fallback lost content or the explicit GitHub link');
     await close();
     find('#project-feedback').nextElementSibling.click();
     check(find('[name=bug-description]').value===long,'Bug draft did not persist');
     await close();
     manager._hass={...manager._hass,user:{id:'another-feedback-user'}};
     find('#project-feedback').nextElementSibling.click();
     check(find('[name=bug-description]').value==='','Bug drafts crossed user boundaries');
     const originalSet=Storage.prototype.setItem;
     try{
       Storage.prototype.setItem=()=>{throw new Error('test quota');};
       const description=find('[name=bug-description]');
       description.value='Save despite quota';
       description.dispatchEvent(new Event('input',{bubbles:true}));
       check(find('#feedback-status').textContent.includes('Local saving failed'),'Missing storage warning');
       find('#feedback-copy').click();
       await new Promise(resolve=>setTimeout(resolve,30));
       check(find('#feedback-copy-text').value.includes('Save despite quota'),'Draft not recoverable after quota failure');
     }finally{
       Storage.prototype.setItem=originalSet;
     }
     await close();
   }finally{
     if(clipboard)Object.defineProperty(navigator,'clipboard',clipboard);
     else delete navigator.clipboard;
     window.open=open;
     localStorage.removeItem(key);
     manager.remove();
   }
 });
 {
 // Keep both clocks on the fixture timeline for exact checks at 899999 and 900000 ms.
 const browser={async newPage(options){
   const fixture=await page.context().browser().newPage(options);
   await fixture.addInitScript(()=>{
     Object.defineProperty(performance,'now',{configurable:true,value:()=>Date.now()});
   });
   return fixture;
 }};
 console.log('Browser: separate GitHub issue forms, local checklist persistence and complete long-report fallback');
 await checkFeedback(browser,'http://127.0.0.1:'+server.address().port);

 }
 {
 const p=await browser.newPage({viewport:{width:1440,height:1000}});
 p.setDefaultTimeout(3000);
 p.on('pageerror',err=>console.error('Order test',err));
 await p.goto('http://127.0.0.1:'+server.address().port);
 await p.evaluate(async()=>{
   await import('/rotapfel-manager.js');
   document.body.style='margin:0;font:15px Arial';
   const m=window.manager=document.createElement('rotapfel-dashboard-manager');
   if(!m.shadowRoot)m.attachShadow({mode:'open'});
   m.connectedCallback=()=>{};
   Object.assign(m,{_installedVersion:'2.1.1',_installedChannel:'alpha',editing:'demo',_deviceLayoutProfile:'iphone',canvas:{mode:'fixed',width:390,height:844,columns:4,gap:8},
    deviceProfiles:{iphone:{width:390,height:844,fixed:true,name:'Phone'}},items:[{id:'demo',name:'Studio',layoutProfile:'iphone'}],
    refreshCustomCardCatalog:async()=>[],mountExternalCards(){},updateExternalCards(){},presentationFor:()=>({tabs:[],rooms:[],navigation:'none',kiosk:true})});

   window.setupOrder=(lang,dark)=>{
     m._positionEditor?.close();
     m.theme=dark?'dark':'light';
     m._hass={states:{},selectedLanguage:lang,themes:{darkMode:dark}};
     const en=lang==='en';
     const cards=(en?['Lights','Heating','Weather','Energy']:['Licht','Heizung','Wetter','Energie']).map((title,i)=>({id:'c'+i,type:'label',title,position:{x:12,y:30+i*125,w:150,h:98}}));
     const rooms=[{id:'home-direct',name:'Tab',cards},{id:'r1',name:'Studio 1',cards:[]},{id:'r2',name:'Studio 2',cards:[]}];
     const original={layoutProfile:'desktop',tabs:[{id:'home',name:en?'Home':'Zuhause',rooms},{id:'garden',name:en?'Garden':'Garten',rooms:[]}]};
     window.original=original;
     m.layout=m.profileCopy(original,'iphone').layout.tabs;
     m.tabId='home';m._activeRoomByTab={home:'home-direct'};m.render();
   };
   window.setupOrder('de',false);document.body.append(m);
 });
 const find=selector=>p.locator('rotapfel-dashboard-manager').locator(selector);
 const click=selector=>find(selector).first().evaluate(b=>b.click());
 const shot=async(name,selectors=[])=>{
   if(!process.env.ORDER_SHOTS)return;
   await p.waitForTimeout(220);
   await p.evaluate(list=>list.forEach((s,i)=>{
     const el=window.manager.shadowRoot.querySelector(s);
     if(!el)return console.log('Missing',s);
     const r=el.getBoundingClientRect(),b=document.createElement('b');
     b.className='callout';b.innerText=i+1;
     b.style='position:fixed;z-index:2147483647;font:bold 16px/28px Arial;color:white;text-align:center;width:28px;border-radius:50%;background:#a61c40;border:2px solid white;left:'+Math.max(1,r.left-12)+'px;top:'+Math.max(1,r.top-10)+'px';
     document.body.append(b);
   }),selectors);
   await p.screenshot({path:process.env.ORDER_SHOTS+'/'+name+'.png'});
   await p.evaluate(()=>document.querySelectorAll('.callout').forEach(e=>e.remove()));
 };
 const expandOrder=async()=>{
   const section=find('#auto-layout-tab').locator('xpath=ancestor::details[1]');
   if(!await section.evaluate(e=>e.open))await section.locator(':scope > summary').click();
   const box=section.locator('details.order-box');
   assert.equal(await box.evaluate(e=>e.open),false);
   await box.locator('summary').click();
   assert.ok(await box.locator('#order-table').isVisible());
   assert.equal(await find('#group-cards').evaluate(e=>e.closest('details').open),false);
 };
 // A queued toggle from the replaced direct-card editor must not reopen that scope.
 await p.evaluate(()=>{
   window.setupOrder('de',false);
   const m=window.manager,tab=m.layout[0],rooms=tab.rooms;
   rooms[1].cards=rooms[0].cards;rooms[0].cards=[];
   m._activeRoomByTab={home:'r1'};m.render();m.openPositionEditor(tab);
 });
 await p.waitForTimeout(300);
 await expandOrder();
 const roomOrder=()=>p.evaluate(()=>window.manager.layout[0].rooms[1].cards.map(c=>[c.id,c.position.x,c.position.y]));
 const roomBefore=await roomOrder();
 const row=find('#order-table input').first();
 await row.fill('3');await row.press('Enter');
 assert.deepEqual(await roomOrder(),[roomBefore[1],roomBefore[2],roomBefore[0],roomBefore[3]]);
 await find('.order-entry').nth(2).dragTo(find('.order-entry').first());
 assert.deepEqual(await roomOrder(),roomBefore);
 await click('#order-table button:last-child');
 assert.deepEqual(await roomOrder(),[roomBefore[1],roomBefore[0],...roomBefore.slice(2)]);
 await click('#undo-position');
 assert.deepEqual(await roomOrder(),roomBefore);
 await click('#close');
 for(const lang of ['de','en']){
   await p.evaluate(l=>window.setupOrder(l,l==='en'),lang);
   await shot('layout-'+lang,['.fut-scopes','.room-sort-bar','.room-editor-side','#position-editor','#save-layout','.tabs .order-tools','.room-card-item .order-tools']);
   await click('#position-editor');
   await expandOrder();
   await click('.order-box > summary');
   assert.equal(await find('#order-table').isVisible(),false);
   await click('.order-box > summary');

   assert.equal(await find('.area-frame-options .order-box').count(),0);
   await find('.order-box').evaluate(e=>e.closest('details').scrollIntoView({block:'start'}));
   if(process.env.ORDER_SHOTS)await p.setViewportSize({width:1440,height:1200});
   await shot('arrange-'+lang,['#position-room','.position-tile [data-resize-axis="xy"]','#auto-fit-frames','#close','.order-box','#order-columns','#order-preview']);
 }
 await p.evaluate(()=>window.setupOrder('de',true));
 await p.setViewportSize({width:390,height:844});
 await shot('phone');
 await p.setViewportSize({width:1440,height:1000});
 const ids=()=>p.evaluate(()=>window.manager.layout.find(t=>t.id==='home').rooms[0].cards.map(c=>c.id));
 await click('.tabs .order-tools button:last-child');
 await click('.fut-scopes .order-tools button:last-child');
 assert.deepEqual(await p.evaluate(()=>[window.manager.tabId,...window.manager.layout.map(t=>t.id),...window.manager.layout[1].rooms.map(r=>r.id)]),['home','garden','home','home-direct','r2','r1']);
 const field=find('.room-card-item input[type=number]').first();
 await field.fill('9');await field.press('Enter');
 assert.ok(await field.evaluate(e=>!e.validity.valid));
 await field.fill('3');await field.press('Enter');
 assert.deepEqual(await ids(),['c1','c2','c0','c3']);
 await find('[data-card="c0"].room-card-item').dragTo(find('[data-card="c1"].room-card-item'));
 assert.deepEqual(await ids(),['c0','c1','c2','c3']);
 await click('#position-editor');
 const pos=()=>p.evaluate(()=>window.manager.layout[1].rooms[0].cards.map(c=>[c.position.x,c.position.y]));
 const before=await pos();
 await expandOrder();
 for(const [n,vertical,accept] of [[1,false,false],[1,false,true],[2,false,true],[2,true,true]]){
   await find('#order-columns').evaluate((e,n)=>e.value=n,n);
   await find('#order-direction').evaluate((e,v)=>e.value=v?'columns':'rows',vertical);
   const answer=p.waitForEvent('dialog').then(async d=>{assert.equal(d.type(),'confirm');await (accept?d.accept():d.dismiss());});
   await click('#order-preview');await answer;
   const a=await pos();
   if(accept){
     if(n===1)assert.ok(a.every(([x,y],i)=>x===a[0][0]&&(!i||y>a[i-1][1])));
     else {assert.equal(a[0][1],a[vertical?2:1][1]);assert.equal(a[0][0],a[vertical?1:2][0]);}
     await click('#undo-position');
   }
   assert.deepEqual(await pos(),before);
 }
 await click('#order-table button:last-child');
 assert.deepEqual(await ids(),['c1','c0','c2','c3']);
 await click('#close');
 await p.evaluate(()=>{const m=window.manager;m.tabId='garden';m.api=async()=>({cards:[]});m.render();});
 await click('#direct-library');
 assert.match(await find('#rl-list').textContent(),/keine Kartenvorlagen/);
 await click('#rl-close');
 await p.evaluate(()=>{window.manager.api=async()=>({cards:[{id:'t',name:'Studio',card:{type:'placeholder',title:'Studio'}}]});});
 for(const action of ['cancel','apply']){
   await click('#direct-library');await click('[data-rl-action=insert]');
   await click('#insertion-'+action);
   await p.waitForTimeout(100);
   assert.equal(await p.evaluate(()=>window.manager.layout[0].rooms.length),action==='cancel'?0:1);
   if(action==='cancel')await click('#rl-close');
 }
 await p.evaluate(async()=>{
   const m=window.manager;
   const card=m.layout[0].rooms[0].cards[0];m.applyCardTitle(card,'Studio 3');
   m.api=async(action,data)=>{if(action!=='save_layout')throw Error(action);return {dashboards:[{...structuredClone(data),name:'Studio'}]};};
   await m.saveLayout();
   m.editing=null;m.render();
 });
 await shot('overview');
 await click('[data-action=order]');
 assert.deepEqual(await p.evaluate(()=>{const m=window.manager;return [m.layout[0].rooms[0].cards[0].title,m.layout[1].rooms[0].cards[0].id,window.original.tabs[0].rooms[0].cards[0].id,m.releaseChecklist('2.1.1').length];}),['Studio 3','c1','c0',7]);
 await click('[data-side-action=design]');
 await shot('design');
 await click('#d-cancel');
 await p.evaluate(()=>{
   const m=window.manager;m.theme='light';
   m.configureCustomCard({type:'custom',title:'Studio',custom_config:{type:'custom:example'}},()=>{});
 });
 await shot('configuration');
 const input=find('#custom-title');
 await input.fill('Draft');
 const color=await input.evaluate(e=>getComputedStyle(e).backgroundColor);
 await p.evaluate(()=>{const m=window.manager;m._loaded=true;m.hass={...m._hass,themes:{darkMode:false}};});
 assert.notEqual(await input.evaluate(e=>getComputedStyle(e).backgroundColor),color);
 assert.equal(await input.inputValue(),'Draft');
 await click('#custom-cancel');
 await click('[data-tab=home]');
 await click('[data-fut-scope=r2]');
 await p.evaluate(()=>{window.manager.api=async()=>({cards:[{id:'room',name:'Room card',card:{type:'placeholder',title:'Room card'}}]});});
 for(let i=0;i<2;i++){
   await click('[data-room-action=library]');await click('[data-rl-action=insert]');await click('#insertion-apply');
   assert.equal(await p.evaluate(()=>window.manager.layout[1].rooms[1].cards.length),1);
   if(!i)await p.evaluate(()=>{const m=window.manager;m.layout[1].rooms[1].cards=[];m.render();});
 }
 const republish=await p.evaluate(()=>{
   const m=window.manager;
   delete m.presentationFor;
   const exportViews=()=>m.exportDashboard({layoutProfile:'iphone',tabs:m.layout,canvas:m.canvas,deviceProfiles:m.deviceProfiles}).yaml.views;
   const views=exportViews();
   m.shadowRoot.querySelector('.tabs .order-tools button:last-child').click();
   return [views.map(v=>v.path),exportViews().map(v=>v.path),m.tabId];
 });
 assert.deepEqual(republish,[['garten','zuhause'],['zuhause','garten'],'home']);
 await p.close();
 console.log('Browser: bilingual order controls, phone grid, cancel, undo and first template verified');
 }

 {
 const p=await browser.newPage();
 await p.goto('http://127.0.0.1:'+server.address().port);
 await p.evaluate(async()=>{
   await import('/rotapfel-manager.js');
   const m=document.createElement('rotapfel-dashboard-manager');
   let templates=[];
   Object.assign(m,{_hass:{states:{},selectedLanguage:'en'},items:[],layout:[],theme:'light',_loaded:true,load:async()=>{},
     refreshCustomCardCatalog:async()=>[],api:async(_,data)=>{if(data?.templates)templates=data.templates;return {templates};}});
   document.body.append(m);
   window.loadCardHelpers=async()=>({createCardElement:()=>{
     const el=document.createElement('hui-button-card');
     el.attachShadow({mode:'open'}).innerHTML='<ha-card><span>Button</span><span class="state">Off</span></ha-card>';return el;
   }});
   const q=s=>m.shadowRoot.querySelector(s),wait=ms=>new Promise(r=>setTimeout(r,ms));
   const input=(s,v)=>{const f=q(s);f.value=v;for(const e of ['input','change'])f.dispatchEvent(new Event(e,{bubbles:true}));};
   const check=(v,name)=>{if(!v)throw Error(name);};
   const c={id:'btn',type:'custom',variant:'ha-native',title:'Button',custom_config:{type:'button',name:'Original',card_mod:{style:'/* kept */'}}};
   const trv={"type": "custom:appliance-card", "card_mod": {"style": "ha-card {\n  background: transparent !important;\n  background:#D8C4A3 !important;\n  color:#172B2B !important;\n  border:1px solid #E1CBB0 !important;\n  border-radius:16px !important;\n  box-shadow:0 3px 7px #65492D20 !important;\n  --primary-text-color:#172B2B !important\n;--secondary-text-color:#68513C !important;\n}\n"}, "appliance": "appliance-trv-card", "entity": "climate.test_trv", "name": "Testzimmer", "illustration_size": 100, "transparent": true, "illustration_transparent": false, "preset_entity": "climate.test_trv", "entity_temperature": "sensor.test_temperature", "entity_window": "binary_sensor.test_window", "entity_humidity": "sensor.test_humidity", "entity_battery": "sensor.test_battery", "show_temperature": true, "show_humidity": false, "show_child_lock": false, "show_radiator": false, "minimal": false, "animations": false, "show_presets": false, "show_hvac_modes": false, "hold_action": {"action": "none"}, "model": "sonoff_trvzb", "grid_options": {"rows": 6, "columns": 6}, "entity_valve_position": "sensor.test_valve", "icon": "mdi:sofa", "header": "name"};
   const defaults=m.cardModDefaults(trv.card_mod.style).values;
   check(defaults.bg==='#d8c4a3'&&defaults.text==='#172b2b'&&defaults.primary===defaults.text&&defaults.secondary==='#68513c','TRV color cascade');
   check(defaults.stroke===1&&defaults.line==='solid'&&defaults.border==='#e1cbb0'&&defaults.radius===16,'TRV border');
   check(defaults.shadow==='#65492d'&&defaults.shadowAlpha===32&&defaults.dx===0&&defaults.dy===3&&defaults.blur===7,'TRV shadow');
   // The manual fit must reserve visible overflow, just as restored scaling does.
   const tile=document.createElement('div');
   tile.className='position-tile';tile.dataset.id='overflow';
   tile.style.cssText='position:fixed;left:0;top:0;width:400px;height:400px;transform:scale(.6)';
   tile.innerHTML='<div class="external-card-slot" data-fit-width="338" data-fit-height="345" data-fit-scale="1" style="width:320px"><div><ha-card style="display:block;width:320px;height:345px"><div style="width:338px;height:30px"></div></ha-card></div></div>';
   const stage=document.createElement('div');
   stage.append(tile);document.body.append(stage);
   const item={id:'overflow'},tab={rooms:[{cards:[item]}]};
   const positions=new Map([[item.id,{x:0,y:0,w:400,h:400}]]);
   const apply=(_,r)=>{positions.set(item.id,r);tile.style.width=r.w+'px';tile.style.height=r.h+'px';};
   const fit=()=>m.autoFitExternalFrames(tab,stage,positions,apply,item.id,true);
   check(fit()===1&&positions.get(item.id).w===338&&fit()===0,'Preserve overflowing controls without manual fit drift');
   tile.querySelector('ha-card').style.overflow='hidden';
   check(fit()===1&&positions.get(item.id).w===320,'Ignore intentionally hidden overflow');
   stage.remove();
   const wrapper=document.createElement('appliance-card');
   const inner=wrapper.appendChild(document.createElement('appliance-trv-card'));
   const surface=inner.attachShadow({mode:'open'}).appendChild(document.createElement('ha-card'));
   check(m.cardModSurface(wrapper)===surface,'TRV wrapper');
   surface.innerHTML='<div class="set"><b>21</b></div><div class="tile"><div class="l"><span class="lbl">Temperature</span></div><div class="v">20<small>°C</small></div></div>';
   surface.querySelector('.set').append(document.createElement('ha-icon'));
   const targets=m.cardModTargets(wrapper);
   check(surface.querySelector(targets.applianceIcons.selector),'Thermostat icon');
   for(const id of ['wstitle','dbtitle','washer']){
     const host=document.createElement('appliance-card');
     host.attachShadow({mode:'open'}).innerHTML='<ha-card><div class="head">'+(id==='washer'?'<div class="info"><span class="name">Name</span></div>':'<div class="title" id="'+id+'">Title</div>')+'</div></ha-card>';
     const found=m.cardModTargets(host);
     check(!found.roomName&&found[id==='washer'?'washerName':'applianceTitle'],'Distinct device title '+id);
   }
   for(const id of ['tileLabel','tileValue','tileUnit','setpoint'])
     check(surface.querySelector(targets[id].selector),'TRV '+id);
   const child=wrapper.appendChild(document.createElement('hui-button-card'));
   child.attachShadow({mode:'open'}).appendChild(document.createElement('ha-card'));
   check(m.cardModSurface(wrapper)===surface,'Nested unrelated card');
   check(m.cardModDefaults('ha-card{background:#ff0000!important}ha-card{background-color:blue}').values.bg==='#ff0000','Important cascade');
   check(m.releaseChecklist('2.1.3').length===6,'Missing checklist');
   const alpha7=m.releaseChecklist('2.1.7');
   check(alpha7.length===12&&alpha7[0][3].includes('2.1.7')&&alpha7[2][2].includes('Studio 216'),'Alpha 7 checklist');
   const alpha6=m.releaseChecklist('2.1.6');
   check(alpha6.length===12&&alpha6.every(row=>row[2].includes('1. ')&&row[2].includes('2. ')&&row[3]),'Alpha 6 checklist');
   check(alpha6[2][2].includes('Studio 216')&&alpha6[3][0]==='guard','Separate transfer tests');
   const alpha4=m.releaseChecklist('2.1.4');
   check(alpha4.map(step=>step[0]).join(',')==='order,arrange,font,sizes,reopen','Alpha 4 checklist');
   check(alpha4.every(step=>step.length===4&&step.every(Boolean))&&alpha4[0][2].includes('02')&&alpha4[2][2].includes('18'),'Alpha 4 instructions');
   const initial=JSON.stringify(c);
   const open=()=>m.editDesign(c,()=>{});
   open();input('#d-external-mode','card-mod');
   check(q('.mod-designer [data-status]').textContent.includes('unavailable'),'Missing install hint');
   customElements.define('card-mod',class extends HTMLElement{});
   for(let i=0;i<50&&!q('[data-mod="button/size"]');i++)await wait(100);
   check(q('[data-mod="button/size"]'),'Late discovery');
   input('[data-hex]','#012');q('#d-save').click();
   check(q('#d-save')&&JSON.stringify(c)===initial,'Invalid HEX accepted');
   input('[data-hex]','#00897B');input('[data-rgb]',256);q('#d-save').click();
   check(q('#d-save')&&JSON.stringify(c)===initial,'Invalid RGB accepted');
   input('[data-rgb]',0);input('[data-slider=transparent]',30);input('[data-slider="button/size"]',30);
   check(q('[data-hex]').value==='#00897B'&&q('[data-mod="button/size"]').value==='30','Control sync');
   input('[data-mod="state/size"]',19);
   window.prompt=()=>'Studio';
   q('#d-template-save').click();await wait(50);
   check(!templates.length&&q('#d-template').options.length===2,'Template written before Apply');
   await q('#d-save').onclick();
   check(templates[0].design.modValues['button/size']===30&&!JSON.stringify(templates).includes('Original'),'Template');
   const css=c.custom_config.card_mod.style;
   check(css.includes('span:not(.state) { font-size: 30px')&&css.includes('span.state { font-size: 19px'),'Separate state and button text');
   check(css.includes('rgba(0,137,123,0.7)')&&css.includes('30px')&&css.includes('kept'),'Missing rules');
   open();await wait(600);q('#d-save').click();
   check(c.custom_config.card_mod.style===css,'Repeated save');
   open();q('#d-reset').click();q('#d-cancel').click();
   check(c.custom_config.card_mod.style===css,'Cancel reset');
   open();q('#d-reset').click();q('#d-save').click();
   check(c.custom_config.card_mod.style==='/* kept */','Source CSS lost');
   c.custom_config.name='Target';
   open();await wait(600);q('#d-template').value='0';q('#d-template-load').click();q('#d-save').click();
   check(c.custom_config.name==='Target'&&c.custom_config.card_mod.style===css,'Apply template');
   c.custom_config=trv;c.design={};open();input('#d-external-mode','card-mod');await wait(700);
   check(q('[data-hex]').value==='#D8C4A3','TRV prefill');
   input('[data-hex]','#00897B');input('[data-mod=transparent]',30);q('#d-save').click();
   const changed=c.custom_config.card_mod.style;
   check(changed.startsWith(trv.card_mod.style)&&changed.split('/* Rotapfel */')[1].trim()==='ha-card { background: rgba(0,137,123,0.7) !important; }','TRV targeted patch');
   open();await wait(600);input('[data-mod=entity]',"sensor.invalid'");q('[data-mod=condition]').click();q('#d-save').click();
   check(q('#d-cancel')&&c.custom_config.card_mod.style===changed,'Unsafe entity accepted');
   input('[data-mod=entity]','sensor.example');input('[data-mod=comparison]','gt');input('[data-mod=threshold]',12.5);q('#d-save').click();
   check(c.custom_config.card_mod.style.includes("is_number(states('sensor.example'))")&&c.custom_config.card_mod.style.includes('> 12.5'),'Numeric guard');
   open();q('#d-reset').click();q('#d-save').click();
   check(JSON.stringify(c.custom_config)===JSON.stringify(trv),'TRV source reset');
   const originalHelpers=window.loadCardHelpers;
   window.loadCardHelpers=async()=>({createCardElement:()=>{
     const host=document.createElement('appliance-card');
     host.appendChild(document.createElement('appliance-trv-card')).attachShadow({mode:'open'}).innerHTML=surface.outerHTML;
     return host;
   }});
   open();input('#d-external-mode','card-mod');await wait(700);
   input('[data-mod=font]',18);
   input('[data-mod="tileValue/size"]',22);
   input('[data-mod="setpoint/size"]',19);
   q('#d-save').click();
   const tileStyle=c.custom_config.card_mod.style;
   for(const [id,size] of Object.entries({tileLabel:18,tileValue:22,tileUnit:18,setpoint:19}))
     check(tileStyle.includes(targets[id].selector+' { font-size: '+size+'px !important; }'),'TRV size '+id);
   open();await wait(600);q('#d-save').click();
   check(c.custom_config.card_mod.style===tileStyle,'Repeated TRV size save');
   open();q('#d-reset').click();q('#d-save').click();
   check(JSON.stringify(c.custom_config)===JSON.stringify(trv),'Reset TRV sizes');
   const wall={id:'wall',type:'custom',variant:'ha-native',design:{},custom_config:{type:'custom:appliance-card',appliance:'appliance-video-doorbell-card',card_mod:{style:'/* manual */'}}};
   const mark=document.createElement('ha-card');
   mark.className='compact';
   mark.innerHTML='<div class="head"><div class="title" id="dbtitle">Door</div></div><div class="tile" hidden><div class="l"><ha-icon style="display:block;width:12px;height:12px"></ha-icon></div></div>';
   window.loadCardHelpers=async()=>({createCardElement:()=>{
     const host=document.createElement('appliance-card');
     host.appendChild(document.createElement('appliance-video-doorbell-card')).attachShadow({mode:'open'}).innerHTML=mark.outerHTML;
     return host;
   }});
   m.editDesign(wall,()=>{});input('#d-external-mode','card-mod');await wait(700);
   check(q('[data-mod=conditionIcon]').disabled,'Hidden tile is not a visible icon');
   input('[data-mod="applianceTitle/size"]',27);q('#d-save').click();
   check(wall.custom_config.card_mod.style.startsWith('/* manual */')&&wall.custom_config.card_mod.style.includes('line-height: 1.3 !important'),'Compact title height');
   mark.querySelector('.tile').hidden=false;
   m.editDesign(wall,()=>{});await wait(700);
   check(!q('[data-mod=conditionIcon]').disabled,'Visible tile supports icon color');
   q('#d-cancel').click();
   window.loadCardHelpers=originalHelpers;
   const offered=(state,version)=>m.availableUpdate.call({_installedVersion:'2.1.5',_hass:{states:{
     'update.rotapfel_dashboard_manager':{state,attributes:{latest_version:version}}
   }}});
   check(offered('on','2.1.6')==='2.1.6' && !offered('off','2.1.6') && !offered('on','2.1.5')
     && !offered('unavailable','2.1.6'),'Only show an active HACS offer for a different version');
   check(m.releaseChecklist('2.1.5').length===8,'Alpha 5 checklist');
   const legacy={type:'custom',id:'legacy',variant:'ha-native',title:'Legacy',custom_config:{type:'button',entity:'light.demo'},
     position:{x:50,y:90,w:315,h:125},design:{width:2,height:110,bg:'#112233',fg:'#ffffff',accent:'#778899',external_mode:'wrapper',radius_mode:'custom',radius:14,opacity:70,future:true}};
   const original=JSON.stringify(legacy);
   const edit=async card=>{m.editDesign(card,()=>{});await wait(700);};
   await edit(legacy);
   check(q('#d-design-mode').options.length===2&&q('#d-design-mode').value==='individual','Unified styling');
   check(!q('#d-transfer').hidden&&!q('#d-transfer').disabled,'Safe transfer');
   q('#d-transfer').click();await wait(450);
   check(q('[data-hex]').value==='#112233'&&q('[data-mod=transparent]').value==='30','Transfer preview');
   check(q('#d-wrapper-options').disabled&&q('#d-wrapper-options').offsetHeight&&!q('#d-layer').hidden,'Inactive outer settings must remain visible');
   q('#d-back-wrapper').click();
   check(!q('#d-wrapper-options').disabled&&q('#d-bg').value==='#112233'&&q('#d-opacity').value==='70','Keep outer values on return');
   q('#d-transfer').click();
   q('#d-cancel').click();check(JSON.stringify(legacy)===original,'Cancel changed legacy');
   await edit(legacy);q('#d-save').click();check(JSON.stringify(legacy)===original,'No-op changed legacy');
   await edit(legacy);q('#d-transfer').click();q('#d-save').click();
   check(legacy.design.external_mode==='card-mod'&&legacy.design.future&&legacy.custom_config.card_mod.style.includes('rgba(17,34,51,0.7)')&&legacy.custom_config.card_mod.style.includes('14px'),'Transfer');
   for(const style of ['/* keep */ ha-card { background:var(--custom) !important; }',{'.':'{{ states("sensor.test") }}'}]){
     const protectedCard=JSON.parse(original);
     protectedCard.custom_config.card_mod={style};
     const snapshot=JSON.stringify(protectedCard);
     await edit(protectedCard);
     check(!q('#d-transfer').hidden&&q('#d-transfer').disabled&&q('#d-transfer-hint').textContent,'Explain protected rule');
     q('#d-transfer').click();q('#d-cancel').click();
     check(JSON.stringify(protectedCard)===snapshot,'Protected style changed');
   }
   const unsafe=JSON.parse(original);unsafe.design.shadow='soft';
   await edit(unsafe);check(!q('#d-transfer').hidden&&q('#d-transfer').disabled&&/shadow|Schatten/i.test(q('#d-transfer-hint').textContent),'Unsafe transfer must explain the shadow');
   input('[data-mod="button/size"]',24);q('#d-save').click();
   check(unsafe.design.external_mode==='wrapper'&&unsafe.design.shadow==='soft'&&!unsafe.custom_config.card_mod.style.includes('background'),'Duplicate surface');
   const fresh={...legacy,custom_config:{type:'button',entity:'light.studio'}};delete fresh.design;
   await edit(fresh);q('#d-save').click();check(!fresh.design,'Unchanged imported config');
   await edit(fresh);input('#d-design-mode','individual');await wait(600);
   input('[data-hex]','#ffffff');q('[data-mod=contrast]').click();
   input('[data-mod=entity]','sensor.studio');input('[data-mod=comparison]','ge');input('[data-mod=threshold]',20);
   q('[data-mod=conditionText]').click();q('[data-mod=conditionIcon]').click();
   input('[data-mod=matchedText]','#001122');input('[data-mod=matchedIcon]','#00cc11');
   window.prompt=()=>'Color test';q('#d-template-save').click();await wait(100);
   check(templates.length===1,'Template changed before Apply');
   await q('#d-save').onclick();
   check(templates.length===2&&!JSON.stringify(templates.at(-1)).includes('sensor.studio')&&!templates.at(-1).design.modValues.conditionText,'Template leaked condition');
   const style=fresh.custom_config.card_mod.style;
   check(fresh.design.width===2&&fresh.design.height===110&&fresh.design.accent&&fresh.design.bg&&fresh.design.fg,'Imported design mandatory fields');
   check(style.includes('#000000')&&style.includes('#001122')&&style.includes('#00cc11')&&style.includes('>= 20')&&!style.split('{% if')[1].includes('background:'),'Independent conditional colors');
   await edit(fresh);q('[data-default=conditionText]').click();input('[data-mod=text]','#112233');q('#d-save').click();
   check(!fresh.custom_config.card_mod.style.includes('#001122')&&fresh.custom_config.card_mod.style.includes('#00cc11')&&!fresh.custom_config.card_mod.style.includes('#000000'),'Individual reset and priority');
   // Code and Card-Mod are independent inputs to the same draft. Even after
   // a live preview, patch the edited source exactly once, not the last output.
   const combined={...legacy,custom_config:{type:'button',name:'Before'}};delete combined.design;
   await edit(combined);
   input('#d-external-mode','card-mod');
   input('[data-config]',JSON.stringify({type:'button',name:'After',opaque:{flag:false},card_mod:{style:'/* edited */',future:7}}));
   input('[data-hex]','#abcdef');await wait(450);
   check(combined.custom_config.name==='Before'&&!combined.design,'Preview mutated source');
   await q('#d-save').onclick();
   const merged=combined.custom_config;
   check(merged.name==='After'&&merged.opaque.flag===false&&merged.card_mod.future===7&&
     merged.card_mod.style.startsWith('/* edited */')&&merged.card_mod.style.split('/* Rotapfel */').length===2&&
     combined.design.modSource.output===merged.card_mod.style,'Stale or repeated Card-Mod patch');
   const nested={card_mod:{style:{'.':'/* custom */','span $':'{{ existing }}'},other:true}};
   const patched=m.cardModResult(nested,null,{'.':'ha-card {color:red}'});
   check(JSON.stringify(m.cardModResult(patched.config,patched.source,null).config)===JSON.stringify(nested),'Preserve CSS branches');
   let conflict=false;try{m.cardModResult(nested,null,{'span $':'x'})}catch{conflict=true}
   check(conflict,'Preserve template');

 });
 await p.close();
 console.log('Browser: FUT08 delayed module, color and font controls, template isolation, repeated save, cancel and reset');
 }

 // Synthetic HA panel: change the sidebar allocation without resizing the browser.
 for(const lang of ['de','en']){
   const p=await browser.newPage({viewport:{width:1360,height:800},hasTouch:true});
   p.setDefaultTimeout(4000);
   const errors=[];p.on('pageerror',error=>errors.push(error.message));
   try{
     await p.goto('http://127.0.0.1:'+server.address().port);
     // Keep the HTTP origin, but model HA's standards-mode shell rather than
     // the shared quirks-mode page. Percentage heights must resolve in the panel.
     await p.setContent('<!doctype html><html><body></body></html>');
     assert.equal(await p.evaluate(()=>document.compatMode),'CSS1Compat');
     await p.evaluate(async lang=>{
       await import('/rotapfel-manager.js');
       document.body.style='margin:0;display:grid;grid-template-columns:var(--rail,90px) minmax(0,1fr);--toolbar-height:52px;grid-template-rows:var(--toolbar-height) minmax(0,1fr);height:100dvh';
       const rail=document.createElement('button');rail.id='ha-rail';rail.textContent='HA';rail.style='grid-row:1/3;min-width:0';
       const toolbar=document.createElement('div');toolbar.id='ha-toolbar';toolbar.textContent='HA';
       const panel=document.createElement('div');panel.style='min-width:0;min-height:0;height:calc(100dvh - var(--toolbar-height))';
       const m=window.windowFixture=document.createElement('rotapfel-dashboard-manager');
       Object.assign(m,{_loaded:true,refreshCustomCardCatalog:async()=>[],_hass:{user:{id:'window-fixture'},states:{},themes:{darkMode:false},selectedLanguage:lang},
         items:Array.from({length:25},(_,i)=>({id:'demo-'+i,name:i===24?'Office':'Studio '+i,profile:'Tablet',layoutProfile:'tablet',tabs:[]}))});
       window.menuEvents=0;window.railClicks=0;
       rail.onclick=()=>window.railClicks++;
       document.addEventListener('hass-toggle-menu',event=>{if(event.composed)window.menuEvents++;});
       document.body.append(rail,toolbar,panel);panel.append(m);
       window.fixtureRoot=m.shadowRoot;
     },lang);
     const manager=p.locator('rotapfel-dashboard-manager');
     const find=selector=>manager.locator(selector);
     const compact=async expected=>p.waitForFunction(value=>window.fixtureRoot.querySelector('.rw-window').hasAttribute('data-compact')===value,expected);
     const active=()=>p.evaluate(()=>window.fixtureRoot.activeElement?.id);
     const assertBounds=async()=>{
       const sizes=await p.evaluate(()=>{
         const root=window.fixtureRoot,box=s=>root.querySelector(s).getBoundingClientRect();
         const rail=document.querySelector('#ha-rail').getBoundingClientRect();
         const frame=box('.rw-window'),foot=box('.rw-foot'),head=box('.rw-head');
         return [frame.left>=rail.right-1,frame.right<=innerWidth+1,frame.top>=51,frame.bottom<=innerHeight+1,
           foot.bottom<=frame.bottom+1,head.bottom<foot.top,frame.width>=innerWidth-rail.width-27,
           document.documentElement.scrollWidth<=innerWidth+1,!root.querySelector('dialog[open]'),!document.body.inert];
       });
       assert.ok(sizes.every(Boolean),JSON.stringify(sizes));
     };
     await compact(false);await assertBounds();
     assert.equal(await find('.rw-pane:visible').count(),3);
     assert.equal(await find('.rw-tabs').isVisible(),false);
     assert.deepEqual(await find('[role=tab]').allTextContents(),lang==='de'?['Dashboards','Auswahl','Optionen']:['Dashboards','Selection','Options']);
     assert.equal(await p.evaluate(()=>window.menuEvents),0);
     await find('#rotapfel-ha-menu').click();
     assert.equal(await p.evaluate(()=>window.menuEvents),1);
     await p.locator('#ha-rail').click();
     assert.equal(await p.evaluate(()=>window.railClicks),1);
     const selectionPane=find('.rw-pane').nth(1);
     const footerTop=()=>find('.rw-foot').evaluate(node=>node.getBoundingClientRect().top);
     const before=await footerTop();
     assert.ok(await selectionPane.evaluate(node=>node.clientHeight>0&&node.scrollHeight>node.clientHeight&&node.scrollTop===0));
     const wheelSelection=async()=>{
       await selectionPane.hover();
       const start=await selectionPane.evaluate(node=>{
         assertScrollable: {
           if(node.clientHeight>0&&node.scrollHeight>node.clientHeight+node.scrollTop)break assertScrollable;
           throw Error('Selection pane has no remaining scroll range');
         }
         return node.scrollTop;
       });
       await p.mouse.wheel(0,250);
       // Wait for this gesture to move, then for five unchanged frame intervals.
       // A Promise from an async polling predicate can itself count as success.
       await p.evaluate(start=>new Promise((resolve,reject)=>{
         const pane=window.fixtureRoot.querySelectorAll('.rw-pane')[1];
         let frame,last=start,stable=0,samples=0;
         const timer=setTimeout(()=>{
           cancelAnimationFrame(frame);
           reject(Error('Selection scroll did not settle: '+JSON.stringify({start,last,stable,samples})));
         },5000);
         const sample=()=>{
           const top=pane.scrollTop;
           samples++;
           stable=top>start&&top===last?stable+1:0;
           last=top;
           if(stable>=5){
             clearTimeout(timer);
             resolve(true);
           }else frame=requestAnimationFrame(sample);
         };
         frame=requestAnimationFrame(sample);
       }),start);
       const scroll=await p.evaluate(({before,start})=>{
         const root=window.fixtureRoot,[left,middle,right]=root.querySelectorAll('.rw-pane');
         return [middle.scrollTop>start,left.scrollTop,right.scrollTop,before===root.querySelector('.rw-foot').getBoundingClientRect().top];
       },{before,start});
       assert.deepEqual(scroll,[true,0,0,true]);
     };
     await wheelSelection();
     const searchInput=find('#dashboard-search');
     assert.equal(await find('#dashboard-list article:visible').count(),25);
     await searchInput.fill('Studio');
     assert.equal(await searchInput.inputValue(),'Studio');
     await find('#dashboard-search').evaluate(field=>{
       window.savedSearch=field;
       field.setSelectionRange(1,4);
     });
     assert.equal(await find('#dashboard-list article:visible').count(),24);
     assert.equal(await find('#dashboard-list article[data-id="demo-24"][hidden]').count(),1);
     await wheelSelection();
     assert.equal(await active(),'dashboard-search');
     const savedOffset=await selectionPane.evaluate(node=>{
       const top=node.scrollTop;
       document.body.style.setProperty('--rail','410px');
       return top;
     });
     assert.ok(savedOffset>0,'Search must leave the matching results scrolled');
     await compact(true);await assertBounds();
     assert.equal(await active(),'dashboard-search');
     assert.equal(await find('.rw-pane:visible').count(),1);
     assert.equal(await find('[role=tab][aria-selected=true]').textContent(),'Dashboards');
     assert.equal(await selectionPane.isVisible(),false);
     await find('[data-rw-jump="1"]').click();
     assert.equal(await find('#dashboard-list').isVisible(),true);
     assert.ok(await selectionPane.evaluate(node=>node.getRootNode().activeElement===node));
     const dimensions=await selectionPane.evaluate(node=>({height:node.clientHeight,range:node.scrollHeight-node.clientHeight}));
     assert.ok(dimensions.height>0&&dimensions.range>0&&dimensions.range>=savedOffset-1,JSON.stringify({dimensions,savedOffset}));
     assert.ok(await find('.rw-pane').nth(1).evaluate(node=>node.scrollTop>0));
     // Sample after focus, layout and ResizeObserver, then check for late drift.
     const restoredOffset=await selectionPane.evaluate(async node=>{
       await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
       return node.scrollTop;
     });
     assert.ok(restoredOffset>0&&Math.abs(restoredOffset-savedOffset)<=1,JSON.stringify({savedOffset,restoredOffset}));
     const finalOffset=await selectionPane.evaluate(async node=>{
       for(let i=0;i<3;i++)await new Promise(resolve=>requestAnimationFrame(resolve));
       return node.scrollTop;
     });
     assert.ok(finalOffset>0&&Math.abs(finalOffset-savedOffset)<=1,JSON.stringify({savedOffset,finalOffset}));
     assert.ok(await selectionPane.evaluate(node=>node.getRootNode().activeElement===node));
     assert.ok(Math.abs(finalOffset-restoredOffset)<=1,JSON.stringify({restoredOffset,finalOffset}));
     await find('#dashboard-view-table').click();
     assert.equal(await find('#dashboard-list.dashboard-table').count(),1);
     assert.equal(await find('#dashboard-list.dashboard-table article:visible').count(),24);
     await p.keyboard.press('Escape');assert.equal(await active(),'rw-overview-tab-1');
     await p.keyboard.press('ArrowRight');assert.equal(await active(),'rw-overview-tab-2');
     assert.equal(await find('#rw-overview-pane-2 summary').count(),0);
     await p.evaluate(()=>{
       window.backups=0;
       window.windowFixture.downloadDashboardBackup=()=>window.backups++;
     });
     for(const id of ['frontend-reload','resource-manager','backup-project','import-lovelace','import-dashboard-backup']){
       const button=find('#rw-overview-pane-2 #'+id);
       assert.ok(await button.isVisible()&&await button.isEnabled(),id);
       await button.focus();assert.equal(await active(),id);
     }
     await find('#backup-project').press('Enter');
     assert.equal(await p.evaluate(()=>window.backups),1);
     await p.keyboard.press('Escape');assert.equal(await active(),'rw-overview-tab-2');
     assert.ok(await find('#backup-project').isVisible());
     await p.keyboard.press('Home');
     assert.equal(await active(),'rw-overview-tab-0');
     await p.keyboard.press('Enter');
     assert.deepEqual(await p.evaluate(()=>{
       const input=window.fixtureRoot.activeElement;
       return [input===window.savedSearch,input.value,input.selectionStart,input.selectionEnd];
     }),[true,'Studio',1,4]);
     await p.evaluate(()=>{
       const m=window.windowFixture;m.hass={...m._hass,themes:{darkMode:true}};
       document.body.style.setProperty('--rail','90px');
     });
     await compact(false);await assertBounds();
     assert.equal(await active(),'dashboard-search');
     assert.equal(await find('.rw-window').evaluate(el=>getComputedStyle(el).colorScheme),'dark');
     await find('#rotapfel-language').focus();
     await p.setViewportSize({width:710,height:615});await compact(true);
     assert.equal(await active(),'rotapfel-language');
     assert.equal(await find('[role=tab][aria-selected=true]').getAttribute('id'),'rw-overview-tab-2');
     await find('#rotapfel-language').selectOption(lang==='de'?'en':'de');
     assert.equal(await active(),'rotapfel-language');
     assert.equal(await find('#dashboard-search').inputValue(),'Studio');
     await p.evaluate(()=>document.body.style.setProperty('--rail','54px'));
     await p.setViewportSize({width:390,height:560});
     await find('#rw-overview-tab-2').tap();
     await find('#backup-project').tap();
     assert.equal(await p.evaluate(()=>window.backups),2);
     await find('#rw-overview-tab-1').tap();
     assert.equal(await find('#dashboard-list').isVisible(),true);
     await assertBounds();
     await find('#rotapfel-ha-menu').tap();
     assert.equal(await p.evaluate(()=>window.menuEvents),2);
     await p.evaluate(()=>{
       const m=window.windowFixture;m.hass={...m._hass,kioskMode:true};
     });
     assert.equal(await find('#rotapfel-ha-menu').isVisible(),false);
     await p.evaluate(()=>{
       const m=window.windowFixture;m.hass={...m._hass,kioskMode:false,dockedSidebar:'always_hidden'};
     });
     assert.equal(await find('#rotapfel-ha-menu').isVisible(),false);
     await p.locator('#ha-rail').focus();
     await p.setViewportSize({width:1360,height:800});await compact(false);
     assert.equal(await p.evaluate(()=>document.activeElement.id),'ha-rail');
     await find('#create').click();
     const draft=find('dialog.rw-dashboard[open]');
     await draft.locator('[name=name]').fill('Synthetic studio');
     await draft.locator('[name=profile]').selectOption('iphone');
     assert.equal(await draft.locator('output').textContent(),'Synthetic studio');
     assert.equal(await draft.evaluate(node=>node.matches(':modal')),false);
     await p.locator('#ha-rail').click();
     assert.equal(await p.evaluate(()=>window.railClicks),2);
     await draft.locator('[name=name]').focus();await p.keyboard.press('Escape');
     await draft.waitFor({state:'hidden'});
     await p.evaluate(()=>{
       const m=window.windowFixture;
       m.items[0].tabs=[{id:'home',name:'Home',rooms:[{id:'study',name:'Study',cards:[{id:'sample',type:'placeholder',title:'Sample',position:{x:12,y:18,w:140,h:90}}]}]}];
       m.items[0].deviceProfiles={tablet:{name:'Tablet',width:800,height:600,fixed:true}};
       m.presentationFor=()=>({tabs:[],rooms:[],navigation:'none',kiosk:true});
       m.shadowRoot.querySelector('[data-id="demo-0"] [data-action=layout]').click();
     });
     await compact(false);await assertBounds();
     assert.deepEqual(await find('.rw-layout [role=tab]').allTextContents(),lang==='de'?['Tabs and rooms','Cards','Preview']:['Tabs und Räume','Karten','Vorschau']);
     assert.equal(await find('.rw-layout .rw-pane:visible').count(),3);
     await find('#preview-zoom').selectOption('75');await find('#preview-zoom').focus();
     await p.evaluate(()=>{window.savedZoom=window.fixtureRoot.querySelector('#preview-zoom');document.body.style.setProperty('--rail','460px');});
     await compact(true);await assertBounds();
     assert.equal(await active(),'preview-zoom');
     assert.equal(await find('.rw-layout .rw-pane:visible').count(),1);
     await find('#rw-layout-tab-0').tap();await find('#rw-layout-tab-2').tap();
     assert.deepEqual(await p.evaluate(()=>[window.savedZoom===window.fixtureRoot.activeElement,window.savedZoom.value]),[true,'75']);
     assert.equal(await find('#position-editor').isVisible(),false);
     await find('#rw-layout-tab-0').tap();
     await find('#position-editor').click();
     const position=find('.rotapfel-position-overlay');
     await position.waitFor({state:'visible'});
     const checkPosition=async mobile=>{
       // Container CSS can expose the toggle before the drawer and layer
       // ResizeObservers run. Settle independently of the assertions below.
       const samples=await position.evaluate((node,{mobile,lang})=>new Promise((resolve,reject)=>{
         const root=node.getRootNode(),bounds=root.querySelector('.rw-bounds');
         const rect=el=>{
           const {left,right,top,bottom,width,height}=el.getBoundingClientRect();
           return {left,right,top,bottom,width,height};
         };
         const read=()=>({
           lang,mobile,width:innerWidth,height:innerHeight,scrollY,
           rail:rect(document.querySelector('#ha-rail')),toolbar:rect(document.querySelector('#ha-toolbar')),
           pageHeight:document.scrollingElement.scrollHeight,slot:rect(root.host.parentElement),panel:rect(root.host),
           boundsHeight:bounds.offsetHeight,layerHeight:root.host.style.getPropertyValue('--rw-layer-height'),
           drawer:!!node.querySelector('.position-mobile-drawer #position-room'),
           focus:root.activeElement?.id,documentFocus:document.activeElement?.id,
           b:rect(node),body:rect(node.querySelector('.position-editor-body')),footer:rect(node.querySelector('.rw-foot')),
           canvas:rect(node.querySelector('.position-canvas-pane')),back:rect(node.querySelector('#close'))
         });
         const first=read();
         let last=first,stable=0,frame;
         const timer=setTimeout(()=>{
           cancelAnimationFrame(frame);
           reject(Error('Position layout did not settle: '+JSON.stringify({first,last,stable})));
         },3000);
         const sample=()=>{
           const current=read();
           const ready=current.drawer===mobile&&current.layerHeight===current.boundsHeight+'px'&&
             current.width===(mobile?390:1360)&&current.height===(mobile?650:800);
           stable=ready&&JSON.stringify(current)===JSON.stringify(last)?stable+1:0;
           last=current;
           if(stable<3){frame=requestAnimationFrame(sample);return;}
           clearTimeout(timer);
           resolve({first,last});
         };
         frame=requestAnimationFrame(sample);
       }),{mobile,lang});
       const {b,rail,toolbar,slot,panel,body,footer,canvas,back,height,scrollY,pageHeight}=samples.last;
       const checks={
         pageStationary:scrollY===0&&pageHeight<=height+1&&Math.abs(rail.top)<=1,
         toolbarVisible:Math.abs(toolbar.top)<=1&&Math.abs(toolbar.bottom-52)<=1,
         slotFits:Math.abs(slot.top-toolbar.bottom)<=1&&Math.abs(slot.bottom-height)<=1,
         hostFits:Math.abs(panel.top-slot.top)<=1&&Math.abs(panel.bottom-slot.bottom)<=1,
         editorInPanel:b.top>=panel.top-1&&b.bottom<=panel.bottom+1,
         mobileCanvasFits:!mobile||(Math.abs(canvas.top-body.top)<=1&&Math.abs(canvas.bottom-body.bottom)<=1&&canvas.bottom<=footer.top+1),
         besideRail:b.left>=rail.right-1,belowToolbar:b.top>=51,insideViewport:b.bottom<=height+1,
         canvasWidth:canvas.width>0,canvasHeight:canvas.height>0,belowCanvas:back.top>=canvas.bottom-1,insideEditor:back.bottom<=b.bottom+1};
       assert.ok(Object.values(checks).every(Boolean),JSON.stringify({checks,...samples}));
     };
     await checkPosition(false);
     await p.locator('#ha-rail').click();assert.equal(await p.evaluate(()=>window.railClicks),3);
     await p.evaluate(()=>document.body.style.setProperty('--rail','54px'));
     await p.setViewportSize({width:390,height:650});
     await find('#position-nav-toggle').waitFor({state:'visible'});
     await checkPosition(true);
     {
       const rp637Nav=find('#position-nav-toggle'),rp637Pick=find('.position-mobile-drawer #position-room'),rp637History=[];
       const rp637State=()=>rp637Nav.evaluate(n=>{
         const root=n.getRootNode(),o=n.closest('.rotapfel-position-overlay'),s=root.querySelector('#position-room'),b=s?.getBoundingClientRect();
         return [o?.clientWidth,root.activeElement?.id,!!s?.closest('.position-mobile-drawer'),n.getAttribute('aria-expanded'),o?.classList.contains('position-nav-expanded'),s&&getComputedStyle(s).visibility,b?.x,b?.y,b?.width,b?.height,!!b&&root.elementFromPoint?.(b.x+b.width/2,b.y+b.height/2)===s];
       },null,{timeout:3000});
       const rp637Open=async()=>{
         await find('.position-nav-expanded #position-nav-toggle[aria-expanded=true]').waitFor({state:'visible',timeout:3000});
         assert.equal(await find('#position-room').count(),1);
         await rp637Pick.tap({trial:true,timeout:3000});
       };
       try{
         await rp637Pick.waitFor({state:'attached',timeout:3000});
         rp637History.push(await rp637State());
         if(await rp637Nav.getAttribute('aria-expanded',{timeout:3000})==='true'){
           await rp637Open();
           await rp637Pick.press('Escape',{timeout:3000});
         }
         await rp637Pick.waitFor({state:'hidden',timeout:3000});
         await find('.rotapfel-position-overlay:not(.position-nav-expanded) #position-nav-toggle[aria-expanded=false]').waitFor({state:'visible',timeout:3000});
         await rp637Pick.waitFor({state:'attached',timeout:3000});
         assert.equal(await rp637Pick.isVisible(),false);
         rp637History.push(await rp637State());
     await find('#position-nav-toggle').tap();
         rp637History.push(await rp637State());
         await rp637Open();
     assert.equal(await find('.position-mobile-drawer #position-room').isVisible(),true);
       }catch(err){
         console.error('Room drawer',rp637History,await rp637State());
         throw err;
       }
     }
     await find('.position-mobile-backdrop').evaluate(node=>node.click());
     await find('.position-mobile-drawer #position-room').waitFor({state:'hidden'});
     await checkPosition(true);
     await find('.rw-foot #close').tap();
     await position.waitFor({state:'detached'});await assertBounds();
     assert.deepEqual(await p.evaluate(()=>window.windowFixture.layout[0].rooms[0].cards[0].position),{x:12,y:18,w:140,h:90});
     await p.evaluate(()=>window.windowFixture.remove());
     assert.equal(await p.evaluate(()=>window.windowFixture._unbindManagerWindow),null);
     assert.deepEqual(errors,[]);
   }finally{await p.close();}
 }
 console.log('Browser: DE/EN panel-local manager window, sidebar allocation, independent scroll, touch, theme, focus and Escape');
}finally{await browser?.close();server.close();}
