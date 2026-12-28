// Regression tests against the actual manager methods, without a browser.
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';

const source = readFileSync(new URL('../custom_components/rotapfel_dashboard_manager/frontend/rotapfel-manager.js', import.meta.url), 'utf8');
test('Improvement form uses only suggestion fields, the issue title and enhancement',()=>{
  const raw=readFileSync(new URL('../.github/ISSUE_TEMPLATE/improvement.yml',import.meta.url),'utf8');
  const form=JSON.parse(execFileSync('python3',['-c','import json,sys,yaml; print(json.dumps(yaml.safe_load(sys.stdin)))'],{input:raw,encoding:'utf8'}));
  assert.deepEqual(form.labels,['enhancement']);
  const fields=form.body.filter(item=>item.type!=='markdown');
  assert.deepEqual(fields.map(item=>item.id),['area','kind','action','location','today','change','benefit','example']);
  assert.deepEqual(fields.filter(item=>item.validations?.required).map(item=>item.id),['change']);
  assert.doesNotMatch(raw,/tester-feedback|diagnos/i);
});
const start = source.indexOf('  cardPositions(');
const end = source.indexOf('  applyCardPlacement(', start);
assert.ok(start >= 0 && end > start, 'Geometry methods must be available');
const packingStart=source.indexOf('  packCardArrangement(');
const packingEnd=source.indexOf('  planCardDistribution(',packingStart);
const Geometry = vm.runInNewContext('(class Geometry {\n' + source.slice(start,end) + source.slice(packingStart,packingEnd) + '\n})');
function fixture(cards=[], gap=undefined, width=400, height=300) {
  const room={id:'room',cards};
  const tab={id:'tab',rooms:[room]};
  const cv={width,height,gap,columns:12};
  const manager=new Geometry();
  Object.assign(manager,{layout:[tab],effectiveCanvas:()=>cv,design:()=>({width:1,height:80}),idealCardDimensions:()=>({w:100,h:80})});
  return {manager,room,tab,cv,plan:(target=null,size=null)=>manager.planCardPlacement(room,{},size,target)};
}
const rect=p=>JSON.parse(JSON.stringify(p));
// NP05.1 supersedes the historical minimum of 8 px for explicit gaps.
test('automatic insertion defaults to 8px and respects explicit zero and 20px',()=>{
  for(const [input,gap] of [[undefined,8],[0,0],[20,20]]){
    assert.deepEqual(rect(fixture([],input).plan().position),{x:gap,y:gap,w:100,h:80});
  }
});
test('larger configured insertion gap is respected',()=>{
  assert.deepEqual(rect(fixture([],16).plan().position),{x:16,y:16,w:100,h:80});
});
test('existing manually touching cards retain zero gap',()=>{
  const f=fixture([{position:{x:0,y:0,w:100,h:80}},{position:{x:100,y:0,w:100,h:80}}]);
  const p=f.manager.cardPositions(f.tab,f.cv);
  assert.equal(p[0].x+p[0].w,p[1].x);
});
test('insertion below existing card leaves 8px',()=>{
  const f=fixture([{position:{x:8,y:8,w:100,h:80}}]);
  assert.equal(f.plan().position.y,96);
  assert.equal(f.plan({x:116,y:8}).position.x,116);
  assert.equal(f.plan({x:115,y:8}),null);
});
test('insertion respects canvas edges',()=>{
  const f=fixture();
  assert.equal(f.plan({x:0,y:8}),null);
  assert.ok(f.plan({x:292,y:212}));
  assert.equal(f.plan({x:293,y:212}),null);
});
test('locked full canvas cannot be rearranged',()=>{
  const card={position:{x:0,y:0,w:400,h:300,editorLocked:true}};
  const before=rect(card);
  assert.equal(fixture([card]).plan(),null);
  assert.deepEqual(card,before);
});
test('saved positions are clamped without modifying stored card',()=>{
  const card={position:{x:390,y:-5,w:100,h:80,manualSize:true}};
  const f=fixture([card]);
  const p=f.manager.cardPositions(f.tab,f.cv)[0];
  assert.equal(p.x,300);assert.equal(p.y,0);
  assert.equal(card.position.x,390);
});
test('placement is isolated to selected room',()=>{
  const f=fixture();
  f.tab.rooms.push({id:'other',cards:[{position:{x:0,y:0,w:400,h:300}}]});
  assert.equal(f.plan().position.x,8);
});

test('rectangle clearance permits touching edges at zero gap',()=>{
  const g=fixture().manager,a={x:0,y:0,w:100,h:80};
  assert.equal(g.rectanglesClear(a,{x:100,y:0,w:100,h:80}),true);
  assert.equal(g.rectanglesClear(a,{x:99,y:0,w:100,h:80}),false);
  assert.equal(g.rectanglesClear(a,{x:0,y:80,w:100,h:80}),true);
});
test('rectangle clearance is symmetric and respects requested gap',()=>{
  const g=fixture().manager,a={x:0,y:0,w:100,h:80},b={x:108,y:0,w:100,h:80};
  assert.equal(g.rectanglesClear(a,b,8),true);
  assert.equal(g.rectanglesClear(b,a,8),true);
  assert.equal(g.rectanglesClear(a,b,9),false);
});

test('overlap depth preserves one pixel technical tolerance',()=>{
  const g=fixture().manager,a={x:0,y:0,w:100,h:80};
  for(const x of [100,99])assert.equal(g.rectanglesOverlap(a,{x,y:0,w:100,h:80}),false);
  assert.equal(g.rectanglesOverlap(a,{x:98,y:0,w:100,h:80}),true);
  assert.equal(g.rectanglesOverlap(a,{x:98,y:79,w:100,h:80}),false);
  assert.equal(g.rectanglesOverlap(a,{x:99,y:0,w:100,h:80},0),true);
});

test('edge intersection preserves layer and alignment policies',()=>{
  const g=fixture().manager,a={x:0,y:0,w:100,h:80};
  assert.equal(g.rectanglesIntersect(a,{x:100,y:0,w:100,h:80}),false);
  assert.equal(g.rectanglesIntersect(a,{x:99,y:0,w:100,h:80}),true);
  assert.equal(g.rectanglesIntersect(a,{x:99,y:0,w:100,h:80},1),false);
  assert.equal(g.rectanglesIntersect(a,{x:98,y:0,w:100,h:80},1),true);
  const tiny={x:20,y:20,w:1,h:1};
  assert.equal(g.rectanglesIntersect(a,tiny,1),true);
  assert.equal(g.rectanglesOverlap(a,tiny,1),false);
});

test('automatic and manual spacing policies remain independent',()=>{
  const g=fixture().manager;
  for(const value of [undefined,-4,'invalid'])assert.equal(g.insertionGap(value),8);
  assert.equal(g.insertionGap(12),12);
  assert.equal(g.insertionGap(4),4);
  assert.equal(g.manualDistributionGap(0),0);
  assert.equal(g.manualDistributionGap(-4),0);
  assert.equal(g.manualDistributionGap('12.4'),12);
  assert.equal(g.manualDistributionGap(250),200);
});

test('collision tolerance and spacing remain independent',()=>{
  const g=fixture().manager;
  assert.equal(g.collisionTolerance(),1);
  assert.equal(g.insertionGap(0),0);
  assert.equal(g.manualDistributionGap(0),0);
});

test('frame sizing retains width reserve, minimum height and rounding',()=>{
  const g=fixture().manager;
  assert.equal(g.availableCardWidth(400),376);
  assert.equal(g.availableCardWidth(90),76);
  assert.equal(g.minimumFrameHeight(40),60);
  assert.equal(g.minimumFrameHeight(81),81);
  assert.equal(g.proportionalFrameHeight(215,430,280),140);
  assert.equal(g.proportionalFrameHeight(100,430,280),65);
  assert.equal(g.proportionalFrameHeight(20,430,280),60);
});

test('frame width minimum is independent of available width reserve',()=>{
  const g=fixture().manager;
  assert.equal(g.minimumFrameWidth(50),76);
  assert.equal(g.minimumFrameWidth(76),76);
  assert.equal(g.minimumFrameWidth(100),100);
  assert.equal(g.availableCardWidth(100),76);
  assert.equal(g.availableCardWidth(101),77);
});

test('automatic collision blockers ignore legacy locks but preserve groups',()=>{
  const g=fixture().manager;
  for(const card of [{position:{editorLocked:true}},{position:{manualPosition:true}}])assert.equal(g.canAutomaticallyMoveBlocker(card),true);
  assert.equal(g.canAutomaticallyMoveBlocker({groupId:'g'}),false);
  assert.equal(g.canAutomaticallyMoveBlocker({position:{manualSize:true}}),true);
});
test('insertion rejects insufficient space without moving any existing card',()=>{
  const card={position:{x:8,y:0,w:280,h:300}};
  for(const extra of [{},{position:{...card.position,manualPosition:true}},{position:{...card.position,editorLocked:true}},{groupId:'g'},{deviceLayouts:{iphone:{x:8}}}]){
    const existing={...card,...extra};
    const before=rect(existing);
    assert.equal(fixture([existing]).plan(),null);
    assert.deepEqual(existing,before);
  }
});
test('insertion uses available space without relocating existing cards',()=>{
  const card={position:{x:8,y:0,w:280,h:300}};
  const before=rect(card);
  const f=fixture([card],8,420,300);
  const plan=f.plan();
  assert.ok(plan);
  assert.equal(plan.moves.length,0);
  assert.ok(f.manager.rectanglesClear(plan.position,card.position,8));
  assert.deepEqual(card,before);
});


