import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {firefox,webkit} from 'playwright';

// Exercise the same panel interactions with the browsers already available.
export async function checkLayout(browser,base){
  await panelCases(browser,base);
  for(const engine of [webkit,firefox]){
    if(engine.name()===browser.browserType().name())continue;
    if(!existsSync(engine.executablePath())){
      console.log('Layout: '+engine.name()+' not installed');
      continue;
    }
    const other=await engine.launch({headless:true});
    try{await panelCases(other,base);}finally{await other.close();}
  }
}

async function panelCases(browser,base){
  for(const lang of ['de','en']){
    const page=await browser.newPage({viewport:{width:1360,height:800},hasTouch:true});
    page.setDefaultTimeout(5000);
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    try{
      await page.goto(base);
      await page.setContent('<!doctype html><body style="margin:0;display:grid;grid-template-columns:44px minmax(0,1fr);height:100dvh"><button id="rail">HA</button></body>');
      await page.evaluate(async lang=>{
        await import('/rotapfel-manager.js');
        const m=window.manager=document.createElement('rotapfel-dashboard-manager');
        const cards=Array.from({length:24},(_,i)=>({id:'c'+i,type:'placeholder',title:'Sample '+i,
          position:{x:10+(i%6)*130,y:10+Math.floor(i/6)*120,w:110,h:90}}));
        const rooms=[{id:'empty',name:'A',cards:[]},{id:'full',name:'B',cards}];
        Object.assign(m,{_loaded:true,refreshCustomCardCatalog:async()=>[],_hass:{user:{id:'layout'},states:{},themes:{darkMode:false},selectedLanguage:lang},
          presentationFor:()=>({tabs:[],rooms:[],navigation:'none',kiosk:true}),
          items:[{id:'sample',name:'Home',profile:'Tablet',layoutProfile:'tablet',deviceProfiles:{tablet:{name:'Tablet',width:800,height:600,fixed:true}},tabs:[{id:'home',name:'Home',rooms}]}]});
        window.opens=0;window.taps=0;window.railClicks=0;
        document.querySelector('#rail').onclick=()=>window.railClicks++;
        const open=m.openPositionEditor.bind(m);
        m.openPositionEditor=tab=>{window.opens++;return open(tab);};
        document.body.append(m);
        m.shadowRoot.addEventListener('click',event=>{
          if(event.target.matches('#position-editor,#fut-position'))window.taps++;
        });
      },lang);
      const get=s=>page.locator('rotapfel-dashboard-manager').locator(s);
      const de=lang==='de';
      for(const [channel,version,checklist] of [['stable','2.0.14a2',false],['alpha','2.3.0',false],['alpha','2.0.14a2',true]]){
        await page.evaluate(({channel,version})=>{
          Object.assign(window.manager,{_installedVersion:version,_installedChannel:channel}).render();
        },{channel,version});
        const labels=await get('#rw-overview-pane-2 button:visible').allTextContents();
        for(const label of de?['Fehler melden','Verbesserung vorschlagen']:['Report a bug','Suggest an improvement']){
          assert.equal(labels.filter(text=>text===label).length,1);
        }
        assert.equal(labels.filter(text=>text===(de?'Änderungen testen':'Test changes')).length,Number(checklist));
        assert.equal(await get('#rw-overview-pane-2 details').count(),0);
      }
      await get('[data-action=layout]').click();
      const layout=()=>page.evaluate(()=>JSON.stringify(window.manager.layout));
      const original=await layout();
      const position=get('.rotapfel-position-overlay');
      const press=async mobile=>{
        const button=get(mobile?'#fut-position':'#position-editor');
        assert.equal(await button.textContent(),de?'Positionierungsfläche öffnen':'Open positioning canvas');
        await button.waitFor({state:'visible'});
        // Room selection rebuilds the panes. Scroll and measure the same live control.
        const measurement=await button.evaluate(async node=>{
          const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
          await frame();
          node.scrollIntoView({block:'center',behavior:'instant'});
          await frame();await frame();
          const box=node.getBoundingClientRect(),pane=node.closest('.rw-pane').getBoundingClientRect();
          const fits=node.isConnected&&box.height>=44&&box.width>0&&box.left>=pane.left-1&&box.right<=pane.right+1&&box.top>=pane.top-1&&box.bottom<=pane.bottom+1&&
            box.left>=44&&box.right<=innerWidth+1&&box.top>=0&&box.bottom<=innerHeight+1&&node.scrollWidth<=node.clientWidth+1&&node.scrollHeight<=node.clientHeight+1;
          const style=getComputedStyle(node);
          const labelHeight=node.clientHeight-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom);
          const lineHeight=parseFloat(style.lineHeight);
          return {fits,id:node.id,box:box.toJSON(),pane:pane.toJSON(),labelHeight,lineHeight,scroll:[node.scrollWidth,node.scrollHeight],client:[node.clientWidth,node.clientHeight]};
        });
        assert.ok(measurement.fits,'Positioning action must fit its pane: '+JSON.stringify({lang,...page.viewportSize(),...measurement}));
        // Catch inflated rows even on taller panes where the entire button still fits.
        assert.ok(measurement.labelHeight<=3*measurement.lineHeight+1,'Positioning label should fit in three lines: '+JSON.stringify({lang,...page.viewportSize(),...measurement}));
        const before=await page.evaluate(()=>[window.opens,window.taps]);
        if(page.viewportSize().width<1000)await button.tap();else await button.press('Enter');
        await position.waitFor({state:'visible'});
        assert.deepEqual(await page.evaluate(()=>[window.opens,window.taps]),before.map(n=>n+1));
        assert.equal(await get('.rw-bounds[inert]').count(),1);
        assert.equal(await position.count(),1);
      };
      const back=async()=>{
        await get('.rw-foot #close').tap();
        await position.waitFor({state:'detached'});
        assert.equal(await get('.rw-bounds[inert]').count(),0);
      };
      const count=async n=>{
        const expected=de?(n===1?'1 Karte ausgewählt':n+' Karten ausgewählt'):(n===1?'1 card selected':n+' cards selected');
        assert.equal(await get('#multi-count').textContent(),expected);
        const result=await position.evaluate(async overlay=>{
          for(let i=0;i<3;i++)await new Promise(resolve=>requestAnimationFrame(resolve));
          const footer=overlay.querySelector('.rw-foot'),button=footer.querySelector('#close'),status=footer.querySelector('#multi-count');
          const a=button.getBoundingClientRect(),b=status.getBoundingClientRect(),f=footer.getBoundingClientRect();
          const inside=node=>{
            const r=node.getBoundingClientRect();
            return r.width>0&&r.height>0&&r.left>=44&&r.right<=innerWidth+1&&r.top>=f.top-1&&r.bottom<=f.bottom+1&&
              r.top>=0&&r.bottom<=innerHeight+1&&node.scrollWidth<=node.clientWidth+1&&node.scrollHeight<=node.clientHeight+1;
          };
          return {inside:inside(button)&&inside(status),fits:footer.scrollWidth<=footer.clientWidth+1&&footer.scrollHeight<=footer.clientHeight+1&&document.documentElement.scrollWidth<=innerWidth+1,
            visible:getComputedStyle(status).visibility==='visible'&&parseFloat(getComputedStyle(status).fontSize)>=14&&getComputedStyle(status).color!==getComputedStyle(footer).backgroundColor,
            ordered:innerWidth>=1000||button.nextElementSibling===status&&(b.left>=a.right||b.top>=a.bottom),
            belowCanvas:overlay.querySelector('.position-canvas-pane').getBoundingClientRect().bottom<=f.top+1};
        });
        assert.ok(Object.values(result).every(Boolean),JSON.stringify({lang,n,...page.viewportSize(),result}));
      };
      assert.equal(await get('#direct-library + #position-editor:last-child').count(),1);
      assert.equal(await get('#fut-position:visible,[data-side-action=position]').count(),0);
      await press(false);await count(0);await back();
      const selectedFull=get('[data-fut-scope="full"][aria-pressed="true"]');
      await get('[data-fut-scope="full"]').click();
      await selectedFull.waitFor({state:'visible'});
      await press(false);await count(1);
      await get('#select-all-cards').click();await count(24);
      await get('#rail').count();
      await page.locator('#rail').click();assert.equal(await page.evaluate(()=>window.railClicks),1);
      await back();
      for(const [width,height] of [[320,640],[390,844],[402,874]]){
        await page.setViewportSize({width,height});
        await get('#rw-layout-tab-1').tap();
        assert.equal(await get('.fut-cards > #fut-position:first-child').count(),1);
        assert.equal(await get('.room-card-item').count(),24);
        await press(true);
        for(const dark of [false,true]){
          await page.evaluate(dark=>{const m=window.manager;m.hass={...m._hass,themes:{darkMode:dark}};},dark);
          assert.equal(await page.locator('rotapfel-dashboard-manager[data-manager-dark]').count(),Number(dark));
          await count(24);
          await page.setViewportSize({width:height,height:width});await count(24);
          await page.setViewportSize({width,height});
          await position.locator('.position-mobile-drawer #position-room').waitFor({state:'attached'});
          await get('#clear-multi').evaluate(b=>b.click());await count(0);
          await get('#selected').evaluate(s=>{s.value='c4';s.dispatchEvent(new Event('change'));});await count(1);
          await get('#select-all-cards').evaluate(b=>b.click());await count(24);
        }
        await back();
        assert.equal(await get('#rw-layout-tab-1').getAttribute('aria-selected'),'true');
        await get('#rw-layout-tab-0').tap();
        await press(false);await count(24);
        assert.equal(await get('#selected').inputValue(),'c4');
        await get('#position-nav-toggle').tap();
        await get('.position-mobile-drawer #position-room').selectOption('empty');
        await count(0);await back();
        await get('#rw-layout-tab-1').tap();
        assert.equal(await get('.room-card-item').count(),0);
        await press(true);await count(0);await back();
        await get('#rw-layout-tab-0').tap();
        await get('[data-fut-scope="empty"][aria-pressed="true"]').waitFor({state:'visible'});
        await get('[data-fut-scope="full"]').tap();
        await selectedFull.waitFor({state:'visible'});
        await press(false);await count(1);
        await get('#select-all-cards').evaluate(b=>b.click());await back();
        assert.equal(await layout(),original);
      }
      await page.evaluate(()=>{const m=window.manager;m.layout=[];m.tabId=null;m.render();});
      for(const selector of ['#position-editor','#fut-position'])assert.ok(await get(selector).isDisabled());
      assert.deepEqual(errors,[]);
    }finally{await page.close();}
  }
  console.log('Layout: '+browser.browserType().name()+' DE/EN, direct options, positioning, room selection and phone footer');
}
