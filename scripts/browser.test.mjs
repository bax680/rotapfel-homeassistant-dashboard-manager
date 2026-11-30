import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const base='custom_components/rotapfel_dashboard_manager/frontend/';
const server=createServer(async(req,res)=>{try{if(req.url==='/rotapfel_dashboard_manager/red-apple-logo.png'){res.setHeader('Content-Type','image/png');res.end(await readFile(base+'red-apple-logo.png'));return;}if(req.url==='/favicon.ico'){res.writeHead(204).end();return;}if(req.url==='/'){res.setHeader('Content-Type','text/html');res.end('<html><body></body></html>');return;}const file=req.url.slice(1);if(!/^[a-z0-9-]+[.]js$/.test(file)){res.writeHead(404).end();return;}res.setHeader('Content-Type','text/javascript');res.end(await readFile(base+file));}catch{res.writeHead(404).end();}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
 const page=await browser.newPage({viewport:{width:1440,height:1000}});
 page.on('console',m=>console.log('Browser console:',m.text()));
 page.on('pageerror',e=>console.error('Page error:',e));
 page.on('response',r=>{if(r.status()>=400)console.error('HTTP',r.status(),r.url());});
 await page.goto('http://127.0.0.1:'+server.address().port);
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
 await page.evaluate(async()=>{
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
  m.layout=[tab];m.tabId=tab.id;m.items=[{id:m.editing,name:'Test'}];m.theme='light';
  Object.assign(m,{refreshCustomCardCatalog:async()=>[],mountExternalCards(){},updateExternalCards(){},presentationFor:()=>({tabs:[],rooms:[],navigation:'none',kiosk:true})});
  document.body.append(m);
  m.openPositionEditor(tab);
  window.testManager=m;
  window.testCards=cards;
 });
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
   await page.mouse.move(x+(axis==='x'?20:0),y+(axis==='y'?15:0),{steps:5});
   await page.mouse.up();
   const after=(await geometry()).stored[0];
   assert.ok(after[axis==='x'?'w':'h']>before[axis==='x'?'w':'h']);
   await checkFrames({a:green,b:blue});
 }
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
 await page.evaluate(()=>window.testManager.switchDeviceLayoutProfile('fire_hd'));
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
 console.log('Browser: frames follow all resize axes, group movement, frame fitting, redraw and profile changes');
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
 const profileLayouts=await page.evaluate(()=>window.insertFixture.card.deviceLayouts);
 assert.deepEqual(profileLayouts.desktop,{x:8,y:193,w:504,h:254});
 assert.deepEqual(profileLayouts.fire_hd,profileLayouts.desktop);
 await page.evaluate(async()=>{
   const manager=window.testManager;
   const tab=manager.layout[0];
   const direct={id:tab.id+'-direct',name:'Direct tab cards',cards:[{id:'template-obstacle',type:'placeholder',
     position:{x:8,y:125,w:380,h:60},deviceLayouts:{desktop:{x:8,y:125,w:380,h:60},fire_hd:{x:8,y:285,w:380,h:60}}}]};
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
 assert.deepEqual(templateResult.position,{x:8,y:193,w:378,h:191});
 assert.deepEqual(templateResult.deviceLayouts.desktop,{x:8,y:193,w:504,h:254});
 assert.deepEqual(templateResult.deviceLayouts.fire_hd,{x:8,y:8,w:504,h:254});
 assert.deepEqual(templateResult.custom_config,{type:'custom:template-fixture',settings:{label:'preserved'}});
 const exportedLayouts=await page.evaluate(()=>{
   const m=window.testManager;
   const {yaml}=m.exportDashboard({tabs:m.layout,canvas:m.canvas,deviceProfiles:m.deviceProfiles});
   return yaml.views[0].cards[0].elements.find(element=>element.card.type==='custom:template-fixture').device_layouts;
 });
 for(const [profile,position] of Object.entries({...templateResult.deviceLayouts,iphone:templateResult.position})){
   assert.deepEqual(exportedLayouts[profile],{...position,z:0});
 }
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
   live.setConfig({canvas_width:800,canvas_height:600,device_profiles:{iphone:{width:402,height:844,fixed:false},desktop:{width:800,height:600,fixed:true}},rooms:[{id:'a',name:'A'},{id:'b',name:'B'}],presentation:{navigation:'none',showRoomTabs:true},elements:[{x:0,y:100,w:300,h:240,card:{type:'custom:example-svg-card'},device_layouts:{iphone:{x:10,y:100,w:380,h:240}}}]});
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
   window.setSidebarFixture=(position,overrides={})=>{
     window.liveCanvas.setConfig({
       canvas_width:800,canvas_height:600,
       device_profiles:{iphone:{width:390,height:600,fixed:false},fire_hd:{width:1024,height:600,fixed:true},desktop:{width:1440,height:600,fixed:true}},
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
     window.liveCanvas._manualProfile=profile;
     window.setSidebarFixture('right');
   },width===1024?'fire_hd':'desktop');
   assert.equal(await menu.isVisible(),false);
   assert.equal(await liveCard.locator('.rotapfel-tabs').evaluate(nav=>getComputedStyle(nav).position),'absolute');
   assert.equal(await liveCard.locator('.rotapfel-tab-item').first().isVisible(),true);
 }
 console.log('Browser: AP11 native drawer events, preferences, all navigation positions and wide layouts verified');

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


}finally{await browser?.close();server.close();}