const profileSource=source.slice(source.indexOf('  normalizedProfiles('),source.indexOf('  duplicateProfileLayout('));
const ProfileManager=vm.runInNewContext('(class ProfileManager {\n'+profileSource+'\n})',{structuredClone});
test('single-profile layout validation rejects missing and foreign profile data',()=>{
  const manager=new ProfileManager();
  const layout={layoutProfile:'desktop',tabs:[{rooms:[{cards:[{deviceLayouts:{desktop:{x:16}}}]}]}]};
  assert.equal(manager.supportsLayout(layout),true);
  assert.equal(manager.supportsLayout({...layout,layoutProfile:undefined}),false);
  assert.equal(manager.supportsLayout({...layout,deviceProfiles:{iphone:{}}}),false);
  assert.equal(manager.supportsLayout({...layout,tabs:[{...layout.tabs[0],areaFrames:{iphone:[]}}]}),false);
  layout.tabs[0].rooms[0].cards[0].deviceLayouts.iphone={x:4};
  assert.equal(manager.supportsLayout(layout),false);
});

test('interactive pushing permits previously positioned cards but respects layout locks and groups',()=>{
  const g=fixture().manager;
  assert.equal(g.canAutomaticallyMoveBlocker({position:{manualPosition:true}},true),true);
  assert.equal(g.canAutomaticallyMoveBlocker({position:{manualPosition:true}}),true);
  assert.equal(g.canAutomaticallyMoveBlocker({position:{editorLocked:true}},true),true);
  assert.equal(g.canAutomaticallyMoveBlocker({groupId:'g'},true),false);
  assert.equal(g.canAutomaticallyMoveBlocker({position:{manualSize:true}},true),true);
});

const resourceStart=source.indexOf('  async ensureGenericCustomResource(');
const resourceEnd=source.indexOf('  async mountExternalCard(',resourceStart);
assert.ok(resourceStart>=0&&resourceEnd>resourceStart);
function resourceFixture(failAll=false){
  let registered=false;
  const attempts=[];
  const ResourceManager=vm.runInNewContext('(class ResourceManager {\n'+source.slice(resourceStart,resourceEnd)+'\n})',{customElements:{get:()=>registered}});
  const manager=new ResourceManager();
  Object.assign(manager,{_hass:{callWS:async()=>[{url:'/local/test-first.js'},{url:'/local/test-second.js'}]},validResourceUrl:url=>typeof url==='string'&&url.startsWith('/local/'),t:(_de,en)=>en,loadCustomResourceModule:async url=>{attempts.push(url);if(failAll||url.includes('first'))throw Error('offline');registered=true;}});
  return {manager,attempts};
}
test('custom resource discovery continues after a failed candidate',async()=>{
  const {manager,attempts}=resourceFixture();
  assert.equal(await manager.ensureGenericCustomResource('test-card'),true);
  assert.deepEqual(attempts,['/local/test-first.js','/local/test-second.js']);
});
test('custom resource discovery reports failed candidates',async()=>{
  const {manager,attempts}=resourceFixture(true);
  await assert.rejects(manager.ensureGenericCustomResource('test-card'),/test-first.*test-second/);
  assert.equal(attempts.length,2);
});

test('failed preview loading reports the original error and clears loading state',async()=>{
  const start=source.indexOf('  async mountExternalCard(');
  const end=source.indexOf('  mountExternalCards(',start);
  const Manager=vm.runInNewContext('(class {'+source.slice(start,end)+'})',{document:{createElement:()=>({})}});
  const manager=new Manager();
  manager.t=(_de,en)=>en;
  const retries=[];
  manager.ensureGenericCustomResource=async(tag,retry)=>{retries.push(retry);throw Error('resource unavailable');};
  const slot={dataset:{externalCard:'a'},isConnected:true,append(button){this.button=button;}};
  await manager.mountExternalCard(slot,{id:'a',type:'custom',custom_config:{type:'custom:example-card'}});
  assert.match(slot.textContent,/resource unavailable/);
  assert.equal(slot.dataset.loading,undefined);
  assert.equal(slot.button.textContent,'Retry load');
  slot.button.onclick({stopPropagation(){}});
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(retries,[false,true]);
  await manager.mountExternalCard(slot,{id:'a',type:'custom',custom_config:{type:42}});
  assert.match(slot.textContent,/Custom card configuration is missing/);
  assert.equal(slot.dataset.loading,undefined);
});

test('catalog discovers generic configured types and resource bundle names',async()=>{
  const start=source.indexOf('  async discoverCustomCardTypes(');
  const end=source.indexOf('  refreshCustomCardCatalog(',start);
  const selectable=source.slice(source.indexOf('  isSelectableCustomType('),source.indexOf('  async loadCustomCardPolicy('));
  const Manager=vm.runInNewContext('(class {'+selectable+source.slice(start,end)+'})',{
    window:{customCards:[{name:'Another Card'},{type:'rotapfel-simple-thermcard'},{type:'rotapfel-entity-card'},{type:'climate-cluster-card'},{type:'equinox-card'}]},customElements:{}
  });
  const manager=new Manager();
  manager.items=[{tabs:[{rooms:[{cards:[{custom_config:{type:'custom:stored-widget'}}]}]}]}];
  manager.validResourceUrl=()=>true;
  manager._hass={callWS:async({type})=>type==='lovelace/resources'?[{url:'/local/example-card.min.mjs?v=2'}]:[]};
  assert.deepEqual([...await manager.discoverCustomCardTypes()],['custom:another-card','custom:climate-cluster-card','custom:equinox-card','custom:example-card','custom:stored-widget']);
});

const transferStart=source.indexOf('  transferCard(');
const transferEnd=source.indexOf('  openCardTransferDialog(',transferStart);
assert.ok(transferStart>=0&&transferEnd>transferStart);
const TransferManager=vm.runInNewContext('(class TransferManager {\n'+source.slice(transferStart,transferEnd)+'\n})');
function transferFixture(){
  const manager=new TransferManager();
  Object.assign(manager,{uid:()=> 'copy-id',t:(_de,en)=>en});
  const card={id:'original',title:'Test',groupId:'g',custom_config:{type:'custom:test-card',entities:[{entity:'sensor.test'}]},position:{x:8,y:12,w:100,h:80},deviceLayouts:{iphone:{x:4,y:6,w:90,h:70}}};
  return {manager,card,from:{cards:[card]},to:{cards:[]}};
}
test('copy preserves configuration and profile geometry without sharing objects',()=>{
  const {manager,card,from,to}=transferFixture();
  const copy=manager.transferCard(from,to,card,'copy');
  assert.equal(copy.id,'copy-id');
  assert.equal(copy.groupId,undefined);
  assert.equal(card.groupId,'g');
  assert.deepEqual(rect(copy.custom_config),card.custom_config);
  assert.deepEqual(rect(copy.deviceLayouts),card.deviceLayouts);
  copy.deviceLayouts.iphone.x=99;
  assert.equal(card.deviceLayouts.iphone.x,4);
  assert.equal(from.cards.length,1);
  assert.equal(to.cards[0],copy);
});
test('move retains identity and geometry and removes room group',()=>{
  const {manager,card,from,to}=transferFixture();
  const before=rect(card.position);
  assert.equal(manager.transferCard(from,to,card,'move'),card);
  assert.equal(from.cards.length,0);
  assert.equal(to.cards[0],card);
  assert.equal(card.groupId,undefined);
  assert.deepEqual(card.position,before);
});
test('invalid transfers leave both rooms unchanged',()=>{
  const {manager,card,from,to}=transferFixture();
  assert.equal(manager.transferCard(from,to,{id:'missing'},'move'),null);
  assert.equal(manager.transferCard(from,from,card,'move'),null);
  assert.equal(manager.transferCard(from,to,card,'invalid'),null);
  assert.equal(from.cards[0],card);
  assert.equal(to.cards.length,0);
  assert.equal(card.groupId,'g');
});
test('same-room copy retains original and adds independent card',()=>{
  const {manager,card,from}=transferFixture();
  const copy=manager.transferCard(from,from,card,'copy');
  assert.equal(from.cards.length,2);
  assert.equal(from.cards[0],card);
  assert.equal(from.cards[1],copy);
});

test('single-profile copy retains geometry and configuration in the new profile independently',()=>{
  const manager=new ProfileManager();
  manager.design=()=>({width:1,height:120});
  const position={x:200,y:100,w:400,h:200,manualSize:true};
  const source={layoutProfile:'desktop',tabs:[{name:'Home',rooms:[{name:'Room',cards:[{title:'Card',position,custom_config:{type:'light'}}]}]}]};
  const {layout,outside}=manager.profileCopy(source,'iphone');
  const card=layout.tabs[0].rooms[0].cards[0];
  assert.deepEqual(rect(card.position),position);
  assert.deepEqual(Object.keys(card.deviceLayouts),['iphone']);
  assert.deepEqual(rect(outside),['Home · Room · Card']);
  card.position.x=0;card.custom_config.type='button';
  assert.equal(source.tabs[0].rooms[0].cards[0].position.x,200);
  assert.equal(source.tabs[0].rooms[0].cards[0].custom_config.type,'light');
});
const libraryStart=source.indexOf('  libraryCardData(');
const libraryEnd=source.indexOf('  async saveCardToLibrary(',libraryStart);
const LibraryManager=vm.runInNewContext('(class LibraryManager {\n'+source.slice(libraryStart,libraryEnd)+'\n})');
test('library templates preserve nested configuration but detach placement and identity',()=>{
  const card={id:'a',groupId:'g',position:{x:2},deviceLayouts:{iphone:{x:4}},custom_config:{type:'custom:test-card',entities:[{entity:'sensor.test',name:'Original'}]}};
  const template=new LibraryManager().libraryCardData(card);
  for(const key of ['id','groupId','position','deviceLayouts'])assert.equal(template[key],undefined);
  assert.deepEqual(rect(template.custom_config),card.custom_config);
  template.custom_config.entities[0].name='Changed';
  assert.equal(card.custom_config.entities[0].name,'Original');
});

