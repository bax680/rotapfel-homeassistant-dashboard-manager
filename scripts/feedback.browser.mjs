// Isolated pages: no real clipboard, downloads, devices or GitHub requests.
export async function checkFeedback(browser,base){
  for(const [language,width] of [['de',390],['en',1440]]){
    const page=await browser.newPage({viewport:{width,height:920}});
    try{
      await page.goto(base);
      await page.evaluate(async language=>{
        await import('/rotapfel-manager.js');
        const check=(value,message)=>{if(!value)throw Error(language+': '+message);};
        const manager=document.createElement('rotapfel-dashboard-manager');
        const version='2.0.14a2',user='fixture-user',privateText='fixture-user 192.0.2.7 sample-password';
        const hass={states:{},user:{id:user,is_admin:true},config:{version:'2026.1'},selectedLanguage:language,
          themes:{darkMode:language==='de'},callApi:async()=>{throw Error(privateText);}};
        Object.assign(manager,{_hass:hass,_loaded:true,_installedVersion:version,_installedChannel:'alpha',
          refreshCustomCardCatalog:async()=>[],refreshStates(){},items:[]});
        const urls=[],files=[],copies=[];
        let block=false;
        window.open=href=>{urls.push(new URL(href));return block?null:{};};
        window.confirm=()=>true;
        URL.createObjectURL=blob=>{files.push(blob);return 'blob:sample';};
        HTMLAnchorElement.prototype.click=()=>{};
        const clipboard={writeText:async text=>{copies.push(text);}};
        Object.defineProperty(navigator,'clipboard',{value:clipboard,configurable:true});
        let time=1000000,expire;
        Date.now=()=>time;
        const schedule=window.setTimeout;
        window.setTimeout=(fn,ms,...args)=>{
          if(ms>890000)expire=fn;
          return schedule(fn,ms,...args);
        };
        document.body.append(manager);
        const find=selector=>manager.shadowRoot.querySelector(selector);
        const click=selector=>find(selector).click();
        const button=(de,en)=>[...find('.feedback-dialog').querySelectorAll('button')].find(el=>el.textContent===(language==='de'?de:en)).click();
        const set=(name,value)=>{
          const input=find('[name="'+name+'"]');input.value=value;
          check(input.value===value,'Missing option '+name);
          input.dispatchEvent(new Event('input',{bubbles:true}));
        };
        const close=async()=>{
          const dialog=find('.feedback-dialog');
          const done=new Promise(resolve=>dialog.addEventListener('close',resolve,{once:true}));
          dialog.close();await done;
        };
        const store=type=>localStorage.getItem('rotapfel-'+type+':'+version+':'+user)||'';
        const publicText=()=>find('#bug-preview').textContent;
        const log=()=>find('#session-log').textContent;
        const attached=()=>find('#session-attach').checked;
        const submit=()=>click('#feedback-submit');
        const download=async()=>{
          const n=files.length;
          button('Text exportieren','Export text');button('JSON exportieren','Export JSON');
          check(files.length===n+2,'Duplicate or missing export');
          return [await files[n].text(),JSON.parse(await files[n+1].text())];
        };
        const openBug=()=>click('#project-bug');
        const once=(text,part)=>text.split(part).length===2;
        // Force one failure and a pending operation. Never use a real endpoint.
        try{await manager.api('save_layout',{name:privateText});}catch{}
        let finish;
        hass.callApi=()=>new Promise(resolve=>{finish=resolve;});
        const pending=manager.api('restore_backup',{id:privateText});
        const view=find('#dashboard-view-cards');view.title=privateText;view.click();
        const fake=document.createElement('button');fake.dataset.action=privateText;fake.textContent=privateText;
        manager.shadowRoot.append(fake);fake.click();fake.remove();
        openBug();
        const excerpt=log();
        check(/^\+\d+s manager open session start ok\n\+\d+s layout save request start error\n\+\d+s overview restore request start open\n\+\d+s overview cards activate start delivered$/.test(excerpt),'Not exclusively fixed codes: '+excerpt);
        check(!attached()&&!publicText().includes(excerpt)&&!urls.length,'Not opt-in');
        click('#session-save');
        check(files.length===1&&await files.pop().text()===excerpt&&!attached()&&!store('bug'),'Local download leaked consent or draft');
        click('#session-attach');finish({name:privateText});await pending;
        set('bug-evidence','sample-note');
        check(log()===excerpt&&once(publicText(),excerpt)&&!store('bug').includes('start open'),'Excerpt not frozen or leaked into draft');
        block=true;submit();block=false;
        const link=find('#feedback-handoff a');
        check(link.href===urls.at(-1).href&&once(new URL(link.href).searchParams.get('evidence'),excerpt),'Blocked-popup link');
        let reject;
        const write=clipboard.writeText;
        clipboard.writeText=()=>new Promise((resolve,fail)=>{reject=fail;});
        const copying=find('#feedback-copy').onclick();
        click('#session-attach');reject(Error('sample'));await copying;clipboard.writeText=write;
        check(!link.hasAttribute('href')&&!find('#feedback-handoff a')&&!find('#feedback-copy-text').value&&!publicText().includes(excerpt),'Revoked data returned via stale link or copy');
        click('#session-attach');button('Entwurf zurücksetzen','Reset draft');
        check(!attached()&&!store('bug')&&!publicText().includes(excerpt),'Reset retained consent');
        click('#session-attach');await close();openBug();
        check(!attached()&&log().includes('restore request start ok'),'Consent carried or operation unresolved');
        click('#session-attach');click('#session-clear');
        check(!attached()&&find('#session-attach').disabled&&!publicText().includes('start ok')&&!manager._session.read(),'Clear retained data');
        click('#session-record');await close();view.click();openBug();
        check(!find('#session-record').checked&&find('#session-save').disabled&&!manager._session.read(),'Disabled recording');
        click('#session-record');await close();
        click('#dashboard-view-table');
        for(let i=0;i<100;i++)view.click();
        openBug();
        check(log().split('\n').length===100&&!log().includes('table'),'History did not evict oldest');
        click('#session-attach');submit();
        check(once(find('#feedback-copy-text').value,log()),'Full buffer handoff');
        time+=899999;
        check(manager._session.read().split('\n').length===100,'Premature expiry');
        time++;expire();
        check(!attached()&&find('#session-attach').disabled&&!find('#feedback-copy-text').value&&!find('#feedback-handoff a')&&!publicText().includes('start delivered'),'Idle expiry did not revoke all surfaces');
        await close();view.click();openBug();click('#session-attach');click('#session-record');
        check(!attached()&&!manager._session.read()&&!publicText().includes('start delivered'),'Disable did not erase');
        click('#session-record');await close();
        // Exercise all three public handoffs with disjoint markers in the same session.
        view.click();manager._lastPreviewDiagnostic='sample-preview-only';
        const routes=[
          ['bug','#project-bug','tester-feedback.yml','bug-evidence','evidence'],
          ['checklist','#project-feedback','test-report.yml','fut05-direct-remark','remarks'],
          ['idea','#project-idea','improvement.yml','bug-change','change']
        ];
        for(const [type,selector,template,name,field] of routes){
          const idea=type==='idea',bug=type==='bug';
          const marker='ONLY-'+type,other=routes.filter(([key])=>key!==type).map(([key])=>'ONLY-'+key);
          const n=urls.length;
          click(selector);
          check(!!find('#session-controls')===bug&&!!find('[name=preview-diagnostic]')===!idea,'Diagnostic controls crossed routes');
          if(idea){
            check(!find('[data-check]')&&!find('[name=bug-description]')&&!find('[name=bug-problem]')&&!publicText().includes('Home Assistant'),'Bug or test fields in idea');
            check([...find('.feedback-dialog').querySelectorAll('[required]')].map(el=>el.name).join()==='bug-title,bug-change','Idea required fields');
            set(name,'sample');submit();set('bug-title','sample-title');set(name,'  ');submit();
            check(urls.length===n,'Missing required data allowed');
            set('bug-area','layout');set('bug-kind','simplify');set('bug-action','layout.tabRename');
            set('bug-area','position');check(!find('[name=bug-action]').value,'Incompatible suggestion action');
            set('bug-action','position.corner');set('bug-today','sample-today');set('bug-benefit','sample-benefit');
            set('bug-location','sample-place');set('bug-example','sample-example');
          }
          set(name,marker);
          check(urls.length===n,'Automatic handoff');
          submit();
          const plain=urls.at(-1).searchParams;
          check(urls.length===n+1&&plain.get('template')===template&&plain.getAll(field).length===1&&once(plain.get(field),marker),'Wrong route or duplicate public field');
          check(!plain.get(field).includes('start delivered')&&!plain.get(field).includes('sample-preview-only'),'Diagnostic opt-in bypassed');
          if(idea){
            check([...plain.keys()].sort().join()==='action,area,benefit,change,example,kind,location,template,title,today','Unexpected idea data');
            check(plain.get('action')===(language==='de'?'Größe an der Ecke ändern':'Resize at corner')||plain.get('action')===find('[name=bug-action]').selectedOptions[0].textContent,'Not localized');
            check(plain.get('kind')===(language==='de'?'Bedienung vereinfachen':'Simplify interaction'),'Suggestion type');
          }else{
            click('[name=preview-diagnostic]');
            if(bug)click('#session-attach');
            submit();
            const shared=urls.at(-1).searchParams.get(field);
            check(once(shared,'sample-preview-only')&&shared.includes('start delivered')===bug,'Independent explicit attachments');
          }
          const huge=marker+' #🙂 &\n'.repeat(1500)+'[end]';
          set(name,huge);
          const before=urls.length;
          submit();
          const manual=find('#feedback-copy-text').value,link=new URL(find('#feedback-handoff a').href);
          check(urls.length===before&&link.searchParams.get('template')===template&&!link.searchParams.has(field)&&once(manual,huge),'Truncated or prefilled oversized '+type);
          if(idea)check([...link.searchParams.keys()].join()==='template','Idea fallback leaked environment');
          if(type!=='checklist')check(manual===publicText(),'Public preview differs from handoff');
          const c=copies.length;
          await find('#feedback-copy').onclick();
          const [text,json]=await download();
          check(copies.length===c+1&&copies.at(-1)===manual&&text===manual,'Copy or text export differs');
          check((json.fields?.[field]??json.results?.find(item=>item.id==='fut05-direct')?.remark)===huge,'Structured field truncated');
          check(!other.some(m=>[manual,JSON.stringify(json),store(type),plain.toString()].some(data=>data.includes(m))),'Crossed drafts or handoffs');
          check(!store(type).includes('diagnostic')&&!store(type).includes('start delivered')&&!store(type).includes('sample-preview-only'),'Stored diagnostic data');
          if(idea)check(Object.keys(json).join()==='fields'&&!manual.includes('sample-preview-only')&&!manual.includes('start delivered'),'Unexpected diagnostic or metadata');
          else{
            check(once(manual,'sample-preview-only')&&once(json.diagnostic,'sample-preview-only')&&manual.includes('start delivered')===bug,'Duplicate or missing diagnostic');
            if(bug){
              check(once(manual,log())&&once(json.diagnostic,log()),'Duplicate session data');
              click('#session-attach');
              check(!find('#feedback-copy-text').value&&!find('#feedback-handoff a')&&!publicText().includes(log())&&publicText().includes('sample-preview-only'),'Revocation not independent');
            }
            click('[name=preview-diagnostic]');
            const [clean,structured]=await download();
            check(!structured.diagnostic&&!clean.includes('start delivered')&&!clean.includes('sample-preview-only'),'Revoked export');
          }
          await close();click(selector);
          check(find('[name="'+name+'"]').value===huge&&!find('[name=preview-diagnostic]')?.checked&&!find('#session-attach')?.checked,'Draft or per-report opt-in');
          await close();
        }
        // Sessions are component-local and end on account changes, logout and page exit.
        const resetBoundary=action=>{
          view.click();openBug();click('#session-attach');
          const history=manager._session,old=find('#session-log');
          action();
          check(!history.read()&&!old.textContent&&!find('.feedback-dialog')&&!manager._lastPreviewDiagnostic,'Session boundary retained data');
        };
        resetBoundary(()=>{manager.hass={...hass,user:{id:'next-user'}};});
        click('#project-idea');check(!find('[name=bug-change]').value,'User draft leak');await close();
        resetBoundary(()=>{manager.hass=null;});
        manager.hass=hass;
        resetBoundary(()=>window.dispatchEvent(new Event('pagehide')));
        window.dispatchEvent(new Event('pageshow'));
        resetBoundary(()=>manager.remove());
      },language);
    }finally{await page.close();}
  }
  console.log('Browser: bounded session diagnostics, revocation and independent DE/EN feedback handoffs');
}