const navStart=source.indexOf('  presentationFor(');
const navEnd=source.indexOf('  presentationDialog(',navStart);
const NavManager=vm.runInNewContext('(class NavManager {\n'+source.slice(navStart,navEnd)+'\n})');
test('navigation preserves routes and falls back from whitespace labels',()=>{
  const manager=new NavManager();
  Object.assign(manager,{backgroundFor:()=>({}),tabRoute:t=>t.id,t:(_de,en)=>en});
  const tabs=[{id:'a',name:'Living',navigationLabel:'   '},{id:'b',name:'Kitchen',navigationLabel:' Cooking '}];
  const result=manager.presentationFor({tabs,canvas:{presentation:{navigation:'bar',navigationPosition:'bottom'}}},tabs[1],new Map([['a','living'],['b','kitchen']]));
  assert.equal(result.tabs[0].label,'Living');
  assert.equal(result.tabs[1].label,'Cooking');
  assert.equal(result.path,'kitchen');
  assert.equal(result.navigationPosition,'bottom');
});
const canvasSource=readFileSync(new URL('../custom_components/rotapfel_dashboard_manager/frontend/rotapfel-canvas-card.js',import.meta.url),'utf8');
test('native sidebar availability respects both kiosk modes and Home Assistant preferences',()=>{
  const start=canvasSource.indexOf('function canShowRotapfelSidebar');
  const end=canvasSource.indexOf('function rotapfelHomeAssistantMain',start);
  const canShow=vm.runInNewContext('('+canvasSource.slice(start,end).trim()+')',{URLSearchParams});
  for(const preference of ['auto','docked'])assert.equal(canShow({dockedSidebar:preference},{},''),true);
  assert.equal(canShow(null,{},''),false);
  assert.equal(canShow({dockedSidebar:'always_hidden'},{},''),false);
  assert.equal(canShow({kioskMode:true},{},'?rotapfel_exit_kiosk'),false);
  assert.equal(canShow({}, {kiosk:true},''),false);
  assert.equal(canShow({}, {kiosk:true},'?rotapfel_exit_kiosk'),true);
  assert.equal(canShow({}, {shared:true},''),false);
});

test('navigation measurement converts painted overlap to canvas coordinates',()=>{
  const start=canvasSource.indexOf('function measureRotapfelNavigationObstacles');
  const end=canvasSource.indexOf('export function renderRotapfelNavigation',start);
  const measure=vm.runInNewContext('('+canvasSource.slice(start,end).trim()+')');
  const element=(left,top,right,bottom)=>({getBoundingClientRect:()=>({left,top,right,bottom,width:right-left,height:bottom-top})});
  const canvas={...element(100,100,300,250),offsetWidth:400};
  const result=measure(canvas,[element(80,100,100,200),element(130,80,170,120),element(250,230,310,260),null]);
  assert.deepEqual(rect(result),[{x:60,y:0,w:80,h:40},{x:300,y:260,w:100,h:40}]);
});

test('published navigation uses path fallback for blank labels',()=>{
  const start=canvasSource.indexOf('function renderRotapfelNavigation(');
  const end=canvasSource.indexOf('class RotapfelCanvasCard',start);
  const node=()=>({dataset:{},children:[],toggleAttribute(){},setAttribute(){},append(child){this.children.push(child)},get childElementCount(){return this.children.length}});
  const render=vm.runInNewContext('('+canvasSource.slice(start,end).trim()+')',{URL,location:{href:'https://example.test/dashboard/a'},document:{createElement:node},styleRotapfelTabs:()=>{}});
  const nav=render({kiosk:true,navigation:'bar',navigationPosition:'right',path:'a',tabs:[{path:'a',label:'  '},{path:'b',label:'Kitchen'}]},{preview:true});
  assert.equal(nav.dataset.position,'right');
  assert.equal(nav.children[0].textContent,'a');
  assert.equal(nav.children[1].textContent,'Kitchen');
});

test('interactive displacement repeatedly permits locked individual cards without clearing flags',()=>{
  const g=fixture().manager;
  const card={position:{editorLocked:true,manualPosition:true,manualSize:true,x:0,w:100}};
  for(let i=0;i<3;i++){assert.equal(g.canAutomaticallyMoveBlocker(card,true),true);card.position.x+=100;}
  assert.equal(card.position.editorLocked,true);
  assert.equal(card.position.manualPosition,true);
  assert.equal(card.position.manualSize,true);

});

test('direct tab destination is created without mutating empty tab before transfer',()=>{
  const manager=new TransferManager();manager.t=(_de,en)=>en;manager.uid=()=> 'new';
  const tab={id:'empty',rooms:[]},card={id:'a',position:{x:20,y:30,w:100,h:80}},from={cards:[card]};
  const room=manager.transferDestination(tab,'empty-direct');
  assert.equal(tab.rooms.length,0);
  assert.equal(manager.transferDestination(tab,'invalid'),null);
  assert.equal(manager.transferCard(from,room,card,'move'),card);
  tab.rooms.push(room);
  assert.equal(tab.rooms[0].cards[0],card);
  assert.equal(manager.transferDestination(tab,'empty-direct'),room);
});
test('position update moves legacy protected card and removes obsolete flags',()=>{
  const start=source.indexOf('const update=(c,q,positionOnly=false)');
  const end=source.indexOf('// Apply a batch resize',start);
  const card={id:'a',position:{x:0,y:0,w:100,h:80,editorLocked:true,manualPosition:true,manualSize:true}};
  const positions=new Map([['a',{x:0,y:0,w:100,h:80}]]);
  const update=vm.runInNewContext('(function(){'+source.slice(start,end)+'return update;}).call(manager)',{manager:{minimumFrameHeight:v=>Math.max(60,v)},positions,draggedCardFrames:new Map(),applyingLayoutBatch:false,clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),width:1000,height:500,dynamicHeight:false,clearsNavigation:()=>true,tileFor:()=>null,updateSelectionFrame(){},refreshCanvasHeight(){},fitPositionCards(){},scheduleFit(){},active:null});
  for(const x of [100,200,300])update(card,{x,y:0,w:200,h:200},true);
  assert.deepEqual(rect(card.position),{x:300,y:0,w:100,h:80});
  for(const key of ['editorLocked','manualSize','manualPosition','positionLocked','sizeLocked'])assert.equal(key in card.position,false);
});
test('automatic arrangement ignores legacy locks',()=>{
  const start=source.indexOf('const planAutoLayout=');
  const end=source.indexOf('const applyAutoLayout=',start);
  const a={id:'a',position:{editorLocked:true}},b={id:'b',position:{}};
  const positions=new Map([['a',{x:12,y:12,w:100,h:80}],['b',{x:200,y:12,w:100,h:80}]]);
  const manager=fixture().manager;manager.cardKind=()=> 'test';
  const plan=vm.runInNewContext('(function(){'+source.slice(start,end)+'return planAutoLayout()?.proposal;}).call(manager)',{manager,areaFrames:[],cards:[{c:a},{c:b}],positions,width:500,height:300,dynamicHeight:false,gap:8,fixedGap:()=>8,navigationObstacles:()=>[],overlay:{querySelector:()=>({value:'keep'})}});
  assert.ok(plan);assert.equal(plan.has('a'),true);assert.ok(plan.has('b'));
  assert.ok(manager.rectanglesClear(plan.get('a')||positions.get('a'),plan.get('b'),8));
});

test('dashboard export import restores project metadata and rejects legacy canvas',()=>{
  const start=source.indexOf('  dashboardBackupData('),end=source.indexOf('  async importDashboardBackup(',start);
  const Manager=vm.runInNewContext('(class Manager {\n'+source.slice(start,end)+'\n})',{structuredClone});
  const m=new Manager();let id=0;m.uid=()=>String(++id);m.t=(_de,en)=>en;
  const d={name:'Test',profile:'fire_hd',tabs:[{id:'t',rooms:[{id:'r',cards:[{id:'c',groupId:'g',position:{editorLocked:true}}]}]}]};
  const backup=m.dashboardBackupData(d);
  assert.deepEqual(rect(m.dashboardFromExport({rotapfel_project:{schema_version:1,dashboard:backup}})),rect(backup));
  assert.deepEqual(rect(m.dashboardFromExport({format:'rotapfel-dashboard-backup',schema_version:1,dashboard:backup})),rect(backup));
  assert.throws(()=>m.dashboardFromExport({title:'Legacy',views:[{title:'Room',cards:[{type:'custom:rotapfel-canvas-card',rooms:[{id:'r',name:'Room'}],elements:[{room_id:'r',x:10,y:20,w:100,h:80,card:{type:'markdown',content:'Hello'}}]}]}]}));
  assert.throws(()=>m.dashboardFromExport({views:[{cards:[{type:'markdown'}]}]}));
});


test('current dashboard download round trips all project metadata without sharing references',()=>{
  const start=source.indexOf('  dashboardBackupData('),end=source.indexOf('  publicationPath(',start);
  let downloaded;
  const anchor={click(){},remove(){}};
  const Manager=vm.runInNewContext('(class Manager {\n'+source.slice(start,end)+'\n})',{
    structuredClone,Blob,URL:{createObjectURL(blob){downloaded=blob;return 'blob:test';},revokeObjectURL(){}},
    document:{createElement:()=>anchor},setTimeout(){},alert(){}
  });
  const m=new Manager();m.t=(_de,en)=>en;m.shadowRoot={appendChild(){}};
  m.exportDashboard=()=>({yaml:{title:'Test',views:[{title:'EG',cards:[]}]},warnings:[]});
  const d={id:'original',publication:{url_path:'original'},name:'Test',profile:'fire_hd',theme:'dark',
    canvas:{mode:'fixed',width:1920,height:1080,columns:12,gap:8,presentation:{background:{color:'#123456'},navigation:{position:'bottom'}}},
    deviceProfiles:{desktop:{width:1920,height:1080},smartphone:{width:390,height:844}},
    tabs:[{id:'t',name:'EG',navigationLabel:'Home',rooms:[{id:'r',name:'Room',cards:[{id:'c',type:'custom',groupId:'g',custom_config:{type:'markdown',content:'Text: ä\nsecond line'},position:{x:10,y:20,w:100,h:80,editorLocked:true},deviceLayouts:{smartphone:{x:8,y:16,w:200,h:100}},design:{color:'#abcdef'},display:{hidden:false}}]}]},{id:'empty',name:'OG',rooms:[]}]};
  return (async()=>{
    const before=rect(d);m.downloadExport(d);
    assert.match(anchor.download,/\.yaml$/);
    const raw=await downloaded.text();
    assert.match(raw,/^"title": "Test"$/m);
    const payload=JSON.parse(execFileSync('python3',['-c','import sys,json,yaml; print(json.dumps(yaml.safe_load(sys.stdin.read())))'],{input:raw,encoding:'utf8'}));
    const restored=m.dashboardFromExport(payload);
    const {id,publication,...expected}=d;
    assert.deepEqual(rect(restored),rect(expected));
    restored.tabs[0].rooms[0].cards[0].position.x=999;
    assert.deepEqual(d,before);
    assert.equal(restored.id,undefined);assert.equal(restored.publication,undefined);
  })();
});

test('ideal size includes every selected card regardless of legacy attributes',async()=>{
  const start=source.indexOf('const idealSize=async'),end=source.indexOf("overlay.querySelector('#ideal-size-selected').onclick",start);
  const a={id:'a',position:{manualSize:true}},b={id:'b',position:{}};
  const positions=new Map([['a',{x:0,y:0,w:100,h:80}],['b',{x:150,y:0,w:100,h:80}]]);
  const changed=[],result={};
  const manager={t:(_de,en)=>en,availableCardWidth:w=>w-24,rectanglesOverlap:fixture().manager.rectanglesOverlap,idealCardDimensions:()=>({w:120,h:90})};
  const run=vm.runInNewContext('(function(){'+source.slice(start,end)+'return idealSize;}).call(manager)',{manager,positions,cards:[{c:a},{c:b}],selectedIds:new Set(['a','b']),width:500,height:500,dynamicHeight:false,overlay:{isConnected:true,querySelector:()=>result},tab:{},update:c=>changed.push(c.id),rememberChange(){},syncSelection(){},scheduleFit(){},fitPositionCards(){},requestAnimationFrame:fn=>fn()});
  await run(true);assert.deepEqual(changed,['a','b']);assert.equal(a.position.manualSize,true);
});
const fitResizeSource=source.slice(source.indexOf('    const fitResize='),source.indexOf('    const applyMemberResize='));
assert.ok(fitResizeSource.includes('const fitResize='));
const manualPushSource=fitResizeSource+source.slice(
  source.indexOf('    const solveManualPush='),
  source.indexOf('    const frameOptions=')
);

test('block drag pushes neighbors atomically and preserves relative offsets',()=>{
  const startIndex=source.indexOf('        {\n          const resizing=!!start.resizeAxis;'),endIndex=source.indexOf('        });const finishResize',startIndex);
  assert.ok(startIndex>=0&&endIndex>startIndex);
  const manager=fixture().manager;manager.editingProfiles=()=>({fire_hd:{fixed:true}});
  const a={id:'a'},b={id:'b'},c={id:'c',position:{manualPosition:true}};
  const positions=new Map([['a',{x:0,y:0,w:80,h:80}],['b',{x:0,y:100,w:80,h:80}],['c',{x:100,y:0,w:80,h:80}]]);
  const base=new Map(positions),start={c:a,q:base.get('a'),groupStart:new Map([['a',base.get('a')],['b',base.get('b')]]),pushBase:base};
  const run=vm.runInNewContext('(function(){'+manualPushSource+source.slice(startIndex,endIndex)+'}).bind(manager)',{manager,start,q:{x:100,y:0,w:80,h:80},positions,cards:[{c:a},{c:b},{c}],width:400,height:300,clearsNavigation:()=>true,clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),fixedGap:()=>8,overlay:{querySelector:()=>({checked:true})},areaFrames:[],resizeStatus:{replaceChildren(){}},rememberChange(){},update:(card,q)=>positions.set(card.id,q)});
  run();assert.equal(positions.get('a').x,100);assert.equal(positions.get('b').x,100);assert.equal(positions.get('b').y,100);assert.equal(manager.rectanglesOverlap(positions.get('a'),positions.get('c'),0),false);assert.equal(c.position.manualPosition,true);
});

test('selection toggles individual cards and never retains a deselected active card',()=>{
  const start=source.indexOf('    const selectCard=(id,ev)=>'),end=source.indexOf('    // Normalize the entire stack',start);
  const cards=['a','b','c'].map(id=>({c:{id,position:{}}}));
  const selectedIds=new Set(),select={value:''},positions=new Map(cards.map(({c})=>[c.id,{x:0,y:0,w:100,h:80}]));
  const fields=new Map();
  const overlay={querySelector:k=>{if(!fields.has(k))fields.set(k,{});return fields.get(k);}};
  const api=vm.runInNewContext('(function(){let active,mobileMultiSelect=false;'+source.slice(start,end)+'return {selectCard,active:()=>active?.id};})()',{cards,cardsById:new Map(cards.map(({c})=>[c.id,c])),selection:{},selectedIds,select,positions,overlay,syncSelection(){}});
  for(let i=0;i<10;i++){
    api.selectCard('a');
    api.selectCard('b',{metaKey:true});
    api.selectCard('a',{ctrlKey:true});
    assert.deepEqual([...selectedIds],['b']);
    api.selectCard('b',{ctrlKey:true});
    assert.equal(api.active(),undefined);
    assert.equal(select.value,'');
    assert.equal(selectedIds.size,0);
  }
  api.selectCard('a');api.selectCard('b',{metaKey:true});assert.deepEqual([...selectedIds],['a','b']);
  api.selectCard('b',{metaKey:true});assert.equal(api.active(),'a');assert.equal(select.value,'a');
  api.selectCard('a',{ctrlKey:true});assert.equal(selectedIds.size,0);assert.equal(api.active(),undefined);
  api.selectCard('a');api.selectCard('c',{shiftKey:true});assert.deepEqual([...selectedIds],['a','b','c']);
  api.selectCard('b');assert.deepEqual([...selectedIds],['b']);assert.equal(api.active(),'b');
});

 test('automatic packing uses free space around navigation on all four edges',()=>{
 const start=source.indexOf('const planAutoLayout='),end=source.indexOf('const applyAutoLayout=',start);
 const manager=fixture().manager;manager.cardKind=()=> 'test';
 for(const obstacle of [{x:100,y:0,w:100,h:40},{x:100,y:260,w:100,h:40},{x:0,y:0,w:40,h:100},{x:260,y:0,w:40,h:100}]){
 const cards=Array.from({length:4},(_,i)=>({c:{id:String(i),position:{editorLocked:true}}}));
 const positions=new Map(cards.map(({c})=>[c.id,{x:0,y:0,w:80,h:80}]));
 const plan=vm.runInNewContext('(function(){'+source.slice(start,end)+'return planAutoLayout()?.proposal;}).call(manager)',{manager,areaFrames:[],cards,positions,width:300,height:300,dynamicHeight:false,gap:8,fixedGap:()=>8,navigationObstacles:()=>[obstacle],overlay:{querySelector:()=>({value:'keep'})}});
 assert.ok(plan);assert.equal(plan.size,4);const values=[...plan.values()];
 for(const [i,q] of values.entries()){assert.equal(q.w,80);assert.equal(q.h,80);assert.ok(q.x>=0&&q.y>=0&&q.x+q.w<=300&&q.y+q.h<=300);assert.ok(manager.rectanglesClear(q,obstacle,8));for(const other of values.slice(i+1))assert.ok(manager.rectanglesClear(q,other,8));}
 }
 });

test('insertion avoids navigation on each edge without moving existing cards',()=>{
 for(const nav of [{x:120,y:0,w:160,h:50},{x:120,y:250,w:160,h:50},{x:0,y:0,w:60,h:150},{x:340,y:0,w:60,h:150}]){
 const card={position:{x:150,y:100,w:100,h:80,manualPosition:true}};const f=fixture([card]);const before=rect(card);f.manager.measurePlacementNavigation=()=>[nav];
 const plan=f.plan();assert.ok(plan);assert.ok(f.manager.rectanglesClear(plan.position,nav,8));assert.equal(plan.moves.length,0);assert.deepEqual(card,before);assert.equal(f.plan({x:nav.x,y:nav.y}),null);
 }
});
test('transfer destination planning supports empty tabs and rejects full navigation obstacle',()=>{
 const f=fixture();const target={id:'target',rooms:[]},room={id:'target-direct',cards:[]};f.manager.measurePlacementNavigation=()=>[{x:0,y:0,w:400,h:300}];
 assert.equal(f.manager.planCardPlacement(room,{},null,null,target),null);assert.equal(target.rooms.length,0);f.manager.measurePlacementNavigation=()=>[];assert.ok(f.manager.planCardPlacement(room,{},null,null,target));assert.equal(room.cards.length,0);
});

test('selected arrangement leaves unselected cards and partial groups stationary',()=>{
 const start=source.indexOf('const planAutoLayout='),end=source.indexOf('const applyAutoLayout=',start);
 const manager=fixture().manager;manager.cardKind=()=> 'test';
 const cards=[{c:{id:'a'}},{c:{id:'b'}},{c:{id:'c',groupId:'g'}},{c:{id:'d',groupId:'g'}}];
 const positions=new Map(cards.map(({c},i)=>[c.id,{x:i*90,y:0,w:80,h:80}]));
 const plan=vm.runInNewContext('(function(){'+source.slice(start,end)+'return planAutoLayout(new Set(["a","c"]))?.proposal;}).call(manager)',{manager,areaFrames:[],cards,positions,width:500,height:300,dynamicHeight:false,gap:8,fixedGap:()=>8,navigationObstacles:()=>[],overlay:{querySelector:()=>({value:'keep'})}});
 assert.ok(plan);assert.deepEqual([...plan.keys()],['a']);for(const id of ['b','c','d'])assert.ok(manager.rectanglesClear(plan.get('a'),positions.get(id),8));
});

const arrangementStart=source.indexOf('  planCardAlignment(');
const arrangementEnd=source.indexOf('  openPositionEditor(',arrangementStart);
const Arrangement=vm.runInNewContext('(class {'+source.slice(arrangementStart,arrangementEnd)+'})');

test('alignment keeps the reference and rounds the other card once in all six directions',()=>{
  const planner=new Arrangement();
  const start=new Map([['a',{x:100,y:100,w:101,h:81}],['b',{x:250,y:200,w:60,h:40}]]);
  for(const [mode,axis,value] of [['left','x',100],['right','x',141],['hcenter','x',121],['top','y',100],['bottom','y',141],['vcenter','y',121]]){
    const result=planner.planCardAlignment(start,'a',mode);
    assert.equal(result.get('b')[axis],value);
    assert.deepEqual(result.get('a'),start.get('a'));
    assert.deepEqual(rect([...planner.planCardAlignment(result,'a',mode)]),rect([...result]));
  }
});

test('fixed horizontal and vertical gaps stay exact for mixed sizes, with no drift',()=>{
  const planner=new Arrangement();
  const start=new Map([['a',{x:30,y:40,w:101,h:81}],['b',{x:190,y:180,w:60,h:40}],['c',{x:290,y:270,w:77,h:53}]]);
  for(const [axis,size,cross] of [['x','w','y'],['y','h','x']])for(const gap of [0,8,20]){
    const run=positions=>planner.planCardDistribution(positions,'a',axis,gap,'center',500,500,[]);
    const result=run(start);
    const [a,b,c]=[...result.values()];
    assert.equal(b[axis]-(a[axis]+a[size]),gap);
    assert.equal(c[axis]-(b[axis]+b[size]),gap);
    assert.equal(b[cross]-a[cross],21);
    for(const [id,q] of result)assert.deepEqual([q.w,q.h],[start.get(id).w,start.get(id).h]);
    for(let i=0;i<8;i++)assert.deepEqual(rect([...run(result)]),rect([...result]));
  }
});

test('distribution searches exact obstacle edges and rejects a fully blocked canvas',()=>{
  const planner=new Arrangement(),geometry=fixture().manager;
  const start=new Map([['a',{x:4,y:1,w:4,h:3}],['b',{x:11,y:1,w:3,h:2}]]);
  const blockers=[{x:0,y:0,w:3,h:8},{x:10,y:0,w:7,h:4}];
  const result=planner.planCardDistribution(start,'a','x',1,'start',17,8,blockers);
  assert.deepEqual(rect([...result.values()]),[{x:4,y:4,w:4,h:3},{x:9,y:4,w:3,h:2}]);
  for(const q of result.values())assert.ok(blockers.every(obstacle=>geometry.rectanglesClear(q,obstacle,0)));
  assert.equal(planner.planCardDistribution(start,'a','x',1,'start',17,8,[{x:0,y:0,w:17,h:8}]),null);
  assert.deepEqual(start.get('a'),{x:4,y:1,w:4,h:3});
});

test('wrapped and evenly spread distribution are repeatable',()=>{
  const planner=new Arrangement();
  const positions=new Map([['a',{x:130,y:30,w:101,h:81}],['b',{x:30,y:40,w:60,h:40}],['c',{x:290,y:270,w:77,h:53}]]);
  for(const [width,even] of [[170,false],[501,true]]){
    const run=input=>planner.planCardDistribution(input,'a','x',8,'start',width,500,[],even);
    const result=run(positions);
    assert.ok(result);
    assert.deepEqual(rect([...run(result)]),rect([...result]));
    if(even)assert.deepEqual([...result.values()].map(q=>q.x),[12,192,412]);
  }
});
test('ideal size at 402px reduces both axes proportionally',()=>{
  const start=source.indexOf('  idealCardDimensions('),end=source.indexOf('  autoFitExternalFrames(',start);
  const Manager=vm.runInNewContext('(class {'+source.slice(start,end)+'})');
  const sizing=Object.assign(new Manager(),{availableCardWidth:w=>w-24,minimumFrameHeight:h=>Math.max(60,h)});
  const card={type:'custom',title:'Native or external card'};
  assert.deepEqual(rect(sizing.idealCardDimensions(card,402,{w:500,h:250})),{w:378,h:191});
  assert.deepEqual(rect(sizing.idealCardDimensions(card,1024,{w:500,h:250})),{w:504,h:254});
});

test('functional cards use identical fallback size regardless of type',()=>{
 const start=source.indexOf('  idealCardDimensions('),end=source.indexOf('  autoFitExternalFrames(',start);
 const Manager=vm.runInNewContext('(class {'+source.slice(start,end)+'})');const m=new Manager();
 Object.assign(m,{availableCardWidth:w=>w,minimumFrameHeight:h=>h});
 const a=m.idealCardDimensions({type:'custom',custom_config:{type:'light'}},400);
 const b=m.idealCardDimensions({type:'custom',custom_config:{type:'custom:example-card'}},400);
 assert.deepEqual(rect(a),rect(b));assert.equal(a.w,320);assert.equal(a.h,100);
});

test('automatic arrangement rejects overlap before changing any card',()=>{
 const start=source.indexOf('const applyAutoLayout='),end=source.indexOf('// Store editor preferences',start);
 const cards=['a','b'].map(id=>({c:{id}})),positions=new Map([['a',{x:0,y:0,w:80,h:80}],['b',{x:100,y:0,w:80,h:80}]]);
 const manager=fixture().manager;
 const pendingFrameFits=new Map(cards.map(({c})=>[c.id,{}]));
 manager._insertedCardFits=new WeakMap(cards.map(({c})=>[c,{}]));
 let history=0;
 const apply=vm.runInNewContext('(function(){let applyingLayoutBatch=false;'+source.slice(start,end)+'return applyAutoLayout;}).call(manager)',{manager,cards,positions,pendingFrameFits,width:400,height:300,dynamicHeight:false,clearsNavigation:q=>q.x!==300,update:(c,q)=>positions.set(c.id,q),refreshCanvasHeight(){},fitPositionCards(){},active:null,choose(){},scheduleFit(){},rememberChange(){history++;}});
 assert.equal(apply(new Map([['a',{x:110,y:0,w:80,h:80}]])),false);assert.equal(positions.get('a').x,0);
 for(const x of [300,330])assert.equal(apply(new Map([['a',{x,y:0,w:80,h:80}]])),false);
 assert.equal(history,0);
 assert.equal(pendingFrameFits.size,2);
 assert.equal(apply(new Map([['a',{x:200,y:0,w:80,h:80}]])),true);assert.equal(positions.get('a').x,200);
 assert.equal(pendingFrameFits.size,0);
 assert.ok(cards.every(({c})=>!manager._insertedCardFits.has(c)));
 assert.equal(apply(new Map([['a',{x:200,y:0,w:80,h:80}]])),true);assert.equal(history,1);
});
test('iPhone supports explicit multi-selection and deselection',()=>{
 const start=source.indexOf('const selectCard=(id,ev)=>'),end=source.indexOf('const choose=id=>',start);
 const cards=['a','b'].map(id=>({c:{id}})),selectedIds=new Set();
 const run=vm.runInNewContext('(function(){let mobileMultiSelect=true;'+source.slice(start,end)+'return selectCard;}).call(manager)',{manager:{_deviceLayoutProfile:'iphone'},cards,cardsById:new Map(cards.map(({c})=>[c.id,c])),selection:{},selectedIds,choose(){}});
 run('a');run('b',{ctrlKey:true});assert.deepEqual([...selectedIds],['a','b']);run('a',{ctrlKey:true});assert.deepEqual([...selectedIds],['b']);run('a');assert.deepEqual([...selectedIds],['a']);
});

test('manual resize pushes neighboring card without resizing it',()=>{
 const begin=source.indexOf('        {\n          const resizing=!!start.resizeAxis;'),end=source.indexOf('        });const finishResize',begin);
 assert.ok(begin>=0&&end>begin);
 const manager=fixture().manager;manager.editingProfiles=()=>({fire_hd:{fixed:true}});
 const a={id:'a'},b={id:'b'},positions=new Map([['a',{x:0,y:0,w:80,h:80}],['b',{x:100,y:0,w:80,h:80}]]),base=new Map(positions);
 const start={c:a,q:base.get('a'),resizeAxis:'x',groupStart:new Map([['a',base.get('a')]]),pushBase:base};
 vm.runInNewContext('(function(){'+manualPushSource+source.slice(begin,end)+'}).call(manager)',{manager,start,q:{x:0,y:0,w:150,h:80},positions,cards:[{c:a},{c:b}],width:400,height:300,clearsNavigation:()=>true,clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),fixedGap:()=>8,overlay:{querySelector:()=>({checked:true})},areaFrames:[],resizeStatus:{replaceChildren(){}},rememberChange(){},update:(card,q)=>positions.set(card.id,q)});
 assert.equal(positions.get('a').w,150);assert.equal(positions.get('b').w,80);assert.equal(positions.get('b').h,80);assert.equal(manager.rectanglesOverlap(positions.get('a'),positions.get('b'),0),false);
});

 test('measured external frame fits both axes without moving neighbors',()=>{
 const start=source.indexOf('  autoFitExternalFrames('),end=source.indexOf('  renderCanvasTile(',start);
 const manager=fixture().manager;
 const Fit=vm.runInNewContext('(class Fit { '+source.slice(start,end)+' })');
 const card={id:'a',type:'custom',variant:'ha-native',custom_config:{type:'thermostat'}};
 const positions=new Map([['a',{x:0,y:0,w:350,h:200}],['b',{x:350,y:0,w:100,h:100}]]);
 const slot={dataset:{fitWidth:'400',fitHeight:'300',fitScale:'0.5'}};
 const tile={dataset:{id:'a'},offsetWidth:350,clientWidth:348,offsetHeight:200,clientHeight:198,querySelector:()=>slot};
 const ctx=Object.assign(new Fit(),{effectiveCanvas:()=>({width:500,height:400}),minimumFrameHeight:v=>Math.max(60,v),editingProfiles:()=>({fire_hd:{fixed:true}}),rectanglesOverlap:manager.rectanglesOverlap.bind(manager)});
 const count=ctx.autoFitExternalFrames({rooms:[{cards:[card]}]},{querySelectorAll:()=>[tile]},positions,(c,q)=>positions.set(c.id,q));
 assert.equal(count,1);assert.deepEqual(rect(positions.get('a')),{x:0,y:0,w:204,h:154});assert.deepEqual(rect(positions.get('b')),{x:350,y:0,w:100,h:100});
 });

test('position selection survives reopening, prunes removed IDs and never leaks rooms',()=>{
  const start=source.indexOf('  positionSelectionFor(');
  const end=source.indexOf('  openPositionEditor(',start);
  const Manager=vm.runInNewContext('(class {'+source.slice(start,end)+'})');
  const manager=new Manager();
  const tab={id:'tab'},room={cards:[{id:'a'},{id:'b'},{id:'c'}]};
  const selection=manager.positionSelectionFor(tab,room);
  assert.deepEqual([...selection.ids],['a']);
  selection.ids.add('c');
  selection.ids.add('b');
  selection.activeId='a';
  assert.equal(manager.positionSelectionFor(tab,room),selection);
  room.cards.shift();
  manager.positionSelectionFor(tab,room);
  assert.deepEqual([...selection.ids],['c','b']);
  assert.equal(selection.activeId,'b');
  assert.equal(selection.anchor,'b');
  room.cards.length=0;
  manager.positionSelectionFor(tab,room);
  assert.deepEqual([...selection.ids],[]);
  assert.equal(selection.activeId,undefined);
  assert.equal(selection.anchor,undefined);
  assert.deepEqual([...manager.positionSelectionFor(tab,{cards:[{id:'other'}]}).ids],['other']);
});

test('late insertion fit preserves manual edits and blocked neighbors',()=>{
  const start=source.indexOf('  queueInsertedCardFit('),end=source.indexOf('  watchCanvasPreview(',start);
  const Manager=vm.runInNewContext('(class {'+source.slice(start,end)+'})');
  const card={id:'new',type:'custom',position:{x:8,y:8,w:320,h:100}};
  const obstacle={id:'other',position:{x:8,y:125,w:320,h:100}};
  const room={cards:[card,obstacle]},tab={id:'tab',rooms:[room]};
  let attempts=0;
  const manager=Object.assign(new Manager(),{
    layout:[tab],tabId:'tab',_deviceLayoutProfile:'iphone',
    effectiveCanvas:()=>({width:402,height:874,gap:8}),
    insertionGap:()=>8,availableCardWidth:()=>378,
    idealCardDimensions:()=>({w:378,h:191}),
    cardPositions:()=>room.cards.map(c=>({c,...c.position})),
    planNewCard:(room,card,natural,target,relocate)=>{
      attempts++;
      assert.equal(relocate,false);
      return null;
    },
  });
  const slot={dataset:{externalCard:'new'}};
  const apply=()=>{assert.fail('Must preserve the current position');};
  manager.queueInsertedCardFit(tab,room,card);
  manager.fitInsertedCard(slot,{width:500,height:250},apply);
  assert.deepEqual(card.position,{x:8,y:8,w:320,h:100});
  room.cards.pop();
  manager.queueInsertedCardFit(tab,room,card);
  card.position={...card.position,h:110};
  manager.fitInsertedCard(slot,{width:500,height:250},apply);
  assert.equal(card.position.h,110);
  assert.equal(attempts,1);
});

test('ideal insertion skips small openings and treats locked cards as stationary',()=>{
  for(const configuredGap of [0,8,20]){
    const blocker={id:'blocker',position:{x:0,y:140,w:400,h:60,positionLocked:true}};
    const {manager,room,tab}=fixture([blocker],configuredGap,400,470);
    const before=rect(blocker.position);
    const card={id:'new'};
    const plan=manager.planCardPlacement(room,card,{w:350,h:160},null,tab,{expandable:false});
    assert.deepEqual(rect(plan.position),{x:configuredGap,y:200+configuredGap,w:350,h:160});
    assert.deepEqual(blocker.position,before);
  }
});

test('bounded insertion rejects ideal height while an expandable profile finds room below',()=>{
  for(const [width,height] of [[1600,900],[1000,600],[402,874]]){
    const blocker={id:'blocker',position:{x:8,y:8,w:width-16,h:height-16}};
    const {manager,room,tab}=fixture([blocker],8,width,height);
    const size={w:width-24,h:height};
    assert.equal(manager.planCardPlacement(room,{},size,null,tab,{expandable:false}),null);
    const plan=manager.planCardPlacement(room,{},size,null,tab,{expandable:true});
    assert.deepEqual(rect(plan.position),{x:8,y:height,w:width-24,h:height});
    assert.ok(plan.height>=height*2+8);
  }
});

function arrange(units,obstacles,width,height,spacing,expandable=false){
  const manager=new Geometry();
  return manager.packCardArrangement(units,obstacles,width,height,spacing,expandable);
}
function verifyArrangement(placements,units,obstacles,width,height,gap){
  assert.ok(placements);
  const pending=new Set(units);
  const occupied=[...obstacles];
  const geometry=new Geometry();
  for(const {block,x,y} of placements){
    assert.ok(pending.delete(block),'Every input block is placed once, at its original size');
    assert.ok(Number.isInteger(x)&&Number.isInteger(y));
    assert.ok(x>=0&&y>=0&&x+block.w<=width&&y+block.h<=height);
    assert.ok(occupied.every(r=>geometry.rectanglesClear({x,y,w:block.w,h:block.h},r,gap)));
    occupied.push({x,y,w:block.w,h:block.h});
  }
  assert.equal(pending.size,0);
}
test('automatic arrangement revisits early placements when they fragment a bounded canvas',()=>{
  const units=[[170,210],[140,190],[330,70],[160,60]].map(([w,h])=>({w,h}));
  const result=arrange(units,[],480,300,8);
  verifyArrangement(result,units,[],480,300,8);
  assert.deepEqual(result,arrange(units,[],480,300,8));
});
test('automatic arrangement honors 0/8/20px, fractional navigation edges and stationary cards',()=>{
  const units=[{w:160,h:70},{w:160,h:70},{w:90,h:160}];
  const rects=[{x:0,y:0,w:41.25,h:300},{x:439.25,y:0,w:31,h:300},
    {x:0,y:0,w:480,h:29.25},{x:0,y:270.25,w:480,h:29}];
  const stationary={x:170,y:100,w:80,h:80};
  for(const gap of [0,8,20])for(const nav of rects){
    const obstacles=[nav,stationary];
    const before=rect(obstacles);
    verifyArrangement(arrange(units,obstacles,480,300,gap),units,obstacles,480,300,gap);
    assert.deepEqual(obstacles,before);
  }
});
test('automatic arrangement is atomic when bounded space is insufficient and keeps dynamic height',()=>{
  const units=[{w:380,h:200},{w:380,h:200}];
  const before=rect(units);
  assert.equal(arrange(units,[],402,300,8),null);
  const placements=arrange(units,[],402,300,8,true);
  verifyArrangement(placements,units,[],402,Infinity,8);
  assert.ok(placements.some(({y,block})=>y+block.h>300));
  assert.deepEqual(units,before);
});

test('delayed insertion ignores historical position and editor locks',()=>{
  const start=source.indexOf('  queueInsertedCardFit('),end=source.indexOf('  watchCanvasPreview(',start);
  const Manager=vm.runInNewContext('(class {'+source.slice(start,end)+'})');
  const original={x:8,y:8,w:320,h:100,positionLocked:true,editorLocked:true};
  const card={id:'new',type:'custom',position:original,custom_config:{editorLocked:true}};
  const room={cards:[card]},tab={id:'tab',rooms:[room]};
  const position={x:8,y:240,w:378,h:191};
  const manager=Object.assign(new Manager(),{
    layout:[tab],tabId:'tab',_deviceLayoutProfile:'iphone',
    planNewCard:(room,card,natural,target,relocate)=>{
      assert.equal(target,original);
      assert.equal(relocate,true);
      return {position};
    }
  });
  manager.queueInsertedCardFit(tab,room,card,true);
  assert.equal(manager.fitInsertedCard({dataset:{externalCard:'new'}},{width:500,height:250},(item,q)=>{
    assert.equal(item,card);
    assert.equal(q,position);
    item.position=q;
    return true;
  }),true);
  assert.deepEqual(card.custom_config,{editorLocked:true});
});

test('layout miniatures reuse saved geometry, include inactive rooms and never render live cards',()=>{
  const start=source.indexOf('  layoutMiniaturesKey('),end=source.indexOf('  renderCanvasPreview(',start);
  const values=new Map();
  const localStorage={getItem:key=>values.get(key)};
  const Manager=vm.runInNewContext('(class {'+source.slice(start,end)+'})',{localStorage});
  const f=fixture([],8,402,874);
  const below={id:'late',title:'<Late card>',position:{x:0,y:920,w:200,h:100}};
  const tab={id:'t',name:'Tab',rooms:[{id:'t-direct',cards:[]},{id:'real',name:'Room',cards:[below]}]};
  const manager=Object.assign(new Manager(),{
    editing:'test',layout:[tab,{id:'empty',name:'Empty tab',rooms:[]}],effectiveCanvas:()=>f.cv,
    design:f.manager.design,cardPositions:f.manager.cardPositions,expandableInsertionCanvas:()=>true,
    esc:value=>String(value).replaceAll('<','&lt;').replaceAll('>','&gt;'),t:(de,en)=>en
  });
  assert.equal(manager.renderLayoutMiniatures(),'');
  values.set(manager.layoutMiniaturesKey(),'true');
  const output=manager.renderLayoutMiniatures();
  assert.match(output,/data-miniature-tab="empty"/);
  assert.match(output,/data-miniature-room="t-direct"/);
  assert.match(output,/aspect-ratio:402\/1036/);
  assert.match(output,/&lt;Late card&gt;/);
  assert.match(output,new RegExp('top:'+100*920/1036+'%'));
  assert.deepEqual(below.position,{x:0,y:920,w:200,h:100});
});

test('original editor updates preserve omitted nested fields and apply explicit values',()=>{
  const start=source.indexOf('  preserveEditorFields('),end=source.indexOf('  async configureNativeCard(',start);
  const Manager=vm.runInNewContext('(class {'+source.slice(start,end)+'})');
  const manager=new Manager();
  const before={type:'custom:fixture',settings:{unknown:false,threshold:1},opaque:['x',null],title:'old'};
  const update={settings:{threshold:0},title:null,values:[]};
  assert.deepEqual(rect(manager.preserveEditorFields(before,update)),{
    type:'custom:fixture',settings:{unknown:false,threshold:0},opaque:['x',null],title:null,values:[]
  });
  assert.deepEqual(before.settings,{unknown:false,threshold:1});
  assert.deepEqual(rect(manager.preserveEditorFields({list:[1,2]},{list:[3]})),{list:[3]});
});

test('native publication deletion stops on missing identity or mismatched marker', async()=>{
  const start=source.indexOf('  async findPublication(');
  const end=source.indexOf('  async deleteManagedDashboard(',start);
  assert.ok(start>=0&&end>start);
  const Manager=vm.runInNewContext('(class {\n'+source.slice(start,end)+'\n})');
  const manager=new Manager();
  manager.t=(de,en)=>en;
  const publication={url_path:'rotapfel-fixture',dashboard_id:'expected',owner_key:'known'};
  for(const [target,config,expected] of [
    [null,null,false],
    [{url_path:publication.url_path,id:'different'},null,/verify/],
    [{url_path:publication.url_path,id:'expected'},{rotapfel_publication_id:'different'},/identifier/],
  ]){
    const calls=[];
    manager._hass={callWS:async request=>{
      calls.push(request.type);
      return request.type==='lovelace/dashboards/list'?(target?[target]:[]):config;
    }};
    if(expected)await assert.rejects(manager.deletePublishedDashboard(publication),expected);
    else assert.equal(await manager.deletePublishedDashboard(publication),false);
    assert.ok(!calls.includes('lovelace/dashboards/delete'));
  }
});

test('new publication requires an empty configuration and the just-created native identity',async()=>{
  const start=source.indexOf('  async findPublication(');
  const end=source.indexOf('  async deleteManagedDashboard(',start);
  const Manager=vm.runInNewContext('(class {\n'+source.slice(start,end)+'\n})');
  const manager=new Manager();
  manager.t=(de,en)=>en;
  const publication={url_path:'rotapfel-fixture',dashboard_id:'created'};
  for(const [config,listed,failure] of [
    [{views:[]},'created',/not empty/],
    [null,'different',/identity/],
    [null,'created',null],
  ]){
    manager._hass={callWS:async request=>{
      if(request.type==='lovelace/dashboards/list')return [{url_path:publication.url_path,id:listed}];
      if(config)return config;
      throw {code:'config_not_found'};
    }};
    if(failure)await assert.rejects(manager.verifyNewPublication(publication),failure);
    else await manager.verifyNewPublication(publication);
  }
});

test('native publishing mode changes require verified ownership and deliberate widening', async()=>{
  const start=source.indexOf('  async runPublicationAction(');
  const end=source.indexOf('  async closeLayoutEditor(',start);
  assert.ok(start>=0&&end>start);
  let approve;
  const Manager=vm.runInNewContext('(class {\n'+source.slice(start,end)+'\n})',{confirm:()=>approve});
  const path='rotapfel-fixture';
  const publication={url_path:path,dashboard_id:'native',owner_key:'known'};
  const draft={name:'Fixture',publication};
  for(const [initial,mode,confirmWiden,stale,expectMutation] of [
    [false,'admin',false,false,true],
    [true,'users',false,false,false],
    [true,'users',true,false,true],
    [true,'users',true,true,false],
  ]){
    const manager=new Manager();
    manager.t=(de,en)=>en;
    approve=confirmWiden;
    const calls=[];
    let lookups=0;
    manager.choosePublicationAccess=async()=>mode;
    manager.findPublication=async()=>({id:'native',url_path:path,require_admin:stale&&lookups++>0?!initial:initial});
    manager.verifyPublication=async()=>({rotapfel_publication_id:'known',views:[]});
    manager.withPublicationLease=async(_draft,operation)=>operation(
      async(action,data)=>{calls.push([action,data]);return {dashboards:[draft]};},
      async()=>{calls.push(['checkpoint']);},
    );
    manager._hass={callWS:async request=>calls.push([request.type,request])};
    const action=manager.runPublicationAction(draft,'access',path,publication);
    if(stale)await assert.rejects(action,/changed/);
    else assert.equal(await action,expectMutation);
    const native=calls.find(([type])=>type==='lovelace/dashboards/update');
    assert.equal(Boolean(native),expectMutation);
    if(expectMutation){
      assert.deepEqual(rect(native[1]),{type:'lovelace/dashboards/update',dashboard_id:'native',
        require_admin:mode==='admin',show_in_sidebar:true});
      assert.deepEqual(calls.map(([type])=>type),['checkpoint','lovelace/dashboards/update','publication']);
    }
  }
});

test('imported tab paths and nested navigation are preserved and mapped for publication',()=>{
  const methods=source.slice(source.indexOf('  tabSlug('),source.indexOf('  backgroundFor('))
    +source.slice(source.indexOf('  importedNavigation('),source.indexOf('  async openLovelaceImport('));
  const manager=new (vm.runInNewContext(`(class Manager{${methods}})`))();
  const tabs=[{id:'a',name:'Other'}, {id:'b',name:'Imported',lovelaceImport:{path:'other'}},
    {id:'c',name:'Another',lovelaceImport:{path:'start'}}];
  assert.deepEqual([...manager.tabRoutes(tabs).values()],['other-2','other','start']);
  const config={cards:[{tap_action:{action:'navigate',navigation_path:'/source/other?mode=1#card'}},
    {hold_action:{action:'navigate',navigation_path:'/source/unknown'}},
    {tap_action:{action:'navigate',navigation_path:'/dashboard-outside/other'}}]};
  const copy=structuredClone(config);
  const review=manager.importedNavigation(copy,tabs,'source','rotapfel-copy');
  assert.deepEqual(rect(review),{targets:['/source/other?mode=1#card'],unresolved:['/source/unknown']});
  assert.equal(config.cards[0].tap_action.navigation_path,'/source/other?mode=1#card');
  assert.equal(copy.cards[0].tap_action.navigation_path,'/rotapfel-copy/other?mode=1#card');
  assert.equal(copy.cards[2].tap_action.navigation_path,'/dashboard-outside/other');
  const markdown={type:'markdown',content:'[Open](/source/start?mode=1#card) ![Image](/source/other) [Outside](/other/site)'};
  assert.deepEqual(rect(manager.importedNavigation(markdown,tabs,'source','rotapfel-copy')),
    {targets:['/source/start?mode=1#card'],unresolved:[]});
  assert.equal(markdown.content,'[Open](/rotapfel-copy/start?mode=1#card) ![Image](/source/other) [Outside](/other/site)');

});

test('imported badges and headers publish in a native Sections shell and subview back paths target the copy',()=>{
  const methods=source.slice(source.indexOf('  tabSlug('),source.indexOf('  presentationDialog('))
    +source.slice(source.indexOf('  importedNavigation('),source.indexOf('  async openLovelaceImport('))
    +source.slice(source.indexOf('  exportDashboard('),source.indexOf('  async compareDashboardVersions('));
  const manager=new (vm.runInNewContext(`(class Manager{${methods}})`,{
    structuredClone,rotapfelNavigationRooms:rooms=>rooms,rotapfelFrameFit:()=>null,
  }))();
  manager.supportsLayout=()=>true;
  manager.profilesForLayout=()=>({});
  manager.areaScopes=()=>[];
  manager.design=()=>({width:1,height:120});
  const badge={type:'entity',entity:'sensor.test',tap_action:{action:'navigate',navigation_path:'/source/detail'}};
  const sourceCard={type:'custom:button-card',nested:{unknown:[false,1]}};
  const layout={name:'Imported',layoutProfile:'desktop',tabs:[
    {id:'a',name:'Home',lovelaceImport:{path:'home',source:'source',options:{
      icon:'mdi:home',badges:[badge],header:{card:{type:'markdown',content:'Header'}}}},
    rooms:[{id:'tab',cards:[{type:'custom',custom_config:sourceCard,position:{x:5,y:20,w:200,h:100}}]}]},
    {id:'b',name:'Detail',lovelaceImport:{path:'detail',source:'source',options:{subview:true,back_path:'/source/home'}}},
  ]};
  const [home,detail]=manager.exportDashboard(layout,'rotapfel-copy').yaml.views;
  assert.equal(home.type,'sections');
  assert.equal(home.icon,'mdi:home');
  assert.equal(home.badges[0].tap_action.navigation_path,'/rotapfel-copy/detail');
  assert.equal(home.header.card.content,'Header');
  assert.deepEqual(rect(home.sections[0].cards[0].elements[0].card),sourceCard);
  assert.equal(detail.subview,true);
  assert.equal(detail.cards[0].presentation.backPath,'home');
  assert.deepEqual(rect(detail.cards[0].presentation.tabs.map(tab=>tab.path)),['home']);
  assert.equal(detail.back_path,'/rotapfel-copy/home');
  assert.equal(badge.tap_action.navigation_path,'/source/detail');
});

test('imported display rules deny unmatched users and unknown states',()=>{
  const start=canvasSource.indexOf('function rotapfelCardVisible(');
  const visible=vm.runInNewContext('('+canvasSource.slice(start).trim()+')');
  const rules=[{condition:'user',users:['admin']},{condition:'state',entity:'light.source',state:'on'}];
  assert.equal(visible(rules,{user:{id:'admin'},states:{'light.source':{state:'on'}}}),true);
  assert.equal(visible(rules,{user:{id:'viewer'},states:{'light.source':{state:'on'}}}),false);
  assert.equal(visible(rules,{user:{id:'admin'},states:{'light.source':{state:'off'}}}),false);
  assert.equal(visible(rules,{user:{id:'admin'},states:{}}),false);
  assert.equal(visible([{condition:'unsupported'}],{}),false);
});

test('four imported views rewrite all 16 internal actions and preserve root extensions',()=>{
  const methods=source.slice(source.indexOf('  tabSlug('),source.indexOf('  presentationDialog('))
    +source.slice(source.indexOf('  importedNavigation('),source.indexOf('  async openLovelaceImport('))
    +source.slice(source.indexOf('  exportDashboard('),source.indexOf('  async compareDashboardVersions('));
  const manager=new (vm.runInNewContext(`(class Manager{${methods}})`,{
    structuredClone,rotapfelNavigationRooms:rooms=>rooms,rotapfelFrameFit:()=>null,
  }))();
  manager.supportsLayout=()=>true;
  manager.profilesForLayout=()=>({});
  manager.areaScopes=()=>[];
  manager.design=()=>({width:1,height:120});
  const keys=['start','floor-1','attic','cameras'];
  const extensions={swipe_nav:{enable:true},kiosk_mode:{hide_header:true}};
  const tabs=keys.map((path,i)=>({
    id:'view'+i,name:'Room '+i,lovelaceImport:{path,source:'demo',extensions},
    rooms:[{id:'tab',cards:[{type:'custom',custom_config:{type:'custom:mushroom-chips-card',
      chips:keys.map(key=>({tap_action:{action:'navigate',navigation_path:'/demo/'+key+'?mode=x#part'}})),
      hold_action:{action:'navigate',navigation_path:'/other/start'},
      double_tap_action:{action:'navigate',navigation_path:'/config/dashboard'}
    }}]}]
  }));
  const d={name:'Test',layoutProfile:'iphone',tabs};
  const original=JSON.stringify(d);
  const out=manager.exportDashboard(d,'copy').yaml;
  assert.equal(out.views.length,4);
  for(const view of out.views){
    const card=view.cards[0].elements[0].card;
    assert.equal(card.chips.length,4);
    card.chips.forEach((chip,i)=>assert.equal(chip.tap_action.navigation_path,'/copy/'+out.views[i].path+'?mode=x#part'));
    assert.equal(card.hold_action.navigation_path,'/other/start');
    assert.equal(card.double_tap_action.navigation_path,'/config/dashboard');
  }
  for(const key of Object.keys(extensions))assert.deepEqual(rect(out[key]),extensions[key]);
  assert.equal(JSON.stringify(manager.exportDashboard(d,'copy').yaml),JSON.stringify(out));
  assert.equal(JSON.stringify(d),original);
});

test('2.1.1 ordered phone tracks clear both bars, preserve gaps and reject partial plans',()=>{
  const {manager}=fixture();
  const blocks=Array.from({length:4},(_,i)=>({w:130,h:80,id:i}));
  const bars=[{x:0,y:0,w:390,h:48},{x:0,y:48,w:390,h:32}];
  const pack=(columns,vertical,height=844)=>manager.packCardArrangement(blocks,bars,390,height,8,false,{columns,vertical});
  assert.deepEqual(rect(pack(2,false).map(({x,y})=>[x,y])),[[0,88],[138,88],[0,176],[138,176]]);
  assert.deepEqual(rect(pack(2,true).map(({x,y})=>[x,y])),[[0,88],[0,176],[138,88],[138,176]]);
  assert.equal(pack(1,false,360),null);
  assert.equal(pack(3,false),null);
  assert.deepEqual(blocks.map(b=>b.id),[0,1,2,3]);
});

test('2.1.1 reordered names sharing a slug retain their initial navigation routes',()=>{
  const methods=source.slice(source.indexOf('  tabSlug('),source.indexOf('  backgroundFor('));
  const manager=new (vm.runInNewContext('(class Routes {'+methods+'})'))();
  const tabs=[{name:'Büro',id:'a'},{name:'Buro',id:'b'}];
  const before=Object.fromEntries(manager.tabRoutes(tabs));
  tabs.forEach((tab,i)=>tab.routeRank=i);
  assert.deepEqual(Object.fromEntries(manager.tabRoutes(tabs.reverse())),before);
});

test('FUT08 retains source CSS, unknown options and nested templates across saves and reset',()=>{
  const methods=source.slice(source.indexOf('  cardModResult('),source.indexOf('  mountCardModDesigner('));
  const Designer=vm.runInNewContext('(class Designer { t(de,en){return en;}'+methods+'})',{structuredClone,RotapfelCardValidationError:Error});
  const m=new Designer(), patch={'.':'ha-card {color:red;}'};
  for(const style of ['ha-card {margin:1px}',{'child $':'{{ value }}','other $':{'.':'x'}}]){
    const cfg={type:'button',card_mod:{style,foo:123}},snapshot=structuredClone(cfg);
    const first=m.cardModResult(cfg,null,patch);
    const second=m.cardModResult(first.config,first.source,patch);
    assert.deepEqual(cfg,snapshot);
    assert.deepEqual(first,second);
    assert.deepEqual(m.cardModResult(second.config,second.source,null).config,snapshot);
    second.config.card_mod.style='manual';
    assert.throws(()=>m.cardModResult(second.config,second.source,patch),/conflict/);
  }
  for(const style of ['{{ value }}',{'.':{nested:'style'}},[]]){
    assert.throws(()=>m.cardModResult({card_mod:{style}},null,patch),/conflict/);
  }
});

test('Fractional pointer deltas keep both resize guides at the exact peer edges',()=>{
  const a=source.indexOf('const magnetize='), b=source.indexOf('let workspaceScale=',a);
  assert.ok(a>=0 && b>a);
  const guideX={style:{}},guideY={style:{}};
  const snapPosition=vm.runInNewContext(source.slice(a,b)+'\nsnapPosition',{
    workspaceScale:0.83,guideX,guideY,showMagnetFeedback(){},fixedGap:()=>8,
    overlay:{querySelector:id=>({checked:id!=='#snap'})}
  });
  const result=snapPosition({x:150,y:150,w:190.1,h:190.1},'xy',false,
    [{x:250,y:250,w:100,h:100}],q=>({...q,w:Math.round(q.w),h:Math.round(q.h)}));
  assert.equal(result.w,200);
  assert.equal(result.h,200);
  for(const guide of [guideX,guideY])assert.equal(guide.style.display,'block');
  assert.equal(guideX.style.left,'350px');
  assert.equal(guideY.style.top,'350px');
});
