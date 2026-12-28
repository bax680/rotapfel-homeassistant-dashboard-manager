import {roomRoutes,scaleRotapfelNavigation,rotapfelSurfaceOverflow,loadRotapfelBackground,styleRotapfelBackground,fitStoredRotapfelScale,observeRotapfelCardRedraw,rotapfelFrameFit,rotapfelNavigationRooms,rotapfelBackgroundAlpha,rotapfelWrapperStyle,applyRotapfelCardDesign,applyRotapfelNativeTransparency,renderRotapfelAreaFrame,rotapfelCardRenderConfig,rotapfelCardStageWidth,canShowRotapfelSidebar,measureRotapfelNavigationObstacles,measureRotapfelCard,calculateRotapfelFit,normalizeRotapfelTabStyle,renderRotapfelNavigation,renderRotapfelRoomTabs,rotapfelNavigationCss} from './rotapfel-canvas-card.js';

const ROTAPFEL_FRONTEND_VERSION = '2.3.2';
const ROTAPFEL_FRONTEND_CHANNEL = 'alpha';
const ROTAPFEL_FRONTEND_ALPHA = '2';
const ROTAPFEL_CHECKLIST_VERSIONS = ['2.0.14a1', '2.0.14a2', '2.0.14a3', '2.0.14a4', '2.0.14a5', '2.0.14a6', '2.0.14a7', '2.0.14a8', '2.0.14a9', '2.0.15a1', '2.0.15a2', '2.0.15a3', '2.0.15a4', '2.0.16a1', '2.0.16a2', '2.0.16.3', '2.0.16.4', '2.0.16.5', '2.0.16.6', '2.1.1', '2.1.2', '2.1.3', '2.1.4', '2.1.5', '2.1.6', '2.1.7', '2.1.8', '2.1.9', '2.1.10', '2.2.2', '2.2.3', '2.2.4', '2.2.5', '2.3.1', '2.3.2'];

const rotapfelLanguages = ['auto', 'de', 'en'];
function rotapfelLanguage(hass, country) {
  let choice;
  if (hass?.user?.id) {
    try { choice = localStorage.getItem('rotapfel-language:' + hass.user.id); } catch {}
  }
  if (choice === 'de' || choice === 'en') return choice;
  const profileLanguage = hass?.selectedLanguage;
  if (profileLanguage) return /^de(?:[-_]|$)/i.test(profileLanguage) ? 'de' : 'en';
  const region = String(country || hass?.config?.country || '').trim().toUpperCase();
  if (region) return ['DE', 'AT', 'CH'].includes(region) ? 'de' : 'en';
  return /^de(?:[-_]|$)/i.test(navigator.language) ? 'de' : 'en';
}

// A panel-local window. Its containing block is the space assigned by HA,
// never the browser viewport or a guessed sidebar width.
// Dialogs belong to the HA panel, not the document's modal top layer.
function showRotapfelDialog(dialog){
  dialog.classList.add('rw-dialog');
  const heading=dialog.querySelector('h2,h3');
  if(heading&&!dialog.hasAttribute('aria-labelledby'))dialog.setAttribute('aria-label',heading.textContent.trim());
  dialog.returnValue='';
  dialog.show();
}

// Only suspend covered manager surfaces. HA navigation remains interactive,
// including when an insertion preview is stacked over the template library.
function bindRotapfelLayers(root){
  const bounds=root.querySelector('.rw-bounds'),controller=new AbortController();
  const selector='.rw-bounds,dialog[open],.manager-popup,.rotapfel-position-overlay,#rotapfel-close-dialog';
  const previous=new WeakMap();
  let top=bounds,last=root.activeElement;
  const sync=()=>{
    const layers=[...root.children].filter(el=>el.matches(selector));
    const next=layers.at(-1);
    if(!next)return;
    for(const layer of layers)layer.inert=layer!==next;
    if(next===top)return;
    const returning=!layers.includes(top),target=previous.get(top);
    if(!returning&&last&&top?.contains(last))previous.set(next,last);
    top=next;
    if(next!==bounds){
      const heading=next.querySelector('h2,h3');
      if(heading&&!heading.closest('.editor-card-preview-stage,.position-options-pane,.card-workspace'))heading.classList.add('rw-dialog-heading');
      if(next.matches('.manager-popup'))next.setAttribute('role','dialog');
      next.querySelector('[aria-modal=true]')?.removeAttribute('aria-modal');
    }
    if(returning&&target?.isConnected&&next.contains(target)&&!root.activeElement&&document.activeElement===document.body)target.focus({preventScroll:true});
    if(next!==bounds&&!next.contains(root.activeElement)&&!returning){
      const initial=next.querySelector('[autofocus],#close-cancel,#position-room,input:not([type=hidden]):not(:disabled),button:not(:disabled)');
      initial?.focus({preventScroll:true});
      if(!next.contains(root.activeElement)){next.tabIndex=-1;next.focus({preventScroll:true});}
    }
    last=root.activeElement;
  };
  const observer=new MutationObserver(records=>{
    if(records.some(r=>r.target===root||r.target.parentNode===root&&r.target.matches?.('dialog')))sync();
  });
  observer.observe(root,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});
  root.addEventListener('focusin',event=>{if(top?.contains(event.target))last=event.target;},{signal:controller.signal});
  root.addEventListener('keydown',event=>{
    if(event.defaultPrevented||event.isComposing||event.key!=='Escape'||top===bounds||!top?.contains(event.target))return;
    if(top.matches('dialog[open]')){
      event.preventDefault();event.stopPropagation();
      if(top.dispatchEvent(new Event('cancel',{cancelable:true})))top.close();
    }else{
      const cancel=top.querySelector('#close-cancel,#resource-close,#cancel,#type-cancel,#entity-cancel');
      if(cancel){event.preventDefault();event.stopPropagation();cancel.click();}
    }
  },{signal:controller.signal});
  const size=new ResizeObserver(()=>{
    const height=bounds.offsetHeight+'px';
    if(root.host.style.getPropertyValue('--rw-layer-height')!==height)root.host.style.setProperty('--rw-layer-height',height);
  });
  size.observe(bounds);
  sync();
  return ()=>{controller.abort();observer.disconnect();size.disconnect();root.host.style.removeProperty('--rw-layer-height');};
}

const rotapfelWindowCss = `
    :host([data-manager-window]){display:block;position:relative;contain:layout paint;box-sizing:border-box;width:100%;height:100%;min-width:0;min-height:0;max-height:100dvh;background:transparent;
      --rw-page:#e8eef2;--rw-panel:#fff;--rw-last:#fbfcfd;--rw-ink:#192d3e;--rw-muted:#576e80;--rw-line:#dce4e9;--rw-soft:#edf2f5;--rw-blue:#006e9f;--rw-red:#b63438;--rw-green:#187254;--rw-primary:#b13337;--rw-focus:#0287c6}
    .rw-bounds{box-sizing:border-box;width:100%;max-width:100%;height:var(--rw-height,100dvh);max-height:100%;min-height:0;min-width:0;position:relative;isolation:isolate;overflow:hidden;container-type:size;padding:12px;background:var(--rw-page);color:var(--rw-ink);color-scheme:light;font:15px/1.45 system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
    :host([data-manager-dark][data-manager-window]){--rw-page:#101a23;--rw-panel:#1c2936;--rw-last:#182531;--rw-ink:#edf5fa;--rw-muted:#c0d2df;--rw-line:#425969;--rw-soft:#263b50;--rw-blue:#80d7ff;--rw-red:#ffa0a4;--rw-green:#85e0bc;--rw-focus:#ffd56b}
    :host([data-manager-dark]) .rw-bounds{color-scheme:dark}
    .rw-bounds,.rw-bounds *{box-sizing:border-box}
    main.rw-window{--fut06-panel:var(--rw-panel);--fut06-page:var(--rw-soft);--fut06-ink:var(--rw-ink);--fut06-line:var(--rw-line);--fut06-accent:var(--rw-blue);--primary-text-color:var(--rw-ink);--secondary-text-color:var(--rw-muted);--primary-background-color:var(--rw-panel);--secondary-background-color:var(--rw-soft);--divider-color:var(--rw-line);--primary-color:var(--rw-blue);
      display:flex;flex-direction:column;position:relative;min-width:0;min-height:0;width:100%;max-width:none;height:100%;margin:0;padding:0;overflow:hidden;background:var(--rw-panel);color:var(--rw-ink);border:1px solid var(--rw-line);border-radius:20px;box-shadow:0 12px 50px #192d3e18,0 1px 3px #192d3e0a;overflow-wrap:anywhere}
    :host([data-manager-dark]) main.rw-window{background:var(--rw-panel)!important;box-shadow:0 12px 44px #0004}
    .rw-window [hidden]{display:none!important}
    .rw-head,.rw-foot,.rw-foot-actions,.rw-brand,.rw-tabs,.rw-pane h2{display:flex;align-items:center;gap:12px;min-width:0}
    .rw-head,.rw-foot{flex:none;padding:17px 25px;max-height:28%;overflow:auto;overscroll-behavior:contain}
    .rw-head{border-bottom:1px solid var(--rw-line)}
    .rw-brand{flex:1}.rw-brand>div{min-width:0}.rw-apple{width:37px;height:40px;flex:none}
    .rw-kicker{font-size:11px;font-weight:650;letter-spacing:1.45px;text-transform:uppercase;color:var(--rw-muted);margin-bottom:3px}
    main.rw-window h1{font-size:clamp(20px,2.1cqw,26px);font-weight:680;line-height:1.18;letter-spacing:-.7px;margin:0}
    .rw-window button,.rw-window summary{font-family:inherit;font-weight:600;white-space:normal;overflow-wrap:anywhere;max-width:100%}
    .rw-window button{min-width:0;font-size:14px;min-height:44px;padding:9px 13px;border:1px solid var(--rw-line);border-radius:9px;background:var(--rw-panel);color:var(--rw-ink)}
    .rw-window button.secondary{background:var(--rw-panel);color:var(--rw-ink)}
    .rw-window button:enabled:hover,.rw-window summary:hover{background:var(--rw-soft)}
    .rw-window #rotapfel-ha-menu{display:inline-grid;place-items:center;flex:none;width:44px;height:44px;padding:0;font-size:23px}
    .rw-window :is(input,select){min-width:0;max-width:100%;font:inherit;font-size:15px;min-height:44px;border-color:var(--rw-line)}
    .rw-window :is(button,input,select,summary,[tabindex]):focus-visible{outline:3px solid var(--rw-focus);outline-offset:2px}
    .rw-window .rw-pane:focus-visible{outline-offset:-4px}
    .rw-window .muted{color:var(--rw-muted);opacity:1}
    .rw-tabs{flex:none;margin:10px 12px 0;padding:4px;gap:3px;border-radius:10px;background:var(--rw-soft);max-height:23%;overflow:auto}
    .rw-tabs button{flex:1;padding:7px 4px;font-size:13px;border:0;background:transparent;color:var(--rw-muted)}
    .rw-tabs button[aria-selected=true]{background:var(--rw-panel);color:var(--rw-blue);box-shadow:0 1px 4px #21334525}
    :host([data-manager-dark]) .rw-window .rw-tabs button[aria-selected=true]{background:#164f6c!important;box-shadow:inset 0 0 0 2px var(--rw-blue)!important}
    .rw-body{flex:1;display:grid;grid-template-columns:var(--rw-columns);grid-template-rows:minmax(0,1fr);min-width:0;min-height:0;overflow:hidden}
    .rw-pane{--rw-tone:var(--rw-blue);--rw-surface:var(--rw-panel);min-height:0;min-width:0;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;scroll-padding:82px 8px 12px;padding:0 24px 24px;background:var(--rw-surface);container-type:inline-size}
    .rw-pane+.rw-pane{border-inline-start:1px solid var(--rw-line)}
    .rw-pane:nth-child(2){--rw-tone:var(--rw-red)}.rw-pane:nth-child(3){--rw-tone:var(--rw-green);--rw-surface:var(--rw-last)}
    .rw-pane h2{position:sticky;top:0;z-index:1;margin:0;padding:20px 0 16px;font-size:18px;line-height:1.3;letter-spacing:-.45px;background:var(--rw-surface)}
    .rw-icon{display:grid;place-items:center;flex:none;width:34px;height:34px;border-radius:10px;color:var(--rw-tone);background:color-mix(in srgb,var(--rw-tone) 12%,var(--rw-surface))}
    .rw-icon svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
    .rw-foot{justify-content:space-between;border-top:1px solid var(--rw-line)}
    .rw-status{min-width:0;max-height:4.5em;overflow:auto;color:var(--rw-muted);font-size:13px}
    .rw-status .error{margin:0;color:var(--rw-red)}.rw-foot-actions{flex-wrap:wrap;justify-content:flex-end;gap:8px;max-width:76%}
    .rw-window .rw-foot-actions button.rw-primary,.rw-window #create,.rw-window [data-action=layout]{color:#fff;background:var(--rw-primary);border-color:var(--rw-primary)}
    .rw-window .rw-foot-actions .rw-primary:hover,.rw-window #create:hover,.rw-window [data-action=layout]:hover{background:#94252b}
    :host([data-manager-dark]) .rw-window :is(#create,[data-action=layout],button.rw-primary){background:#a7323a!important;color:white!important;box-shadow:inset 0 0 0 1px #ff969d!important}
    .rw-window:not([data-compact]) [data-rw-jump]{display:none}
    .rw-window[data-compact] .rw-body{grid-template-columns:minmax(0,1fr)}
    .rw-window[data-compact] .rw-pane{border:0;padding-inline:16px;scroll-padding-top:12px}
    .rw-window[data-compact] .rw-pane h2{position:static;padding:14px 0}
    main.rw-window .dashboard-filters,main.rw-window .overview-controls{display:grid;grid-template-columns:minmax(0,1fr);align-items:stretch;gap:16px;margin:0;padding:0;border:0;box-shadow:none;background:transparent}
    .rw-window .dashboard-filters label,.rw-window .overview-controls label{min-width:0;margin:0;font-size:13px;font-weight:600}
    .rw-window .dashboard-summary{margin:0 0 18px;gap:6px}.rw-window .dashboard-summary span{padding:7px 9px}
    .rw-window [data-rw-jump]{margin-top:16px;width:100%;color:var(--rw-blue)}
    .rw-window .overview-actions{display:grid;grid-template-columns:minmax(0,1fr)}
    .rw-window .rotapfel-update-info{margin-top:20px;font-size:13px;color:var(--rw-muted)}
    .rw-window .dashboard-view-switch{padding:4px;gap:4px;border-radius:10px;background:var(--rw-soft)}
    .rw-window .dashboard-view-switch button{flex:1;border:0;background:transparent}
    .rw-window .dashboard-view-switch button[aria-pressed=true]{background:var(--rw-panel);color:var(--rw-blue);outline:0;box-shadow:0 1px 4px #21334525}
    .rw-window .dashboard-view-switch button:focus-visible{outline:3px solid var(--rw-focus)}
    /* Width changes can reflow cards before ResizeObserver saves the pane's
       offset. Keep native anchoring from moving it during that reflow. */
    #rw-overview-pane-1{overflow-anchor:none}
    .rw-window #dashboard-list{margin-top:16px}.rw-window #dashboard-list article>*{min-width:0}
    .rw-window #dashboard-list .actions{gap:7px}.rw-window #dashboard-list .actions button{min-width:0;max-width:100%}
    .rw-window .dashboard-status{max-width:100%}
    @container(max-width:850px){
      .rw-window #dashboard-list.dashboard-table article{grid-template-columns:56px minmax(0,1fr);gap:8px}
      .rw-window #dashboard-list.dashboard-table article>p,.rw-window #dashboard-list.dashboard-table article>div:has(.dashboard-status){grid-column:2}
      .rw-window #dashboard-list.dashboard-table article .actions{grid-column:1/-1}
      .rw-window #dashboard-list.dashboard-table article .dashboard-thumbnail{grid-row:1/4;align-self:start}
    }
    @container(max-width:750px){
      .rw-head,.rw-foot{padding:11px 14px;gap:8px}.rw-apple{width:29px;height:33px}.rw-brand{gap:8px}
      .rw-window .rw-kicker{font-size:10px;letter-spacing:.7px}.rw-window h1{font-size:19px}
      .rw-window :is(input,select){font-size:16px}.rw-tabs{margin:8px 8px 0}
      .rw-foot-actions button{font-size:13px;padding:8px}.rw-status{font-size:12px}
    }
    @container(max-width:440px){
      .rw-head,.rw-foot{padding:9px 10px}.rw-apple{width:24px}.rw-window h1{font-size:17px}.rw-tabs button{font-size:12px}
      .rw-foot-actions{max-width:66%}.rw-window .rw-kicker{font-size:9px;letter-spacing:.4px}
    }
    @container(max-height:500px){
      .rw-head,.rw-foot{padding-block:5px}.rw-kicker{display:none}.rw-tabs{margin-top:4px;padding-block:2px}
      .rw-window .rw-pane h2{position:static;padding:8px 0}.rw-window .rw-pane{scroll-padding-top:8px}
    }
    .rw-bounds[data-small]{padding:6px}.rw-bounds[data-phone]{padding:0}
    .rw-bounds[data-phone] main.rw-window{border:0;border-radius:0}
`;

// Keep the same panels, inputs and listeners while changing presentation.
// State is local to this manager and contains no references to detached controls.
function bindRotapfelWindow(bounds,state,restore){
  const frame=bounds.querySelector('.rw-window'),root=frame.getRootNode();
  const bar=frame.querySelector('.rw-tabs'),tabs=[...bar.children];
  const panes=[...frame.querySelector('.rw-body').children];
  const heading=frame.querySelector('h1'),lastFocus=new Map();
  const controller=new AbortController(),{signal}=controller;
  const offsets=state.offsets??=[];
  let current=panes[state.index]?state.index:0,compact,request=0;
  const focusPane=i=>{
    const control=lastFocus.get(panes[i]);
    if(control?.isConnected&&!control.disabled&&!control.closest('[hidden]'))control.focus({preventScroll:true});
    if(!panes[i].contains(root.activeElement))panes[i].focus({preventScroll:true});
  };
  const rememberScroll=()=>{
    panes.forEach((pane,i)=>{if(!pane.hidden)offsets[i]=pane.scrollTop;});
  };
  const select=(index,initial=false,focus)=>{
    if(!panes[index])return;
    // Read every visible offset in the old grid. In a one-column grid a
    // sibling can temporarily occupy an auto-sized row with no overflow.
    if(!initial)rememberScroll();
    current=state.index=index;
    frame.toggleAttribute('data-compact',compact);
    bar.hidden=!compact;
    tabs.forEach((tab,i)=>{
      const pane=panes[i],active=i===index,hide=compact&&!active;
      tab.setAttribute('aria-selected',String(active));
      tab.tabIndex=active?0:-1;
      pane.hidden=hide;
      pane.setAttribute('role',compact?'tabpanel':'region');
      pane.setAttribute('aria-labelledby',compact?tab.id:pane.querySelector('h2').id);
    });
    focus?.();
    // Restore only in the final layout, after focus has moved.
    panes.forEach((pane,i)=>{
      if(!pane.hidden)pane.scrollTop=offsets[i]??0;
    });
  };
  const measure=()=>{
    request=0;
    if(signal.aborted||!bounds.isConnected)return;
    const rect=bounds.getBoundingClientRect(),viewport=window.visualViewport;
    // Respect smaller HA containers via max-height:100%. Account for a
    // toolbar above the panel and for a software keyboard, but not pinch zoom.
    const bottom=viewport&&viewport.scale===1?viewport.offsetTop+viewport.height:window.innerHeight;
    const available=bottom>rect.top?bottom-Math.max(0,rect.top):window.innerHeight;
    const height=Math.max(1,Math.floor(available))+'px';
    if(bounds.style.getPropertyValue('--rw-height')!==height)bounds.style.setProperty('--rw-height',height);
    const width=bounds.clientWidth;
    if(!width)return;
    bounds.toggleAttribute('data-small',width<=1000);
    bounds.toggleAttribute('data-phone',width<=750);
    const next=width<=1000&&panes.length>1;
    if(next===compact)return;
    const initial=compact===undefined,focused=root.activeElement;
    const focusedPane=panes.findIndex(pane=>pane.contains(focused));
    const losingTab=bar.contains(focused)||focused?.hasAttribute('data-rw-jump');
    compact=next;
    select(focusedPane>=0?focusedPane:current,initial,!compact&&losingTab?()=>focusPane(current):undefined);
  };
  const schedule=()=>{if(!signal.aborted&&!request)request=requestAnimationFrame(measure);};
  frame.addEventListener('focusin',event=>{
    const pane=event.target.closest('.rw-pane'),i=panes.indexOf(pane);
    if(i<0)return;
    if(!compact)current=state.index=i;
    if(event.target!==pane&&!event.target.hasAttribute('data-rw-jump')){
      // A HA editor can contain several open shadow roots. Remember the actual
      // input, not just its custom element host, when returning to this tab.
      const target=frame.classList.contains('rw-card')?event.composedPath()[0]:event.target;
      lastFocus.set(pane,target?.focus?target:event.target);
    }
  },{signal});
  tabs.forEach((tab,i)=>tab.addEventListener('click',()=>{
    select(i,false,()=>{
      if(lastFocus.has(panes[i]))focusPane(i);else tab.focus({preventScroll:true});
    });
  },{signal}));
  for(const jump of frame.querySelectorAll('[data-rw-jump]'))jump.addEventListener('click',()=>{
    const i=Number(jump.dataset.rwJump);
    select(i,false,()=>focusPane(i));
  },{signal});
  frame.addEventListener('keydown',event=>{
    if(event.defaultPrevented||event.isComposing||event.altKey||event.metaKey||event.ctrlKey)return;
    const i=tabs.indexOf(event.target);
    if(compact&&i>=0){
      const target={ArrowLeft:(i+tabs.length-1)%tabs.length,ArrowRight:(i+1)%tabs.length,Home:0,End:tabs.length-1}[event.key];
      if(Number.isInteger(target)){
        event.preventDefault();select(target,false,()=>tabs[target].focus({preventScroll:true}));return;
      }
    }
    if(event.key!=='Escape'||event.target.closest('dialog,[role=dialog]'))return;
    const details=event.target.closest('details[open]');
    const cancel=frame.querySelector('[data-rw-cancel]:not(:disabled)');
    const destination=compact?tabs[current]:heading;
    if(!details&&!cancel&&event.target===destination)return;
    event.preventDefault();event.stopPropagation();
    if(details){details.open=false;details.querySelector('summary')?.focus();}
    else if(cancel)cancel.click();
    else destination.focus({preventScroll:true});
  },{signal});
  const observer=new ResizeObserver(schedule);
  observer.observe(bounds);observer.observe(root.host);
  if(root.host.parentElement)observer.observe(root.host.parentElement);
  window.addEventListener('resize',schedule,{signal});
  window.visualViewport?.addEventListener('resize',schedule,{signal});
  window.visualViewport?.addEventListener('scroll',schedule,{signal});
  measure();
  if(restore?.id){
    const target=root.getElementById(restore.id);
    if(target&&frame.contains(target)&&!target.closest('[hidden]')){
      target.focus({preventScroll:true});
      if(restore.start!=null&&target.setSelectionRange)target.setSelectionRange(restore.start,restore.end);
    }
  }
  return ()=>{
    controller.abort();observer.disconnect();cancelAnimationFrame(request);
    rememberScroll();
    const active=root.activeElement;
    if(active?.id&&frame.contains(active))return {id:active.id,start:active.selectionStart,end:active.selectionEnd};
  };
}

class RotapfelCardValidationError extends Error {}

// Only the constants on the right can reach the history. Never serialize DOM,
// requests, identities, error objects, form values or absolute timestamps.
function rotapfelSession(root){
  const commands=[
    ['#create','overview create'],['#save','overview save'],['#resource-manager','overview resources'],
    ['#import-lovelace','overview import'],['#import-dashboard-backup','overview restore'],['#backup-project','overview backup'],
    ['#dashboard-view-cards','overview cards'],['#dashboard-view-table','overview table'],
    ...['layout','order','edit','duplicate','export','backup','restore-backup','history','open','delete'].map(code=>[`button[data-action="${code}"]`,'overview '+code]),
    ...['publish','update','access','remove','repair-publish'].map(code=>[`button[data-action="${code}"]`,'publication '+code]),
    ['#back','layout back'],['#save-layout','layout save'],['#position-editor,#fut-position','layout position'],
    ['#fut-open-preview','layout preview'],['button[data-tab]','layout tab'],['.room-summary','layout room'],
    ['.room-card-item','layout select'],['[data-card-choice]','card choose'],['[data-switch]','card editor'],
    ...['rename','duplicate','transfer','remove','library','add-type','paste'].map(code=>[`button[data-room-action="${code}"]`,'room '+code]),
    ...['custom','design','rename','duplicate','save-library','copy','transfer','left','right','remove'].map(code=>[`button[data-side-action="${code}"]`,'card '+code]),
    ['#position-test-toggle','position test'],['#position-mobile-options','position options'],
    ['#position-nav-toggle','position navigation'],['#position-touch-mode','position mode'],
    ['#position-mobile-select,#position-mobile-select-all','position select'],
    ['.card-workspace button','card command'],['.rotapfel-position-overlay button','position command']
  ];
  const requests=new Map([
    ['dashboards','overview load'],['create','overview create'],['update','overview update'],['delete','overview delete'],
    ['save_layout','layout save'],['restore_backup','overview restore'],['restore_version','versions restore'],
    ['begin_publication','publication begin'],['end_publication','publication end'],['publication_visibility','publication visibility'],
    ['save_custom_card_policy','resources save'],['save_design_templates','design save'],['save_layout_templates','layout templates'],
    ['save_card_library','library save'],['preview_lovelace_import','import preview'],['commit_lovelace_import','import commit']
  ]);
  const controller=new AbortController(),{signal}=controller;
  const limit=100,lifetime=15*60*1000,events=[];
  const origin=performance.now(),wall=Date.now();
  // Include time asleep even where the monotonic clock stops during suspend.
  let elapsed=0,timer,enabled=true;
  const now=()=>elapsed=Math.max(elapsed,performance.now()-origin,Date.now()-wall);
  const maintain=()=>{
    clearTimeout(timer);
    const cutoff=now()-lifetime;
    let dropped=false;
    while(events.length&&(events.length>limit||events[0].at<=cutoff)){
      events.shift();dropped=true;
    }
    if(events.length)timer=setTimeout(maintain,Math.ceil(events[0].at-cutoff));
    if(dropped)history.onDrop?.();
  };
  const clear=()=>{
    clearTimeout(timer);events.length=0;history.onDrop?.();
  };
  const start=(command,impulse,result='open')=>{
    if(!enabled||!command)return;
    const row={at:now(),command,impulse,result};
    events.push(row);maintain();return row;
  };
  const history={
    get enabled(){return enabled;},
    setRecording(value){enabled=!!value&&!signal.aborted;clear();},
    clear,
    read(){
      maintain();
      return events.map(row=>`+${Math.floor(row.at/1000)}s ${row.command} ${row.impulse} start ${row.result}`).join('\n');
    },
    request(action){
      const row=start(requests.get(action),'request');
      if(!row)return;
      // A late completion cannot restore a discarded entry.
      return ok=>{if(events.includes(row))row.result=ok?'ok':'error';};
    },
    disconnect(){controller.abort();enabled=false;clear();history.onDrop=null;}
  };
  start('manager open','session','ok');
  // Capture before the handler, including when a handler never completes
  // dispatch. Reaching bubble means delivered, not success of an operation.
  const clicks=new WeakMap();
  root.addEventListener('click',event=>{
    const target=event.target;
    if(!enabled||!target.closest||target.closest('.feedback-dialog,[data-external-card],[data-editor],.editor-card-preview'))return;
    const match=commands.find(([selector])=>target.closest(selector));
    if(match)clicks.set(event,start(match[1],event.pointerType==='touch'?'touch':event.detail?'click':'activate'));
  },{signal,capture:true});
  root.addEventListener('click',event=>{
    const row=clicks.get(event);
    if(row)row.result='delivered';
    clicks.delete(event);
  },{signal});
  return history;
}

class RotapfelDashboardManager extends HTMLElement {
  t(de, en) { return rotapfelLanguage(this._hass, this._country) === 'de' ? de : en; }
  set hass(v) {
    if(!v?.user?.id||this._hass?.user?.id!==v.user.id)this.endSession();
    this._hass=v;
    if(!v)return;
    this.startSession();this.syncManagerTheme();
    if(!this._loaded){this._loaded=true;this.load();}else{this.refreshStates();}
  }
  startSession(){
    if(this.isConnected&&this.shadowRoot&&this._hass?.user?.id&&!this._session&&!this._pageHidden)
      this._session=rotapfelSession(this.shadowRoot);
  }
  endSession(){
    this._closeFeedback?.();
    this._session?.disconnect();this._session=null;
    this._lastPreviewDiagnostic=null;
  }
  connectedCallback(){
    this.refreshCustomCardCatalog();this.render();this.installMobileButtonTouchFix();window.rotapfelInstallSidebarLogo?.();
    this._pageHidden=false;this.startSession();
    this._pageEvents?.abort();this._pageEvents=new AbortController();
    const {signal}=this._pageEvents;
    window.addEventListener('pagehide',()=>{this._pageHidden=true;this.endSession();},{signal});
    window.addEventListener('pageshow',()=>{this._pageHidden=false;this.startSession();},{signal});
  }
  // Alpha 13.7.105: iOS Safari sometimes fails to synthesize a click on
  // controls inside nested scrolling / fixed Home Assistant shadow panels.
  // Handle a stationary touch directly, while leaving scroll gestures native.
  // This is intentionally scoped to manager controls, not the dashboard cards.
  installMobileButtonTouchFix(){
    if(this._mobileButtonTouchFixInstalled||!this.shadowRoot)return;
    this._mobileButtonTouchFixInstalled=true;
    let start=null;
    const eligible=target=>{
      if(!window.matchMedia('(max-width: 767px)').matches)return null;
      const button=target?.closest?.('button');
      if(!button||button.disabled||button.closest('.position-tile,.canvas-preview,.external-card-slot'))return null;
      return button;
    };
    // Ignore a native iOS click immediately following our touch fallback.
    // Capture runs before the individual toggle handlers, preventing double toggles.
    let syntheticTouchClick=null;
    this.shadowRoot.addEventListener('click',ev=>{
      if(!syntheticTouchClick)return;
      const target=syntheticTouchClick.button;
      if(performance.now()-syntheticTouchClick.at>900){syntheticTouchClick=null;return;}
      if(ev.isTrusted&&(ev.target===target||target.contains(ev.target))){
        ev.preventDefault();ev.stopImmediatePropagation();syntheticTouchClick=null;
      }
    },true);
    this.shadowRoot.addEventListener('touchstart',ev=>{
      start=null;
      if(ev.touches.length!==1)return;
      const t=ev.touches[0];
      const button=eligible(ev.target)||this.mobileButtonAtPoint(t.clientX,t.clientY,ev.target);
      if(!button)return;
      start={button,x:t.clientX,y:t.clientY,moved:false};
    },{capture:true,passive:true});
    this.shadowRoot.addEventListener('touchmove',ev=>{
      if(!start||!ev.touches.length)return;
      const t=ev.touches[0];
      if(Math.hypot(t.clientX-start.x,t.clientY-start.y)>12)start.moved=true;
    },{capture:true,passive:true});
    this.shadowRoot.addEventListener('touchcancel',()=>{start=null;},{capture:true,passive:true});
    this.shadowRoot.addEventListener('touchend',ev=>{
      const gesture=start;start=null;
      if(!gesture||gesture.moved||ev.changedTouches.length!==1)return;
      const t=ev.changedTouches[0];
      if(Math.hypot(t.clientX-gesture.x,t.clientY-gesture.y)>12)return;
      const button=gesture.button;
      if(!button.isConnected||button.disabled)return;
      const rect=button.getBoundingClientRect();
      if(t.clientX<rect.left-8||t.clientX>rect.right+8||t.clientY<rect.top-8||t.clientY>rect.bottom+8)return;
      // Prevent a second delayed synthetic click from iOS Safari.
      ev.preventDefault();
      syntheticTouchClick={button,at:performance.now()};
      button.click();
    },{passive:false});
  }
  // Resolve the actual rectangular hit area, including padding. Some iOS
  // WebKit shadow/scroll combinations report the text node's neighbour as target.
  mobileButtonAtPoint(x,y,target){
    if(target?.closest?.('input,select,textarea,a,summary,[contenteditable],.position-tile,.external-card-slot'))return null;
    const candidates=[...this.shadowRoot.querySelectorAll('button')].filter(button=>{
      if(button.disabled||button.closest('.position-tile,.canvas-preview,.external-card-slot'))return false;
      const css=getComputedStyle(button),r=button.getBoundingClientRect();
      return css.display!=='none'&&css.visibility!=='hidden'&&css.pointerEvents!=='none'&&r.width>0&&r.height>0&&x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom;
    });
    // Ambiguous overlapping buttons are not safe to activate.
    return candidates.length===1?candidates[0]:null;
  }
  openHASidebar(){
    // Home Assistant listens to this composed event from custom panels.
    if(canShowRotapfelSidebar(this._hass,null,location.search))this.dispatchEvent(new Event('hass-toggle-menu',{bubbles:true,composed:true}));
  }
  disconnectedCallback(){
    this._pageEvents?.abort();this.endSession();
    this._unbindManagerWindow?.();this._unbindManagerWindow=null;this._overviewWindowState=null;
    this._editorImage?.();this._positionImage?.();
    this.shadowRoot?.querySelector('dialog.card-workspace')?.remove();
    this._positionEditor?.close();
    this._previewResizeObserver?.disconnect();
    this._canvasCardObserver?.disconnect();
    this._roomCardObserver?.disconnect();
  }
  esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
  cardKind(c){return c.type==='label'?'label':c.type==='custom'?'custom':'placeholder';}
  cardKindLabel(c){
    const kind=this.cardKind(c);
    return kind==='label'?this.t("Beschriftung","Label"):kind;
  }
  cardHeightLabel(c){return this.design(c).height+'px';}
  validResourceUrl(url){
    if(typeof url!=='string')return false;
    // Local-only resources. Absolute URLs, data:, javascript: and protocol-relative paths are disallowed.
    return /^\/(?:local|hacsfiles|frontend_latest|rotapfel_dashboard_manager)\/[A-Za-z0-9_./?=&%+~-]+$/.test(url)&&!url.includes('..');
  }
  isSelectableCustomType(type){
    return typeof type==='string'&&type.startsWith('custom:')&&![
      'custom:rotapfel-entity-card','custom:rotapfel-simple-thermcard','custom:rotapfel-simple-thermostatcard',
      'custom:rotapfel-canvas-card','custom:rotapfel-label-card','custom:rotapfel-dashboard-manager',
      'custom:rotapfel-shared-dashboards'
    ].includes(type.toLowerCase());
  }
  async loadCustomCardPolicy(){
    const result=await this.api('custom_card_policy');
    this._customCardAllowed=Array.isArray(result.allowed)?result.allowed:[];
    return this._customCardAllowed;
  }
  allowedCustomTypes(types){const allowed=new Set([...(this._customCardAllowed||[])]);return types.filter(t=>this.isSelectableCustomType(t)&&allowed.has(t));}
  dashboardFeedbackAreas(){
    const cancel=['cancel','Abbrechen','Cancel'],close=['close','Schließen','Close'];
    const files=[['project','Projekt sichern','Back up project'],['backup','JSON sichern','Back up JSON'],
      ['restore','Dashboard wiederherstellen','Restore dashboard'],['import','Rotapfel-Sicherung importieren','Import Rotapfel backup']];
    const publication=[['publish','Veröffentlichen','Publish'],['update','Veröffentlichung aktualisieren','Update publication'],
      ['repair','Kopie veröffentlichen','Publish copy'],['access','Veröffentlichungsmodus ändern','Change publishing mode'],
      ['open','Dashboard öffnen','Open dashboard'],['remove','Veröffentlichung entfernen','Remove publication']];
    return [
      ['overview','Dashboard-Verwaltung','Dashboard management',[
        ['create','Dashboard erstellen','Create dashboard'],['name','Dashboard-Name eingeben','Enter dashboard name'],
        ['profile','Standard-Geräteprofil wählen','Select default device profile'],['save','Speichern','Save'],cancel,
        ['search','Dashboard suchen','Search dashboards'],['filter','Nach Veröffentlichung filtern','Filter by publication'],
        ['sort','Dashboards sortieren','Sort dashboards'],['table','Tabelle anzeigen','Show table'],['tiles','Kacheln anzeigen','Show cards'],
        ['layout','Layout bearbeiten','Edit layout'],['more','Mehr öffnen','Open More'],['order','Tabs und Räume sortieren','Reorder tabs and rooms'],
        ['edit','Dashboard umbenennen','Rename dashboard'],['duplicate','Dashboard duplizieren','Duplicate dashboard'],
        ['history','Versionen öffnen','Open versions'],...publication,['delete','Dashboard endgültig löschen','Delete dashboard permanently'],
        ['confirm','Löschen mit Veröffentlichung bestätigen','Confirm deletion including publication'],
        ['options','Optionen öffnen','Open options'],['language','Sprache wechseln','Change language'],['reload','Frontend neu laden','Reload frontend'],
        ['resources','Custom-Card-Ressourcen öffnen','Open custom card resources'],['ha','HA-Dashboard importieren','Import HA dashboard'],
        ['export','YAML exportieren','Export YAML'],...files,['report','Fehler melden','Report a bug'],['test','Änderungen testen','Test changes'],
        ['bugTest','Fehlermeldung testen','Test bug report'],['sidebar','HA-Seitenleiste öffnen','Open HA sidebar'],
        ['panes','Reiter wechseln','Switch panels'],['keyboard','Reiter per Pfeiltasten, Pos1 oder Ende wechseln','Switch panels with arrows, Home or End'],
        ['escape','Mit Escape schließen oder Fokus zurücksetzen','Close or return focus with Escape'],
        ['touch','Schaltfläche antippen','Tap a button'],['scroll','Spalte scrollen','Scroll a column'],['resize','Fenstergröße ändern','Resize window']]],
      ['publication','Veröffentlichung und Zugriff','Publication and access',[
        ...publication,['mode','Zugriff auswählen','Choose access'],['admin','Nur Administratoren wählen','Select administrators only'],
        ['users','Alle angemeldeten Benutzer wählen','Select all signed-in users'],['visibility','Sichtbarkeit bei Veröffentlichung wählen','Select visibility on publication'],
        ['original','Originalregeln beibehalten','Keep original rules'],['override','Erweiterte Sichtbarkeit bestätigen','Confirm expanded visibility'],
        ['rule','Regel bearbeiten','Edit rule'],['replace','Regel ersetzen','Replace rule'],['card','Betroffene Karte öffnen','Open affected card'],
        ['check','Veröffentlichung erneut prüfen','Recheck publication'],['apply','Übernehmen','Apply'],['confirm','Veröffentlichung bestätigen','Confirm publication'],cancel]],
      ['resources','Custom-Card-Ressourcen','Custom card resources',[
        ['search','Karten suchen','Search cards'],['refresh','Erneut suchen','Search again'],['type','Kartentyp ergänzen','Add card type'],
        ['allow','Kartentyp freigeben','Allow card type'],['deny','Freigabe aufheben','Revoke approval'],['all','Alle auswählen','Select all'],
        ['none','Alle abwählen','Deselect all'],['save','Speichern','Save'],['outside','Außerhalb tippen','Tap outside'],close]],
      ['versions','Versionen und Abgleich','Versions and comparison',[
        ['name','Sicherungspunkt benennen','Name restore point'],['create','Sicherungspunkt erstellen','Create restore point'],
        ['select','Gespeicherte Version wählen','Select saved version'],['left','Version A wählen','Choose version A'],['right','Version B wählen','Choose version B'],
        ['compare','Versionen vergleichen','Compare versions'],['details','Kartenänderungen aufklappen','Expand card changes'],
        ['comparisonClose','Vergleich schließen','Close comparison'],['restore','Version wiederherstellen','Restore version'],
        ['delete','Sicherungspunkt löschen','Delete restore point'],close]],
      ['backup','Sicherung und Wiederherstellung','Backup and restore',[
        ...files,['file','Sicherungsdatei auswählen','Select backup file'],['name','Wiederhergestellte Kopie benennen','Name restored copy'],
        ['copy','Als Kopie importieren','Import as a copy'],['overwrite','Dashboard überschreiben und vorher sichern','Replace dashboard and save restore point'],
        ['restoreProject','Projekt als unabhängige Dashboards wiederherstellen','Restore project as independent dashboards'],cancel]],
      ['import','Import und Export','Import and export',[
        ['ha','HA-Dashboard importieren','Import HA dashboard'],['source','Quelle wechseln','Switch source'],['direct','Dashboard aus Home Assistant wählen','Select dashboard from Home Assistant'],
        ['yaml','Dashboard-YAML einfügen','Paste dashboard YAML'],['path','Quellpfad für interne Links eingeben','Enter source path for internal links'],
        ['name','Name der Kopie ändern','Change copy name'],['profile','Zielprofil wählen','Select target profile'],['visibility','Sichtbarkeit bei Veröffentlichung wählen','Choose visibility on publication'],
        ['confirm','Sichtbarkeit bestätigen','Confirm visibility'],['preview','Importvorschau anzeigen','Preview import'],['save','Als neues Layout speichern','Save as new layout'],
        ['file','Datei auswählen','Select file'],...files,['export','YAML exportieren','Export YAML'],cancel]]
    ];
  }
  async resourceManager(){
    const overlay=document.createElement('div');
    overlay.classList.add('manager-popup');overlay.style.cssText='position:fixed;inset:0;background:#0009;z-index:9999;display:grid;place-items:center;padding:16px';
    overlay.innerHTML=`<div style="background:var(--card-background-color,#fff);color:var(--primary-text-color,#222);padding:22px;border-radius:14px;width:min(720px,96vw);max-height:90vh;overflow:auto"><h2>${this.t("Custom-Card-Ressourcen","Custom card resources")}</h2><p class="muted">${this.t("Lese Home-Assistant-Ressourcen …","Reading Home Assistant resources …")}</p></div>`;
    this.shadowRoot.appendChild(overlay);
    let selected=new Set(),catalog=[],query="";
    const draw=()=>{
      if(!overlay.isConnected)return;
      overlay.firstElementChild.innerHTML='<h2>'+this.t('Custom-Card-Ressourcen','Custom card resources')+'</h2><div class="actions"><button id="resource-save">'+this.t('Speichern','Save')+'</button><button class="secondary" id="resource-refresh">'+this.t('Erneut suchen','Search again')+'</button><button class="secondary" id="resource-close">'+this.t('Schließen','Close')+'</button></div><p id="resource-error" class="error"></p>';
      const panel=document.createElement('section');
      panel.innerHTML='<h3>'+this.t('Freigabe für den Layoutmanager','Layout manager allowlist')+'</h3><p>'+this.t('Wähle die verfügbaren Custom Cards aus.','Select the available custom cards.')+'</p><input id="allow-search" type="search" aria-label="'+this.t('Karten suchen','Search cards')+'" placeholder="'+this.t('Karten suchen','Search cards')+'"><div class="actions"><button id="allow-all" class="secondary">'+this.t('Alle auswählen','Select all')+'</button><button id="allow-none" class="secondary">'+this.t('Alle abwählen','Deselect all')+'</button></div><div id="allow-list" style="max-height:35vh;overflow:auto"></div><p id="allow-count"></p>';
      overlay.querySelector('.actions').before(panel);
      const search=panel.querySelector('#allow-search');search.value=query;
      const manual=document.createElement('input');manual.setAttribute('aria-label',this.t('Custom-Card-Typ','Custom card type'));manual.placeholder='custom:example-card';const addButton=document.createElement('button');addButton.className='secondary';addButton.textContent=this.t('Kartentyp ergänzen','Add card type');panel.append(manual,addButton);addButton.onclick=()=>{const t='custom:'+manual.value.trim().toLowerCase().replace(/^custom:/,'');if(!this.isSelectableCustomType(t)||!/^custom:[a-z][a-z0-9-]*-[a-z0-9-]+$/.test(t))return;catalog=[...new Set([...catalog,t])].sort();selected.add(t);query='';search.value='';manual.value='';drawList();};
      const drawList=()=>{const list=panel.querySelector('#allow-list');list.replaceChildren();for(const t of catalog.filter(t=>t.toLowerCase().includes(query.toLowerCase()))){const label=document.createElement('label');label.style.cssText='display:flex;align-items:center;gap:8px;padding:6px';const input=document.createElement('input');input.type='checkbox';input.style.width='auto';input.checked=selected.has(t);input.onchange=()=>{if(input.checked)selected.add(t);else selected.delete(t);count();};label.append(input,document.createTextNode(t+' · '+(customElements.get(t.slice(7))?this.t('Im Browser geladen','Loaded in browser'):this.t('Noch nicht im Browser geladen','Not yet loaded in browser'))));list.append(label);}count();};
      const count=()=>{panel.querySelector('#allow-count').textContent=this.t('Zusätzlich freigegeben: ','Additionally allowed: ')+selected.size;};
      search.oninput=()=>{query=search.value;drawList();};
      panel.querySelector('#allow-all').onclick=()=>{selected=new Set(catalog);drawList();};
      panel.querySelector('#allow-none').onclick=()=>{selected.clear();drawList();};drawList();
      overlay.querySelector('#resource-close').onclick=()=>overlay.remove();
      overlay.querySelector('#resource-refresh').onclick=async()=>{catalog=[...new Set([...await this.refreshCustomCardCatalog(true),...selected])].filter(t=>this.isSelectableCustomType(t)).sort();draw();};
      overlay.querySelector('#resource-save').onclick=async()=>{
        try{const result=await this.api('save_custom_card_policy',{allowed:[...selected]});this._customCardAllowed=result.allowed;overlay.remove();this.render();}
        catch(err){overlay.querySelector('#resource-error').textContent=this.t("Speichern nicht möglich: ","Could not save: ")+String(err);}
      };
    };
    overlay.addEventListener('click',ev=>{if(ev.target===overlay)overlay.remove();});
    try{const policy=await this.loadCustomCardPolicy();selected=new Set(policy);catalog=[...new Set([...await this.refreshCustomCardCatalog(true),...selected])].filter(t=>this.isSelectableCustomType(t)).sort();draw();}catch(err){overlay.firstElementChild.textContent=this.t('Kartenfreigabe konnte nicht geladen werden: ','Could not load card allowlist: ')+String(err);overlay.onclick=()=>overlay.remove();}
  }
  async loadCustomResourceModule(url,retry=false){
    if(!this.validResourceUrl(url))throw Error(this.t("Ungültige Ressource: ","Invalid resource: ")+url);
    const cache=RotapfelDashboardManager._externalLoads ||= new Map();
    const failed=RotapfelDashboardManager._failedExternalLoads ||= new Set();
    if(failed.has(url)&&!retry)throw Error(this.t("Ressource konnte nicht geladen werden: ","Resource failed to load: ")+url);
    if(!cache.has(url)){
      cache.set(url,new Promise((resolve,reject)=>{
        const script=document.createElement('script');
        script.type='module';
        if(failed.has(url)){
          const retryUrl=new URL(url,document.baseURI);
          retryUrl.searchParams.set('rotapfel_retry',String(Date.now()));
          script.src=retryUrl.href;
        }else script.src=url;
        script.onload=resolve;
        script.onerror=()=>{script.remove();reject(new Error(this.t("Ressource nicht erreichbar: ","Resource unavailable: ")+url));};
        document.head.appendChild(script);
      }));
    }
    const pending=cache.get(url);
    try{await pending;failed.delete(url);}catch(err){
      if(cache.get(url)===pending){cache.delete(url);failed.add(url);}
      throw err;
    }
  }
  async discoverCustomCardTypes(force=false){
    if(!force&&this._customCardCatalog?.length)return this._customCardCatalog;
    const types=new Set();
    const add=(tag,explicit=false)=>{
      tag=String(tag||'').trim().replace(/^custom:/,'').toLowerCase();
      if((explicit&&/^[a-z][a-z0-9-]*-[a-z0-9-]+$/.test(tag))||/^[a-z][a-z0-9-]*-card(?:-pro)?$/.test(tag)||/^[a-z][a-z0-9-]*-entities$/.test(tag))
        if(this.isSelectableCustomType('custom:'+tag))types.add('custom:'+tag);
    };
    // Lovelace custom cards may register metadata in the global customCards
    // catalog, even when the browser cannot enumerate customElements.
    for(const item of (Array.isArray(window.customCards)?window.customCards:[])){
      add(item?.type,true);
      add(item?.name?.toLowerCase().replace(/\s+/g,'-'));
    }
    if(typeof customElements.getNames==='function')
      for(const name of customElements.getNames())add(name);
    // Include card types already configured in this manager, even when their
    // resource is not loaded in the current browser session.
    for(const dashboard of (this.items||[]))
      for(const tab of (dashboard.tabs||[]))
        for(const room of (tab.rooms||[]))
          for(const card of (room.cards||[])){
            const type=card.custom_config?.type;
            if(typeof type==='string'&&type.startsWith('custom:'))add(type,true);
          }
    try{
      const response=await this._hass.callWS({type:'lovelace/resources'});
      const resources=Array.isArray(response)?response:Array.isArray(response?.resources)?response.resources:[];
      for(const item of resources){
        const url=String(typeof item==='string'?item:item?.url||'').toLowerCase();
        if(!this.validResourceUrl(url))continue;
        // Many Marketplace/HACS resources use their card's element name as
        // the JS bundle filename. Infer only clear -card filenames.
        const filename=url.split('?')[0].split('/').pop()?.replace(/\.(?:min\.)?m?js$/,'');
        if(filename)add(filename);
      }
    }catch(err){console.warn('Rotapfel: Custom-Card-Katalog',err);}
    // Read-only Marketplace reconciliation. Marketplace lists installed
    // repositories, not individual custom-element tags; never treat a
    // repository name as a guaranteed usable card type.
    try{
      const repositories=await this._hass.callWS({type:'marketplace/repositories/list',categories:['plugin']});
      const entries=Array.isArray(repositories)?repositories:repositories?.repositories||[];
      if(Array.isArray(entries)){
        const installed=entries.filter(item=>item?.installed===true||!!item?.installed_version);
        for(const item of installed){for(const value of [item.full_name?.split('/').pop(),item.name,item.file_name]){const tag=String(value||'').toLowerCase().replace(/\.(?:min\.)?m?js$/,'').replace(/\s+/g,'-');add(tag);}}
        const resourcesResponse=await this._hass.callWS({type:'lovelace/resources'});
        const resourceList=Array.isArray(resourcesResponse)?resourcesResponse:Array.isArray(resourcesResponse?.resources)?resourcesResponse.resources:[];
        const resourceUrls=resourceList.map(item=>String(typeof item==='string'?item:item?.url||'').toLowerCase());
        this._marketplaceCardReport={
          installed:installed.length,
          matched:installed.filter(item=>{
            const candidates=[item.full_name?.split('/').pop(),item.name,item.file_name]
              .filter(Boolean).map(value=>String(value).toLowerCase().replace(/\.(?:min\.)?m?js$/,''));
            return candidates.some(value=>value.length>3&&resourceUrls.some(url=>url.includes(value)));
          }).length,
          repositories:installed.map(item=>({name:item.name||item.full_name||item.id,full_name:item.full_name,installed_version:item.installed_version}))
        };
      }
    }catch(err){
      // Non-admin users or older HA versions may not expose this endpoint.
      this._marketplaceCardReport=null;
      console.info('Rotapfel: Marketplace-Abgleich nicht verfügbar',err);
    }
    this._customCardCatalog=[...types].sort((a,b)=>a.localeCompare(b,'de'));
    return this._customCardCatalog;
  }
  refreshCustomCardCatalog(force=false){
    if(!this._hass)return Promise.resolve(this._customCardCatalog||[]);
    const now=Date.now();
    if(this._customCardCatalogPending)return this._customCardCatalogPending;
    if(!force&&this._customCardCatalogUpdatedAt&&now-this._customCardCatalogUpdatedAt<60000)
      return Promise.resolve(this._customCardCatalog||[]);
    this._customCardCatalogPending=this.discoverCustomCardTypes(true)
      .then(types=>{this._customCardCatalogUpdatedAt=Date.now();return types;})
      .catch(err=>{console.warn('Rotapfel: Automatischer Kartenabgleich',err);return this._customCardCatalog||[];})
      .finally(()=>{this._customCardCatalogPending=null;});
    return this._customCardCatalogPending;
  }
  async loadRegisteredCardMod(){
    // The manager can be the first panel opened, before Lovelace loads its resources.
    if(customElements.get('card-mod'))return 'ready';
    if(!this._hass?.callWS)return 'unknown';
    try{
      const data=await this._hass.callWS({type:'lovelace/resources'});
      const rows=Array.isArray(data)?data:data?.resources;
      if(!Array.isArray(rows))return 'unknown';
      const urls=new Set(rows.filter(r=>!r?.type||r.type==='module')
        .map(r=>typeof r==='string'?r:r?.url)
        .filter(url=>this.validResourceUrl(url)&&/\/(?:lovelace-)?card-mod(?:\.min)?\.js(?:\?|$)/i.test(url)));
      if(customElements.get('card-mod'))return 'ready';
      if(urls.size!==1)return urls.size?'unknown':'missing';
      const [url]=urls;
      const path=new URL(url,location.href).pathname;
      if(!Array.from(document.scripts).some(script=>script.src&&new URL(script.src).pathname===path)){
        await this.loadCustomResourceModule(url);
      }
      return customElements.get('card-mod')?'ready':'waiting';
    }catch{return 'unknown';}
  }
  async ensureGenericCustomResource(tag,retry=false){
    if(customElements.get(tag))return true;
    if(!/^[a-z][a-z0-9-]*-[a-z0-9-]+$/.test(tag))throw Error(this.t("Ungültiger Custom-Card-Typ: ","Invalid custom card type: ")+tag);
    let response;
    try{response=await this._hass.callWS({type:'lovelace/resources'});}
    catch(err){throw Error(this.t("Lovelace-Ressourcen konnten nicht gelesen werden: ","Could not read Lovelace resources: ")+String(err));}
    const list=Array.isArray(response)?response:Array.isArray(response?.resources)?response.resources:[];
    const urls=[...new Set(list.map(item=>typeof item==='string'?item:item?.url).filter(url=>this.validResourceUrl(url)))];
    if(!urls.length){try{await this.nativeCardEditorHass();}catch{}if(customElements.get(tag))return true;}
    if(!urls.length)throw Error(this.t("Keine Lovelace-Ressource für ","No Lovelace resource for ")+tag+this.t(" gefunden. Bitte unter Einstellungen → Dashboards → Ressourcen prüfen."," found. Check Settings → Dashboards → Resources."));
    const failures=[];
    for(const url of urls){
      try{await this.loadCustomResourceModule(url,retry);}catch(err){failures.push(url+': '+String(err));continue;}
      if(customElements.get(tag))return true;
    }
    if(typeof customElements.whenDefined==='function'){
      await Promise.race([customElements.whenDefined(tag),new Promise(resolve=>setTimeout(resolve,400))]);
      if(customElements.get(tag))return true;
    }
    if(failures.length)throw Error(this.t("Kartenressource konnte nicht vollständig geladen werden: ","Card resource could not be fully loaded: ")+tag+' — '+failures.join('; '));
    throw Error(this.t("Ressource geladen, aber ","Resource loaded, but ")+tag+this.t(" wurde nicht registriert. Geprüfte Ressourcen: "," was not registered. Resources checked: ")+urls.join(', '));
  }
  async nativeCardHelpers(){
    if(typeof window.loadCardHelpers!=='function'){
      // A direct link to the manager does not load the Lovelace panel.
      // Let HA import its own matching module without changing the route.
      let ancestor=this;
      while(ancestor&&ancestor.localName!=='partial-panel-resolver'){
        ancestor=ancestor.parentElement||ancestor.getRootNode().host;
      }
      const routes=ancestor?.routerOptions?.routes;
      const path=Object.values(this._hass?.panels||{}).find(panel=>
        panel.component_name==='lovelace'&&routes?.[panel.url_path]?.tag==='ha-panel-lovelace'
      )?.url_path;
      if(path)await routes[path].load?.();
    }
    if(typeof window.loadCardHelpers!=='function')throw new RotapfelCardValidationError(
      this.t("Home Assistant konnte die Lovelace-Kartenvorschau nicht initialisieren.","Home Assistant could not initialize the Lovelace card preview."));
    return window.loadCardHelpers();
  }
  async mountExternalCard(slot,c,retry=false,{preview=false}={}){
    if(slot.dataset.loading==='1'||slot.dataset.mounted==='1')return;
    slot.dataset.loading='1';
    const isCustom=c.type==='custom';
    const cfg=c.custom_config;
    try{
      if(c.variant==='ha-native'&&isCustom){
        const helpers=await this.nativeCardHelpers();
        if(!slot.isConnected||slot.dataset.externalCard!==c.id)return;
        const el=await helpers.createCardElement(structuredClone(cfg));
        if(!slot.isConnected)return;
        if(preview&&['hui-error-card','hui-warning'].includes(el.localName)){
          throw Error(this.t("Home Assistant hat die Kartenkonfiguration abgelehnt.","Home Assistant rejected the card configuration."));
        }
        el.hass=preview?this.editorPreviewHass():this._hass;
        slot._rotapfelDesign=c.design;
        slot.replaceChildren(el);
        applyRotapfelNativeTransparency(el,c.custom_config,c.design);
        slot.dataset.mounted='1';
        if(slot.closest('.room-card-item'))requestAnimationFrame(()=>requestAnimationFrame(()=>this.fitRoomCardPreviews()));
        return;
      }
      if(isCustom){
        if(!cfg||typeof cfg.type!=='string'||!cfg.type.startsWith('custom:'))throw Error(this.t("Custom-Card-Konfiguration fehlt. Bitte Karte erneut konfigurieren.","Custom card configuration is missing. Configure the card again."));
        if(!slot.isConnected||slot.dataset.externalCard!==c.id)return;
        const tag=cfg.type.slice(7);
        // Match the published Lovelace renderer: instantiate the registered
        // custom element directly instead of the editor-only card helper.
        await this.ensureGenericCustomResource(tag,retry);
        if(!slot.isConnected||slot.dataset.externalCard!==c.id)return;
        const el=document.createElement(tag);
        if(typeof el.setConfig!=='function')throw Error(this.t('setConfig fehlt bei ','setConfig missing for ')+tag);
        el.setConfig(structuredClone(slot.closest('.position-tile')?rotapfelCardRenderConfig(cfg):cfg));
        slot.toggleAttribute('data-energy-reflow',tag==='energy-cockpit-flow-card'&&cfg.fit_screen!==true);
        if(el.localName==='hui-error-card'||el.localName==='hui-warning'){
          const message=el._error?.message||el.error?.message||el._config?.error||el._config?.message||this.t("Home Assistant hat die Kartenkonfiguration abgelehnt.","Home Assistant rejected the card configuration.");
          const resourceHint=!customElements.get(tag)?' Der Kartentyp '+tag+this.t(" ist im Browser nicht registriert. Bitte die Kartenressource in Home Assistant prüfen."," is not registered in the browser. Check the card resource in Home Assistant."):'';
          throw Error(String(message)+resourceHint);
        }
        el.hass=preview?this.editorPreviewHass():this._hass;
        slot._rotapfelDesign=c.design;
        slot.replaceChildren(el);
        slot.dataset.mounted='1';
        if(slot.closest('.room-card-item'))requestAnimationFrame(()=>requestAnimationFrame(()=>this.fitRoomCardPreviews()));
        return;
      }
    }catch(err){
      if(preview)throw err;
      if(slot.isConnected&&slot.dataset.externalCard===c.id){
        slot.textContent=`${this.t("Karte konnte nicht geladen werden:","Could not load card:")} ${String(err)}`;
        const button=document.createElement('button');
        button.type='button';
        button.textContent=this.t("Erneut laden","Retry load");
        button.onclick=event=>{
          event.stopPropagation();
          button.disabled=true;
          this.mountExternalCard(slot,c,true);
        };
        slot.append(button);
      }
    }finally{delete slot.dataset.loading;}
  }
  mountExternalCards(){
    if(!this._hass||!this.layout)return;
    const cards=this.layout.flatMap(t=>(t.rooms||[]).flatMap(r=>r.cards||[]));
    for(const slot of this.shadowRoot.querySelectorAll('[data-external-card]:not([data-editor-preview-card])')){
      const c=cards.find(x=>x.id===slot.dataset.externalCard);
      if(c)this.mountExternalCard(slot,c);
    }
  }
  // Room-list previews use their own proportional fit. Unlike the canvas,
  // their frame has no persisted dimensions and may grow with the scaled card.
  fitRoomCardPreviews(){
    const root=this.shadowRoot;
    if(!root)return;
    for(const item of root.querySelectorAll('.room-card-item')){
      const slot=item.querySelector('.external-card-slot');
      const host=slot?.firstElementChild;
      if(!slot||!host||slot.dataset.mounted!=='1')continue;
      const card=(this.layout||[]).flatMap(t=>(t.rooms||[]).flatMap(r=>r.cards||[])).find(c=>c.id===slot.dataset.externalCard);
      const kind=card?.type==='custom'?'generic_custom':null;
      if(!kind)continue;
      const preview=item.querySelector('.external-card-preview');
      if(!preview)continue;
      const stage=item.querySelector('.room-card-thumbnail');
      const available=stage.clientWidth,targetHeight=stage.clientHeight;
      if(!available||!targetHeight)continue;
      const energy=card.custom_config?.type==='custom:energy-cockpit-flow-card'&&card.custom_config.fit_screen!==true;
      // Keep Energy Cockpit out of its narrow single-column breakpoint;
      // the thumbnail is scaled after the responsive layout is resolved.
      const width=energy?Math.max(760,available):rotapfelCardStageWidth(available);
      for(const [key,value] of Object.entries({
        width:width+'px','min-width':width+'px','max-width':'none',height:'auto',
        'max-height':'none',position:'relative',overflow:'visible'
      }))slot.style.setProperty(key,value,'important');
      const measured=measureRotapfelCard(host);
      if(!measured)continue;
      applyRotapfelCardDesign(measured.surface,preview,card.design);
      const scale=Math.min(1,calculateRotapfelFit(measured.width,measured.height,available,targetHeight)?.scale||1);
      const frameWidth=Math.ceil(measured.width*scale);
      const frameHeight=Math.ceil(measured.height*scale);
      slot.style.transformOrigin='top left';
      slot.style.transform=`scale(${scale})`;
      preview.style.setProperty('width',frameWidth+'px','important');
      preview.style.setProperty('height',frameHeight+'px','important');
      preview.style.setProperty('max-height','none','important');
      preview.style.setProperty('overflow','hidden','important');
      slot.dataset.fitScale=String(scale);
    }
  }
  watchRoomCardPreviews(){
    this._roomCardObserver?.disconnect();
    const root=this.shadowRoot;
    const slots=[...(root?.querySelectorAll('.room-card-item .external-card-slot')||[])];
    if(!slots.length)return;
    let pending=false;
    const observed=new Set();
    const watch=element=>{
      if(!element||observed.has(element))return;
      observed.add(element);
      observer.observe(element);
    };
    const fit=()=>{
      if(pending)return;
      pending=true;
      requestAnimationFrame(()=>{
        pending=false;
        if(!slots.some(slot=>slot.isConnected))return;
        this.fitRoomCardPreviews();
        for(const slot of slots){
          const host=slot.firstElementChild;
          watch(host);
          watch(measureRotapfelCard(host)?.surface);
          if(host?.shadowRoot)mutations.observe(host.shadowRoot,{childList:true,subtree:true});
        }
      });
    };
    const observer=new ResizeObserver(fit);
    const mutations=new MutationObserver(fit);
    for(const slot of slots){
      watch(slot.closest('.room-card-item'));
      mutations.observe(slot,{childList:true,subtree:true});
    }
    this._roomCardObserver={disconnect(){
      observer.disconnect();
      mutations.disconnect();
    }};
    fit();
  }
  updateExternalCards(){
    for(const slot of this.shadowRoot?.querySelectorAll('[data-external-card]')||[]){
      const el=slot.firstElementChild;
      if(slot.dataset.mounted==='1'&&el&&this._hass)try{el.hass=slot.hasAttribute('data-editor-preview-card')?this.editorPreviewHass():this._hass;}catch{}
    }
  }
  design(c){const x=c.design||{};return {width:Math.min(4,Math.max(1,Number(x.width)||2)),height:Math.min(320,Math.max(76,Number(x.height)||110)),bg:/^#[0-9a-fA-F]{6}$/.test(x.bg||'')?x.bg:(this.theme==='dark'?'#293241':'#e5e7eb'),fg:/^#[0-9a-fA-F]{6}$/.test(x.fg||'')?x.fg:(this.theme==='dark'?'#f4f5f7':'#202124'),accent:/^#[0-9a-fA-F]{6}$/.test(x.accent||'')?x.accent:'#009ac4'};}
  cardVisualStyle(c){
    if(c.type==='custom')return rotapfelWrapperStyle(c.design);
    const d=this.design(c),v=c.design||{},alpha=rotapfelBackgroundAlpha(v,Math.max(0,Math.min(100,Number(v.opacity??100)))/100);
    const rgb=[1,3,5].map(i=>parseInt(d.bg.slice(i,i+2),16));
    const shadow=v.shadow==='strong'?'0 12px 26px #0006':v.shadow==='soft'?'0 4px 12px #0003':'none';
    const clamp=(n,a,b,def)=>Math.min(b,Math.max(a,Number.isFinite(Number(n))?Number(n):def));
    return `background-color:rgba(${rgb.join(',')},${alpha})!important;border:${clamp(v.border_width,0,12,0)}px solid ${/^#[0-9a-f]{6}$/i.test(v.border_color||'')?v.border_color:'#64748b'}!important;border-radius:${clamp(v.radius,0,48,12)}px!important;box-shadow:${shadow}!important;font-size:${clamp(v.font_size,10,32,14)}px;text-align:${['left','center','right'].includes(v.text_align)?v.text_align:'left'};`;
  }
  renderPreview(c){
    if(c.type==='label'){
      const vertical=c.variant==='label-vertical';
      const design=this.design(c);
      return `<div data-preview="${this.esc(c.id)}" style="${this.cardVisualStyle(c)}box-sizing:border-box;width:100%;height:100%;min-height:60px;display:grid;place-items:center;padding:8px;overflow:hidden;font-weight:700;color:${design.fg}"><span style="${vertical?'writing-mode:vertical-rl;transform:rotate(180deg);':''}white-space:pre-wrap;overflow-wrap:anywhere;text-align:center;max-width:100%;max-height:100%">${this.esc(c.title)}</span></div>`;
    }
    const e=s=>this.esc(s);
    if(c.type==='custom'){
      const design=this.design(c);
      return `<div class="card-preview external-card-preview manual-card-height" style="${this.cardVisualStyle(c)}--card-bg:${design.bg};--card-fg:${design.fg};min-height:${design.height}px;--manual-height:${design.height}px" data-preview="${e(c.id)}" data-wrapper="${c.design?.external_mode==='wrapper'?'true':'false'}"><div class="external-card-slot" data-external-card="${e(c.id)}">${this.t("Lade","Loading")} ${e(c.custom_config?.type||'Card')} …</div></div>`;
    }
    return `<div class="card-preview" data-preview="${e(c.id)}" style="${this.cardVisualStyle(c)}">${e(c.title||this.t("Platzhalter","Placeholder"))}</div>`;
  }
  refreshStates(){
    const sidebarMenu=this.shadowRoot?.querySelector('#rotapfel-ha-menu');
    if(sidebarMenu)sidebarMenu.hidden=!canShowRotapfelSidebar(this._hass,null,location.search);
    this.refreshUpdateInfo();
    const root=this.shadowRoot;if(!root||!this.layout)return;
    this.updateExternalCards();
  }
  uid(){return globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;}
  async api(action,data){
    const finish=this._session?.request(action);
    try{
      const result=await this._hass.callApi(data?'POST':'GET',`rotapfel_dashboard_manager/${action}?language=${rotapfelLanguage(this._hass,this._country)}`,data);
      finish?.(true);return result;
    }catch(error){finish?.(false);throw error;}
  }
  availableUpdate(){
    const repository='bax680/rotapfel-homeassistant-dashboard-manager';
    const updates=Object.entries(this._hass?.states||{}).filter(([id])=>id.startsWith('update.'));
    const matches=updates.filter(([id,{attributes={}}])=>{
      const link=String(attributes.release_url||'').toLowerCase();
      return link==='https://github.com/'+repository||link.startsWith('https://github.com/'+repository+'/')
        ||/^update\.rotapfel_(?:homeassistant_)?dashboard_(?:control_)?manager(?:_update)?(?:_\d+)?$/.test(id);
    });
    const active=matches.filter(([,entity])=>entity.state==='on'&&entity.attributes?.latest_version
      &&entity.attributes.latest_version!==this._installedVersion);
    return active.length===1?active[0][1].attributes.latest_version:null;
  }
  refreshUpdateInfo(){
    const installed=this.shadowRoot?.querySelector('#rotapfel-installed-version');
    const offered=this.shadowRoot?.querySelector('#rotapfel-offered-version');
    if(installed)installed.textContent=this._installedVersion||this.t("Nicht ermittelt","Unknown");
    if(offered)offered.textContent=this.availableUpdate()||this.t("Kein konkretes Update gemeldet","No update reported");
  }
  managerErrorText(error){
    const detail=[error?.body?.message,error?.body,error?.message,error?.error?.message,error]
      .find(value=>typeof value==='string'&&value.trim());
    return detail || this.t("Unbekannter Fehler.","Unknown error.");
  }
  cardEditorErrorText(error){
    if(error instanceof RotapfelCardValidationError)return error.message;
    // Only known parse diagnostics have a stable format without card content.
    const diagnostic=/^(?:Ungültiges YAML(?: \(Zeile [1-9]\d{0,8}, Spalte [1-9]\d{0,8}\))?|Invalid YAML(?: \(line [1-9]\d{0,8}, column [1-9]\d{0,8}\))?|YAML-Konfiguration fehlt oder ist zu lang|YAML configuration is missing or too long|Die Konfiguration muss ein YAML-Objekt sein|Configuration must be a YAML object|YAML enthält Werte, die sich nicht als JSON speichern lassen\.|YAML contains values that cannot be stored as JSON\.|Alle YAML-Schlüssel müssen Text sein|All YAML keys must be strings)$/u;
    const detail=[error?.body?.message,error?.body?.error?.message,error?.body,error?.error?.message,error?.message,error]
      .find(value=>typeof value==='string'&&!/[\r\n]/.test(value)&&diagnostic.test(value));
    return detail||this.t("Kartenkonfiguration konnte nicht verarbeitet werden.","The card configuration could not be processed.");
  }
  reloadVersionedFrontend(){
    if(this.dirty||this._savingLayout){
      alert(this.t('Speichere zuerst deine Änderungen.','Save your changes first.'));
      return;
    }
    const url=new URL(location.href);
    url.searchParams.set('rotapfel_reload',String(Date.now()));
    location.replace(url.href);
  }
  async load(){try{const result=await this.api('dashboards');this.items=result.dashboards;this._installedVersion=result.version;this._installedChannel=result.channel;this._country=result.country;this.error='';}catch(e){this.error=this.managerErrorText(e);}this.render();this.refreshCustomCardCatalog();}
  async act(action,data){try{this.items=(await this.api(action,data)).dashboards;this.error='';return true;}catch(e){this.error=this.managerErrorText(e);this.render();return false;}}
  tabSlug(tab){
    return (tab.name||'tab').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'tab';
  }
  tabRoute(tab){
    return this.tabSlug(tab)+'-'+String(tab.id||'').slice(0,6);
  }
  tabRoutes(tabs){
    const importedPath=tab=>/^[a-zA-Z0-9_-]+$/.test(tab.lovelaceImport?.path||'')?tab.lovelaceImport.path:null;
    const reserved=new Set(tabs.map(importedPath).filter(Boolean));
    const used=new Set(),routes=new Map();
    // Name collisions must keep their original URL suffix even after a reorder.
    const rank=tab=>Number.isSafeInteger(tab.routeRank)?tab.routeRank:Infinity;
    for(const tab of [...tabs].sort((a,b)=>rank(a)-rank(b))){
      const imported=importedPath(tab);
      const base=imported||this.tabSlug(tab);
      let path=base;
      for(let suffix=2;used.has(path)||(!imported&&reserved.has(path));suffix++)path=base+'-'+suffix;
      used.add(path);
      routes.set(tab.id,path);
    }
    return new Map(tabs.map(tab=>[tab.id,routes.get(tab.id)]));
  }
  editorBackground(container,tab,key){
    this[key]?.();
    const background=this.backgroundFor(this.canvas,tab);
    if(!background.image&&!background.color)return;
    const layer=document.createElement('div');
    layer.style.cssText='position:absolute;inset:0;pointer-events:none;z-index:-1';
    container.style.isolation='isolate';
    if(/^#[a-f0-9]{6}$/i.test(background.color||''))container.style.backgroundColor=background.color;
    styleRotapfelBackground(layer,background);
    container.prepend(layer);
    let blob;
    this[key]=()=>{
      layer.remove();
      if(blob)URL.revokeObjectURL(blob);
      this[key]=null;
    };
    void loadRotapfelBackground(layer,background,this._hass,this.shadowRoot,url=>{blob=url;});
  }
  async prepareBackground(file,profile){
    const limit=640*1024;
    if(file.size>10*1024*1024||!['image/png','image/jpeg','image/webp'].includes(file.type))
      throw Error(this.t('PNG, JPEG oder WebP bis 10 MiB auswählen.','Choose PNG, JPEG or WebP up to 10 MiB.'));
    const bitmap=await createImageBitmap(file,{imageOrientation:'from-image'});
    try{
      const pixels=bitmap.width*bitmap.height;
      if(pixels>48000000)throw Error(this.t('Zu viele Bildpunkte.','Image dimensions are too large.'));
      if(file.size<=limit&&pixels<=8000000)return file;
      const canvas=document.createElement('canvas');
      const ctx=canvas.getContext('2d');
      let scale=Math.min(1,Math.sqrt(8000000/pixels),
        Math.max((profile.width||1920)/bitmap.width,(profile.height||1080)/bitmap.height));
      for(let pass=0;pass<12;pass++,scale*=0.78){
        canvas.width=Math.max(1,Math.floor(bitmap.width*scale));
        canvas.height=Math.max(1,Math.floor(bitmap.height*scale));
        ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
        for(const quality of [.91,.78,.65]){
          const blob=await new Promise(resolve=>canvas.toBlob(resolve,file.type==='image/jpeg'?'image/jpeg':'image/webp',quality));
          if(blob&&blob.size>0&&blob.size<=limit)return blob;
        }
      }
      throw Error(this.t('Bild konnte nicht verkleinert werden.','Unable to reduce the image size.'));
    }finally{bitmap.close();}
  }
  backgroundFor(canvas,tab){
    return tab?.background??canvas?.background??{};
  }
  presentationFor(d,tab,routes=this.tabRoutes(d.tabs||[]),mode=d.publicationVisibility||'original'){
    const tabs=(d.tabs||[]).filter(item=>routes.has(item.id)&&item.lovelaceImport?.options?.subview!==true);
    const imported=tab.lovelaceImport;
    let backPath;
    if(imported?.options?.subview===true){
      const target=String(imported.options.back_path||'').split(/[?#]/,1)[0].replace(/\/$/,'');
      const sourcePrefix=imported.source?'/'+imported.source+'/':'';
      const original=sourcePrefix&&target.startsWith(sourcePrefix)?target.slice(sourcePrefix.length):target.replace(/^\.\//,'');
      const previous=(d.tabs||[]).find(item=>item!==tab&&item.lovelaceImport?.path===original);
      backPath=routes.get(previous?.id)??routes.get(tabs[0]?.id);
    }
    return {...d.canvas?.presentation,
      background:this.backgroundFor(d.canvas,tab),
      dashboardBackground:{color:d.canvas?.background?.color},
      tabs:tabs.map(item=>({...(item.showInNavigation===false?{hidden:true}:{}),
        ...(d.canvas?.presentation?.idleReturn?.enabled?{id:item.id,roomPaths:Object.fromEntries(roomRoutes(rotapfelNavigationRooms(item.rooms||[])))}:{}),
        path:routes.get(item.id),label:item.navigationLabel?.trim()||item.name||this.t('Tab','Tab'),
        icon:item.lovelaceImport?.options?.icon,
        ...(mode==='original'&&item.lovelaceImport?.visible!=null?{visible:item.lovelaceImport.visible}:{})})),
      path:routes.get(tab.id),
      ...(backPath?{backPath}:{})
    };
  }
  presentationDialog(tab,{navigation=false}={}){
    const global=this.canvas||{mode:'responsive',width:1920,height:1080,columns:12,gap:8};
    const original=this.backgroundFor(global,tab);
    const settings=global.presentation||{};
    const t=(de,en)=>this.t(de,en),e=value=>this.esc(value);
    const options=(pairs,value)=>pairs.map(([key,label])=>`<option value="${key}" ${key===value?'selected':''}>${e(label)}</option>`).join('');
    const tabStyleFields=[
      ['color',t('Schriftfarbe','Text color')],
      ['activeColor',t('Schriftfarbe aktiv','Active text color')],
      ['frameBackground',t('Hintergrundfarbe des Navigationsrahmens','Navigation frame background color')],
      ['background',t('Hintergrundfarbe der Navigationsbuttons und -symbole','Navigation button and icon background color')],
      ['activeBackground',t('Hintergrundfarbe des ausgewählten Navigationselements','Selected navigation item background color')],
      ['fontSize',t('Schriftgröße (px)','Font size (px)'),10,36],
      ['padding',t('Innenabstand (px)','Padding (px)'),4,24]
    ];
    const navigationBackground=key=>['frameBackground','background','activeBackground'].includes(key);
    const themeColor=(key,id,variant)=>{
      if(id!=='background'&&navigationBackground(key)){
        const dashboardColor=dialog.isConnected?(get('bg-color-default').checked?'':get('bg-color').value):original.color;
        if(key==='activeBackground'){
          const picker=dialog.isConnected&&get(id+'-background');
          const custom=picker&&!get(id+'-background-default').checked;
          if(custom)return picker.value;
          const saved=(id==='room-tab-style'?settings.roomTabStyle:settings.navigationStyle)?.background;
          if(!dialog.isConnected&&/^#[a-f0-9]{6}$/i.test(saved||''))return saved;
        }
        if(/^#[a-f0-9]{6}$/i.test(dashboardColor||''))return dashboardColor;
        return themeColor('background','background','plain');
      }
      const room=id==='room-tab-style';
      const filled=variant==='pill'||(room&&!variant);
      const savedStyle=room?settings.roomTabStyle:settings.navigationStyle;
      const activeFill=id!=='background'&&(dialog.isConnected
        ?!get(id+'-activeBackground-default')?.checked
        :Boolean(normalizeRotapfelTabStyle(savedStyle).activeBackground));
      const prop=key==='color'?'--primary-text-color':key==='activeColor'
        ?(filled&&activeFill?'--text-primary-color':'--primary-color')
        :'--primary-background-color';
      const fallback=prop==='--primary-color'?'#03a9f4':prop==='--primary-text-color'?'#222222':'#ffffff';
      const probe=document.createElement('span');
      probe.style.color='var('+prop+','+fallback+')';
      this.shadowRoot.append(probe);
      const rgb=getComputedStyle(probe).color.match(/\d+/g);
      probe.remove();
      return rgb&&rgb.length>=3?'#'+rgb.slice(0,3).map(n=>Number(n).toString(16).padStart(2,'0')).join(''):fallback;
    };
    const styleControls=(id,title,value)=>{
      const style=normalizeRotapfelTabStyle(value);
      return `<fieldset><legend>${title}</legend>
        <label>${t('Stil','Style')}<select id="${id}-variant">${options([
          ['',t('Standard','Default')],['underline',t('Unterstrichen','Underlined')],
          ['pill',t('Rund','Pill')],['plain',t('Nur Text','Text only')]
        ],style.variant||'')}</select></label>
        ${tabStyleFields.map(([key,label,min,max])=>min
          ?`<label>${label}<input type="number" id="${id}-${key}" value="${e(style[key]??'')}"
            min="${min}" max="${max}" step="1" placeholder="${t('Standard','Default')}"></label>`
          :`<div>
            <label>${label} <input type="color" id="${id}-${key}" value="${e(style[key]||themeColor(key,id,style.variant))}"></label>
            <label><input type="checkbox" id="${id}-${key}-default" style="width:auto" ${style[key]?'':'checked'}>
              ${t('Standardfarbe verwenden','Use default color')}</label>
          </div>`).join('')}
      </fieldset>`;
    };
    const dialog=document.createElement('dialog');
    dialog.style.cssText='width:min(530px,94vw);max-height:88vh;overflow:auto';
    dialog.innerHTML=`<form method="dialog">
      <h2>${tab?t('Tab-Darstellung','Tab appearance'):t('Dashboard-Darstellung','Dashboard appearance')}</h2>
      ${tab?`<label><input type="checkbox" id="bg-inherit" style="width:auto" ${tab.background?'':'checked'}> ${t('Dashboard-Hintergrund übernehmen','Use dashboard background')}</label>`:''}
      <fieldset id="background"><legend>${t('Hintergrund','Background')}</legend>
        <label>${t('Hintergrundfarbe','Background color')} <input type="color" id="bg-color" value="${/^#[a-f0-9]{6}$/i.test(original.color||'')?original.color:themeColor('background','background','plain')}"></label>
        <label><input type="checkbox" style="width:auto" id="bg-color-default" ${original.color?'':'checked'}> ${t('Theme-Farbe verwenden','Use theme color')}</label>
        <label>${t('Bild aus Home Assistant','Image from Home Assistant')}<input type="text" id="bg-image" value="${e(original.image||'')}" placeholder="/local/wallpaper.jpg"></label>
        <small>${t('Pfad aus /local/ oder eine media-source://-Bild-ID eingeben. Bei Uploads PNG, JPEG oder WebP bis 10 MiB wählen. Größere Dateien werden auf höchstens 640 KiB verkleinert.','Enter a /local/ path or a media-source:// image ID. Uploads accept PNG, JPEG or WebP up to 10 MiB. Larger files are reduced to at most 640 KiB.')}</small>
        <button type="button" id="bg-media" class="secondary">${t('Home-Assistant-Medien durchsuchen','Browse Home Assistant media')}</button>
        <div id="bg-media-list" hidden style="max-height:180px;overflow:auto" aria-live="polite"></div>
        <label>${t('Bild hochladen','Upload image')}<input type="file" id="bg-upload" accept="image/png,image/jpeg,image/webp" aria-describedby="bg-upload-notice"></label>
        <output id="bg-info" aria-live="polite"></output><img hidden id="bg-thumb" alt="" style="max-width:100%;max-height:160px">
        <p id="bg-upload-notice" class="muted"><strong>${t('Hinweis zu Hintergrundbildern','Background image notice')}</strong><br>${t('Rotapfel-Uploads erfordern eine Home-Assistant-Anmeldung oder einen kurzzeitig signierten Link. Angemeldete Benutzer können das Bild unabhängig von der Dashboard-Freigabe abrufen. Verwende keine vertraulichen Bilder.','Rotapfel uploads require a Home Assistant sign-in or a short-lived signed link. Signed-in users can access the image regardless of dashboard access. Do not use confidential images.')}</p>
        <label>${t('Bildfüllung','Image fit')}<select id="bg-size">${options([
          ['cover',t('Ausfüllen','Cover')],['contain',t('Einpassen','Contain')],['stretch',t('Strecken','Stretch')],['auto',t('Originalgröße','Original size')]
        ],original.size||'cover')}</select></label>
        <label>${t('Bildposition','Image position')}<select id="bg-position">${options([
          ['center',t('Mittig','Center')],['top',t('Oben','Top')],['bottom',t('Unten','Bottom')],['left',t('Links','Left')],['right',t('Rechts','Right')]
        ],original.position||'center')}</select></label>
        <label>${t('Wiederholung','Repeat')}<select id="bg-repeat">${options([
          ['no-repeat',t('Keine','None')],['repeat',t('Kacheln','Tile')],['repeat-x',t('Horizontal','Horizontal')],['repeat-y',t('Vertikal','Vertical')]
        ],original.repeat||'no-repeat')}</select></label>
        <label>${t('Bilddeckkraft (%)','Image opacity (%)')}<input id="bg-opacity" type="range" min="0" max="100" value="${Number.isFinite(original.opacity)?original.opacity:100}"></label>
      </fieldset>
      ${tab?`<label>${t('Tab-Beschriftung in der Navigation','Tab label in navigation')}<input id="display-tab-name" maxlength="80" value="${e(tab.navigationLabel||'')}" placeholder="${e(tab.name)}"></label>`:`
        <label><input type="checkbox" id="presentation-kiosk" style="width:auto" ${settings.kiosk?'checked':''}> ${t('Kiosk-Modus auf allen Tabs','Kiosk mode on all tabs')}</label>
        <label id="presentation-navigation-start">${t('Tab-Navigation','Tab navigation')}<select id="presentation-nav">${options([
          ['manager',t('Manager-Leiste','Manager tab strip')],['bar',t('Navigationsleiste','Navigation bar')],
          ['buttons',t('Einzelne Schaltflächen','Individual buttons')],['none',t('Keine Tab-Navigation','No tab navigation')]
        ],settings.navigation||'manager')}</select></label>
        <label id="presentation-position-label">${t('Position der Navigationsleiste','Navigation bar placement')}<select id="presentation-position">${options([
          ['center',t('Oben mittig','Top center')],['top',t('Oben links','Top left')],
          ['bottom',t('Unten mittig','Bottom center')],['left',t('Links','Left')],['right',t('Rechts','Right')]
        ],settings.navigationPosition||'center')}</select></label>
        <fieldset><legend><label><input type="checkbox" style="width:auto" id="idle-enable" ${settings.idleReturn?.enabled?'checked':''}> ${t('Nach Inaktivität zum Startbildschirm zurückkehren','Return to the start screen after inactivity')}</label></legend>
          <div id="idle-fields">
          <label>${t('Dauer','Duration')}<input type="number" min="1" required id="idle-delay" value="${Number(settings.idleReturn?.delay)||2}"></label>
          <select id="idle-unit" aria-label="${t('Einheit','Unit')}"><option value="60">${t('Minuten','Minutes')}</option><option value="1" ${settings.idleReturn?.unit===1?'selected':''}>${t('Sekunden','Seconds')}</option></select>
          <label>${t('Start-Tab','Start tab')}<select id="idle-tab"></select></label>
          <label>${t('Start-Raum','Start room')}<select id="idle-room"></select></label>
          </div></fieldset>
        <label><input type="checkbox" id="presentation-room-tabs" style="width:auto" ${settings.showRoomTabs!==false?'checked':''}> ${t('Raumauswahl anzeigen (Raumtabs)','Show room selection (room tabs)')}</label>
        <small>${t('Ohne Raumtabs erscheinen die Karten aller Räume im jeweiligen Dashboard-Tab.','Hiding room tabs displays cards from all rooms in each dashboard tab.')}</small>
        ${styleControls('navigation-style',t('Stil der Dashboard-Navigation','Dashboard navigation style'),settings.navigationStyle)}
        ${styleControls('room-tab-style',t('Stil der Raumtabs','Room tab style'),settings.roomTabStyle)}`}
      <p class="muted">${t('Mit „Layout speichern“ werden die Darstellungsoptionen dauerhaft übernommen.','Use “Save layout” to keep the appearance settings.')}</p>
      <p data-error role="alert"></p>
      <div class="actions"><button type="submit" data-apply>${t('Übernehmen','Apply')}</button><button type="button" data-cancel class="secondary">${t('Abbrechen','Cancel')}</button></div>
    </form>`;
    this.shadowRoot.append(dialog);
    const get=id=>dialog.querySelector('#'+id);
    if(!tab){
      const start=get('idle-tab'),room=get('idle-room'),enable=get('idle-enable'),delay=get('idle-delay');
      const tabs=(this.layout||[]).filter(item=>!item.lovelaceImport?.options?.subview);
      const label=item=>item.name+(item.showInNavigation===false?t(' (ausgeblendet)',' (hidden)'):'');
      start.add(new Option(t('Erster sichtbarer Tab','First visible tab'),''));
      for(const item of tabs)start.add(new Option(label(item),item.id));
      start.value=settings.idleReturn?.tabId||'';
      if(start.selectedIndex<0)start.selectedIndex=0;
      const sync=()=>{
        get('idle-fields').hidden=delay.disabled=!enable.checked;
        delay.max=Math.floor(2147483/Number(get('idle-unit').value));
        room.disabled=!get('presentation-room-tabs').checked||!start.value;
      };
      start.onchange=()=>{
        room.replaceChildren(new Option(t('Standardansicht','Default view'),''));
        for(const item of rotapfelNavigationRooms(tabs.find(v=>v.id===start.value)?.rooms||[]))room.add(new Option(label(item),item.id));
        sync();
      };
      start.onchange();
      room.value=settings.idleReturn?.roomId||'';
      if(room.selectedIndex<0)room.selectedIndex=0;
      for(const key of ['idle-enable','idle-unit','presentation-room-tabs'])get(key).addEventListener('change',sync);
    }
    const upload=get('bg-upload'),thumb=get('bg-thumb'),info=get('bg-info');
    let prepared,selected,previewUrl;
    const clearImage=()=>{
      if(previewUrl)URL.revokeObjectURL(previewUrl);
      previewUrl=prepared=selected=null;
      thumb.hidden=true;info.textContent='';
    };
    dialog.addEventListener('close',clearImage,{once:true});
    upload.onchange=async()=>{
      clearImage();
      const file=upload.files[0];
      if(!file)return;
      selected=file;
      try{
        const blob=await this.prepareBackground(file,this.effectiveCanvas(tab||{}));
        if(selected!==file||!dialog.open)return;
        prepared=blob;
        previewUrl=URL.createObjectURL(blob);
        thumb.src=previewUrl;thumb.hidden=false;
        info.textContent=Math.ceil(file.size/1024)+' KiB → '+Math.ceil(blob.size/1024)+' KiB';
      }catch(error){
        if(selected===file)info.textContent=t('Bild nicht verwendbar. ','Cannot use image. ')+error.message;
      }
    };
    const readTabStyle=id=>{
      const values={variant:get(id+'-variant').value};
      for(const [key] of tabStyleFields){
        const input=get(id+'-'+key);
        if(input.type==='number')values[key]=input.valueAsNumber;
        else if(!get(id+'-'+key+'-default').checked)values[key]=input.value;
      }
      return normalizeRotapfelTabStyle(values);
    };
    const navigationMode=get('presentation-nav');
    if(navigationMode){
      const updatePosition=()=>{get('presentation-position-label').style.display=navigationMode.value==='bar'?'':'none';};
      navigationMode.onchange=updatePosition;
      updatePosition();
      for(const id of ['navigation-style','room-tab-style']){
        for(const [key,,min] of tabStyleFields){
          if(min)continue;
          const picker=get(id+'-'+key);
          const useDefault=get(id+'-'+key+'-default');
          picker.oninput=()=>{useDefault.checked=false;};useDefault.onchange=()=>{if(useDefault.checked)picker.value=themeColor(key,id,get(id+'-variant').value);};get(id+'-variant').addEventListener('change',()=>{if(useDefault.checked)picker.value=themeColor(key,id,get(id+'-variant').value);});
        }
      }
    }
    const inherit=get('bg-inherit');
    if(inherit){
      get('background').disabled=inherit.checked;
      inherit.onchange=()=>{get('background').disabled=inherit.checked;};
    }
    const refreshNavigationColors=()=>{
      if(!navigationMode)return;
      for(const id of ['navigation-style','room-tab-style']){
        for(const [key] of tabStyleFields){
          if((navigationBackground(key)||key==='activeColor')&&get(id+'-'+key+'-default').checked){
            get(id+'-'+key).value=themeColor(key,id,get(id+'-variant').value);
          }
        }
      }
    };
    get('bg-color').oninput=()=>{get('bg-color-default').checked=false;refreshNavigationColors();};
    get('bg-color-default').onchange=refreshNavigationColors;
    dialog.addEventListener('change',event=>{
      if(/-(?:background|activeBackground)(?:-default)?$/.test(event.target.id))refreshNavigationColors();
    });
    const mediaList=get('bg-media-list');
    const browse=async (id='',parent=null)=>{
      mediaList.hidden=false;
      mediaList.textContent=t('Medien werden geladen …','Loading media …');
      try{
        const result=await this._hass.callWS({type:'media_source/browse_media',...(id?{media_content_id:id}:{})});
        mediaList.replaceChildren();
        const add=(label,action)=>{
          const button=document.createElement('button');
          button.type='button';
          button.className='secondary';
          button.textContent=label;
          button.onclick=action;
          mediaList.append(button);
        };
        if(parent!==null)add(t('Zur Medienübersicht','Back to media root'),()=>browse());
        for(const child of result.children||[]){
          if(typeof child.media_content_id!=='string'||!child.media_content_id.startsWith('media-source://'))continue;
          const image=child.media_class==='image'||/^image\//.test(child.media_content_type||'');
          if(child.can_expand)add('▸ '+child.title,()=>browse(child.media_content_id,id));
          else if(image)add(child.title,()=>{
            get('bg-image').value=child.media_content_id;
            get('bg-upload').value='';clearImage();
            mediaList.hidden=true;
          });
        }
        if(!mediaList.childElementCount)mediaList.textContent=t('Keine Bilder gefunden.','No images found.');
      }catch{
        mediaList.textContent=t('Medien konnten nicht geladen werden.','Could not load media.');
      }
    };
    get('bg-media').onclick=()=>browse();
    dialog.querySelector('[data-cancel]').onclick=()=>dialog.close();
    dialog.addEventListener('close',()=>dialog.remove(),{once:true});
    dialog.querySelector('form').onsubmit=async event=>{
      event.preventDefault();
      const apply=dialog.querySelector('[data-apply]');
      apply.disabled=true;
      try{
        const background={};
        if(!inherit?.checked){
          let image=get('bg-image').value.trim();
          const file=get('bg-upload').files[0];
          if(file){
            if(!prepared||file!==selected)throw Error(t('Warte auf die Bildvorschau oder prüfe die Datei.','Wait for the image preview or check the file.'));
            const bytes=new Uint8Array(await prepared.arrayBuffer());
            let binary='';
            for(let index=0;index<bytes.length;index+=8192)binary+=String.fromCharCode(...bytes.subarray(index,index+8192));
            image=(await this.api('upload_background',{image:btoa(binary)})).url;
          }
          if(image&&!/^(?:\/(?:local\/|api\/image\/serve\/|rotapfel_dashboard_manager\/backgrounds\/)|media-source:\/\/)/.test(image)){
            throw Error(t('Bitte einen Bildpfad aus Home Assistant eingeben.','Enter an image path from Home Assistant.'));
          }
          Object.assign(background,{
            image,color:get('bg-color-default').checked?'':get('bg-color').value,
            size:get('bg-size').value,position:get('bg-position').value,
            repeat:get('bg-repeat').value,opacity:Number(get('bg-opacity').value)
          });
        }
        if(!dialog.open)return;
        if(tab){
          if(inherit.checked){
            delete tab.background;
          }else{
            tab.background=background;
          }
          tab.navigationLabel=get('display-tab-name').value.trim();
        }else{
          this.canvas={...global,background,presentation:{...settings,
            kiosk:get('presentation-kiosk').checked,navigation:navigationMode.value,
            navigationPosition:get('presentation-position').value,
            ...(get('idle-enable').checked||settings.idleReturn?{idleReturn:{enabled:get('idle-enable').checked,
              delay:Number(get('idle-delay').value),unit:Number(get('idle-unit').value),tabId:get('idle-tab').value,roomId:get('idle-room').value}}:{}),
            showRoomTabs:get('presentation-room-tabs').checked,
            navigationStyle:readTabStyle('navigation-style'),
            roomTabStyle:readTabStyle('room-tab-style')
          }};
        }
        this._appearancePending=this.editing;
        dialog.close();
        this.dirty=true;
        this.render();
      }catch(error){
        dialog.querySelector('[data-error]').textContent=error?.body?.message||error?.message||String(error);
      }finally{apply.disabled=false;}
    };
    showRotapfelDialog(dialog);
    if(navigation){
      navigationMode?.focus({preventScroll:true});
      get('presentation-navigation-start')?.scrollIntoView({block:'start'});
    }
  }
  // Use permanent keys, not labels, indices or the controls currently mounted in the DOM.
  // Conditional commands must also be reportable after leaving their screen.
  feedbackCatalog(t){
    const lang=t('de','en')==='de'?1:2;
    const groups=[...this.dashboardFeedbackAreas(),...this.layoutFeedbackAreas(),
      ...this.positionFeedbackAreas(),...this.cardFeedbackAreas(),...this.reportFeedbackAreas()];
    return groups.map(area=>[area[0],area[lang],area[3].map(row=>[area[0]+'.'+row[0],row[lang]])]);
  }
  feedbackKind(){
    const version=this._installedVersion;
    if(this._installedChannel==='stable')return 'issue';
    if(ROTAPFEL_CHECKLIST_VERSIONS.includes(version))return 'checklist';
    // A newer alpha may not have a checklist in this copy of the manager.
    if(this._installedChannel==='alpha'&&version)return 'issue';
    if(['1.0.0','2.0.13','2.0.14','2.0.15','2.1.0','2.2.0'].includes(version))return 'issue';
    return null;
  }
  reportFeedbackAreas(){
    const transfer=[['copy','Bericht kopieren','Copy report'],['text','Text exportieren','Export text'],['json','JSON exportieren','Export JSON'],
      ['manual','GitHub manuell öffnen','Open GitHub manually'],['fallback','Formular ohne Berichtsfelder öffnen','Open form without report fields'],
      ['paste','Vollständigen Text manuell kopieren','Copy full text manually'],['draft','Entwurf laden','Load draft'],['reset','Entwurf zurücksetzen','Reset draft'],
      ['previewDetails','Vorschau-Diagnose öffnen','Open preview diagnostics'],['include','Vorschau-Diagnose beifügen oder entfernen','Include or remove preview diagnostics'],
      ['close','Schließen','Close']];
    return [
      ['report','Fehler melden','Report a bug',[
        ['open','Fehlerbericht öffnen','Open bug report'],['area','Bereich auswählen','Select area'],['problem','Art des Problems auswählen','Select type of problem'],
        ['show','Aktionen einblenden','Show actions'],['action','Aktion auswählen','Select action'],['location','Genaue Stelle eingeben','Enter exact location'],
        ['title','Titel eingeben','Enter title'],['describe','Beschreibung eingeben','Enter description'],['steps','Schritte eingeben','Enter steps'],
        ['expected','Erwartetes Verhalten eingeben','Enter expected behavior'],['observed','Tatsächliches Verhalten eingeben','Enter actual behavior'],
        ['remarks','Bemerkungen eingeben','Enter remarks'],['review','Öffentliche Vorschau prüfen','Review public preview'],
        ['history','Sitzungsdiagnose ansehen','View session diagnostics'],['record','Verlauf ein- oder ausschalten','Toggle recording'],
        ['erase','Verlauf leeren','Clear history'],['saveLog','Auszug speichern','Save excerpt'],['attach','Auszug beifügen oder entfernen','Include or remove excerpt'],
        ['github','Fehlermeldung auf GitHub öffnen','Open bug report on GitHub'],...transfer]],
      ['idea','Verbesserung vorschlagen','Suggest an improvement',[
        ['open','Vorschlag öffnen','Open suggestion'],['area','Bereich auswählen','Select area'],['kind','Vorschlagsart auswählen','Select suggestion type'],
        ['action','Aktion auswählen','Select action'],['location','Genaue Stelle eingeben','Enter exact location'],['title','Titel eingeben','Enter title'],
        ['today','Ablauf beschreiben','Describe workflow'],['change','Wunsch eingeben','Enter requested change'],['benefit','Nutzen beschreiben','Describe benefit'],
        ['example','Beispiel eingeben','Enter example'],['review','Vorschlag ansehen','Review suggestion'],['github','Vorschlag auf GitHub öffnen','Open suggestion on GitHub'],
        ...transfer.filter(([key])=>!['previewDetails','include'].includes(key))]],
      ['checklist','Änderungen testen','Test changes',[
        ['open','Testliste öffnen','Open checklist'],['rate','Bewertung wählen','Select result'],['reason','Nicht anwendbar begründen','Explain not applicable'],
        ['comment','Bemerkung eingeben','Enter remark'],['failure','Fehlerbeschreibung eingeben','Enter error description'],
        ['sample','Testdashboard erstellen','Create sample dashboard'],['image','Beispielbild öffnen','Open example image'],['zoom','Bild vergrößern','Enlarge image'],['fit','Bild einpassen','Fit image'],
        ['previous','Früheren Entwurf öffnen','Open earlier draft'],['previousText','Früheren Entwurf als Text exportieren','Export earlier draft as text'],
        ['previousJson','Früheren Entwurf als JSON exportieren','Export earlier draft as JSON'],['warning','Fehlerhinweis bestätigen','Confirm error warning'],
        ['github','Testbericht auf GitHub öffnen','Open test report on GitHub'],...transfer]]
    ];
  }
  combinedChecklist(version='2.1.8'){
    const prior=this.releaseChecklist('2.1.7');
    prior[0][2]=this.t(
      `Voraussetzung – HACS mit Vorabversionen.\n1. Notiere deine Ausgangsversion und prüfe das automatische Angebot.\n2. Installiere ${version} und öffne die Übersicht.`,
      `Prerequisite – HACS with pre-releases.\n1. Record your starting version and check the automatic offer.\n2. Install ${version} and open the overview.`);
    const returnHint=prior[0][3].slice(prior[0][3].indexOf('\n'));
    prior[0][3]=version+' '+this.t('erscheint. Notiere eine manuelle Auswahl getrennt.','appears. Record manual selection separately.')+returnHint;
    const setup=this.t('Testkopie mit drei Tabs A–C und Räumen 1–3, je drei Karten. Für Navigation eine separate Testveröffentlichung verwenden.','Test copy with tabs A–C and rooms 1–3, three cards each. Use a separate test publication for navigation.');
    const extra=[
      ['weather',this.t("Wetterdialog","Weather dialog"),this.t("Stelle HA hell und den Editor dunkel.","Set HA light and the editor dark."),this.t("Öffne Wettervorhersage → Karte konfigurieren → Täglich.","Open Weather forecast → Configure card → Daily."),this.t("Name, Entität und Fußleiste sind lesbar.","Name, entity and footer are legible.")],
      ['theme',this.t("Designwechsel","Theme switch"),this.t("Öffne Design bearbeiten für eine externe Karte.","Open Edit design on a custom card."),this.t("Wechsle hell/dunkel bei 390 px Breite und brich ab.","Switch light/dark at 390 px and cancel."),this.t("Bedienelemente bleiben lesbar, Kartenfarben gleich.","Controls stay legible and card colors unchanged.")],
      ['tabs',this.t("Tab ausblenden","Hide tab"),this.t("Deaktiviere in Tab B unter Tab-Aktionen die Anzeige.","Disable visibility in tab B under Tab actions."),this.t("Speichere, öffne B direkt in der Testveröffentlichung und blende B wieder ein.","Save, open B directly in the test publication and show B again."),this.t("A und C bleiben erreichbar, B behält Inhalt und Position.","A and C remain available. B retains content and order.")],
      ['rooms',this.t("Raum ausblenden","Hide room"),this.t("Blende Raum 2 unter Raumaktionen aus.","Hide room 2 in Room actions."),this.t("Öffne Raum 3, dann 2 über einen gespeicherten Link. Blende 2 ein.","Open room 3 then 2 via a saved link. Show 2 again."),this.t("Die Leiste zeigt erst 1 und 3, dann alle Räume.","The bar shows 1 and 3 first, then all rooms.")],
      ['copy',this.t("Mehrfachkopie","Copy selection"),this.t("Markiere Karten 1 und 3 und kopiere die Auswahl.","Check cards 1 and 3 and copy selection."),this.t("Füge in B und im leeren Raum 3 von C ein.","Paste in B and empty room 3 of C."),this.t("Beide Ziele erhalten je zwei unabhängige Karten.","Both destinations receive two independent cards each.")],
      ['duplicate',this.t("Duplizieren","Duplicate"),this.t("Wähle zwei Karten und dupliziere sie.","Select two cards and duplicate them."),this.t("Benenne eine Kopie um.","Rename one copy."),this.t("Nur die beiden Kopien sind ausgewählt. Originale bleiben gleich.","Only both copies are selected. Originals are unchanged.")],
      ['move',this.t("Verschieben","Move"),this.t("Wähle alle direkten Karten in B.","Select all direct cards in B."),this.t("Verschiebe sie in Raum 2 von A.","Move them to room 2 of A."),this.t("Die Karten stehen nur am Ziel.","Cards appear only at the destination.")],
      ['cancel',this.t("Abbruch","Cancel"),this.t("Markiere zwei Karten und wähle Verschieben.","Check two cards and select Move."),this.t("Wähle B und brich ab.","Choose B and cancel."),this.t("Quelle, Ziel und Auswahl bleiben gleich.","Source, destination and selection stay unchanged.")],
      ['full',this.t("Platzmangel","Insufficient space"),this.t("Kopiere drei Karten mit je 300 px Breite.","Copy three cards each 300 px wide."),this.t("Füge in einem belegten festen Tab ohne freien Platz ein.","Paste into a full fixed tab."),this.t("Hinweis erscheint. Keine Teilkopie.","A warning appears. No partial copy.")],
      ['undo',this.t("Rückgängig","Undo"),this.t("Füge zweimal in einen großen Raum ein.","Paste twice into a large room."),this.t("Wähle Rückgängig und dann Wiederholen.","Choose Undo then Redo."),this.t("Nur der zweite Satz verschwindet und kehrt zurück.","Only the second set disappears and returns.")],
      ['remove',this.t("Auswahl löschen","Delete selection"),this.t("Markiere 1 und 3 und sortiere A–Z.","Check 1 and 3 then sort A–Z."),this.t("Lösche die Auswahl und bestätige einmal.","Delete selection and confirm once."),this.t("Genau diese zwei Karten fehlen.","Only those two cards disappear.")],
      ['empty',this.t("Raum leeren","Clear room"),this.t("Öffne Raum 1 mit zwei Karten.","Open room 1 containing two cards."),this.t("Lösche alle Karten aus dem Raum.","Delete all cards from the room."),this.t("Raum, Rahmen und Nachbarräume bleiben erhalten.","Room, frames and adjacent rooms remain.")],
      ['direct',this.t("Tab leeren","Clear tab"),this.t("Öffne Tab-Aktionen in A mit direkten und Raumkarten.","Open Tab actions in A with direct and room cards."),this.t("Lösche alle Karten aus Tab ohne Häkchen.","Delete all cards from tab with the box unchecked."),this.t("Nur direkte Karten entfallen.","Only direct cards disappear.")],
      ['whole',this.t("Räume einschließen","Include rooms"),this.t("Öffne Alle Karten aus Tab löschen in B.","Open Delete all cards from tab in B."),this.t("Schließe alle Räume ein und bestätige die Summe.","Include all rooms and confirm the total."),this.t("Nur B ist leer. Räume bleiben.","Only B is empty. Rooms remain.")],
      ['frames',this.t("Erster Rahmen","First frame"),this.t("Öffne 05 in einem leeren Bereich.","Open 05 in an empty scope."),this.t("Erstelle zwei Rahmen und lösche einen.","Create two frames and delete one."),this.t("Vorhandener Rahmen erscheint ab dem ersten und zeigt den übrigen.","Existing frame appears after creation and selects the remaining frame.")],
      ['last',this.t("Letzter Rahmen","Last frame"),this.t("Lösche den letzten Rahmen.","Delete the final frame."),this.t("Wechsle den Raum und zurück.","Switch rooms and back."),this.t("Nur Neuer Rahmen bleibt sichtbar.","Only New frame remains visible.")],
      ['save',this.t("Wiederöffnen","Reopen"),this.t("Speichere die Kopie mit Raum 2 ausgeblendet.","Save the copy with room 2 hidden."),this.t("Öffne sie erneut und vergleiche das Original.","Reopen it and compare with the original."),this.t("Markierung bleibt, Original unverändert.","The hidden indicator persists. Original unchanged.")],
      ['hidden',this.t("Verborgenes Startziel","Hidden start target"),this.t("Wähle B und Raum 2 explizit als Startziel. Blende beide aus.","Explicitly select B and room 2 for idle return. Hide both."),this.t("Aktualisiere die Testkopie und warte in A 30 s.","Update the test copy and wait in A for 30 s."),this.t("B und 2 öffnen sich nur bei erlaubtem Zugriff.","B and 2 open only with permission.")],
      ['managerReturn',this.t("Manager-Leiste","Manager strip"),this.t("Aktiviere unter Dashboard-Darstellung für Manager-Leiste die Rückkehr nach 30 Sekunden zu A, Raum 1. Aktualisiere die Testkopie.","Under Dashboard appearance enable 30 second return for Manager strip to A, room 1. Update the test copy."),this.t("Öffne B. Scrolle nach 20 s. Prüfe nach weiteren 15 und 30 s.","Open B. Scroll after 20 s. Check 15 and 30 s after scrolling."),this.t("Nach 15 s unverändert, nach 30 s Ruhe einmalig A, Raum 1.","Unchanged after 15 s, then A, room 1 once after 30 s idle.")],
      ['roomReturn',this.t("Raumleiste","Room bar"),this.t("Aktiviere unter Dashboard-Darstellung für Raumleiste die Rückkehr nach 30 Sekunden zu A, Raum 1. Aktualisiere die Testkopie.","Under Dashboard appearance enable 30 second return for Room bar to A, room 1. Update the test copy."),this.t("Öffne A, Raum 3. Scrolle nach 20 s. Prüfe nach weiteren 15 und 30 s.","Open A, room 3. Scroll after 20 s. Check 15 and 30 s after scrolling."),this.t("Nach 15 s unverändert, nach 30 s Ruhe einmalig A, Raum 1.","Unchanged after 15 s, then A, room 1 once after 30 s idle.")],
      ['barReturn',this.t("Navigationsleiste","Navigation bar"),this.t("Aktiviere unter Dashboard-Darstellung für Navigationsleiste die Rückkehr nach 30 Sekunden zu A, Raum 1. Aktualisiere die Testkopie.","Under Dashboard appearance enable 30 second return for Navigation bar to A, room 1. Update the test copy."),this.t("Öffne B. Scrolle nach 20 s. Prüfe nach weiteren 15 und 30 s.","Open B. Scroll after 20 s. Check 15 and 30 s after scrolling."),this.t("Nach 15 s unverändert, nach 30 s Ruhe einmalig A, Raum 1.","Unchanged after 15 s, then A, room 1 once after 30 s idle.")],
      ['off',this.t("Automatik aus","Return off"),this.t("Deaktiviere die Rückkehr und aktualisiere die Testkopie.","Disable return and update the test copy."),this.t("Warte 45 s in B.","Wait 45 s in B."),this.t("B bleibt offen.","B stays open.")],
      ['zoom',this.t("Einpassen","Fit"),this.t("Öffne Positionierung mit Raumleiste.","Open positioning with room bar."),this.t("Vergleiche Einpassen und 100 % nach Fensterwechsel.","Compare Fit and 100% after resizing."),this.t("Kanten und Leisten bleiben korrekt.","Edges and bars stay aligned.")],
      ['free',this.t("Freie Fläche","Free space"),this.t("Wähle eine einzelne Karte.","Select a single card."),this.t("Ziehe um 5 und 150 px.","Drag by 5 and 150 px."),this.t("Keine Sprünge oder Überlagerungen.","No jumps or overlap.")],
      ['dense',this.t("Dichte Fläche","Dense layout"),this.t("Öffne einen dicht belegten Tab.","Open a crowded tab."),this.t("Ziehe 5 und 150 px gegen Nachbarn.","Drag 5 and 150 px towards neighbors."),this.t("Kollisionen bleiben geschützt.","Collisions are prevented.")],
      ['edges',this.t("Frühes Rendern","Early rendering"),this.t("Wechsle zweimal schnell zwischen A und B.","Switch twice between A and B quickly."),this.t("Vergleiche Kanten vor manueller Rahmenanpassung.","Compare edges before fitting manually."),this.t("Kein alter Rahmen bleibt stehen.","No stale frame remains.")],
      ['checkEquinox',this.t("Equinox","Equinox"),this.t("Öffne die Testkopie mit Equinox. Notiere Browser und HA-Version.","Open the test copy with Equinox. Record browser and HA version."),this.t("Wechsle von A zu C. Ziehe die Karte 50 px breiter.","Switch from A to C. Widen the card by 50 px."),this.t("Vorschau, Auswahl und Griffe stimmen nach dem Laden überein.","Preview, selection and handles align after loading.")],
      ['checkVersatile',this.t("Versatile Thermostat","Versatile Thermostat"),this.t("Öffne die Testkopie mit Versatile Thermostat. Notiere Browser und HA-Version.","Open the test copy with Versatile Thermostat. Record browser and HA version."),this.t("Wechsle von A zu C. Ziehe die Karte 50 px breiter.","Switch from A to C. Widen the card by 50 px."),this.t("Vorschau, Auswahl und Griffe stimmen nach dem Laden überein.","Preview, selection and handles align after loading.")],
      ['checkSafari',this.t("Safari","Safari"),this.t("Öffne die Testkopie mit Safari. Notiere Browser und HA-Version.","Open the test copy with Safari. Record browser and HA version."),this.t("Wechsle von A zu C. Ziehe die Karte 50 px breiter.","Switch from A to C. Widen the card by 50 px."),this.t("Vorschau, Auswahl und Griffe stimmen nach dem Laden überein.","Preview, selection and handles align after loading.")],
      ['checkEdge',this.t("Edge","Edge"),this.t("Öffne die Testkopie mit Edge. Notiere Browser und HA-Version.","Open the test copy with Edge. Record browser and HA version."),this.t("Wechsle von A zu C. Ziehe die Karte 50 px breiter.","Switch from A to C. Widen the card by 50 px."),this.t("Vorschau, Auswahl und Griffe stimmen nach dem Laden überein.","Preview, selection and handles align after loading.")]
    ].map(([id,title,one,two,expected])=>[id,title,setup+'\n1. '+one+'\n2. '+two,expected+prior[0][3].slice(prior[0][3].indexOf('\n'))]);
    if(version==='2.1.8')return [...prior,...extra];
    const replaceSteps=(id,one,two)=>{
      extra.find(row=>row[0]===id)[2]=setup+'\n1. '+one+'\n2. '+two;
    };
    replaceSteps("copy",this.t("Wähle zwei Karten im Ausgangsbereich und lege einen leeren Testraum in Tab C an. Kopiere die Auswahl.","Select two cards in the source area and create an empty test room in tab C. Copy the selection."),this.t("Füge im direkten Kartenbereich von B und im leeren Testraum von C ein.","Paste into the direct card area of B and the empty test room of C."));
    replaceSteps("hidden",this.t("Wähle B und Raum 2 ausdrücklich als Startziel. Blende beide aus und aktualisiere die Testveröffentlichung.","Explicitly choose B and room 2 as the start destination. Hide both and update the test publication."),this.t("Öffne A, warte die eingestellte Dauer ab und prüfe das Ziel mit einem berechtigten Konto.","Open A, wait the configured duration and check the target with an authorized account."));
    replaceSteps("managerReturn",this.t("Wähle die Manager-Leiste und stelle 30 Sekunden, Tab A und Raum 1 ein. Aktualisiere die Testveröffentlichung.","Choose the manager strip and set 30 seconds, tab A and room 1. Update the test publication."),this.t("Öffne B. Scrolle nach 20 Sekunden. Prüfe nach 15 und dann 30 Sekunden seit dem Scrollen.","Open B. Scroll after 20 seconds. Check 15 and then 30 seconds after scrolling."));
    replaceSteps("roomReturn",this.t("Stelle die Rückkehr auf A, Raum 1 und 30 Sekunden. Aktiviere die Raumleiste und aktualisiere die Testveröffentlichung.","Set return to A, room 1 and 30 seconds. Enable the room bar and update the test publication."),this.t("Öffne in A nur Raum 3. Scrolle nach 20 Sekunden. Prüfe 15 und 30 Sekunden nach dem Scrollen.","In A, open only room 3. Scroll after 20 seconds. Check 15 and 30 seconds after scrolling."));
    replaceSteps("barReturn",this.t("Wähle die Navigationsleiste und stelle 30 Sekunden, Tab A und Raum 1 ein. Aktualisiere die Testveröffentlichung.","Choose the navigation bar and set 30 seconds, tab A and room 1. Update the test publication."),this.t("Öffne B. Scrolle nach 20 Sekunden. Prüfe 15 und 30 Sekunden nach dem Scrollen.","Open B. Scroll after 20 seconds. Check 15 and 30 seconds after scrolling."));
    const current=[
      ["namedUrl",this.t("Lesbare Dashboard-URLs","Readable dashboard URLs"),this.t("Lege ein Testdashboard „Küche und Garten“ mit Tab „Übersicht“ und Raum „Wohnzimmer“ an. Veröffentliche es.","Create and publish a test dashboard named “Kitchen and garden” with an “Overview” tab and a “Living room” room."),this.t("Öffne den Raum über den Direktlink. Veröffentliche eine gleichnamige Kopie.","Open the room using its direct link. Publish a copy with the same name."),this.t("Der Pfad verwendet Dashboard- und Tab-Namen sowie den Raum als Parameter, etwa /rotapfel-kuche-und-garten/ubersicht?raum=wohnzimmer. Die Kopie erhält einen freien Pfad.","The path uses dashboard and tab names and the room query parameter, for example /rotapfel-kitchen-and-garden/overview?raum=living-room. The copy gets a free path.")],
      ["copyTabPath",this.t("Tab-Pfad kopieren","Copy tab path"),this.t("Öffne das veröffentlichte Testdashboard im Layouteditor und wechsle zwischen zwei Tabs.","Open the published test dashboard in the layout editor and switch between two tabs."),this.t("Klicke beim Ziel-Tab auf „Pfad kopieren“. Füge den Pfad hinter die Adresse deiner HA-Instanz ein.","Click “Copy path” on the target tab. Paste the path after your HA instance address."),this.t("Der angezeigte Pfad wechselt mit dem Tab. Der kopierte Pfad öffnet den gewählten Tab.","The displayed path follows the selected tab. The copied path opens that tab.")],
      ["keepUrl",this.t("Bestehende URL erhalten","Preserve existing URL"),this.t("Kopiere den bisherigen Link eines vor 2.1.9 veröffentlichten Testdashboards. Benenne das Dashboard im Manager um.","Copy the link of a test dashboard published before 2.1.9. Rename the dashboard in the manager."),this.t("Aktualisiere die Veröffentlichung am bestehenden Pfad und öffne das Lesezeichen erneut.","Update the existing publication and reopen the bookmark."),this.t("Die bisherige URL öffnet weiterhin dasselbe Dashboard und zeigt die Aktualisierung.","The old URL still opens the same dashboard and shows the update.")],
      ["duplicateSelection",this.t("Auswahl nach Duplizierung","Selection after duplication"),this.t("Hake eine Karte an und dupliziere sie über die Kartenoptionen.","Check one card and duplicate it from the card options."),this.t("Markiere anschließend zwei Karten und wähle „Auswahl duplizieren“.","Then check two cards and use “Duplicate selection”."),this.t("Die Einzelkopie erhält Haken, Rahmen und Optionen. Bei der Mehrfachkopie sind nur die Kopien angehakt und keine Einzeloptionen aktiv.","The single copy receives the checkmark, outline and options. For a batch, only the copies are checked and no individual card options are active.")],
      ["trvPicker",this.t("Dunkler Entitätswähler und Appliance-TRV","Dark entity picker and Appliance TRV"),this.t("Stelle HA hell und den Layouteditor dunkel. Öffne den Entitätswähler der Wetterkarte und dann der Appliance-TRV-Karte.","Set HA to light and the layout editor to dark. Open the entity picker on the weather card and then on the Appliance TRV card."),this.t("Suche eine Entität und wechsle Auswahl, Mauszeiger und Tastaturfokus. Prüfe Beschriftung, Entitäts-ID und Vorschau. Notiere die Kartenversion.","Search for an entity and change the selection, hover and keyboard focus. Check labels, entity IDs and preview. Record the card version."),this.t("Alle sichtbaren Einträge bleiben lesbar, auch die markierte Zeile. Die Vorschau behält ihre Farben. Fehlt Appliance-TRV, nenne dies im Bericht.","All visible options remain readable, including the selected row. The preview keeps its colors. Note in the report if Appliance TRV is unavailable.")],
      ["touchWallPanel",this.t("WallPanel auf einem Touchgerät","WallPanel on a touch device"),this.t("Öffne eine reale WallPanel-Testkopie auf deinem Touchgerät und notiere Browser, HA-Version und Displaygröße.","Open a real WallPanel test copy on your touch device and record the browser, HA version and display size."),this.t("Wechsle die Räume, tippe zwei Karten an und ziehe eine Karte bei Einpassen und 100 %.","Switch rooms, tap two cards and drag one card at Fit and at 100%."),this.t("Bedienung, Auswahl und Leisten bleiben nach Zoom- und Raumwechsel korrekt.","Input, selection and navigation bars stay correct after zoom and room changes.")],
      ["homeAccess",this.t("Navigation mit mehreren Benutzern","Navigation with multiple users"),this.t("Öffne dieselbe Testveröffentlichung mit einem berechtigten und einem eingeschränkten Konto.","Open the same test publication with an authorized account and a restricted account."),this.t("Prüfe Direktlinks, ausgeblendete Leistenlinks und Rückkehr nach Inaktivität.","Check direct links, hidden navigation links and idle return."),this.t("Ausblenden ändert keine Berechtigung. Die Rückkehr navigiert nur zu einem zulässigen Ziel.","Hiding an entry does not change permissions. Idle return goes only to an allowed target.")]
    ].map(([id,title,one,two,expected])=>[id,title,setup+'\n1. '+one+'\n2. '+two,expected+returnHint]);
    return [...prior,...extra,...current];
  }
  releaseChecklist(version=this._installedVersion){
    if(version==='2.3.2')return [['project2-3-2',this.t('Projektänderung','Project change'),this.t('Prüfe die in den Versionshinweisen beschriebene Änderung und lade neu.','Check the change described in the release notes and reload.'),this.t('Die Änderung bleibt wirksam.','The change persists.')]];
    if(version==='2.3.1')return [['project2-3-1',this.t('Projektänderung','Project change'),this.t('Prüfe die in den Versionshinweisen beschriebene Änderung und lade neu.','Check the change described in the release notes and reload.'),this.t('Die Änderung bleibt wirksam.','The change persists.')]];
    if(version==='2.2.5')return [['project2-2-5',this.t('Projektänderung','Project change'),this.t('Füge eine prozentkodierte Karte ein. Prüfe Abbrechen, Übernehmen und erneutes Öffnen.','Paste a percent-encoded card. Check cancel, accept and reopen.'),this.t('Nur die bestätigte Vorschau ersetzt die Eingabe. Klartext bleibt erhalten.','Only the confirmed preview replaces the input. Plain text stays unchanged.')]];
    if(version==='2.2.4')return [['local99',this.t('Auftrag 99','Task 99'),this.t('Verschiebe die Karte direkt nach dem Öffnen. Ziehe ohne vorherige Rahmenanpassung rechts, unten und diagonal in beide Richtungen. Speichere und lade neu.','Move the card just after opening. Without fitting the frame first, drag the right, bottom and corner handles both ways. Save and reload.'),this.t('Die Karte folgt dem Griff bis zur zulässigen Grenze. Position und Größe bleiben nach dem Speichern erhalten.','The card follows each handle up to the allowed boundary. Position and size persist after saving.')]];
    if(version==='2.2.3')return [['local97',this.t('Kartengriffe','Card handles'),this.t('Ziehe den rechten Griff schnell über die Raumleiste. Prüfe unten und diagonal mit freier Fläche.','Drag the right handle quickly past the room selector. Test bottom and diagonal resizing in free space.'),this.t('Die Karte endet an der Grenze. Die freie Achse bleibt beweglich.','The card stops at the boundary. The free axis still moves.')]];
    if(version==='2.2.2'){
      const t=(de,en)=>this.t(de,en);
      const step=(id,title,pre,one,two,expected)=>[id,title,
        t('Voraussetzung – ','Prerequisite – ')+pre+'\n1. '+one+'\n2. '+two,
        expected+'\n'+t('Zurück über Übersicht → Optionen → Änderungen testen.','Return via Overview → Options → Test changes.')];
      return [
        step('market',t('Produktname','Product name'),t('HACS mit Vorabversionen','HACS with pre-releases'),
          t('Prüfe den Produkttitel in HACS / Marketplace und öffne den Manager nach dem Update.','Check the product name in HACS / Marketplace and open the manager after updating.'),
          t('Vergleiche den Titel im Programm und in den deutschen und englischen Anleitungen.','Compare the name in the app and in the German and English guides.'),
          t('Der Produkttitel lautet überall Rotapfel Dashboard Manager. Der Manager zeigt 2.2.2.','The product name is Rotapfel Dashboard Manager throughout. The manager shows 2.2.2.')),
        step('dialog221',t('Prüfliste','Checklist'),t('Manager auf Deutsch und Englisch','Manager in German and English'),
          t('Öffne Übersicht → Optionen → Änderungen testen und bewerte einen Schritt.','Open Overview → Options → Test changes and rate one step.'),
          t('Schließe die Prüfliste, öffne sie erneut und wiederhole den Test in der anderen Sprache.','Close and reopen the checklist, then repeat in the other language.'),
          t('Die Prüfliste öffnet und schließt sich in beiden Sprachen. Die Bewertung bleibt erhalten.','The checklist opens and closes in both languages. The rating is preserved.')),
        step('axes221',t('Kartengriffe','Card handles'),t('Testlayout mit freier Fläche','Test layout with free space'),
          t('Öffne Layout → Positionierungsfläche und schalte Raster und Magnet aus.','Open Layout → Positioning area and disable grid snapping and magnet.'),
          t('Vergrößere und verkleinere die Karte unten, rechts und diagonal über längere Strecken. Setze jeden Griff erneut an.','Enlarge and shrink the card over long distances using the bottom, right and corner handles. Release and drag each handle again.'),
          t('Die Größe folgt dem Griff kontinuierlich. Rechts ändert sich nur die Breite, unten nur die Höhe, an der Ecke beides. X und Y bleiben gleich.','The size follows the handle continuously. Right changes width only, bottom changes height only, corner changes both. X and Y stay fixed.')),
        step('limits221',t('Grenzen und Einrasten','Limits and snapping'),t('Karten mit und ohne Bereichsrahmen, automatisches Verschieben aus','Cards inside and outside an area frame, automatic pushing off'),
          t('Ziehe die Ecke diagonal bis zu einem Hindernis und dann auf der freien Achse weiter. Prüfe beide Richtungen.','Drag the corner diagonally to an obstacle, then continue along the free axis. Test both directions.'),
          t('Wiederhole den Test bei anderer Skalierung mit Raster und Magnet einzeln und zusammen.','Repeat at another zoom level with grid snapping and magnet enabled separately and together.'),
          t('Nur die blockierte Achse stoppt. Abstände und Rahmen bleiben gewahrt. Die Kanten rasten an den angezeigten Zielen ein.','Only the blocked axis stops. Gaps and frame boundaries are respected. Edges snap to the indicated targets.')),
        step('area221',t('Bereichsrahmen','Area frame'),t('Zwei verschieden große Karten im geräumigen Rahmen','Two different sizes of card in a roomy frame'),
          t('Öffne Positionierungsfläche → Bereichsrahmen. Verteile horizontal.','Open Positioning area → Area frame. Distribute horizontally.'),
          t('Wähle anschließend die vertikale Verteilung.','Then select vertical distribution.'),
          t('Tasten sind getrennt. Rand- und Zwischenabstände weichen höchstens 1 px ab. Karten sitzen quer mittig.','Buttons are separated. Outer and inner gaps differ by at most 1 px. Cards are centered across the other axis.')),
        step('fire221',t('Fire HD','Fire HD'),t('Fire HD mit festem Profil','Fire HD with fixed profile'),
          t('Öffne das veröffentlichte Dashboard auf dem Wandpanel.','Open the published dashboard on the wall panel.'),
          t('Lade neu und kontrolliere den unteren Displayrand.','Reload and inspect the bottom of the display.'),
          t('Die Fläche reicht bis unten. Navigation und Karten bleiben ohne zusätzlichen Scrollweg sichtbar.','The dashboard fills the available height. Navigation and cards remain visible without extra scrolling.'))
      ];
    }
    if(version==='2.1.10'){
      const t=(de,en)=>this.t(de,en);
      const studio=this.releaseChecklist('2.1.7').slice(2,4).map(([id,title,...rest],i)=>[id,(i?'04':'03')+' · '+title,...rest]);
      const step=(id,title,pre,one,two,expected)=>[id,title,
        t('Voraussetzung – ','Prerequisite – ')+pre+'\n1. '+one+'\n2. '+two,
        expected+'\n'+t('Zurück über Übersicht → Optionen → Änderungen testen. Fehlende Voraussetzung als „Nicht anwendbar“ begründen.',
          'Return via Overview → Options → Test changes. Explain missing prerequisites under Not applicable.')];
      return [
        step('update',t('HACS-Angebot','HACS update'),t('2.1.9 mit Vorabversionen','2.1.9 with pre-releases'),
          t('Öffne HACS vor manueller Auswahl.','Open HACS before selecting a version.'),
          t('Prüfe das Angebot und öffne nach dem Update den Manager.','Check the offer and open the manager after updating.'),
          t('2.1.10 wird angeboten und angezeigt. Notiere eine manuelle Auswahl.','2.1.10 is offered and displayed. Note any manual selection.')),
        step('library',t('Vorlage aktualisieren','Update template'),t('Testkarte im Layouteditor','Test card in the layout editor'),
          t('In Kartenbibliothek speichern → Demo. Ändere die Farbe und speichere als demo. Brich ab.','Save to card library → Demo. Change the color and save as demo. Cancel.'),
          t('Wiederhole mit Aktualisieren und füge Demo in einen leeren Tab ein.','Repeat with Update and insert Demo into an empty tab.'),
          t('Nur Aktualisieren ersetzt Demo. Alte Kopien behalten die ursprüngliche Farbe.','Only Update replaces Demo. Earlier copies keep their color.')),
        step('report',t('12 · Bemerkung','12 · Remarks'),t('Diese Prüfliste','This checklist'),
          t('Wähle Nicht anwendbar ohne Text und dann Bestanden.','Choose Not applicable without text and then Passed.'),
          t('Öffne den GitHub-Entwurf ohne Versand und kehre zurück.','Open the GitHub draft without sending and return.'),
          t('Nur Nicht anwendbar verlangt eine Begründung.','Only Not applicable requires a reason.')),
        ...studio,
        step('resize',t('05 · Kartenkanten','05 · Card edges'),t('Testkarte mit freiem Platz','Test card with free space'),
          t('Positionierungsfläche öffnen → Einpassen. Ziehe rechts, unten und an der Ecke jeweils größer und kleiner.','Open positioning canvas → Fit. Grow and shrink at the right, bottom and corner.'),
          t('Wiederhole bei 100 %, speichere und öffne erneut. Notiere Kartentyp und Gerät.','Repeat at 100%, save and reopen. Note card type and device.'),
          t('Rechts ändert die Breite, unten die Höhe, die Ecke beides. Die linke obere Ecke bleibt fest.','Right changes width, bottom height, corner both. Top left stays fixed.')),
        step('contrast',t('47 · Dunkle Auswahllisten','47 · Dark dropdowns'),t('Appliance-TRV und Wetterkarte','Appliance TRV and weather card'),
          t('Öffne Karte konfigurieren im dunklen Manager und klappe die Listen auf.','Open Configure card in the dark manager and expand the dropdowns.'),
          t('Wechsle das HA-Theme und vergleiche mit dem hellen Manager. Brich ab.','Switch HA theme and compare with the light manager. Cancel.'),
          t('Beschriftung, Auswahl, Platzhalter und Einträge sind lesbar.','Labels, selection, placeholders and options are readable.')),
        step('undo',t('22 · Rückgängig','22 · Undo'),t('Testtab mit ausreichend Platz','Test tab with enough space'),
          t('Markiere zwei Karten, kopiere die Auswahl und füge sie zweimal ein.','Select two cards, copy the selection and paste twice.'),
          t('Wähle Rückgängig und dann Wiederholen.','Choose Undo and then Redo.'),
          t('Nur der zweite Satz verschwindet und kehrt zurück.','Only the second set disappears and returns.'))
      ];
    }
    // Add an explicit entry for each subsequent prerelease and its changes.
    if(['2.1.8','2.1.9'].includes(version))return this.combinedChecklist(version);
    if(['2.1.6','2.1.7'].includes(version))return [
      ['update',this.t('HACS-Angebot','HACS update'),(version==='2.1.7'?'2.1.6':'2.1.5')+this.t(' und Vorabversionen in HACS',' and pre-releases in HACS'),this.t('Öffne HACS vor manueller Auswahl.','Open HACS before manual selection.'),this.t('Prüfe Rotapfel und dann die Manager-Übersicht.','Check Rotapfel and then the manager overview.'),version+this.t(' wird automatisch angeboten. Notiere eine manuelle Auswahl getrennt.',' is offered automatically. Record manual selection separately.')],
      ['legacy',this.t('Altbestand','Existing style'),this.t('Kopie einer gestalteten Karte','A copy of a styled card'),this.t('Wähle Design oder Karte konfigurieren → Design bearbeiten → Individuelles Design.','Select Design or Configure card → Edit design → Custom design.'),this.t('Ändere die Farbe und wähle Abbrechen.','Change the color and cancel.'),this.t('CSS, Farbe und Position bleiben gleich. Bei Platzmeldung Aktion, Profil und freie Fläche notieren.','CSS, color and position stay unchanged. For space warnings record action, profile and free space.')],
      ['transfer',this.t("Fläche übernehmen","Transfer surface"),this.t("Card-Mod geladen. Fehlt es, wähle „Nicht anwendbar“ mit Grund.","Card-mod loaded. If absent, choose “Not applicable” and explain why."),this.t("Wähle Testdashboard erstellen und bestätige. Öffne in Studio 216 die Karte „03 Studio“ → Design → Fläche mit Card-Mod vorab ansehen. Prüfe die inaktiven Außenwerte und wähle Zurück zum Außenrahmen. Brich ab und prüfe das unveränderte Original.","Select Create test dashboard and confirm. In Studio 216 select “03 Studio” → Design → Preview surface with card-mod. Check the inactive outer settings and select Back to outer frame. Cancel and check the original."),this.t("Öffne die Vorschau erneut, wähle Übernehmen, speichere das Layout und öffne das Design wieder. Zurück über Dashboard-Übersicht → Änderungen testen. Entferne erst nach Test 04 bei Bedarf nur deine Testkopie über ihre Dashboard-Aktionen → Löschen.","Preview again, apply, save the layout and reopen the design. Return via dashboard overview → Test changes. Only after test 04, optionally delete just your test copy via its dashboard actions → Delete."),this.t("Eine Fläche mit #418888, 20 % Transparenz und 16 px Rundung.","One surface with #418888, 20% transparency and 16 px radius.")],
      ['guard',this.t("Geschützte Fläche","Protected surface"),this.t("Studio 216 aus Test 03 mit Card-Mod","Studio 216 from test 03 with card-mod"),this.t("Öffne „04 Studio“ → Design.","Select “04 Studio” → Design."),this.t("Prüfe den Hinweis bei „Fläche mit Card-Mod vorab ansehen“. Behalte den Schatten und brich ab.","Read the hint next to “Preview surface with card-mod”. Keep the shadow and cancel."),this.t("Die sichtbare Aktion ist wegen des Schattens gesperrt. Genau das ist richtig.","The visible action is disabled because of the shadow. This is the intended protection.")],
      ['resize',this.t('Kartenkante','Card edge'),this.t('Testkopie mit Custom Card','Test copy with a custom card'),this.t('Öffne Positionierung → Einpassen. Ziehe waagerecht, senkrecht und diagonal.','Open positioning → Fit. Drag horizontally, vertically and diagonally.'),this.t('Prüfe zuerst die Kanten nach dem Loslassen. Wähle erst dann zweimal Rahmen automatisch anpassen und gehe zurück.','Check edges on release first. Only then select Fit frame automatically twice and go back.'),this.t('Kante folgt der sichtbaren Karte ohne weiteres Schrumpfen.','Outline follows the visible card without repeated shrinking.')],
      ['area',this.t('Bereichsrahmen','Area frame'),this.t('Oben links belegt, freie Fläche rechts','Occupied top left and free space on the right'),this.t('Wähle eine Karte und in 05 Rahmen um ausgewählte Karten.','Select a card and frame the selection in 05.'),this.t('Vergrößere und verkleinere die Karte.','Enlarge and shrink the card.'),this.t('Der Bereich folgt mit Abstand und Beschriftung. Bei Platzmangel bleibt alles unverändert.','The area follows with padding and label. Insufficient space leaves everything unchanged.')],
      ['push',this.t('Gemeinsam ausweichen','Move together'),this.t('Bereich mit Karten, automatisches Schieben aktiv','Area with cards and automatic pushing enabled'),this.t('Vergrößere eine andere Karte bis in den Bereich.','Enlarge an outside card into the area.'),this.t('Prüfe Abstände und wähle Rückgängig.','Check spacing and select Undo.'),this.t('Rahmen und Mitglieder weichen gemeinsam aus und kehren zusammen zurück.','Frame and members move and return together.')],
      ['state',this.t("Schaltzustand","On/off state"),this.t("Testbutton und eigene Appliance mit Card-Mod. Typ und Variante notieren. Keine produktiven Geräte verwenden.","Test button and your own appliance with card-mod. Record type and variant. Use no production devices."),this.t("Einstellungen → Geräte & Dienste → Helfer → Helfer erstellen → Schalter. Nenne ihn Studio Licht. Notiere seine tatsächliche Entitäts-ID. Wähle diese unter Design bearbeiten → Zustandsfarbe → Entität, Vergleich Ein.","Settings → Devices & services → Helpers → Create helper → Toggle. Name it Studio Light. Note its actual entity ID. Select that ID under Edit design → State color → Entity, comparison On."),this.t("Teste Schrift #FFFABC und Symbol #119933 einzeln und zusammen. Prüfe Kachelsymbole bei TRV, LED-Streifen oder Pelletofen. Bei reinen Bildern begründe „Nicht anwendbar“. Schalte in einem zweiten HA-Fenster unter Helfer ein und aus. Die Vorschau ist nicht bedienbar. Brich danach ab und lösche unter Helfer nur den eigenen Testhelfer.","Test text #FFFABC and icon #119933 separately and together. Check tile icons on a TRV, LED strip or pellet stove. For artwork alone explain “Not applicable”. Switch on and off in Helpers in another HA window. The preview is read-only. Cancel and delete only your own test helper in Helpers."),this.t("Ein färbt Schrift und unterstützte Symbole. Feste Bilder bleiben unverändert, Aus stellt beide zurück. Der Hintergrund bleibt gleich.","On changes text and supported icons. Fixed images stay unchanged, Off restores both. The background stays unchanged.")],
      ['threshold',this.t("Zahlengrenze","Threshold"),this.t("Testbutton mit Card-Mod, keine Heizung","Test button with card-mod, no heating controls"),this.t("Einstellungen → Geräte & Dienste → Helfer → Helfer erstellen → Zahl. Studio Zahl, 0 bis 30, Schrittweite 1. Notiere die tatsächliche Entitäts-ID. Unter Design bearbeiten → Zustandsfarbe diese Entität und nur Hintergrund #993322 wählen.","Settings → Devices & services → Helpers → Create helper → Number. Studio Number, 0 to 30, step 1. Note the assigned entity ID. Under Edit design → State color choose that ID and only background #993322."),this.t("Vergleich > und Grenzwert 20 fest lassen. Stelle nur den Helfer in einem zweiten HA-Fenster unter Helfer auf 19 → 20 → 21 → 19. Brich im Designer ab und lösche unter Helfer nur deinen Testhelfer.","Keep comparison > and threshold 20 fixed. In another HA window set only the number in Helpers to 19 → 20 → 21 → 19. Cancel the design and delete only your test helper in Helpers."),this.t("Nur 21 färbt den Hintergrund. Bei 19 kehrt er ohne Neuladen zurück.","Only 21 colors the background. At 19 it reverts without reloading.")],
      ['mobile',this.t('Schmale Ansicht','Narrow view'),this.t('Smartphone oder schmales Fenster','Phone or narrow window'),this.t('Öffne den Designer im Hochformat und ändere eine Farbe.','Open the designer in portrait and change a color.'),this.t('Wechsle ins Querformat und aktiviere den HA-Dunkelmodus.','Rotate to landscape and enable HA dark mode.'),this.t('Entwurf bleibt sichtbar, Übernehmen und Abbrechen sind erreichbar.','Draft remains visible and Apply and Cancel stay accessible.')],
      ['dial',this.t("Thermostatskala","Thermostat dial"),this.t("Native HA-Thermostatkarte mit Testentität und Card-Mod. Fehlt die Skala im Designer, begründe „Nicht anwendbar“.","Native HA thermostat with a test entity and card-mod. If dial controls are missing, explain “Not applicable”."),this.t("Notiere den Sollwert. Öffne auf einer Kopie Design → Individuelles Design → Thermostatskala. Skalenhintergrund #8844EE und aktiver Bogen #00CC66.","Note the setpoint. On a copy open Design → Custom design → Thermostat dial. Dial track #8844EE and active arc #00CC66."),this.t("Prüfe die Vorschau, übernimm und speichere. Öffne erneut, setze die Testgestaltung auf Standard zurück und speichere.","Check preview, apply and save. Reopen, reset the test design to default and save."),this.t("Violette Spur und grüner Bogen bleiben bis zum Reset. Sollwert unverändert.","Purple track and green arc persist until reset. Setpoint unchanged.")],
      ['appliances',this.t("Appliance-Karten","Appliance cards"),this.t("Testkopien mit Card-Mod. Notiere je Variante Ergebnis oder fehlende Voraussetzung. Fehlen alle, begründe „Nicht anwendbar“.","Test copies with card-mod. Record the result or missing requirement per variant. If all are missing, explain “Not applicable”."),this.t("Öffne jeweils Design → Individuelles Design. A Pelletofen → Gerätename oder Kaminofen → Gerätetitel 27 px. B Kompakte Videotürklingel → Gerätetitel 27 px. Prüfe die ganze Zeile. C Waschmaschine → Gerätename 27 px. D TRV → Raumname 27, Beschriftung 15, Wert 22, Einheit 13 und Solltemperaturschrift 19 px.","For each, open Design → Custom design. A Pellet stove → Appliance name or wood stove → Device title 27 px. B Compact video doorbell → Device title 27 px. Check the entire line. C Washer → Appliance name 27 px. D TRV → room name 27, label 15, value 22, unit 13 and setpoint text 19 px."),this.t("Je Karte Vorschau prüfen, übernehmen, speichern, erneut öffnen und die Testgestaltung auf Standard zurücksetzen. Speichere und notiere Typ und Variante A–D im Bemerkungsfeld.","For each card check preview, apply, save, reopen and reset the test design to default. Save and record type and variant A–D in Remarks."),this.t("Nur die gewählten Texte ändern sich und bleiben bis zum Reset erhalten.","Only the selected text changes and persists until reset.")],
    ].map(([id,title,pre,one,two,expected])=>[id,title,
      this.t('Voraussetzung','Prerequisite')+' – '+pre+'\n1. '+one+'\n2. '+two,
      expected+'\n'+this.t('Zurück über Dashboard-Übersicht → Optionen → Änderungen testen. Bei fehlender Voraussetzung „Nicht anwendbar“ wählen und begründen.','Return via dashboard overview → Options → Test changes. If a prerequisite is missing, choose Not applicable and explain why.')]);
    if(version==='2.1.5')return [
      ['legacy',this.t('Altbestand','Existing cards'),this.t('Öffne eine gestaltete Karte. Ändere die Farbe und brich ab.','Open a styled card. Change its color and cancel.'),this.t('Design, CSS und Position bleiben gleich.','Design, CSS and position stay unchanged.')],
      ['design',this.t('Gemeinsamer Designer','Unified designer'),this.t('Öffne das individuelle Design im Karteneditor und in den Kartenoptionen.','Open Custom design from the card editor and card options.'),this.t('Beide zeigen dieselben Werkzeuge. Ohne Card-Mod bleibt Rotapfel verfügbar.','Both show the same tools. Rotapfel remains available without card-mod.')],
      ['transfer',this.t('Vorschau','Preview'),this.t('Übertrage einen einfachen Rotapfel-Hintergrund zur Vorschau und bestätige erst nach dem Vergleich.','Preview transferring a simple Rotapfel background and compare before applying.'),this.t('Die Fläche erscheint einmal. Unsichere Übernahmen sind gesperrt.','The surface appears once. Unsafe transfers are blocked.')],
      ['trv',this.t('TRV und Reihenfolge','TRV and card order'),this.t('Prüfe vier TRV-Schriftgrößen und öffne die Reihenfolge in 02.','Check four TRV font sizes and expand card order in 02.'),this.t('Einzelgrößen haben Vorrang. 03 bleibt geschlossen.','Individual sizes take priority. 03 stays closed.')],
      ['state',this.t('Zustandsfarben','State colors'),this.t('Teste an einem Button Hintergrund, Schrift und Symbol zuerst einzeln, dann gemeinsam. Schalte ein und aus.','Try background, text and icon separately on a button, then together. Switch on and off.'),this.t('Nur gewählte Farben wechseln ohne Neuladen und kehren zurück.','Only selected colors change and revert without a reload.')],
      ['threshold',this.t('Grenzwert','Threshold'),this.t('Prüfe größer 20 mit 19, 20, 21 und unbekanntem Zustand.','Test greater than 20 with 19, 20, 21 and an unknown state.'),this.t('Nur 21 löst die Farbe aus.','Only 21 triggers the color.')],
      ['contrast',this.t('Kontrast','Contrast'),this.t('Aktiviere Kontrast auf heller und dunkler deckender Fläche. Wähle dann eine eigene Textfarbe.','Enable contrast on light and dark solid backgrounds, then pick a text color.'),this.t('Eigene Textfarbe hat Vorrang.','Explicit text color takes precedence.')],
      ['save',this.t('Wiederöffnen','Reopen'),this.t('Speichere zweimal, sichere und veröffentliche eine Kopie.','Save twice, back up and publish a copy.'),this.t('Keine doppelten Regeln. Größe und Position bleiben erhalten.','No duplicate rules. Size and position stay unchanged.')]
    ];
    if(version==='2.1.4')return [
      ['order',this.t('Kartenreihenfolge','Card order'),this.t('Klappe in 02 die Kartenreihenfolge auf, zu und wieder auf.','Expand, collapse and reopen Card order in section 02.'),this.t('Die Liste bleibt in 02. Abschnitt 03 bleibt geschlossen.','The list stays in 02. Section 03 stays closed.')],
      ['arrange',this.t('Anordnung prüfen','Preview arrangement'),this.t('Sortiere vier Karten ohne Gruppe in zwei Spalten. Brich die Vorschau ab und bestätige sie beim zweiten Versuch.','Sort four ungrouped cards into two columns. Cancel the preview, then try again and confirm.'),this.t('Erst nach der Bestätigung bewegen sich die Karten in zwei Spalten.','Cards move into two columns only after confirmation.')],
      ['font',this.t('Allgemeine Schriftgröße','General font size'),this.t('Öffne eine Appliance-TRV mit Card-Mod ohne individuelle Schriftgrößen. Wähle 18 px.','Open an Appliance TRV in card-mod without individual font sizes. Select 18 px.'),this.t('Kachelbeschriftungen, Werte und Einheiten ändern sich gemeinsam. Die Solltemperatur bleibt unverändert.','Tile labels, values and units change together. The target temperature stays unchanged.')],
      ['sizes',this.t('Einzelgrößen','Individual sizes'),this.t('Stelle Beschriftungen auf 15, Werte auf 22, Einheiten auf 13 und die Solltemperatur auf 19 px.','Set labels to 15, values to 22, units to 13 and the target temperature to 19 px.'),this.t('Alle vier Größen wirken unabhängig in der Vorschau.','All four sizes apply independently in the preview.')],
      ['reopen',this.t('Speichern und wieder öffnen','Save and reopen'),this.t('Speichere zweimal und öffne die Karte erneut. Prüfe auch das Zurücksetzen an einer Kopie.','Save twice and reopen the card. Test reset on a copy.'),this.t('Größen und Position bleiben erhalten. Zurücksetzen stellt den ursprünglichen Stil wieder her.','Sizes and position persist. Reset restores the original style.')]
    ];
    if(version==='2.1.3')return [
      ['order',this.t('Kartenreihenfolge','Card order'),this.t('Klappe die Kartenreihenfolge in 02 auf. Sortiere ohne Rahmen und teste zwei Spalten.','Expand Card order in 02. Sort without a frame and try two columns.'),this.t('Die Liste klappt in 02 auf. Erst die bestätigte Anordnung bewegt Karten.','The list expands in 02. Only confirming the arrangement moves cards.')],
      ['trv',this.t('TRV öffnen','Open TRV'),this.t('Öffne das Card-Mod-Design einer Appliance-TRV mit vorhandenem CSS.','Open card-mod design for an Appliance TRV with existing CSS.'),this.t('Die Regler zeigen die erkannten Farben, den Rand und Schatten.','Controls show detected colors, border and shadow.')],
      ['surface',this.t('Nur Hintergrund ändern','Change only the background'),this.t('Wähle #00897B und 30 % Transparenz. Speichere zweimal und öffne erneut.','Select #00897B and 30% transparency. Save twice and reopen.'),this.t('Die Farbe stimmt. Text und Rand bleiben erhalten.','Color matches. Text and border are preserved.')],
      ['state',this.t('Zustandsfarbe','State color'),this.t('Wähle eine Entität und aktiviere die Bedingung. Wechsle Ein/Aus und prüfe einen Sensorgrenzwert.','Choose an entity and enable the condition. Toggle on/off and try a sensor threshold.'),this.t('Die Farbe wechselt ohne Neuladen und fällt bei unbekanntem Zustand zurück.','Color changes without reloading and reverts on unknown state.')],
      ['reset',this.t('Wiederherstellen','Restore'),this.t('Sichere eine Kopie. Setze das Design zurück und prüfe das CSS.','Back up a copy. Reset the design and inspect the CSS.'),this.t('Der ursprüngliche Stil ist wieder vorhanden.','The original style is restored.')],
      ['optional',this.t('Optionale Erweiterung','Optional extension'),this.t('Prüfe Energy Cockpit und eine native Karte ohne Card-Mod.','Check Energy Cockpit and a native card without card-mod.'),this.t('Hinweis und Rotapfel-Design bleiben verfügbar. Die Geometrie bleibt gleich.','Guidance and Rotapfel design remain available. Geometry stays unchanged.')]
    ];
    if(version==='2.1.2')return [
      ['availability',this.t('Card-Mod prüfen','Check card-mod'),this.t('Öffne Design mit und ohne Card-Mod. Prüfe erneut nach dem Laden.','Open Design with and without card-mod. Recheck after loading.'),this.t('Ohne Erweiterung erscheint der HACS-Link. Die Karte bleibt erhalten.','Without the extension the HACS link appears and the card is preserved.')],
      ['color',this.t('Kartenfarbe','Card color'),this.t('Setze #00897B und 30 % Transparenz. Prüfe die Vorschau.','Set #00897B and 30% transparency. Inspect the preview.'),this.t('RGB 0, 137, 123 und Alpha 0,7. Text bleibt deckend.','RGB 0, 137, 123 and alpha 0.7. Text stays opaque.')],
      ['text',this.t('Schriftgrößen','Font sizes'),this.t('Ändere die Bezeichnung in Entitäten und den Button-Text getrennt.','Change the Entities label and button text separately.'),this.t('Nur die gewählte Schrift ändert sich.','Only the selected text changes.')],
      ['editor',this.t('Entwurf und Vorlagen','Draft and templates'),this.t('Öffne Design aus dem Karteneditor. Teste Abbrechen, Übernehmen und eine Designvorlage.','Open Design from the card editor. Test Cancel, Apply and a design template.'),this.t('Entwurf und Zielentität bleiben erhalten.','The draft and target entity are retained.')],
      ['css',this.t('Bestehende Regeln','Existing rules'),this.t('Speichere eine importierte Karte zweimal. Öffne sie erneut und veröffentliche eine Kopie.','Save an imported card twice. Reopen and publish a copy.'),this.t('Keine doppelten Regeln. Konflikte werden gemeldet.','Rules are not duplicated. Conflicts are reported.')],
      ['frames',this.t('Rahmenbeschriftung','Frame label'),this.t('Erstelle einen leeren Rahmen und einen um Karten. Ändere Schrift und Deckkraft. Blende den Titel aus und wieder ein.','Create an empty frame and one around cards. Change font and opacity. Hide and show the label.'),this.t('Name und Stil bleiben erhalten. Der Hintergrund hat keine doppelte Deckkraft.','Name and style persist. Background opacity is applied once.')],
      ['restore',this.t('Sicherung und Anordnung','Backup and order'),this.t('Sortiere Karten, sichere das Layout und stelle eine Kopie wieder her.','Reorder cards, back up the layout and restore a copy.'),this.t('Reihenfolge, Positionen und Design stimmen überein.','Order, positions and design match.')]
    ];
    if(version==='2.1.1')return [
      ["contrast",this.t("Schaltflächen","Buttons"),this.t("Prüfe Übersicht, Editor und Positionierung im Dunkelmodus mit Tab und Maus.","Check the overview, editor and canvas in dark mode using Tab and the mouse."),this.t("Rand, Fokus, Auswahl und inaktive Tasten sind unterscheidbar.","Borders, focus, selection and disabled controls are distinct.")],
      ["dialogs",this.t("Dialoge","Dialogs"),this.t("Öffne Konfiguration und Design. Wechsle das HA-Farbprofil.","Open configuration and design. Switch the HA color profile."),this.t("Eingaben bleiben lesbar und die Karte behält ihr Design.","Inputs remain legible and the card retains its design.")],
      ["first",this.t("Erste Karte","First card"),this.t("Füge im leeren Tab und Raum eine Vorlage ein. Speichere und öffne erneut.","Insert a template in an empty tab and room. Save and reopen."),this.t("Beide Karten sind bearbeitbar. Abbrechen fügt keine Karte hinzu.","Both cards can be edited. Cancel adds no card.")],
      ["sequence",this.t("Kartenreihenfolge","Card order"),this.t("Ziehe eine Kachel, nutze Pfeile und gib Position 1 ein. Speichere und öffne erneut.","Drag a tile, use arrows and enter position 1. Save and reopen."),this.t("Die Reihenfolge bleibt erhalten, die Positionen bleiben gleich.","Order persists without moving placed cards.")],
      ["columns",this.t("Anordnung","Arrangement"),this.t("Teste unter 03 auf dem Smartphone eine und zwei Spalten. Brich ab, übernimm und mache rückgängig.","Under 03 on a phone try one and two columns. Cancel, apply and undo."),this.t("Zeilenweise stehen 1 und 2 nebeneinander oder bei einer Spalte untereinander. Rückgängig stellt alles wieder her.","Row order places 1 and 2 side by side or vertically for one column. Undo restores everything.")],
      ["tabs",this.t("Haupttabs","Main tabs"),this.t("Verschiebe Tabs mit Pfeilen und Ziehen. Speichere und aktualisiere die Veröffentlichung.","Move tabs by arrow and drag. Save and update the publication."),this.t("Reihenfolge und Inhalte stimmen in Vorschau und Dashboard überein.","Order and content match in preview and dashboard.")],
      ["rooms",this.t("Raumtabs","Room tabs"),this.t("Tausche zwei Räume eines Tabs. Prüfe Raumleiste und zweiten Tab.","Swap two rooms in one tab. Check the room bar and another tab."),this.t("Nur die gewählten Räume wechseln die Reihenfolge. Direkte Karten bleiben separat.","Only the selected rooms change order. Direct cards remain separate.")]
    ];
    if(version==='2.0.16.6')return [
      ["edges",this.t("Sichtbare Kartenkanten","Visible card edges"),this.t("Öffne die Positionierung mit breiten und hohen Karten. Ziehe quer, hoch und diagonal und öffne erneut.","Open positioning with wide and tall cards. Resize horizontally, vertically and diagonally, then reopen."),this.t("Die sichtbare Kontur folgt dem gerenderten Inhalt. Erneutes Öffnen ändert die gespeicherten Maße nicht.","The outline follows the rendered content. Reopening preserves saved dimensions.")],
      ["fit",this.t("Bereichsrahmen anpassen","Resize area frames"),this.t("Vergrößere und verkleinere eine enthaltene Karte im Tab und in einem Raum. Prüfe Nachbarn, Rückgängig und Wiederholen.","Grow and shrink a member card in a tab and a room. Check neighbors, undo and redo."),this.t("Der Rahmen folgt den sichtbaren Kartenkanten mit Innenabstand. Bei Platzmangel bleibt der letzte gültige Stand erhalten.","The frame follows the visible card edges with padding. If space runs out, the last valid state remains.")],
      ["tiles",this.t("Miniaturen und leere Rahmen","Thumbnails and empty frames"),this.t("Öffne die Kartenübersicht und lege in der Positionierung einen leeren Bereichsrahmen an.","Open the card overview and add an empty area frame in positioning."),this.t("Miniaturen bleiben einheitlich. Der leere Rahmen bleibt frei einstellbar.","Thumbnails remain uniform. The empty frame is manually adjustable.")],
    ];
    if(version==='2.0.16.5')return [
      ["tiles",this.t("Einheitliche Kartenübersicht","Uniform card overview"),this.t("Öffne einen Tab mit breiten und hohen Karten. Wechsle zu einem Raum und prüfe auch die schmale Ansicht.","Open a tab with wide and tall cards. Switch to a room and check the narrow view too."),this.t("Die Kacheln sind gleich groß. Die Vorschauen bleiben proportional und zentriert.","Tiles have the same size. Previews remain proportional and centered.")],
      ["resize",this.t("Kartenrahmen beim Ziehen","Card outline on resize"),this.t("Ziehe eine native und eine externe Karte in Breite, Höhe und diagonal.","Resize a native and a custom card horizontally, vertically and diagonally."),this.t("Der Rahmen folgt direkt und bleibt auch nach verzögertem Rendern passend.","The outline follows immediately and remains aligned after delayed rendering.")],
      ["grow",this.t("Bereichsrahmen mitwachsen lassen","Grow an area frame"),this.t("Vergrößere eine enthaltene Karte zuerst mit Platz und dann am Rand. Prüfe Rückgängig und Wiederöffnen.","Resize a member card with room available and then at the edge. Check undo and reopening."),this.t("Der Rahmen wächst bei Platz mit. Nachbarn bleiben stehen und Rückgängig erfasst Karte und Rahmen gemeinsam.","The frame expands when there is room. Neighbors stay put, and undo covers the card and frame together.")],
    ];
    if(version==='2.0.16.4')return [
      ["contrast",this.t("Dunkles Profil","Dark profile"),this.t("Öffne Layouteditor und Positionierung. Prüfe Raster, Magnet, Hilfslinien und Bereichsrahmen.","Open the layout editor and positioning canvas. Inspect grid, snap, guides and area frames."),this.t("Beschriftungen und Bedienflächen sind lesbar. Die Karten behalten ihre Farben.","Labels and controls are readable. The cards retain their colors.")],
      ["columns",this.t("Spalten und Vorschauen","Columns and previews"),this.t("Wechsle vom Tab zu einem Raum und verkleinere das Fenster.","Switch from the tab to a room and narrow the window."),this.t("Am Desktop stehen die drei Überschriften auf einer Höhe. Die kleinen Vorschauen bleiben proportional.","The three headings align on desktop. The compact previews retain their proportions.")],
      ["frame",this.t("Auswahl einrahmen","Frame selection"),this.t("Wähle die Wetterkarte. Setze Beschriftung, Rahmenfarbe und Stärke für den neuen Rahmen und rahme die Auswahl ein.","Select the weather card. Set the label, border color and thickness for the new frame, then frame the selection."),this.t("Der erste Klick übernimmt Stil und Mitgliedschaft. Bei Platzmangel wird eine mögliche Verschiebung vorab gezeigt.","The first click applies the style and membership. If space is tight, a possible move is previewed first.")],
      ["empty",this.t("Leeren Rahmen anlegen","Add an empty frame"),this.t("Ändere die Optionen für den neuen Rahmen und wähle Rahmen hinzufügen.","Change the new frame options and select Add area frame."),this.t("Ein leerer Rahmen erscheint mit dem neuen Stil an einer freien sichtbaren Stelle.","An empty frame appears with the new style in an available visible spot.")],
      ["save",this.t("Rahmen speichern","Save frames"),this.t("Verschiebe die Rahmengruppe, speichere das Layout und öffne es erneut.","Move the framed group, save the layout and reopen it."),this.t("Stil, Lage und Mitglieder bleiben erhalten.","Style, position and members are retained.")],
      ["handoff",this.t("Prüfbericht übergeben","Hand off the test report"),this.t("Erfasse Bewertungen und Bemerkungen. Öffne das GitHub-Formular oder kopiere den Bericht.","Record results and remarks. Open the GitHub form or copy the report."),this.t("Version und Eingaben stehen im vorbereiteten Bericht.","The prepared report includes the version and your entries.")],
    ];
    if(version==='2.0.16.3')return [
      ["update",this.t("HACS-Update von a2 prüfen","Check HACS update from a2"),this.t("Aktiviere Vorabversionen. Prüfe das Update-Angebot und danach getrennt die manuelle Auswahl.","Enable prereleases. Check the update offer and then manual selection separately."),this.t("Angebot und manuelle Verfügbarkeit sind getrennt dokumentiert.","Automatic offer and manual availability are recorded separately.")],
      ["overview",this.t("Übersicht bedienen","Use the overview"),this.t("Wechsle Kacheln und Tabelle. Suche, filtere und sortiere.","Switch cards and table. Search, filter and sort."),this.t("Name, Profil, Status und Miniatur sind in beiden Ansichten erkennbar.","Name, profile, status and thumbnail are apparent in both views.")],
      ["actions",this.t("Dashboard-Aktionen prüfen","Check dashboard actions"),this.t("Lege ein Dashboard an, brich ab und öffne danach Mehr bei einer Testkopie.","Start creating a dashboard, cancel, then open More on a test copy."),this.t("Abbrechen legt nichts an. Weitere Aktionen und Löschen sind erreichbar.","Cancel creates nothing. Additional actions and deletion are accessible.")],
      ["data",this.t("Import, Sicherung und Kopie prüfen","Check import, backup and copy"),this.t("Importiere direkt oder per YAML. Sichere und stelle eine Kopie wieder her.","Import directly or via YAML. Back up and restore a copy."),this.t("Quelldashboard und bestehende Profile bleiben erhalten.","The source dashboard and existing profiles are preserved.")],
      ["scopes",this.t("Tabs und Räume wechseln","Switch tabs and rooms"),this.t("Wechsle zwischen direkten Karten und einem Raum. Wähle eine Karte.","Switch between direct cards and a room. Select a card."),this.t("Optionen beziehen sich auf die ausgewählte Karte.","Options apply to the selected card.")],
      ["draft",this.t("Ungespeicherten Entwurf prüfen","Check unsaved edits"),this.t("Ändere das Layout. Öffne die Positionierung, kehre zurück und brich Verlassen ab.","Change the layout. Open positioning, return and cancel leaving."),this.t("Die Änderung bleibt bis zur Entscheidung erhalten.","The change is retained until you decide.")],
      ["previews",this.t("Vorschauen vergleichen","Compare previews"),this.t("Öffne native und externe Karten, ändere YAML und Design und brich ab.","Open native and custom cards, change YAML and design, then cancel."),this.t("Vorschauen reagieren. Abbrechen verwirft den Entwurf.","Previews update. Cancel discards the draft.")],
      ["theme",this.t("Theme und Fensterbreite prüfen","Check theme and viewport"),this.t("Wähle die dunkle Managerdarstellung. Prüfe Eingaben, Menüs und Positionierung am Desktop, Tablet und bei 390 px.","Select the manager’s dark display. Check inputs, menus and positioning on desktop, tablet and at 390 px."),this.t("Fokus, Beschriftungen und Aktionen bleiben sichtbar und erreichbar.","Focus, labels and actions remain visible and reachable.")],
      ["zoom",this.t("Positionierung und Zoom prüfen","Check positioning and zoom"),this.t("Wechsle die Ansicht zwischen Einpassen und 100 %. Ziehe Breite, Höhe und beide Maße.","Switch between Fit and 100%. Drag width, height and both dimensions."),this.t("Der Zoom allein ändert keine Maße. Der Ziehgriff folgt der Eingabe.","Zoom alone changes no dimensions. The handle follows the input.")],
      ["frames",this.t("Bereichsrahmen prüfen","Check area frames"),this.t("Füge einen leeren Rahmen hinzu. Wähle Karten am Rand und prüfe die Verschiebevorschau. Brich einmal ab und bestätige anschließend.","Add an empty frame. Select cards near an edge and inspect the move preview. Cancel once, then confirm."),this.t("Name und Stil greifen beim ersten Mal. Eine nötige Verschiebung wird vorab angezeigt.","Name and style apply on the first attempt. Any required move is shown first.")],
      ["history",this.t("Speichern und veröffentlichen","Save and publish"),this.t("Verschiebe die Rahmengruppe, mache die Bewegung rückgängig und speichere eine Testkopie.","Move a framed group, undo the move and save a test copy."),this.t("Nach Wiederöffnen und Veröffentlichung stimmen Geometrie und Gruppierung.","Reopening and publication preserve geometry and membership.")],
      ["feedback",this.t("Prüfbericht sichern","Save the test report"),this.t("Ergänze Bewertungen und Bemerkungen. Prüfe GitHub-Vorbelegung und Kopie eines langen Berichts.","Add ratings and remarks. Check GitHub prefill and copy a long report."),this.t("Die Angaben bleiben erhalten. Sende kein Test-Issue ab.","Entries are preserved. Do not submit a test issue.")]
    ];
    if(version==='2.0.16a2')return [
      ["update",this.t("HACS-Update von a1 prüfen","Check HACS update from a1"),this.t("Aktiviere Vorabversionen. Prüfe das Update-Angebot und danach getrennt die manuelle Auswahl.","Enable prereleases. Check the update offer and then manual selection separately."),this.t("Angebot und manuelle Verfügbarkeit sind getrennt dokumentiert.","Automatic offer and manual availability are recorded separately.")],
      ["overview",this.t("Übersicht bedienen","Use the overview"),this.t("Wechsle Kacheln und Tabelle. Suche, filtere und sortiere.","Switch cards and table. Search, filter and sort."),this.t("Name, Profil, Status und Miniatur sind in beiden Ansichten erkennbar.","Name, profile, status and thumbnail are apparent in both views.")],
      ["actions",this.t("Dashboard-Aktionen prüfen","Check dashboard actions"),this.t("Lege ein Dashboard an, brich ab und öffne danach Mehr bei einer Testkopie.","Start creating a dashboard, cancel, then open More on a test copy."),this.t("Abbrechen legt nichts an. Weitere Aktionen und Löschen sind erreichbar.","Cancel creates nothing. Additional actions and deletion are accessible.")],
      ["data",this.t("Import, Sicherung und Kopie prüfen","Check import, backup and copy"),this.t("Importiere direkt oder per YAML. Sichere und stelle eine Kopie wieder her.","Import directly or via YAML. Back up and restore a copy."),this.t("Quelldashboard und bestehende Profile bleiben erhalten.","The source dashboard and existing profiles are preserved.")],
      ["scopes",this.t("Tabs und Räume wechseln","Switch tabs and rooms"),this.t("Wechsle zwischen direkten Karten und einem Raum. Wähle eine Karte.","Switch between direct cards and a room. Select a card."),this.t("Optionen beziehen sich auf die ausgewählte Karte.","Options apply to the selected card.")],
      ["draft",this.t("Ungespeicherten Entwurf prüfen","Check unsaved edits"),this.t("Ändere das Layout. Öffne die Positionierung, kehre zurück und brich Verlassen ab.","Change the layout. Open positioning, return and cancel leaving."),this.t("Die Änderung bleibt bis zur Entscheidung erhalten.","The change is retained until you decide.")],
      ["previews",this.t("Vorschauen vergleichen","Compare previews"),this.t("Öffne native und externe Karten, ändere YAML und Design und brich ab.","Open native and custom cards, change YAML and design, then cancel."),this.t("Vorschauen reagieren. Abbrechen verwirft den Entwurf.","Previews update. Cancel discards the draft.")],
      ["theme",this.t("Theme und Fensterbreite prüfen","Check theme and viewport"),this.t("Wechsle das HA-Theme und prüfe Tablet sowie schmale Ansicht.","Switch the HA theme and check tablet and narrow layouts."),this.t("Fokus, Beschriftungen und Aktionen bleiben sichtbar und erreichbar.","Focus, labels and actions remain visible and reachable.")],
      ["zoom",this.t("Positionierung und Zoom prüfen","Check positioning and zoom"),this.t("Wechsle die Ansicht zwischen Einpassen und 100 %. Ziehe Breite, Höhe und beide Maße.","Switch between Fit and 100%. Drag width, height and both dimensions."),this.t("Der Zoom allein ändert keine Maße. Der Ziehgriff folgt der Eingabe.","Zoom alone changes no dimensions. The handle follows the input.")],
      ["frames",this.t("Bereichsrahmen prüfen","Check area frames"),this.t("Füge einen leeren Rahmen hinzu. Rahme freie Karten im Tab und im Raum ein.","Add an empty frame. Frame ungrouped cards in a tab and a room."),this.t("Name und Stil greifen beim ersten Mal. Bei Platzmangel bleibt das Layout erhalten.","Name and style apply on the first attempt. Insufficient room preserves the layout.")],
      ["history",this.t("Speichern und veröffentlichen","Save and publish"),this.t("Verschiebe die Rahmengruppe, mache die Bewegung rückgängig und speichere eine Testkopie.","Move a framed group, undo the move and save a test copy."),this.t("Nach Wiederöffnen und Veröffentlichung stimmen Geometrie und Gruppierung.","Reopening and publication preserve geometry and membership.")],
      ["feedback",this.t("Prüfbericht sichern","Save the test report"),this.t("Ergänze Bewertungen und Bemerkungen. Prüfe GitHub-Vorbelegung und Kopie eines langen Berichts.","Add ratings and remarks. Check GitHub prefill and copy a long report."),this.t("Die Angaben bleiben erhalten. Sende kein Test-Issue ab.","Entries are preserved. Do not submit a test issue.")]
    ];
    if(version==='2.0.16a1')return [
      ["manual",this.t("Leerer Rahmen","Empty frame"),this.t("Füge mit „Rahmen hinzufügen“ einen Rahmen ein. Vergib direkt einen Namen und ändere Farbe und Stärke. Übernimm einmal.","Use Add area frame. Set a name, color and thickness, then apply once."),this.t("Alle Angaben bleiben beim ersten Übernehmen erhalten.","All settings are retained on the first attempt.")],
      ["around",this.t("Mehrere Karten","Multiple cards"),this.t("Wähle zwei freie Karten mit Platz rundherum und klicke unter Bereichsrahmen auf „Rahmen um ausgewählte Karten“.","Select two cards with space around them. Under Area frames choose Frame selected cards."),this.t("Der Rahmen umschließt genau die Auswahl. Positionen und Größen bleiben gleich.","The frame encloses only the selection. Positions and sizes stay unchanged.")],
      ["single",this.t("Einzelne Karte im Raum","Single card in a room"),this.t("Rahme in einem Raum eine einzelne freie Karte ein.","In a room, frame one ungrouped card."),this.t("Die Karte hat Platz für die Beschriftung über sich.","There is space above the card for the label.")],
      ["nearbar",this.t("Abstand zur Leiste","Space below the bar"),this.t("Probiere es direkt unter der Raumleiste und danach mit mindestens 40 px freiem Platz darüber und seitlich.","Try just below the room bar and then leave at least 40 px clear above and on both sides."),this.t("Bei Platzmangel erscheint ein Hinweis. Mit genügend Platz gelingt es ohne Überlappung.","Insufficient space triggers a warning. With enough space the frame fits without overlap.")],
      ["obstacle",this.t("Fremde Karten","Other cards"),this.t("Wähle nur die äußeren von drei nebeneinanderliegenden Karten und versuche sie einzurahmen.","Select only the outer two of three adjacent cards and try to frame them."),this.t("Die mittlere Karte blockiert das Einfügen. Keine Karte wird verschoben.","The middle card blocks insertion. No cards move.")],
      ["membership",this.t("Bestehende Gruppe","Existing group"),this.t("Wähle eine bereits eingerahmte und gruppierte Karte und versuche sie nochmals einzurahmen.","Try framing a card already grouped in a frame."),this.t("Ein Hinweis erscheint. Die ursprüngliche Gruppe bleibt erhalten.","A message appears. The original group stays intact.")],
      ["history",this.t("Rückgängig und Wiederholen","Undo and redo"),this.t("Lege einen Rahmen aus der Auswahl an. Klicke auf Rückgängig und dann auf Wiederholen.","Frame selected cards. Click Undo and then Redo."),this.t("Rahmen und Gruppierung verschwinden und kehren gemeinsam zurück.","Frame and membership disappear and return together.")],
      ["move",this.t("Gruppe verschieben","Move the group"),this.t("Ziehe den neuen Rahmen am Griff auf eine freie Stelle.","Drag the new frame by its handle into a free area."),this.t("Alle Mitglieder folgen mit unveränderten Abständen.","All members move together with unchanged spacing.")],
      ["persistence",this.t("Speichern und öffnen","Save and reopen"),this.t("Ändere Beschriftung und Stil des neuen Rahmens, übernimm einmal, speichere das Layout und öffne es erneut.","Change the new frame label and style, apply once, save the layout and reopen it."),this.t("Name, Stil, Gruppierung und Positionen bleiben erhalten.","Name, style, grouping and positions persist.")],
      ["publish",this.t("Testkopie veröffentlichen","Publish a test copy"),this.t("Veröffentliche eine Testkopie und vergleiche den Rahmen mit der Positionierungsfläche.","Publish a test copy and compare the frame with the positioning canvas."),this.t("Karten und Rahmen stehen wie im Editor.","Cards and frame match the editor.")]
    ];
    if(version==='2.0.15a4')return [
      ["contrast",this.t("Vorschau vergleichen","Compare previews"),this.t("Öffne eine Entities-Karte und eine Custom Card im Designeditor.","Open an Entities card and a custom card in the design editor."),this.t("Inhalte bleiben in beiden Vorschauen klar sichtbar.","Content stays clear in both previews.")],
      ["theme",this.t("Kartenhintergrund prüfen","Check card backgrounds"),this.t("Wechsle Theme und Design und ändere Transparenz und Rahmen.","Switch theme and design, then change transparency and border."),this.t("Texte und Symbole behalten ihre Deckkraft.","Text and icons retain their opacity.")],
      ["scroll",this.t("Scrollen und abbrechen","Scroll and cancel"),this.t("Scrolle zu einer späten Designoption, ändere sie und brich ab.","Scroll to a design option, change it and cancel."),this.t("Die Vorschau reagiert, und die Änderung wird verworfen.","The preview updates and the change is discarded.")],
      ["direct",this.t("Direktimport prüfen","Check direct import"),this.t("Importiere eine mehrspaltige Ansicht mit Tab-Leiste.","Import a multi-column view with tab navigation."),this.t("Die erste Reihe beginnt außerhalb der Leiste.","The first row starts outside the navigation bar.")],
      ["yaml",this.t("YAML-Import vergleichen","Compare YAML import"),this.t("Importiere dieselbe Ansicht per YAML mit demselben Profil.","Import the same view from YAML with the same profile."),this.t("Startpositionen und Kartengrößen stimmen überein.","Initial positions and card sizes match.")],
      ["bars",this.t("Leisten vergleichen","Compare navigation bars"),this.t("Prüfe Tab- und Raumleiste gemeinsam und blende sie danach aus.","Check tab and room bars together, then hide them."),this.t("Sichtbare Leisten überdecken keine Karten der importierten Ausgangsanordnung.","Visible bars do not cover cards in the initial imported arrangement.")],
      ["publish",this.t("Testkopie veröffentlichen","Publish a test copy"),this.t("Speichere, öffne erneut, veröffentliche und aktualisiere die Kopie.","Save, reopen, publish and update the test copy."),this.t("Kartenpositionen und Breiten bleiben erhalten.","Card positions and widths are preserved.")],
      ["long",this.t("Lange Texte einfügen","Paste long text"),this.t("Füge in Bemerkung und Fehlertext jeweils über 600 Zeichen mit Endmarke ein.","Paste over 600 characters with an end marker in both text fields."),this.t("Beide Endmarken bleiben sichtbar.","Both end markers remain visible.")],
      ["draft",this.t("Entwurf sichern","Save a draft"),this.t("Lade neu und prüfe Kopie, Text- und JSON-Export.","Reload and check the copy, text and JSON exports."),this.t("Jede Ausgabe enthält den vollständigen Entwurf.","Every output contains the full draft.")],
      ["limit",this.t("Überlangen Bericht sichern","Save an oversized report"),this.t("Öffne die Übergabe eines sehr langen Berichts und brich ab.","Start the handoff of a very long report and cancel."),this.t("Der Entwurf bleibt vollständig erhalten.","The complete draft remains available.")],
      ["forms",this.t("GitHub-Felder prüfen","Check GitHub fields"),this.t("Prüfe Alpha und Fehlermeldung testen mit Sonderzeichen ohne Absenden.","Check Alpha and Test bug report with special characters without submitting."),this.t("Die passenden Felder und Sonderzeichen werden übernommen.","The matching fields and special characters carry over.")],
      ["regression",this.t("Bestehende Karten prüfen","Check existing cards"),this.t("Vergleiche Kalenderhöhe, Energy Cockpit und Miniaturen in einem vorhandenen Layout.","Compare calendar height, Energy Cockpit and thumbnails in an existing layout."),this.t("Gespeicherte Maße und Bedienung bleiben erhalten.","Saved sizes and controls are preserved.")]
    ];
    if(version==='2.0.15a3')return [
      ["alpha",this.t("Alpha-Bericht übertragen","Transfer Alpha report"),this.t("Bewerte Punkte, ergänze Bemerkungen und öffne GitHub.","Rate checks, add remarks and open GitHub."),this.t("Alle Bewertungen und Bemerkungen stehen im Formular.","All ratings and remarks are in the form.")],
      ["stable",this.t("Stable-Formular prüfen","Check Stable form"),this.t("Öffne Fehlermeldung testen und vergleiche die Felder auf GitHub.","Open Test bug report and compare the GitHub fields."),this.t("Die Angaben stimmen überein. Sende kein Test-Issue ab.","The values match. Do not submit a test issue.")],
      ["encoding",this.t("Sonderzeichen prüfen","Check special characters"),this.t("Verwende mehrere Zeilen, Umlaute und Sonderzeichen.","Enter multiple lines, accents and punctuation."),this.t("Zeichen und Zeilen bleiben erhalten.","Characters and line breaks are preserved.")],
      ["long",this.t("Langen Bericht sichern","Save a long report"),this.t("Überschreite die URL-Grenze und kopiere oder exportiere.","Exceed the URL limit and copy or export."),this.t("Der vollständige Text bleibt verfügbar. GitHub öffnet erst nach Auswahl.","The full text is available. GitHub opens after an explicit choice.")],
      ["draft",this.t("Entwurf wiederfinden","Recover a draft"),this.t("Wechsle den Tab, schließe den Dialog und lade neu.","Switch tabs, close the dialog and reload."),this.t("Der Entwurf ist weiterhin ausgefüllt.","The draft still contains your entries.")],
      ["export",this.t("Frühere Entwürfe exportieren","Export earlier drafts"),this.t("Öffne den a2-Entwurf, exportiere Text und JSON und brich Zurücksetzen ab.","Open the a2 draft, export text and JSON, and cancel resetting."),this.t("Die alten und neuen Angaben bleiben getrennt erhalten.","Old and new entries remain separate and available.")],
      ["editor",this.t("Langen Karteneditor prüfen","Check a long card editor"),this.t("Scrolle im Karten- und YAML-Editor zur letzten Option und ändere sie.","Scroll to the last option in the card and YAML editors and change it."),this.t("Die Vorschau bleibt sichtbar. Abbrechen verwirft die Änderung.","The preview remains visible. Cancel discards the change.")],
      ["design",this.t("Designeditor prüfen","Check the design editor"),this.t("Scrolle zur letzten Designoption und ändere einen sichtbaren Wert.","Scroll to the last design option and change a visible value."),this.t("Die Vorschau übernimmt den Wert direkt.","The preview updates immediately.")],
      ["mobile",this.t("Schmale Ansicht prüfen","Check a narrow viewport"),this.t("Öffne den Editor schmal und klappe die Vorschau ein und aus.","Open the editor in a narrow viewport and collapse and expand the preview."),this.t("Eingaben und Aktionsbuttons bleiben erreichbar.","Inputs and action buttons remain accessible.")],
      ["direct",this.t("Mehrspaltig direkt importieren","Import multiple columns directly"),this.t("Importiere eine Sections-Ansicht mit mehreren Abschnitten.","Import a Sections view with multiple sections."),this.t("Die Abschnittsbreiten bleiben erkennbar.","The section widths are reflected.")],
      ["yaml",this.t("Mehrspaltig per YAML importieren","Import multiple columns via YAML"),this.t("Importiere dieselbe Ansicht per YAML mit demselben Profil.","Import the same view as YAML with the same profile."),this.t("Breiten und Höhen entsprechen dem Direktimport.","Widths and heights match the direct import.")],
      ["restore",this.t("Vollbreite und Restore prüfen","Check full width and restore"),this.t("Importiere eine Karte mit voller Abschnittsbreite und stelle eine alte Sicherung wieder her.","Import a full-section card and restore an old backup."),this.t("Die Karte füllt ihren Abschnitt. Das Backup behält seine Maße.","The card fills its section. The backup keeps its sizes.")],
      ["height",this.t("Vertikale Größe prüfen","Check vertical size"),this.t("Ziehe Forecast und eine native Karte am unteren Griff.","Drag the bottom handle of Forecast and a native card."),this.t("Der gespeicherte Höhenwert ändert sich ohne Verzerrung.","The saved height changes without distortion.")],
      ["calendar",this.t("Kalenderhöhe prüfen","Check calendar height"),this.t("Öffne den Kalender und passe seinen Rahmen zweimal automatisch an.","Open the calendar and run automatic frame fit twice."),this.t("Die natürliche Inhaltshöhe bleibt erhalten.","The natural content height is preserved.")],
      ["regression",this.t("Energy Cockpit und Rahmen prüfen","Check Energy Cockpit and borders"),this.t("Vergleiche Auswahlrahmen, Designrahmen und Miniatur von Energy Cockpit.","Compare the selection outline, design border and thumbnail of Energy Cockpit."),this.t("Die Bedienelemente und Konturen bleiben sichtbar.","Controls and outlines remain visible.")],
      ["publish",this.t("Testkopie veröffentlichen","Publish a test copy"),this.t("Speichere, öffne erneut, veröffentliche und aktualisiere eine Testkopie.","Save, reopen, publish and update a test copy."),this.t("Die Veröffentlichung zeigt die gespeicherte Änderung.","The publication shows the saved change.")]
    ];
    if(version==='2.0.15a2')return [
      ["calendar-x",this.t("Kalender horizontal skalieren","Calendar horizontal resize"),
        this.t("Ziehe den rechten Griff der Calendar Card Pro und vergleiche die Pixelwerte.","Drag the right handle of Calendar Card Pro and compare the pixel values."),
        this.t("Nur die Breite ändert sich.","Only the width changes.")],
      ["calendar-y",this.t("Kalender vertikal skalieren","Calendar vertical resize"),
        this.t("Ziehe den unteren Griff der Calendar Card Pro.","Drag the lower handle of Calendar Card Pro."),
        this.t("Nur die Höhe ändert sich.","Only the height changes.")],
      ["calendar-xy",this.t("Kalender diagonal skalieren","Calendar diagonal resize"),
        this.t("Ziehe die Ecke der Calendar Card Pro größer und kleiner.","Drag the corner of Calendar Card Pro to grow and shrink it."),
        this.t("Beide Maße ändern sich; die Position bleibt erhalten.","Both dimensions change while the position is preserved.")],
      ["forecast",this.t("Forecast skalieren","Resize Forecast"),
        this.t("Vergrößere und verkleinere eine HA Forecast Card im Positionseditor.","Resize a HA Forecast Card in the positioning editor."),
        this.t("Die Wetterwerte sind lesbar und bleiben innerhalb des Rahmens.","Weather data remains readable and inside the frame.")],
      ["glance",this.t("Forecast Glance prüfen","Check Forecast Glance"),
        this.t("Öffne die Glance-Variante der Wetterkarte und ändere die Kartenbreite.","Open the Glance variant of the weather card and resize its width."),
        this.t("Werte und Symbole bleiben sichtbar.","Values and icons remain visible.")],
      ["appliance-image",this.t("Appliance mit Bild skalieren","Resize appliance with image"),
        this.t("Verkleinere eine Appliance-Karte mit einem Testbild.","Shrink an appliance card with a test image."),
        this.t("Das Bild bleibt proportional und die Bedienelemente sichtbar.","The image remains proportional and the controls remain visible.")],
      ["appliance-other",this.t("Weitere Appliance skalieren","Resize another appliance"),
        this.t("Skaliere eine weitere Appliance-Karte, etwa den Kaminofen.","Resize another appliance card, such as a stove."),
        this.t("Darstellung und Beschriftung bleiben sichtbar.","The illustration and label remain visible.")],
      ["energy",this.t("Energy Cockpit prüfen","Check Energy Cockpit"),
        this.t("Ziehe die Griffe einzeln und diagonal und vergrößere bis zur Tabfläche.","Drag the handles independently and diagonally, then expand to tab size."),
        this.t("Der Karteninhalt bleibt proportional und nutzt die Fläche möglichst gut.","The content stays proportional and uses as much of the available space as possible.")],
      ["native",this.t("Native Karte skalieren","Resize a native card"),
        this.t("Verändere die Größe einer Entitäten- oder Thermostatkarte.","Resize an Entities or Thermostat card."),
        this.t("Inhalt und gewählter Rahmen bleiben sichtbar.","The contents and selected frame remain visible.")],
      ["fit",this.t("Rahmen wiederholt anpassen","Repeat automatic frame fit"),
        this.t("Führe die automatische Rahmenanpassung zweimal aus.","Run automatic frame fit twice."),
        this.t("Beim zweiten Mal ändert sich das Ergebnis nicht weiter.","The second run leaves the result unchanged.")],
      ["border",this.t("Rahmen an gerundeten Ecken","Border around rounded corners"),
        this.t("Aktiviere Rotapfel-Design und setze einen sichtbaren Rahmen.","Enable Rotapfel design and set a visible border."),
        this.t("Der Rahmen folgt der Rundung ohne farbige Überstände.","The border follows each corner without excess color.")],
      ["radius-auto",this.t("Automatischen Radius prüfen","Check automatic radius"),
        this.t("Wähle Automatisch und wechsle das Theme.","Select Automatic and change the theme."),
        this.t("Die sichtbare Rundung folgt dem Kartenstil, soweit er messbar ist.","Visible rounding follows the card style where measurable.")],
      ["radius-custom",this.t("Individuellen Radius einstellen","Set a custom radius"),
        this.t("Wähle Individuell und stelle 24 Pixel ein.","Choose Custom and set 24 pixels."),
        this.t("Die Rundung erscheint in Vorschau und Dashboard.","The rounding appears in the preview and dashboard.")],
      ["radius-square",this.t("Ohne Rundung testen","Check square corners"),
        this.t("Wähle Ohne Rundung.","Choose Square corners."),
        this.t("Der Rotapfel-Rahmen hat keine Rundung.","The Rotapfel border has square corners.")],
      ["transparency",this.t("Rahmen und Transparenz prüfen","Check border and transparency"),
        this.t("Ändere Rahmenbreite und Hintergrundtransparenz.","Change border width and background transparency."),
        this.t("Nur die gewählte Hintergrundfläche wird transparent.","Only the chosen background area becomes transparent.")],
      ["reset",this.t("Standarddesign wiederherstellen","Reset design"),
        this.t("Setze das Design auf Standard zurück.","Reset the design to defaults."),
        this.t("Zusätzliche Rotapfel-Rahmen und Hintergrund verschwinden.","Extra Rotapfel borders and backgrounds disappear.")],
      ["tab-thumb",this.t("Miniaturen direkter Karten","Direct card thumbnails"),
        this.t("Öffne die Kartenübersicht eines Tabs und wechsle die Auswahl.","Open a tab card list and switch the selection."),
        this.t("Inhalt ist zentriert und der innere Rahmen passt zur Karte.","Contents are centered and the inner border fits the card.")],
      ["room-thumb",this.t("Miniaturen in Räumen","Room thumbnails"),
        this.t("Öffne einen Raum mit mehreren Karten und ändere die Fensterbreite.","Open a room with multiple cards and change the window width."),
        this.t("Die Miniaturen passen in ihre Kacheln.","The thumbnails fit their tiles.")],
      ["editors",this.t("Editoren vergleichen","Compare editors"),
        this.t("Öffne dieselbe Karte im Karten- und Designeditor.","Open the same card in the card and design editors."),
        this.t("Beide zeigen den Kartentyp und die sichtbaren Inhalte.","Both show the card type and visible contents.")],
      ["ha-height",this.t("Höhe beim direkten Import","Direct import height"),
        this.t("Importiere eine Sections-Ansicht ohne Reihenangaben direkt aus Home Assistant.","Import a Sections view without row counts directly from Home Assistant."),
        this.t("Ausgangshöhen berücksichtigen den Kartentyp und überlappen sich nicht.","Starting heights account for card type without overlap.")],
      ["yaml-height",this.t("Höhe beim YAML-Import","YAML import height"),
        this.t("Importiere dieselbe vollständige Dashboard-YAML.","Import the same complete dashboard YAML."),
        this.t("Beide Importwege liefern dieselbe Ausgangsanordnung.","Both import paths produce the same initial arrangement.")],
      ["restore",this.t("Bestehende Geometrie bewahren","Preserve existing geometry"),
        this.t("Öffne ein bestehendes Layout und stelle eine ältere Sicherung als Kopie wieder her.","Open an existing layout and restore an older backup as a copy."),
        this.t("Die gespeicherten Maße einschließlich 76 px bleiben erhalten.","Saved sizes, including 76 px, are preserved.")],
      ["reopen",this.t("Speichern und wieder öffnen","Save and reopen"),
        this.t("Passe eine Karte an, speichere und öffne das Layout erneut.","Adjust a card, save, then reopen the layout."),
        this.t("Geometrie und Design bleiben erhalten.","Geometry and design are preserved.")],
      ["publish",this.t("Veröffentlichung vergleichen","Compare publication"),
        this.t("Veröffentliche eine Testkopie und aktualisiere sie nach einer Änderung.","Publish a test copy and update it after a change."),
        this.t("Das Dashboard zeigt die Änderung und die gespeicherte Anordnung.","The dashboard shows the change and the saved arrangement.")],
      ["bug",this.t("Stable-Fehlermeldung öffnen","Open Stable bug report"),
        this.t("Wähle Fehlermeldung testen und gib synthetische Angaben ein.","Choose Test bug report and enter synthetic values."),
        this.t("Das Formular öffnet sich mit der installierten Version.","The form opens with the installed version.")],
      ["github",this.t("GitHub-Felder prüfen","Check GitHub fields"),
        this.t("Öffne GitHub und vergleiche alle Felder. Sende kein Test-Issue ab.","Open GitHub and compare every field. Do not submit a test issue."),
        this.t("Die vorausgefüllten Angaben entsprechen der Eingabe.","The prefilled values match your input.")],
      ["special",this.t("Mehrzeilige Angaben und Sonderzeichen","Multiline input and special characters"),
        this.t("Teste Umlaute, Sonderzeichen und mehrere Zeilen. Kopiere anschließend einen langen Bericht.","Test accents, special characters, and multiple lines. Then copy a long report."),
        this.t("Zeichen bleiben erhalten; lange Berichte lassen sich vollständig kopieren.","Characters are preserved and long reports can be copied in full.")],
      ["alpha",this.t("Alpha-Testbericht übergeben","Pass an Alpha test report"),
        this.t("Bewerte die 30 Punkte, ergänze Bemerkungen und öffne den GitHub-Entwurf.","Rate all 30 checks, add remarks, and open the GitHub draft."),
        this.t("Der Bericht bleibt lokal erhalten und ist bei URL-Grenzen vollständig kopierbar.","The report remains saved locally and can be copied in full when the URL is too long.")],
      ["groups",this.t("Bereichsrahmen und Kollision","Area frames and collisions"),
        this.t("Verschiebe eine Gruppe mit Bereichsrahmen neben andere Karten.","Move a group with an area frame next to other cards."),
        this.t("Mitglieder behalten ihre relative Lage und Kollisionsregeln greifen.","Members keep their relative positions and collision rules apply.")],
      ["existing",this.t("Bestehende Karten prüfen","Check existing cards"),
        this.t("Öffne ein bestehendes Dashboard und prüfe mehrere native und externe Karten.","Open an existing dashboard and check several native and external cards."),
        this.t("Darstellung und Bedienung bleiben erhalten.","Rendering and controls continue to work.")]
    ];
    if(version==='2.0.15a1')return [
      ['direct',this.t("Manager direkt öffnen","Open manager directly"),
        this.t("Öffne den Manager in einem neuen Tab und bearbeite eine Karte.","Open the manager in a new tab and edit a card."),
        this.t("Die Vorschau zeigt Karteninhalt beim ersten Öffnen.","The preview shows content on the first opening.")],
      ['yaml',this.t("Entities als YAML","Entities from YAML"),
        this.t("Füge eine Entities-Karte mit einer vorhandenen Entität per YAML ein.","Add an Entities card from YAML with one existing entity."),
        this.t("Name und Zustand erscheinen vor dem Speichern.","The name and state appear before saving.")],
      ['json',this.t("Entities als JSON","Entities from JSON"),
        this.t("Gib dieselbe Karte als JSON ein und ändere ihren Titel.","Enter the same card as JSON and change its title."),
        this.t("Der neue Titel und derselbe Zustand sind sichtbar.","The new title and the same state are visible.")],
      ['many',this.t("Zehn Entities-Zeilen","Ten Entities rows"),
        this.t("Verwende zehn Entitäten, entferne eine und füge eine andere hinzu.","Use ten entities, remove one and add another."),
        this.t("Alle zehn aktuellen Zeilen bleiben lesbar.","All ten current rows remain readable.")],
      ['entity',this.t("Entity und Sensor","Entity and sensor"),
        this.t("Öffne je eine Entity- und Sensor-Karte und wechsle Entität oder Name.","Open an Entity card and a Sensor card and change the entity or name."),
        this.t("Messwert, Einheit und die Änderung erscheinen.","The value, unit and changed field appear.")],
      ['mushroom',this.t("Mushroom-Vorlage","Mushroom template"),
        this.t("Ändere den Primärtext einer installierten Mushroom Template Card.","Change the primary text of an installed Mushroom Template Card."),
        this.t("Die Karte zeigt den aktualisierten Text.","The card shows the updated text.")],
      ['custom',this.t("Weitere Custom Card","Another custom card"),
        this.t("Ändere einen sichtbaren Parameter einer installierten Custom Card.","Change a visible option of an installed custom card."),
        this.t("Der Inhalt reagiert im geöffneten Editor.","The content updates in the open editor.")],
      ['design',this.t("Designeditor prüfen","Check design editor"),
        this.t("Ändere den Rahmen und brich danach ab.","Change the border and then cancel."),
        this.t("Inhalt und Designänderung sind sichtbar, die gespeicherte Karte bleibt erhalten.","Content and the design change are visible, and the saved card is preserved.")],
      ['invalid',this.t("Ungültige YAML korrigieren","Correct invalid YAML"),
        this.t("Gib kurz ungültige YAML ein und korrigiere sie.","Enter invalid YAML briefly, then correct it."),
        this.t("Die Meldung verschwindet und die Vorschau erscheint wieder.","The message clears and the preview returns.")],
      ['diag',this.t("Vorschau-Diagnose","Preview diagnostics"),
        this.t("Öffne bei einem Vorschaufehler die technischen Details und kopiere sie.","Open the technical details on a preview failure and copy them."),
        this.t("Phase und Kartengröße erscheinen ohne Konfiguration oder Zugangsdaten.","The phase and dimensions appear without configuration or credentials.")],
      ['restore',this.t("Dashboard wiederherstellen","Restore a dashboard"),
        this.t("Lade eine eigene JSON-Sicherung als Kopie.","Restore your own JSON backup as a copy."),
        this.t("Die Kopie hat die erwarteten Tabs, Karten und Maße.","The copy has the expected tabs, cards and dimensions.")],
      ['restored-edit',this.t("Wiederhergestellte Karte bearbeiten","Edit a restored card"),
        this.t("Öffne eine Karte der Kopie in beiden Editoren und ändere einen sichtbaren Wert.","Open a copied card in both editors and change a visible value."),
        this.t("Inhalt und Änderung erscheinen in der Vorschau.","The preview shows the content and the change.")],
      ['x',this.t("Energy Cockpit horizontal","Energy Cockpit width"),
        this.t("Ziehe den rechten Griff größer und kleiner.","Drag the right handle outward and inward."),
        this.t("Nur die Breite ändert sich und der Inhalt wird eingepasst.","Only width changes and content fits the frame.")],
      ['y',this.t("Energy Cockpit vertikal","Energy Cockpit height"),
        this.t("Ziehe den unteren Griff größer und kleiner.","Drag the bottom handle outward and inward."),
        this.t("Nur die Höhe ändert sich und der Inhalt wird eingepasst.","Only height changes and content fits the frame.")],
      ['xy',this.t("Energy Cockpit diagonal","Energy Cockpit diagonal"),
        this.t("Ziehe den Eckgriff in beide Richtungen.","Drag the corner handle outward and inward."),
        this.t("Beide Maße reagieren, und die sichtbare Kontur bleibt bündig.","Both dimensions respond, and the outline stays flush.")],
      ['move',this.t("Energy Cockpit verschieben","Move Energy Cockpit"),
        this.t("Verschiebe die Karte direkt nach dem Ziehen.","Move the card just after resizing."),
        this.t("Maße bleiben gleich und die Kartenkontur folgt.","Dimensions stay fixed and the outline follows.")],
      ['wallpanel',this.t("Energy Cockpit 1445 × 973","Energy Cockpit 1445 × 973"),
        this.t("Setze das Rahmenmaß auf 1445 × 973 und prüfe den Karteninhalt.","Set the frame to 1445 × 973 and check card content."),
        this.t("Die Darstellung nutzt möglichst viel Fläche ohne Abschneiden.","The card uses as much area as possible without clipping.")],
      ['full',this.t("Energy Cockpit über die Tabfläche","Energy Cockpit across the tab"),
        this.t("Prüfe 1920 × 1080 mit oberer Navigation und Rahmen 1920 × 994 ab Y 86.","Test 1920 × 1080 with top navigation and a 1920 × 994 frame from Y 86."),
        this.t("Die Karte nutzt die Fläche möglichst weit ohne Verzerrung oder Überlagerung.","The card uses as much area as possible without distortion or overlap.")],
      ['neighbors',this.t("Nachbarkarten prüfen","Check neighboring cards"),
        this.t("Skaliere Energy Cockpit zwischen anderen Karten.","Resize Energy Cockpit beside other cards."),
        this.t("Nachbarn behalten ihre Größe. Kollisionen folgen der eingestellten Verschiebung.","Neighbors keep their size. Collisions follow the configured push behavior.")],
      ['profiles',this.t("Geräteprofile vergleichen","Compare device profiles"),
        this.t("Wiederhole das Ziehen auf einem weiteren Profil mit anderer Auflösung.","Repeat the resize with a second profile at another resolution."),
        this.t("Die Maße bleiben unabhängig und die Karte bleibt sichtbar.","Dimensions stay independent and the card remains visible.")],
      ['variable',this.t("Variables Layout mit Bild","Variable layout with background"),
        this.t("Öffne ein variables Testlayout mit Hintergrund und wechsle die Fensterbreite.","Open a variable test layout with a background and change the window width."),
        this.t("Hintergrund, Karte und Leisten bleiben sichtbar.","The background, card and bars stay visible.")],
      ['reopen',this.t("Speichern und wieder öffnen","Save and reopen"),
        this.t("Notiere Maße, speichere und öffne das Layout erneut.","Record the dimensions, save, and reopen the layout."),
        this.t("Position und Rahmengröße stimmen überein.","Position and frame dimensions match.")],
      ['publish',this.t("Testdashboard veröffentlichen","Publish a test dashboard"),
        this.t("Öffne die separate Veröffentlichung und vergleiche die Karte mit dem Editor.","Open the separate publication and compare the card with the editor."),
        this.t("Karte und Geometrie entsprechen dem gespeicherten Layout.","Card content and geometry match the saved layout.")],
      ['regression',this.t("Bestehende Karten prüfen","Check other cards"),
        this.t("Skaliere eine Standardkarte und eine bisher funktionierende Custom Card.","Resize one native card and one previously working custom card."),
        this.t("Beide behalten ihr bisheriges Verhalten.","Both retain their previous behavior.")],
      ['update',this.t("Versionsanzeige vergleichen","Compare version display"),
        this.t("Vergleiche installierte und angebotene Version in Manager und HACS.","Compare installed and offered versions in the manager and HACS."),
        this.t("Der Manager zeigt die installierte Version und das von HA gemeldete Update.","The manager displays the installed version and the update reported by HA.")],
    ];
    if(version==='2.0.14a9')return [
      ['entities',this.t("Entities per YAML","Entities from YAML"),
        this.t("Füge eine Entities-Karte per YAML ein. Füge eine Entität hinzu und entferne eine andere.","Add an Entities card from YAML. Add one entity and remove another."),
        this.t("Die Vorschau zeigt die aktuellen Zeilen mit ihren Zuständen.","The preview shows the current rows and their states.")],
      ['entity',this.t("Entity-Karte","Entity card"),
        this.t("Öffne eine Entity-Karte und wähle eine andere Entität.","Open an Entity card and select a different entity."),
        this.t("Name und Zustand wechseln vor dem Speichern.","The name and state change before saving.")],
      ['sensor',this.t("Sensor-Karte","Sensor card"),
        this.t("Öffne eine Sensor-Karte mit Verlaufsdaten und ändere den Namen.","Open a Sensor card with history and change its name."),
        this.t("Neuer Name, Messwert, Einheit und Verlauf sind sichtbar.","The new name, value, unit and history are visible.")],
      ['mushroom',this.t("Mushroom Template Card","Mushroom Template Card"),
        this.t("Öffne eine Mushroom Template Card und ändere den Primärtext.","Open a Mushroom Template Card and change its primary text."),
        this.t("Die gerenderte Karte zeigt den neuen Text und den Entitätszustand.","The rendered card shows the new text and entity state.")],
      ['custom',this.t("Weitere Custom Card","Another custom card"),
        this.t("Öffne eine installierte Custom Card und ändere eine sichtbare Option.","Open an installed custom card and change a visible option."),
        this.t("Der Karteninhalt reagiert vor dem Speichern.","The card content updates before saving.")],
      ['design',this.t("Vorschau im Designeditor","Design editor preview"),
        this.t("Ändere Rahmen und Transparenz. Brich anschließend ab.","Change the border and transparency. Then cancel."),
        this.t("Der Karteninhalt bleibt sichtbar. Die gespeicherten Werte bleiben erhalten.","Card content stays visible. Saved values are preserved.")],
      ['yaml',this.t("Ungültige YAML korrigieren","Correct invalid YAML"),
        this.t("Gib kurz ungültige YAML ein und korrigiere sie im geöffneten Editor.","Enter invalid YAML briefly, then correct it in the open editor."),
        this.t("Die Meldung verschwindet und die Vorschau erscheint wieder.","The error clears and the preview returns.")],
      ['pv-x',this.t("Energy Cockpit horizontal","Energy Cockpit width"),
        this.t("Ziehe den rechten Griff größer und kleiner.","Drag the right handle outward and inward."),
        this.t("Nur die gespeicherte Breite ändert sich. Der Auswahlrahmen folgt der sichtbaren Karte.","Only the saved width changes. The outline follows the visible card.")],
      ['pv-y',this.t("Energy Cockpit vertikal","Energy Cockpit height"),
        this.t("Ziehe den unteren Griff größer und kleiner.","Drag the bottom handle outward and inward."),
        this.t("Nur die gespeicherte Höhe ändert sich. Der Auswahlrahmen folgt der sichtbaren Karte.","Only the saved height changes. The outline follows the visible card.")],
      ['pv-xy',this.t("Energy Cockpit diagonal","Energy Cockpit diagonal resize"),
        this.t("Ziehe den Eckgriff mehrmals größer und kleiner.","Drag the corner handle outward and inward several times."),
        this.t("Beide Maße reagieren. Der Inhalt bleibt vollständig sichtbar.","Both dimensions respond. All content stays visible.")],
      ['pv-move',this.t("Energy Cockpit verschieben","Move Energy Cockpit"),
        this.t("Verschiebe die Karte direkt nach einer Größenänderung.","Move the card immediately after resizing it."),
        this.t("Karte und Auswahlrahmen bewegen sich gemeinsam.","The card and outline move together.")],
      ['pv-full',this.t("Energy Cockpit über die Tabfläche","Energy Cockpit across the tab"),
        this.t("Lege die Karte allein in einen Tab. Ziehe sie bis zum verfügbaren Rand mit und ohne Leisten.","Place the card alone in a tab. Resize it to the available edges with and without navigation bars."),
        this.t("Der Inhalt bleibt vollständig sichtbar und verdeckt keine Leiste.","All content remains visible and clear of the bars.")],
      ['reopen',this.t("Speichern und erneut öffnen","Save and reopen"),
        this.t("Notiere Position und Größe, speichere und öffne das Layout erneut.","Record the position and size, save, then reopen the layout."),
        this.t("Position, gespeicherte Maße und sichtbare Kartengröße stimmen überein.","Position, saved dimensions and visible card size match.")],
      ['publish',this.t("Veröffentlichung vergleichen","Compare the published dashboard"),
        this.t("Veröffentliche ein separates Testdashboard und öffne es.","Publish a separate test dashboard and open it."),
        this.t("Geometrie und Karteninhalt entsprechen dem gespeicherten Layout.","Geometry and card content match the saved layout.")],
      ['regression',this.t("Funktionierende Karten vergleichen","Compare working cards"),
        this.t("Skaliere eine HA-Standardkarte und eine bisher funktionierende Custom Card.","Resize a native HA card and a previously working custom card."),
        this.t("Beide Karten verhalten sich beim Ziehen und Speichern wie zuvor.","Both cards behave as before when resizing and saving.")],
    ];
    if(version==='2.0.14a8')return [
      ['cancel',this.t("Erstellung abbrechen","Cancel creation"),
        this.t("Lasse den Namen leer und klicke auf Abbrechen. Wiederhole es mit Namen.","Leave the name blank and cancel. Repeat with a name."),
        this.t("Der Dialog schließt sich ohne neuen Eintrag.","The dialog closes without creating a dashboard.")],
      ['editor-bg',this.t("Hintergrund im Editor","Editor background"),
        this.t("Öffne einen Tab mit eigenem Bild und seine Positionierungsfläche.","Open a tab with an uploaded image and its positioning canvas."),
        this.t("Beide zeigen das Bild mit derselben Ausrichtung.","Both show the image with the same alignment.")],
      ['optimize',this.t("Großes Bild hochladen","Upload a large image"),
        this.t("Wähle ein JPEG zwischen 1 und 10 MiB. Prüfe die Vorschau.","Choose a JPEG between 1 and 10 MiB and check the preview."),
        this.t("Die Zielgröße liegt bei höchstens 640 KiB. Das Bild bleibt proportional.","The result is at most 640 KiB and keeps its proportions.")],
      ['published-bg',this.t("Bild veröffentlichen","Publish a background"),
        this.t("Speichere das Layout, veröffentliche es und lade das Dashboard neu.","Save the layout, publish it and reload the dashboard."),
        this.t("Das Bild bleibt sichtbar. Der unsignierte Bildpfad ist abgemeldet gesperrt.","The image remains visible. Signed-out access to the unsigned path is denied.")],
      ['duplicate',this.t("Kopien benennen","Name copies"),
        this.t("Importiere dieselbe JSON-Sicherung zweimal als neues Dashboard.","Restore the same JSON backup twice as new dashboards."),
        this.t("Die Vorschläge unterscheiden sich und lassen sich ändern. Das Original bleibt erhalten.","The suggested names differ and can be edited. The original remains intact.")],
      ['entities',this.t("Entitäten über YAML","Entities from YAML"),
        this.t("Füge eine Entities-Karte mit gültiger Entität ein. Ändere die YAML vor dem Speichern.","Add an entities card with a valid entity. Edit its YAML before saving."),
        this.t("Die Vorschau übernimmt die Änderung.","The preview updates.")],
      ['entity-sensor-preview',this.t("Entity- und Sensor-Karte prüfen","Check entity and sensor cards"),
        this.t("Öffne eine Entity-Karte und eine Sensor-Karte mit gültigen Entitäten jeweils im Karten- und Designeditor. Wechsle im Karteneditor die Entität und ändere im Designeditor den Rahmen.",
          "Open an entity card and a sensor card with valid entities in both editors. Change the entity in the card editor and the border in the design editor."),
        this.t("Die Vorschau zeigt Zustand und Einheit der gewählten Entität. Der Rahmen reagiert sofort.","The preview shows the selected entity’s state and unit. The border updates immediately.")],
      ['template-preview',this.t("Mushroom-Vorlage prüfen","Check a Mushroom template"),
        this.t("Öffne mit installiertem Mushroom eine Template Card in beiden Editoren. Ändere den Titel im Karteneditor. Gib anschließend kurz ungültiges YAML ein und korrigiere es.",
          "With Mushroom installed, open a Template Card in both editors. Change the title in the card editor, enter invalid YAML, then correct it."),
        this.t("Die Vorschau zeigt den neuen Titel. Nach der YAML-Korrektur verschwindet die Fehlermeldung. Gerätesteuerung bleibt gesperrt.",
          "The preview shows the new title. The error clears after correcting the YAML. Device controls remain inactive.")],
      ['custom',this.t("Custom Card prüfen","Check a custom card"),
        this.t("Öffne eine installierte Custom Card und ändere einen sichtbaren Wert.","Open an installed custom card and edit a visible setting."),
        this.t("Die Vorschau ändert sich vor dem Speichern.","The preview changes before saving.")],
      ['design',this.t("Design testen","Test card design"),
        this.t("Ändere Rahmen und Transparenz. Brich anschließend ab.","Change border and transparency, then cancel."),
        this.t("Die Vorschau reagiert und die gespeicherte Karte bleibt unverändert.","The preview responds and the saved card stays unchanged.")],
      ['kiosk',this.t("Kiosk-Modus","Kiosk mode"),
        this.t("Importiere ein Dashboard mit kiosk_mode und prüfe den YAML-Export.","Import a dashboard with kiosk_mode and inspect the YAML export."),
        this.t("Benutzeroptionen bleiben auf Dashboard-Ebene erhalten.","User options remain at dashboard level.")],
      ['swipe',this.t("Wischgesten","Swipe navigation"),
        this.t("Importiere swipe_nav und öffne die Veröffentlichung mit installierter Erweiterung.","Import swipe_nav and open the published dashboard with the extension installed."),
        this.t("Die konfigurierten Wischgesten wechseln die Ansicht.","Configured swipes switch views.")],
      ['origin',this.t("Quellpfad prüfen","Check source path"),
        this.t("Importiere dasselbe Dashboard mit internen Links einmal direkt aus Home Assistant und einmal per YAML. Prüfe den Quellpfad und veröffentliche die Kopie.","Import the same dashboard with internal links directly from Home Assistant and again from YAML. Check the source path and publish the copy."),
        this.t("Die Veröffentlichung gelingt ohne ungeklärte interne Ziele.","Publication succeeds with no unresolved internal destinations.")],
      ['routes',this.t("Links der Kopie","Links in the copy"),
        this.t("Öffne von jeder Ansicht alle internen Ziele und einen externen Link.","Follow every internal destination from each view and test an external link."),
        this.t("Interne Links bleiben in der Kopie. Externe Links bleiben unverändert.","Internal links stay in the copy. External links remain unchanged.")],
      ['energy',this.t("Energy Cockpit skalieren","Resize Energy Cockpit"),
        this.t("Ziehe den rechten, unteren und diagonalen Griff in Safari und Edge.","Drag the right, bottom and corner handles in Safari and Edge."),
        this.t("Auswahlrahmen und Karte passen sofort zusammen.","The outline matches the card immediately.")],
      ['restore',this.t("Kopie veröffentlichen","Publish a restored copy"),
        this.t("Sichere die Kopie als JSON, stelle sie separat wieder her und veröffentliche sie erneut.","Back up the copy as JSON, restore separately and republish."),
        this.t("Bild, Erweiterungen und interne Navigation bleiben funktionsfähig.","The image, extensions and internal navigation still work.")]
    ];
    if(version==='2.0.14a7')return [
      ['background-access',this.t('Bildzugriff prüfen','Check image access'),
        this.t('Öffne ein veröffentlichtes Dashboard mit hochgeladenem Bild als normaler Benutzer. Öffne anschließend nur den Bildpfad ohne Fragezeichen und Signatur in einem privaten Fenster ohne Anmeldung.',
          'Open a published dashboard with an uploaded background as a regular user. Then open the image URL without its query string in a signed-out private window.'),
        this.t('Im Dashboard erscheint das Bild. Ohne Anmeldung wird der Zugriff verweigert.',
          'The dashboard displays the image. Signed-out access is denied.')],
      ['background-restore',this.t('Bild wiederherstellen','Restore a background'),
        this.t('Sichere ein Testdashboard mit Hintergrundbild als JSON und stelle es als Kopie wieder her.',
          'Back up a test dashboard with a background as JSON and restore a copy.'),
        this.t('Das Bild erscheint auch nach erneutem Öffnen der Kopie.',
          'The image is still visible after reopening the copy.')],
      ['yaml-import',this.t('YAML prüfen','Check YAML'),
        this.t('Teste eine große Dashboard-YAML und fehlerhafte Karten-YAML. Öffne währenddessen eine zweite Home-Assistant-Ansicht.',
          'Try a large dashboard YAML file and invalid card YAML. Open another Home Assistant view during import.'),
        this.t('Die zweite Ansicht reagiert. Gültige Daten erscheinen in der Vorschau, fehlerhafte Eingaben ergeben eine verständliche Meldung.',
          'The other view responds. Valid data appears in the preview and invalid input produces a clear error.')],
      ['entry-reload',this.t('Neueinrichtung im Testsystem','Set up again on a test system'),
        this.t('Entferne nur im Testsystem den Integrationseintrag und füge ihn ohne Neustart wieder hinzu. Öffne den Manager.',
          'On a test system only, remove the integration entry and add it again without restarting. Open the manager.'),
        this.t('Der Manager öffnet sich einmal in der Seitenleiste und die gespeicherten Dashboards sind vorhanden.',
          'The sidebar lists the manager once and saved dashboards are available.')],
      ['duplicate-entry',this.t('Doppelte Einrichtung prüfen','Check duplicate setup'),
        this.t('Versuche bei vorhandener Integration, Rotapfel Dashboard Manager erneut hinzuzufügen.',
          'With the integration installed, try adding Rotapfel Dashboard Manager again.'),
        this.t('Eine Meldung in der gewählten Sprache erklärt, dass die Integration bereits eingerichtet ist.',
          'A translated message explains that the integration is already configured.')]
    ];
    if(version==='2.0.14a6')return [
      ['energy-cockpit-axes',this.t('Energy Cockpit in Apple Safari ziehen','Resize Energy Cockpit in Apple Safari'),
        this.t('Ziehe nacheinander am rechten, unteren und diagonalen Griff. Vergrößere und verkleinere die Karte bei vier und zwölf Spalten.',
          'Drag the right, bottom and corner handles in turn. Enlarge and shrink the card with four and twelve columns.'),
        this.t('Umrandung und Ziehgriffe folgen der sichtbaren Karte. Beim einachsigen Ziehen bleibt das andere gespeicherte Maß erhalten.',
          'The outline and resize handles follow the visible card. A single-axis drag preserves the other stored dimension.')],
      ['energy-cockpit-publish',this.t('Energy Cockpit speichern und veröffentlichen','Save and publish Energy Cockpit'),
        this.t('Platziere Energy Cockpit als einzelne Tabkarte im festen und variablen Profil. Speichere, öffne erneut und veröffentliche ein Testdashboard mit Navigation.',
          'Place Energy Cockpit as the only tab card in fixed and responsive profiles. Save, reopen and publish a test dashboard with navigation.'),
        this.t('Die gespeicherten Maße bleiben erhalten. Die Karte ist vollständig sichtbar und bedienbar.',
          'The saved dimensions remain intact. The entire card is visible and usable.')],
      ['comparison-cards',this.t('Weitere Karten prüfen','Check other cards'),
        this.t('Ziehe die Griffe einer nativen Karte und einer weiteren Custom Card. Prüfe Einrasten und benachbarte Karten.',
          'Drag the handles of a native card and another custom card. Check snapping and neighbouring cards.'),
        this.t('Die Karten bleiben wie gewohnt bedienbar. Die gespeicherten Rechtecke bestimmen Abstände und Kollisionen.',
          'The cards remain usable. The stored rectangles determine spacing and collisions.')],
      ['original-visibility',this.t('Ursprüngliche Sichtbarkeit prüfen','Check original visibility'),
        this.t('Aktualisiere eine importierte Dashboard-Kopie mit Originalregeln und öffne sie mit den vorgesehenen Konten.',
          'Update an imported dashboard copy using original rules and open it with the intended user accounts.'),
        this.t('Die Veröffentlichung gelingt und die Regeln werden angewendet.',
          'Publication succeeds and the original rules are applied.')]
    ];
    if(version==='2.0.14a5')return [
      ['original',this.t('Originale Regeln veröffentlichen','Publish original rules'),
        this.t('Aktualisiere Schalter Import im Originalmodus. Prüfe mit zwei Konten, ändere einen Entitätszustand und variiere die Fensterbreite.',
          'Update the imported switch dashboard in original mode. Use two accounts, change an entity state and resize the window.'),
        this.t('Tabnavigation, Abschnitte und Karten folgen den geprüften Regeln ohne Neuladen.',
          'Tab navigation, sections and cards follow the tested rules without reloading.')],
      ['users',this.t('Alle Benutzer','All users'),
        this.t('Wähle Alle Benutzer, prüfe die Regelliste und bestätige. Öffne das Dashboard als Standardbenutzer.',
          'Select All users, review the rule list and confirm. Open the dashboard as a standard user.'),
        this.t('Die ersetzten Regeln bleiben in der Importkopie gespeichert.',
          'The imported copy retains the rules replaced in the publication.')],
      ['admin',this.t('Nur Administratoren','Administrators only'),
        this.t('Wechsle zu Nur Administratoren. Prüfe Seitenleiste und direkten Aufruf mit zwei Konten.',
          'Switch to Administrators only. Check the sidebar and direct navigation using two accounts.'),
        this.t('Home Assistant steuert die native Anzeige gemäß dem gewählten Modus.',
          'Home Assistant controls the native display according to the selected mode.')],
      ['conflict',this.t('Konflikt prüfen','Review a conflict'),
        this.t('Öffne eine Importkopie mit einem unbekannten Bedingungstyp. Prüfe Bereich und Element, bearbeite die Regel und prüfe erneut.',
          'Open an imported copy with an unknown condition. Review its location and element, edit the rule and recheck.'),
        this.t('Der Originalmodus bleibt bis zur Korrektur gesperrt. Abbrechen erhält die Regeln.',
          'Original mode stays blocked until the conflict is resolved. Cancel preserves the rules.')]
    ];
    if(version==='2.0.14a4')return [
      ['visibility-original',this.t('Originale Regeln','Original rules'),
        this.t('Importiere ein Dashboard mit Benutzer- und Statusregeln an Karten oder Abschnitten. Veröffentliche im Originalmodus und prüfe mit zwei Konten.',
          'Import a dashboard with user and state rules on cards or sections. Publish in original mode and test with two accounts.'),
        this.t('Karten folgen den unterstützten Regeln. Nicht unterstützte Regeln werden angezeigt und sperren diesen Modus.',
          'Cards follow supported rules. Unsupported rules are listed and block this mode.')],
      ['visibility-switch',this.t('Sichtbarkeit ändern','Change visibility'),
        this.t('Öffne eine ältere Importkopie. Veröffentliche als Alle Benutzer, wechsle zu Nur Administratoren und zurück zu den Originalregeln.',
          'Open an older imported copy. Publish for all users, switch to administrators only, then restore the original rules.'),
        this.t('Die Bestätigung nennt die betroffenen Regeln. Der Administratormodus ändert die Seitenleiste. Prüfe auch die direkte URL.',
          'Confirmation lists the affected rules. Administrator mode changes the sidebar. Also check the direct URL.')],
      ['frontend-version',this.t('Frontend nach Update','Frontend after updating'),
        this.t('Öffne Rotapfel nach dem Update. Lade das Frontend bei abweichender Versionsanzeige neu. Speichere vorher offene Änderungen.',
          'Open Rotapfel after updating. Reload the frontend if the versions differ. Save pending changes first.'),
        this.t('Frontend und Backend zeigen 2.0.14a4. Diese Prüfliste erscheint in der Übersicht.',
          'Frontend and backend show 2.0.14a4. This checklist appears in the overview.')],
      ['issue-import',this.t('Rückmeldungen übernehmen','Import feedback'),
        this.t('Sende je ein markiertes Test- und Fehlerformular. Prüfe den nächsten und den erneuten Importlauf.',
          'Submit one labeled test report and one labeled bug report. Check the next import run and a repeated run.'),
        this.t('Für jedes öffentliche Issue entsteht genau eine private Kopie.',
          'Each public issue produces exactly one private copy.')]
    ];
    if(version==='2.0.14a3')return [
      ['fut05-sections',
        this.t('Sections-Dashboard aus Testbericht #42','Sections dashboard from test report #42'),
        this.t('Importiere ein manuell erstelltes Sections-Dashboard. Prüfe Überschriften, Abschnittsfolge und Kartenraster.',
          'Import a manually created Sections dashboard. Check headings, section order and card grid.'),
        this.t('Alle Karten erscheinen in der Vorschau und lassen sich im Ziellayout bearbeiten.',
          'All cards appear in the preview and can be edited in the target layout.')],
      ['fut05-mixed',
        this.t('Gemischtes Dashboard über beide Wege','Mixed dashboard through both import paths'),
        this.t('Importiere dieselbe Quelle mit Sections, Sidebar, Masonry, Panel und Unteransichten direkt und über YAML. Wähle dasselbe Zielprofil.',
          'Import the same source with Sections, Sidebar, Masonry, Panel and subviews directly and from YAML. Select the same target profile.'),
        this.t('Ansichten, Karten, Reihenfolge und Ausgangsmaße stimmen überein. Das Original bleibt erhalten.',
          'Views, cards, order and starting dimensions match. The source remains intact.')],
      ['fut05-generated',
        this.t('Automatische Quellen ausschließen','Exclude generated sources'),
        this.t('Prüfe die automatische Overview, Simon42 und eine manuell erstellte Gegenprobe namens Overview.',
          'Check the generated Overview, Simon42 and a manually created dashboard named Overview.'),
        this.t('Die automatisch erzeugten Quellen sind gesperrt. Die manuell gepflegte Overview lässt sich importieren.',
          'Generated sources are blocked. The manually configured Overview can be imported.')],
      ['fut05-publication',
        this.t('Navigation und Sichtbarkeit','Navigation and visibility'),
        this.t('Prüfe im Testdashboard einen Link zur Unteransicht und den Rückweg. Vergleiche mit zwei Benutzern und prüfe eine Quelle mit Sichtbarkeitsregeln.',
          'In a test dashboard, follow a link to a subview and back. Compare two users and try a source with visibility rules.'),
        this.t('Interne Links bleiben in der Kopie. Regeln, die Rotapfel nicht sicher durchsetzt, sperren die Veröffentlichung.',
          'Internal links stay in the copy. Rules Rotapfel cannot reliably enforce block publication.')]
    ];
    if(!ROTAPFEL_CHECKLIST_VERSIONS.includes(this._installedVersion))return [];
    return [
      ['fut05-direct',
        this.t('Direktimport','Direct import'),
        this.t('Wähle ein manuell erstelltes Panel- oder Masonry-Dashboard in „HA-Dashboard importieren“. Wähle ein Profil, prüfe die Vorschau und speichere.',
          'Select a manually created Panel or Masonry dashboard in “Import HA dashboard”. Choose a profile, review the preview and save.'),
        this.t('Eine eigenständige Kopie entsteht. Das Original bleibt erhalten.','An independent copy is created. The original is preserved.')],
      ['fut05-yaml',
        this.t('YAML-Import','YAML import'),
        this.t('Füge die vollständige Lovelace-YAML desselben Dashboards ein und wähle dasselbe Zielprofil.',
          'Paste the complete Lovelace YAML of the same dashboard and select the same target profile.'),
        this.t('Ansichten, Karten und Ausgangsmaße stimmen mit dem Direktimport überein.',
          'Views, cards and starting dimensions match the direct import.')],
      ['fut05-exclusions',
        this.t('Nicht unterstützte Quellen','Unsupported sources'),
        this.t('Prüfe die Quellauswahl und importiere Dashboard-YAML mit Sections oder Sidebar.',
          'Check the source picker and try importing dashboard YAML with Sections or Sidebar.'),
        this.t('Automatische und Strategie-Dashboards sind nicht auswählbar. Bei Sections oder Sidebar erklärt die Vorschau die Sperre.',
          'Generated and strategy dashboards are unavailable. For Sections or Sidebar the preview explains why import is blocked.')],
      ['fut05-publish',
        this.t('Kopie bearbeiten und veröffentlichen','Edit and publish the copy'),
        this.t('Verschiebe und skaliere Karten. Speichere, öffne erneut und veröffentliche ein separates Testdashboard. Prüfe auch eine Kopie mit Sichtbarkeitsregeln.',
          'Move and resize cards. Save, reopen and publish a separate test dashboard. Also try a copy with visibility rules.'),
        this.t('Geometrie und Karten bleiben erhalten. Interne Navigation öffnet die Kopie. Nicht durchsetzbare Regeln sperren die Veröffentlichung.',
          'Geometry and cards are preserved. Internal navigation opens the copy. Rules that cannot be enforced block publication.')],
      ['energy-cockpit',
        this.t('Energy Cockpit in Apple Safari','Energy Cockpit in Apple Safari'),
        this.t('Ziehe den Auswahlrahmen in der Positionierungsfläche horizontal, vertikal und an beiden Achsen.',
          'Drag the selection outline in the positioning canvas horizontally, vertically and on both axes.'),
        this.t('Der Rahmen folgt der fertig gerenderten Karte im geöffneten Editor. Die Karte behält ihre Skalierung.',
          'The outline follows the fully rendered card in the open editor. The card retains its scale.')],
      ['feedback',
        this.t('Öffentliches Issue und Dev-Kopie','Public issue and Dev copy'),
        this.t('Öffne den Testbericht auf GitHub, prüfe die Angaben und sende ihn ab. Lass den Import auch nach dem Schließen der Dev-Kopie erneut laufen.',
          'Open the test report on GitHub, review it and submit it. Run the import again after closing the Dev copy.'),
        this.t('Nach manuellem Absenden entsteht ein öffentliches Issue mit tester-feedback und der Dev-Import übernimmt es einmal. Die Prüfliste bleibt lokal erhalten.',
          'Manual submission creates one public issue labeled tester-feedback, which the Dev workflow imports once. The checklist remains saved locally.')]
    ];
  }
  studioBackup(){
    const uid=()=>Array.from(crypto.getRandomValues(new Uint32Array(4)),x=>x.toString(16).padStart(8,'0')).join('');
    const cards=['03 Studio','04 Studio'].map((title,i)=>({
      id:uid(),title,type:'custom',variant:'ha-native',
      custom_config:{type:'button',name:title,icon:'mdi:palette',tap_action:{action:'none'},hold_action:{action:'none'},double_tap_action:{action:'none'}},
      position:{x:50+i*450,y:80,w:380,h:245},
      design:{width:2,height:110,bg:'#418888',fg:'#ffffff',accent:'#334455',external_mode:'wrapper',
        radius_mode:'custom',radius:16,opacity:80,border_width:0,shadow:i?'soft':'none'}
    }));
    return {format:'rotapfel-dashboard-backup',schema_version:1,manager_version:ROTAPFEL_FRONTEND_VERSION,
      dashboard:{name:'Studio 216',profile:'desktop',layoutProfile:'desktop',theme:'light',deviceProfiles:{},
        canvas:{mode:'fixed',width:1000,height:800,columns:12,gap:0},
        tabs:[{id:uid(),name:'Studio',rooms:[{id:uid(),name:'Studio',cards}]}]}};
  }
  setupStudio(dialog,persist,key){
    const t=(de,en)=>this.t(de,en);
    const button=dialog.querySelector('#studio-create'),message=dialog.querySelector('#studio-status');
    if(!button||!message)return;
    const storage=key+':studio';
    let id=this._studioIds?.get(storage);
    try{id??=localStorage.getItem(storage);}catch{}
    const existing=()=>id&&this.items?.find(x=>x.id===id);
    const update=()=>{
      button.textContent=existing()?t('Testdashboard öffnen','Open test dashboard')+' · '+existing().name:
        t('Testdashboard erstellen','Create test dashboard');
    };
    update();
    button.onclick=async()=>{
      if(this._studioBusy||!persist())return;
      message.textContent='';
      this._studioBusy=true;button.disabled=true;
      try{
        if(!existing()){
          if(!confirm(t('Unveröffentlichte Testkopie anlegen? Gleichnamige Dashboards bleiben erhalten.','Create an unpublished test copy? Dashboards with the same name are preserved.')))return;
          const backup=this.studioBackup();
          const result=await this.api('restore_backup',{backup});
          const saved=result.dashboards.find(x=>x.tabs?.[0]?.id===backup.dashboard.tabs[0].id);
          if(!saved?.id)throw Error();
          this.items=result.dashboards;
          id=saved.id;
          (this._studioIds??=new Map()).set(storage,id);
          try{localStorage.setItem(storage,id);}catch{}
        }
        if(!dialog.isConnected||!dialog.open||this.editing)return;
        dialog.close();
        this.render();
        const article=[...this.shadowRoot.querySelectorAll('#dashboard-list article')].find(x=>x.dataset.id===id);
        article?.querySelector('[data-action="layout"]')?.click();
      }catch{
        message.textContent=t('Testdashboard nicht bestätigt. Prüfe vor dem Wiederholen die Übersicht auf eine neue Kopie.','Test dashboard not confirmed. Check the overview for a new copy before retrying.');
      }finally{this._studioBusy=false;button.disabled=false;update();}
    };
  }
  checklistPictures(dialog){
    const t=(de,en)=>this.t(de,en);
    const images=[
      ['transfer','studio',t('Testdashboard erstellen','Create test dashboard')],
      ['transfer','ready',t('Design wählen und Vorschau starten','Choose design and start preview')],
      ['transfer','preview',t('Farbe, Transparenz und Übernehmen','Color, transparency and Apply')],
      ['guard','guard',t('Schatten und gesperrte Aktion','Shadow and disabled action')],
      ['push','push',t('Karte vergrößern und Bereich verschieben','Enlarge card and move area')],
      ['state','state',t('Schalter, Schriftfarbe und Symbolfarbe','Toggle, text and icon colors')],
      ['threshold','threshold',t('Zahlenhelfer, Vergleich und Grenzwert','Number helper, comparison and threshold')],
      ['dial','dial',t('Bogen und Skalenhintergrund','Arc and dial track')],
      ['appliances','appliances',t('Gerätetitel und Vorschau','Device title and preview')]
    ];
    for(const [id,file,title] of images){
      if(!dialog.querySelector('[data-check="'+id+'"] label'))continue;
      const details=document.createElement('details'),summary=document.createElement('summary');
      summary.textContent=t('Beispielbild','Example')+' · '+title;
      const zoom=document.createElement('button'),img=document.createElement('img'),box=document.createElement('div');
      zoom.type='button';zoom.className='secondary';zoom.setAttribute('aria-pressed','false');
      zoom.textContent=t('Vergrößern','Enlarge');box.className='check-picture';box.tabIndex=0;
      img.alt=title;box.append(img);details.append(summary,zoom,box);
      dialog.querySelector('[data-check="'+id+'"] label').before(details);
      details.ontoggle=()=>{
        if(details.open&&!img.hasAttribute('src'))img.src='/rotapfel_dashboard_manager/frontend/'+ROTAPFEL_FRONTEND_VERSION+'/check-'+file+'-'+t('de','en')+'.png';
      };
      zoom.onclick=()=>{
        const large=box.classList.toggle('large');
        zoom.setAttribute('aria-pressed',String(large));
        zoom.textContent=large?t('Einpassen','Fit'):t('Vergrößern','Enlarge');
      };
      img.onerror=()=>{zoom.hidden=true;box.textContent=t('Bild nicht verfügbar. Folge den Textschritten.','Image unavailable. Follow the written steps.');};
    }
  }

  bindBugChoices(form,t,idea=false){
    const catalog=this.feedbackCatalog(t);
    const generic=[['other',t('Sonstiges','Other')],['unsure',t('Nicht sicher','Not sure')]];
    const problems=idea?[
      ['simplify',t('Bedienung vereinfachen','Simplify interaction')],['appearance',t('Darstellung verbessern','Improve appearance')],
      ['extend',t('Funktion erweitern','Extend a feature')],['new',t('Neue Funktion ergänzen','Add a feature')],
      ['accessibility',t('Barrierefreiheit verbessern','Improve accessibility')],['speed',t('Ablauf beschleunigen','Speed up a workflow')],...generic
    ]:[
      ['unresponsive',t('Aktion reagiert nicht','Action does not respond')],
      ['result',t('Ergebnis stimmt nicht','Incorrect result')],
      ['input',t('Eingabe wird verändert','Input is changed')],
      ['geometry',t('Position oder Größe stimmt nicht','Incorrect position or size')],
      ['appearance',t('Darstellung stimmt nicht','Incorrect appearance')],
      ['lost',t('Änderung geht verloren','Change is lost')],
      ['missing',t('Inhalt fehlt','Missing content')],['double',t('Inhalt erscheint doppelt','Duplicate content')],
      ['error',t('Fehlermeldung erscheint','Error message appears')],
      ['aborted',t('Vorgang bricht ab','Operation stops unexpectedly')],
      ['slow',t('Reaktion ist verzögert','Delayed response')],...generic
    ];
    const [area,problem,action]=['area',idea?'kind':'problem','action'].map(key=>form.elements.namedItem('bug-'+key));
    const details=action.closest('details');
    const fill=(select,rows)=>select.replaceChildren(new Option(t('Bitte auswählen …','Please select …'),''),
      ...rows.map(([code,label])=>new Option(label,code)));
    const restore=(select,value)=>{
      if(!value||typeof value!=='string')return;
      select.value=value;
      // Older drafts can contain free text or retired choices. Keep them as text, never markup.
      if(select.selectedIndex<0)select.add(new Option(value,value,false,true));
    };
    const scopes=new Map(catalog.map(([id,label])=>[id,label]));
    const known=new Set(catalog.flatMap(([, ,actions])=>actions.map(([key])=>key)));
    let lastArea,lastProblem;
    const refresh=(saved=null)=>{
      if(saved){
        fill(area,[...scopes,...generic]);fill(problem,problems);
        restore(area,saved.area);restore(problem,idea?saved.kind:saved.problem);
      }
      if(saved||lastArea!==area.value){
        const prior=saved?saved.action:action.value;
        lastArea=area.value;
        fill(action,generic);
        for(const [id,label,rows] of catalog){
          if(scopes.has(area.value)&&area.value!==id)continue;
          const group=document.createElement('optgroup');group.label=label;
          for(const [key,text] of rows)group.append(new Option(text,key));
          action.append(group);
        }
        if(saved&&prior&&!known.has(prior))restore(action,prior);
        else {action.value=prior||'';if(action.selectedIndex<0)action.value='';}
      }
      if(details&&(saved||lastProblem!==problem.value||problem.value==='unresponsive'||action.value))
        details.open=problem.value==='unresponsive'||!!action.value;
      lastProblem=problem.value;
    };
    const labels=fields=>{
      for(const select of [area,problem,action]){
        const option=select.selectedOptions[0];
        if(!select.value||!option)continue;
        const group=select===action&&!scopes.has(area.value)&&option.closest('optgroup');
        fields[select.name.slice(4)]=(group?group.label+' · ':'')+option.textContent;
      }
      return fields;
    };
    return {refresh,labels};
  }
  sessionControls(t){
    return `<details id="session-controls">
      <summary>${t('Sitzungsdiagnose','Session diagnostics')}</summary>
      <p>${t('Seit dem Öffnen nur im Arbeitsspeicher: höchstens 100 Ereignisse aus 15 Minuten. Ausschalten oder Schließen des Managers löscht den Verlauf.',
        'In memory since opening the manager: at most 100 events from the past 15 minutes. Turning recording off or closing the manager clears the history.')}</p>
      <label><input id="session-record" type="checkbox"> ${t('Verlauf aufzeichnen','Record history')}</label>
      <p>${t('Zeit seit Start, Bereich, Aktion, Impuls, Start und Ergebnis. „delivered“ bedeutet nur zugestellt, „open“ noch ohne Ergebnis.',
        'Time since opening, area, action, trigger, start and result. “delivered” only means dispatched; “open” means no result yet.')}</p>
      <pre id="session-log" tabindex="0"></pre>
      <div class="actions">
        <button id="session-save" type="button" class="secondary">${t('Als Datei speichern','Save as file')}</button>
        <button id="session-clear" type="button" class="secondary">${t('Leeren','Clear')}</button>
      </div>
      <label><input id="session-attach" type="checkbox"> ${t('Gezeigten Auszug dem öffentlichen Fehlerbericht beifügen','Include the displayed excerpt in the public bug report')}</label>
      <p>${t('Nur für diese Meldung. Abwählen entfernt den Auszug vor der Übergabe. Bereits geöffnete Seiten, Kopien und Dateien bleiben unverändert.',
        'For this report only. Uncheck to remove the excerpt before handoff. Previously opened pages, copies and files are unaffected.')}</p>
    </details>`;
  }
  bindSessionControls(form,t,update){
    const history=this._session;
    const get=id=>form.querySelector('#session-'+id);
    const record=get('record'),attach=get('attach'),log=get('log'),save=get('save'),clear=get('clear');
    // Freeze the displayed text, not a reference to mutable events. Even an
    // operation completing while this form is open must not change consent.
    let excerpt='',closed=false;
    const refresh=()=>{
      if(closed)return;
      excerpt=history?.read()||'';
      log.textContent=excerpt||t('Kein Verlauf vorhanden.','History is empty.');
      record.disabled=!history;record.checked=!!history?.enabled;
      attach.checked=false;attach.disabled=save.disabled=clear.disabled=!excerpt;
    };
    refresh();
    if(history)history.onDrop=()=>{refresh();update();};
    record.oninput=record.onchange=()=>{
      if(!closed&&history&&history.enabled!==record.checked)history.setRecording(record.checked);
    };
    clear.onclick=()=>{if(!closed)history?.clear();};
    const checkAge=()=>{if(!closed)history?.read();};
    // Background tabs can throttle expiry timers. Check again on use, including
    // the manual link, before allowing the browser to follow an old URL.
    form.querySelector('#feedback-handoff').addEventListener('click',checkAge,true);
    save.onclick=()=>{
      checkAge();
      if(!excerpt||!form.isConnected||!form.closest('dialog').open)return;
      const link=document.createElement('a');
      const url=URL.createObjectURL(new Blob([excerpt],{type:'text/plain;charset=utf-8'}));
      link.href=url;link.download='rotapfel-session.txt';link.click();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
    };
    return {
      refresh,
      included(){checkAge();return attach.checked&&excerpt?t('Sitzungsdiagnose','Session diagnostics')+':\n'+excerpt:'';},
      dispose(){
        closed=true;if(history)history.onDrop=null;
        attach.checked=false;log.textContent='';excerpt='';
      }
    };
  }
  openProjectFeedback(kind,previous=false){
    if(previous&&(kind!=='checklist'||this._installedVersion!=='2.1.10'))return;
    const hasBugTest=['2.0.15a2','2.0.15a3','2.0.15a4','2.0.16a1','2.0.16a2','2.0.16.3','2.0.16.4','2.0.16.5','2.0.16.6','2.1.1','2.1.2','2.1.3','2.1.4','2.1.5','2.1.6','2.1.7','2.1.8','2.1.9','2.1.10'].includes(this._installedVersion);
    const testingBug=kind==='test-bug'&&hasBugTest;
    const issue=kind==='issue',idea=kind==='idea',columnsMode=issue||idea;
    if(!testingBug&&kind!==this.feedbackKind()&&!(issue&&this.feedbackKind()==='checklist')&&!(idea&&this.feedbackKind()))return;
    const t=(de,en)=>this.t(de,en),e=value=>this.esc(value);
    const checklist=kind==='checklist',version=previous?'2.1.9':this._installedVersion;
    const readPrevious=()=>{
      try{return JSON.parse(localStorage.getItem('rotapfel-checklist:2.1.9:'+this._hass.user.id));}
      catch{return null;}
    };
    if(previous&&!Array.isArray(readPrevious()?.results))return;
    this._closeFeedback?.();
    const haVersion=(previous?readPrevious()?.environment:this._hass?.config?.version)||t('Unbekannt','Unknown');
    const steps=checklist?this.releaseChecklist(version):[];
    const sections=['2.1.8','2.1.9'].includes(version)
      ? {0:'A · 2.1.7',12:'B · 2.1.8',...(version==='2.1.9'?{42:'C · 2.1.9'}:{})}
      : {};
    const previewDiagnostic=previous||idea?null:this._lastPreviewDiagnostic;
    const diagnosticLabel=issue?t('Gezeigte Vorschau-Diagnose dem öffentlichen Fehlerbericht beifügen','Include the displayed preview diagnostics in the public bug report'):t('Gezeigte Diagnose dem öffentlichen Testbericht beifügen','Include the displayed diagnostics in the public test report');
    const bugFields=idea?[
      ['title',t('Titel','Title')],['area',t('Betroffener Bereich','Affected area')],['kind',t('Art des Vorschlags','Type of suggestion')],
      ['action',t('Betroffene Aktion','Affected action')],['location',t('Genaue Stelle','Exact location')],
      ['today',t('Heutiger Ablauf','Current workflow')],['change',t('Gewünschte Änderung','Requested change')],
      ['benefit',t('Nutzen','Benefit')],['example',t('Beispiel','Example')]
    ]:[['title',t('Titel','Title')],['area',t('Bereich','Area')],['description',t('Beschreibung','Description')],['steps',t('Schritte zum Nachstellen','Steps to reproduce')],['expected',t('Erwartetes Verhalten','Expected behavior')],['observed',t('Tatsächliches Verhalten','Actual behavior')],['evidence',t('Bemerkungen','Remarks')]];
    if(issue)bugFields.splice(1,1,
      ['area',t('Betroffener Bereich','Affected area')],['problem',t('Art des Problems','Type of problem')],
      ['action',t('Betroffene Aktion','Affected action')],['location',t('Genaue Stelle','Exact location')]);
    const bugForm=()=>{
      const labels=Object.fromEntries(bugFields);
      const text=name=>{
        const required=idea&&['title','change'].includes(name)?'required':'';
        return `<label>${labels[name]}${required?' *':''}${name==='title'?`<input name="bug-title" ${required}>`:`<textarea name="bug-${name}" rows="3" ${required}></textarea>`}</label>`;
      };
      const choice=name=>`<label>${labels[name]}<select name="bug-${name}" ${name==='area'?'autofocus':''}></select></label>`;
      return `<div class="bug-columns"><section><h3>${t('Einordnung','Classification')}</h3>
        <p>${t('Alle Angaben hier sind freiwillig. Der Bereich grenzt die Aktionen ein.','All fields here are optional. The area narrows down the actions.')}</p>
        ${choice('area')}${choice(idea?'kind':'problem')}
        ${idea?choice('action'):`<details id="bug-actions"><summary>${labels.action}</summary>${choice('action')}</details>`}
        ${text('location')}</section>
        <section><h3>${idea?t('Dein Vorschlag','Your suggestion'):t('Fehlerbeschreibung','Bug description')}</h3>
        ${idea?`<p>${t('* Nur Titel und gewünschte Änderung sind erforderlich.','* Only the title and requested change are required.')}</p>`:''}
        ${(idea?['title','today','change','benefit','example']:['title','description','steps','expected','observed','evidence']).map(text).join('')}</section>
        <section><h3>${t('Öffentliche Vorschau','Public preview')}</h3>
        ${issue?this.sessionControls(t):''}
        <p>${t('Entferne private Informationen vor der Übergabe.','Remove private information before handing off the report.')}</p>
        <pre id="bug-preview"></pre></section></div>`;
    };
    const statuses={unchecked:t('Nicht geprüft','Not tested'),passed:t('Bestanden','Passed'),failed:t('Fehlgeschlagen','Failed')};
    if(checklist&&['2.1.6','2.1.7','2.1.8','2.1.9','2.1.10','2.2.2'].includes(version))statuses.na=t('Nicht anwendbar','Not applicable');
    const destination='https://github.com/bax680/rotapfel-homeassistant-dashboard-manager/issues';
    const dialog=document.createElement('dialog');
    dialog.classList.add('feedback-dialog');
    if(columnsMode)dialog.classList.add('bug-dialog');
    dialog.innerHTML=`<form method="dialog" autocomplete="off" ${idea?'novalidate':''} aria-labelledby="feedback-title">
      <h2 id="feedback-title">${idea?t('Verbesserung vorschlagen','Suggest an improvement'):checklist?t('Änderungen testen','Test changes'):testingBug?t('Fehlermeldung testen','Test bug report'):t('Fehler melden','Report a bug')}</h2>
      ${idea?`<p>${t('Nur deine Angaben, keine Diagnose. Keine automatische Umsetzung: Wir entscheiden gemeinsam nach Machbarkeit und Aufwand.',
        'Only your entries, no diagnostics. No automatic implementation: we decide together based on feasibility and effort.')}</p>`:`<p>Rotapfel ${e(version)} · Home Assistant ${e(haVersion)}</p>`}
      ${testingBug?`<p>${t('Verwende Testdaten und sende auf GitHub kein Test-Issue ab.','Use sample data and do not submit a test issue on GitHub.')}</p>`:''}
      <p>${t('Die Meldung ist nach dem Absenden öffentlich. Prüfe die Angaben und sende sie selbst auf GitHub ab.',
        'Your issue becomes public after submission. Review the details and submit it yourself on GitHub.')}</p>
      ${checklist?steps.map(([id,title,action,expected],index)=>`${sections[index]?'<h3>'+sections[index]+'</h3>':''}<fieldset data-check="${id}">
        <legend>${['2.1.6','2.1.7','2.1.8','2.1.9','2.1.10','2.2.2'].includes(version)?String(index+1).padStart(2,'0')+' · ':''}${e(title)}</legend>
        ${['2.1.6','2.1.7','2.1.8','2.1.9','2.1.10','2.2.2'].includes(version)&&id==='transfer'?'<button type="button" id="studio-create"></button><p role="status" id="studio-status"></p>':''}<p>${e(action)}</p><p><strong>${t('Erwartet','Expected')}</strong> ${e(expected)}</p>
        <label>${t('Bewertung','Result')}<select name="${id}">${Object.entries(statuses).map(([key,text])=>`<option value="${key}">${e(text)}</option>`).join('')}</select></label>
        <label>${t('Bemerkung','Remark')}<textarea name="${id}-remark" rows="2"></textarea></label>
        ${['2.0.14a5','2.0.15a3','2.0.15a4','2.0.16a1','2.0.16a2','2.0.16.3','2.0.16.4','2.0.16.5','2.0.16.6','2.1.1','2.1.2','2.1.3','2.1.4','2.1.5','2.1.6','2.1.7','2.1.8','2.1.9','2.1.10','2.2.2'].includes(version)?`<label data-failure hidden>${t('Fehlerbeschreibung','Error description')}
          <textarea name="${id}-failure" rows="2"></textarea></label>`:''}
      </fieldset>`).join(''):columnsMode?bugForm():bugFields.map(([name,label])=>`<label>${label}${name==='title'||name==='area'?
        `<input name="bug-${name}" maxlength="200">`:`<textarea name="bug-${name}" rows="3"></textarea>`}</label>`).join('')}
      ${previewDiagnostic?`<details><summary>${t('Vorschau-Diagnose','Preview diagnostics')}</summary>
        <pre style="white-space:pre-wrap">${e(previewDiagnostic)}</pre>
        <label><input name="preview-diagnostic" type="checkbox">
          ${diagnosticLabel}
        </label></details>`:''}
      <p role="status" id="feedback-status"></p><div id="feedback-handoff"></div>
      <textarea id="feedback-copy-text" aria-label="${idea?t('Vorschlag zum Kopieren','Suggestion text to copy'):t('Bericht zum Kopieren','Report text to copy')}" readonly hidden rows="8"></textarea>
      <div class="actions">
        <button type="submit" id="feedback-submit">${idea?t('Vorschlag auf GitHub öffnen','Open suggestion on GitHub'):checklist?t('Testbericht auf GitHub öffnen','Open test report on GitHub'):
          t('Fehlermeldung auf GitHub öffnen','Open bug report on GitHub')}</button>
        <button type="button" class="secondary" id="feedback-copy">${idea?t('Vorschlag kopieren','Copy suggestion'):t('Bericht kopieren','Copy report')}</button>
        <button value="close" class="secondary" formnovalidate>${t('Schließen','Close')}</button>
      </div>
    </form>`;
    this.shadowRoot.append(dialog);
    const form=dialog.querySelector('form'),submit=dialog.querySelector('#feedback-submit');
    let switchColumn;
    if(columnsMode){
      const columns=form.querySelector('.bug-columns'),sections=[...columns.children];
      const bar=document.createElement('div');bar.className='bug-tabs';bar.hidden=true;
      bar.setAttribute('role','group');bar.setAttribute('aria-label',idea?t('Vorschlagsansicht','Suggestion view'):t('Berichtsansicht','Report view'));
      let current=0;
      const show=index=>{
        current=index;
        sections.forEach((section,i)=>{
          section.hidden=!bar.hidden&&i!==index;
          bar.children[i].setAttribute('aria-pressed',String(i===index));
        });
      };
      switchColumn=show;
      [t('Bereich','Area'),idea?t('Vorschlag','Suggestion'):t('Bericht','Report'),t('Vorschau','Preview')].forEach((label,i)=>{
        const button=document.createElement('button');button.type='button';button.textContent=label;
        button.className='secondary';button.onclick=()=>show(i);bar.append(button);
      });
      columns.before(bar);
      const size=new ResizeObserver(()=>{
        const compact=columns.clientWidth<870;
        if(compact===!bar.hidden)return;
        const focus=this.shadowRoot.activeElement;
        const index=sections.findIndex(section=>section.contains(focus));
        bar.hidden=!compact;show(index<0?current:index);
        if(!compact&&bar.contains(focus))sections[current].querySelector('input,select,textarea,h3[tabindex]')?.focus();
      });
      size.observe(columns);
      dialog.addEventListener('close',()=>size.disconnect(),{once:true});
    }
    const status=dialog.querySelector('#feedback-status'),inputs=name=>form.elements.namedItem(name);
    const handoff=dialog.querySelector('#feedback-handoff');
    const copy=dialog.querySelector('#feedback-copy'),copyText=dialog.querySelector('#feedback-copy-text');
    const user=this._hass?.user?.id;
    // Historical test forms keep their existing drafts, separate from real reports.
    const prefix=idea?'rotapfel-idea:':checklist?'rotapfel-checklist:':issue&&hasBugTest?'rotapfel-issue:':'rotapfel-bug:';
    const key=ver=>user?prefix+ver+':'+user:null;
    const storageKey=key(version);
    const values=()=>steps.map(([id,title,action,expected])=>({id,title,action,expected,status:inputs(id).value,
      remark:inputs(id+'-remark').value,failure:inputs(id+'-failure')?.value||''}));
    const bugValues=()=>Object.fromEntries(bugFields.map(([name])=>[name,inputs('bug-'+name).value]));
    const choices=columnsMode?this.bindBugChoices(form,t,idea):null;
    // Persist stable codes; every public output uses the same translated representation.
    const draft=(local=false)=>({...(idea?{}:{version,environment:haVersion}),...(checklist?{results:values()}:
      {fields:choices&&!local?choices.labels(bugValues()):bugValues()})});
    const read=storage=>{
      try{return storage?JSON.parse(localStorage.getItem(storage)):null;}
      catch{return null;}
    };
    const persist=()=>{
      try{if(!storageKey)throw Error();localStorage.setItem(storageKey,JSON.stringify(draft(true)));return true;}
      catch{status.textContent=t('Lokales Speichern fehlgeschlagen. Sichere den Bericht per Kopie oder Export.',
        'Local saving failed. Save the report by copying or exporting it.');return false;}
    };
    const counter=document.createElement('p');
    const count=()=>{counter.textContent=values().filter(v=>v.status!=='unchecked').length+' / '+steps.length+' '+t('bewertet','rated');};
    if(checklist&&['2.1.8','2.1.9','2.1.10','2.2.2'].includes(version)){
      status.before(counter);
      form.addEventListener('change',count);
    }
    const restore=()=>{
      const saved=read(storageKey);
      if(checklist){
        for(const item of Array.isArray(saved?.results)?saved.results:[]){
          if(!steps.some(([id])=>id===item.id)||!Object.hasOwn(statuses,item.status))continue;
          inputs(item.id).value=item.status;
          inputs(item.id+'-remark').value=item.remark||'';
          if(inputs(item.id+'-failure'))inputs(item.id+'-failure').value=item.failure||'';
        }
      }else{
        for(const [name] of bugFields)inputs('bug-'+name).value=saved?.fields?.[name]||'';
        choices?.refresh(saved?.fields||{});
      }
    };
    const showFailures=()=>{
      for(const [id] of steps){
        const remark=inputs(id+'-remark');
        const needsReason=inputs(id).value==='na';
        remark.required=needsReason;
        remark.placeholder=needsReason?t('Bitte begründen','Please give a reason'):'';
        remark.setCustomValidity(needsReason&&!remark.value.trim()?remark.placeholder:'');
        const field=inputs(id+'-failure');
        if(field)field.closest('label').hidden=inputs(id).value!=='failed'&&!field.value;
      }
    };
    if(checklist&&steps.some(([id])=>id==='transfer')&&['2.1.6','2.1.7','2.1.8','2.1.9','2.1.10','2.2.2'].includes(version)){
      this.setupStudio(dialog,persist,storageKey);
      this.checklistPictures(dialog);
    }
    restore();
    if(columnsMode){
      inputs('bug-location').placeholder=t('Zum Beispiel Menü „Mehr“ oder eine nicht aufgeführte Aktion','For example, the More menu or an action not listed');
      dialog.querySelector('#bug-preview').closest('section').querySelector('h3').tabIndex=-1;
    }
    if(counter.isConnected)count();
    showFailures();
    let revision=0,session;
    const invalidate=()=>{
      revision++;
      handoff.querySelectorAll('a').forEach(link=>link.removeAttribute('href'));
      handoff.replaceChildren();copyText.hidden=true;copyText.value='';status.textContent='';
    };
    const valid=()=>{
      if(!dialog.open||!dialog.isConnected||this._hass?.user?.id!==user)return false;
      if(!idea)return true;
      const missing=['title','change'].map(name=>inputs('bug-'+name)).find(field=>!field.value.trim());
      if(!missing)return true;
      switchColumn(1);missing.focus();
      status.textContent=t('Bitte gib einen Titel und die gewünschte Änderung ein.','Please enter a title and the requested change.');
      return false;
    };
    const changed=event=>{
      if(!dialog.open||!dialog.isConnected)return;
      choices?.refresh();invalidate();preview();
      if(event.target.closest('#session-controls')||event.target.name==='preview-diagnostic')return;
      showFailures();persist();
    };
    form.addEventListener('input',changed);
    form.addEventListener('change',changed);
    if(checklist&&!steps.length)submit.disabled=true;
    const diagnosis=()=>idea?'':[
      inputs('preview-diagnostic')?.checked?previewDiagnostic:'',session?.included()
    ].filter(Boolean).join('\n\n');
    const summary=data=>{
      if(!data.results)return {};
      const counts=Object.entries(statuses).map(([id,label])=>
        label+': '+data.results.filter(item=>item.status===id).length).join(' · ');
      const rows=data.results.map((item,i)=>`${data.version===version&&sections[i]?sections[i]+'\n':''}${i+1}. ${item.title||item.id} — ${statuses[item.status]}`);
      const remarks=data.results.flatMap((item,i)=>[
        ...(item.remark?[`#${i+1} ${t('Bemerkung','Remark')}: ${item.remark}`]:[]),
        ...(item.failure?[`#${i+1} ${t('Fehler','Failure')}: ${item.failure}`]:[])
      ]);
      return {results:`Rotapfel ${data.version} · ${counts}\n\n`+rows.join('\n'),remarks:remarks.join('\n\n')};
    };
    const fullText=(data,details='')=>{
      const content=data.results?[...Object.values(summary(data)),...data.results.flatMap((item,i)=>item.action?
        [`#${i+1} ${item.title}\n${item.action}\n${t('Erwartet','Expected')}: ${item.expected}`]:[])]:bugFields.map(([id,label])=>label+':\n'+(data.fields?.[id]||''));
      if(idea)return content.join('\n\n');
      return [`Rotapfel: ${data.version}`,`Home Assistant: ${data.environment||'—'}`,...content,details].join('\n\n');
    };
    const preview=()=>{
      if(choices)dialog.querySelector('#bug-preview').textContent=fullText(draft(),diagnosis());
    };
    if(issue)session=this.bindSessionControls(form,t,()=>{invalidate();preview();});
    preview();
    const reveal=text=>{copyText.value=text;copyText.hidden=false;copyText.focus();copyText.select();};
    copy.onclick=async()=>{
      if(!valid())return;
      const saved=persist();
      const contents=fullText(draft(),diagnosis()),at=revision;
      const current=()=>dialog.open&&dialog.isConnected&&at===revision&&contents===fullText(draft(),diagnosis());
      try{
        await navigator.clipboard.writeText(contents);
        if(current()&&saved&&!handoff.firstChild)status.textContent=t('Bericht kopiert.','Report copied.');
      }catch{if(current())reveal(contents);}
    };
    const download=(data,format,details='')=>{
      const payload=format==='json'?JSON.stringify(details?{...data,diagnostic:details}:data,null,2):fullText(data,details);
      const url=URL.createObjectURL(new Blob([payload],{type:format==='json'?'application/json;charset=utf-8':'text/plain;charset=utf-8'}));
      const link=document.createElement('a');
      link.href=url;link.download='rotapfel-'+(idea?'improvement':data.version)+'.'+format;link.click();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
    };
    const addAction=(label,action)=>{
      const button=document.createElement('button');
      button.type='button';button.className='secondary';button.textContent=label;button.onclick=action;
      // Local session controls have their own action row inside the preview.
      submit.parentElement.append(button);
    };
    if(columnsMode)addAction(idea?t('Vorschlag ansehen','Review suggestion'):t('Bericht ansehen','Review report'),()=>{
      if(!valid())return;
      preview();switchColumn(2);
      const output=dialog.querySelector('#bug-preview');output.tabIndex=-1;output.focus();
    });
    for(const format of ['txt','json'])addAction(format==='txt'?t('Text exportieren','Export text'):t('JSON exportieren','Export JSON'),
      ()=>{if(valid()){persist();download(draft(),format,diagnosis());}});
    addAction(t('Entwurf zurücksetzen','Reset draft'),()=>{
      if(!confirm(t('Diesen Entwurf löschen?','Delete this draft?')))return;
      try{if(storageKey)localStorage.removeItem(storageKey);}
      catch{status.textContent=t('Entwurf konnte nicht gelöscht werden.','Could not delete the draft.');return;}
      form.reset();showFailures();invalidate();session?.refresh();
      if(choices){choices.refresh({});preview();}
    });
    if(checklist&&version==='2.1.10'&&Array.isArray(readPrevious()?.results)){
      addAction(t('Entwurf 2.1.9 öffnen','Open 2.1.9 draft'),()=>{
        dialog.close();
        this.openProjectFeedback('checklist',true);
      });
    }
    const earlier=checklist&&version!=='2.0.15a2'?read(key('2.0.15a2')):null;
    if(Array.isArray(earlier?.results)){
      const titles=new Map(this.releaseChecklist('2.0.15a2').map(([id,title])=>[id,title]));
      const historical={...earlier,results:earlier.results.map(item=>({...item,title:titles.get(item.id)||item.id}))};
      addAction(t('Entwurf 2.0.15a2 anzeigen','Show draft 2.0.15a2'),()=>reveal(fullText(historical)));
      addAction(t('Entwurf 2.0.15a2 als Text exportieren','Export draft 2.0.15a2 as text'),()=>download(historical,'txt'));
      addAction(t('Entwurf 2.0.15a2 als JSON exportieren','Export draft 2.0.15a2 as JSON'),()=>download(historical,'json'));
    }
    for(const oldVersion of ['2.0.16a1','2.0.16a2']){
      if(!checklist||version===oldVersion)continue;
      const historical=read(key(oldVersion));
      if(!Array.isArray(historical?.results))continue;
      addAction(t(`Entwurf ${oldVersion} anzeigen`,`Show draft ${oldVersion}`),()=>reveal(fullText(historical)));
      addAction(t(`Entwurf ${oldVersion} als JSON exportieren`,`Export draft ${oldVersion} as JSON`),()=>download(historical,'json'));
    }
    const makeUrl=(fields={})=>{
      const params=new URLSearchParams(idea?{template:'improvement.yml',...fields}:{
        template:checklist?'test-report.yml':'tester-feedback.yml',version,environment:haVersion,...fields});
      return destination+'/new?'+params;
    };
    const open=url=>{
      let opened;
      try{opened=window.open(url,'_blank');}catch{/* Offer the same explicit link below. */}
      if(opened){opened.opener=null;return;}
      const link=document.createElement('a');
      link.href=url;link.target='_blank';link.rel='noopener noreferrer';
      link.textContent=t('GitHub manuell öffnen','Open GitHub manually');
      handoff.append(link);
    };
    form.onsubmit=event=>{
      if(event.submitter?.value==='close')return;
      event.preventDefault();
      if((checklist&&!steps.length)||!valid())return;
      invalidate();
      const saved=persist();
      const data=draft(),details=diagnosis();
      if(version==='2.0.14a5'||['2.1.6','2.1.7','2.1.8','2.1.9','2.1.10','2.2.2'].includes(version)){
        const suspect=values().filter(item=>item.status==='passed'&&(item.failure.trim()||
          /\b(fehler|fehlgeschlagen|scheitert|error|failed|failure)\b/i.test(item.remark)));
        if(suspect.length&&!confirm(t('Ein bestandener Prüfpunkt enthält einen Fehlerhinweis. Trotzdem an GitHub übergeben?','A passed check also reports an error. Continue to GitHub anyway?')+
          '\n'+suspect.map(item=>item.title).join('\n')))return;
      }
      // URL-specific additions must never mutate the manual handoff or the draft.
      const fields=checklist?{title:'Rotapfel '+version+' · Test report',...summary(data)}:{...data.fields};
      const field=checklist?'remarks':'evidence';
      if(details)fields[field]=[fields[field],details].filter(Boolean).join('\n\n');
      const url=makeUrl(fields);
      if(url.length<=6000){
        if(saved)status.textContent=t('Prüfe die Felder auf GitHub. Melde dich dort bei Bedarf an.',
          'Review the fields on GitHub. Sign in there if needed.');
        // A sign-in redirect can lose the prefill. Keep the approved text
        // selectable here until the next edit, expiry or withdrawal.
        if(details){
          copyText.value=fullText(data,details);copyText.hidden=false;
          status.textContent+=' '+t('Fehlen Angaben, kopiere den vollständigen Text aus dem Feld unten.',
            'If any details are missing, copy the full text from the field below.');
        }
        open(url);
        return;
      }
      status.textContent=t('Der Bericht ist zu lang für die Vorbelegung. Sichere den vollständigen Text und füge ihn Feld für Feld auf GitHub ein.',
        'The report is too long to prefill. Save the full text and paste it into the matching fields on GitHub.');
      reveal(fullText(data,details));
      const fallback=document.createElement('a');
      fallback.href=makeUrl();fallback.target='_blank';fallback.rel='noopener noreferrer';
      fallback.textContent=t('Formular ohne Berichtsfelder öffnen','Open form without report fields');
      handoff.append(fallback);
    };
    const dispose=()=>{
      if(this._closeFeedback!==dispose)return;
      this._closeFeedback=null;
      session?.dispose();invalidate();
      if(inputs('preview-diagnostic'))inputs('preview-diagnostic').checked=false;
      if(choices)dialog.querySelector('#bug-preview').textContent='';
      if(dialog.open)dialog.close();
      dialog.remove();
    };
    this._closeFeedback=dispose;
    dialog.addEventListener('close',dispose,{once:true});
    showRotapfelDialog(dialog);
  }
  async measureSectionsImport(layout,dialog){
    const cards=layout.tabs.filter(tab=>tab.lovelaceImport?.type==='sections')
      .flatMap(tab=>tab.rooms.flatMap(room=>room.cards||[]))
      .filter(card=>{
        const cfg=card.custom_config;
        const rows=(cfg?.grid_options??cfg?.layout_options)?.rows;
        if(Number.isInteger(rows)&&rows>0)return false;
        // Restrict probes to native cards and installed, approved custom cards.
        const type=cfg?.type;
        return card.variant==='ha-native'?this.nativeCardTypes().includes(type):
          this.allowedCustomTypes([type]).length&&customElements.get(type.slice(7));
      }).slice(0,40);
    if(!cards.length)return {};
    const surface=document.createElement('div');
    surface.inert=true;
    surface.setAttribute('aria-hidden','true');
    surface.style.cssText='position:fixed;left:0;top:0;visibility:hidden;pointer-events:none;width:1px;height:1px;';
    dialog.append(surface);
    const probes=cards.map(card=>{
      const slot=document.createElement('div');
      slot.dataset.externalCard=card.id;
      slot.style.width=card.position.w+'px';
      surface.append(slot);
      return {id:card.id,slot,mount:this.mountExternalCard(slot,card,false,{preview:true}).catch(()=>{})};
    });
    try{
      await Promise.race([
        Promise.all(probes.map(probe=>probe.mount)).then(()=>new Promise(resolve=>setTimeout(resolve,300))),
        new Promise(resolve=>setTimeout(resolve,900))
      ]);
      return Object.fromEntries(probes.flatMap(({id,slot})=>{
        const host=slot.firstElementChild;
        let rows;
        try{rows=host?.getGridOptions?.()?.rows;}catch{/* A card may need more data before exposing its grid. */}
        const measured=measureRotapfelCard(host);
        const height=Number.isInteger(rows)&&rows>0?rows*76+(rows-1)*8:measured?.height;
        return Number.isFinite(height)&&height>=40?[[id,Math.min(720,Math.max(76,Math.ceil(height)))]]:[];
      }));
    }finally{surface.remove();}
  }
  importedNavigation(value,tabs,source,destination){
    const paths=new Map(tabs.filter(tab=>tab.lovelaceImport).map(tab=>[tab.lovelaceImport.path,tab]));
    const targets=[],unresolved=[];
    const resolve=original=>{
      if(/\[\[\[|\{\{|\{%/.test(original))return original;
      const match=/^([^?#]*)([?#].*)?$/.exec(original);
      if(!match){unresolved.push(original);return original;}
      const [,path,suffix='']=match;
      const base=source&&'/'+source;
      const internal=base&&(path===base||path.startsWith(base+'/'));
      const relative=/^(?:\.\/)?[a-zA-Z0-9_-]+\/?$/.test(path);
      const key=internal?(path.slice(base.length).replace(/^\/|\/$/g,'')||paths.keys().next().value):
        relative?path.replace(/^\.\/|\/$/g,''):null;
      if(key!==null){
        const target=paths.get(key);
        if(target){
          targets.push(original);
          if(destination)return '/'+destination+'/'+this.tabRoutes(tabs).get(target.id)+suffix;
        }else unresolved.push(original);
      }else if(!source&&!/^\/(?:config|developer-tools|api|local|auth|hacs|profile|history|logbook|media-browser|energy|map|todo)\//.test(path)&&/^\/[^/]+\//.test(path)&&paths.has(path.split('/').filter(Boolean).at(-1))){
        unresolved.push(original);
      }
      return original;
    };
    const visit=item=>{
      if(!item||typeof item!=='object')return;
      if(item.action==='navigate'&&typeof item.navigation_path==='string'){
        const target=resolve(item.navigation_path);
        if(destination)item.navigation_path=target;
      }
      if(item.type==='markdown'&&typeof item.content==='string'){
        const content=item.content.replace(/(\]\(<?)(\/?[a-z0-9_./-]+(?:[?#][^\s)>]*)?)(?=>?[\s)])/gi,
          (match,opening,link,offset,text)=>{
            if(text[text.lastIndexOf('[',offset)-1]==='!')return match;
            if(!link.startsWith('/')&&!link.startsWith('./')&&!paths.has(link))return match;
            return opening+resolve(link);
          });
        if(destination)item.content=content;
      }
      Object.values(item).forEach(visit);
    };
    visit(value);
    return {targets,unresolved};
  }
  importVisibilityOptions(){
    return [
      ['original',this.t('Originale Sichtbarkeitsregeln übernehmen','Keep original visibility rules')],
      ['users',this.t('Rotapfel – Alle Benutzer','Rotapfel – All users')],
      ['admin',this.t('Rotapfel – Nur Administratoren','Rotapfel – Administrators only')]
    ];
  }
  visibilityRuleList(details){
    const labels={
      view:this.t('Ansicht oder Unteransicht','View or subview'),
      section:this.t('Abschnitt','Section'),
      sidebar:this.t('Seitenleiste','Sidebar'),
      card:this.t('Karte','Card'),
      nested:this.t('Verschachtelte Karte','Nested card')
    };
    const causes={
      scope:this.t('Dieser Bereich unterstützt die Regel nicht','This location does not support the rule'),
      invalid:this.t('Ungültige Bedingung','Invalid condition'),
      unsupported:this.t('Nicht unterstützter Bedingungstyp','Unsupported condition type'),
      duplicate:this.t('Mehrdeutige Karten-ID','Ambiguous card ID')
    };
    return details.map(rule=>`${rule.tab||rule.label} · ${labels[rule.scope]} · ${rule.label} · ${rule.condition}${
      rule.supported?'':' · '+(causes[rule.reason]||this.t('im Originalmodus nicht unterstützt','unsupported in original mode'))}`);
  }
  confirmVisibilityOverride(){
    return confirm(this.t(
      'Die aufgelisteten Originalregeln werden nur für die Veröffentlichung ersetzt. Dadurch können weitere Benutzer Karten sehen. Die Home-Assistant-Berechtigungen gelten weiterhin. Fortfahren?',
      'The listed original rules are replaced in the publication. More users may be able to see cards. Home Assistant permissions still apply. Continue?'));
  }
  async chooseImportedVisibility(d){
    let details=await this.api('publication_visibility',{id:d.id});
    const options=this.importVisibilityOptions(),e=value=>this.esc(value),t=(de,en)=>this.t(de,en);
    const dialog=document.createElement('dialog');
    dialog.innerHTML=`<form method="dialog"><h2>${t('Sichtbarkeit bei Veröffentlichung','Visibility on publication')}</h2>
      <label>${t('Sichtbarkeit bei Veröffentlichung','Visibility on publication')}<select name="mode">
        ${options.map(([value,label])=>`<option value="${value}" ${value===(d.publicationVisibility||'original')?'selected':''}>${e(label)}</option>`).join('')}
      </select></label>
      <ul data-rules></ul>
      <div role="status" data-review-status></div>
      <p>${t('Home Assistant steuert die Sichtbarkeit in der Seitenleiste und den direkten Aufruf. Angemeldete Benutzer können die Dashboard-Konfiguration weiterhin abrufen. Verwende den Modus nicht für vertrauliche Inhalte.','Home Assistant controls sidebar visibility and direct navigation. Signed-in users can still retrieve the dashboard configuration. Keep confidential content out of this mode.')}</p>
      <div class="actions">
        <button type="button" data-recheck>${t('Veröffentlichung erneut prüfen','Recheck publication')}</button>
        <button value="apply">${t('Übernehmen','Apply')}</button>
        <button value="cancel">${t('Abbrechen','Cancel')}</button>
      </div>
    </form>`;
    this.shadowRoot.append(dialog);
    const select=dialog.querySelector('select');
    const status=dialog.querySelector('[data-review-status]');
    const list=dialog.querySelector('[data-rules]');
    const apply=dialog.querySelector('[value="apply"]');
    let busy=false;
    const render=()=>{
      apply.disabled=busy||select.value==='original'&&details.some(rule=>!rule.supported);
      dialog.querySelector('[value="cancel"]').disabled=busy;
      list.innerHTML=this.visibilityRuleList(details).map((text,index)=>{
        const rule=details[index];
        return `<li>${e(text)}
          ${!rule.supported&&rule.path?`<button type="button" data-rule-edit="${index}">${t('Regel bearbeiten','Edit rule')}</button>`:''}
          ${!rule.supported&&rule.cardId?`<button type="button" data-rule-open="${index}">${t('Betroffene Karte öffnen','Open affected card')}</button>`:''}
        </li>`;
      }).join('');
    };
    const refresh=async operation=>{
      if(busy)return;
      busy=true;render();
      try{
        await operation();
        status.textContent=t('Sichtbarkeit erneut geprüft.','Visibility checked again.');
      }catch(error){status.textContent=this.managerErrorText(error);}
      finally{busy=false;render();}
    };
    list.onclick=event=>{
      const button=event.target.closest('button');
      if(!button||busy)return;
      if(button.hasAttribute('data-rule-open')){
        const rule=details[Number(button.dataset.ruleOpen)];
        dialog.close('cancel');
        const open=[...this.shadowRoot.querySelectorAll('[data-action="layout"]')].find(item=>item.closest('article').dataset.id===d.id);
        open?.click();
        const tab=this.layout?.find(item=>item.id===rule.tabId);
        const room=tab?.rooms.find(item=>item.id===rule.roomId);
        const card=room?.cards.find(item=>item.id===rule.cardId);
        if(!card)return;
        this.tabId=tab.id;
        this._activeRoomByTab={...this._activeRoomByTab,[tab.id]:room.id};
        this._selectedCards={...this._selectedCards,[room.id]:card.id};
        this.render();
        if(card.custom_config)this.configureCustomCard(card,()=>{this.dirty=true;this.render();});
        return;
      }
      const rule=details[Number(button.dataset.ruleEdit)];
      const input=prompt(t('Sichtbarkeitswert als JSON bearbeiten','Edit visibility value as JSON'),JSON.stringify(rule.value));
      if(input===null)return;
      let value;
      try{value=JSON.parse(input);}
      catch{status.textContent=t('Ungültiges JSON. Die Regel bleibt erhalten.','Invalid JSON. The rule is preserved.');return;}
      if(!confirm(t('Diese Regel in der Importkopie ersetzen?','Replace this rule in the imported copy?')))return;
      void refresh(async()=>{
        const result=await this.api('publication_visibility',{id:d.id,path:rule.path,value,confirm:true,expected_updated_at:d.updated_at});
        this.items=result.dashboards;
        Object.assign(d,this.items.find(item=>item.id===d.id));
        details=result.details;
      });
    };
    dialog.querySelector('[data-recheck]').onclick=()=>refresh(async()=>{
      details=await this.api('publication_visibility',{id:d.id});
    });
    select.onchange=render;
    dialog.addEventListener('cancel',event=>{if(busy)event.preventDefault();});
    render();
    return new Promise(resolve=>{
      dialog.addEventListener('close',()=>{
        const mode=select.value;
        const applySelection=dialog.returnValue==='apply'&&!apply.disabled;
        dialog.remove();
        resolve(applySelection&&(mode==='original'||this.confirmVisibilityOverride())?mode:null);
      },{once:true});
      showRotapfelDialog(dialog);
    });
  }
  async openLovelaceImport(){
    const t=(de,en)=>this.t(de,en),e=value=>this.esc(value);
    const dialog=document.createElement('dialog');
    dialog.innerHTML=`<form method="dialog" id="lovelace-import-form">
      <h2>${t('Home-Assistant-Dashboard importieren','Import Home Assistant dashboard')}</h2>
      <label>${t('Quelle','Source')}<select id="lovelace-import-method">
        <option value="direct">${t('Aus Home Assistant auswählen','Select from Home Assistant')}</option>
        <option value="yaml">${t('Dashboard-YAML einfügen','Paste dashboard YAML')}</option>
      </select></label>
      <div id="lovelace-import-direct">
        <label>${t('Dashboard','Dashboard')}<select id="lovelace-import-source" required></select></label>
        <ul id="lovelace-import-ineligible"></ul>
      </div>
      <datalist id="source-candidates"></datalist>
      <div id="lovelace-import-paste" hidden>
        <label>${t('Vollständige Lovelace-YAML','Complete Lovelace YAML')}<textarea id="lovelace-import-yaml" rows="10" maxlength="1048576"></textarea></label>
        <label>${t('Quellpfad für interne Links (optional)','Source dashboard path for internal links (optional)')}
          <input id="lovelace-import-path" placeholder="lovelace" list="source-candidates" pattern="[a-zA-Z0-9_-]+"></label>
      </div>
      <label>${t('Name der Kopie','Name of the copy')}<input id="lovelace-import-name" maxlength="80" required></label>
      <label>${t('Zielprofil','Target device profile')}<select id="lovelace-import-profile">
        <option value="fire_hd">Fire HD</option><option value="iphone">iPhone</option>
        <option value="tablet">Tablet</option><option value="desktop">Desktop</option>
      </select></label>
      <label>${t('Sichtbarkeit bei Veröffentlichung','Visibility on publication')}<select id="lovelace-import-visibility">
        ${this.importVisibilityOptions().map(([value,label])=>`<option value="${value}">${e(label)}</option>`).join('')}
      </select></label>
      <p class="error" id="lovelace-import-error" role="alert"></p>
      <div id="lovelace-import-result" aria-live="polite"></div>
      <div class="actions">
        <button type="submit">${t('Importvorschau anzeigen','Preview import')}</button>
        <button type="button" id="lovelace-import-commit" hidden>${t('Als neues Layout speichern','Save as new layout')}</button>
        <button type="button" class="secondary" id="lovelace-import-cancel">${t('Abbrechen','Cancel')}</button>
      </div>
    </form>`;
    this.shadowRoot.append(dialog);
    const field=id=>dialog.querySelector('#lovelace-import-'+id);
    const method=field('method'),source=field('source'),form=field('form');
    const result=field('result'),error=field('error'),commit=field('commit'),cancel=field('cancel');
    const previewButton=form.querySelector('button[type="submit"]');
    let sources=[],review,busy=false,revision=0;
    const setBusy=value=>{
      busy=value;
      previewButton.disabled=commit.disabled=cancel.disabled=value;
    };
    const reset=()=>{
      revision++;
      review=null;
      commit.hidden=true;
      result.replaceChildren();
      error.textContent='';
    };
    const setMethod=()=>{
      const direct=method.value==='direct';
      field('direct').hidden=!direct;
      field('paste').hidden=direct;
      source.required=direct;
      field('yaml').required=!direct;
    };
    form.addEventListener('input',reset);
    method.onchange=setMethod;
    source.onchange=()=>{
      if(!field('name').value)field('name').value=sources[Number(source.value)]?.title||'';
    };
    dialog.addEventListener('cancel',event=>{if(busy)event.preventDefault();});
    dialog.addEventListener('close',()=>dialog.remove(),{once:true});
    cancel.onclick=()=>dialog.close();
    form.onsubmit=async event=>{
      event.preventDefault();
      if(busy)return;
      reset();
      const request={name:field('name').value,profile:field('profile').value,method:method.value,visibility_mode:field('visibility').value};
      if(request.method==='direct'){
        if(!source.value)return;
        request.path=sources[Number(source.value)].path;
      }else{
        request.yaml=field('yaml').value;
        request.path=field('path').value;
      }
      const requestedRevision=revision;
      setBusy(true);
      try{
        let data=await this.api('preview_lovelace_import',request);
        if(revision!==requestedRevision)return;
        if(!data.errors.length&&data.layout){
          const {width,height}=data.layout.deviceProfiles[request.profile];
          const insets=Object.fromEntries(data.layout.tabs.map(tab=>{
            const rectangles=this.measurePlacementNavigation(tab,width,height,undefined,request.profile,data.layout);
            const top=Math.max(0,...rectangles.filter(rect=>rect.y<height/2).map(rect=>Math.ceil(rect.y+rect.h)+8));
            const bottom=Math.max(0,...rectangles.filter(rect=>rect.y>=height/2).map(rect=>Math.ceil(height-rect.y)+8));
            return [tab.id,[top,bottom]];
          }));
          const heights=await this.measureSectionsImport(data.layout,dialog);
          if(revision!==requestedRevision)return;
          if(Object.keys(heights).length||Object.values(insets).some(edges=>edges.some(Boolean))){
            const measured=await this.api('preview_lovelace_import',{...request,measured_heights:heights,navigation_insets:insets});
            if(revision!==requestedRevision)return;
            data=measured;
            request.measured_heights=heights;
            request.navigation_insets=insets;
          }
        }
        if(data.errors.length){
          result.innerHTML='<ul>'+data.errors.map(item=>'<li>'+e(item)+'</li>').join('')+'</ul>';
          return;
        }
        const {layout,diagnostics}=data;
        const {width,height}=layout.deviceProfiles[request.profile];
        const missing=diagnostics.customTypes.filter(type=>!customElements.get(type.slice(7)));
        const notes=[...diagnostics.notes];
        const candidates=diagnostics.sourceCandidates||[];
        const origin=layout.tabs[0]?.lovelaceImport?.source;
        if(request.method==='yaml'){
          dialog.querySelector('#source-candidates').replaceChildren(...candidates.map(path=>new Option(path,path)));
          if(origin)notes.push(t('Quellpfad für interne Links bestätigen oder vor dem Import ändern: ','Confirm or change the source path before importing: ')+origin);
          else if(candidates.length){
            error.textContent=t('Quellpfad auswählen und Vorschau erneut öffnen: ','Choose a source path and preview again: ')+candidates.join(', ');
            return;
          }
        }
        const plugins=Object.keys(layout.tabs[0]?.lovelaceImport?.extensions||{});
        if(plugins.length)notes.push(t('Erweiterungen in Home Assistant separat prüfen: ','Verify these extensions separately in Home Assistant: ')+plugins.join(', '));
        notes.push(...this.visibilityRuleList(data.visibilityDetails||[]));
        if(diagnostics.missingEntities.length)notes.push(t('Fehlende Entitäten: ','Missing entities: ')+diagnostics.missingEntities.join(', '));
        if(missing.length)notes.push(t('Custom-Card-Ressourcen fehlen oder sind noch nicht geladen: ','Custom card resources are missing or not yet loaded: ')+missing.join(', '));
        for(const dependency of diagnostics.cards||[]){
          const cardMissing=dependency.customTypes.filter(type=>!customElements.get(type.slice(7)));
          if(dependency.missingEntities.length||cardMissing.length)
            notes.push(dependency.label+' · '+[...dependency.missingEntities,...cardMissing].join(', '));
        }
        if(data.visibilityBlocked)notes.push(t('Sichtbarkeitsregeln verhindern die Veröffentlichung.','Visibility rules block publication.'));
        for(const tab of layout.tabs){
          const options=tab.lovelaceImport.options;
          const links=[tab.rooms,options];
          if(options?.back_path)links.push({action:'navigate',navigation_path:options.back_path});
          const navigation=this.importedNavigation(links,layout.tabs,tab.lovelaceImport.source);
          if(navigation.targets.length)notes.push(tab.name+' · '+t('Links zur Kopie: ','Links to the copy: ')+navigation.targets.join(', '));
          if(navigation.unresolved.length)notes.push(tab.name+' · '+t('Ungeklärte Links blockieren die Veröffentlichung: ','Unresolved links block publication: ')+navigation.unresolved.join(', '));
        }
        result.innerHTML=`<h3>${t('Ausgangsanordnung','Starting arrangement')} · ${width} × ${height} CSS-px</h3>
          ${layout.tabs.map(tab=>{
            const cards=tab.rooms[0].cards;
            return `<section><h4>${e(tab.name)} · /${e(tab.lovelaceImport.path)} · ${e(tab.lovelaceImport.type)}</h4>
              ${tab.lovelaceImport.sections?.length?`<ol>${tab.lovelaceImport.sections.map((section,index)=>
                `<li>${e(section.title||section.heading||this.t('Abschnitt','Section'))} · ${cards.filter(card=>card.lovelaceSection===index).length}</li>`).join('')}</ol>`:''}
              <div style="position:relative;max-width:100%;aspect-ratio:${width}/${height};border:1px solid var(--divider-color)">
              ${cards.map(card=>`<div title="${e(card.title)}" style="position:absolute;box-sizing:border-box;overflow:hidden;padding:4px;border:1px solid var(--primary-color);left:${card.position.x/width*100}%;top:${card.position.y/height*100}%;width:${card.position.w/width*100}%;height:${card.position.h/height*100}%">${e(card.title)}</div>`).join('')}</div></section>`;
          }).join('')}
          <ul>${notes.map(item=>'<li>'+e(item)+'</li>').join('')}</ul>`;
        review={...request,fingerprint:data.fingerprint,confirm:true,confirm_visibility:true};
        commit.hidden=false;
      }catch(err){
        error.textContent=this.managerErrorText(err);
      }finally{setBusy(false);}
    };
    commit.onclick=async()=>{
      if(busy||!review)return;
      if(review.visibility_mode!=='original'&&!this.confirmVisibilityOverride())return;
      setBusy(true);
      try{
        const response=await this.api('commit_lovelace_import',review);
        this.items=response.dashboards;
        dialog.close();
        this.render();
      }catch(err){
        reset();
        error.textContent=this.managerErrorText(err);
      }finally{setBusy(false);}
    };
    setMethod();
    showRotapfelDialog(dialog);
    try{
      sources=(await this.api('lovelace_import_sources')).sources;
      source.innerHTML='<option value="">'+t('Dashboard auswählen','Choose a dashboard')+'</option>'+
        sources.map((item,index)=>item.reason?'':`<option value="${index}">${e(item.title)}</option>`).join('');
      field('ineligible').innerHTML=sources.filter(item=>item.reason).map(item=>`<li>${e(item.title)} · ${e(item.reason)}</li>`).join('');
    }catch(err){
      if(method.value==='direct')error.textContent=this.managerErrorText(err);
    }
  }
  exportDashboard(d,destination,visibilityMode=d.publicationVisibility||'original',visibilityRules={},visibilityCards={}){
    // JSON is a YAML 1.2 subset and is accepted by Home Assistant's YAML loader.
    // Keep the exported document entirely independent from manager storage.
    if(!this.supportsLayout(d))throw Error(this.unsupportedLayoutMessage());
    const fallback={width:1920,height:1080,columns:12,gap:8};
    const warnings=[],views=[];
    for(const tab of d.tabs||[]){
      const canvas={...fallback,...(d.canvas||{}),...(tab.canvas||{})};
      const profile=d.layoutProfile;
      const profiles=this.profilesForLayout({...d,canvas});
      const elements=[];
      for(const room of tab.rooms||[])for(const c of room.cards||[]){
        const pos=c.position||{};
        const design=this.design(c);
        const w=Math.max(1,Number(pos.w??pos.width??design.width*240)||240);
        const h=Math.max(1,Number(pos.h??pos.height??design.height)||110);
        const x=Math.max(0,Number(pos.x)||0),y=Math.max(0,Number(pos.y)||0);
        let card;
        if(c.type==='custom'&&c.custom_config&&typeof c.custom_config==='object'){
          card=structuredClone(Object.hasOwn(visibilityCards,c.id)?visibilityCards[c.id]:c.custom_config);
          if(destination&&visibilityMode!=='original'&&(tab.lovelaceImport||c.lovelaceImported)){
            const strip=value=>{
              if(value&&typeof value==='object'){
                if(typeof value.type==='string')delete value.visibility;
                Object.values(value).forEach(strip);
              }
            };
            strip(card);
          }
          if(destination&&(tab.lovelaceImport||c.lovelaceImported)){
            const source=tab.lovelaceImport?.source??(d.tabs||[]).find(item=>item.lovelaceImport)?.lovelaceImport.source;
            const navigation=this.importedNavigation(card,d.tabs||[],source,destination);
            if(navigation.unresolved.length)throw Error(this.t(
              'Ungeklärte Navigationsziele: ','Unresolved navigation targets: ')+navigation.unresolved.join(', '));
          }
        }else if(c.type==='label'){
          card={type:'custom:rotapfel-label-card',text:c.title,vertical:c.variant==='label-vertical',design:{...c.design,...this.design(c)}};
        }else{
          card={type:'markdown',content:c.title||this.t("Platzhalter","Placeholder")};
        }
        if(!card||typeof card!=='object'||typeof card.type!=='string'){
          warnings.push(this.t("Karte ","Card ")+c.title+this.t(" hat keine gültige Konfiguration."," has no valid configuration."));
          continue;
        }
        const rules=Object.hasOwn(visibilityRules,c.id)?visibilityRules[c.id]:null;
        if(rules?.length){
          delete card.visibility;
          // Native conditional card also gates older cached Rotapfel canvases.
          card={type:'conditional',conditions:rules,card};
        }
        const p=c.deviceLayouts?.[profile]||pos;
        const geometry={x:Math.max(0,Number(p.x??x)||0),y:Math.max(0,Number(p.y??y)||0),w:Math.max(1,Number(p.w??w)||w),h:Math.max(1,Number(p.h??h)||h),z:Math.max(0,Math.round(Number(p.z??pos.z)||0))};
        const frameFit=rotapfelFrameFit(p.frameFit);
        if(frameFit)geometry.frameFit=frameFit;
        const publishedDesign={...c.design};
        delete publishedDesign.modSource;delete publishedDesign.modValues;
        elements.push({room_id:room.id,x,y,w,h,z:Math.max(0,Math.round(Number(pos.z)||0)),device_layouts:{[profile]:geometry},card,design:publishedDesign,display:c.display||{},...(rules?.length?{native_visibility:true}:{})});
      }
      const areaScopes=this.areaScopes(tab);
      const frames=areaScopes.flatMap(room=>this.areaFramesFor(tab,room,profile).map(({members,...frame})=>({...frame,room_id:room.id})));
      const presentation=this.presentationFor(d,tab,undefined,visibilityMode);
      const path=presentation.path;
      const source=tab.lovelaceImport;
      const view={title:tab.name||'Tab',path,type:'panel'};
      const options=structuredClone(source?.options||{});
      if(destination&&visibilityMode!=='original'){
        const strip=value=>{
          if(value&&typeof value==='object'){
            delete value.visibility;
            Object.values(value).forEach(strip);
          }
        };
        strip(options);
      }
      const nativeFields=['icon','show_icon_and_title','subview','back_path','theme','background','badges','header','footer','top_margin'];
      for(const field of nativeFields)if(Object.hasOwn(options,field))view[field]=options[field];
      if(visibilityMode==='original'&&source?.visible!==undefined)view.visible=source.visible;
      if(destination&&source){
        const back=view.back_path?{action:'navigate',navigation_path:view.back_path}:null;
        const navigation=this.importedNavigation([view.badges,view.header,view.footer,back],d.tabs||[],source.source,destination);
        if(navigation.unresolved.length)throw Error(this.t(
          'Ungeklärte Navigationsziele: ','Unresolved navigation targets: ')+navigation.unresolved.join(', '));
        if(back)view.back_path=back.navigation_path;
      }
      const card={
        type:'custom:rotapfel-canvas-card',canvas_width:canvas.width,canvas_height:canvas.height,
        device_profiles:profiles,layout_profile:d.layoutProfile,presentation,
        rooms:rotapfelNavigationRooms(tab.rooms||[]).map(r=>({id:r.id,name:r.name,...(r.showInNavigation===false?{hidden:true}:{})})),elements,...(frames.length?{area_frames:{[profile]:frames}}:{})
      };
      if(view.header||view.footer||view.badges?.length){
        // Native Sections supplies the original header and badges. The
        // full-width section contains just the editable Rotapfel canvas.
        view.type='sections';
        view.max_columns=4;
        view.sections=[{type:'grid',column_span:4,cards:[{...card,grid_options:{columns:'full',rows:'auto'}}]}];
      }else view.cards=[card];
      views.push(view);
    }
    const yaml={title:d.name,views};
    for(const key of ['kiosk_mode','swipe_nav']){
      const value=d.tabs.find(tab=>tab.lovelaceImport?.extensions?.[key])?.lovelaceImport.extensions[key];
      if(value)yaml[key]=structuredClone(value);
    }
    return {yaml,warnings};
  }
  async compareDashboardVersions(d,leftId,rightId){
    const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const errText=e=>String(e?.message||e?.body?.message||JSON.stringify(e)||e);
    try{
      const load=async id=>(await this._hass.callApi('GET','rotapfel_dashboard_manager/dashboard_version_snapshot?id='+encodeURIComponent(d.id)+'&version_id='+encodeURIComponent(id)+'&language='+rotapfelLanguage(this._hass,this._country))).snapshot;
      const [a,b]=await Promise.all([load(leftId),load(rightId)]);
      const stable=v=>JSON.stringify(v===undefined?null:v);
      const collect=s=>{
        const tabs=new Map(),rooms=new Map(),cards=new Map();
        (s.tabs||[]).forEach((t,ti)=>{
          const tk=String(t.id||'tab_'+ti);tabs.set(tk,{name:t.name||'Tab',value:t});
          (t.rooms||[]).forEach((r,ri)=>{
            const rk=String(r.id||tk+'_room_'+ri);rooms.set(rk,{name:(t.name||'Tab')+' / '+(r.name||this.t("Raum","Room")),value:r});
            (r.cards||[]).forEach((c,ci)=>{const ck=String(c.id||rk+'_card_'+ci);cards.set(ck,{name:(c.name||c.title||c.card?.name||c.card?.type||this.t("Karte","Card"))+' · '+(r.name||this.t("Raum","Room")),value:c});});
          });
        });
        (s.cards||[]).forEach((c,i)=>{const ck=String(c.id||'root_card_'+i);if(!cards.has(ck))cards.set(ck,{name:c.name||c.title||this.t("Karte","Card"),value:c});});
        return {tabs,rooms,cards};
      };
      const A=collect(a),B=collect(b);
      const sections=[];
      for(const [label,key] of [['Tabs','tabs'],[this.t("Räume","Rooms"),'rooms'],[this.t("Karten","Cards"),'cards']]){
        const before=A[key],after=B[key],added=[],removed=[],changed=[];
        for(const [id,item] of after){if(!before.has(id))added.push(item.name);else if(stable(before.get(id).value)!==stable(item.value))changed.push(item.name);}
        for(const [id,item] of before)if(!after.has(id))removed.push(item.name);
        sections.push({label,added,removed,changed});
      }
      const metadata=[];
      for(const [key,label] of [['name',this.t("Dashboardname","Dashboard name")],['profile',this.t("Profil","Profile")],['theme','Design'],['canvas',this.t("Arbeitsfläche","Canvas")],['deviceProfiles',this.t("Geräteprofile","Device profiles")]]){
        if(stable(a[key])!==stable(b[key]))metadata.push(label);
      }
      const changedPositions=[];
      for(const [id,item] of B.cards){
        const old=A.cards.get(id);if(!old)continue;
        const before=old.value,after=item.value;
        if(stable(before.position)!==stable(after.position)||stable(before.deviceLayouts)!==stable(after.deviceLayouts))changedPositions.push(item.name);
      }
      // Detailed differences, grouped by device profile. Read-only; no snapshot mutation.
      const profiles={fire_hd:'Fire HD 10',desktop:'Desktop',iphone:'iPhone'};
      for(const snapshot of [a,b])for(const [key,p] of Object.entries(snapshot.deviceProfiles||{}))profiles[key]=p?.name||key;
      const pretty=v=>v===undefined?'—':v===null?'—':typeof v==='object'?JSON.stringify(v):String(v);
      const details=[];
      const compareFields=(out,label,oldValue,newValue,keys)=>{
        for(const [key,title] of keys){
          const before=oldValue?.[key],after=newValue?.[key];
          if(stable(before)!==stable(after))out.push({label:label+' · '+title,before:pretty(before),after:pretty(after)});
        }
      };
      const geometry=[['x','X'],['y','Y'],['w',this.t("Breite","Width")],['h',this.t("Höhe","Height")]];
      for(const [id,item] of B.cards){
        const old=A.cards.get(id);if(!old)continue;
        const before=old.value,after=item.value,changes=[];
        compareFields(changes,this.t("Aktive Position","Active position"),before.position,after.position,geometry);
        const layoutKeys=new Set([...Object.keys(before.deviceLayouts||{}),...Object.keys(after.deviceLayouts||{})]);
        for(const key of layoutKeys){
          const label=profiles[key]||key;
          const prev=before.deviceLayouts?.[key],next=after.deviceLayouts?.[key];
          if(prev===undefined||next===undefined){
            if(stable(prev)!==stable(next))changes.push({label:label+" · "+this.t("Profil-Layout","Profile layout"),before:prev===undefined?this.t("Nicht vorhanden","Missing"):this.t("Vorhanden","Present"),after:next===undefined?this.t("Nicht vorhanden","Missing"):this.t("Vorhanden","Present")});
          }else compareFields(changes,label,prev,next,geometry);
        }
        const ignored=new Set(['id','position','deviceLayouts']);
        const settings=new Set([...Object.keys(before),...Object.keys(after)].filter(key=>!ignored.has(key)));
        for(const key of settings){
          if(stable(before[key])!==stable(after[key]))changes.push({label:this.t("Konfiguration","Configuration")+" · "+key,before:pretty(before[key]),after:pretty(after[key])});
        }
        if(changes.length)details.push({name:item.name,changes});
      }
      const clip=v=>String(v).length>260?String(v).slice(0,257)+'…':String(v);
      const detailsHtml=details.length?details.map(card=>`<details style="margin:9px 0;border:1px solid #9995;border-radius:8px;padding:10px"><summary style="cursor:pointer;font-weight:600">${esc(card.name)} · ${card.changes.length} ${this.t("Änderungen","Changes")}</summary><div style="overflow-x:auto;margin-top:8px"><table style="width:100%;border-collapse:collapse;font-size:13px"><thead><tr><th style="text-align:left;padding:7px;border-bottom:1px solid #9995">${this.t("Eigenschaft","Property")}</th><th style="text-align:left;padding:7px;border-bottom:1px solid #9995">${this.t("Vorher","Before")}</th><th style="text-align:left;padding:7px;border-bottom:1px solid #9995">${this.t("Nachher","After")}</th></tr></thead><tbody>${card.changes.map(ch=>`<tr><td style="padding:7px;border-bottom:1px solid #9993">${esc(ch.label)}</td><td style="padding:7px;border-bottom:1px solid #9993;overflow-wrap:anywhere">${esc(clip(ch.before))}</td><td style="padding:7px;border-bottom:1px solid #9993;overflow-wrap:anywhere">${esc(clip(ch.after))}</td></tr>`).join('')}</tbody></table></div></details>`).join(''):`<p style="opacity:.7">${this.t("Keine Änderungen an bestehenden Karten.","No changes to existing cards.")}</p>`;
      const row=(name,items)=>`<div style="margin:7px 0"><strong>${esc(name)} (${items.length})</strong>${items.length?`<ul style="margin:5px 0 0;padding-left:20px">${items.slice(0,40).map(x=>`<li>${esc(x)}</li>`).join('')}${items.length>40?`<li>${this.t("… weitere","… more")} ${items.length-40}</li>`:''}</ul>`:`<span style="opacity:.7"> ${this.t("– keine","– none")}</span>`}</div>`;
      this.shadowRoot.querySelector('#rotapfel-compare-dialog')?.remove();
      const dlg=document.createElement('dialog');dlg.id='rotapfel-compare-dialog';
      dlg.style.cssText='max-width:min(720px,95vw);width:100%;max-height:85vh;overflow:auto;border:1px solid #999;border-radius:14px;padding:22px;background:var(--card-background-color,#fff);color:var(--primary-text-color,#222)';
      dlg.innerHTML=`<h3>${this.t("Versionsvergleich","Version comparison")} · ${esc(d.name)}</h3><p>${this.t("Vergleich von","Comparing")} <strong>${esc(leftId==='current'?this.t("Aktueller Stand","Current state"):'Version A')}</strong> ${this.t("mit","with")} <strong>${esc(rightId==='current'?this.t("Aktueller Stand","Current state"):'Version B')}</strong>${this.t(". Änderungen werden von links nach rechts angezeigt.",". Changes are shown from left to right.")}</p>${row(this.t("Allgemeine Einstellungen geändert","General settings changed"),metadata)}${sections.map(sec=>`<section style="border-top:1px solid #9995;padding:10px 0"><strong>${esc(sec.label)}</strong>${row(this.t("Hinzugefügt","Added"),sec.added)}${row(this.t("Entfernt","Removed"),sec.removed)}${row(this.t("Verändert","Changed"),sec.changed)}</section>`).join('')}${row(this.t("Karten mit geänderten Positionen/Profil-Layouts","Cards with changed positions or profile layouts"),changedPositions)}<section style="border-top:1px solid #9995;padding:10px 0"><strong>${this.t("Detaillierte Kartenänderungen","Detailed card changes")}</strong><p style="font-size:12px;opacity:.75">${this.t("Karten aufklappen, um Vorher-/Nachher-Werte je Geräteprofil zu sehen.","Expand cards to see before and after values for each device profile.")}</p>${detailsHtml}</section><p style="font-size:12px;opacity:.75">${this.t("Der Vergleich verändert keine Konfiguration. „Verändert“ umfasst auch Änderungen an verschachtelten Einstellungen.","The comparison leaves the configuration intact. “Changed” includes changes to nested settings.")}</p><div style="text-align:right"><button id="rc-close" type="button">${this.t("Schließen","Close")}</button></div>`;
      this.shadowRoot.append(dlg);dlg.querySelector('#rc-close').onclick=()=>dlg.close();dlg.addEventListener('close',()=>dlg.remove(),{once:true});showRotapfelDialog(dlg);
    }catch(err){alert(this.t("Versionsvergleich fehlgeschlagen: ","Could not compare versions: ")+errText(err));}
  }
  async manageDashboardHistory(d){
    const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const errorText=err=>this.managerErrorText(err);
    let history=[];
    try{const response=await this._hass.callApi('GET','rotapfel_dashboard_manager/dashboard_history?id='+encodeURIComponent(d.id)+'&language='+rotapfelLanguage(this._hass,this._country));history=response.history||[];}
    catch(err){alert(this.t("Versionen konnten nicht geladen werden: ","Could not load versions: ")+errorText(err));return;}
    this.shadowRoot.querySelector('#rotapfel-history-dialog')?.remove();
    const dialog=document.createElement('dialog');dialog.id='rotapfel-history-dialog';
    dialog.style.cssText='max-width:min(620px,94vw);width:100%;border:1px solid #999;border-radius:14px;padding:22px;background:var(--card-background-color,#fff);color:var(--primary-text-color,#222)';
    const choices=[...history].sort((a,b)=>new Date(b.timestamp)-new Date(a.timestamp));
    dialog.innerHTML=`<h3>${this.t("Versionen","Versions")} · ${esc(d.name)}</h3><p>${this.t("Automatische Versionen: maximal 15. Manuelle Sicherungspunkte bleiben dauerhaft erhalten, bis du sie selbst löschst.","Up to 15 automatic versions are kept. Manual restore points remain until you delete them.")}</p>
      <label>${this.t("Neuer manueller Sicherungspunkt","New manual restore point")}<input id="rh-label" maxlength="80" placeholder="${this.t("z. B. iPhone-Layout fertig","e.g. iPhone layout finished")}" style="display:block;width:100%;box-sizing:border-box;padding:9px;margin-top:6px"></label>
      <button type="button" id="rh-create" style="margin:10px 0 18px">${this.t("Sicherungspunkt erstellen","Create restore point")}</button>
      ${choices.length?`<label>${this.t("Gespeicherte Version","Saved version")}<select id="rotapfel-history-select" style="display:block;width:100%;padding:9px;margin-top:6px">${choices.map(v=>`<option value="${esc(v.id)}">${v.manual?this.t("★ Manuell","★ Manual"):this.t("Automatisch","Automatic")} · ${esc(new Date(v.timestamp).toLocaleString(rotapfelLanguage(this._hass,this._country)))} – ${esc(v.reason)}</option>`).join('')}</select></label><p style="font-size:12px">${this.t("Wiederherstellen ändert nur die Manager-Konfiguration. Veröffentlichte Dashboards danach über „Veröffentlichung aktualisieren“ synchronisieren.","Restoring changes the manager configuration. To sync a published dashboard, choose “Update publication”.")}</p>`:`<p>${this.t("Noch keine Versionen vorhanden.","No versions yet.")}</p>`}
      ${choices.length?`<fieldset style="border:1px solid #9996;border-radius:9px;margin-top:14px;padding:10px"><legend>${this.t("Versionen vergleichen","Compare versions")}</legend><label>Version A<select id="rh-compare-a" style="display:block;width:100%;padding:8px"><option value="current">${this.t("Aktueller Stand","Current state")}</option>${choices.map(v=>`<option value="${esc(v.id)}">${v.manual?this.t("★ Manuell","★ Manual"):this.t("Automatisch","Automatic")} · ${esc(new Date(v.timestamp).toLocaleString(rotapfelLanguage(this._hass,this._country)))} – ${esc(v.reason)}</option>`).join('')}</select></label><label style="display:block;margin-top:8px">Version B<select id="rh-compare-b" style="display:block;width:100%;padding:8px">${choices.map(v=>`<option value="${esc(v.id)}">${v.manual?this.t("★ Manuell","★ Manual"):this.t("Automatisch","Automatic")} · ${esc(new Date(v.timestamp).toLocaleString(rotapfelLanguage(this._hass,this._country)))} – ${esc(v.reason)}</option>`).join('')}<option value="current">${this.t("Aktueller Stand","Current state")}</option></select></label><button id="rh-compare" type="button" class="secondary" style="margin-top:10px">${this.t("Unterschiede anzeigen","Show differences")}</button></fieldset>`:''}
      <div style="display:flex;justify-content:flex-end;flex-wrap:wrap;gap:8px;margin-top:16px"><button type="button" id="rh-close" class="secondary">${this.t("Schließen","Close")}</button>${choices.length?`<button type="button" id="rh-delete" class="secondary">${this.t("Sicherungspunkt löschen","Delete restore point")}</button><button type="button" id="rh-restore">${this.t("Wiederherstellen","Restore")}</button>`:''}</div>`;
    this.shadowRoot.append(dialog);
    dialog.querySelector('#rh-close').onclick=()=>dialog.close();
    dialog.addEventListener('close',()=>dialog.remove(),{once:true});
    const sel=dialog.querySelector('#rotapfel-history-select');
    const selected=()=>choices.find(v=>v.id===sel?.value);
    const refreshDelete=()=>{const btn=dialog.querySelector('#rh-delete');if(btn){btn.disabled=!selected()?.manual;btn.title=btn.disabled?this.t("Nur manuelle Sicherungspunkte können gelöscht werden","You can delete manual restore points only"):'';}};
    sel?.addEventListener('change',refreshDelete);refreshDelete();
    dialog.querySelector('#rh-compare')?.addEventListener('click',()=>{
      const a=dialog.querySelector('#rh-compare-a').value,b=dialog.querySelector('#rh-compare-b').value;
      if(a===b){alert(this.t("Bitte zwei unterschiedliche Stände auswählen.","Select two different versions."));return;}
      this.compareDashboardVersions(d,a,b);
    });
    dialog.querySelector('#rh-create').onclick=async()=>{
      const label=dialog.querySelector('#rh-label').value.trim();
      if(!label){alert(this.t("Bitte einen Namen für den Sicherungspunkt eingeben.","Enter a name for the restore point."));return;}
      try{await this.api('create_manual_version',{id:d.id,label});dialog.close();await this.manageDashboardHistory(d);}
      catch(err){alert(this.t("Sicherungspunkt konnte nicht erstellt werden: ","Could not create the restore point: ")+errorText(err));}
    };
    dialog.querySelector('#rh-delete')?.addEventListener('click',async()=>{
      const v=selected();if(!v?.manual)return;
      if(!confirm(this.t("Manuellen Sicherungspunkt „","Delete manual restore point “")+v.reason+this.t("“ endgültig löschen?","” permanently?")))return;
      try{await this.api('delete_manual_version',{id:d.id,version_id:v.id});dialog.close();await this.manageDashboardHistory(d);}
      catch(err){alert(this.t("Sicherungspunkt konnte nicht gelöscht werden: ","Could not delete the restore point: ")+errorText(err));}
    });
    dialog.querySelector('#rh-restore')?.addEventListener('click',async()=>{
      const version_id=sel.value;
      if(!confirm(this.t("Die ausgewählte Version von „","Restore the selected version of “")+d.name+this.t("“ wiederherstellen?\n\nDer aktuelle Stand wird zuvor automatisch gesichert. Eine Veröffentlichung bleibt unverändert, bis du sie aktualisierst.","”?\n\nThe current version is backed up first. A publication changes when you update it.")))return;
      try{const result=await this.api('restore_version',{id:d.id,version_id,confirm_overwrite:true,expected_updated_at:d.updated_at});this.items=result.dashboards;dialog.close();this.render();alert(this.t("Version wiederhergestellt. Falls veröffentlicht, bitte die Veröffentlichung aktualisieren.","Version restored. If the dashboard is published, update the publication."));}
      catch(err){alert(this.t("Wiederherstellung fehlgeschlagen: ","Restore failed: ")+errorText(err));}
    });
    showRotapfelDialog(dialog);
  }
  async downloadDashboardBackup(d=null){
    try{
      const action=d?'dashboard_backup?id='+encodeURIComponent(d.id)+'&':'project_backup?';
      const backup=await this._hass.callApi('GET','rotapfel_dashboard_manager/'+action+'language='+rotapfelLanguage(this._hass,this._country));
      const blob=new Blob([JSON.stringify(backup)+'\n'],{type:'application/json;charset=utf-8'});
      const url=URL.createObjectURL(blob),a=document.createElement('a');
      const name=d?String(d.name||'dashboard').toLowerCase().replace(/[^a-z0-9äöüß-]+/gi,'-'):'project';
      a.href=url;a.download='rotapfel-backup-'+name+'.json';
      this.shadowRoot.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
    }catch(err){alert(this.t("Sicherung fehlgeschlagen: ","Backup failed: ")+this.managerErrorText(err));}
  }
  dashboardBackupData(d){
    return structuredClone({name:d.name,profile:d.profile,layoutProfile:d.layoutProfile,theme:d.theme||'light',canvas:d.canvas||{mode:'responsive',width:1920,height:1080,columns:12,gap:8},deviceProfiles:d.deviceProfiles||{},tabs:d.tabs||[]});
  }
  dashboardFromExport(payload){
    if(payload?.format==='rotapfel-dashboard-backup'&&payload.schema_version===1)return payload.dashboard;
    if(payload?.rotapfel_project?.schema_version===1)return payload.rotapfel_project.dashboard;
    throw Error(this.t("Nur aktuelle Rotapfel-Projektexporte werden unterstützt.","Only current Rotapfel project exports are supported."));
  }
  copyName(value){
    const key=name=>name.trim().replace(/\s+/g,' ').toLowerCase();
    const taken=new Set((this.items||[]).map(item=>key(item.name||'')));
    const name=value.trim().slice(0,80);
    if(!taken.has(key(name)))return name;
    const base=name.replace(/\s*\((?:Kopie|Copy)(?: \d+)?\)$/i,'');
    for(let i=1;;i++){
      const suffix=' ('+this.t('Kopie','Copy')+(i>1?' '+i:'')+')';
      const candidate=base.slice(0,80-suffix.length).trimEnd()+suffix;
      if(!taken.has(key(candidate)))return candidate;
    }
  }
  async importDashboardBackup(file,target=null){
    if(!file)return;
    if(file.size>8*1024*1024){alert(this.t("Die Datei ist zu groß (maximal 8 MB).","The file is too large (maximum 8 MB)."));return;}
    let payload,d;
    try{
      const raw=await file.text();
      try{payload=JSON.parse(raw);}catch{
        try{payload=(await this.api('parse_dashboard_yaml',{yaml:raw})).config;}
        catch(err){console.warn('Rotapfel YAML import:',err);throw Error(this.t("Die YAML-Datei konnte nicht gelesen werden. Prüfe die Dateistruktur und versuche es erneut.","The YAML file could not be read. Check the file structure and try again."));}
      }
      if(payload?.format==='rotapfel-project-backup'&&payload.schema_version===1){
        if(target)throw Error(this.t("Eine Projektsicherung kann kein einzelnes Dashboard überschreiben.","A project backup cannot replace one dashboard."));
        if(!Array.isArray(payload.dashboards))throw Error(this.t("Ungültige Projektsicherung.","Invalid project backup."));
      }else{
        d=this.dashboardFromExport(payload);
        if(!d||typeof d!=='object'||Array.isArray(d))throw Error(this.t("Ungültige Dashboard-Sicherung.","Invalid dashboard backup."));
        const assets=payload.format==='rotapfel-dashboard-backup'&&Object.hasOwn(payload,'background_assets')
          ?{background_assets:payload.background_assets}:{};
        payload={format:'rotapfel-dashboard-backup',schema_version:1,dashboard:d,...assets};
      }
    }catch(err){alert(this.t("Import abgebrochen: ","Import cancelled: ")+String(err.message||err));return;}
    const options={backup:payload};
    if(target){
      if(!confirm(this.t("Dashboard überschreiben und vorher sichern? ","Replace this dashboard and save a restore point first? ")+target.name))return;
      Object.assign(options,{id:target.id,expected_updated_at:target.updated_at,confirm_overwrite:true});
    }else if(d){
      const name=prompt(this.t('Name der wiederhergestellten Kopie','Name of restored copy'),this.copyName(d.name||'Dashboard'));
      if(!name?.trim())return;
      payload.dashboard.name=this.copyName(name);
    }else if(!confirm(this.t('Projekt als unabhängige Dashboards wiederherstellen?','Restore project as independent dashboards?')))return;
    try{
      const result=await this.api('restore_backup',options);
      this.items=result.dashboards;this.error='';this.render();
      alert(this.t("Wiederherstellung abgeschlossen. Prüfe externe Kartenressourcen, Entitäten und fremde Hintergrunddateien separat.","Restore complete. Check external card resources, entities and non-manager background files separately."));
    }catch(err){alert(this.t("Wiederherstellung fehlgeschlagen: ","Restore failed: ")+this.managerErrorText(err));}
  }
  dashboardExportYaml(value){
    // JSON-quoted keys and scalars preserve YAML-sensitive strings and types.
    const emit=(v,depth)=>{
      const pad='  '.repeat(depth);
      if(Array.isArray(v)){
        if(!v.length)return '[]';
        return v.map(item=>pad+'- '+(item!==null&&typeof item==='object'&&Object.keys(item).length?'\n'+emit(item,depth+1):emit(item,0))).join('\n');
      }
      if(v!==null&&typeof v==='object'){
        const entries=Object.entries(v);
        if(!entries.length)return '{}';
        return entries.map(([key,item])=>pad+JSON.stringify(key)+':'+(item!==null&&typeof item==='object'&&Object.keys(item).length?'\n'+emit(item,depth+1):' '+emit(item,0))).join('\n');
      }
      return JSON.stringify(v);
    };
    return emit(JSON.parse(JSON.stringify(value)),0)+'\n';
  }
  downloadExport(d){
    const {yaml,warnings}=this.exportDashboard(d);
    if(!yaml.views.length){alert(this.t("Dieses Dashboard enthält noch keine Tabs.","This dashboard has no tabs yet."));return;}
    const payload=this.dashboardExportYaml({...yaml,rotapfel_project:{schema_version:1,dashboard:this.dashboardBackupData(d)}});
    const blob=new Blob([payload+'\n'],{type:'application/x-yaml;charset=utf-8'});
    const url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;a.download='rotapfel-'+d.name.toLowerCase().replace(/[^a-z0-9äöüß-]+/gi,'-')+'.yaml';
    this.shadowRoot.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
    alert(this.t("Lovelace-YAML wurde heruntergeladen.\n\nErforderliche Ressource: /rotapfel_dashboard_manager/rotapfel-canvas-card.js (JavaScript-Modul).\n\nDer Export registriert noch kein Dashboard in der Seitenleiste.","Lovelace YAML downloaded.\n\nRequired resource: /rotapfel_dashboard_manager/rotapfel-canvas-card.js (JavaScript module).\n\nRegister the dashboard separately to add it to the sidebar.")+(warnings.length?this.t("\n\nHinweise:\n","\n\nNotes:\n")+warnings.join('\n'):''));
  }
  publicationPath(d, nativeDashboards=[]){
    if(this.isCurrentPublication(d))return d.publication.url_path;
    const slug=this.tabSlug({name:d.name||'dashboard'}).slice(0,48).replace(/-+$/,'');
    const base='rotapfel-'+slug;
    const paths=new Set(['rotapfel-control',...nativeDashboards.map(item=>item.url_path)]);
    for(const item of this.items||[])if(item.publication?.url_path)paths.add(item.publication.url_path);
    let path=base;
    for(let suffix=2;paths.has(path);suffix++)path=base+'-'+suffix;
    return path;
  }
  isCurrentPublication(d){
    const path=d.publication?.url_path;
    return Boolean(d.publication?.owner_key&&/^rotapfel-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(path||''));
  }
  tabPublicationPath(d,tab){
    return '/'+this.publicationPath(d)+'/'+this.tabRoutes(d.tabs||[]).get(tab.id);
  }
  renderTabPublicationPath(tab){
    const dashboard=this.items?.find(item=>item.id===this.editing);
    if(!dashboard)return '';
    const path=this.tabPublicationPath({...dashboard,tabs:this.layout},tab);
    const label=this.t('URL-Pfad des Tabs nach Veröffentlichung','Tab URL path after publishing');
    return `<div class="editor-actions"><label>${label}<input id="tab-url-path" value="${this.esc(path)}" readonly></label>
      <button type="button" class="secondary" id="copy-tab-url">${this.t('Pfad kopieren','Copy path')}</button>
      <span id="copy-tab-url-status" role="status"></span></div>`;
  }
  async copyTabPublicationPath(root){
    const field=root.querySelector('#tab-url-path');
    const status=root.querySelector('#copy-tab-url-status');
    try{
      await navigator.clipboard.writeText(field.value);
      status.textContent=this.t('Pfad kopiert.','Path copied.');
    }catch{
      field.focus();
      field.select();
      status.textContent=this.t('Der Pfad ist markiert. Du kannst ihn manuell kopieren.','The path is selected. You can copy it manually.');
    }
  }
  async findPublication(path){
    const dashboards=await this._hass.callWS({type:'lovelace/dashboards/list'});
    return dashboards.find(item=>item.url_path===path);
  }
  async verifyPublication(publication,target){
    if(!publication?.owner_key||target?.id!==publication.dashboard_id||target?.url_path!==publication.url_path){
      throw Error(this.t("Die Veröffentlichung gehört nicht eindeutig zu diesem Rotapfel-Dashboard.","Could not verify that the publication belongs to this Rotapfel dashboard."));
    }
    const config=await this._hass.callWS({type:'lovelace/config',url_path:publication.url_path});
    if(config?.rotapfel_publication_id!==publication.owner_key){
      throw Error(this.t("Die Veröffentlichungskennung stimmt nicht überein.","The publication identifier does not match."));
    }
    return config;
  }
  async withPublicationLease(d, operation, deleteOnly=false, visibilityMode){
    if(this._publicationPending)return;
    this._publicationPending=true;
    let lease;
    const id=d.id;
    try{
      const details=await this.api('begin_publication',{id,frontend_version:ROTAPFEL_FRONTEND_VERSION,expected_revision:d.publication_revision??null,expected_updated_at:d.updated_at??null,...(deleteOnly?{delete_only:true}:visibilityMode?{visibility_mode:visibilityMode,confirm_visibility:true}:{})});
      lease=details.lease;
      const mutate=(action,data={})=>this.api(action,{...data,id,lease});
      await operation(mutate,()=>mutate('check_publication'),details.visibilityRules||{},details.visibilityCards||{});
    }finally{
      if(lease){
        try{await this.api('end_publication',{id,lease});}
        catch(error){console.warn('Rotapfel publication lease release:',error);}
      }
      this._publicationPending=false;
    }
  }
  async verifyNewPublication(publication){
    try{
      await this._hass.callWS({type:'lovelace/config',url_path:publication.url_path});
    }catch(error){
      if(error?.code!=='config_not_found')throw error;
      const target=await this.findPublication(publication.url_path);
      if(publication.dashboard_id&&target?.id===publication.dashboard_id)return;
    }
    throw Error(this.t(
      "Das neu angelegte Dashboard ist nicht leer oder konnte nicht eindeutig zugeordnet werden.",
      "The new dashboard is not empty or its identity could not be verified."));
  }
  async deletePublishedDashboard(publication, checkpoint=async()=>{}){
    await checkpoint();
    const target=await this.findPublication(publication.url_path);
    if(!target)return false;
    await this.verifyPublication(publication,target);
    await this._hass.callWS({type:'lovelace/dashboards/delete',dashboard_id:target.id});
    return true;
  }
  async deleteManagedDashboard(d){
    if(this._publicationPending)return;
    const publication=d.publication;
    try{
      let removed=false;
      await this.withPublicationLease(d,async(mutate,checkpoint)=>{
        const target=publication?.url_path?await this.findPublication(publication.url_path):null;
        if(target&&!this.isCurrentPublication(d)){
          throw Error(this.t("Der Veröffentlichungspfad stimmt nicht mit dem Rotapfel-Dashboard überein.","The publication path does not match the Rotapfel dashboard."));
        }
        if(target)await this.verifyPublication(publication,target);
        const prompt=this.t(`Dashboard „${d.name}“ endgültig löschen?`,`Permanently delete dashboard “${d.name}”?`);
        const detail=target?this.t(
          `Auch die Home-Assistant-Veröffentlichung „${target.title||d.name}“ (/${target.url_path}, ID ${target.id}) wird gelöscht.`,
          `This also deletes the Home Assistant publication “${target.title||d.name}” (/${target.url_path}, ID ${target.id}).`):
          this.t("Es wird nur der Eintrag im Dashboard Manager entfernt.","Only the Dashboard Manager entry will be removed.");
        if(!confirm(prompt+'\n\n'+detail))return;
        if(target)removed=await this.deletePublishedDashboard(publication,checkpoint);
        else if(publication?.url_path&&await this.findPublication(publication.url_path)){
          throw Error(this.t("Die native Veröffentlichung wurde geändert. Bitte neu laden.","The native publication changed. Reload first."));
        }
        this.items=(await mutate('delete')).dashboards;
        this.render();
      },true);
      if(removed)window.location.reload();
    }catch(err){
      await this.load();
      alert(this.t("Dashboard konnte nicht vollständig gelöscht werden:\n","Could not completely delete the dashboard:\n")+this.managerErrorText(err));
    }
  }
  choosePublicationAccess(d, current){
    const restricted=(d.tabs||[]).some(tab=>tab.lovelaceImport?.adminOnly);
    const dialog=document.createElement('dialog');
    const t=(de,en)=>this.t(de,en),e=value=>this.esc(value);
    dialog.innerHTML=`<form method="dialog"><h2>${current?t('Veröffentlichungsmodus ändern','Change publishing mode'):t('Dashboard veröffentlichen','Publish dashboard')}</h2>
      <p>${e(d.name)}</p>
      ${d.needs_native_publication?`<p>${t('Die individuelle Benutzerfreigabe entfällt. Dein Dashboard und seine Konfiguration bleiben erhalten. Wähle einen neuen Veröffentlichungsmodus.','Individual user sharing is no longer supported. Your dashboard and its configuration have been preserved. Select a new publishing mode.')}</p>`:''}
      <label>${t('Zugriff','Access')}<select name="access" aria-describedby="publication-admin-note" required>
        <option value="" disabled ${current?'':'selected'}>${t('Veröffentlichungsmodus auswählen','Select a publishing mode')}</option>
        <option value="users" ${restricted?'disabled':''} ${current?.require_admin===false&&!restricted?'selected':''}>${t('Alle angemeldeten Benutzer','All signed-in users')}</option>
        <option value="admin" ${current?.require_admin===true||restricted?'selected':''}>${t('Nur Administratoren (Seitenleistensichtbarkeit)','Administrators only (sidebar visibility)')}</option>
      </select></label>
      <p id="publication-admin-note" role="status" hidden>${t("Home Assistant blendet das Dashboard für Standardbenutzer in der Seitenleiste aus. Angemeldete Benutzer können die Konfiguration weiterhin abrufen. Das Dashboard eignet sich daher nicht für vertrauliche Inhalte. Berechtigungen für Entitäten, Dienste und administrative Aktionen gelten weiterhin.","Home Assistant hides the dashboard from standard users in the sidebar. Signed-in users can still retrieve its configuration. Keep confidential content out of this dashboard. Permissions for entities, services and administrative actions still apply.")}</p>
      <div class="actions"><button value="publish">${current?t('Übernehmen','Apply'):t('Veröffentlichen','Publish')}</button><button formnovalidate class="secondary" value="cancel">${t('Abbrechen','Cancel')}</button></div>
    </form>`;
    this.shadowRoot.append(dialog);
    const mode=dialog.querySelector('select');
    const note=dialog.querySelector('#publication-admin-note');
    const updateNote=()=>{note.hidden=mode.value!=='admin';};
    mode.addEventListener('change',updateNote);
    updateNote();
    return new Promise(resolve=>{
      dialog.addEventListener('close',()=>{
        const result=dialog.returnValue==='publish'&&['users','admin'].includes(mode.value)?mode.value:null;
        dialog.remove();
        resolve(result);
      },{once:true});
      showRotapfelDialog(dialog);
    });
  }
  async publicationAction(d,action){
    const path=this.publicationPath(d),stored=d.publication;
    if(this._publicationPending)return;
    try{
      const reload=await this.runPublicationAction(d,action,path,stored);
      if(reload)window.location.reload();
    }catch(err){
      alert(this.t("Veröffentlichung fehlgeschlagen:\n","Publication failed:\n")+this.managerErrorText(err));
    }
  }
  async ensureLayoutResource(){
    const path='/rotapfel_dashboard_manager/rotapfel-canvas-card.js';
    const resources=await this._hass.callWS({type:'lovelace/resources'});
    if(Array.isArray(resources)&&resources.some(item=>item.type==='module'&&String(item.url||'').split(/[?#]/)[0]===path))return;
    if((await this.api('ensure_layout_resource',{})).available)return;
    throw Error(this.t(
      "Die Rotapfel-Layout-Ressource fehlt. Ergänze /rotapfel_dashboard_manager/rotapfel-canvas-card.js in den YAML-Ressourcen mit Typ module.",
      "The Rotapfel layout resource is missing. Add /rotapfel_dashboard_manager/rotapfel-canvas-card.js to YAML resources with type module."));
  }
  async runPublicationAction(d,action,path,stored){
    let reload=false;
    const imported=Boolean(d.publicationVisibility||(d.tabs||[]).some(tab=>tab.lovelaceImport||
      (tab.rooms||[]).some(room=>(room.cards||[]).some(card=>card.lovelaceImported))));
    const mode=imported&&action!=='remove'?await this.chooseImportedVisibility(d):undefined;
    if(mode===null)return false;
    const requiresAdmin=mode==='admin'||mode==='original'&&(d.tabs||[]).some(tab=>tab.lovelaceImport?.adminOnly);

    await this.withPublicationLease(d,async(mutate,checkpoint,rules,cards)=>{
      if(!stored&&action==='publish'){
        const dashboards=await this._hass.callWS({type:'lovelace/dashboards/list'});
        path=this.publicationPath(d,dashboards);
      }
      const target=await this.findPublication(path);
      if(stored&&(stored.url_path!==path||!stored.owner_key)){
        if(action==='remove'&&confirm(this.t("Nur die alte Rotapfel-Verknüpfung lösen? Das Home-Assistant-Dashboard bleibt bestehen.","Remove the old Rotapfel link? The Home Assistant dashboard is preserved."))){
          this.items=(await mutate('publication',{publication:null})).dashboards;
          this.render();
          return;
        }
        throw Error(this.t("Alte Veröffentlichung ohne geprüfte Kennung. Über „Veröffentlichung entfernen“ kannst du die alte Verknüpfung lösen.","This older publication has no verified identifier. Choose “Remove publication” to unlink it."));
      }
      if(action==='access'&&!imported){
        if(!stored||!target)throw Error(this.t('Veröffentlichung fehlt.','Publication not found.'));
        const config=await this.verifyPublication(stored,target);
        const mode=await this.choosePublicationAccess(d,target);
        if(mode===null||(mode==='admin')===target.require_admin)return;
        if(mode==='users'&&!confirm(this.t('Dieses Dashboard für alle angemeldeten Benutzer freigeben?','Make this dashboard available to all signed-in users?')))return;
        await checkpoint();
        const current=await this.findPublication(path);
        const currentConfig=await this.verifyPublication(stored,current);
        if(current.require_admin!==target.require_admin||JSON.stringify(currentConfig)!==JSON.stringify(config)){
          throw Error(this.t('Die native Veröffentlichung wurde geändert. Bitte neu laden.','The native publication changed. Reload first.'));
        }
        await this._hass.callWS({type:'lovelace/dashboards/update',dashboard_id:current.id,
          require_admin:mode==='admin',show_in_sidebar:true});
        this.items=(await mutate('publication',{publication:stored})).dashboards;
      }else if(action==='remove'){
        if(!stored||!confirm(this.t(`Veröffentlichung von „${d.name}“ entfernen?`,`Remove the publication for “${d.name}”?`)))return;
        if(!await this.deletePublishedDashboard(stored,checkpoint))throw Error(this.t('Veröffentlichung fehlt.','Publication not found.'));
        this.items=(await mutate('publication',{publication:null})).dashboards;
      }else{
        const {yaml,warnings}=this.exportDashboard(d,path,mode,rules,cards);
        if(!yaml.views.length)throw Error(this.t('Dashboard hat noch keine Tabs.','This dashboard has no tabs yet.'));
        if(action==='update'||action==='access'){
          if(!stored||!target)throw Error(this.t('Veröffentlichung fehlt.','Publication not found.'));
          await this.verifyPublication(stored,target);
          if(!confirm(this.t(`Veröffentlichtes Dashboard „${d.name}“ aktualisieren?`,`Update published dashboard “${d.name}”?`)))return;
          await this.ensureLayoutResource();
          await checkpoint();
          await this.verifyPublication(stored,await this.findPublication(path));
          if(imported&&requiresAdmin&&!target.require_admin){
            await this._hass.callWS({type:'lovelace/dashboards/update',dashboard_id:target.id,require_admin:true});
          }
          await this._hass.callWS({type:'lovelace/config/save',url_path:path,
            config:{...yaml,rotapfel_publication_id:stored.owner_key}});
          if(target.title!==d.name||imported&&!requiresAdmin&&target.require_admin){
            await checkpoint();
            await this.verifyPublication(stored,await this.findPublication(path));
            await this._hass.callWS({type:'lovelace/dashboards/update',dashboard_id:target.id,title:d.name,...(imported?{require_admin:Boolean(requiresAdmin)}:{})});
          }
          if(imported)this.items=(await mutate('publication',{publication:stored})).dashboards;
        }else{
          if(target)throw Error(this.t("Der Dashboard-Pfad ist bereits vergeben.","The dashboard path is already in use."));
          const access=imported?(requiresAdmin?'admin':'users'):await this.choosePublicationAccess(d);
          if(access===null)return;
          if(stored)throw Error(this.t('Entferne zuerst die bestehende Veröffentlichung.','Remove the existing publication first.'));
          await this.ensureLayoutResource();
          await checkpoint();
          if(await this.findPublication(path))throw Error(this.t("Der Dashboard-Pfad ist inzwischen vergeben.","The dashboard path is now in use."));
          const created=await this._hass.callWS({type:'lovelace/dashboards/create',url_path:path,mode:'storage',
            title:d.name,icon:'mdi:view-dashboard',show_in_sidebar:true,require_admin:access==='admin'});
          const ownerKey=Array.from(crypto.getRandomValues(new Uint8Array(16)),byte=>byte.toString(16).padStart(2,'0')).join('');
          const publication={url_path:path,dashboard_id:created.id,owner_key:ownerKey};
          try{
            await checkpoint();
            await this.verifyNewPublication(publication);
            await this._hass.callWS({type:'lovelace/config/save',url_path:path,config:{...yaml,rotapfel_publication_id:ownerKey}});
            await this.verifyPublication(publication,await this.findPublication(path));
            this.items=(await mutate('publication',{publication})).dashboards;
          }catch(err){
            throw Error(this.t("Veröffentlichung konnte nicht vollständig gespeichert werden. Prüfe das neu angelegte Dashboard in Home Assistant. ","Could not finish saving the publication. Check the newly created dashboard in Home Assistant. ")+this.managerErrorText(err));
          }
        }
        if(warnings.length)alert(this.t("Exporthinweise:\n","Export notes:\n")+warnings.join('\n'));
      }
      reload=true;
    },action==='remove'&&imported,mode);
    return reload;
  }
  dashboardThumbnail(dashboard){
    const tab=dashboard.tabs?.[0];
    const room=tab?.rooms?.find(room=>room.id===tab.id+'-direct'&&room.cards?.length)
      ??tab?.rooms?.find(room=>room.cards?.length);
    const profile=dashboard.deviceProfiles?.[dashboard.layoutProfile];
    const width=Number(profile?.width),height=Number(profile?.height);
    const cards=Array.isArray(room?.cards)?room.cards.slice(0,30):[];
    const rectangles=width>0&&height>0?cards.flatMap(card=>{
      const {x,y,w,h}=card.position??{};
      if(![x,y,w,h].every(Number.isFinite)||w<=0||h<=0)return [];
      const left=Math.max(0,x),top=Math.max(0,y);
      const right=Math.min(width,x+w),bottom=Math.min(height,y+h);
      if(right<=left||bottom<=top)return [];
      return [`<i style="left:${100*left/width}%;top:${100*top/height}%;width:${100*(right-left)/width}%;height:${100*(bottom-top)/height}%"></i>`];
    }):[];
    const label=rectangles.length?this.t('Layout-Miniatur','Layout thumbnail'):this.t('Keine Miniatur verfügbar','No thumbnail available');
    return `<div class="dashboard-thumbnail" role="img" aria-label="${this.esc(label)}">${rectangles.join('')||'<span aria-hidden="true">▦</span>'}</div>`;
  }
  async closeLayoutEditor(){
    if(this._savingLayout)return;
    if(this.editing&&this.tabId)(this._recentTabs??=new Map()).set(this.editing,this.tabId);
    if(!this.dirty){this.editing=null;this.layout=null;this.render();return;}
    const root=this.shadowRoot;
    if(root.querySelector('#rotapfel-close-dialog'))return;
    const backdrop=document.createElement('div');
    backdrop.id='rotapfel-close-dialog';
    backdrop.setAttribute('role','presentation');
    backdrop.style.cssText='position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:20px;box-sizing:border-box';
    backdrop.innerHTML=`<div role="dialog" aria-modal="true" aria-labelledby="rotapfel-close-title" style="background:var(--card-background-color,#fff);color:var(--primary-text-color,#222);border-radius:16px;padding:24px;max-width:480px;width:100%;box-shadow:0 16px 48px #0005;box-sizing:border-box"><h2 id="rotapfel-close-title" style="margin:0 0 12px">${this.t("Ungespeicherte Änderungen","Unsaved changes")}</h2><p style="margin:0 0 22px;line-height:1.5">${this.t("Möchtest du die Änderungen speichern oder den Layout-Editor ohne Speichern verlassen?","Save your changes or leave the layout editor without saving?")}</p><div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:flex-end"><button class="secondary" id="close-cancel">${this.t("Abbrechen","Cancel")}</button><button class="secondary" id="close-discard">${this.t("OK – ohne Speichern beenden","Discard changes")}</button><button id="close-save">${this.t("Speichern","Save")}</button></div><p id="close-error" role="alert" style="display:none;color:var(--error-color,#b00020);margin-bottom:0"></p></div>`;
    root.appendChild(backdrop);
    const cancel=backdrop.querySelector('#close-cancel');
    const discard=backdrop.querySelector('#close-discard');
    const save=backdrop.querySelector('#close-save');
    const close=()=>backdrop.remove();
    cancel.onclick=close;
    discard.onclick=()=>{close();this.editing=null;this.layout=null;this.dirty=false;this.render();};
    save.onclick=async()=>{
      save.disabled=true;discard.disabled=true;cancel.disabled=true;save.textContent=this.t("Speichert …","Saving …");
      try{
        await this.persistLayout();
        this.error='';this.editing=null;this.layout=null;
        close();this.render();
      }catch(err){
        const message=backdrop.querySelector('#close-error');
        message.textContent=this.t("Speichern fehlgeschlagen: ","Save failed: ")+(err?.body?.message||err?.body?.error||err?.message||(typeof err==='object'?JSON.stringify(err):String(err)));message.style.display='block';
        save.disabled=false;discard.disabled=false;cancel.disabled=false;save.textContent=this.t("Speichern","Save");
      }
    };
    cancel.focus();
  }
  async persistLayout(){
    const previous=this.items.find(item=>item.id===this.editing);
    const profile=this._deviceLayoutProfile;
    const tabs=structuredClone(this.layout);
    for(const tab of tabs)for(const room of tab.rooms||[])for(const card of room.cards||[]){
      if(card.position)card.deviceLayouts={[profile]:structuredClone(card.position)};
    }
    const response=await this.api('save_layout',{id:this.editing,layoutProfile:profile,tabs,theme:this.theme,canvas:this.canvas,deviceProfiles:this.deviceProfiles});
    this.items=response.dashboards;
    this.dirty=false;
    const saved=this.items.find(item=>item.id===this.editing);
    const presentation=d=>[d.canvas?.presentation,d.canvas?.background,d.tabs?.map(tab=>[tab.id,tab.background,tab.navigationLabel])];
    if(!saved?.publication||(this._appearancePending!==saved.id&&JSON.stringify(presentation(previous))===JSON.stringify(presentation(saved))))return;
    try{
      await this.syncPublishedPresentation(saved);
      this._appearancePending=null;
    }catch(error){
      alert(this.t('Layout gespeichert. Darstellung der Veröffentlichung konnte nicht aktualisiert werden. Aktualisiere die Veröffentlichung in der Übersicht.','Layout saved. Could not update the published appearance. Update the publication from the overview.')+' '+(error?.message||String(error)));
    }
  }
  async syncPublishedPresentation(d){
    await this.withPublicationLease(d,async(_mutate,checkpoint)=>{
      const publication=d.publication;
      const target=await this.findPublication(publication.url_path);
      if(!target)throw Error(this.t('Veröffentlichung fehlt.','Publication not found.'));
      const config=await this.verifyPublication(publication,target);
      const routes=this.tabRoutes(d.tabs||[]);
      const tabs=new Map();
      for(const tab of d.tabs||[]){
        const candidates=[this.tabRoute(tab),routes.get(tab.id)];
        const match=candidates.find(path=>config.views.some(view=>view.path===path));
        if(match)tabs.set(match,tab);
      }
      const publishedRoutes=new Map([...tabs].map(([path,tab])=>[tab.id,path]));
      const views=config.views.map(view=>{
        const tab=tabs.get(view.path);
        if(!tab)return view;
        const update=card=>card?.type==='custom:rotapfel-canvas-card'?
          {...card,presentation:this.presentationFor(d,tab,publishedRoutes)}:card;
        if(Array.isArray(view.cards))return {...view,cards:view.cards.map(update)};
        if(Array.isArray(view.sections))return {...view,sections:view.sections.map(section=>
          Array.isArray(section.cards)?{...section,cards:section.cards.map(update)}:section)};
        return view;
      });
      await checkpoint();
      const current=await this.verifyPublication(publication,await this.findPublication(publication.url_path));
      if(JSON.stringify(current)!==JSON.stringify(config))throw Error(this.t(
        'Die native Veröffentlichung wurde geändert. Bitte neu laden.',
        'The native publication changed. Reload first.'));
      await this._hass.callWS({type:'lovelace/config/save',url_path:publication.url_path,config:{...current,views}});
    });
  }
  async saveLayout(){
    if(this._savingLayout)return;
    this._savingLayout=true;
    const button=this.shadowRoot.querySelector('#save-layout');
    if(button)button.disabled=true;
    try{
      await this.persistLayout();
      this.error='';
    }catch(error){
      this.error=error?.body?.message||error?.message||String(error);
    }finally{
      this._savingLayout=false;
      this.render();
    }
  }
  // Labels are text; pane contents and action slots are trusted manager markup.
  // A cancellable window can mark its existing cancel action with data-rw-cancel.
  renderManagerWindow({key,title,panes,header='',status='',actions=''}){
    const e=value=>this.esc(value),prefix='rw-'+key;
    const columns=panes.map((_,i)=>`minmax(0,${i===0?'1.09':'1'}fr)`).join(' ');
    return `<div class="rw-bounds"><main class="rw-window ${e(key)}${key==='layout'?' rw-layout':''}" aria-labelledby="${e(prefix)}-title">
      <header class="rw-head">${header}<div class="rw-brand">
        <svg class="rw-apple" viewBox="0 0 40 44" aria-hidden="true"><path fill="#398358" d="M20 11C20 4 25 1 34 2c-2 7-7 10-14 9"/><path fill="none" stroke="#754733" stroke-width="3" stroke-linecap="round" d="M20 15Q20 9 15 6"/><path fill="#b13337" d="M20 14C8 8 1 16 3 27c2 10 8 16 13 14l4-1 4 1c6 2 12-5 13-15 2-11-7-17-17-12Z"/><path fill="none" stroke="#fff" opacity=".55" stroke-width="2.5" stroke-linecap="round" d="M9 24q0-5 5-6"/></svg>
        <div><div class="rw-kicker">Rotapfel Dashboard Manager</div><h1 tabindex="-1" id="${e(prefix)}-title">${e(title)}</h1></div>
      </div></header>
      <div class="rw-tabs" role="tablist" aria-label="${e(title)}" hidden>${panes.map((pane,i)=>`<button type="button" role="tab" id="${e(prefix)}-tab-${i}" aria-controls="${e(prefix)}-pane-${i}" aria-selected="${i===0}" tabindex="${i===0?0:-1}">${e(pane.label)}</button>`).join('')}</div>
      <div class="rw-body" style="--rw-columns:${columns}">${panes.map((pane,i)=>`<section class="rw-pane" id="${e(prefix)}-pane-${i}" tabindex="0" aria-labelledby="${e(prefix)}-label-${i}">
        <h2 id="${e(prefix)}-label-${i}"><span class="rw-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="${e(pane.icon)}"/></svg></span>${e(pane.label)}</h2>${pane.content}
      </section>`).join('')}</div>
      <footer class="rw-foot"><div class="rw-status" role="status" aria-atomic="true">${status}</div><div class="rw-foot-actions">${actions}</div></footer>
    </main></div>`;
  }
  renderOverviewWindow({options,filters,results}){
    const menu=this.t('Home Assistant Seitenleiste umschalten','Toggle Home Assistant sidebar');
    return this.renderManagerWindow({
      key:'overview',title:this.t('Dashboard-Verwaltung','Dashboard management'),
      header:`<button type="button" class="secondary" id="rotapfel-ha-menu" aria-label="${menu}" title="${menu}">☰</button>`,
      panes:[
        {label:this.t('Dashboards','Dashboards'),icon:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
          content:filters+`<button type="button" data-rw-jump="1">${this.t('Auswahl anzeigen','Show selection')} →</button>`},
        {label:this.t('Auswahl','Selection'),icon:'M3 6h2m4 0h12M3 12h2m4 0h12M3 18h2m4 0h12',content:results},
        {label:this.t('Optionen','Options'),icon:'M3 6h5m4 0h9M3 12h11m4 0h3M3 18h3m4 0h11M8 4h4v4H8zM14 10h4v4h-4zM6 16h4v4H6z',content:options}
      ],
      status:`<span id="dashboard-result-count"></span>${this.error?`<p class="error">${this.esc(this.error)}</p>`:''}`,
      actions:`<button type="button" class="rw-primary" id="create">${this.t('+ Dashboard erstellen','+ Create dashboard')}</button>`
    });
  }
  render(){
    if(!this.isConnected)return;
    this._closeFeedback?.();
    const restoreWindow=this._unbindManagerWindow?.();this._unbindManagerWindow=null;
    const reopenPositionEditor=!!this._positionEditor;
    this._positionEditor?.close();
    this._editorImage?.();
    this._previewResizeObserver?.disconnect();this._canvasCardObserver?.disconnect();this._roomCardObserver?.disconnect();if(!this.shadowRoot)this.attachShadow({mode:'open'});
    const e=s=>this.esc(s), d=this.items?.find(x=>x.id===this.editing);
    this.toggleAttribute('data-manager-window',true);
    this.syncManagerTheme();
    this.shadowRoot.innerHTML=`<style>
    :host{display:block;min-height:100%;background:var(--primary-background-color);color:var(--primary-text-color);font-family:Arial,sans-serif}
    main{max-width:1150px;margin:auto;padding:24px 18px}main.overview{max-width:none;margin:0;padding:24px 18px}h1{font-size:25px;margin:8px 0}h2{font-size:19px}h3{font-size:16px}
    .rotapfel-mobile-header{display:none;align-items:center;gap:12px;margin-bottom:12px;min-height:48px}
    .rotapfel-mobile-header button{display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;padding:0;font-size:25px;background:transparent;color:var(--primary-text-color,#222);border:1px solid var(--divider-color,#bbb)}
    @media(max-width:767px){.rotapfel-mobile-header{display:flex}main,main.overview{padding:10px 12px}.rotapfel-mobile-header strong{font-size:16px}}
    .top,.actions,.toolbar{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px}.actions{justify-content:flex-start}
    button{cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:rgba(0,153,196,.18);border:0;border-radius:9px;padding:10px 14px;background:var(--primary-color,#168fc0);color:white;font-weight:600}
    button.secondary{background:var(--secondary-background-color,#ddd);color:var(--primary-text-color,#222)}button:disabled{opacity:.4;cursor:not-allowed}
    .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,340px));justify-content:start;gap:14px;margin-top:22px}main.overview .top{display:block}main.overview .overview-controls{justify-content:flex-start;margin-top:14px}main.overview .grid{clear:both}
    article,.room,.card{border:1px solid var(--divider-color,#bbb);border-radius:13px;padding:16px;background:var(--card-background-color,#fff)}
    .room{margin-top:14px}.card{padding:12px;margin:9px 0;border-style:dashed}.muted{opacity:.7;font-size:13px}.error{color:var(--error-color,#c22)}
    .card-preview{box-sizing:border-box;background:var(--card-bg)!important;color:var(--card-fg)!important;display:flex;align-items:center;gap:14px;border-radius:16px;padding:16px;margin-top:12px;min-height:76px;background:var(--secondary-background-color,#e9edf1);border:1px solid var(--divider-color,#ddd)}
    .card.dragging{opacity:.4}.card.drag-over{outline:3px dashed var(--primary-color,#168fc0);outline-offset:2px}.card-preview{container-type:inline-size}
    .position-workspace{position:relative;box-sizing:border-box;border:2px solid #5a9cb8;background-color:#f6f8fa;background-image:linear-gradient(#dbe4ea 1px,transparent 1px),linear-gradient(90deg,#dbe4ea 1px,transparent 1px);background-size:40px 40px;overflow:hidden}.position-tile{position:absolute;box-sizing:border-box;cursor:grab;border:1px solid #7b9bac;border-radius:10px;box-shadow:0 2px 5px #0002;overflow:hidden;touch-action:none}.position-tile:active{cursor:grabbing}.position-tile .card-preview{margin:0;height:100%;min-height:0!important}.position-tools{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:10px 0}.position-tools button{padding:7px 12px}.canvas-scroll{overflow-x:auto;max-width:100%;padding:8px 0}.canvas-fixed{box-sizing:border-box;border:2px dashed var(--primary-color,#168fc0);padding:10px;min-height:100px}.canvas-meta{font-size:12px;opacity:.75;margin:10px 0}.cards-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-top:12px}.cards-grid>.card{min-width:0;margin:0;grid-column:span var(--span,2)}
    .layout-miniatures{display:flex;flex-wrap:wrap;gap:12px;margin:8px 0 12px}
    .layout-miniatures section{display:flex;flex-wrap:wrap;align-content:start;gap:8px;padding:8px;border:1px solid var(--divider-color,#9995);border-radius:8px}
    .layout-miniatures section>strong{width:100%;overflow-wrap:anywhere}
    .layout-miniatures figure{margin:0;width:140px;max-width:100%}
    .layout-miniatures figcaption{overflow-wrap:anywhere}
    .layout-miniature-canvas{position:relative;width:100%;overflow:hidden;background:var(--secondary-background-color,#ddd)}
    .layout-miniature-canvas span{position:absolute;box-sizing:border-box;border:1px solid var(--divider-color,#777);background:var(--card-background-color,#fff);overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:9px}
    .canvas-preview.room-test-mode{background-image:none!important;border-color:transparent!important;background-color:transparent!important}.canvas-preview.room-test-mode .position-tile{border-color:transparent!important;box-shadow:none!important;cursor:default}.canvas-preview.room-test-mode .external-card-slot{pointer-events:auto!important}.room-test-toggle[aria-pressed="true"]{background:var(--primary-color,#0399ca)!important;color:white!important;outline:2px solid var(--primary-color,#0399ca)}
    .preview-zoom-controls{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:8px 0 12px}.preview-zoom-controls select{width:auto;min-width:110px}.preview-zoom-controls .zoom-status{font-size:13px;opacity:.8}.preview-viewport{width:100%;min-width:0;overflow:hidden;position:relative}.preview-scaled{position:relative;transform-origin:top left;will-change:transform}.preview-scaled .canvas-preview{max-width:none}.preview-zoom-hint{font-size:12px;opacity:.7;margin-top:6px}
    .overview-controls{display:flex;align-items:center;gap:10px;flex-wrap:wrap;justify-content:flex-end}.brand{display:flex;align-items:center;gap:16px}.brand img{width:62px;height:62px;object-fit:cover;border-radius:50%}.canvas-preview{position:relative;box-sizing:border-box;background:#f6f8fa;background-image:linear-gradient(#dbe4ea 1px,transparent 1px),linear-gradient(90deg,#dbe4ea 1px,transparent 1px);border:2px solid #5a9cb8;overflow:hidden}.canvas-preview .position-tile{cursor:default;box-shadow:none}.canvas-preview .card-preview{margin:0;height:100%;min-height:0!important}.edit-room-list{margin-top:20px}.edit-room-list>summary{cursor:pointer;font-weight:700;padding:10px;background:var(--secondary-background-color,#eee);border-radius:8px}main.theme-dark{background:#171c24;color:#f4f5f7;border-radius:14px}main.theme-dark article,main.theme-dark .room,main.theme-dark .card{background:#232b36;color:#f4f5f7;border-color:#455061}main.theme-dark button.secondary{background:#46515f;color:#fff}

    .room-preview-controls{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin:8px 0 12px}
    .room-preview-picker{display:flex;align-items:center;gap:10px;font-weight:600}
    .room-preview-picker select{width:auto;min-width:190px;margin:0}
    .room-collapsible{padding:0!important;overflow:hidden}
    .room-disclosure::before{content:"▸";display:inline-block;font-size:17px;line-height:1;width:16px;color:var(--primary-color,#168fc0)}
    .room-collapsible[open]>.room-summary .room-disclosure::before{content:"▾"}
    .room-summary::-webkit-details-marker{display:none}
    .room-summary{list-style:none;display:flex;align-items:center;justify-content:space-between;gap:14px;cursor:pointer;padding:14px 16px}
    .room-collapsible[open]>.room-summary{border-bottom:1px solid var(--divider-color,#bbb)}
    .room-collapsible>.toolbar,.room-collapsible>.room-editor{margin-left:14px;margin-right:14px}
    .room-collapsible>.room-editor{margin-bottom:14px}
    .room-editor{display:grid;grid-template-columns:minmax(0,2fr) minmax(270px,1fr);gap:16px;margin-top:14px;align-items:start}
    /* Alpha 13.7.105: einheitliche, kompakte Bedienbereiche im Layoutmanager */
    .layout-control-panel{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:14px;align-items:stretch}
    .layout-control-group{height:100%;min-width:0;border:1px solid var(--divider-color,#bbb);border-radius:12px;background:var(--card-background-color,#fff);padding:12px 14px;box-sizing:border-box}
    .layout-control-group>summary{cursor:pointer;list-style:none;font-weight:700;display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:30px}
    .layout-control-group>summary::-webkit-details-marker{display:none}
    .layout-control-group>summary::after{content:'▾';opacity:.65}
    .layout-control-group:not([open])>summary::after{content:'▸'}
    .layout-control-content{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin-top:10px}
    .layout-control-content>label{display:flex;align-items:center;gap:8px;min-width:0;margin:0}
    .layout-control-content>label select{min-width:130px;max-width:100%}
    .layout-control-content>.muted{flex:1 1 100%;line-height:1.35}
    .layout-control-panel button,.layout-tab-actions button{box-sizing:border-box;min-height:42px;display:inline-flex;align-items:center;justify-content:center;text-align:center;line-height:1.2}
    .layout-tab-actions{display:flex;align-items:center;flex-wrap:wrap;gap:8px}
    .layout-tab-actions .layout-action-primary{margin-right:auto}
    .layout-tab-actions .layout-action-danger{background:var(--secondary-background-color,#ddd);color:var(--error-color,#b00020)}
    .layout-section-heading{margin:18px 0 8px}
    @media(max-width:800px){.layout-control-panel{grid-template-columns:1fr}.layout-control-content>button{flex:1 1 auto}.layout-tab-actions{width:100%}.layout-tab-actions button{flex:1 1 auto}}
    @media(min-width:801px){main:has(.layout-control-panel){max-width:1320px}.room-editor{grid-template-columns:minmax(0,1.65fr) minmax(340px,1fr)}}
    main.theme-dark .layout-control-group{background:#232b36;border-color:#455061}

    /* Alpha 13.7.105: konsistente Aktionsgruppen für Etagen und Räume */
    .layout-section-heading{align-items:flex-start;gap:14px;flex-wrap:wrap}
    .layout-tab-actions,.room-action-groups{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;width:100%}
    .layout-action-set,.room-action-set{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;align-content:start;padding:12px;border:1px solid var(--divider-color,#bbb);border-radius:12px;background:var(--card-background-color,#fff);min-width:0;box-sizing:border-box}
    .layout-action-label{grid-column:1/-1;font-size:13px;font-weight:700;color:var(--secondary-text-color,#666);margin-bottom:2px}
    .layout-action-set button,.room-action-set button{width:100%;min-width:0;min-height:44px;box-sizing:border-box;white-space:normal;line-height:1.25;text-align:center;display:inline-flex;align-items:center;justify-content:center;padding:9px 10px}
    .layout-action-set #position-editor{grid-column:1/-1}
    .room-management{display:block!important;margin-top:12px;margin-bottom:8px}
    .room-management h3{margin:0 0 10px}
    .room-action-groups{width:100%}
    .room-action-set [data-room-action="add-type"]{grid-column:1/-1}
    .layout-action-set .layout-action-danger,.room-action-set .layout-action-danger{background:var(--secondary-background-color,#eee);color:var(--error-color,#b00020)}
    main.theme-dark .layout-action-set,main.theme-dark .room-action-set{background:#232b36;border-color:#455061}
    @media(max-width:800px){.layout-tab-actions,.room-action-groups{grid-template-columns:1fr}.layout-action-set,.room-action-set{grid-template-columns:repeat(2,minmax(0,1fr))}}
    @media(max-width:400px){.layout-action-set,.room-action-set{padding:9px;gap:6px}.layout-action-set button,.room-action-set button{font-size:12px;padding:8px 5px}}


    .editor-card-preview{min-width:0}
    .editor-card-preview-stage>.editor-card-preview-surface,.editor-card-preview-stage>div:not([style*="absolute"]){margin-inline:auto}
    .mod-designer label:has(input[type=checkbox]){display:flex;align-items:center;gap:8px;white-space:normal}
    .mod-designer input[type=checkbox]{flex:0 0 auto;width:20px;margin:0}
    .mod-designer details{border-top:1px solid var(--divider-color,#8999a8);padding:10px 0}
    .mod-designer summary{font-weight:bold;cursor:pointer}
    .mod-designer .mod-rgb{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
    .design-choice{padding:10px 12px;border:1px solid var(--divider-color,#9995);border-radius:12px;margin-bottom:12px}
    .design-choice>label{display:grid;gap:6px;font-weight:600}
    .design-choice select{width:100%;min-width:0}
    .mod-designer button[data-default]{padding:4px 9px;min-height:28px;font-size:12px}
    .mod-designer input[type=checkbox]{width:auto}
    .rw-card [data-conflict]:not(:empty){border-left:4px solid #d67e2e;padding:10px}
    .editor-card-preview summary{cursor:pointer;font-weight:700}
    .editor-card-preview-stage{position:relative;min-height:76px;overflow:hidden;pointer-events:none}
    .editor-card-preview-surface{position:relative;padding:0;border:0;overflow:hidden;transform-origin:top left}
    .editor-card-preview-surface .position-tile{border:0;box-shadow:none}
    .editor-card-preview-surface .external-card-preview{height:100%!important}
    .external-card-preview{display:block;overflow:visible;height:auto!important;padding:8px;box-sizing:border-box}
    .external-card-preview:not([data-wrapper="true"]){background:transparent!important;border:0!important;box-shadow:none!important;padding:0!important}
    .external-card-slot{display:block;width:100%;min-width:0;min-height:100px;color:var(--primary-text-color,#333)}
    .external-card-slot > *{display:block;width:100%;max-width:100%;box-sizing:border-box}
    .room-card-item:has(.external-card-preview){height:auto;display:flex;flex-direction:column}
    .room-card-item .external-card-preview.manual-card-height{height:var(--manual-height)!important;overflow:auto!important}

    /* Alpha 13.5.15: auto height only for original external cards, never persisted as a new position */
    .room-card-item .external-card-preview{height:auto!important;min-height:0!important;overflow:visible!important}
    /* Alpha 13.5.15: canvas frames always use their saved geometry. */
    .canvas-preview .position-tile .external-card-preview{height:100%!important;min-height:0!important;overflow:hidden!important;padding:0!important;position:relative!important}
    .canvas-preview:not(.room-test-mode) .position-tile .external-card-slot{pointer-events:none!important;overflow:visible!important;max-height:none!important}
    .room-card-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;align-content:start}
    .room-card-item{min-width:0;border:2px solid var(--divider-color,#ccc);border-radius:12px;padding:10px;background:var(--card-background-color,#fff);cursor:pointer}
    .room-card-item.selected{border-color:#009ac4;box-shadow:0 0 0 2px #009ac433}
    .room-card-head{display:flex;gap:8px;align-items:flex-start;font-size:13px;overflow-wrap:anywhere}
    /* Alpha 13.5.15: original cards get the full preview width, no extra horizontal inset */
    .room-card-item .external-card-preview{padding:0!important;box-sizing:border-box;overflow:hidden!important;max-height:260px!important;height:auto!important;min-height:0!important;contain:paint}
    .room-card-item .external-card-slot{overflow:hidden!important;max-height:250px!important;min-height:0!important;contain:paint}
    .room-card-item .external-card-slot > *{max-width:100%!important;box-sizing:border-box}
    .room-card-item{overflow:hidden}
    .room-card-item .external-card-preview{margin-inline:auto;margin-block:8px}
    .room-card-item .external-card-slot{width:100%;min-width:0;box-sizing:border-box}
    .room-card-item .room-card-head strong{overflow-wrap:anywhere;white-space:normal}
    .room-card-item:has(.external-card-preview) .room-card-meta{margin-top:5px}
    .room-card-item .external-card-preview.manual-card-height{margin-block:auto}
    .room-card-head input{width:18px;height:18px;flex:0 0 auto;margin:0;accent-color:#009ac4}
    .room-card-item .card-preview{margin-top:8px;min-height:76px!important;height:88px!important;padding:9px;gap:7px}
    .room-card-meta{font-size:12px;opacity:.7;margin-top:8px}
    .room-editor-side{border:1px solid var(--divider-color,#bbb);border-radius:12px;padding:14px;min-width:0;position:sticky;top:10px;background:var(--card-background-color,#fff)}
    .room-editor-side h4{margin:0 0 10px}.room-editor-side .actions{gap:7px;margin-top:12px}.room-editor-side button{padding:9px 10px;font-size:12px}
    .room-editor-side .entity-label{overflow-wrap:anywhere;font-size:12px;opacity:.75}
    .room-editor-side .side-section{border-top:1px solid var(--divider-color,#ddd);padding-top:12px;margin-top:12px}
    /* Alpha 13.7.105: konsistente Kartenbearbeitung in logisch gegliederten Bereichen */
    .room-editor-side .side-section{padding:12px;border:1px solid var(--divider-color,#ddd);border-radius:10px;margin-top:10px;background:var(--secondary-background-color,#8881)}
    .room-editor-side .side-section>strong{display:block;font-size:13px;margin-bottom:10px}
    .room-editor-side .side-section .actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:0}
    .room-editor-side .side-section button{box-sizing:border-box;min-height:44px;width:100%;white-space:normal;line-height:1.3;text-align:center;touch-action:manipulation;padding:10px 8px}
    .room-editor-side .side-section>button{width:100%}
    .room-editor-side .side-section .muted{font-size:12px;line-height:1.4}
    .room-editor-side .side-section-danger{border-color:var(--error-color,#c44);background:transparent}
    /* Alpha 13.7.105: deutlich erkennbare, kompakte Aktionsbuttons statt Text auf grauer Fläche. */
    .room-editor-side .side-section{padding:12px 12px 11px;background:var(--card-background-color,#fff);border:1px solid var(--divider-color,#c9c9c9);margin-top:10px}
    .room-editor-side .side-section>strong{margin:0 0 9px;font-size:13px;line-height:1.3}
    .room-editor-side .side-section .actions{gap:7px;margin:0;align-items:stretch}
    .room-editor-side .side-section button.secondary{appearance:none;-webkit-appearance:none;display:flex;align-items:center;justify-content:center;min-height:43px;height:auto;margin:0;padding:8px 10px;border:1px solid var(--divider-color,#c4cbd1);border-radius:8px;background:var(--secondary-background-color,#e7eaed);color:var(--primary-text-color,#202124);font-size:12px;font-weight:600;line-height:1.25;box-shadow:0 1px 1px #0000000a;cursor:pointer}
    .room-editor-side .side-section button.secondary:not(:disabled):active{filter:brightness(.94)}
    .room-editor-side .side-section button.secondary:focus-visible{outline:2px solid var(--primary-color,#168fc0);outline-offset:2px}
    .room-editor-side .side-section button.secondary:disabled{opacity:.45}
    .room-editor-side .side-section>p.muted{margin:0 0 9px;line-height:1.4}
    .room-editor-side .side-section .actions+p.muted{margin:9px 0 0}
    .room-editor-side .side-section-danger{border-color:var(--error-color,#c44)}
    .room-editor-side .side-section-danger button.secondary{background:var(--secondary-background-color,#e7eaed);border-color:var(--error-color,#c44);color:var(--error-color,#b00020)}
    main.theme-dark .room-editor-side .side-section{background:#232b36;border-color:#455061}
    main.theme-dark .room-editor-side .side-section button.secondary{background:#46515f;border-color:#667383;color:#fff}
    main.theme-dark .room-editor-side .side-section-danger{border-color:var(--error-color,#e66)}
    @media(max-width:420px){.room-editor-side .side-section .actions{grid-template-columns:1fr 1fr}}

    .room-sort{width:auto;max-width:175px;margin:0}.room-sort-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 0 12px}
    @media(max-width:800px){.room-editor{grid-template-columns:1fr}.room-editor-side{position:static}.room-card-list{grid-template-columns:repeat(2,minmax(0,1fr))}}
    @media(max-width:470px){.room-card-list{grid-template-columns:1fr}}
    .design-tools{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px}.design-tools button{font-size:12px}.theme-controls{display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:12px;border:1px solid var(--divider-color,#ddd);border-radius:12px;margin-top:14px}.theme-controls select{width:auto;margin:0}
    @media(max-width:650px){.canvas-scroll:not(:has(.canvas-fixed)) .cards-grid{min-width:680px}.room{overflow-x:auto}.card .toolbar{align-items:flex-start}.card .actions{gap:4px}.card .actions button{padding:7px}}
    .dashboard-filters{display:flex;align-items:end;gap:12px;flex-wrap:wrap;margin:18px 0;padding:14px;border:1px solid var(--divider-color,#aaa);border-radius:12px}
    .dashboard-filters label{margin:0;flex:1 1 175px;font-size:13px}.dashboard-filters input,.dashboard-filters select{margin-top:5px}
    .dashboard-summary{display:flex;gap:8px;flex-wrap:wrap;margin:14px 0}.dashboard-summary span{padding:8px 12px;border-radius:9px;background:var(--secondary-background-color,#e8edf0);font-size:13px}
    .dashboard-status{display:inline-block;margin:7px 0;padding:4px 9px;border-radius:8px;font-size:12px;font-weight:600;background:var(--secondary-background-color,#e8edf0);color:var(--primary-text-color,#222)}
    .dashboard-status.published{background:#d6f4e1;color:#175c35}.dashboard-status.repair{background:#fff0c9;color:#714b00}
    .dashboard-empty-filter{margin:18px 0;color:var(--secondary-text-color,#666)}
    .dashboard-view-switch{display:flex;gap:6px;align-items:center;flex-wrap:wrap;padding-bottom:2px}
    .dashboard-view-switch button{padding:9px 13px;font-size:13px}
    .dashboard-view-switch button[aria-pressed="true"]{outline:2px solid var(--primary-color,#009ac2);font-weight:700}
    #dashboard-list.dashboard-table{display:flex;flex-direction:column;gap:0;border:1px solid var(--divider-color,#aaa);border-radius:12px;overflow:hidden}
    #dashboard-list.dashboard-table article{display:grid;grid-template-columns:minmax(140px,2fr) minmax(115px,1fr) minmax(95px,1fr) minmax(260px,3fr);align-items:center;gap:12px;border:0;border-radius:0;border-bottom:1px solid var(--divider-color,#ddd);padding:12px;background:var(--card-background-color,#fff);min-width:0}
    #dashboard-list.dashboard-table article:last-child{border-bottom:0}
    #dashboard-list.dashboard-table article .dashboard-status{margin:0}
    #dashboard-list.dashboard-table article .muted{margin:0}
    #dashboard-list.dashboard-table article .actions{margin:0;gap:5px}
    #dashboard-list.dashboard-table article .actions button{padding:7px 9px;font-size:12px}
    #dashboard-list.dashboard-table article[hidden]{display:none}
    @media(max-width:950px){#dashboard-list.dashboard-table article{grid-template-columns:minmax(130px,1fr) minmax(105px,1fr)}#dashboard-list.dashboard-table article .actions{grid-column:1/-1}}
    @media(max-width:480px){#dashboard-list.dashboard-table article{grid-template-columns:1fr;gap:7px}#dashboard-list.dashboard-table article .actions{grid-column:1}}

    .layout-band{border:1px solid var(--divider-color,#bbb);border-inline-start:4px solid var(--layout-accent);border-radius:12px;padding:clamp(10px,2vw,18px);margin-block:14px;min-width:0}
    .layout-band-tabs{--layout-accent:#4d80c6}
    .layout-band-rooms{--layout-accent:#41896c}
    .layout-band-cards{--layout-accent:#9671bc}
    .layout-band>.toolbar{margin-block:0 10px}
    .layout-band>.tabs{margin:0}
    .layout-band-rooms>summary{font-weight:700;cursor:pointer;padding-block:4px}
    .layout-band .room-management h3{margin:0}
    .editor-actions,.editor-menu-items{display:flex;align-items:flex-start;flex-wrap:wrap;gap:8px}
    .layout-section-heading>.editor-actions{flex:1 1 100%}
    .editor-actions.room-management{display:flex!important}
    .editor-actions button,.editor-action-menu button,.editor-action-menu>summary{box-sizing:border-box;min-height:44px;line-height:1.25;padding:8px 12px;font-size:13px;white-space:normal}
    .editor-actions .editor-primary{min-height:50px;font-size:15px;font-weight:700}
    .editor-action-menu>summary{cursor:pointer;border-radius:8px;border:1px solid var(--divider-color,#bbb);padding-block:12px}
    .editor-action-menu>summary:focus-visible{outline:2px solid var(--primary-color,#168fc0);outline-offset:2px}
    .editor-menu-items{padding:8px 0}
    .editor-action-menu[open]{flex-basis:100%}
    .editor-card-actions{margin-top:12px;padding-top:12px;border-top:1px solid var(--divider-color,#bbb)}
    .room-summary>strong,.room-editor-side .editor-card-title{font-size:clamp(17px,2vw,21px);overflow-wrap:anywhere}
    @media(max-width:600px){.editor-actions .editor-primary{width:100%}.editor-action-menu{max-width:100%}}
    .rotapfel-update-info{display:flex;flex-wrap:wrap;gap:8px 20px;padding:10px 14px;border:1px solid var(--divider-color,#bbb);border-radius:10px;margin-block:12px}
    .rotapfel-update-info strong{margin-inline-start:5px;overflow-wrap:anywhere}
    .tabs{display:flex;gap:8px;flex-wrap:wrap;margin:22px 0}.tabs button.active{outline:2px solid var(--primary-text-color)}
    dialog{border:1px solid var(--divider-color);border-radius:14px;padding:24px;background:var(--card-background-color,#fff);color:var(--primary-text-color,#222);min-width:min(330px,80vw)}
    label{display:block;margin:12px 0}
    input[type="color"]{appearance:none;-webkit-appearance:none;display:inline-block;width:66px;height:42px;padding:3px;border-radius:8px;cursor:pointer;vertical-align:middle;background:transparent!important;color:inherit}
    input[type="color"]::-webkit-color-swatch-wrapper{padding:0}
    input[type="color"]::-webkit-color-swatch{border:1px solid var(--divider-color,#999);border-radius:5px}
    .color-row{display:flex;align-items:center;justify-content:space-between;gap:12px}
    .color-row .color-value{font:12px monospace;min-width:72px}
    input,select{display:block;width:100%;box-sizing:border-box;margin-top:6px;padding:10px;border-radius:8px;background:var(--primary-background-color,#fff);color:var(--primary-text-color,#222);border:1px solid var(--divider-color,#aaa)}

    :host{
      --fut06-page:var(--primary-background-color,#f3f5f8);
      --fut06-panel:var(--card-background-color,#fff);
      --fut06-ink:var(--primary-text-color,#172a38);
      --fut06-line:var(--divider-color,#dce4ea);
      --fut06-accent:var(--primary-color,#006e6a);
      --fut06-wash:color-mix(in srgb,var(--fut06-accent) 11%,var(--fut06-panel));
      --fut06-shadow:0 4px 14px #142d4015;
    }
    main,main.overview{box-sizing:border-box;width:min(100%,1500px);max-width:1500px;margin-inline:auto;color:var(--fut06-ink)}
    main h1{font-size:clamp(23px,2.4vw,32px);letter-spacing:-.025em;overflow-wrap:anywhere}
    main :is(button,input,select,summary):focus-visible,
    .rotapfel-position-overlay :is(button,input,select,summary):focus-visible,
    dialog :is(button,input,select,textarea):focus-visible{outline:2px solid var(--fut06-accent);outline-offset:3px}
    main button:not(.room-card-item){min-height:44px}
    main .top,main .dashboard-filters,main .layout-band,.room-editor-side{
      border:1px solid var(--fut06-line);background:var(--fut06-panel);border-radius:16px;box-shadow:var(--fut06-shadow);
    }
    main .top,main .dashboard-filters{padding:clamp(12px,2vw,20px)}
    main.overview .overview-controls{justify-content:flex-start;gap:8px;align-items:baseline}
    .overview-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
    .overview-actions button{max-width:100%;white-space:normal;overflow-wrap:anywhere}
    .overview-create{display:flex;justify-content:flex-end;margin-bottom:8px}
    #dashboard-backup-file[hidden]{display:none}
    #dashboard-list.grid .dashboard-thumbnail{max-height:180px}
    main .dashboard-summary{color:var(--secondary-text-color,#576c7b);gap:10px}
    #dashboard-list.grid{grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:16px;align-items:start}
    #dashboard-list article{min-width:0;background:var(--fut06-panel);border:1px solid var(--fut06-line);border-radius:16px;box-shadow:var(--fut06-shadow)}
    .dashboard-card-title{overflow-wrap:anywhere;margin-top:12px;font-size:18px}
    .dashboard-thumbnail{position:relative;display:grid;place-items:center;aspect-ratio:16/7;isolation:isolate;overflow:hidden;border-radius:11px;background:var(--fut06-wash);color:var(--fut06-accent);font-size:36px}
    .dashboard-thumbnail i{position:absolute;background:color-mix(in srgb,var(--fut06-accent) 23%,var(--fut06-panel));border:1px solid var(--fut06-line);border-radius:5px;box-sizing:border-box}
    #dashboard-list.dashboard-table article{grid-template-columns:78px minmax(0,1.3fr) minmax(0,.8fr) minmax(0,.7fr) minmax(0,2fr)}
    #dashboard-list.dashboard-table .dashboard-card-title{margin:0}
    .dashboard-more{min-width:0;width:100%;margin-top:4px}
    .dashboard-more summary,.room-editor-options>summary{cursor:pointer;min-height:44px;box-sizing:border-box;padding:11px 8px;color:var(--fut06-accent);font-weight:650}
    .dashboard-more-list{display:flex;flex-wrap:wrap;gap:7px;padding:8px;background:var(--fut06-page);border-radius:10px}
    .dashboard-more-list button{white-space:normal;overflow-wrap:anywhere}
    .dashboard-danger{width:100%;padding-top:8px;border-top:1px solid var(--fut06-line)}
    .dashboard-danger button{color:var(--error-color,#a4262c)}
    .dashboard-status{border-radius:999px}
    main .layout-band,.room-editor-side{padding:clamp(10px,1.5vw,16px)}
    .layout-band .tabs{gap:7px}
    .room-card-item{box-shadow:var(--fut06-shadow)}
    .room-editor-options>summary{margin-bottom:8px;border-bottom:1px solid var(--fut06-line)}
    .position-zoom{display:flex;gap:6px;align-items:center;margin:0}
    .position-zoom select{width:auto}
    .rotapfel-position-overlay .position-tools,.rotapfel-position-overlay .position-options-pane{background:var(--fut06-panel)}
    .rotapfel-position-overlay .position-section>summary{font-weight:650;color:var(--fut06-ink)}
    .editor-card-preview,.design-dialog,dialog{border-radius:16px;box-shadow:var(--fut06-shadow)}
    .editor-card-preview-stage{background:var(--fut06-page);border-radius:10px}
    @media(max-width:950px){
      #dashboard-list.dashboard-table article{grid-template-columns:64px minmax(0,1fr) minmax(0,1fr)}
      #dashboard-list.dashboard-table article .actions{grid-column:1/-1}
    }
    @media(max-width:600px){
      main .top,main .dashboard-filters{padding:10px}
      #dashboard-list.dashboard-table article{grid-template-columns:54px minmax(0,1fr)}
      #dashboard-list.dashboard-table article>p,#dashboard-list.dashboard-table article>div:has(.dashboard-status){grid-column:2}
      .dashboard-more-list button{flex:1 1 135px}
    }

    :host([data-manager-dark]){
      --fut06-page:#101a23;--fut06-panel:#1c2936;--fut06-ink:#edf5fa;
      --fut06-line:#344655;--fut06-accent:#72dfcb;
    }
    :host([data-manager-dark]) :is(main,.fut-navigation,.rotapfel-position-overlay,dialog,.design-dialog){
      color:var(--fut06-ink);color-scheme:dark;
    }
    :host([data-manager-dark]) :is(main,.rotapfel-position-overlay,dialog,.design-dialog){
      background:var(--fut06-page)!important;
    }
    :host([data-manager-dark]) :is(.editor-menu-items,.layout-control-group,.room-card-item,.room-editor-side,.design-dialog){
      background:var(--fut06-panel)!important;border-color:var(--fut06-line);
    }
    :host([data-manager-dark]) :is(main,.rotapfel-position-overlay,dialog,.design-dialog) :is(input:not([type=color]),textarea,select,button.secondary){
      background:var(--fut06-panel);color:var(--fut06-ink);border-color:var(--fut06-line);
    }
    :host([data-manager-dark]) .position-workspace:not(:has(.rotapfel-background)){
      background-color:var(--fut06-page);background-image:linear-gradient(#344655 1px,transparent 1px),linear-gradient(90deg,#344655 1px,transparent 1px);
    }
    .fut-visually-hidden{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
    .fut-navigation{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:9px clamp(12px,3vw,30px);background:var(--fut06-panel);border-bottom:1px solid var(--fut06-line)}
    .fut-navigation strong{font-size:20px;margin-right:8px}
    .fut-navigation button:not(:disabled){min-height:44px}
    main :is([data-action="layout"],#create,#save-layout,#position-editor){background:#006e6a;color:#fff}
    .fut-scopes{background:var(--fut06-panel);color:var(--fut06-ink)}
    .fut-navigation button[aria-current="page"],[data-fut-scope][aria-pressed="true"]{background:var(--fut06-wash);color:var(--fut06-accent)}
    .fut-navigation img{height:28px;width:28px;object-fit:contain}
    .fut-layout-top{background:none;border:0;box-shadow:none;padding:0}
    .fut-layout-title{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
    .fut-layout-title h1{margin:0}
    .layout-band-tabs:has(.fut-layout-grid),main:has(.fut-layout-grid) .layout-band-tabs{background:none;border:0;box-shadow:none;padding:0}
    .layout-section-heading{margin:0;align-items:center}
    .layout-section-heading>.tabs{flex:1 1 190px;margin:0}
    .layout-section-heading>.editor-actions{flex:0 1 auto;margin:0 0 0 auto;align-items:center}
    .fut-cards .room-card-list{grid-template-columns:repeat(auto-fit,minmax(min(185px,100%),1fr))}
    .fut-cards .room-editor-side .actions{display:grid;grid-template-columns:1fr}
    main :is([data-tab].active,#add-room,#add-card,#position-editor){background:#006e6a;color:#fff}

    .fut-editor-primary{display:flex;gap:8px;flex-wrap:wrap}
    main:has(.fut-layout-grid){max-width:1500px}
    .fut-layout-grid{display:grid;grid-template-columns:208px minmax(0,1fr);gap:16px;align-items:start}
    .fut-scopes{display:grid;gap:8px}
    .order-tools,.order-tab,.order-entry{display:flex;align-items:center;gap:4px;min-width:0}
    .order-tools{justify-content:center;flex-wrap:wrap}
    .order-entry{justify-content:space-between;flex-wrap:wrap;border-bottom:1px solid var(--fut06-line);padding:6px 0}
    .order-entry strong,.order-tab>button{overflow-wrap:anywhere;min-width:0;flex:1}
    .order-tab>.order-tools{flex-wrap:nowrap}
    .order-tab{max-width:100%}
    .tabs .order-tab{flex:none}
    .order-tools button.secondary,.order-tools input[type=number]{box-sizing:border-box;width:40px!important;min-height:40px!important;padding:4px!important;margin:0}
    .order-tools input[type=number]{width:64px!important}
    .fut-cards .room-card-item:has(.order-tools){height:222px;grid-template-rows:32px 100px 18px 44px}
    .order-box{padding:8px;border:1px solid var(--fut06-line);border-radius:12px;margin:8px 0}
    :host([data-manager-dark]) :is(button,.editor-action-menu>summary,.dashboard-more>summary):not(.card-preview *,.position-workspace *,.editor-card-preview-stage *){
      background:#225f61!important;color:#fff!important;box-shadow:inset 0 0 0 1px #91b6bf!important;
    }
    :host([data-manager-dark]) button.secondary:not(.card-preview *,.position-workspace *,.editor-card-preview-stage *){background:#263b50!important;color:#f5fbff!important}
    :host([data-manager-dark]) :is(button.active,button[aria-pressed=true],button[data-active=true]):not(.card-preview *,.position-workspace *,.editor-card-preview-stage *){background:#12675d!important;box-shadow:inset 0 0 0 2px #79efd7!important}
    .feedback-dialog{box-sizing:border-box;max-width:min(94vw,760px);max-height:90dvh;overflow:auto;overflow-wrap:anywhere}
    .feedback-dialog fieldset,.feedback-dialog legend,.feedback-dialog select,.feedback-dialog textarea,.design-dialog .design-choice button{box-sizing:border-box;min-width:0;max-width:100%;white-space:normal}
    .feedback-dialog .actions{display:flex;flex-wrap:wrap}
    #d-transfer-hint,.feedback-dialog p{white-space:pre-line;overflow-wrap:anywhere}
    .feedback-dialog [hidden]{display:none!important}
    .feedback-dialog details{margin:8px 0}
    .feedback-dialog summary{cursor:pointer;white-space:normal}
    .bug-tabs{display:flex;flex-wrap:wrap;gap:6px;margin:12px 0}
    .bug-dialog .bug-tabs button[aria-pressed=true]{color:var(--rw-blue);border-color:currentColor;background:var(--rw-soft)}
    .feedback-dialog .check-picture{overflow:auto;max-height:62dvh;max-width:100%;contain:inline-size}
    .feedback-dialog .check-picture img{display:block;width:100%;height:auto}
    .feedback-dialog .check-picture.large img{width:max(155%,800px);max-width:none}
    .feedback-dialog textarea{display:block;width:100%}
    .feedback-dialog legend{font-weight:bold;padding-inline:5px}
    .feedback-dialog fieldset{margin-block:12px}
    dialog.rw-dialog.bug-dialog{width:calc(100% - 20px);max-width:calc(100% - 20px)!important;container:bug / inline-size}
    .bug-columns{display:grid;grid-template-columns:1.09fr 1fr 1fr;gap:24px}
    .bug-columns section{min-width:0;max-height:calc(var(--rw-layer-height,100dvh) * .55);overflow:auto;padding:6px;scroll-padding:8px}
    .bug-columns h3{margin:0 0 12px;color:var(--rw-blue)}
    .bug-columns section:nth-child(2) h3{color:var(--rw-red)}
    .bug-columns section:last-child{background:var(--rw-last);padding:14px;border-radius:12px}
    .bug-columns section:last-child h3{color:var(--rw-green)}
    .bug-columns label{display:grid;grid-template-columns:minmax(0,1fr);gap:6px;margin-block:10px}
    .bug-columns :is(select,input,textarea){width:100%;min-width:0;box-sizing:border-box}
    .bug-dialog pre{white-space:pre-wrap;overflow-wrap:anywhere;font:inherit}
    #session-controls{padding:10px;border:1px solid var(--rw-line);border-radius:12px;background:var(--rw-panel);overflow-wrap:anywhere}
    #session-controls label{display:flex;align-items:flex-start}
    #session-controls input{width:auto;flex:none}
    #session-log{max-height:12em;overflow:auto;background:var(--rw-soft);padding:8px;font:13px/1.5 monospace}
    .bug-dialog form>.actions{max-height:calc(var(--rw-layer-height,100dvh) * .24);overflow:auto}
    @container bug (width < 870px){.bug-columns{grid-template-columns:minmax(0,1fr)}.bug-columns section{max-height:none;overflow:visible}.bug-dialog form>.actions:last-child{position:static;max-height:none}}
    .feedback-dialog .actions>button{max-width:100%;white-space:normal;overflow-wrap:anywhere}
    :host([data-manager-dark]) :is(.feedback-dialog,.design-choice) button:disabled{opacity:1;color:#d4dce4!important;background:#344351!important;border:1px dashed #9cb1c0!important}
    :host([data-manager-dark]) button:enabled:hover:not(.card-preview *,.position-workspace *,.editor-card-preview-stage *){filter:brightness(1.3)}
    :host([data-manager-dark]) button:disabled:not(.card-preview *,.position-workspace *,.editor-card-preview-stage *){opacity:.65;color:#d1dce4!important;background:#222e38!important;box-shadow:inset 0 0 0 1px #86939e!important}
    :host([data-manager-dark]) :is(button,summary,select,input,textarea):focus-visible{outline:3px solid #ffd56b!important;outline-offset:2px}
    :host([data-manager-dark]) :is(.dashboard-summary>span,.manager-popup .actions,.overview-actions,.position-selection-sticky,.dashboard-more-list,.dashboard-filters,.dashboard-summary,.dashboard-card-title,article,.editor-menu-items,.order-box,.editor-card-preview,dialog fieldset,dialog section,.design-dialog fieldset,.manager-popup>div):not(.position-workspace *,.editor-card-preview-stage *,.card-preview *){
      background:#1c2936!important;color:#edf5fa!important;border-color:#7893aa!important;
    }
    :host([data-manager-dark]) :is(.manager-popup,dialog,.design-dialog,.overview,.layout-control-panel,.room-editor,.position-options-pane) :is(.muted,label,legend,summary,small,h2,h3,h4,p,.entity-label):not(.card-preview *,.editor-card-preview-stage *){color:#d7e7f2!important}
    :host([data-manager-dark]) :is(.manager-popup,dialog,.design-dialog,main,.position-options-pane) :is(input:not([type=color]),textarea,select,option):not(.card-preview *,.editor-card-preview-stage *,.position-workspace *){color-scheme:dark;background:#142332!important;color:#f4faff!important;border-color:#809eb3!important}
    :host([data-manager-dark]) :is(dialog,.manager-popup,.design-dialog) :is(input,textarea)::placeholder{color:#b4c8d6}

    .fut-scopes .layout-control-panel{display:grid;grid-template-columns:minmax(0,1fr);margin:0}
    .fut-scopes :is(button,summary){width:100%;overflow-wrap:anywhere}
    .fut-cards,.fut-cards .room-editor>div{min-width:0}
    .fut-cards .room-editor{grid-template-columns:minmax(0,1fr) 294px;gap:16px;margin:0;padding:0;border:0;box-shadow:none;background:none}
    .fut-cards .room-summary{display:none}
    .fut-cards .room-collapsible{border:0;background:none;margin:0}
    .fut-cards .room-management{margin:0 0 10px}
    @media(max-width:767px){.rotapfel-position-overlay .position-tools button#close{order:1!important;flex:0 0 auto!important;min-height:42px!important}}
    main .fut-scopes{padding:0 14px 14px;margin:0}
    .fut-scopes h3,.fut-cards .room-sort-bar,.fut-cards .room-editor-options>summary{margin:0;min-height:44px;display:flex;align-items:center;font-size:15px}
    .fut-cards .room-editor>.room-editor-side{padding:0 12px 12px;align-self:start;top:0}
    .fut-cards .room-sort-bar{margin:0 0 6px}
    .fut-cards .room-card-item .card-preview{width:50%;height:44px!important;min-height:38px!important;margin-inline:auto;overflow:hidden}
    .fut-cards .room-card-item{padding:8px;align-self:start}
    .fut-cards .room-card-list{align-items:start}
    .area-frame-options :is(.area-frame-draft,.area-frame-existing){min-width:0;margin:0 0 10px;padding:8px;border:1px solid var(--fut06-line);border-radius:8px}
    :host([data-manager-dark]){
      --fut06-page:#202e3a;--fut06-panel:#344758;--fut06-ink:#f2f7fb;--fut06-line:#6b8191;
    }
    :host([data-manager-dark]) :is(.position-tools,.position-options-pane,.position-mobile-drawer,.position-section,.area-frame-options){
      color:var(--fut06-ink);background-color:var(--fut06-panel);
    }
    :host([data-manager-dark]) :is(.fut-layout-grid,.rotapfel-position-overlay) :is(.muted,label,summary,.room-card-meta,#multi-count,#selection-summary){
      color:var(--fut06-ink);
    }
    :host([data-manager-dark]) .rotapfel-position-overlay :is(button,input:not([type=color]),select){
      background-color:#41596b;color:#f2f7fb;border-color:var(--fut06-line);
    }
    :host([data-manager-dark]) :is([data-fut-scope][aria-pressed="true"],button[data-active="true"]){
      background:#2b5b62;color:#e8fffc;
    }
    .fut-cards .room-editor>div:first-child{padding:0 12px 12px;border:1px solid var(--fut06-line);border-radius:12px;background:var(--fut06-panel);box-shadow:var(--fut06-shadow)}
    .fut-cards .room-card-item{box-sizing:border-box;height:174px;display:grid;grid-template-rows:32px 100px 18px;gap:3px}
    .fut-cards .room-card-item:has(.external-card-preview):not(:has(.order-tools)){height:174px;display:grid}
    .fut-cards .room-card-head{min-width:0;min-height:0;overflow:hidden}
    .fut-cards .room-card-head>span{display:block;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
    .fut-cards .room-card-item .room-card-head strong{white-space:nowrap}
    .room-card-thumbnail{display:grid;place-items:center;min-width:0;overflow:hidden}
    .fut-cards .room-card-thumbnail .card-preview{margin:0}
    .fut-cards .room-card-thumbnail .external-card-preview{min-width:0;max-width:100%;margin:0}
    .fut-cards .room-card-item .room-card-meta{margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}

    .area-frame-existing[hidden],#idle-fields[hidden]{display:none!important}
    .batch-actions{display:flex;flex-wrap:wrap;gap:4px;margin:6px 0}
    .batch-actions button{font-size:.87em;padding:6px}
    .embedded-controls,dialog{
      --field-bg:#fff;--field-fg:#17212b;--field-help:#405469;--field-edge:#667889;
      --field-accent:#00658a;--field-error:#b00020;
      --field-hover:#edf2f7;--field-selected:#dceef6;--field-muted:#526479;color-scheme:light
    }
    :host([data-manager-dark]) :is(.embedded-controls,dialog){
      --field-bg:#192936;--field-fg:#f3f8fc;--field-help:#c4d6e5;--field-edge:#92adbf;
      --field-accent:#72deff;--field-error:#ffabab;
      --field-hover:#263c4d;--field-selected:#304b60;--field-muted:#9fb6c8;color-scheme:dark
    }
    .embedded-controls{
      display:block;min-width:0;color:var(--field-fg);background:var(--field-bg);
      --primary-text-color:var(--field-fg);--secondary-text-color:var(--field-help);
      --primary-color:var(--field-accent);--error-color:var(--field-error);--divider-color:var(--field-edge);
      --card-background-color:var(--field-bg);--primary-background-color:var(--field-bg);
      --secondary-background-color:var(--field-bg);--input-fill-color:var(--field-bg);
      --input-ink-color:var(--field-fg);--input-label-ink-color:var(--field-help);
      --input-idle-line-color:var(--field-edge);--input-hover-line-color:var(--field-accent);
      --mdc-theme-surface:var(--field-bg);--mdc-theme-on-surface:var(--field-fg);
      --mdc-theme-primary:var(--field-accent);--mdc-text-field-fill-color:var(--field-bg);
      --mdc-text-field-ink-color:var(--field-fg);--mdc-text-field-label-ink-color:var(--field-help);
      --ha-color-text-primary:var(--field-fg);--ha-color-text-secondary:var(--field-help);
      --ha-color-on-surface-normal:var(--field-fg);--ha-color-on-surface-quiet:var(--field-help);
      --ha-color-surface-default:var(--field-bg);--ha-color-surface-raised:var(--field-bg);
      --ha-color-fill-neutral-quiet-resting:var(--field-bg);
      --ha-color-fill-neutral-quiet-hover:var(--field-hover);
      --ha-color-fill-neutral-quiet-active:var(--field-selected);
      --ha-color-fill-neutral-normal-hover:var(--field-hover);
      --ha-color-fill-neutral-normal-active:var(--field-selected);
      --ha-color-fill-primary-quiet-resting:var(--field-selected);
      --ha-color-fill-primary-quiet-hover:var(--field-selected);
      --ha-color-on-primary-quiet:var(--field-fg);
      --ha-color-on-neutral-normal:var(--field-fg);--ha-color-on-neutral-quiet:var(--field-help);
      --ha-color-text-disabled:var(--field-muted);--disabled-text-color:var(--field-muted);
      --ha-list-item-active-background:var(--field-selected);
      --ha-combo-box-item-start-color:var(--field-help);--ha-combo-box-item-end-color:var(--field-help);
      --wa-color-neutral-fill-normal:var(--field-selected);--wa-color-neutral-on-normal:var(--field-fg);
      --wa-color-surface-raised:var(--field-bg);--wa-color-text-link:var(--field-accent);
      --mdc-select-label-ink-color:var(--field-help);--mdc-select-ink-color:var(--field-fg);
      --mdc-select-fill-color:var(--field-bg);--mdc-theme-text-primary-on-background:var(--field-fg);
      --mdc-theme-text-secondary-on-background:var(--field-help);--ha-color-text-normal:var(--field-fg);
      --wa-color-neutral-fill-quiet:var(--field-hover);--wa-color-neutral-on-quiet:var(--field-help);
      --wa-color-brand-fill-quiet:var(--field-selected);--wa-color-brand-on-quiet:var(--field-fg);
      --code-editor-background-color:var(--field-bg);--code-editor-gutter-color:var(--field-help);
      --ha-color-border-neutral-normal:var(--field-edge);--ha-color-border-neutral-quiet:var(--field-edge);
      --ha-color-form-background:var(--field-bg);--ha-color-form-background-hover:var(--field-hover);--ha-color-form-background-disabled:var(--field-bg);
      --ha-color-border-neutral-loud:var(--field-edge);--wa-color-surface-default:var(--field-bg);
      --wa-form-control-label-color:var(--field-fg);--wa-form-control-value-color:var(--field-fg);--wa-form-control-hint-color:var(--field-help);
      --wa-form-control-background-color:var(--field-bg);--wa-form-control-border-color:var(--field-edge);--wa-form-control-activated-color:var(--field-accent);
      --wa-form-control-placeholder-color:var(--field-help);--wa-color-text-normal:var(--field-fg);--wa-color-text-quiet:var(--field-help);
      --ha-color-focus:var(--field-accent);--ha-color-text-danger:var(--field-error)
    }
    dialog :is(input:not([type=color]),textarea,select):not(.editor-card-preview-stage *){
      border-color:var(--field-edge)!important;accent-color:var(--field-accent)
    }
    dialog [role=alert]:not(.editor-card-preview-stage *){color:var(--field-error)}
    dialog>.actions{background:var(--field-bg)!important;color:var(--field-fg)}
    .rotapfel-position-overlay [data-resize-status]:empty{display:none}
    ${rotapfelWindowCss}
    [inert] button{pointer-events:none!important}
    .rw-layout{--card-background-color:var(--rw-panel);--fut06-wash:color-mix(in srgb,var(--rw-blue) 10%,var(--rw-panel))}
    .rw-layout .rw-pane>h2{z-index:5}
    .rw-layout .rw-pane>h2,.rw-layout .rw-pane>h2 .rw-icon{color:var(--rw-tone)}
    .rw-layout .rw-pane label{font-size:13px;font-weight:590;min-width:0;max-width:100%}
    .rw-layout .rw-pane input[type=checkbox]{display:inline-block;width:19px;min-height:19px;height:19px;vertical-align:middle;accent-color:var(--rw-blue);margin:0 6px 0 0}
    .rw-layout .rw-pane :is(.toolbar,.tabs,.editor-actions,.editor-menu-items,.room-sort-bar,.room-preview-picker){min-width:0;max-width:100%;flex-wrap:wrap;gap:8px}
    .rw-layout .rw-pane :is(.editor-action-menu,.editor-actions>*,.order-tab,.room-preview-picker,.layout-control-group,.layout-control-content,.room-preview-controls>*){min-width:0;max-width:100%}
    .rw-layout .rw-pane :is(.layout-band,.room-editor-side,.room-editor>div:first-child){margin:0;padding:0;border:0;box-shadow:none;background:transparent}
    .rw-layout .layout-control-panel,.rw-layout .layout-control-content,.rw-layout .tabs{display:grid;grid-template-columns:minmax(0,1fr);gap:10px;margin:12px 0}
    /* Size the single column at its final pane width, without intrinsic grid row sizing on room changes. */
    .rw-layout .fut-scopes{display:block;margin:12px 0}
    .rw-layout .fut-scopes>button{display:block;box-sizing:border-box;margin:10px 0 0;height:auto}
    .rw-layout .fut-scopes h3{margin:0;min-height:28px}
    .rw-layout .layout-control-group,.rw-layout .rw-batch,.rw-layout .rw-link,.rw-layout .room-editor-options{border:0;border-top:1px solid var(--rw-line);border-radius:0;padding:8px 0;margin-top:12px;background:transparent;box-shadow:none}
    .rw-layout :is(.layout-control-group,.rw-batch,.rw-link,.room-editor-options)>summary{display:list-item;padding:12px 2px;cursor:pointer;font-size:15px;color:var(--rw-tone);min-height:44px}
    .rw-layout .order-tab>button{text-align:start;white-space:normal;overflow-wrap:anywhere}
    .rw-layout .order-tab>.order-tools{flex:none}
    .rw-layout .order-tools button.secondary{width:44px!important;min-height:44px!important}
    .rw-layout .rw-pane :is([data-tab].active,[data-fut-scope][aria-pressed=true]){background:var(--fut06-wash)!important;color:var(--rw-blue)!important;border-color:var(--rw-blue);box-shadow:inset 3px 0 var(--rw-blue)!important;outline:0}
    .rw-layout .rw-pane :is([data-tab].active,[data-fut-scope][aria-pressed=true]):focus-visible{outline:3px solid var(--rw-focus)}
    .rw-layout .rw-pane :is(#add-tab,#add-room,#add-tab-card){background:var(--rw-soft);color:var(--rw-blue);border:1px solid var(--rw-line)}
    .rw-layout:not([data-compact]) #fut-position{display:none}
    .rw-layout #fut-position{width:100%;margin-bottom:12px}
    .rw-layout .rw-pane :is(#position-editor,#fut-position){line-height:1.35;overflow-wrap:break-word}
    .rw-layout .rw-pane :is(#position-editor,#fut-position,[data-room-action=add-type],[data-side-action=custom]),.rw-layout .rw-foot #save-layout{background:var(--rw-primary);color:white;border-color:var(--rw-primary)}
    .rw-layout .rw-pane .layout-action-danger{color:var(--rw-red)}
    .rw-layout .rw-pane .room-editor{display:block;min-width:0}
    .rw-layout .rw-pane .room-collapsible{overflow:visible}
    .rw-layout .room-sort-bar{display:flex;justify-content:space-between;margin-bottom:12px}
    .rw-layout .room-sort-bar select{width:auto;margin:0}
    .rw-layout .room-card-list{grid-template-columns:repeat(auto-fit,minmax(min(100%,185px),1fr));gap:12px;margin:12px 0}
    .rw-layout .room-card-item.selected{border-color:var(--rw-red);box-shadow:0 0 0 2px color-mix(in srgb,var(--rw-red) 16%,transparent)}
    .rw-layout .room-card-item:focus-visible{outline-offset:1px}
    .rw-layout .room-card-item:has(.order-tools){height:auto;min-height:222px;grid-template-rows:32px 100px 18px auto}
    .rw-layout .room-editor-side{position:static}
    .rw-layout .room-editor-side .editor-actions button{flex:1 1 124px;font-size:13px}
    .rw-layout .batch-actions button{font-size:13px;flex:1 1 110px}
    .rw-layout .room-preview-picker select{min-width:0;flex:1 1 130px}
    .rw-layout .room-preview-controls{gap:6px;margin:10px 0}
    .rw-layout .preview-zoom-controls select{flex:1 1 145px;margin:0;min-width:0}
    .rw-layout .rw-preview-actions{display:flex;gap:8px;flex-wrap:wrap;margin:14px 0}
    .rw-layout .rw-preview-actions button{flex:1 1 125px}
    .rw-layout .rw-stage,.rw-profile-stage,.rw-window .dashboard-thumbnail{background-color:var(--rw-soft);background-image:radial-gradient(color-mix(in srgb,var(--rw-muted) 35%,transparent) .8px,transparent 1px);background-size:13px 13px;border:1px solid var(--rw-line);border-radius:12px}
    .rw-layout .rw-stage{padding:10px;overflow:hidden;min-width:0}
    .rw-layout .rw-stage .preview-viewport{margin:8px 0;isolation:isolate}
    .rw-layout .rw-stage .canvas-preview:not(.room-test-mode){background-image:radial-gradient(#bacad3 1px,transparent 1.5px);background-size:16px 16px!important}
    .rw-layout .preview-zoom-hint,.rw-layout .canvas-meta{color:var(--rw-muted);opacity:1;font-size:13px}
    .rw-layout[data-expanded] .rw-body{grid-template-columns:minmax(0,1fr)}
    .rw-layout[data-expanded] :is(.rw-tabs,.rw-pane:not(:last-child),.room-editor-side){display:none!important}
    .rw-layout[data-expanded] .rw-pane:last-child{border:0}
    .rw-layout[data-expanded] #fut-room-preview{max-width:1200px;margin:auto}
    .rw-layout[data-expanded] .rw-preview-actions{position:sticky;bottom:0;background:var(--rw-last);padding:8px 0;z-index:3}
    /* A pending native insertion still needs its unscaled measuring surface. */
    .rw-layout[data-compact] .rw-pane:last-child[hidden]{display:block!important;position:absolute;inset:0;visibility:hidden;pointer-events:none;overflow:hidden}
    .rw-layout .rw-status strong{color:var(--rw-green)}
    .rw-layout .rw-status .rw-dirty{color:var(--rw-red)}
    .rw-layout .rw-foot-actions button{flex:0 1 auto}
    @container(max-width:440px){.rw-layout .rw-foot{flex-wrap:wrap}.rw-layout .rw-foot-actions{max-width:100%;width:100%;gap:5px}.rw-layout .rw-foot-actions button{flex:1;min-width:0}.rw-layout .rw-status{max-height:2.9em}}
    :is(.manager-popup,#rotapfel-close-dialog,.rotapfel-position-overlay){position:absolute!important;inset:0!important;height:var(--rw-layer-height,100%)!important;max-height:100%!important;box-sizing:border-box;overflow:hidden;min-width:0;min-height:0}
    :is(.manager-popup,#rotapfel-close-dialog){grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr);padding:clamp(6px,1.4vw,16px)!important;background:#10293e66!important}
    :is(.manager-popup,#rotapfel-close-dialog)>div{box-sizing:border-box;max-width:100%!important;min-width:0;max-height:100%!important}
    #rotapfel-close-dialog>div{overflow:auto}
    dialog.rw-dialog{position:absolute;inset:0;z-index:10001;margin:auto;box-sizing:border-box;min-width:min(360px,calc(100% - 20px))!important;max-width:min(960px,calc(100% - 20px))!important;max-height:calc(min(100%,var(--rw-layer-height,100%)) - 20px)!important;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;scroll-padding:16px 12px 90px;box-shadow:0 12px 50px #192d3e32,0 0 0 100vmax #10293e66!important}
    dialog.rw-dialog:not([open]){display:none!important}
    dialog.rw-dialog,.manager-popup>div:not(.design-dialog):not(:has(.editor-card-preview)),#rotapfel-close-dialog>div{
      --primary-text-color:var(--rw-ink);--secondary-text-color:var(--rw-muted);--primary-background-color:var(--rw-panel);--secondary-background-color:var(--rw-soft);--card-background-color:var(--rw-panel);--divider-color:var(--rw-line);--primary-color:var(--rw-blue);
      background:var(--rw-panel)!important;color:var(--rw-ink)!important;border:1px solid var(--rw-line)!important;border-radius:20px!important;padding:clamp(14px,2vw,24px)!important;font:15px/1.45 system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;overflow-wrap:anywhere}
    :host([data-manager-dark]) dialog.rw-dialog{background:var(--rw-panel)!important;color-scheme:dark}
    :is(.rw-dialog,.manager-popup,#rotapfel-close-dialog) .rw-dialog-heading{margin:0 0 18px;padding-bottom:14px;border-bottom:1px solid var(--rw-line);font-size:clamp(20px,2vw,26px);font-weight:680;line-height:1.2;letter-spacing:-.6px;overflow-wrap:anywhere}
    .rw-dialog-heading::before{content:'Rotapfel Dashboard Manager';display:block;color:var(--rw-muted);font-size:11px;letter-spacing:1.45px;text-transform:uppercase;margin-bottom:6px}
    .rw-dialog :is(form,fieldset,legend,label,section,select,textarea),.manager-popup :is(label,select){min-width:0;max-width:100%;box-sizing:border-box}
    .rw-dialog :is(input:not([type=checkbox],[type=radio],[type=color],[type=range]),select,textarea):not(.editor-card-preview-stage *),.manager-popup :is(#width,#height,#columns,#gap,#mode,#allow-search){min-height:44px;font:inherit;border-radius:8px;max-width:100%}
    .rw-dialog :is(label,legend){font-size:14px;font-weight:570}
    .rw-dialog summary{min-height:40px;padding-block:8px;cursor:pointer;color:var(--rw-blue)}
    .rw-dialog :is(button,input,select,textarea,summary):focus-visible,.manager-popup :is(button,input,select,summary):focus-visible{outline:3px solid var(--rw-focus);outline-offset:2px}
    .rw-dialog button:not(.editor-card-preview-stage *),#rotapfel-close-dialog button,.manager-popup .actions button{min-height:44px;min-width:0;max-width:100%;white-space:normal;overflow-wrap:anywhere;font:600 14px/1.3 system-ui;border:1px solid var(--rw-line);border-radius:9px}
    .rw-dialog button.secondary,.rw-dialog button[value=cancel],.rw-dialog :is(#lt-close,#lt-delete){background:var(--rw-panel);color:var(--rw-ink)}
    .rw-dialog :is(form>.actions:last-child,form>.actions:has([data-apply]),.actions:has(#save),div:has(>#lt-save),div:has(>#rh-close)),.manager-popup .actions:has(>#apply),.manager-popup .actions:has(>#resource-save){position:sticky;bottom:-1px;z-index:3;justify-content:flex-end;gap:8px;padding:12px 0;margin-top:16px;border-top:1px solid var(--rw-line);background:var(--rw-panel)!important}
    .rw-dialog .actions :is(button.secondary,button[value=cancel]){order:-1}
    :is(dialog.rw-dialog,.manager-popup,#rotapfel-close-dialog) :is(#save,#apply,#resource-save,#close-save,#lt-save,#rh-create,#rh-restore,#insertion-apply,#lovelace-import-commit,button[type=submit]:not(.secondary),button[value=publish],button[value=apply],button[value=update]){background:var(--rw-primary)!important;color:#fff!important;border-color:var(--rw-primary)!important}
    dialog.card-workspace{position:absolute;inset:0;z-index:9999;box-sizing:border-box;margin:0;padding:0;border:0;width:100%;max-width:100%;height:var(--rw-layer-height,100%);max-height:100%;min-width:0;overflow:hidden;background:var(--rw-page)}
    .card-workspace>.rw-bounds{height:100%!important}
    .rw-card .rw-pane>h2{color:var(--rw-tone);z-index:3}
    .rw-card :is(.card-source,.card-settings,#d-preview){min-width:0;display:grid;grid-template-columns:minmax(0,1fr);align-content:start;gap:14px}
    .rw-card .embedded-controls{display:block;max-width:100%;min-width:0}
    .rw-card :is(label,summary):not(.embedded-controls *,.editor-card-preview-stage *){font-size:14px;font-weight:600;white-space:normal;overflow-wrap:anywhere}
    .rw-card summary:not(.embedded-controls *,.editor-card-preview-stage *){cursor:pointer;color:var(--rw-tone);padding-block:10px;min-height:44px}
    .rw-card details:not(.embedded-controls *,.editor-card-preview-stage *){border-top:1px solid var(--rw-line)}
    .rw-card :is(input,textarea,select):not(.embedded-controls *,.editor-card-preview-stage *){max-width:100%;min-width:0;background:var(--rw-panel);color:var(--rw-ink);border-color:var(--rw-line);accent-color:var(--rw-tone)}
    .rw-card :is(textarea,select,input:not([type=color],[type=checkbox])):not(.embedded-controls *,.editor-card-preview-stage *){width:100%}
    .rw-card textarea:focus-visible{outline:3px solid var(--rw-focus);outline-offset:2px}
    .rw-card .editor-card-preview{padding:0 0 12px;border:0;box-shadow:none;background:transparent}
    .rw-card .editor-card-preview-stage{padding-block:18px;min-height:150px;display:grid;place-items:center;grid-template-columns:minmax(0,1fr);border-radius:12px;background:radial-gradient(var(--rw-line) 1.3px,transparent 1.5px) 0 0/14px 14px var(--rw-soft)}
    .rw-card .editor-card-preview-stage>div{width:100%;min-width:0}
    .rw-card .editor-card-preview-surface{margin-inline:auto}
    .rw-card [data-conflict]:not(:empty),.rw-card .rw-status [role=alert]{color:var(--rw-red);margin:0}
    .rw-card .rw-pane .actions{display:flex;flex-wrap:wrap;gap:8px}
    .rw-card .rw-foot-actions{max-width:100%;flex-wrap:nowrap}
    @container(max-width:540px){.rw-card .rw-foot{flex-wrap:wrap}.rw-card .rw-foot-actions{width:100%}.rw-card .rw-foot-actions button{flex:1}.rw-card .rw-status{max-height:3em}}
    dialog.rw-dashboard{width:100%;container-type:inline-size}
    .rw-dashboard .rw-profile-grid{display:grid;grid-template-columns:minmax(0,1.09fr) repeat(2,minmax(0,1fr));gap:24px;align-items:start}
    .rw-dashboard .rw-profile-grid>label{margin:0;padding-top:10px;color:var(--rw-blue)}
    .rw-dashboard .rw-profile-grid>label+label{color:var(--rw-red)}
    .rw-dashboard .rw-profile-stage{display:grid;place-items:center;gap:10px;padding:16px;min-width:0;color:var(--rw-green)}
    .rw-profile-stage output{display:grid;place-items:center;max-width:100%;width:170px;aspect-ratio:16/10;padding:10px;box-sizing:border-box;background:var(--rw-panel);border:4px solid var(--rw-muted);border-radius:13px;color:var(--rw-ink);overflow-wrap:anywhere;text-align:center}
    .rw-profile-stage[data-portrait] output{width:90px;aspect-ratio:9/16}
    @container(max-width:690px){.rw-dashboard .rw-profile-grid{grid-template-columns:minmax(0,1fr);gap:10px}.rw-dashboard .rw-profile-stage{padding:10px}.rw-profile-stage output{width:120px}.rw-profile-stage[data-portrait] output{width:70px}}
    .rotapfel-position-overlay{container:rw-position / inline-size;--fut06-panel:var(--rw-panel);--fut06-ink:var(--rw-ink);--fut06-line:var(--rw-line);--fut06-accent:var(--rw-blue);--card-background-color:var(--rw-panel);--primary-background-color:var(--rw-panel);--primary-text-color:var(--rw-ink);--secondary-background-color:var(--rw-soft);--divider-color:var(--rw-line);--primary-color:var(--rw-blue);background:var(--rw-panel)!important;color:var(--rw-ink)!important;border:1px solid var(--rw-line);border-radius:20px;box-shadow:0 12px 50px #192d3e18;font:15px/1.4 system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
    .rotapfel-position-overlay .position-tools{max-height:28%;overflow:auto;overscroll-behavior:contain}
    .rotapfel-position-overlay .position-tools>strong{font-size:19px;letter-spacing:-.4px;overflow-wrap:anywhere}
    .rotapfel-position-overlay .position-tools>strong::before{content:'Rotapfel';display:block;text-transform:uppercase;letter-spacing:1.4px;color:var(--rw-muted);font-size:10px}
    .rotapfel-position-overlay .position-tools>strong .rw-apple{float:left;width:30px;height:34px;margin-right:10px}
    .rotapfel-position-overlay .rw-foot{padding:10px 18px;display:flex;flex:none;gap:10px;justify-content:space-between;align-items:center;background:var(--rw-panel);color:var(--rw-muted);font-size:13px;border-top:1px solid var(--rw-line);max-height:23%;overflow:auto}
    .rotapfel-position-overlay .rw-foot #close{min-height:44px;background:var(--rw-primary)!important;color:white!important;white-space:normal;max-width:100%;min-width:0;box-sizing:border-box;overflow-wrap:anywhere;font:600 14px/1.25 system-ui}
    .rotapfel-position-overlay .rw-foot #multi-count{min-width:0;max-width:100%;white-space:normal;overflow-wrap:anywhere;font:600 15px/1.4 system-ui;color:var(--rw-ink)}
    @container rw-position (width >= 1000px){.rotapfel-position-overlay .rw-foot #multi-count{order:-1}}
    @container rw-position (width < 1000px){
      .rotapfel-position-overlay .rw-foot{flex-wrap:wrap;justify-content:flex-start;gap:6px 12px;max-height:none}
    }
    .rotapfel-position-overlay :is(.position-tools,.position-options-pane,.position-mobile-drawer){overflow-wrap:anywhere}
    .rotapfel-position-overlay :is(.position-tools,.position-options-pane,.position-mobile-drawer) :is(select,input,button){min-width:0;max-width:100%;box-sizing:border-box}
    .rotapfel-position-overlay :is(.position-tools,.position-options-pane,.position-mobile-drawer) button.secondary{border:1px solid var(--rw-line);border-radius:9px;background:var(--rw-panel);color:var(--rw-ink)}
    .rotapfel-position-overlay .position-options-pane .position-section{border-color:var(--rw-line);border-radius:12px}
    .rotapfel-position-overlay .position-options-pane .position-section>summary{color:var(--rw-red)}
    .rotapfel-position-overlay .position-options-pane #apply-pos{background:var(--rw-primary)!important;color:white!important}
    .rotapfel-position-overlay .position-editor-body .position-canvas-pane{background:var(--rw-page)}
    .rotapfel-position-overlay:not(.position-test-active) .position-workspace:not(:has(.rotapfel-background)){background-color:var(--rw-last);background-image:radial-gradient(color-mix(in srgb,var(--rw-muted) 40%,transparent) 1px,transparent 1.3px);background-size:16px 16px!important}
    .rotapfel-position-overlay .position-mobile-drawer{max-width:100%}
    @container rw-position (width < 768px){.rotapfel-position-overlay .rw-foot{padding:6px 10px}.rotapfel-position-overlay .position-tools>strong::before,.rotapfel-position-overlay .position-tools .rw-apple{display:none}}
    </style>${d?this.renderLayoutWindow(d):this.renderOverviewWindow({
    options:`<div class="overview-controls"><span class="muted">Frontend ${ROTAPFEL_FRONTEND_VERSION}${ROTAPFEL_FRONTEND_CHANNEL==='alpha'?' · Alpha '+ROTAPFEL_FRONTEND_ALPHA:''}</span><label>${this.t('Sprache','Language')}<select id="rotapfel-language">
      <option value="auto">${this.t('Automatisch','Automatic')}</option><option value="de">${this.t("Deutsch","German")}</option><option value="en">English</option>
    </select></label><div class="overview-actions"><button class="secondary" id="frontend-reload" title="${this.t("Browseransicht aktualisieren (Frontend-Datei ohne HA-Neustart laden)","Reload the frontend without restarting Home Assistant")}">${this.t("↻ Frontend neu laden","↻ Reload frontend")}</button><button class="secondary" id="resource-manager">${this.t("Custom-Card-Ressourcen","Custom card resources")}</button>${this.feedbackKind()? `<button class="secondary" id="project-feedback">${this.feedbackKind()==='checklist'?this.t("Änderungen testen","Test changes"):this.t("Fehler melden","Report a bug")}</button>`:''}<button class="secondary" id="backup-project">${this.t("Projekt sichern","Back up project")}</button><button class="secondary" id="import-lovelace">${this.t("HA-Dashboard importieren","Import HA dashboard")}</button><button class="secondary" id="import-dashboard-backup">${this.t("Rotapfel-Sicherung importieren","Import Rotapfel backup")}</button></div>${this._installedVersion&&this._installedVersion!==ROTAPFEL_FRONTEND_VERSION?
      `<span role="status">${this.t('Frontend und Backend verwenden unterschiedliche Versionen. Lade das Frontend neu.','Frontend and backend versions differ. Reload the frontend.')}</span>`:''}<input id="dashboard-backup-file" type="file" accept=".json,.yaml,.yml,application/json,application/x-yaml" hidden></div>
    <div class="rotapfel-update-info" aria-label="${this.t("Update-Info","Update information")}"><span>${this.t("Installiert","Installed")} <strong id="rotapfel-installed-version">${e(this._installedVersion||this.t("Nicht ermittelt","Unknown"))}</strong></span><span>${this.t("Verfügbares Update","Available update")} <strong id="rotapfel-offered-version">${e(this.availableUpdate()||this.t("Kein konkretes Update gemeldet","No update reported"))}</strong></span></div>`,
    filters:`<div class="dashboard-summary"><span>${this.t("Gesamt","Total")}: <strong>${(this.items||[]).length}</strong></span><span>${this.t("Veröffentlicht","Published")}: <strong>${(this.items||[]).filter(x=>x.publication&&this.isCurrentPublication(x)).length}</strong></span><span>${this.t("Unveröffentlicht","Unpublished")}: <strong>${(this.items||[]).filter(x=>!x.publication).length}</strong></span><span>${this.t("Prüfen","Check")}: <strong>${(this.items||[]).filter(x=>x.publication&&!this.isCurrentPublication(x)).length}</strong></span></div>
    <div class="dashboard-filters"><label>${this.t("Dashboard suchen","Search dashboards")}<input id="dashboard-search" type="search" placeholder="${this.t("Name oder Gerät","Name or device")}" value="${e(this._dashboardSearch||'')}"></label><label>${this.t("Veröffentlichung","Publication")}<select id="dashboard-filter"><option value="all">${this.t("Alle Dashboards","All dashboards")}</option><option value="published">${this.t("Veröffentlicht","Published")}</option><option value="unpublished">${this.t("Unveröffentlicht","Unpublished")}</option><option value="repair">${this.t("Verknüpfung prüfen","Check link")}</option></select></label><label>${this.t("Sortieren","Sort by")}<select id="dashboard-sort"><option value="name">Name A–Z</option><option value="name-desc">Name Z–A</option><option value="status">${this.t("Veröffentlichungsstatus","Publication status")}</option></select></label></div>`,
    results:`<div class="dashboard-view-switch" role="group" aria-label="${this.t("Ansicht wählen","Choose view")}"><button type="button" class="secondary" id="dashboard-view-cards" aria-pressed="true">${this.t("▦ Kacheln","▦ Cards")}</button><button type="button" class="secondary" id="dashboard-view-table" aria-pressed="false">${this.t("☷ Tabelle","☷ Table")}</button></div>
    <div class="grid" id="dashboard-list">${(this.items||[]).map(x=>`<article data-id="${e(x.id)}" data-name="${e((x.name||'')+' '+(x.profile||''))}" data-status="${!x.publication?'unpublished':this.isCurrentPublication(x)?'published':'repair'}">${this.dashboardThumbnail(x)}<div class="dashboard-card-title"><strong>${e(x.name)}</strong></div><div><span class="dashboard-status ${!x.publication?'':this.isCurrentPublication(x)?'published':'repair'}">${!x.publication?this.t("Nicht veröffentlicht","Not published"):this.isCurrentPublication(x)?this.t("Veröffentlicht","Published"):this.t("Verknüpfung prüfen","Check link")}</span></div><p class="muted">${e(x.profile)} · ${e((x.tabs||[]).length)} Tabs</p><div class="actions"><button data-action="layout">${this.t("Layout bearbeiten","Edit layout")}</button>${x.publication&&!this.isCurrentPublication(x)?`<button data-action="repair-publish">${this.t("Kopie veröffentlichen","Publish copy")}</button>`:x.publication?`<button data-action="update">${this.t("Veröffentlichung aktualisieren","Update publication")}</button>`:`<button data-action="publish">${this.t("Veröffentlichen","Publish")}</button>`}<details class="dashboard-more"><summary>${this.t("Mehr","More")}</summary><div class="dashboard-more-list"><button data-action="order" class="secondary">${this.t("Tabs und Räume sortieren","Reorder tabs and rooms")}</button><button data-action="edit" class="secondary">${this.t("Dashboard umbenennen","Rename Dashboard")}</button><button data-action="duplicate" class="secondary">${this.t("Duplizieren","Duplicate")}</button><button data-action="export" class="secondary">${this.t("YAML exportieren","Export YAML")}</button><button data-action="backup" class="secondary">${this.t("JSON sichern","Back up JSON")}</button><button class="secondary" data-action="restore-backup">${this.t("Dashboard wiederherstellen","Restore dashboard")}</button><button data-action="history" class="secondary">${this.t("Versionen","Versions")}</button>${x.publication&&this.isCurrentPublication(x)?`<button data-action="access" class="secondary">${this.t('Veröffentlichungsmodus ändern','Change publishing mode')}</button><button data-action="open" class="secondary">${this.t("Öffnen","Open")}</button><button data-action="remove" class="secondary">${this.t("Veröffentlichung entfernen","Remove publication")}</button>`:''}<div class="dashboard-danger"><button data-action="delete" class="secondary">${this.t("Dashboard endgültig löschen","Delete dashboard permanently")}</button></div></div></details></div></article>`).join('')}</div>${this.items?.length===0?`<p class="muted">${this.t("Noch keine Dashboards angelegt.","No dashboards yet.")}</p>`:''}<p id="dashboard-empty-filter" class="dashboard-empty-filter" hidden>${this.t("Keine Dashboards entsprechen der Auswahl.","No dashboards match the filters.")}</p>`
    })}
    <dialog class="rw-dashboard" aria-labelledby="dialog-title"><form method="dialog"><h2 id="dialog-title">Dashboard</h2><div class="rw-profile-grid"><label>${this.t("Dashboard-Name","Dashboard name")}<input name="name" maxlength="80" required autofocus></label><label>${this.t("Standard-Geräteprofil","Default device profile")}<select name="profile"><option value="fire_hd">Fire HD</option><option value="iphone">iPhone</option><option value="tablet">Tablet</option><option value="desktop">Desktop</option></select></label><div class="rw-profile-stage"><strong>${this.t('Vorschau','Preview')}</strong><output></output><small></small></div></div><div class="actions"><button type="button" id="save">${this.t("Speichern","Save")}</button><button type="submit" formnovalidate class="secondary">${this.t("Abbrechen","Cancel")}</button></div></form></dialog>`;
    const root=this.shadowRoot,dlg=root.querySelector('dialog.rw-dashboard');
    const nameField=dlg.querySelector('[name=name]'),profileField=dlg.querySelector('[name=profile]');
    const previewProfile=()=>{
      const stage=dlg.querySelector('.rw-profile-stage');
      stage.toggleAttribute('data-portrait',['iphone','tablet'].includes(profileField.value));
      stage.querySelector('output').textContent=nameField.value.trim()||this.t('Neues Dashboard','New dashboard');
      stage.querySelector('small').textContent=profileField.selectedOptions[0]?.textContent||'';
    };
    nameField.oninput=profileField.onchange=previewProfile;
    const open=x=>{
      this.editId=x?.id||null;
      dlg.querySelector('#dialog-title').textContent=x?this.t('Dashboard umbenennen','Rename Dashboard'):this.t('Dashboard erstellen','Create dashboard');
      nameField.value=x?.name||'';profileField.value=x?.layoutProfile||'fire_hd';profileField.disabled=!!x;
      previewProfile();showRotapfelDialog(dlg);
    };
    const search=root.querySelector('#dashboard-search'),filter=root.querySelector('#dashboard-filter'),sort=root.querySelector('#dashboard-sort'),list=root.querySelector('#dashboard-list');
    if(list&&search&&filter&&sort){
      const viewCards=root.querySelector('#dashboard-view-cards'),viewTable=root.querySelector('#dashboard-view-table');
      let storedView='cards';
      try{storedView=localStorage.getItem('rotapfel_dashboard_overview_view')==='table'?'table':'cards';}catch{}
      const setDashboardView=mode=>{
        const table=mode==='table';
        list.classList.toggle('dashboard-table',table);
        list.classList.toggle('grid',!table);
        viewCards?.setAttribute('aria-pressed',String(!table));
        viewTable?.setAttribute('aria-pressed',String(table));
        try{localStorage.setItem('rotapfel_dashboard_overview_view',table?'table':'cards');}catch{}
      };
      viewCards?.addEventListener('click',()=>setDashboardView('cards'));
      viewTable?.addEventListener('click',()=>setDashboardView('table'));
      setDashboardView(storedView);
      filter.value=this._dashboardFilter||'all';sort.value=this._dashboardSort||'name';
      const updateDashboardList=()=>{
        this._dashboardSearch=search.value;this._dashboardFilter=filter.value;this._dashboardSort=sort.value;
        const previousOrder=[...list.querySelectorAll('article[data-id]')];
        const cards=previousOrder.slice();
        const q=search.value.trim().toLocaleLowerCase('de');
        cards.sort((a,b)=>sort.value==='status'?a.dataset.status.localeCompare(b.dataset.status,'de')||a.dataset.name.localeCompare(b.dataset.name,'de'):sort.value==='name-desc'?b.dataset.name.localeCompare(a.dataset.name,'de'):a.dataset.name.localeCompare(b.dataset.name,'de'));
        let visible=0;
        // Filtering alone must not detach and reinsert the scrollable results.
        if(cards.some((card,i)=>card!==previousOrder[i])){
          for(const card of cards)list.append(card);
        }
        for(const card of cards){
          const show=(!q||card.dataset.name.toLocaleLowerCase('de').includes(q))&&
            (filter.value==='all'||card.dataset.status===filter.value);
          card.hidden=!show;
          if(show)visible++;
        }
        const empty=root.querySelector('#dashboard-empty-filter');if(empty)empty.hidden=visible!==0||cards.length===0;
        const count=root.querySelector('#dashboard-result-count');
        if(count)count.textContent=this.t(`${visible} von ${cards.length} Dashboards`,`${visible} of ${cards.length} dashboards`);
      };
      search.addEventListener('input',updateDashboardList);filter.addEventListener('change',updateDashboardList);sort.addEventListener('change',updateDashboardList);updateDashboardList();
    }
    const sidebarMenu=root.querySelector('#rotapfel-ha-menu');
    if(sidebarMenu){
      sidebarMenu.hidden=!canShowRotapfelSidebar(this._hass,null,location.search);
      sidebarMenu.onclick=()=>this.openHASidebar();
    }
    const language=root.querySelector('#rotapfel-language');
    if(language&&this._hass?.user?.id){
      const key='rotapfel-language:'+this._hass.user.id;
      try { language.value=localStorage.getItem(key)||'auto'; } catch {}
      language.onchange=()=>{
        if(!rotapfelLanguages.includes(language.value))return;
        try { localStorage.setItem(key,language.value); }
        catch { language.value='auto'; }
        this.render();
      };
    }
    root.querySelector('#frontend-reload')?.addEventListener('click',()=>this.reloadVersionedFrontend());
    root.querySelector('#resource-manager')?.addEventListener('click',()=>this.resourceManager());
    const backupFile=root.querySelector('#dashboard-backup-file');
    root.querySelector('#project-feedback')?.addEventListener('click',()=>this.openProjectFeedback(this.feedbackKind()));
    const feedbackButton=root.querySelector('#project-feedback');
    if(feedbackButton){
      const idea=document.createElement('button');
      idea.type='button';idea.className='secondary';idea.id='project-idea';
      idea.textContent=this.t('Verbesserung vorschlagen','Suggest an improvement');
      idea.onclick=()=>this.openProjectFeedback('idea');
      feedbackButton.after(idea);
    }
    if(feedbackButton&&this.feedbackKind()==='checklist'){
      const report=document.createElement('button');
      report.type='button';report.className='secondary';report.id='project-bug';
      report.textContent=this.t('Fehler melden','Report a bug');
      report.onclick=()=>this.openProjectFeedback('issue');
      feedbackButton.before(report);
    }
    if(feedbackButton&&['2.0.15a2','2.0.15a3','2.0.15a4','2.0.16a1','2.0.16a2','2.0.16.3','2.0.16.4','2.0.16.5','2.0.16.6','2.1.1','2.1.2','2.1.3','2.1.4','2.1.5','2.1.6','2.1.7','2.1.8','2.1.9','2.1.10'].includes(this._installedVersion)){
      const bugTest=document.createElement('button');
      bugTest.type='button';
      bugTest.className='secondary';
      bugTest.textContent=this.t('Fehlermeldung testen','Test bug report');
      bugTest.onclick=()=>this.openProjectFeedback('test-bug');
      feedbackButton.after(bugTest);
    }
    root.querySelector('#backup-project')?.addEventListener('click',()=>this.downloadDashboardBackup());
    root.querySelector('#import-lovelace')?.addEventListener('click',()=>this.openLovelaceImport());
    root.querySelector('#import-dashboard-backup')?.addEventListener('click',()=>{this._restoreBackupTarget=null;backupFile.click();});
    backupFile?.addEventListener('change',async ev=>{
      const file=ev.target.files?.[0],target=this._restoreBackupTarget;
      this._restoreBackupTarget=null;ev.target.value='';
      await this.importDashboardBackup(file,target);
    });
    root.querySelector('#create')?.addEventListener('click',()=>open());root.querySelector('#save').onclick=async()=>{const name=root.querySelector('[name=name]').value.trim(),profile=root.querySelector('[name=profile]').value;if(!name)return;dlg.close();await this.act(this.editId?'update':'create',{id:this.editId,name,profile});this.render();};
    root.querySelectorAll('[data-action]').forEach(b=>b.onclick=async()=>{const id=b.closest('article').dataset.id,x=this.items.find(y=>y.id===id),a=b.dataset.action;
      if(a==='order'){
        b.closest('article').querySelector('[data-action="layout"]').click();
        this.shadowRoot.querySelector('.tabs')?.scrollIntoView({block:'nearest'});
        return;
      }
      if(['layout','edit','duplicate','export','publish','update','access','repair-publish'].includes(a)&&!this.supportsLayout(x)){alert(this.unsupportedLayoutMessage());return;}if(a==='history'){await this.manageDashboardHistory(x);}else if(a==='export'){this.downloadExport(x);}else if(a==='backup'){await this.downloadDashboardBackup(x);}else if(a==='restore-backup'){this._restoreBackupTarget=x;backupFile.click();}else if(['publish','update','access','remove','repair-publish'].includes(a)){await this.publicationAction(x,a==='repair-publish'?'publish':a);}else if(a==='open'){window.location.href='/'+x.publication.url_path;}else if(a==='layout'){this.editing=id;this._batchKey=null;this._batchUndo=[];this._batchRedo=[];this._appearancePending=null;this._deviceLayoutProfile=x.layoutProfile;this.layout=structuredClone(x.tabs||[]);this.eachLayoutCard(c=>{if(c.deviceLayouts?.[this._deviceLayoutProfile])c.position=structuredClone(c.deviceLayouts[this._deviceLayoutProfile]);});const recentTab=this._recentTabs?.get(id);this.tabId=this.layout.find(tab=>tab.id===recentTab)?.id??this.layout[0]?.id;this._roomTestMode=false;this.dirty=false;this.theme=x.theme||'light';this.canvas=JSON.parse(JSON.stringify(x.canvas||{mode:'responsive',width:1920,height:1080,columns:12,gap:8}));this.deviceProfiles=JSON.parse(JSON.stringify(x.deviceProfiles||{}));this.render();}else if(a==='edit')open(x);else if(a==='delete'){await this.deleteManagedDashboard(x);}else if(a==='duplicate'){this.duplicateProfileLayout(x);}});
    if(!d)this._layoutWindowState=null;
    else if(this._layoutWindowState?.owner!==d.id)this._layoutWindowState={owner:d.id};
    const windowState=d?this._layoutWindowState:(this._overviewWindowState??={});
    if(d)this.bindEditor();
    const unbind=bindRotapfelWindow(root.querySelector('.rw-bounds'),windowState,restoreWindow);
    const unbindLayers=bindRotapfelLayers(root);
    this._unbindManagerWindow=()=>{unbindLayers();return unbind();};
    if(d){
      this.mountExternalCards();this.watchCanvasPreview();this.watchRoomCardPreviews();
      const tab=this.layout.find(item=>item.id===this.tabId);
      if(reopenPositionEditor&&tab&&this.effectiveCanvas(tab).mode==='fixed')this.openPositionEditor(tab);
      else if(this._positionSelection){
        const rooms=tab?.rooms||[];
        this.positionSelectionFor(tab,rooms.find(room=>room.id===this._activeRoomByTab?.[tab?.id])||rooms[0]);
      }
    }else this._positionSelection=null;
  }
  normalizedProfiles(profiles,canvas){
    const base=canvas||{width:1920,height:1080};
    const dimensions={width:Number(base.width)||1920,height:Number(base.height)||1080,fixed:true};
    return {fire_hd:{name:'Fire HD 10',...dimensions},desktop:{name:'Desktop',...dimensions},
      iphone:{name:'iPhone',width:402,height:874,fixed:false},tablet:{name:'Tablet',width:1024,height:768,fixed:true},...(profiles||{})};
  }
  supportsLayout(layout){
    const profile=layout?.layoutProfile;
    const matches=map=>Object.keys(map??{}).every(key=>key===profile);
    const scopeMatches=scope=>matches(scope.areaFrames);
    return ['fire_hd','desktop','iphone','tablet'].includes(profile)&&matches(layout.deviceProfiles)
      &&(layout.tabs||[]).every(tab=>scopeMatches(tab)&&(tab.rooms||[]).every(room=>
        scopeMatches(room)&&(room.cards||[]).every(card=>matches(card.deviceLayouts))));
  }
  unsupportedLayoutMessage(){
    return this.t("Dieses Layout braucht genau ein Geräteprofil. Alte Mehrprofil-Layouts werden nicht unterstützt.",
      "This layout requires exactly one device profile. Legacy multi-profile layouts are unsupported.");
  }
  profilesForLayout(layout){
    const key=layout.layoutProfile;
    return key?{[key]:this.normalizedProfiles(layout.deviceProfiles,layout.canvas)[key]}:{};
  }
  editingProfiles(){
    return this.profilesForLayout({layoutProfile:this._deviceLayoutProfile,deviceProfiles:this.deviceProfiles,canvas:this.canvas});
  }
  profileCopy(source,targetProfile){
    if(!this.supportsLayout(source))throw Error(this.unsupportedLayoutMessage());
    const sourceProfile=source.layoutProfile;
    const from=this.profilesForLayout(source);
    const to=this.profilesForLayout({layoutProfile:targetProfile,canvas:{width:1920,height:1080}})[targetProfile];
    const layout=structuredClone({
      canvas:source.canvas||{mode:'responsive',width:1920,height:1080,columns:12,gap:8},
      theme:source.theme||'light',tabs:source.tabs||[]
    });
    const outside=[];
    const inspect=(name,q)=>{
      if(q.x<0||q.y<0||q.x+q.w>to.width||q.y+q.h>to.height)outside.push(name);
    };
    const copyFrames=(scope,name)=>{
      const frames=scope.areaFrames?.[sourceProfile]||[];
      if(frames.length)scope.areaFrames={[targetProfile]:frames};
      else delete scope.areaFrames;
      for(const frame of frames)inspect(name+' · '+frame.label,frame);
    };
    for(const tab of layout.tabs){
      copyFrames(tab,tab.name);
      for(const room of tab.rooms||[]){
        copyFrames(room,tab.name+' · '+room.name);
        for(const [index,card] of (room.cards||[]).entries()){
          const q=card.deviceLayouts?.[sourceProfile]||card.position||{};
          const cardDesign=this.design(card);
          const position={
            ...q,x:q.x??(index%3)*Math.min(400,Math.floor(from[sourceProfile].width/3)),
            y:q.y??Math.floor(index/3)*160,w:q.w??Math.round(cardDesign.width*from[sourceProfile].width/4),
            h:q.h??cardDesign.height
          };
          card.position=structuredClone(position);
          card.deviceLayouts={[targetProfile]:structuredClone(position)};
          inspect(tab.name+' · '+room.name+' · '+card.title,position);
        }
      }
    }
    return {layout:{...layout,deviceProfiles:{[targetProfile]:to},layoutProfile:targetProfile},outside,dimensions:to};
  }
  duplicateProfileLayout(source){
    const dialog=document.createElement('dialog');
    dialog.innerHTML=`<form method="dialog">
      <h2>${this.t("Layout für anderes Profil duplizieren","Duplicate layout for another profile")}</h2>
      <label>${this.t('Name der Kopie','Name of the copy')}<input data-copy-name required maxlength="80" value="${this.esc(this.copyName(source.name))}"></label>
      <label>${this.t("Zielprofil","Target profile")}<select data-target></select></label>
      <h3>${this.t("Vorschau der Zielfläche","Target canvas preview")}</h3>
      <p data-preview aria-live="polite"></p><ul data-outside></ul>
      <div class="actions"><button type="submit">${this.t("Duplizieren","Duplicate")}</button><button type="button" class="secondary">${this.t("Abbrechen","Cancel")}</button></div>
    </form>`;
    this.shadowRoot.append(dialog);
    const to=dialog.querySelector('[data-target]');
    const targetProfiles=this.normalizedProfiles();
    to.replaceChildren(...Object.entries(targetProfiles).filter(([id])=>id!==source.layoutProfile).map(([id,p])=>new Option(p.name,id)));
    let copy;
    const showPreview=()=>{
      copy=this.profileCopy(source,to.value);
      const {width,height}=copy.dimensions;
      const outside=copy.outside.length
        ?this.t("Außerhalb der Zielfläche","Outside the target canvas")
        :this.t("Alle Elemente liegen innerhalb der Zielfläche.","All elements fit within the target canvas.");
      dialog.querySelector('[data-preview]').textContent=`${width} × ${height} px · ${outside}`;
      dialog.querySelector('[data-outside]').replaceChildren(...copy.outside.map(name=>{
        const item=document.createElement('li');item.textContent=name;return item;
      }));
    };
    to.onchange=showPreview;
    dialog.querySelector('.secondary').onclick=()=>dialog.close();
    dialog.addEventListener('close',()=>dialog.remove(),{once:true});
    dialog.querySelector('form').onsubmit=async event=>{
      event.preventDefault();
      const button=dialog.querySelector('[type=submit]');
      button.disabled=true;
      if(await this.act('duplicate',{id:source.id,...copy.layout,copy_name:dialog.querySelector('[data-copy-name]').value})){dialog.close();this.render();}
      else button.disabled=false;
    };
    showPreview();showRotapfelDialog(dialog);
  }
  importProfileColors(source,profile){
    const targetProfile=this._deviceLayoutProfile||'fire_hd';
    const color=(destination,original,key)=>{
      if(original&&Object.hasOwn(original,key))destination[key]=original[key];
      else delete destination[key];
    };
    const background=(destination,original)=>{
      const value={...destination.background};
      color(value,original,'color');
      if(Object.keys(value).length)destination.background=value;
      else delete destination.background;
    };
    const matches=(target,original)=>{
      const counts=new Map();
      for(const item of target)counts.set(item.id,(counts.get(item.id)||0)+1);
      return target.flatMap(item=>{
        const candidates=original.filter(other=>other.id===item.id);
        return counts.get(item.id)===1&&candidates.length===1?[[item,candidates[0]]]:[];
      });
    };
    const frames=(target,original)=>{
      for(const [frame,other] of matches(target.areaFrames?.[targetProfile]||[],original.areaFrames?.[profile]||[])){
        color(frame,other,'color');color(frame,other,'fill');
      }
    };
    background(this.canvas,source.canvas?.background);
    for(const key of ['navigationStyle','roomTabStyle']){
      const style={...this.canvas.presentation?.[key]};
      for(const field of ['color','activeColor','frameBackground','background','activeBackground']){
        color(style,source.canvas?.presentation?.[key],field);
      }
      if(Object.keys(style).length||this.canvas.presentation?.[key]){
        (this.canvas.presentation??={})[key]=style;
      }
    }
    for(const [tab,other] of matches(this.layout,source.tabs||[])){
      const sourceColor=other.background?.color??source.canvas?.background?.color;
      if(!tab.background&&sourceColor!==this.canvas.background?.color)tab.background={...this.canvas.background};
      background(tab,sourceColor===undefined?undefined:{color:sourceColor});
      frames(tab,other);
      for(const [room,sourceRoom] of matches(tab.rooms||[],other.rooms||[]))frames(room,sourceRoom);
    }
    this.dirty=true;
    this.render();
  }
  profileColorDialog(){
    const available=(this.items||[]).flatMap(item=>item.id===this.editing?[]:
      Object.entries(this.supportsLayout(item)?this.profilesForLayout(item):{}).filter(([key])=>key!==this._deviceLayoutProfile)
        .map(([key,profile])=>({item,key,name:profile.name})));
    if(!available.length){
      alert(this.t("Kein Layout mit einem anderen Geräteprofil vorhanden.","No layout with a different device profile is available."));
      return;
    }
    const dialog=document.createElement('dialog');
    dialog.innerHTML=`<form method="dialog">
      <h2>${this.t("Farbeinstellungen aus anderem Profil übernehmen","Import colors from another profile")}</h2>
      <label>${this.t("Quelllayout und Profil","Source layout and profile")}<select></select></label>
      <p>${this.t("Nur Farben werden einmalig übernommen. Rahmen müssen eindeutig zugeordnet sein.","Copies colors once. Frames must have a unique match.")}</p>
      <div class="actions"><button type="submit">${this.t("Farben übernehmen","Import colors")}</button><button type="button" class="secondary">${this.t("Abbrechen","Cancel")}</button></div>
    </form>`;
    const select=dialog.querySelector('select');
    select.replaceChildren(...available.map(({item,name},index)=>new Option(item.name+' · '+name,index)));
    dialog.querySelector('.secondary').onclick=()=>dialog.close();
    dialog.addEventListener('close',()=>dialog.remove(),{once:true});
    dialog.querySelector('form').onsubmit=event=>{
      event.preventDefault();
      const {item,key}=available[Number(select.value)];
      dialog.close();this.importProfileColors(item,key);
    };
    this.shadowRoot.append(dialog);showRotapfelDialog(dialog);
  }
  async manageLayoutTemplates(){
    // Central Home Assistant Store.
    let templates=[];
    try {
      const response=await this.api('layout_templates');
      templates=Array.isArray(response.templates)?response.templates:[];
    }catch(err){alert(this.t("Zentrale Layout-Vorlagen konnten nicht geladen werden: ","Could not load shared layout templates: ")+String(err));return;}
    const read=()=>templates;
    const persist=async next=>{const response=await this.api('save_layout_templates',{templates:next});templates=response.templates;};
    const dlg=document.createElement('dialog');
    dlg.style.cssText='padding:22px;border-radius:14px;border:1px solid #999;min-width:min(460px,90vw);max-width:90vw;background:var(--card-background-color,#fff);color:var(--primary-text-color,#222)';
    dlg.innerHTML=`<div style="display:grid;gap:12px"><h3 style="margin:0">${this.t("Layout-Vorlagen","Layout templates")}</h3><p style="margin:0">${this.t("Speichere die komplette Dashboard-Anordnung inklusive aller Tabs, Räume, Karten und des Geräteprofils als wiederverwendbare Vorlage.","Save the complete dashboard layout as a reusable template, including tabs, rooms, cards and the device profile.")}</p><label>${this.t("Vorlage auswählen","Select template")}<select id="lt-select" style="width:100%;padding:9px"></select></label><label>${this.t("Vorlagenname","Template name")}<input id="lt-name" maxlength="80" placeholder="${this.t("z. B. Wohnzimmer-Layout","e.g. Living room layout")}" style="width:100%;padding:9px;box-sizing:border-box"></label><p id="lt-status" style="margin:0;color:var(--secondary-text-color,#666)"></p><div style="display:flex;flex-wrap:wrap;gap:8px"><button type="button" id="lt-save">${this.t("Aktuelles Layout speichern","Save current layout")}</button><button type="button" id="lt-load">${this.t("Vorlage anwenden","Apply template")}</button><button type="button" id="lt-delete">${this.t("Vorlage löschen","Delete template")}</button><button type="button" id="lt-close">${this.t("Schließen","Close")}</button></div><small>${this.t("Vorlagen werden zentral in Home Assistant gespeichert und stehen auf allen Geräten zur Verfügung.","Templates are stored in Home Assistant and available on every device.")}</small></div>`;
    this.shadowRoot.append(dlg);
    const select=dlg.querySelector('#lt-select'),name=dlg.querySelector('#lt-name'),status=dlg.querySelector('#lt-status');
    const refresh=(preferred='')=>{const templates=read();select.replaceChildren(new Option(this.t("Vorlage auswählen …","Select template …"),''),...templates.map(t=>new Option(t.name,t.id)));if(preferred)select.value=preferred;};
    const current=()=>read().find(t=>t.id===select.value);
    dlg.querySelector('#lt-save').onclick=async()=>{
      const title=name.value.trim();if(!title){status.textContent=this.t("Bitte zuerst einen Vorlagennamen eingeben.","Enter a template name first.");return;}
      const templates=[...read()],existing=templates.findIndex(t=>t.name.toLowerCase()===title.toLowerCase());
      if(existing>=0&&!confirm(this.t(`Vorlage „${title}“ überschreiben?`,`Overwrite template “${title}” with the current settings?`)))return;
      // Persist the current profile positions before snapshotting.
      const tabs=JSON.parse(JSON.stringify(this.layout||[]));
      const profile=this._deviceLayoutProfile||'fire_hd';
      for(const tab of tabs)for(const room of tab.rooms||[])for(const card of room.cards||[]){
        if(card.position)card.deviceLayouts={[profile]:structuredClone(card.position)};
      }
      const item={id:existing>=0?templates[existing].id:this.uid(),name:title,created:new Date().toISOString(),tabs,theme:this.theme,canvas:JSON.parse(JSON.stringify(this.canvas)),deviceProfiles:structuredClone(this.deviceProfiles||{}),layoutProfile:this.items.find(d=>d.id===this.editing)?.layoutProfile};
      if(existing>=0)templates[existing]=item;else templates.push(item);
      try{await persist(templates);refresh(item.id);status.textContent=this.t("Vorlage zentral in Home Assistant gespeichert.","Template saved in Home Assistant.");}catch(err){status.textContent=this.t("Speichern fehlgeschlagen: ","Save failed: ")+err.message;}
    };
    dlg.querySelector('#lt-load').onclick=()=>{
      const item=current();if(!item){status.textContent=this.t("Bitte eine Vorlage auswählen.","Select a template.");return;}
      if(!this.supportsLayout(item)){status.textContent=this.unsupportedLayoutMessage();return;}
      if(!confirm(this.t("Die Vorlage „","The template “")+item.name+this.t("“ ersetzt das aktuelle Dashboard-Layout im Editor. Nicht gespeicherte Änderungen gehen verloren. Fortfahren?","” replaces the current dashboard layout in the editor. Unsaved changes will be lost. Continue?")))return;
      const ownProfile=this.items.find(d=>d.id===this.editing)?.layoutProfile;
      const imported=item.layoutProfile===ownProfile?structuredClone(item):this.profileCopy(item,ownProfile).layout;
      this.layout=imported.tabs;this.theme=imported.theme||'light';this.canvas=imported.canvas;this.deviceProfiles=imported.deviceProfiles||{};
      this.eachLayoutCard(c=>{if(c.deviceLayouts?.[ownProfile])c.position=structuredClone(c.deviceLayouts[ownProfile]);});
      this.tabId=this.layout[0]?.id;this.dirty=true;dlg.close();this.render();
    };
    dlg.querySelector('#lt-delete').onclick=async()=>{
      const item=current();if(!item){status.textContent=this.t("Bitte eine Vorlage auswählen.","Select a template.");return;}
      if(!confirm(this.t(`Vorlage „${item.name}“ löschen?`,`Delete template “${item.name}”?`)))return;
      try{await persist(read().filter(t=>t.id!==item.id));refresh();status.textContent=this.t("Vorlage gelöscht.","Template deleted.");}catch(err){status.textContent=this.t("Löschen fehlgeschlagen: ","Delete failed: ")+err.message;}
    };
    select.onchange=()=>{name.value=current()?.name||'';};
    dlg.querySelector('#lt-close').onclick=()=>dlg.close();dlg.addEventListener('close',()=>dlg.remove(),{once:true});refresh();showRotapfelDialog(dlg);
  }
  effectiveCanvas(t,profile=this._deviceLayoutProfile){
    const base=t.canvas||this.canvas||{mode:'responsive',width:1920,height:1080,columns:12,gap:8};
    if(this.editing){const p=this.editingProfiles()[profile||'fire_hd'];if(p)return {...base,mode:'fixed',width:p.width,height:p.height};}
    return base;
  }
  eachLayoutCard(callback){for(const tab of this.layout||[])for(const room of tab.rooms||[])for(const card of room.cards||[])callback(card);}
  canvasDialog(tab=null){
    const current=tab?.canvas||this.canvas||{mode:'responsive',width:1920,height:1080,columns:12,gap:8};
    const overlay=document.createElement('div');overlay.classList.add('manager-popup');overlay.style.cssText='position:fixed;inset:0;background:#0009;z-index:9999;display:grid;place-items:center;padding:16px';
    const e=s=>this.esc(s);
    overlay.innerHTML=`<div style="background:var(--card-background-color,#fff);color:var(--primary-text-color,#222);padding:22px;border-radius:14px;width:min(460px,95vw);max-height:90vh;overflow:auto"><h2>${tab?this.t("Tab-Abmessungen","Tab dimensions"):this.t("Dashboard-Abmessungen","Dashboard dimensions")}</h2>${tab?`<label><input type="checkbox" id="inherit" style="width:auto;display:inline" ${!tab.canvas?'checked':''}> ${this.t("Dashboard-Einstellungen übernehmen","Apply dashboard settings")}</label>`:''}<label>${this.t("Layoutmodus","Layout mode")}<select id="mode"><option value="responsive" ${current.mode==='responsive'?'selected':''}>${this.t("Variabel","Responsive")}</option><option value="fixed" ${current.mode==='fixed'?'selected':''}>${this.t("Feste Pixelgröße","Fixed pixel dimensions")}</option></select></label><label>${this.t("Breite (CSS-Pixel)","Width (CSS pixels)")}<input id="width" type="number" min="320" max="7680" value="${e(current.width)}"></label><label>${this.t("Höhe (CSS-Pixel)","Height (CSS pixels)")}<input id="height" type="number" min="240" max="4320" value="${e(current.height)}"></label><label>${this.t("Rasterspalten","Grid columns")}<input id="columns" type="number" min="1" max="24" value="${e(current.columns)}"></label><label>${this.t("Rasterabstand (Pixel)","Grid spacing (pixels)")}<input id="gap" type="number" min="0" max="64" value="${e(current.gap)}"></label><div class="actions"><button id="apply">${this.t("Übernehmen","Apply")}</button><button class="secondary" id="cancel">${this.t("Abbrechen","Cancel")}</button></div><p class="muted">${this.t("Bei fester Größe kann die Arbeitsfläche horizontal gescrollt werden. Die Maße sind CSS-Pixel, nicht zwingend physische Displaypixel.","A fixed-size canvas can scroll horizontally. Its dimensions use CSS pixels, which can differ from physical display pixels.")}</p></div>`;
    this.shadowRoot.appendChild(overlay);
    overlay.querySelector('#cancel').onclick=()=>overlay.remove();
    overlay.querySelector('#apply').onclick=()=>{
      if(tab&&overlay.querySelector('#inherit').checked){delete tab.canvas;overlay.remove();this.dirty=true;this.render();return;}
      const val=id=>Number(overlay.querySelector('#'+id).value),v={mode:overlay.querySelector('#mode').value,width:val('width'),height:val('height'),columns:val('columns'),gap:val('gap')};
      if(!Number.isInteger(v.width)||v.width<320||v.width>7680||!Number.isInteger(v.height)||v.height<240||v.height>4320||!Number.isInteger(v.columns)||v.columns<1||v.columns>24||!Number.isInteger(v.gap)||v.gap<0||v.gap>64){alert(this.t("Bitte gültige Maße und Rasterwerte eingeben.","Enter valid dimensions and grid values."));return;}
      if(tab)tab.canvas=v;else {
        this.canvas={...this.canvas,...v};
        const profile=this.items?.find(d=>d.id===this.editing)?.layoutProfile;
        if(profile){
          const current=this.editingProfiles()[profile];
          this.deviceProfiles={...this.deviceProfiles,[profile]:{...current,width:v.width,height:v.height}};
        }
      }
      overlay.remove();this.dirty=true;this.render();
    };
  }
  expandableInsertionCanvas(profile=this._deviceLayoutProfile){
    return this.editingProfiles()[profile||'fire_hd']?.fixed===false;
  }
  cardPositions(tab,cv,room=null,expandable=false){
    const width=Math.max(320,Number(cv.width)||1920),height=Math.max(240,Number(cv.height)||1080);
    const rooms=tab.rooms||[];
    const activeRoom=room||rooms.find(r=>r.id===this._activeRoomByTab?.[tab.id])||rooms[0];
    const cards=(activeRoom?.cards||[]).map(c=>({c,room:activeRoom}));
    const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
    return cards.map(({c,room},i)=>{
      const w=clamp(Number(c.position?.w ?? Math.round(this.design(c).width*width/4)),76,width);
      const h=clamp(Number(c.position?.h ?? this.design(c).height),60,expandable?Infinity:height);
      const x=clamp(Number(c.position?.x ?? ((i%3)*Math.min(400,Math.floor(width/3)))),0,width-w);
      const y=clamp(Number(c.position?.y ?? Math.floor(i/3)*160),0,expandable?Infinity:height-h);
      return {c,room,x,y,w,h};
    });
  }
  // Edge contact is permitted when the requested clearance is zero.
  collisionTolerance(){return 1;}
  minimumFrameWidth(value){return Math.max(76,value);}
  availableCardWidth(canvasWidth){return this.minimumFrameWidth(canvasWidth-24);}
  minimumFrameHeight(value){return Math.max(60,value);}
  proportionalFrameHeight(width,nativeWidth,nativeHeight){return this.minimumFrameHeight(Math.round(width*nativeHeight/nativeWidth));}
  canAutomaticallyMoveBlocker(card){
    return !card.groupId;
  }
  insertionGap(value){
    const gap=value==null||value===''?NaN:Number(value);
    return Number.isFinite(gap)&&gap>=0?Math.min(64,Math.round(gap)):8;
  }
  manualDistributionGap(value){return Math.max(0,Math.min(200,Math.round(Number(value)||0)));}
  rectanglesClear(a,b,gap=0){
    return a.x+a.w+gap<=b.x||b.x+b.w+gap<=a.x||a.y+a.h+gap<=b.y||b.y+b.h+gap<=a.y;
  }
  // Preserve edge-based intersection semantics separately from overlap depth.
  rectanglesIntersect(a,b,tolerance=0){
    return a.x<b.x+b.w-tolerance&&a.x+a.w>b.x+tolerance&&a.y<b.y+b.h-tolerance&&a.y+a.h>b.y+tolerance;
  }
  rectanglesOverlap(a,b,tolerance=1){
    return Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)>tolerance&&Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)>tolerance;
  }
  measurePlacementNavigation(tab,width,height,room,profile=this._deviceLayoutProfile,dashboard={canvas:this.canvas,tabs:this.layout}){
    if(typeof document==='undefined'||!this.shadowRoot)return [];
    const cfg=this.presentationFor(dashboard,tab);
    const german=this.t('de','en')==='de',compact=profile==='iphone'||
      cfg.scaleNavigationWithCanvas===true&&window.matchMedia('(max-width: 767px), (max-width: 870px) and (pointer: coarse)').matches;
    const nav=renderRotapfelNavigation(cfg,{
      german,preview:true,wide:!compact&&width>=870,showSidebar:canShowRotapfelSidebar(this._hass,cfg,location.search)
    });
    const rooms=renderRotapfelRoomTabs(rotapfelNavigationRooms(tab.rooms||[]),room?.id,cfg,{german,onRoom:()=>{}});
    const host=document.createElement('div');host.style.cssText='position:fixed;left:-20000px;top:0;visibility:hidden;';
    const style=document.createElement('style');style.textContent=rotapfelNavigationCss;
    const layout=document.createElement('div');layout.className='rotapfel-navigation-layout';layout.style.width=width+'px';
    layout.toggleAttribute('data-compact',compact);
    const surface=document.createElement('div');
    surface.className='rotapfel-navigation-surface';surface.style.height=height+'px';
    if(nav)layout.append(nav);
    if(rooms)layout.append(rooms);
    layout.append(surface);host.append(style,layout);this.shadowRoot.append(host);
    try{return measureRotapfelNavigationObstacles(surface,[nav,rooms]);}finally{host.remove();}
  }
  planCardPlacement(room,c,size=null,target=null,targetTab=null,insertion=null){
    const tab=targetTab||this.layout?.find(t=>(t.rooms||[]).some(r=>r.id===room.id));
    if(!tab)return null;
    const cv=this.effectiveCanvas(tab,insertion?.profile);
    const width=Math.max(320,Number(cv.width)||1920);
    const height=Math.max(240,Number(cv.height)||1080);
    const gap=this.insertionGap(cv.gap);
    const desired=size??this.idealCardDimensions(c,width,null,Math.min(this.availableCardWidth?.(width)??width,width-gap*2));
    const w=insertion?desired.w:Math.min(width-gap*2,desired.w);
    const h=insertion?desired.h:Math.min(height-gap*2,desired.h);
    if(w>width-gap*2||(!insertion?.expandable&&h>height-gap*2))return null;
    const direct=room.id===tab.id+'-direct';
    const visibleScopes=[room,...(tab.rooms||[]).filter(other=>other.id!==room.id
      &&(direct||other.id===tab.id+'-direct'||this.presentationFor?.({canvas:this.canvas,tabs:this.layout},tab)?.showRoomTabs===false))];
    const occupied=visibleScopes.flatMap(scope=>this.cardPositions(tab,cv,scope,insertion?.expandable)).filter(p=>!insertion||p.c!==c);
    const bottom=occupied.reduce((m,p)=>Math.max(m,p.y+p.h),0);
    const surfaceHeight=insertion?.expandable?Math.max(height,bottom+16):height;
    const navigation=this.measurePlacementNavigation?.(tab,width,surfaceHeight,room,insertion?.profile)??[];
    const obstacles=[...occupied,...navigation];
    const free=(x,y)=>x>=gap&&y>=gap&&x+w<=width-gap&&y+h<=surfaceHeight-gap&&
      obstacles.every(p=>this.rectanglesClear({x,y,w,h},p,gap));
    const makePlan=(x,y,moves=[])=>({width,height:Math.max(surfaceHeight,y+h+gap),occupied,position:{x,y,w,h},moves});
    if(target&&free(target.x,target.y))return makePlan(target.x,target.y);
    if(target&&!insertion?.relocate)return null;
    const preferredY=occupied.length?Math.ceil(bottom+gap):gap;
    if(!insertion&&free(gap,preferredY))return makePlan(gap,preferredY);
    // Scan candidate columns left-to-right; within each column, top-to-bottom.
    // Edges of existing cards are included to use irregular free spaces.
    const xs=new Set([gap]);
    for(const p of obstacles){xs.add(Math.max(gap,Math.ceil(p.x+p.w+gap)));xs.add(Math.max(gap,Math.floor(p.x-w-gap)));}
    const step=Math.max(20,Math.round((width-2*gap)/Math.max(1,Number(cv.columns)||12)));
    for(let x=gap;x<=width-w-gap;x+=step)xs.add(x);
    const ys=new Set([gap]);
    for(const p of obstacles){ys.add(Math.max(gap,Math.ceil(p.y+p.h+gap)));ys.add(Math.max(gap,Math.floor(p.y-h-gap)));}
    const sortedY=[...ys].sort((a,b)=>a-b);
    for(const x of [...xs].sort((a,b)=>a-b)){
      if(x+w>width-gap)continue;
      for(const y of sortedY){
        if(free(x,y)){return makePlan(x,y);}
      }
    }
    if(insertion?.expandable){
      const y=Math.max(preferredY,...navigation.map(p=>Math.ceil(p.y+p.h+gap)));
      const expandedHeight=Math.max(surfaceHeight,y+h+Math.max(16,gap));
      const expandedNavigation=this.measurePlacementNavigation?.(tab,width,expandedHeight,room,insertion?.profile)??[];
      const candidate={x:gap,y,w,h};
      if(expandedNavigation.every(p=>this.rectanglesClear(candidate,p,gap))){
        return {...makePlan(gap,y),height:expandedHeight};
      }
    }
    return null;
  }
  applyCardPlacement(card,plan){
    for(const {c,x,y,w,h} of plan.moves)c.position={...c.position,x,y,w,h};
    card.position=plan.position;
  }
  async measureInsertionCard(card){
    if(card.type==='custom'){
      const tab=this.layout?.find(item=>item.id===this.tabId);
      const canvas=tab?this.effectiveCanvas(tab):null;
      const width=Number(canvas?.width)||1920;
      const responsive=(tab?.canvas?.mode??this.canvas?.mode)==='responsive';
      const maxWidth=Math.min(this.availableCardWidth(width),width-2*this.insertionGap(canvas?.gap),responsive?320:Infinity);
      try{return await this.standardExternalSize(card,maxWidth);}catch{return null;}
    }
    return null;
  }
  planNewCard(room,card,natural,target=null,relocate=false,size=null,profile=this._deviceLayoutProfile){
    const tab=this.layout?.find(item=>item.rooms?.some(r=>r.id===room.id));
    if(!tab)return null;
    const cv=this.effectiveCanvas(tab,profile);
    const width=Math.max(320,Number(cv.width)||1920);
    const gap=this.insertionGap(cv.gap);
    const responsive=(tab.canvas?.mode??this.canvas?.mode)==='responsive';
    const dimensions=size??this.idealCardDimensions(card,width,natural,Math.min(this.availableCardWidth(width),width-gap*2,responsive?320:Infinity));
    return this.planCardPlacement(room,card,dimensions,target,tab,{expandable:this.expandableInsertionCanvas(profile),relocate,profile});
  }
  reportInsertionSpace(){
    window.alert(this.t("Kein freier Platz für die benötigte Kartengröße. Bitte das Geräteprofil prüfen oder die Dashboardmaße erhöhen.","There is no room for the required card size. Check the device profile or increase the dashboard dimensions."));
  }
  async placeNewCard(room,card){
    const tab=this.layout?.find(item=>item.rooms?.includes(room));
    const profile=this._deviceLayoutProfile;
    const natural=await this.measureInsertionCard(card);
    if(!tab||!this.layout?.includes(tab)||!tab.rooms.includes(room)||profile!==this._deviceLayoutProfile)return false;
    const plan=this.planNewCard(room,card,natural);
    if(!plan){this.reportInsertionSpace();return false;}
    delete card.deviceLayouts;
    this.applyCardPlacement(card,plan);
    this.queueInsertedCardFit(tab,room,card,!natural);
    return true;
  }
  async previewCardInsertion(room,card,change,size=null,onCancel=null){
    const profile=this._deviceLayoutProfile;
    const natural=size?null:await this.measureInsertionCard(card);
    if(profile!==this._deviceLayoutProfile||!this.layout?.some(tab=>tab.rooms?.includes(room))){onCancel?.();return;}
    const initial=this.planNewCard(room,card,natural,null,false,size);
    if(!initial){
      this.reportInsertionSpace();
      onCancel?.();
      return;
    }
    const {width,height}=initial;
    let plan=initial,drag=null,accepted=false,manual=false;
    const dialog=document.createElement('dialog');
    dialog.style.cssText='width:min(900px,94vw);max-height:90vh;overflow:auto;border:1px solid var(--divider-color,#999);border-radius:12px;background:var(--card-background-color,#fff);color:var(--primary-text-color,#222)';
    dialog.innerHTML=`<h2>${this.t("Einfügevorschau","Insertion preview")}</h2><p>${this.esc(card.title)} · ${this.esc(room.name)}</p>
      <div id="insertion-map" tabindex="0" aria-label="${this.t("Kartenposition mit den Pfeiltasten einstellen","Adjust card position with the arrow keys")}" style="position:relative;width:100%;aspect-ratio:${width}/${height};outline:1px solid var(--divider-color,#999)"></div>
      <p id="insertion-status" role="status"></p>
      <div class="actions"><button id="insertion-apply">${this.t("Einfügen","Insert")}</button><button id="insertion-reset" class="secondary">${this.t("Vorschlag zurücksetzen","Reset suggestion")}</button><button id="insertion-cancel" class="secondary">${this.t("Abbrechen","Cancel")}</button></div>`;
    this.shadowRoot.append(dialog);
    const map=dialog.querySelector('#insertion-map'),status=dialog.querySelector('#insertion-status');
    const apply=dialog.querySelector('#insertion-apply');
    const box=(position,label,style,ghost=false)=>`<div ${ghost?'data-insertion-ghost':''} style="position:absolute;box-sizing:border-box;overflow:hidden;left:${position.x/width*100}%;top:${position.y/height*100}%;width:${position.w/width*100}%;height:${position.h/height*100}%;padding:4px;font-size:12px;${style}">${this.esc(label)}</div>`;
    const draw=(candidate=plan.position,valid=true)=>{
      const existing=valid&&plan.moves.length?plan.moves:initial.occupied;
      map.innerHTML=existing.map(p=>box(p,p.c.title,'border:1px solid var(--divider-color,#999);background:var(--secondary-background-color,#eee);pointer-events:none')).join('')
        +box(candidate,card.title,'touch-action:none;cursor:grab;background:var(--card-background-color,#fff);border:2px dashed '+(valid?'var(--primary-color,#168fc0)':'var(--error-color,#c33)'),true);
      status.textContent=valid?(plan.moves.length?`${plan.moves.length} ${this.t("vorhandene Karten würden verschoben.","existing cards would move.")}`:this.t("Rahmen ziehen oder mit den Pfeiltasten verschieben.","Drag the frame or move it with the arrow keys.")):this.t("An dieser Stelle ist kein Platz.","There is no room at this position.");
      apply.disabled=!valid||!!drag;
    };
    const point=ev=>{
      const rect=map.getBoundingClientRect();
      return {x:(ev.clientX-rect.left)*width/rect.width,y:(ev.clientY-rect.top)*height/rect.height};
    };
    map.onpointerdown=ev=>{
      if(!ev.target.closest('[data-insertion-ghost]')||ev.button!==0||drag)return;
      const p=point(ev);
      drag={id:ev.pointerId,dx:p.x-plan.position.x,dy:p.y-plan.position.y,start:p,plan};
      map.setPointerCapture(ev.pointerId);
      apply.disabled=true;
    };
    const move=ev=>{
      if(drag?.id!==ev.pointerId)return;
      const p=point(ev);
      if(!drag.moved&&Math.hypot(p.x-drag.start.x,p.y-drag.start.y)<3)return;
      drag.moved=true;
      const target={x:Math.round(p.x-drag.dx),y:Math.round(p.y-drag.dy)};
      drag.next=this.planNewCard(room,card,natural,target,false,initial.position);
      if(drag.next)plan=drag.next;
      draw({...initial.position,...target},!!drag.next);
    };
    map.onkeydown=ev=>{
      const offsets={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
      const offset=offsets[ev.key];
      if(!offset||drag)return;
      ev.preventDefault();
      const step=ev.shiftKey?1:8;
      const target={x:plan.position.x+offset[0]*step,y:plan.position.y+offset[1]*step};
      const next=this.planNewCard(room,card,natural,target,false,initial.position);
      if(next){plan=next;manual=true;draw();}
      else status.textContent=this.t("An dieser Stelle ist kein Platz.","There is no room at this position.");
    };
    map.onpointermove=move;
    map.onpointerup=ev=>{
      if(drag?.id!==ev.pointerId)return;
      move(ev);
      if(drag.next)manual=true;
      plan=drag.next||drag.plan;
      drag=null;
      draw();
    };
    map.onlostpointercapture=()=>{
      if(!drag)return;
      plan=drag.plan;
      drag=null;
      draw();
    };
    dialog.querySelector('#insertion-reset').onclick=()=>{plan=initial;manual=false;draw();};
    dialog.querySelector('#insertion-cancel').onclick=()=>dialog.close();
    dialog.addEventListener('close',()=>{dialog.remove();if(!accepted)onCancel?.();},{once:true});
    apply.onclick=()=>{
      card.position=plan.position;
      delete card.deviceLayouts;
      this.commitCardInsertion(room,[card],plan.moves,new Set(!natural&&!size&&!manual?[card]:[]));
      accepted=true;
      dialog.close();
      change();
    };
    draw();
    showRotapfelDialog(dialog);
    return dialog;
  }
  planBatchInsertion(room,cards,naturalSizes=[]){
    if(!cards.length||room.cards.length+cards.length>100)return null;
    const originalByDraft=new Map(room.cards.map(card=>[{...card},card]));
    const draft={...room,cards:[...originalByDraft.keys()]};
    let plan,height=0;
    for(const [index,card] of cards.entries()){
      plan=this.planNewCard(draft,card,naturalSizes[index]);
      if(!plan)return null;
      delete card.deviceLayouts;
      this.applyCardPlacement(card,plan);
      draft.cards.push(card);
      height=Math.max(height,plan.height);
    }
    const moves=[...originalByDraft].filter(([copy,original])=>copy.position!==original.position)
      .map(([copy,c])=>({c,...copy.position}));
    return {width:plan.width,height,moves,draft};
  }
  async previewBatchInsertion(room,cards,change){
    const profile=this._deviceLayoutProfile;
    const naturalSizes=await Promise.all(cards.map(card=>this.measureInsertionCard(card)));
    if(profile!==this._deviceLayoutProfile||!this.layout?.some(tab=>tab.rooms?.includes(room)))return;
    const plan=this.planBatchInsertion(room,cards,naturalSizes);
    if(!plan){
      window.alert(this.t("Die Auswahl passt nicht vollständig in den Zielraum. Wähle weniger Karten oder einen anderen Raum.","The selection does not fit in the destination room. Select fewer cards or choose another room."));
      return;
    }
    const {width,height,draft,moves}=plan;
    const tab=this.layout.find(t=>t.rooms.includes(room));
    const positions=this.cardPositions(tab,this.effectiveCanvas(tab),draft,this.expandableInsertionCanvas());
    const movedIds=new Set(moves.map(({c})=>c.id));
    const inserted=new Set(cards);
    const dialog=document.createElement('dialog');
    dialog.style.cssText='width:min(900px,94vw);max-height:90vh;overflow:auto;border:1px solid var(--divider-color,#999);border-radius:12px;background:var(--card-background-color,#fff);color:var(--primary-text-color,#222)';
    dialog.innerHTML=`<h2>${this.t("Einfügevorschau","Insertion preview")}</h2><p>${cards.length} ${cards.length===1?this.t("Karte","card"):this.t("Karten","cards")} · ${this.esc(tab.name)} / ${this.esc(room.name)}</p>
      <p>${this.t("Gestrichelt: neue Karten.","Dashed outlines indicate new cards.")}${moves.length?' Farblich umrandet: verschobene Karten.':''}</p>
      <div style="position:relative;width:100%;aspect-ratio:${width}/${height};outline:1px solid var(--divider-color,#999)">
      ${positions.map(({c,x,y,w,h})=>{
        const border=inserted.has(c)?'2px dashed var(--primary-color,#168fc0)':movedIds.has(c.id)?'2px solid var(--primary-color,#168fc0)':'1px solid var(--divider-color,#999)';
        return `<div style="position:absolute;box-sizing:border-box;overflow:hidden;left:${x/width*100}%;top:${y/height*100}%;width:${w/width*100}%;height:${h/height*100}%;border:${border};padding:4px;font-size:12px">${this.esc(c.title)}</div>`;
      }).join('')}</div>
      <div class="actions"><button data-confirm>${this.t("Alle einfügen","Insert all")}</button><button class="secondary" data-cancel>${this.t("Abbrechen","Cancel")}</button></div>`;
    this.shadowRoot.append(dialog);
    dialog.addEventListener('close',()=>dialog.remove(),{once:true});
    dialog.querySelector('[data-cancel]').onclick=()=>dialog.close();
    dialog.querySelector('[data-confirm]').onclick=()=>{
      this.commitCardInsertion(room,cards,moves,new Set(cards.filter((_,index)=>!naturalSizes[index])));
      dialog.close();
      change();
    };
    showRotapfelDialog(dialog);
    return dialog;
  }
  commitCardInsertion(room,cards,moves,autoFit=new Set()){
    const before=moves.map(({c})=>({card:c,position:c.position}));
    const selected=this._selectedCards?.[room.id];
    for(const {c,x,y,w,h} of moves)c.position={...c.position,x,y,w,h};
    room.cards.push(...cards);
    const tab=this.layout?.find(item=>item.rooms?.includes(room));
    for(const card of autoFit)this.queueInsertedCardFit(tab,room,card,true);
    this._selectedCards={...this._selectedCards,[room.id]:cards[0].id};
    const after=room.cards.map(c=>[c,c.position]);
    this._undoInsertion={room,cards,before,after,selected};
  }
  undoCardInsertion(){
    const entry=this._undoInsertion;
    this._undoInsertion=null;
    if(!entry)return;
    const {room,cards,before,after,selected}=entry;
    const roomExists=this.layout?.some(tab=>tab.rooms?.includes(room));
    if(!roomExists||room.cards.length!==after.length||after.some(([c,position],index)=>
      room.cards[index]!==c||c.position!==position)){
      window.alert(this.t("Die Einfügung kann nach weiteren Layoutänderungen nicht rückgängig gemacht werden.","You can undo the insertion only before making further layout changes."));
      this.render();
      return;
    }
    room.cards=room.cards.filter(card=>!cards.includes(card));
    for(const card of cards)this._batchIds?.delete(card.id);
    for(const item of before){
      if(item.position===undefined)delete item.card.position;
      else item.card.position=item.position;
    }
    this._selectedCards={...this._selectedCards,[room.id]:room.cards.find(c=>c.id===selected)?.id||room.cards[0]?.id};
    this.dirty=true;
    this.render();
  }
  // Fit the external content INSIDE the frame; never resize the frame based on
  // card measurements. Both editors therefore display identical saved bounds.
  fitCanvasCards(container,observeSurface,previewHeight=0){
    if(!container)return;
    for(const tile of container.querySelectorAll('.position-tile')){
      // The positioning frame is the fixed geometry; fitting its contents
      // must never alter saved width/height during rendering.
      const slot=tile.querySelector('.external-card-slot');
      if(!slot){
        // Native previews are responsive and must fill the same frame without
        // letting their own minimum size expand the positioning rectangle.
        const preview=tile.querySelector('.card-preview');
        applyRotapfelCardDesign(measureRotapfelCard(slot?.firstElementChild)?.surface,preview,slot?._rotapfelDesign);
        if(preview){
          preview.style.setProperty('width','100%','important');
          preview.style.setProperty('height','100%','important');
          preview.style.setProperty('display','flex','important');
          preview.style.setProperty('visibility','visible','important');
          preview.style.setProperty('box-sizing','border-box','important');
          preview.style.setProperty('max-width','100%','important');
          preview.style.setProperty('max-height','100%','important');
          preview.style.setProperty('min-height','0','important');
          preview.style.setProperty('overflow','hidden','important');
        }
        continue;
      }
      const preview=tile.querySelector('.external-card-preview');
      if(preview){preview.style.cssText+=';height:100%;min-height:0;overflow:hidden;padding:0;position:relative';}
      const host=slot.firstElementChild;
      if(!host)continue;
      const width=Math.max(1,tile.clientWidth-2);
      const frameFit=tile.dataset.frameFit?rotapfelFrameFit(JSON.parse(tile.dataset.frameFit)):null;
      const stagingWidth=frameFit?.stageWidth??rotapfelCardStageWidth(tile.clientWidth,tile.clientHeight,
        !previewHeight&&slot.hasAttribute('data-energy-reflow'));
      Object.assign(slot.style,{position:'absolute',left:'0',top:'0',width:stagingWidth+'px',minWidth:stagingWidth+'px',maxWidth:'none',height:'auto',maxHeight:'none',overflow:'visible',transformOrigin:'0 0'});
      const measured=measureRotapfelCard(host);
      applyRotapfelCardDesign(measured?.surface,preview,slot._rotapfelDesign);
      observeSurface?.(slot,measured?.surface);
      if(previewHeight&&measured){
        const readableHeight=Math.ceil(measured.height*Math.min(1,width/measured.width))+2;
        const nextHeight=Math.max(previewHeight,readableHeight)+'px';
        if(tile.style.height!==nextHeight)tile.style.height=nextHeight;
      }
      const fit=measured&&calculateRotapfelFit(measured.width,measured.height,width,Math.max(1,tile.clientHeight-2));
      if(!fit){delete slot.dataset.fitWidth;delete slot.dataset.fitHeight;delete slot.dataset.fitScale;continue;}
      const scale=frameFit?fitStoredRotapfelScale(frameFit,slot,measured.surface,tile.clientWidth,tile.clientHeight):fit.scale;
      slot.style.transform=`scale(${scale})`;
      slot.dataset.fitWidth=String(measured.width);
      slot.dataset.fitHeight=String(measured.height);
      slot.dataset.fitScale=String(scale);
    }
  }
  queueInsertedCardFit(tab,room,card,relocate=false){
    if(tab&&card.type==='custom'){
      (this._insertedCardFits??=new WeakMap()).set(card,{tab,room,profile:this._deviceLayoutProfile,position:card.position,relocate});
    }
  }
  fitInsertedCard(slot,measured,apply){
    const id=slot.dataset.externalCard;
    const tab=this.layout?.find(item=>item.id===this.tabId);
    const room=tab?.rooms?.find(item=>item.cards?.some(card=>card.id===id));
    const card=room?.cards.find(item=>item.id===id);
    const request=card&&this._insertedCardFits?.get(card);
    if(!request||request.tab!==tab||request.room!==room||request.profile!==this._deviceLayoutProfile)return;
    if(card.position!==request.position){this._insertedCardFits.delete(card);return;}
    if(![measured.width,measured.height].every(n=>Number.isFinite(n)&&n>0))return;
    this._insertedCardFits.delete(card);
    const plan=this.planNewCard(room,card,{w:measured.width,h:measured.height},card.position,
      request.relocate);
    if(!plan){
      if(request.relocate)this.reportInsertionSpace();
      return;
    }
    const candidate=plan.position;
    if(['x','y','w','h'].every(key=>candidate[key]===card.position[key]))return;
    if(apply){
      if(!apply(card,candidate))return;
    }else{
      card.position={...card.position,...candidate};
      const tile=slot.closest('.position-tile');
      tile.style.left=candidate.x+'px';
      tile.style.top=candidate.y+'px';
      tile.style.width=candidate.w+'px';
      tile.style.height=candidate.h+'px';
    }
    const undoPosition=this._undoInsertion?.after?.find(([item])=>item===card);
    if(undoPosition&&undoPosition[1]===request.position)undoPosition[1]=card.position;
    this.dirty=true;
    return true;
  }
  watchCanvasPreview(){
    this._canvasCardObserver?.disconnect();
    this._canvasCardObserver=null;
    const canvas=this.shadowRoot.querySelector('.canvas-preview');
    if(!canvas)return;
    this.editorBackground(canvas,this.layout?.find(item=>item.id===this.tabId),'_editorImage');
    let queued=false;
    const fit=()=>{
      if(queued)return;
      queued=true;
      requestAnimationFrame(()=>{
        queued=false;
        if(!canvas.isConnected)return;
        this.fitCanvasCards(canvas);
        let resized=false;
        if(!this._positionEditor)for(const slot of hosts.keys()){
          const w=Number(slot.dataset.fitWidth),h=Number(slot.dataset.fitHeight);
          if(w>0&&h>0&&this.fitInsertedCard(slot,{width:w,height:h}))resized=true;
        }
        if(resized){
          const height=Math.max(Number(canvas.closest('.preview-viewport').dataset.height),
            ...[...canvas.querySelectorAll('.position-tile')].map(tile=>tile.offsetTop+tile.offsetHeight+16));
          if(this.expandableInsertionCanvas()){
            canvas.style.height=height+'px';
            canvas.parentElement.style.height=height+'px';
            canvas.closest('.preview-viewport').dataset.height=height;
            this._applyPreviewZoom?.();
          }
          this.fitCanvasCards(canvas);
        }
      });
    };
    const resize=new ResizeObserver(fit),hosts=new Map();
    const observe=slot=>{
      const previous=hosts.get(slot),host=slot.firstElementChild;
      if(previous===host)return;
      if(previous)resize.unobserve(previous);
      if(host)resize.observe(host);
      hosts.set(slot,host);
    };
    const mutations=new MutationObserver(records=>{
      for(const {target} of records)observe(target);
      fit();
    });
    for(const slot of canvas.querySelectorAll('.external-card-slot')){
      observe(slot);
      mutations.observe(slot,{childList:true});
    }
    this._canvasCardObserver={disconnect(){resize.disconnect();mutations.disconnect();}};
    fit();
  }
  // Standard dimensions: explicit card options first, then the card's own
  // declared defaults, then an isolated unscaled render. Never infer a
  // 'native' size from the already scaled positioning frame.
  async standardExternalSize(card,frameWidth){
    const cfg=card.custom_config||{};
    const numeric=(obj,keys)=>{for(const k of keys){
      const n=Number(obj?.[k]);if(Number.isFinite(n)&&n>0)return n;
    }return null;};
    const widthKeys=['width','card_width','default_width','min_width'];
    const heightKeys=['height','card_height','default_height','min_height'];
    let w=numeric(cfg,widthKeys),h=numeric(cfg,heightKeys);
    const tag=cfg.type?.replace(/^custom:/,'');
    if(!tag)return null;
    if(card.variant!=='ha-native'&&!await this.ensureGenericCustomResource(tag))return null;
    const ctor=customElements.get(tag);
    const defaults=ctor?.defaultConfig||ctor?.defaults||ctor?.DEFAULT_CONFIG||{};
    w??=numeric(defaults,widthKeys);
    h??=numeric(defaults,heightKeys);
    if(w&&h)return {w,h,source:'configuration'};
    // Isolated card, outside any scaled preview. Responsive cards do not
    // expose a unique width; use a stable host width for their measurement.
    const probe=document.createElement('div');
    probe.style.cssText='position:fixed;left:-10000px;top:0;visibility:hidden;pointer-events:none;width:max-content;max-width:none;contain:layout style;z-index:-1';
    const native=card.variant==='ha-native'&&card.type==='custom';
    const helpers=native?await this.nativeCardHelpers():null;
    const host=native?helpers.createCardElement(structuredClone(cfg)):document.createElement(tag);
    const probeWidth=rotapfelCardStageWidth(w??(native&&frameWidth?frameWidth-2:undefined));
    host.style.cssText=`display:block;width:${probeWidth}px;max-width:none`;
    probe.append(host);this.shadowRoot.append(probe);
    try{
      if(typeof host.setConfig!=='function')return null;
      if(!native)host.setConfig(rotapfelCardRenderConfig(cfg));host.hass=this._hass;
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      if(host.updateComplete)await Promise.race([host.updateComplete,new Promise(resolve=>setTimeout(resolve,800))]);
      // A native host may exist before it creates its inner card. Sample
      // for a bounded number of frames before using a host-only measurement.
      let measured=measureRotapfelCard(host);
      for(let attempt=0;native&&attempt<15&&(!measured||measured.surface===host);attempt++){
        await new Promise(resolve=>requestAnimationFrame(resolve));
        measured=measureRotapfelCard(host);
      }
      if(!w&&measured?.width>50)w=measured.width;
      if(!h&&measured?.height>40)h=measured.height;
      return w&&h?{w,h,source:'rendered'}:null;
    }catch{return null;}
    finally{probe.remove();}
  }
  idealCardDimensions(card,width,natural=null,maxWidth=this.availableCardWidth(width)){
    const name=String(card.title||card.name||'');
    let w= Math.max(180,Math.min(360,112+name.length*7)),h=86;
    if(card.type==='label'){w=card.variant==='label-vertical'?76:Math.max(100,Math.min(600,40+name.length*11));h=card.variant==='label-vertical'?Math.max(100,40+name.length*11):60;}
    else if(card.type==='custom'){w=320;h=100;}
    if(natural?.w>0&&natural?.h>0){
      const contentWidth=Math.min(natural.w,Math.max(1,maxWidth-4));
      w=contentWidth+4;
      h=Math.ceil(natural.h*contentWidth/natural.w)+4;
    }
    const fitted=Math.min(maxWidth,w);
    return {w:Math.round(fitted),h:this.minimumFrameHeight(Math.ceil(h))};
  }
  // Move cards only when necessary, preserving the current order and positions.
  // The frame fit must never silently introduce an overlap.
  // One surface and coordinate system for the visual frame and explicit layout fit.
  positionSurface(tile,slot,measured){
    if(!measured)return null;
    const face=measured.localName==='ha-card'?measured:this.cardModSurface(slot.firstElementChild);
    const edge=face?.isConnected&&face.offsetWidth&&face.offsetHeight?face:measured;
    const frame=tile.getBoundingClientRect(),surface=edge.getBoundingClientRect();
    const zoomX=frame.width/tile.offsetWidth,zoomY=frame.height/tile.offsetHeight;
    if(!zoomX||!zoomY||!surface.width||!surface.height)return null;
    const overflow=rotapfelSurfaceOverflow(edge);
    const scale=Number(slot.dataset.fitScale)||1;
    return {frame,zoomX,zoomY,edge,extraW:overflow.x*scale,extraH:overflow.y*scale,
      left:(surface.left-frame.left)/zoomX,top:(surface.top-frame.top)/zoomY,
      right:(surface.right-frame.left)/zoomX,bottom:(surface.bottom-frame.top)/zoomY};
  }
  measuredFrameFit(tile,slot,old){
    const scale=Number(slot?.dataset.fitScale);
    if(!(scale>0))return null;
    const measured=measureRotapfelCard(slot.firstElementChild);
    if(!measured)return null;
    const bounds=this.positionSurface(tile,slot,measured.surface);
    if(!bounds)return null;
    const {frame,zoomX,zoomY}=bounds,stage=slot.getBoundingClientRect();
    const borderRight=tile.offsetWidth-tile.clientWidth-tile.clientLeft;
    const borderBottom=tile.offsetHeight-tile.clientHeight-tile.clientTop;
    // The layout uses whole CSS pixels. Ignore sub-pixel rounding noise.
    const visibleW=this.minimumFrameWidth(Math.ceil(bounds.right+bounds.extraW+borderRight-.05));
    const visibleH=this.minimumFrameHeight(Math.ceil(bounds.bottom+bounds.extraH+borderBottom-.05));
    const w=old.w-visibleW>2?visibleW:old.w;
    const h=old.h-visibleH>2?visibleH:old.h;
    const frameFit=rotapfelFrameFit({
      stageWidth:parseFloat(slot.style.width),scale,
      insetX:Math.max(0,(stage.left-frame.left)/zoomX),
      insetY:Math.max(0,(stage.top-frame.top)/zoomY)
    });
    if(!frameFit)return null;
    return {w,h,frameFit,bounds};
  }
  autoFitExternalFrames(tab,overlay,positions,update,onlyCardId=null,preserveVisible=false){
    const tiles=[...overlay.querySelectorAll('.position-tile[data-id]')];
    const all=(tab.rooms||[]).flatMap(r=>r.cards||[]);
    const width=Number(this.effectiveCanvas(tab).width)||1920;
    const height=Number(this.effectiveCanvas(tab).height)||1080;
    let count=0;
    for(const tile of tiles){
      const card=all.find(c=>c.id===tile.dataset.id);
      if(onlyCardId&&card?.id!==onlyCardId)continue;
      if(!card)continue;
      const old=positions.get(card.id);
      if(!old)continue;
      const slot=tile.querySelector('.external-card-slot');
      const measuredW=Number(slot?.dataset.fitWidth),measuredH=Number(slot?.dataset.fitHeight),scale=Number(slot?.dataset.fitScale);
      if(![measuredW,measuredH,scale].every(v=>Number.isFinite(v)&&v>0))continue;
      if(preserveVisible){
        const fit=this.measuredFrameFit(tile,slot,old);
        if(!fit||(fit.w===old.w&&fit.h===old.h))continue;
        const {w,h,frameFit}=fit;
        if(update(card,{...old,w,h,frameFit})!==false)count++;
        continue;
      }
      const desiredW=Math.max(76,Math.ceil(measuredW*scale)+2+Math.max(0,tile.offsetWidth-tile.clientWidth));
      const desiredH=this.minimumFrameHeight(Math.ceil(measuredH*scale)+2+Math.max(0,tile.offsetHeight-tile.clientHeight));
      const fittedH=this.editingProfiles()[this._deviceLayoutProfile||'fire_hd']?.fixed===false?desiredH:Math.min(height,desiredH);
      if(!Number.isFinite(fittedH)||!Number.isFinite(desiredW))continue;
      if(Math.abs(desiredW-old.w)>2||Math.abs(fittedH-old.h)>2){
        const proposed={...old,w:desiredW,h:fittedH};
        const others=[...positions].filter(([id])=>id!==card.id).map(([,q])=>q);
        const dynamic=this.editingProfiles()[this._deviceLayoutProfile||'fire_hd']?.fixed===false;
        const free=q=>q.x>=0&&q.y>=0&&q.x+q.w<=width&&(dynamic||q.y+q.h<=height)&&!others.some(t=>this.rectanglesOverlap(q,t,0));
        if(!free(proposed)){
          const xs=[0,old.x,...others.map(q=>q.x+q.w)];
          const ys=[0,old.y,...others.map(q=>q.y+q.h)];
          const candidates=xs.flatMap(x=>ys.map(y=>({...proposed,x,y}))).filter(free);
          candidates.sort((a,b)=>Math.abs(a.x-old.x)+Math.abs(a.y-old.y)-Math.abs(b.x-old.x)-Math.abs(b.y-old.y));
          if(!candidates.length)continue;
          Object.assign(proposed,candidates[0]);
        }
        if(update(card,proposed)===false)continue;

        
        if(positions.get(card.id)!==old)count++;
      }
    }
    return count;
  }
  // Alpha 13.5.15: one shared frame generator for both canvas views.
  // The positioning editor adds only its resize grip; card content and
  // coordinate geometry use the same markup as the layout preview.
  renderCanvasTile(c,room,q,editing=false){
    const e=v=>this.esc(v);
    const attrs=editing?`data-id="${e(c.id)}"`:`title="${e(room.name)} – ${e(c.title)}"`;
    const size=`height:${q.h}px;z-index:${Math.max(0,Math.round(Number(c.position?.z)||0))}`;
    const frameFit=q.w===c.position?.w&&q.h===c.position?.h?rotapfelFrameFit(c.position.frameFit):null;
    const fitAttr=frameFit?`data-frame-fit="${e(JSON.stringify(frameFit))}"`:'';
    return `<div class="position-tile" ${attrs} ${fitAttr} style="left:${q.x}px;top:${q.y}px;width:${q.w}px;${size}">${this.renderPreview(c)}${editing?`<div class="position-drag-handle" title="${this.t("Karte einzeln ziehen","Drag individual card")}"></div><div class="position-resize-edge position-resize-right" data-resize-axis="x" title="${this.t("Nur Breite ändern","Resize width only")}"></div><div class="position-resize-edge position-resize-bottom" data-resize-axis="y" title="${this.t("Nur Höhe ändern","Resize height only")}"></div><div class="position-resize" data-resize-axis="xy" title="${this.t("Breite und Höhe ändern","Resize width and height")}"></div>`:''}</div>`;
  }
  layoutMiniaturesKey(){
    return 'rotapfel-layout-miniatures:'+this.editing;
  }
  layoutMiniaturesEnabled(){
    try{return localStorage.getItem(this.layoutMiniaturesKey())==='true';}catch{return false;}
  }
  renderLayoutMiniatures(){
    if(!this.layoutMiniaturesEnabled())return '';
    const e=value=>this.esc(value);
    const expandable=this.expandableInsertionCanvas();
    return `<div class="layout-miniatures">${(this.layout||[]).map(tab=>{
      const cv=this.effectiveCanvas(tab);
      const width=Math.max(320,Number(cv.width)||1920);
      const baseHeight=Math.max(240,Number(cv.height)||1080);
      const rooms=(tab.rooms||[]).map(room=>{
        const cards=this.cardPositions(tab,cv,room,expandable);
        const height=expandable?Math.max(baseHeight,...cards.map(card=>card.y+card.h+16)):baseHeight;
        const title=room.id===tab.id+'-direct'?this.t("Direkte Tab-Karten","Direct tab cards"):room.name;
        return `<figure data-miniature-room="${e(room.id)}"><figcaption>${e(title)}</figcaption><div class="layout-miniature-canvas" style="aspect-ratio:${width}/${height}">${cards.map(({c,x,y,w,h})=>
          `<span title="${e(c.title)}" style="left:${100*x/width}%;top:${100*y/height}%;width:${100*w/width}%;height:${100*h/height}%">${e(c.title)}</span>`
        ).join('')}</div></figure>`;
      });
      return `<section data-miniature-tab="${e(tab.id)}"><strong>${e(tab.name)}</strong>${rooms.join('')||`<p>${this.t("Keine Räume","No rooms")}</p>`}</section>`;
    }).join('')}</div>`;
  }
  areaScopes(tab, includeDirect=false){
    const rooms=tab.rooms||[];
    const directId=tab.id+'-direct';
    if(rooms.some(room=>room.id===directId))return rooms;
    const hasFrames=Object.values(tab.areaFrames||{}).some(frames=>frames.length);
    return includeDirect||hasFrames
      ?[...rooms,{id:directId,name:this.t("Direkter Tab-Bereich","Direct tab area"),cards:[]}]
      :rooms;
  }
  areaFrameOwner(tab,room){
    return room&&room.id!==tab.id+'-direct'?room:tab;
  }
  areaFramesFor(tab,room,profile=this._deviceLayoutProfile||'fire_hd'){
    return this.areaFrameOwner(tab,room).areaFrames?.[profile]||[];
  }
  renderCanvasPreview(t,cv){
    if(cv.mode!=='fixed')return '';
    const e=s=>this.esc(s),width=Number(cv.width);
    const gap=Number(cv.gap)||0,cols=Number(cv.columns)||12,pitch=(width-(cols-1)*gap)/cols+gap;
    const rooms=this.areaScopes(t);
    const activeRoom=rooms.find(r=>r.id===this._activeRoomByTab?.[t.id])||rooms.find(r=>r.showInNavigation!==false)||rooms[0];
    const expandable=this.expandableInsertionCanvas();
    const scopes=[activeRoom,...rooms.filter(room=>room!==activeRoom&&room.id===t.id+'-direct')].filter(Boolean);
    const positions=scopes.flatMap(room=>this.cardPositions(t,cv,room,expandable));
    const frames=scopes.flatMap(room=>this.areaFramesFor(t,room));
    const height=Math.max(Number(cv.height),...(expandable?[...positions,...frames].map(p=>p.y+p.h+16):[]));
    const roomSelect=rooms.length?`<label class="room-preview-picker">${this.t("Raum anzeigen","Show room")}<select id="active-room-preview">${rooms.map(r=>`<option value="${e(r.id)}" ${r.id===activeRoom?.id?'selected':''}>${e(r.id===t.id+'-direct'?this.t('Direkte Tab-Karten','Direct tab cards'):r.name)}</option>`).join('')}</select></label>`:'';
    return `<div class="toolbar"><h3>${this.t("Raumübersicht –","Room overview –")} ${e(activeRoom?.id===t.id+'-direct'?this.t('Direkte Tab-Karten','Direct tab cards'):activeRoom?.name||this.t("Kein Raum","No room"))}</h3><span class="muted">${width} × ${height} ${this.t("CSS-px · nur aktiver Raum","CSS px · active room only")}</span></div><div class="room-preview-controls">${roomSelect}<span class="muted">${this._roomTestMode?this.t("Testmodus: Karten direkt bedienen. Änderungen an Geräten sind echt.","Test mode: Use cards directly. Actions affect real devices."):this.t("Andere Räume bleiben gespeichert und können oben ausgewählt werden.","Use the selector above to preview another room.")}</span></div><div class="preview-zoom-controls"><label for="preview-zoom">${this.t("Ansicht","View")}</label><select id="preview-zoom" aria-label="${this.t('Zoom der Raumvorschau','Room preview zoom')}"><option value="auto">${this.t("Standard: max. 50 % (einpassen)","Default: fit up to 50%")}</option>${[25,33,50,67,75,100].map(n=>`<option value="${n}">${n} %</option>`).join('')}</select><span class="zoom-status" id="preview-zoom-status"></span></div><div class="preview-viewport" id="preview-viewport" data-width="${width}" data-height="${height}"><div class="preview-scaled" id="preview-scaled" style="width:${width}px;height:${height}px"><div class="canvas-preview ${this._roomTestMode?'room-test-mode':''}" style="width:${width}px;height:${height}px;background-size:${pitch}px ${pitch}px">${frames.map(frame=>renderRotapfelAreaFrame(frame).outerHTML).join('')}${positions.map(({c,room,x,y,w,h})=>this.renderCanvasTile(c,room,{x,y,w,h})).join('')}</div></div></div><div class="preview-zoom-hint">${this.t("Nur die Vorschau wird skaliert – X/Y-Positionen, Kartengrößen und gespeicherte Layoutdaten bleiben unverändert.","Preview zoom preserves X/Y positions, card sizes and saved layout data.")}</div>`;
  }
  navigationFeedbackAreas(){
    const apply=['apply','Übernehmen','Apply'],cancel=['cancel','Abbrechen','Cancel'];
    const navigate=[['sidebar','Seitenleiste öffnen','Open sidebar'],['tab','Tab wechseln','Switch tab'],['room','Raum wechseln','Switch room'],
      ['link','Direktlink öffnen','Open direct link'],['idle','Automatisch zum Startbildschirm zurückkehren','Return to start screen automatically']];
    const style=(key,de,en)=>[
      ['style','Stil','Style'],['font','Schriftgröße','Font size'],['padding','Innenabstand','Padding'],['color','Schriftfarbe','Text color'],
      ['active','Aktive Schriftfarbe','Active text color'],['bar','Leistenhintergrund','Bar background'],['item','Elementhintergrund','Item background'],
      ['selected','Aktiver Hintergrund','Selected background'],['default','Standardfarbe verwenden','Use default color']
    ].map(([code,a,b])=>[key+code,de+' · '+a,en+' · '+b]);
    return [
      ['appearance','Darstellung und Hintergrund','Appearance and background',[
        ['dashboard','Dashboard-Darstellung öffnen','Open dashboard appearance'],['tab','Tab-Darstellung öffnen','Open tab appearance'],
        ['inherit','Dashboard-Hintergrund übernehmen','Use dashboard background'],['theme','Theme-Farbe verwenden','Use theme color'],
        ['color','Hintergrundfarbe wählen','Choose background color'],['path','Bildpfad eingeben','Enter image path'],['browse','HA-Medien durchsuchen','Browse HA media'],
        ['folder','Medienordner öffnen','Open media folder'],['parent','Zum übergeordneten Ordner','Go to parent folder'],['select','Bild auswählen','Choose image'],
        ['upload','Bild hochladen','Upload image'],['fit','Bildfüllung ändern','Change image fit'],['position','Bildposition ändern','Change image position'],
        ['repeat','Wiederholung ändern','Change repeat mode'],['opacity','Bilddeckkraft regeln','Adjust image opacity'],['label','Tab-Beschriftung ändern','Change tab label'],apply,cancel]],
      ['navigation','Navigation','Navigation',[
        ['configure','Navigation konfigurieren','Configure navigation'],['kiosk','Kiosk-Modus umschalten','Toggle kiosk mode'],
        ['mode','Tab-Navigation wählen','Choose tab navigation'],['placement','Navigationsleiste positionieren','Position navigation bar'],
        ['label','Tab-Beschriftung ändern','Change tab label'],['show','Raumauswahl ein- oder ausblenden','Show or hide room selection'],
        ...style('nav','Dashboard-Navigation','Dashboard navigation'),...style('rooms','Raumtabs','Room tabs'),
        ['return','Rückkehr nach Inaktivität umschalten','Toggle idle return'],['delay','Dauer einstellen','Set delay'],['unit','Zeiteinheit wählen','Select time unit'],
        ['start','Start-Tab wählen','Select start tab'],['startRoom','Start-Raum wählen','Select start room'],...navigate,apply,cancel]],
      ['published','Veröffentlichtes Dashboard','Published dashboard',[
        ['open','Dashboard öffnen','Open dashboard'],...navigate,['refresh','Dashboard aktualisieren','Refresh dashboard'],
        ['scroll','Ansicht scrollen','Scroll view'],['tap','Karte antippen','Tap card'],['double','Karte doppelt antippen','Double-tap card'],
        ['hold','Karte gedrückt halten','Hold card'],['swipe','Auf der Karte wischen','Swipe on card'],['control','Kartenregler bedienen','Adjust card control'],
        ['back','Zurück navigieren','Navigate back'],['activity','Rückkehr durch Bedienung verzögern','Restart idle timer with activity']]]
    ];
  }
  bindPreviewZoom(){
    const root=this.shadowRoot,viewport=root.querySelector('#preview-viewport'),select=root.querySelector('#preview-zoom');
    if(!viewport||!select)return;
    const scaled=root.querySelector('#preview-scaled'),status=root.querySelector('#preview-zoom-status');
    const tab=this.layout?.find(t=>t.id===this.tabId);
    if(tab&&scaled){
      const presentation=this.presentationFor({tabs:this.layout,canvas:this.canvas},tab);
      const german=this.t('de','en')==='de';
      const nav=renderRotapfelNavigation(presentation,{german,preview:true,wide:viewport.dataset.width>=870});
      const rooms=renderRotapfelRoomTabs(rotapfelNavigationRooms(tab.rooms||[]),root.querySelector('#active-room-preview')?.value,presentation,{german});
      const style=document.createElement('style');style.textContent=rotapfelNavigationCss;
      scaled.classList.add('rotapfel-navigation-layout');
      scaled.append(style,...[nav,rooms].filter(Boolean));
    }
    const width=Number(viewport.dataset.width);
    // The zoom is local to the editor, never included in save_layout.
    select.value=this._previewZoomMode||'auto';
    const apply=()=>{
      if(!viewport.isConnected)return;
      const height=Number(viewport.dataset.height);
      const available=viewport.clientWidth;
      if(!available)return;
      const mode=select.value;
      // Default preview: never exceed 50%, and shrink further to fit both axes.
      // Manual percentages remain available in the selector.
      const availableHeight=Math.max(160,window.innerHeight-viewport.getBoundingClientRect().top-24);
      const scale=mode==='auto'?Math.min(.5,available/width,availableHeight/height):Number(mode)/100;
      const displayWidth=Math.ceil(width*scale),displayHeight=Math.ceil(height*scale);
      scaled.style.transform=`scale(${scale})`;
      viewport.style.height=displayHeight+'px';
      viewport.style.overflowX=displayWidth>available?'auto':'hidden';
      // The transformed element keeps its original layout width; the scrollable spacer
      // provides the correct scroll extent without changing original card coordinates.
      scaled.style.marginBottom=-(height-displayHeight)+'px';
      status.textContent=`${Math.round(scale*100)} % · ${this.t("Vorschau","Preview")} ${displayWidth} × ${displayHeight} px`;
    };
    select.addEventListener('change',()=>{this._previewZoomMode=select.value;apply();});
    this._previewResizeObserver=new ResizeObserver(apply);
    this._previewResizeObserver.observe(viewport);
    this._applyPreviewZoom=apply;
    apply();
  }
  syncManagerTheme(){
    const dark=this._hass?.themes?.darkMode??this._hass?.selectedTheme?.dark;
    this.toggleAttribute('data-manager-dark',!!dark||!!this.editing&&this.theme==='dark');
  }
  // Move references only. The identity, saved bounds and navigation paths travel with each object.
  bindOrder(nodes,items,commit,numbered=false){
    const rows=[...nodes];
    let dragged=null;
    const move=(from,to)=>{
      if(from===to||from<0||to<0||to>=items.length)return;
      const next=items.slice();
      next.splice(to,0,...next.splice(from,1));
      commit(next,to);
    };
    rows.forEach((row,i)=>{
      row.draggable=true;
      row.ondragstart=ev=>{
        if(ev.target.closest('input')){ev.preventDefault();return;}
        dragged=i;ev.dataTransfer.effectAllowed='move';ev.dataTransfer.setData('text/plain',String(i+1));
      };
      row.ondragend=()=>{dragged=null;};
      row.ondragover=ev=>{if(dragged!==null)ev.preventDefault();};
      row.ondrop=ev=>{
        if(dragged===null)return;
        ev.preventDefault();move(dragged,i);dragged=null;
      };
      const tools=document.createElement('span');
      tools.className='order-tools';
      tools.onclick=tools.onkeydown=e=>e.stopPropagation();
      for(const delta of [-1,1]){
        const b=document.createElement('button');
        b.type='button';b.className='secondary';b.textContent=delta<0?'←':'→';
        b.title=delta<0?this.t('Nach vorne','Move earlier'):this.t('Nach hinten','Move later');
        b.setAttribute('aria-label',b.title+' · '+(items[i].title||items[i].name||i+1));
        b.disabled=i+delta<0||i+delta>=items.length;
        b.onclick=()=>move(i,i+delta);tools.append(b);
      }
      if(numbered){
        const field=document.createElement('input');
        field.type='number';field.min='1';field.max=String(items.length);field.value=String(i+1);
        field.setAttribute('aria-label',this.t('Position von ','Position of ')+(items[i].title||i+1));
        field.oninput=()=>field.setCustomValidity('');
        field.onchange=()=>{
          const n=field.valueAsNumber;
          if(!Number.isInteger(n)||n<1||n>items.length){
            field.setCustomValidity(this.t('Ganze Zahl von 1 bis ','Whole number from 1 to ')+items.length);
            field.reportValidity();return;
          }
          // Rebuilding the table can synchronously blur the field and fire change again.
          if(n!==i+1)field.onchange=null;
          move(i,n-1);
        };
        field.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();field.onchange?.();}};
        tools.prepend(field);
      }
      if(row.matches('button')){
        const wrap=document.createElement('div');wrap.className='order-tab';
        row.replaceWith(wrap);wrap.append(row,tools);
      }else row.append(tools);
    });
  }
  positionFeedbackAreas(){
    const frames=this.frameFeedbackActions();
    return [
      ['position','Positionierungsfläche','Positioning canvas',[
        ['room','Raum oder direkte Tab-Karten wählen','Choose room or direct tab cards'],['roomTab','Raumtab antippen','Tap room tab'],
        ['drawer','Mobile Navigation öffnen','Open mobile navigation'],['closeDrawer','Navigation schließen','Close navigation'],
        ['outside','Zum Schließen außerhalb tippen','Tap outside to dismiss'],['navigation','Navigation konfigurieren','Configure navigation'],
        ['options','Kartenoptionen öffnen','Open card options'],['closeOptions','Optionen schließen','Close options'],['section','Werkzeugbereich aufklappen','Expand tool section'],
        ['scroll','Scrollmodus aktivieren','Enable scroll mode'],['swipe','Fläche mit dem Finger verschieben','Swipe to pan canvas'],
        ['touch','Verschiebemodus aktivieren','Enable touch move mode'],['touchSelect','Touch-Auswahlmodus umschalten','Toggle touch selection mode'],
        ['mobileAll','Mobil alle auswählen','Select all on mobile'],['test','Testen starten','Start live test'],['stop','Test beenden','End live test'],
        ['tapTest','Karte im Test antippen','Tap card in test'],['holdTest','Karte im Test gedrückt halten','Hold card in test'],['doubleTest','Im Test doppelt tippen','Double-tap in test'],
        ['fit','Ansicht einpassen','Fit view'],['zoom','Zoom in Prozent ändern','Change zoom percentage'],['grid','Raster umschalten','Toggle grid'],
        ['pitch','Rastergröße ändern','Change grid size'],['snap','Magnet umschalten','Toggle snap'],['guides','Hilfslinien umschalten','Toggle guides'],
        ['alt','Mit Alt oder Option frei ziehen','Drag freely with Alt or Option'],['autoFit','Rahmen automatisch anpassen','Fit frame automatically'],
        ['undo','Rückgängig','Undo'],['redo','Wiederholen','Redo'],['undoKey','Strg/Cmd + Z','Ctrl/Cmd + Z'],
        ['redoKey','Strg/Cmd + Umschalt + Z','Ctrl/Cmd + Shift + Z'],['redoY','Strg/Cmd + Y','Ctrl/Cmd + Y'],
        ['select','Karte aus Liste auswählen','Select card from list'],['tap','Karte anklicken oder antippen','Click or tap card'],
        ['ctrl','Mehrfachauswahl mit Strg/Cmd + Klick','Multi-select with Ctrl/Cmd + click'],['shift','Bereich mit Umschalt + Klick auswählen','Select range with Shift + click'],
        ['all','Alle Karten auswählen','Select all cards'],['none','Auswahl aufheben','Clear selection'],['move','Karte verschieben durch Ziehen','Drag card to move'],
        ['touchMove','Karte mit Finger ziehen','Drag card by touch'],['moveSelection','Auswahl ziehen','Drag selection'],['moveGroup','Gruppe an einer Karte ziehen','Drag group by a card'],
        ['right','Breite am rechten Rand ziehen','Drag right edge to resize width'],['bottom','Höhe am unteren Rand ziehen','Drag bottom edge to resize height'],
        ['corner','Größe an der Ecke ändern','Drag corner to resize'],['cancelDrag','Ziehen abbrechen','Cancel drag'],
        ['x','X-Position eingeben','Enter X position'],['y','Y-Position eingeben','Enter Y position'],['w','Breite eingeben','Enter width'],['h','Höhe eingeben','Enter height'],
        ['apply','Position und Größe übernehmen','Apply position and size'],['activeFit','Rahmen anpassen – aktive Karte','Fit frame – active card'],
        ['selectedFit','Rahmen anpassen – Auswahl','Fit frames – selection'],['default','Auf Standardgröße zurücksetzen','Reset to default size'],
        ['matchW','Gleiche Breite','Match width'],['matchH','Gleiche Höhe','Match height'],['match','Gleiche Größe','Match size'],
        ['percent','Prozentwert einstellen','Set scale percentage'],['scale','Auswahl skalieren','Scale selection'],
        ['ideal','Ideale Größe – Auswahl','Ideal size – selection'],['idealAll','Ideale Größe – alle Karten','Ideal size – all cards'],
        ['order','Kartenreihenfolge öffnen','Open card order'],['dragOrder','Karten durch Ziehen sortieren','Drag to reorder cards'],
        ['earlier','Karte nach vorne','Move card earlier'],['later','Karte nach hinten','Move card later'],['number','Position als Zahl eingeben','Enter order number'],
        ['columns','Spalten wählen','Choose columns'],['direction','Zeilen- oder Spaltenrichtung wählen','Choose row or column order'],
        ['preview','Anordnung prüfen','Preview arrangement'],['accept','Anordnung übernehmen','Apply arrangement'],['discard','Anordnung abbrechen','Cancel arrangement'],
        ['push','Nachbarkarten automatisch weiterschieben','Push neighboring cards automatically'],['gap','Abstand einstellen','Set arrangement spacing'],
        ['dissolve','Gruppen beim Anordnen auflösen','Dissolve groups when arranging'],['inside','Anordnung innerhalb der Gruppen wählen','Choose arrangement within groups'],
        ['space','Flächennutzung ändern','Change use of space'],['auto','Auswahl automatisch anordnen','Arrange selection automatically'],['autoAll','Alle Karten automatisch anordnen','Arrange all cards automatically'],
        ['distribution','Verteilungsmodus wählen','Choose distribution mode'],['alignment','Ausrichtung bei festem Abstand ändern','Align with fixed spacing'],
        ['horizontal','Horizontal verteilen','Distribute horizontally'],['vertical','Vertikal verteilen','Distribute vertically'],
        ['alignLeft','Links ausrichten','Align left'],['alignCenter','Horizontal mittig','Center horizontally'],['alignRight','Rechts ausrichten','Align right'],
        ['alignTop','Oben ausrichten','Align top'],['alignMiddle','Vertikal mittig','Center vertically'],['alignBottom','Unten ausrichten','Align bottom'],
        ['group','Auswahl gruppieren','Group selection'],['ungroup','Gruppe auflösen','Ungroup'],['ungroupAll','Alle Gruppen auflösen','Ungroup all'],
        ['back','Ganz nach hinten','Send to back'],['down','Eine Ebene zurück','Send backward'],['up','Eine Ebene vor','Bring forward'],['front','Ganz nach vorne','Bring to front'],
        ...frames,['escape','Mit Escape schließen','Close with Escape'],['exit','Zurück zum Layout-Editor','Back to layout editor']]],
      ['frames','Bereichsrahmen','Area frames',frames]
    ];
  }
  bindLayoutOrder(root,tab,change){
    const rooms=(tab.rooms||[]).filter(r=>r.id!==tab.id+'-direct');
    this.bindOrder(root.querySelectorAll('.tabs [data-tab]'),this.layout,next=>{
      let rank=Math.max(-1,...this.layout.map(t=>Number.isSafeInteger(t.routeRank)?t.routeRank:-1));
      for(const t of this.layout)if(!Number.isSafeInteger(t.routeRank))t.routeRank=++rank;
      this.layout=next;change();
    });
    this.bindOrder([...root.querySelectorAll('[data-fut-scope]')].filter(el=>el.dataset.futScope!==tab.id+'-direct'),rooms,next=>{
      let n=0;tab.rooms=tab.rooms.map(r=>rooms.includes(r)?next[n++]:r);change();
    });
    const room=tab.rooms?.find(r=>r.id===this._activeRoomByTab?.[tab.id])||tab.rooms?.[0];
    if(room){
      const tiles=[...root.querySelectorAll('.fut-cards .room-card-item')];
      const shown=tiles.map(el=>room.cards.find(c=>c.id===el.dataset.card));
      this.bindOrder(tiles,shown,next=>{
        room.cards=next;this._roomSort={...this._roomSort,[room.id]:'position'};change();
      },true);
    }
    root.querySelector('#direct-library').onclick=()=>this.openCardLibrary(this.transferDestination(tab,tab.id+'-direct'),change);
  }
  renderTabSelector(){const e=s=>this.esc(s);return `<div class="toolbar"><button id="add-tab">${this.t("+ Tab","+ Tab")}</button></div>
    <div class="tabs">${(this.layout||[]).map(t=>`<button class="${t.id===this.tabId?'active':'secondary'}" data-tab="${e(t.id)}">${e(t.name)}${this.hiddenMark(t)}</button>`).join('')}</div>
    `;}
  layoutFeedbackAreas(){
    const cancel=['cancel','Abbrechen','Cancel'],apply=['apply','Übernehmen','Apply'];
    const grid=[['grid','Dashboard-Maße / Raster','Dashboard dimensions / grid'],['tabGrid','Tab-Maße / Raster','Tab dimensions / grid'],
      ['inherit','Dashboard-Einstellungen übernehmen','Apply dashboard settings'],['mode','Layoutmodus wechseln','Switch layout mode'],
      ['width','Breite ändern','Change width'],['height','Höhe ändern','Change height'],['columns','Rasterspalten ändern','Change grid columns'],['gap','Rasterabstand ändern','Change grid spacing']];
    const preview=[['preview','Vorschau öffnen','Open preview'],['enlarge','Vorschau vergrößern','Enlarge preview'],['back','Zurück zur Bearbeitung','Back to editing'],
      ['zoom','Vorschau-Zoom ändern','Change preview zoom'],['scope','Vorschaubereich wechseln','Switch preview area'],['miniatures','Tab- und Raum-Miniaturen umschalten','Toggle tab and room thumbnails']];
    const order=(key,de,en)=>[[key+'Drag',de+' durch Ziehen sortieren','Drag to reorder '+en],
      [key+'Earlier',de+' nach vorne','Move '+en+' earlier'],[key+'Later',de+' nach hinten','Move '+en+' later']];
    return [
      ['layout','Layoutmanager','Layout editor',[
        ['tabs','Tab-Aktionen öffnen','Open tab actions'],['tabAdd','Tab hinzufügen','Add tab'],['tabSelect','Tab auswählen','Select tab'],
        ['tabRename','Tab umbenennen','Rename tab'],['tabDuplicate','Tab duplizieren','Duplicate tab'],['tabDelete','Tab löschen','Delete tab'],
        ['tabShow','Tab in Navigation einblenden','Show tab in navigation'],['tabHide','Tab ausblenden','Hide tab'],...order('tab','Tab','tab'),
        ['path','Tab-Pfad anzeigen','Show tab path'],['copyPath','Pfad kopieren','Copy path'],['direct','Direkte Tab-Karten wählen','Select direct tab cards'],
        ['tabCard','Karte im Tab hinzufügen','Add card in tab'],['tabTemplate','Vorlage im Tab','Template in tab'],['tabPaste','Im Tab einfügen','Paste in tab'],
        ['clearTab','Alle Karten aus Tab löschen','Delete all cards from tab'],['include','Karten in allen Räumen einschließen','Include cards in all rooms'],
        ['rooms','Raumaktionen öffnen','Open room actions'],['roomAdd','Raum hinzufügen','Add room'],['roomSelect','Raum auswählen','Select room'],
        ['roomRename','Raum umbenennen','Rename room'],['roomDuplicate','Raum duplizieren','Duplicate room'],['roomDelete','Raum entfernen','Remove room'],
        ['roomShow','Raum in Raumleiste einblenden','Show room in room bar'],['roomHide','Raum ausblenden','Hide room'],['last','Letzten Eintrag ausblenden','Hide last entry'],
        ...order('room','Raum','room'),['roomTransfer','Raum kopieren oder verschieben öffnen','Open copy or move room'],
        ['roomMove','Raum in anderen Tab verschieben','Move room to another tab'],['roomCopy','Raum in anderen Tab kopieren','Copy room to another tab'],
        ['clearRoom','Alle Karten aus Raum löschen','Delete all cards from room'],['cards','Karten anzeigen','Show cards'],
        ['add','Karte hinzufügen','Add card'],['templates','Gespeicherte Vorlagen öffnen','Open saved templates'],['sort','Karten sortieren','Sort cards'],
        ...order('card','Karte','card'),['index','Kartennummer eingeben und bestätigen','Enter and confirm card order number'],
        ['select','Karte anklicken oder antippen','Click or tap card'],['key','Karte per Eingabe oder Leertaste wählen','Select card with Enter or Space'],
        ['options','Vorschau und Kartenoptionen öffnen','Open preview and card options'],['edit','Karte konfigurieren','Configure card'],
        ['design','Design bearbeiten','Edit design'],['rename','Karte umbenennen','Rename card'],['copy','Karte kopieren','Copy card'],
        ['transfer','Karte verschieben oder kopieren öffnen','Open move or copy card'],['targetTab','Ziel-Tab wählen','Choose destination tab'],
        ['targetRoom','Ziel-Raum oder direkte Karten wählen','Select destination room or direct cards'],['move','Karte in anderen Bereich verschieben','Move card to another area'],
        ['copyTo','Karte in anderen Bereich kopieren','Copy card to another area'],['duplicate','Karte duplizieren','Duplicate card'],
        ['library','In Kartenbibliothek speichern','Save to card library'],['remove','Karte entfernen','Remove card'],
        ['multi','Mehrfachauswahl öffnen','Open multiple selection'],['check','Karte markieren oder abwählen','Check or uncheck card'],
        ['all','Alle auswählen','Select all'],['none','Auswahl aufheben','Clear selection'],['copyBatch','Auswahl kopieren','Copy selection'],
        ['paste','Karten einfügen','Paste cards'],['duplicateBatch','Auswahl duplizieren','Duplicate selection'],['moveBatch','Auswahl verschieben','Move selection'],
        ['removeBatch','Ausgewählte Karten löschen','Delete selected cards'],['confirm','Löschen bestätigen','Confirm deletion'],
        ['undo','Rückgängig','Undo'],['redo','Wiederholen','Redo'],['undoInsertion','Einfügen rückgängig','Undo insertion'],
        ['position','Positionierungsfläche öffnen','Open positioning canvas'],['place','Karten positionieren','Position cards'],
        ['settings','Design und Raster öffnen','Open design and grid'],['theme','Designprofil hell oder dunkel wählen','Choose light or dark design profile'],
        ['profiles','Geräteprofile und Vorlagen öffnen','Open device profiles and templates'],['colors','Farben aus anderem Profil übernehmen','Import colors from another profile'],
        ['layoutTemplates','Layout-Vorlagen öffnen','Open layout templates'],['navigation','Navigation konfigurieren','Configure navigation'],
        ['appearance','Dashboard-Darstellung öffnen','Open dashboard appearance'],['tabAppearance','Tab-Darstellung öffnen','Open tab appearance'],...grid,...preview,
        ['sidebar','HA-Seitenleiste umschalten','Toggle HA sidebar'],['panel','Reiter wechseln','Switch panels'],['save','Layout speichern','Save layout'],
        ['overview','Zurück zur Übersicht','Back to overview'],['saveExit','Speichern und beenden','Save and exit'],['discard','Ohne Speichern beenden','Discard changes'],cancel]],
      ['profiles','Geräteprofile','Device profiles',[
        ['default','Standardprofil wählen','Select default profile'],['copy','Layout für anderes Profil duplizieren','Duplicate layout for another profile'],
        ['name','Kopie benennen','Name copy'],['target','Zielprofil wählen','Choose target profile'],['check','Zielfläche prüfen','Review target canvas'],
        ['source','Quelllayout und Profil wählen','Select source layout and profile'],['colors','Farben übernehmen','Import colors'],...grid,apply,cancel]],
      ['preview','Vorschau','Preview',[
        ...preview,['scroll','Vorschau scrollen','Scroll preview'],['esc','Vorschau mit Escape schließen','Close preview with Escape'],
        ['live','Live-Vorschau aufklappen','Expand live preview'],['refresh','Vorschau aktualisieren','Refresh preview'],
        ['retry','Karte erneut laden','Retry loading card'],['details','Technische Details öffnen','Open technical details'],['copy','Diagnose kopieren','Copy diagnostics']]],
      ['insertion','Einfügevorschau','Insertion preview',[
        ['drag','Rahmen ziehen','Drag placement frame'],['arrows','Mit Pfeiltasten verschieben','Move with arrow keys'],
        ['fine','Mit Umschalt und Pfeiltaste fein verschieben','Fine adjustment with Shift and arrow keys'],['reset','Vorschlag zurücksetzen','Reset suggestion'],
        ['insert','Einfügen','Insert'],['batch','Auswahl einfügen','Insert selection'],['undo','Einfügen rückgängig','Undo insertion'],cancel]],
      ...this.navigationFeedbackAreas()
    ];
  }
  renderLayoutSettings(){const e=s=>this.esc(s);return `    <div class="layout-control-panel">
        <details class="layout-control-group"><summary>${this.t("01 · Design & Raster","01 · Design & grid")}</summary><div class="layout-control-content"><button class="secondary" id="canvas-settings">${this.t("Dashboard-Maße / Raster","Dashboard dimensions / grid")}</button><button class="secondary" id="dashboard-appearance">${this.t("Dashboard-Darstellung","Dashboard appearance")}</button><strong>${this.t("Designprofil","Design profile")}</strong><select id="theme-select" aria-label="${this.t('Designprofil','Design profile')}"><option value="light" ${this.theme==='light'?'selected':''}>${this.t("Hell","Light")}</option><option value="dark" ${this.theme==='dark'?'selected':''}>${this.t("Dunkel","Dark")}</option></select><span class="muted">${this.t("Kartendesign pro Dashboard · Farben und Maße pro Karte","Design per dashboard · Colors and dimensions per card")}</span></div></details>
        <details class="layout-control-group"><summary>${this.t("02 · Geräteprofile & Vorlagen","02 · Device profiles & templates")}</summary><div class="layout-control-content"><strong>${this.t("Geräteprofil","Device profile")}</strong><span>${e(this.editingProfiles()[this._deviceLayoutProfile]?.name||'')}</span><button class="secondary" id="import-profile-colors">${this.t("Farbeinstellungen aus anderem Profil übernehmen","Import colors from another profile")}</button><button class="secondary" id="manage-layout-templates">${this.t("Layout-Vorlagen","Layout templates")}</button></div></details>
    </div>`;}
  renderLayoutWindow(d){
    const e=s=>this.esc(s),t=this.layout?.find(x=>x.id===this.tabId);
    const selectedRoom=t?.rooms?.find(r=>r.id===this._activeRoomByTab?.[t.id])||t?.rooms?.find(r=>r.showInNavigation!==false)||t?.rooms?.[0];
    const key=JSON.stringify([this.editing?.id??this.editing,t?.id,selectedRoom?.id]);
    if(this._batchKey!==key){this._batchKey=key;this._batchIds=new Set();}
    const cv=t&&this.effectiveCanvas(t),fixed=cv?.mode==='fixed';
    const menu=this.t('Home Assistant Seitenleiste umschalten','Toggle Home Assistant sidebar');
    const empty=`<p class="muted">${this.t('Noch keine Tabs. Lege den ersten Tab an.','No tabs yet. Add a tab to get started.')}</p>`;
    const positionButton=id=>`<button type="button" class="rw-primary" id="${id}" ${t?'':'disabled'}>${this.t('Positionierungsfläche öffnen','Open positioning canvas')}</button>`;
    const scopes=`${this.renderTabSelector()}${t?`
      <div class="editor-actions" aria-label="${this.t('Tab-Aktionen','Tab actions')}"><button class="secondary" id="dashboard-navigation-settings">${this.t('Navigation','Navigation')}</button>
      <details class="editor-action-menu"><summary>${this.t('Tab-Aktionen','Tab actions')}</summary><div class="editor-menu-items">
        ${this.navigationToggle(t,true)}<button id="add-tab-card">${this.t('+ Karte im Tab','+ Card in tab')}</button>
        <button class="secondary" id="tab-canvas">${this.t('Tab-Maße / Raster','Tab dimensions / grid')}</button><button class="secondary" id="tab-appearance">${this.t('Tab-Darstellung','Tab appearance')}</button>
        <button class="secondary" id="duplicate-tab">${this.t('Tab duplizieren','Duplicate tab')}</button><button class="secondary" id="rename-tab">${this.t('Tab umbenennen','Rename tab')}</button>
        <button class="secondary layout-action-danger" id="empty-tab">${this.t('Alle Karten aus Tab löschen','Delete all cards from tab')}</button><button class="secondary layout-action-danger" id="remove-tab">${this.t('Tab löschen','Delete tab')}</button>
      </div></details></div>
      <aside class="fut-scopes"><h3>${this.t('Bereiche','Areas')}</h3>
        ${(t.rooms||[]).map(r=>`<button class="secondary" data-fut-scope="${e(r.id)}" aria-pressed="${r.id===selectedRoom?.id}">${e(r.id===t.id+'-direct'?this.t('Direkte Tab-Karten','Direct tab cards'):r.name)}${this.hiddenMark(r)}</button>`).join('')}
        ${!selectedRoom&&this.batchHistory(true)?`<button data-batch="redo">${this.t('Wiederholen','Redo')}</button>`:''}
        ${!selectedRoom&&this.batchHistory(false)?`<button data-batch="undo">${this.t('Rückgängig','Undo')}</button>`:''}
        ${this._cardClipboard&&!t.rooms?.some(r=>r.id===t.id+'-direct')?`<button id="paste-direct">${this.t('Im Tab einfügen','Paste in tab')} (${this._cardClipboard.length||1})</button>`:''}
        <button id="add-room">${this.t('+ Raum','+ Room')}</button>
        <button class="secondary" id="direct-library">${this.t('Vorlage im Tab','Template in tab')}</button>
        ${positionButton('position-editor')}
      </aside>`:empty+positionButton('position-editor')}
      ${this.renderLayoutSettings()}
      ${t?`<button type="button" data-rw-jump="1">${this.t('Karten anzeigen','Show cards')} →</button>`:''}
      ${t?`<details class="rw-link"><summary>${this.t('Tab-Pfad','Tab path')}</summary>${this.renderTabPublicationPath(t)}</details>
      <div class="canvas-meta">${fixed?`${this.t('Arbeitsfläche:','Canvas:')} ${cv.width} × ${cv.height} ${this.t('CSS-Pixel','CSS pixels')}`:this.t('Variable Arbeitsfläche','Responsive canvas')} · ${cv.columns||12} ${this.t('Rasterspalten','Grid columns')} · ${cv.gap}${this.t('px Abstand','px spacing')} ${t.canvas?this.t('· Tab-Einstellungen','· Tab settings'):this.t('· Dashboard-Einstellungen','· Dashboard settings')}</div>
      <label><input type="checkbox" id="show-layout-miniatures" ${this.layoutMiniaturesEnabled()?'checked':''}> ${this.t('Tab- und Raum-Miniaturen anzeigen','Show tab and room thumbnails')}</label><div id="layout-miniatures">${this.renderLayoutMiniatures()}</div>`:''}`;
    const cards=`<section class="fut-cards" aria-label="${this.t('Karten und Optionen','Cards and options')}">
      ${positionButton('fut-position')}
      ${!t?empty:selectedRoom?`<strong>${e(selectedRoom.id===t.id+'-direct'?this.t('Direkte Tab-Karten','Direct tab cards'):selectedRoom.name)}</strong>${this.renderRoomEditor(selectedRoom,true)}`:`<p class="muted">${this.t('Noch keine Räume in diesem Tab.','No rooms in this tab yet.')}</p>`}
      <button type="button" data-rw-jump="2">${this.t('Vorschau und Kartenoptionen','Preview and card options')} →</button>
    </section>`;
    const preview=`<div id="fut-room-preview"><div class="rw-stage">${fixed?this.renderCanvasPreview(t,cv):t?`<p>${this.t('Variable Arbeitsfläche','Responsive canvas')}</p>`:empty}</div>
      <div class="rw-preview-actions">
      <button type="button" class="secondary" id="fut-open-preview" aria-expanded="false" aria-controls="fut-room-preview" ${fixed?'':'disabled'}>${this.t('Vorschau vergrößern','Enlarge preview')}</button></div></div>`;
    return this.renderManagerWindow({key:'layout',title:this.t('Layout bearbeiten','Edit layout')+' · '+d.name,
      header:`<button type="button" class="secondary" id="rotapfel-ha-menu" aria-label="${menu}" title="${menu}">☰</button>`,
      panes:[
        {label:this.t('Tabs und Räume','Tabs and rooms'),icon:'M3 7l9-4 9 4-9 4z M3 12l9 4 9-4 M3 17l9 4 9-4',content:scopes},
        {label:this.t('Karten','Cards'),icon:'M3 5h18v14H3z M3 10h18 M9 10v9',content:cards},
        {label:this.t('Vorschau','Preview'),icon:'M2 12Q12 -3 22 12Q12 27 2 12z M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',content:preview}
      ],
      status:`${e(this.editingProfiles()[this._deviceLayoutProfile]?.name||d.profile)} · <strong class="${this.dirty?'rw-dirty':''}">${this.dirty?this.t('Ungespeicherte Änderungen','Unsaved changes'):this.t('Keine offenen Änderungen','No pending changes')}</strong>${this.error?`<p class="error">${e(this.error)}</p>`:''}`,
      actions:`<button type="button" class="secondary" id="back" data-rw-cancel>${this.t('← Übersicht','← Overview')}</button><button type="button" class="rw-primary" id="save-layout" ${this.dirty&&!this._savingLayout?'':'disabled'}>${this.t('Layout speichern','Save layout')}</button>`
    });
  }
  batchToolbar(room){
    const cards=room.cards||[], n=cards.filter(c=>this._batchIds?.has(c.id)).length;
    const button=(key,title,disabled=false)=>`<button class="secondary" data-batch="${key}" ${disabled?'disabled':''}>${title}</button>`;
    return `<div class="batch-actions">
      <span role="status">${n} / ${cards.length}</span>
      ${button('all',this.t('Alle auswählen','Select all'),!cards.length)}
      ${button('none',this.t('Auswahl aufheben','Clear selection'),!n)}
      ${button('copy',this.t('Auswahl kopieren','Copy selection')+' ('+n+')',!n)}
      ${button('duplicate',this.t('Auswahl duplizieren','Duplicate selection')+' ('+n+')',!n)}
      ${button('move',this.t('Auswahl verschieben','Move selection')+' ('+n+')',!n)}
      ${button('delete',this.t('Ausgewählte Karten löschen','Delete selected cards')+' ('+n+')',!n)}
      ${room.id===this.tabId+'-direct'?'':button('empty',this.t('Alle Karten aus Raum löschen','Delete all cards from room'),!cards.length)}
      ${this.batchHistory(false)?button('undo',this.t('Rückgängig','Undo')):''}
      ${this.batchHistory(true)?button('redo',this.t('Wiederholen','Redo')):''}
    </div>`;
  }
  batchHistory(redo){
    const record=(redo?this._batchRedo:this._batchUndo)?.at(-1);
    if(record&&record.owner===this.editing&&record[redo?'before':'after']===JSON.stringify(this.layout))return record;
  }
  bindBatch(root,tab,change){
    const room=tab.rooms.find(r=>r.id===root.querySelector('[data-room].room')?.dataset.room);
    const direct=tab.id+'-direct';
    root.querySelector('#empty-tab').onclick=()=>this.batchDialog('tab',tab,room,change);
    root.querySelector('#paste-direct')?.addEventListener('click',()=>this.batchCommit('paste',tab,room,tab.id,direct,change));
    for(const input of root.querySelectorAll('.room-card-item [data-toggle]'))input.onchange=()=>{
      const id=input.closest('[data-card]').dataset.card;
      this._batchIds[input.checked?'add':'delete'](id);
      root.querySelector('.batch-actions').outerHTML=this.batchToolbar(room);
      bindButtons();
    };
    const bindButtons=()=>root.querySelectorAll('[data-batch]').forEach(button=>button.onclick=()=>{
      const op=button.dataset.batch;
      if(op==='undo'||op==='redo'){
        const redo=op==='redo', record=this.batchHistory(redo);
        if(!record)return;
        (redo?this._batchUndo:this._batchRedo).push((redo?this._batchRedo:this._batchUndo).pop());
        this.layout=JSON.parse(record[redo?'after':'before']);
        this._batchIds.clear();this._selectedCards={};change();return;
      }
      if(op==='all'||op==='none')this._batchIds=new Set(op==='all'?room.cards.map(c=>c.id):[]);
      else if(op==='copy')this._cardClipboard=structuredClone(room.cards.filter(c=>this._batchIds.has(c.id)));
      else if(op==='duplicate')return this.batchCommit(op,tab,room,tab.id,room.id,change);
      else return this.batchDialog(op,tab,room,change);
      this.render();
    });
    bindButtons();
  }
  batchDialog(op,tab,room,change){
    const move=op==='move',whole=op==='tab',rooms=rotapfelNavigationRooms(tab.rooms);
    const direct=tab.rooms.find(r=>r.id===tab.id+'-direct')?.cards.length||0;
    const other=rooms.reduce((n,r)=>n+r.cards.length,0);
    const dialog=document.createElement('dialog');
    dialog.innerHTML=`<form method="dialog"><h3>${this.esc(tab.name)}${whole?'':' · '+this.esc(room.name)}</h3>
      ${move?`<label>${this.t('Ziel-Tab','Target tab')}<select id="target-tab"></select></label>
        <label>${this.t('Zielbereich','Destination')}<select id="target-room"></select></label>`:
        this.t('Nur im Entwurf löschen. Rückgängig vor weiteren Bearbeitungen möglich.','Delete in draft only. Undo before other edits.')}
      ${whole&&rooms.length?`<p>${this.t('Direkte Karten','Direct cards')} ${direct} · ${this.t('Raumkarten','Room cards')} ${other}</p>
        <label><input id="include" type="checkbox" style="width:auto"> ${this.t('Karten in allen Räumen dieses Tabs einschließen','Include cards in all rooms of this tab')}</label>`:''}
      <div class="actions"><button type="button" class="secondary">${this.t('Abbrechen','Cancel')}</button><button type="submit"></button></div></form>`;
    this.shadowRoot.append(dialog);
    const get=id=>dialog.querySelector(id),dest=get('#target-tab'),scope=get('#target-room'),include=get('#include'),ok=get('[type=submit]');
    const sync=()=>{
      const n=whole?direct+(include?.checked?other:0):room.cards.filter(c=>op==='empty'||this._batchIds.has(c.id)).length;
      ok.textContent=n+' '+(move?this.t('Karten verschieben','Move cards'):this.t('Karten löschen','Delete cards'));
      ok.disabled=!n||(move&&!scope.value);
    };
    if(move){
      for(const item of this.layout)dest.add(new Option(item.name,item.id));
      dest.value=tab.id;
      dest.onchange=()=>{
        scope.replaceChildren();
        const target=this.layout.find(t=>t.id===dest.value);
        for(const entry of this.areaScopes(target,true)){
          if(target===tab&&entry.id===room.id)continue;
          scope.add(new Option(entry.id===target.id+'-direct'?this.t('Direkte Tab-Karten','Direct tab cards'):entry.name,entry.id));
        }
        sync();
      };
      dest.onchange();
    }
    if(include)include.onchange=sync;
    sync();
    dialog.onclose=()=>dialog.remove();
    get('button').onclick=()=>dialog.close();
    get('form').onsubmit=event=>{
      event.preventDefault();
      if(ok.disabled)return;
      dialog.close();
      this.batchCommit(include?.checked?'whole':op,tab,room,dest?.value,scope?.value,change);
    };
    showRotapfelDialog(dialog);
  }
  batchCommit(op,source,room,tabId,roomId,change){
    const layout=structuredClone(this.layout),tab=layout.find(t=>t.id===source.id);
    const selected=c=>this._batchIds.has(c.id);
    const insert=['move','paste','duplicate'].includes(op);
    const cards=insert?structuredClone(op==='paste'?[this._cardClipboard].flat():room.cards.filter(selected)):[];
    if(!['paste','duplicate'].includes(op)){
      for(const r of tab.rooms){
        if(op!=='whole'&&(op==='tab'?r.id!==tab.id+'-direct':r.id!==room.id))continue;
        const removed=new Set(r.cards.filter(c=>!['delete','move'].includes(op)||selected(c)).map(c=>c.id));
        r.cards=r.cards.filter(c=>!removed.has(c.id));
        for(const c of r.cards)if(c.groupId&&r.cards.filter(v=>v.groupId===c.groupId).length===1)delete c.groupId;
        for(const frames of Object.values(this.areaFrameOwner(tab,r).areaFrames||{}))
          for(const frame of frames)frame.members=frame.members.filter(id=>!removed.has(id));
      }
    }
    if(insert){
      const target=layout.find(t=>t.id===tabId);
      if(!target||!cards.length)return;
      let dest=target.rooms.find(r=>r.id===roomId);
      if(!dest&&roomId===target.id+'-direct'){
        dest={id:roomId,name:this.t('Direkte Tab-Karten','Direct tab cards'),cards:[]};
        target.rooms.unshift(dest);
      }
      if(!dest||op==='move'&&target===tab&&roomId===room.id)return;
      if(dest.cards.length+cards.length>100||target.rooms.length>50)
        return alert(this.t('Zu viele Räume oder Karten für das Ziel. Keine Änderung.','Too many rooms or cards at destination. No changes made.'));
      const profile=this._deviceLayoutProfile,groups=new Map();
      const specs=this.cardPositions(target,this.effectiveCanvas(target),{cards},true);
      for(const p of specs){
        const c=p.c;
        if(op!=='move')c.id=this.uid();
        if(c.groupId){
          if(!groups.has(c.groupId))groups.set(c.groupId,this.uid());
          c.groupId=groups.get(c.groupId);
        }
        p.w=c.position?.w??p.w;p.h=c.position?.h??p.h;
      }
      const x=Math.min(...specs.map(p=>p.x)),y=Math.min(...specs.map(p=>p.y));
      const size={w:Math.max(...specs.map(p=>p.x+p.w))-x,h:Math.max(...specs.map(p=>p.y+p.h))-y};
      const place=(card,box,origin)=>this.planCardPlacement(dest,card,box,origin,target,{profile,relocate:true,expandable:this.expandableInsertionCanvas()});
      const block=specs.every((p,i)=>specs.slice(i+1).every(q=>this.rectanglesClear(p,q,this.insertionGap(this.effectiveCanvas(target).gap))))&&place(cards[0],size,{x,y});
      for(const p of specs){
        const c=p.c;
        if(c.groupId&&cards.filter(v=>v.groupId===c.groupId).length===1)delete c.groupId;
        const pos=block?{x:block.position.x+p.x-x,y:block.position.y+p.y-y,w:p.w,h:p.h}:place(c,p,{x:p.x,y:p.y})?.position;
        if(!pos)return alert(this.t('Zu wenig Platz für die gesamte Auswahl. Keine Änderung.','Not enough space for the entire selection. No changes made.'));
        c.position={...c.position,...pos};
        if(profile)c.deviceLayouts={[profile]:structuredClone(c.position)};
        dest.cards.push(c);
      }
    }
    const before=JSON.stringify(this.layout),after=JSON.stringify(layout);
    if(before===after)return;
    if(!this.batchHistory(false))this._batchUndo=[];
    this._batchUndo.push({owner:this.editing,before,after});
    if(this._batchUndo.length>15)this._batchUndo.shift();
    this._batchRedo=[];
    this.layout=layout;
    this._batchIds=new Set(cards.map(c=>c.id));
    if(!insert&&room&&!tab.rooms.find(r=>r.id===room.id)?.cards.some(c=>c.id===this._selectedCards?.[room.id]))
      delete this._selectedCards?.[room.id];
    if(insert){
      this.tabId=tabId;
      this._activeRoomByTab={...this._activeRoomByTab,[tabId]:roomId};
      this._selectedCards={...this._selectedCards,[roomId]:op==='duplicate'&&cards.length>1?null:cards[0].id};
      this._batchKey=JSON.stringify([this.editing?.id??this.editing,tabId,roomId]);
    }
    change();
  }
  hiddenMark(item){return item.showInNavigation===false?this.t(' (ausgeblendet)',' (hidden)'):'';}
  navigationToggle(item,tab){
    return `<label><input style="width:auto" type="checkbox" data-display="${tab?'tab':'room'}" ${item.showInNavigation===false?'':'checked'}> ${tab?this.t('In Navigationsleiste anzeigen','Show in navigation bar'):this.t('In Raumleiste anzeigen','Show in room bar')}</label>`;
  }
  renderRoomEditor(r,isActive=false){
    const e=s=>this.esc(s),cards=r.cards||[],sort=this._roomSort?.[r.id]||'position';
    const ordered=[...cards];if(sort==='az')ordered.sort((a,b)=>a.title.localeCompare(b.title,'de'));if(sort==='za')ordered.sort((a,b)=>b.title.localeCompare(a.title,'de'));
    const selectedId=this._selectedCards?.[r.id];const active=selectedId===null?null:cards.find(c=>c.id===selectedId)||cards[0];
    const info=active?this.design(active):null;
    return `<details class="room room-collapsible" data-room="${e(r.id)}" ${isActive?'open':''}><summary class="room-summary"><span class="room-disclosure" aria-hidden="true"></span><strong>${e(r.name)}</strong><span class="muted">${cards.length} ${cards.length===1?this.t("Karte","card"):this.t("Karten","cards")} · ${isActive?this.t("Aktiver Raum","Active room"):this.t("Aufklappen zum Bearbeiten","Expand to edit")}</span></summary>
      <div class="room-editor layout-band layout-band-cards"><div><div class="room-sort-bar"><strong>${this.t("Karten","Cards")} (${cards.length})</strong><select class="room-sort" aria-label="${this.t("Karten sortieren","Sort cards")}"><option value="position" ${sort==='position'?'selected':''}>${this.t("Reihenfolge","Order")}</option><option value="az" ${sort==='az'?'selected':''}>Name A–Z</option><option value="za" ${sort==='za'?'selected':''}>Name Z–A</option></select></div><div class="editor-actions room-management"><button data-room-action="add-type">${this.t("+ Karte hinzufügen","+ Add card")}</button><button class="secondary" data-room-action="library">${this.t("Gespeicherte Vorlagen","Saved templates")}</button><button class="secondary" data-room-action="paste" ${this._cardClipboard?'':'disabled'}>${this._cardClipboard?.length>1?this.t('Karten einfügen','Paste cards')+' ('+this._cardClipboard.length+')':this.t("Karte einfügen","Paste card")}</button><details class="editor-action-menu"><summary>${this.t("Raumaktionen","Room actions")}</summary><div class="editor-menu-items">${r.id===this.tabId+'-direct'?'':this.navigationToggle(r,false)}<button class="secondary" data-room-action="rename">${this.t("Umbenennen","Rename")}</button><button class="secondary" data-room-action="duplicate">${this.t("Raum duplizieren","Duplicate room")}</button><button class="secondary" data-room-action="transfer">${this.t("In anderen Tab…","Move to another tab…")}</button><button class="secondary layout-action-danger" data-room-action="remove">${this.t("Löschen","Delete")}</button></div></details></div>${this.batchToolbar(r)}<div class="room-card-list">${ordered.map(c=>`<div class="room-card-item ${active?.id===c.id?'selected':''}" data-card="${e(c.id)}" title="${e(c.title)}" role="button" tabindex="0" aria-pressed="${active?.id===c.id}"><div class="room-card-head"><input type="checkbox" data-toggle aria-label="${this.t("Karte auswählen","Select card")} · ${e(c.title)}" ${this._batchIds?.has(c.id)?'checked':''}><span><strong>${e(c.title)}</strong><br><span class="muted">${e(this.cardKindLabel(c))}</span></span></div><div class="room-card-thumbnail">${this.renderPreview(c)}</div><div class="room-card-meta">${this.design(c).width}/4 ${this.t("Spalten","columns")} · ${this.cardHeightLabel(c)}</div></div>`).join('')}</div>${!cards.length?`<p class="muted">${this.t("Noch keine Karten. Füge oben eine Karte hinzu.","No cards yet. Add a card above.")}</p>`:''}</div>
      <aside class="room-editor-side"><details class="room-editor-options" ${(this._roomOptionsOpen??!window.matchMedia('(max-width: 800px)').matches)?'open':''}><summary>${this.t("Kartenoptionen","Card options")}</summary>${active?`<h4 class="editor-card-title">${e(active.title)}</h4>
      <p class="entity-label">${e(active.custom_config?.entity||active.entity_id||this.cardKindLabel(active))} · ${info.width}/4 ${this.t("Spalten","columns")} · ${this.cardHeightLabel(active)}</p>
      <div class="editor-actions">${active.type==='custom'?`<button class="secondary" data-side-action="custom">${this.t("Karte konfigurieren","Configure card")}</button>`:''}<button class="secondary" data-side-action="design">Design</button></div>
      <div class="editor-actions editor-card-actions" role="group" aria-label="${this.t("Karte verwalten","Manage card")}"><button class="secondary" data-side-action="rename">${this.t("Umbenennen","Rename")}</button><button class="secondary" data-side-action="duplicate">${this.t("Karte duplizieren","Duplicate card")}</button><button class="secondary" data-side-action="save-library">${this.t("In Kartenbibliothek speichern","Save to card library")}</button><button class="secondary" data-side-action="copy">${this.t("Karte kopieren","Copy card")}</button><button class="secondary" data-side-action="transfer">${this.t("In anderen Raum/Tab…","Move or copy to another room/tab…")}</button><button class="secondary" data-side-action="left" ${cards.indexOf(active)===0?'disabled':''}>${this.t("← Zurück","← Previous")}</button><button class="secondary" data-side-action="right" ${cards.indexOf(active)===cards.length-1?'disabled':''}>${this.t("Weiter →","Next →")}</button><button class="secondary layout-action-danger" data-side-action="remove">${this.t("Karte entfernen","Remove card")}</button></div>`:`<p class="muted">${this.t("Wähle links eine Karte aus.","Select a card on the left.")}</p>`}</details></aside></div></details>`;
  }

  positionSelectionFor(tab,room){
    const ids=new Set((room?.cards||[]).map(card=>card.id));
    let selection=this._positionSelection;
    if(!selection||selection.tab!==tab||selection.room!==room){
      const first=ids.values().next().value;
      selection={tab,room,ids:first===undefined?new Set():new Set([first]),activeId:first,anchor:first};
      this._positionSelection=selection;
    }
    for(const id of selection.ids)if(!ids.has(id))selection.ids.delete(id);
    if(!selection.ids.has(selection.activeId))selection.activeId=[...selection.ids].at(-1);
    if(!selection.ids.has(selection.anchor))selection.anchor=selection.activeId;
    return selection;
  }

  planCardAlignment(positions,referenceId,mode){
    const reference=positions.get(referenceId);
    if(!reference)return null;
    const horizontal=['left','hcenter','right'].includes(mode);
    const axis=horizontal?'x':'y',size=horizontal?'w':'h';
    const alignment=['left','top'].includes(mode)?0:['right','bottom'].includes(mode)?1:0.5;
    return new Map([...positions].map(([id,q])=>[id,id===referenceId?q:{
      ...q,[axis]:Math.round(reference[axis]+(reference[size]-q[size])*alignment)
    }]));
  }

  packCardArrangement(units,obstacles,width,height,spacing,dynamicHeight,order){
    if(order){
      const grid=this.packOrderedGrid(units,obstacles,width,height,spacing,dynamicHeight,order.columns,order.vertical);
      if(grid||order.columns||order.vertical)return grid;
    }
    const fitsBounds=({x,y,w,h})=>x>=0&&y>=0&&x+w<=width&&(dynamicHeight||y+h<=height);
    if(units.some(({w,h})=>!fitsBounds({x:0,y:0,w,h})))return null;
    const positions=(block,occupied)=>{
      const xs=new Set([0,Math.floor(width-block.w)]),ys=new Set([0]);
      if(!dynamicHeight)ys.add(Math.floor(height-block.h));
      for(const r of occupied){
        xs.add(Math.ceil(r.x+r.w+spacing));
        xs.add(Math.floor(r.x-block.w-spacing));
        ys.add(Math.ceil(r.y+r.h+spacing));
        ys.add(Math.floor(r.y-block.h-spacing));
      }
      return {
        xs:[...xs].filter(x=>x>=0&&x+block.w<=width).sort((a,b)=>a-b),
        ys:[...ys].filter(y=>y>=0&&(dynamicHeight||y+block.h<=height)).sort((a,b)=>a-b)
      };
    };
    const search=(order,budget,retry)=>{
      const occupied=[...obstacles],placed=[];
      const visit=index=>{
        if(index===order.length)return true;
        const block=order[index],{xs,ys}=positions(block,occupied);
        for(const y of ys)for(const x of xs){
          if(--budget<0)return false;
          const q={x,y,w:block.w,h:block.h};
          if(!occupied.every(r=>this.rectanglesClear(q,r,spacing)))continue;
          occupied.push(q);
          placed.push({block,x,y});
          if(visit(index+1))return true;
          occupied.pop();
          placed.pop();
          if(!retry||budget<=0)return false;
        }
        return false;
      };
      return visit(0)?placed:null;
    };
    const byArea=[...units].sort((a,b)=>b.w*b.h-a.w*a.h||b.h-a.h);
    // Preserve the regular top-left arrangement. Reconsider early placements
    // only when that pass fragments the remaining space.
    return search(byArea,Infinity,false)
      ??search(byArea,20000,true)
      ??search([...byArea].sort((a,b)=>b.w-a.w),20000,true)
      ??search([...byArea].sort((a,b)=>b.h-a.h),20000,true);
  }
  packOrderedGrid(units,obstacles,width,height,gap,dynamic,columns,vertical){
    if(!units.length)return [];
    // Work in complete blocks. Reserve each track's widest/tallest item.
    const max=Math.min(units.length,columns||Math.max(1,Math.floor((width+gap)/(Math.min(...units.map(u=>u.w))+gap))));
    for(let n=max;n>=(columns?max:1);n--){
      const rows=Math.ceil(units.length/n);
      const widths=Array(n).fill(0),heights=Array(rows).fill(0);
      const cells=units.map((block,i)=>{
        const col=vertical?Math.floor(i/rows):i%n,row=vertical?i%rows:Math.floor(i/n);
        widths[col]=Math.max(widths[col],block.w);heights[row]=Math.max(heights[row],block.h);
        return {block,col,row};
      });
      const offsets=values=>{let cursor=0;return values.map(value=>{const start=cursor;cursor+=value+gap;return start;});};
      const xs=offsets(widths),ys=offsets(heights);
      const origins=(axis,size)=>[...new Set([0,...obstacles.map(o=>Math.ceil(o[axis]+o[size]+gap))])].sort((a,b)=>a-b);
      for(const y of origins('y','h'))for(const x of origins('x','w')){
        const result=cells.map(({block,col,row})=>({block,x:x+xs[col],y:y+ys[row]}));
        if(result.every(({block,x,y})=>x>=0&&y>=0&&x+block.w<=width&&(dynamic||y+block.h<=height)
          &&obstacles.every(o=>this.rectanglesClear({x,y,w:block.w,h:block.h},o,gap))))return result;
      }
    }
    return null;
  }
  planCardDistribution(positions,referenceId,axis,gap,alignment,width,height,obstacles,even=false){
    const horizontal=axis==='x',crossAxis=horizontal?'y':'x';
    const size=horizontal?'w':'h',crossSize=horizontal?'h':'w';
    const axisLimit=horizontal?width:height;
    if(positions.size<2)return null;
    const ordered=[...positions].sort(([,a],[,b])=>a[axis]-b[axis]);
    const total=ordered.reduce((sum,[,q])=>sum+q[size],0);
    const minimum=total+gap*(ordered.length-1);
    const roundedMinimum=ordered.reduce((sum,[,q],index)=>sum+(index===ordered.length-1?q[size]:Math.ceil(q[size])+gap),0);
    const lines=[];
    if(roundedMinimum<=axisLimit){
      lines.push(ordered);
    }else{
      // Wrapped layouts use room order, which remains stable after moving the cards.
      let line=[],end=0;
      for(const item of positions){
        const length=item[1][size];
        if(length>axisLimit)return null;
        if(line.length&&Math.ceil(end+gap)+length>axisLimit){
          lines.push(line);line=[];end=0;
        }
        end=(line.length?Math.ceil(end+gap):0)+length;
        line.push(item);
      }
      lines.push(line);
    }
    const minCross=Math.min(...ordered.map(([,q])=>q[crossAxis]));
    const preserveCross=even&&lines.length===1;
    const spread=preserveCross&&(horizontal||ordered.length>2);
    const first=ordered[0][1],last=ordered.at(-1)[1];
    const margin=horizontal&&spread&&minimum<=width-24?12:0;
    const extent=horizontal?width-2*margin:Math.min(height,Math.max(minimum,Math.round(last.y-first.y)+last.h));
    const spacing=spread?Math.max(gap,(extent-total)/(ordered.length-1)):gap;
    const offsets=new Map();
    let lineStart=0;
    for(const line of lines){
      const thickness=Math.max(...line.map(([,q])=>q[crossSize]));
      let cursor=0,roundedEnd=0;
      for(const [id,q] of line){
        const crossOffset=preserveCross?q[crossAxis]-minCross:
          (thickness-q[crossSize])*(alignment==='end'?1:alignment==='center'?0.5:0);
        const start=Math.max(Math.round(cursor),Math.ceil(roundedEnd+(cursor>0?gap:0)));
        offsets.set(id,{...q,[axis]:start,[crossAxis]:Math.round(lineStart+crossOffset)});
        roundedEnd=start+q[size];
        cursor+=q[size]+spacing;
      }
      lineStart=Math.ceil(lineStart+thickness+gap);
    }
    const anchor=offsets.has(referenceId)?referenceId:ordered[0][0];
    const reference=positions.get(anchor),offset=offsets.get(anchor);
    const origin=preserveCross
      ?{x:horizontal?margin:minCross,y:horizontal?minCross:first.y}
      :{x:reference.x-offset.x,y:reference.y-offset.y};
    const translation=this.findCardArrangementOrigin(offsets,origin,width,height,obstacles);
    return translation&&new Map([...offsets].map(([id,q])=>[id,{...q,x:q.x+translation.x,y:q.y+translation.y}]));
  }

  findCardArrangementOrigin(offsets,origin,width,height,obstacles){
    const maxX=Math.floor(width-Math.max(...[...offsets.values()].map(q=>q.x+q.w)));
    const maxY=Math.floor(height-Math.max(...[...offsets.values()].map(q=>q.y+q.h)));
    if(maxX<0||maxY<0)return null;
    const targetX=Math.max(0,Math.min(maxX,Math.round(origin.x)));
    const targetY=Math.max(0,Math.min(maxY,Math.round(origin.y)));
    // Each card/obstacle pair excludes a rectangle of integer translations.
    // Touching edges are legal, so only strictly overlapping positions are excluded.
    const blocked=[];
    const xs=new Set([targetX]);
    for(const q of offsets.values())for(const obstacle of obstacles){
      const left=Math.floor(obstacle.x-q.x-q.w)+1,right=Math.ceil(obstacle.x+obstacle.w-q.x)-1;
      const top=Math.floor(obstacle.y-q.y-q.h)+1,bottom=Math.ceil(obstacle.y+obstacle.h-q.y)-1;
      if(left>maxX||right<0||top>maxY||bottom<0||left>right||top>bottom)continue;
      blocked.push({left,right,top,bottom});
      for(const x of [left-1,right+1])if(x>=0&&x<=maxX)xs.add(x);
    }
    blocked.sort((a,b)=>a.top-b.top||a.bottom-b.bottom);
    let best=null,distance=Infinity;
    for(const x of [...xs].sort((a,b)=>Math.abs(a-targetX)-Math.abs(b-targetX)||a-b)){
      const dx=Math.abs(x-targetX);
      if(dx>distance)break;
      let start=0;
      const consider=end=>{
        if(start>end)return;
        const y=Math.max(start,Math.min(end,targetY));
        const cost=dx+Math.abs(y-targetY);
        if(cost<distance){best={x,y};distance=cost;}
      };
      for(const interval of blocked){
        if(x<interval.left||x>interval.right)continue;
        consider(interval.top-1);
        start=Math.max(start,interval.bottom+1);
        if(start>maxY)break;
      }
      consider(maxY);
    }
    return best;
  }

  openPositionEditor(tab){
    this.refreshCustomCardCatalog();
    const cv=this.effectiveCanvas(tab),width=Math.max(320,Number(cv.width)||1920),displayHeight=Math.max(240,Number(cv.height)||1080),dynamicHeight=this.editingProfiles()[this._deviceLayoutProfile||'fire_hd']?.fixed===false,gap=Math.max(0,Number(cv.gap)||0),cols=Math.max(1,Number(cv.columns)||12);
    let height=displayHeight;
    if(cv.mode!=='fixed'){alert(this.t("Bitte zuerst unter Dashboard-Maße / Raster eine feste Pixelgröße wählen.","First select fixed pixel dimensions under Dashboard dimensions / grid."));return;}
    this._positionEditor?.close();
    const rooms=this.areaScopes(tab,true);
    const activeRoom=rooms.find(r=>r.id===this._activeRoomByTab?.[tab.id])||rooms.find(r=>r.showInNavigation!==false)||rooms[0];
    const cards=(activeRoom?.cards||[]).map(c=>({c,room:activeRoom}));
    const frameProfile=this._deviceLayoutProfile||'fire_hd';
    const frameOwner=this.areaFrameOwner(tab,activeRoom);
    let areaFrames=structuredClone(this.areaFramesFor(tab,activeRoom,frameProfile));
    const storeFrames=()=>{
      if(areaFrames.length)(frameOwner.areaFrames??={})[frameProfile]=structuredClone(areaFrames);
      else if(frameOwner.areaFrames){
        delete frameOwner.areaFrames[frameProfile];
        if(!Object.keys(frameOwner.areaFrames).length)delete frameOwner.areaFrames;
      }
    };
    const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
    const pitch=(width-(cols-1)*gap)/cols+gap;
    const selection=this.positionSelectionFor(tab,activeRoom);
    const snap=v=>Math.round(v/Math.max(1,Number(overlay?.querySelector('#snap-size')?.value)||10))*(Math.max(1,Number(overlay?.querySelector('#snap-size')?.value)||10));
    const initial=(c,i)=>{const w=clamp(Number(c.position?.w ?? Math.round(this.design(c).width*width/4)),76,width),h=Math.max(60,Number(c.position?.h ?? this.design(c).height));return {x:clamp(Number(c.position?.x ?? ((i%3)*Math.min(400,Math.floor(width/3)))),0,width-w),y:Math.max(0,Number(c.position?.y ?? (Math.floor(i/3)*160))),w,h};};
    const positions=new Map(cards.map(({c},i)=>[c.id,initial(c,i)]));
    const overlay=document.createElement('div');overlay.className='rotapfel-position-overlay';overlay.style.cssText='position:fixed;inset:0;z-index:9999;background:var(--primary-background-color,#fff);color:var(--primary-text-color,#222);display:flex;flex-direction:column;box-sizing:border-box';
    overlay.innerHTML=`<div class="position-tools" style="padding:10px 16px;margin:0;border-bottom:1px solid #9995"><strong>${this.t("Positionierungsfläche","Positioning canvas")} · ${this.esc(tab.name)}</strong><label style="margin:0;display:flex;align-items:center;gap:6px">${this.t("Raum","Room")} <select id="position-room" style="width:auto;max-width:220px">${rooms.map(r=>`<option value="${this.esc(r.id)}" ${r.id===activeRoom?.id?'selected':''}>${this.esc(r.name)}</option>`).join('')}</select></label><span id="position-height-label">${width} × ${height} CSS-px</span><button id="position-test-toggle" type="button" class="secondary" aria-pressed="false">${this.t("▶ Testen","▶ Test")}</button><button id="position-mobile-options" type="button" class="secondary" aria-expanded="false" aria-controls="position-options-panel">${this.t("⚙ Kartenoptionen","⚙ Card options")}</button><button id="position-nav-toggle" type="button" class="secondary" aria-expanded="false">${this.t("☰ Navigation","☰ Navigation")}</button><button id="position-touch-mode" type="button" class="secondary" aria-pressed="false">${this.t("↕ Scrollen","↕ Scroll")}</button><button id="position-mobile-select" type="button" class="secondary" aria-pressed="false">${this.t("☑ Karten auswählen","☑ Select cards")}</button><button id="position-mobile-select-all" type="button" class="secondary">${this.t("Alle auswählen","Select all")}</button><span id="position-test-hint" class="muted" hidden>${this.t("Live-Test: Bedienung steuert echte Home-Assistant-Geräte.","Live test: Actions control real Home Assistant devices.")}</span><label style="margin:0"><input id="snap" type="checkbox" style="width:auto;display:inline"> ${this.t("Raster","Grid")}</label><label style="margin:0"><input id="magnet" type="checkbox" checked style="width:auto;display:inline"> ${this.t("Magnet","Snap")}</label><label style="margin:0;display:flex;align-items:center;gap:4px">${this.t("Raster","Grid")} <select id="snap-size" style="width:auto"><option value="5">5 px</option><option value="10" selected>10 px</option><option value="20">20 px</option></select></label><label style="margin:0"><input id="snap-guides" type="checkbox" checked style="width:auto;display:inline"> ${this.t("Hilfslinien","Guides")}</label><span class="muted" title="${this.t("Während des Ziehens Alt/Option gedrückt halten, um das Einrasten vorübergehend auszuschalten","Hold Alt/Option while dragging to temporarily disable snapping")}">${this.t("Alt/Option = frei","Alt/Option = free move")}</span><button id="auto-fit-frames" class="secondary" title="${this.t("Kartenrahmen auf tatsächliche Kartengröße anpassen","Fit frames to actual card sizes")}">${this.t("Rahmen automatisch anpassen","Fit frame automatically")}</button><span id="multi-count"></span><button id="close" class="secondary">${this.t("Zurück zum Layout-Editor","Back to layout editor")}</button></div><div class="position-editor-body"><div class="position-canvas-pane"><div class="position-workspace" style="width:${width}px;height:${height}px;background-size:${pitch}px ${pitch}px">${cards.map(({c,room})=>this.renderCanvasTile(c,room,positions.get(c.id),true)).join('')}</div></div><aside class="position-options-pane" id="position-options-panel"><h3 style="margin:0">${this.t("Kartenoptionen","Card options")}</h3><label class="position-zoom">${this.t("Ansicht","View")} <select id="position-zoom"><option value="fit">${this.t("Einpassen","Fit")}</option>${[50,75,100].map(value=>`<option value="${value}">${value} %</option>`).join('')}</select></label><div class="position-editor-actions"><button id="undo-position" class="secondary" disabled>${this.t("↶ Rückgängig","↶ Undo")}</button><button id="redo-position" class="secondary" disabled>${this.t("↷ Wiederholen","↷ Redo")}</button></div><div class="position-selection-sticky"><strong>${this.t("Kartenauswahl","Card selection")}</strong><label>${this.t("Karte","Card")}<select id="selected">${cards.map(({c,room})=>`<option value="${this.esc(c.id)}">${this.esc(room.name)} – ${this.esc(c.title)}</option>`).join('')}</select></label><div class="position-global-buttons"><button class="secondary" id="select-all-cards">${this.t("Alle Karten auswählen","Select all cards")}</button><button class="secondary" id="clear-multi">${this.t("Auswahl aufheben","Clear selection")}</button><p class="muted" id="align-hint">${this.t("Karten mit Cmd/Strg oder im Touch-Auswahlmodus auswählen.","Select cards with Cmd/Ctrl or in touch selection mode.")}</p></div><p class="muted" id="selection-summary" aria-live="polite"></p></div><details class="position-section" name="rotapfel-position-options" open><summary>${this.t("01 · Position, Größe & Rahmen","01 · Position, size & frame")}</summary>${[['x',this.t("X-Position","X position")],['y',this.t("Y-Position","Y position")],['w',this.t("Breite","Width")],['h',this.t("Höhe","Height")]].map(([k,label])=>`<label>${label} (px)<input type="number" id="pos-${k}" min="0" step="1"></label>`).join('')}<button id="apply-pos">${this.t("Position und Größe übernehmen","Apply position and size")}</button><button id="fit-active-frame" class="secondary" type="button">${this.t("Rahmen anpassen – aktive Karte","Fit frame – active card")}</button><button id="fit-selected-frames" class="secondary" type="button">${this.t("Rahmen anpassen – Auswahl","Fit frames – selection")}</button><button id="reset-native-size" class="secondary" type="button">${this.t("Auf Standardgröße zurücksetzen","Reset to default size")}</button><p class="muted">${this.t("Karte ziehen; am rechten Rand Breite, am unteren Rand Höhe oder an der Ecke beide Maße ändern. Änderungen anschließend im Layout-Editor speichern.","Drag the card to move it. Resize from the right edge, bottom edge or corner. Save afterward in the layout editor.")}</p><p class="muted">${this.t("Mindestens zwei Karten mit Cmd/Strg auswählen. Referenz ist die erste ausgewählte Karte.","Select at least two cards with Cmd/Ctrl. The first selected card is the reference.")}</p><div class="align-grid"><button class="secondary" data-bulk-size="width">${this.t("Gleiche Breite","Match width")}</button><button class="secondary" data-bulk-size="height">${this.t("Gleiche Höhe","Match height")}</button><button class="secondary" data-bulk-size="both">${this.t("Gleiche Größe","Match size")}</button></div><label>${this.t("Gemeinsam proportional skalieren (%)","Scale together proportionally (%)")}<input id="bulk-scale-percent" aria-label="${this.t('Größe der ausgewählten Karten in Prozent','Selected card size in percent')}" type="number" min="10" max="300" step="5" value="110"></label><button class="secondary" id="bulk-scale-apply">${this.t("Auswahl skalieren","Scale selection")}</button><p class="muted" id="bulk-size-hint">${this.t("Mindestens zwei Karten auswählen.","Select at least two cards.")}</p><div class="align-tools"><strong>${this.t("Ideale Kartengröße","Ideal card size")}</strong><p class="muted">${this.t("Profilbreite nutzen und die Höhe auf den benötigten Karteninhalt begrenzen. Keine automatische Neupositionierung.","Use the profile width and fit the height to the card content. Positions are preserved.")}</p><div class="align-grid"><button class="secondary" id="ideal-size-selected">${this.t("Ideale Größe – Auswahl","Ideal size – selection")}</button><button class="secondary" id="ideal-size-all">${this.t("Ideale Größe – alle Karten","Ideal size – all cards")}</button></div><p class="muted" id="ideal-size-result">${this.t("Gilt nur für den aktuellen Raum und das aktive Geräteprofil.","Applies only to the current room and active device profile.")}</p></div></details><details class="position-section" name="rotapfel-position-options"><summary>${this.t("02 · Anordnen, Ausrichten & Verteilen","02 · Arrange, align & distribute")}</summary><label><input id="auto-push-cards" type="checkbox" checked style="width:auto;display:inline"> ${this.t("Nachbarkarten beim Verschieben automatisch weiterschieben","Automatically push neighboring cards while moving")}</label><p class="muted">${this.t("Aktiv: Nachbarkarten weichen aus. Inaktiv: Sie bleiben an ihrer Position.","Enabled: neighboring cards move aside. Disabled: they stay in place.")}</p><label>${this.t("Abstand für Anordnung und Verteilung (px)","Arrangement and distribution spacing (px)")} <input id="fixed-card-gap" type="number" min="0" max="200" step="1" value="8" style="width:76px"></label><div class="position-auto-layout-subsection" style="border-top:1px solid #9995;margin-top:14px;padding-top:10px"><strong>${this.t("Automatische Anordnung","Automatic arrangement")}</strong><div class="auto-layout-tools" style="border-top:1px solid #9995;padding-top:12px;display:grid;gap:7px"><label><input id="auto-dissolve-groups" type="checkbox" style="width:auto;display:inline"> ${this.t("Gruppen auflösen","Dissolve groups")}</label><label style="display:flex;align-items:center;gap:8px">${this.t("Anordnung innerhalb der Gruppen","Arrangement within groups")} <select id="auto-group-direction" style="width:auto"><option value="keep">${this.t("Bisherige Anordnung beibehalten","Keep existing arrangement")}</option><option value="horizontal">${this.t("Horizontal (nebeneinander)","Horizontal (side by side)")}</option><option value="vertical">${this.t("Vertikal (untereinander)","Vertical (stacked)")}</option></select></label><label style="display:flex;align-items:center;gap:8px">${this.t("Flächennutzung","Use of space")} <select id="auto-space-mode" style="width:auto"><option value="compact">${this.t("Enge Positionierung","Compact placement")}</option><option value="wide">${this.t("Großflächig verteilen","Spread across available space")}</option></select></label><span class="muted">${this.t("Verwendet den Abstand für Anordnung und Verteilung","Uses arrangement and distribution spacing")}</span><button class="secondary" id="auto-layout-selection">${this.t("Auswahl automatisch anordnen","Arrange selection automatically")}</button><button class="secondary" id="auto-layout-tab">${this.t("Alle Karten automatisch anordnen","Arrange all cards automatically")}</button><span class="muted">${this.t("Wähle, ob Karten innerhalb einer Gruppe ihre bisherigen Abstände behalten oder horizontal/vertikal neu angeordnet werden. Gruppen haben Vorrang, Einzelkarten füllen freie Bereiche. Kartengrößen bleiben erhalten.","Keep existing spacing within groups, or rearrange them horizontally or vertically. Groups go first, then individual cards fill the gaps. Card sizes are preserved.")}</span></div></div><div class="align-tools"><strong>${this.t("Verteilen / Abstände","Distribute / space")}</strong><label>${this.t("Verteilungsmodus","Distribution mode")}<select id="distribution-mode"><option value="distribute">${this.t("Gleichmäßig verteilen","Distribute evenly")}</option><option value="fixed">${this.t("Fester Abstand","Fixed spacing")}</option></select></label><div id="distribution-fixed" hidden><label>${this.t("Ausrichtung","Alignment")} <select id="fixed-gap-alignment" style="width:auto"><option value="start">${this.t("Oben / Links","Top / Left")}</option><option value="center">${this.t("Mittig","Center")}</option><option value="end">${this.t("Unten / Rechts","Bottom / Right")}</option></select></label></div><div class="align-grid"><button class="secondary" data-distribution-axis="x">${this.t("Horizontal verteilen","Distribute horizontally")}</button><button class="secondary" data-distribution-axis="y">${this.t("Vertikal verteilen","Distribute vertically")}</button></div></div><p class="muted">${this.t("Strg/Cmd + Klick: mehrere Karten auswählen. Umschalt + Klick: Bereich auswählen.","Ctrl/Cmd + click selects multiple cards. Shift + click selects a range.")}</p><div class="align-tools"><div class="align-grid"><button class="secondary" data-align="left">${this.t("Links","Left")}</button><button class="secondary" data-align="hcenter">${this.t("Horizontal mittig","Center horizontally")}</button><button class="secondary" data-align="right">${this.t("Rechts","Right")}</button><button class="secondary" data-align="top">${this.t("Oben","Top")}</button><button class="secondary" data-align="vcenter">${this.t("Vertikal mittig","Center vertically")}</button><button class="secondary" data-align="bottom">${this.t("Unten","Bottom")}</button></div></div></details><details class="position-section" name="rotapfel-position-options"><summary>${this.t("03 · Kartengruppen","03 · Card groups")}</summary><p class="muted">${this.t("Mehrere Karten mit Strg/Cmd auswählen, gruppieren und anschließend durch Ziehen einer Gruppenkarte gemeinsam verschieben. Größen bleiben individuell.","Select multiple cards with Ctrl/Cmd, group them, then drag any member to move them together. Each card keeps its size.")}</p><div class="align-grid"><button class="secondary" id="group-cards">${this.t("Auswahl gruppieren","Group selection")}</button><button class="secondary" id="ungroup-cards">${this.t("Gruppe auflösen","Ungroup")}</button><button class="secondary" id="ungroup-all-cards">${this.t("Alle Gruppen auflösen","Ungroup all")}</button></div><p class="muted" id="group-status">${this.t("Keine Gruppe ausgewählt","No group selected")}</p></details><details class="position-section" name="rotapfel-position-options"><summary>${this.t("04 · Ebenenverwaltung","04 · Layer order")}</summary><p class="muted">${this.t("Höhere Ebenen liegen vor niedrigeren. Änderungen gelten für die ausgewählte Karte und können rückgängig gemacht werden.","Higher layers appear in front. Changes apply to the selected card and can be undone.")}</p><div class="align-grid"><button class="secondary" id="layer-back">${this.t("Ganz nach hinten","Send to back")}</button><button class="secondary" id="layer-down">${this.t("Eine Ebene zurück","Send backward")}</button><button class="secondary" id="layer-up">${this.t("Eine Ebene vor","Bring forward")}</button><button class="secondary" id="layer-front">${this.t("Ganz nach vorne","Bring to front")}</button></div></details></aside></div>`;
    const style=document.createElement('style');style.textContent='.rotapfel-position-overlay .position-tile{touch-action:none}.rotapfel-position-overlay .position-tile .external-card-preview{height:100%!important;min-height:0!important;overflow:hidden!important;padding:0!important;position:relative!important}.rotapfel-position-overlay .position-tile .external-card-slot{pointer-events:none!important;overflow:visible!important;max-height:none!important}.rotapfel-position-overlay .position-tile .external-card-slot>*{pointer-events:none!important}.rotapfel-position-overlay .position-tile .card-preview{height:100%;min-height:0!important;box-sizing:border-box}.rotapfel-position-overlay .position-drag-handle{position:absolute;top:0;left:0;right:28px;height:19px;z-index:6;cursor:grab;touch-action:none;background:transparent}.rotapfel-position-overlay .position-resize-edge{position:absolute;z-index:5;background:transparent}.rotapfel-position-overlay .position-resize-right{right:0;top:12%;height:76%;width:min(25%,var(--edge-hit,10px));cursor:ew-resize}.rotapfel-position-overlay .position-resize-bottom{bottom:0;left:12%;width:76%;height:min(25%,var(--edge-hit,10px));cursor:ns-resize}.rotapfel-position-overlay .position-resize{position:absolute;right:0;bottom:0;width:22px;height:22px;cursor:nwse-resize;background:linear-gradient(135deg,transparent 49%,#009ac4 50%);z-index:5}.rotapfel-position-overlay aside label{display:block;margin:12px 0}.rotapfel-position-overlay aside input,.rotapfel-position-overlay aside select{width:100%;box-sizing:border-box}.rotapfel-position-overlay .align-tools{display:grid;gap:9px;margin:12px 0;padding:10px 0;border-top:1px solid #9995;border-bottom:1px solid #9995}.rotapfel-position-overlay .align-grid{display:grid;grid-template-columns:1fr 1fr;gap:5px}.rotapfel-position-overlay .align-grid button{font-size:11px;padding:7px 4px;white-space:normal}.rotapfel-position-overlay .align-tools strong{font-size:12px}';style.textContent+='\n.rotapfel-position-overlay .position-selection-sticky{position:sticky;top:0;z-index:25;background:var(--card-background-color,#fff);padding:8px 10px;border:1px solid #9995;border-radius:9px}.rotapfel-position-overlay .position-selection-sticky .muted{margin:4px 0}.rotapfel-position-overlay .position-selection-sticky #align-hint{grid-column:1/-1}';style.textContent+='\n.rotapfel-position-overlay .position-editor-body{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr);flex:1;min-height:0;overflow:hidden}.rotapfel-position-overlay .position-canvas-pane{min-width:0;min-height:0;overflow:auto;padding:12px;box-sizing:border-box;background:#8882;position:relative}.rotapfel-position-overlay .position-workspace{transform-origin:top left}.rotapfel-position-overlay .position-options-pane{min-width:0;min-height:0;overflow-y:auto;border-left:1px solid #9995;padding:18px 20px;box-sizing:border-box}.rotapfel-position-overlay .position-options-pane .align-grid{gap:9px}.rotapfel-position-overlay .position-options-pane .align-grid button{font-size:13px;padding:11px 9px;min-height:43px}.rotapfel-position-overlay .position-options-pane .align-tools{gap:14px}.rotapfel-position-overlay .position-options-pane .align-tools strong{font-size:14px}.rotapfel-position-overlay .position-options-pane button{white-space:normal}.rotapfel-position-overlay .position-options-pane input[type=checkbox]{width:auto}.rotapfel-position-overlay .position-tools{flex-shrink:0}@media(max-width:800px){.rotapfel-position-overlay .position-options-pane{padding:10px}.rotapfel-position-overlay .position-options-pane .align-grid{grid-template-columns:1fr}}';style.textContent+='\n.rotapfel-position-overlay .position-section{border:1px solid #9995;border-radius:9px;margin:12px 0;overflow:hidden;padding:0 12px 10px}.rotapfel-position-overlay .position-section:not([open]){padding-bottom:0}.rotapfel-position-overlay .position-section>summary{cursor:pointer;font-weight:700;font-size:14px;padding:13px 2px;user-select:none}.rotapfel-position-overlay .position-section>summary:hover{color:var(--primary-color,#009ac4)}.rotapfel-position-overlay .position-global-buttons{display:grid;grid-template-columns:1fr 1fr;gap:8px}.rotapfel-position-overlay .position-global-buttons button{min-height:42px}.rotapfel-position-overlay .position-editor-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}.rotapfel-position-overlay .position-editor-actions button{min-height:40px}';style.textContent+='\n.rotapfel-position-overlay .position-tile.position-collision{border:3px solid #e53935!important}';
    style.textContent+=`
.rotapfel-position-overlay .position-card-layer{position:absolute;inset:0;z-index:0;pointer-events:none}
.rotapfel-position-overlay .position-card-layer>.position-tile{pointer-events:auto}
.rotapfel-position-overlay .position-tile[data-inset]:not(.position-collision){border-color:transparent;box-shadow:none}
.rotapfel-position-overlay:not(.position-test-active) .position-tile[data-inset]:not(.selected):not(.multi-selected)::after{content:"";position:absolute;inset:var(--surface-inset);border:1px solid #7b9bac;border-radius:10px;pointer-events:none}
.rotapfel-position-overlay .position-selection-layer{position:absolute;inset:0;z-index:1;pointer-events:none}
.rotapfel-position-overlay .position-selection-frame{position:absolute;box-sizing:border-box;border:3px solid #009ac4;border-radius:10px}
.rotapfel-position-overlay .position-selection-frame[data-reference]{border:4px solid #27ae60}
.rotapfel-position-overlay.position-test-active .position-workspace{background-image:none!important;background-color:transparent!important}.rotapfel-position-overlay.position-test-active .position-tile{outline:none!important;border-color:transparent!important;box-shadow:none!important;cursor:default!important}.rotapfel-position-overlay.position-test-active .position-resize,.rotapfel-position-overlay.position-test-active [data-resize-axis],.rotapfel-position-overlay.position-test-active .position-options-pane{display:none!important}.rotapfel-position-overlay.position-test-active .position-editor-body{grid-template-columns:minmax(0,1fr)}.rotapfel-position-overlay.position-test-active .position-tile .external-card-slot{pointer-events:auto!important}.rotapfel-position-overlay.position-test-active .position-tile .external-card-slot>*{pointer-events:auto!important}.rotapfel-position-overlay.position-test-active .position-drag-handle{display:none!important}.rotapfel-position-overlay.position-test-active .position-tile{touch-action:auto!important}.rotapfel-position-overlay.position-test-active .position-tile .external-card-preview{touch-action:auto!important}.rotapfel-position-overlay.position-test-active .position-tools #snap,.rotapfel-position-overlay.position-test-active .position-tools #snap-size,.rotapfel-position-overlay.position-test-active .position-tools #snap-guides{pointer-events:none}.rotapfel-position-overlay.position-test-active #position-test-toggle{background:var(--primary-color,#0399ca)!important;color:white!important}.rotapfel-position-overlay.position-test-active .position-canvas-pane{overflow:auto}
/* Alpha 13.7.105: mobile-first editor controls, without changing card geometry. */
.rotapfel-position-overlay #position-mobile-options{display:none}
.rotapfel-position-overlay .position-tools{gap:8px;align-items:center}
.rotapfel-position-overlay .position-tools button{min-height:40px}
@media(max-width:767px){
 .rotapfel-position-overlay .position-tools{padding:8px!important;gap:6px;max-height:34vh;overflow-y:auto;align-content:start}
 .rotapfel-position-overlay .position-tools>strong{flex:1 1 100%;font-size:14px}
 .rotapfel-position-overlay .position-tools #position-room{max-width:165px!important}
 .rotapfel-position-overlay .position-tools #position-height-label{font-size:11px;flex:1 1 auto}
 .rotapfel-position-overlay .position-tools #position-test-toggle,.rotapfel-position-overlay .position-tools #position-mobile-options{flex:1 1 120px}
 .rotapfel-position-overlay #position-mobile-options{display:inline-flex;justify-content:center;align-items:center}
 .rotapfel-position-overlay .position-editor-body{display:block;position:relative;flex:1;min-height:0;overflow:hidden}
 /* Fill the flex body's remaining space, not a percentage of the entire editor in WebKit. */
 .rotapfel-position-overlay .position-canvas-pane{position:absolute!important;inset:0;overflow:auto}
 .rotapfel-position-overlay .position-options-pane{display:none;position:absolute;z-index:15;left:0;right:0;bottom:0;top:auto;max-height:min(65vh,620px);overflow:auto;background:var(--card-background-color,#fff);border-top:2px solid var(--primary-color,#009ac4);box-shadow:0 -8px 24px #0004;padding:12px 14px 24px}
 .rotapfel-position-overlay.position-mobile-options-open:not(.position-test-active) .position-options-pane{display:block}
 .rotapfel-position-overlay.position-test-active #position-mobile-options{display:none}
 .rotapfel-position-overlay .position-options-pane .align-grid{grid-template-columns:1fr 1fr}
 .rotapfel-position-overlay .position-options-pane button{min-height:44px}
}

/* Alpha 13.7.105: unified touch targets and compact logical tool groups. */
.rotapfel-position-overlay{isolation:isolate}
.rotapfel-position-overlay .position-tools{position:relative;z-index:20;gap:8px;align-items:center}
.rotapfel-position-overlay .position-tools button,
.rotapfel-position-overlay .position-options-pane button,
.rotapfel-position-overlay .position-section>summary{
  box-sizing:border-box;position:relative;pointer-events:auto;touch-action:manipulation;
  -webkit-tap-highlight-color:rgba(0,153,196,.2);user-select:none;
}
.rotapfel-position-overlay .position-tools button,
.rotapfel-position-overlay .position-options-pane button{min-height:46px;min-width:44px;padding:10px 12px;font-size:13px;line-height:1.3;display:inline-flex;align-items:center;justify-content:center;text-align:center}
.rotapfel-position-overlay .position-options-pane .position-section>summary{min-height:48px;display:list-item;padding:14px 8px;line-height:1.35}
.rotapfel-position-overlay .position-options-pane{padding:12px 16px;overscroll-behavior:contain}
.rotapfel-position-overlay .position-editor-body{grid-template-columns:minmax(0,1.55fr) minmax(380px,1fr)}
.rotapfel-position-overlay .position-options-pane .align-grid,
.rotapfel-position-overlay .position-options-pane .position-global-buttons{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.rotapfel-position-overlay .position-section{margin:7px 0;padding:0 10px 8px}
.rotapfel-position-overlay .position-section:not([open]){padding-bottom:0}
.rotapfel-position-overlay .position-section p.muted{margin:7px 0;line-height:1.35}
.rotapfel-position-overlay .position-options-pane label{margin:8px 0}
.rotapfel-position-overlay .position-options-pane input:not([type=checkbox]),
.rotapfel-position-overlay .position-options-pane select{min-height:44px;touch-action:manipulation}
.rotapfel-position-overlay .position-editor-actions{margin:8px 0}
@media(max-width:1000px) and (min-width:768px){.rotapfel-position-overlay .position-editor-body{grid-template-columns:minmax(0,1fr) minmax(330px,1fr)}}
@media(max-width:767px){
 .rotapfel-position-overlay .position-tools{z-index:21;max-height:32vh;overflow-y:auto;overscroll-behavior:contain}
 .rotapfel-position-overlay .position-tools button{min-height:48px}
 .rotapfel-position-overlay .position-options-pane{z-index:20;max-height:min(70vh,660px);padding:10px 12px;box-shadow:0 -5px 24px #0003}
 .rotapfel-position-overlay .position-options-pane .align-grid,
 .rotapfel-position-overlay .position-options-pane .position-global-buttons{grid-template-columns:repeat(2,minmax(0,1fr))}
}

/* Alpha 13.7.105: keep mobile navigation above the canvas and always reachable. */
@media(max-width:767px){
 .rotapfel-position-overlay{height:100dvh!important;max-height:100dvh!important;overflow:hidden!important}
 .rotapfel-position-overlay .position-tools{
   position:relative!important;z-index:100!important;isolation:isolate;
   flex:0 0 auto!important;max-height:min(30dvh,230px)!important;
   overflow-y:auto!important;overflow-x:hidden!important;
   background:var(--primary-background-color,#fff)!important;
   box-shadow:0 3px 12px #0003;box-sizing:border-box;
   padding:8px 10px!important;align-content:flex-start;
 }
 .rotapfel-position-overlay .position-tools>strong{flex:1 1 50%!important;min-width:0}
 .rotapfel-position-overlay .position-tools #close{
   order:-1!important;flex:1 1 100%!important;margin:0!important;
   position:sticky!important;top:0!important;z-index:102!important;
   background:var(--primary-color,#168fc0)!important;color:white!important;
   min-height:48px!important;width:100%!important;
 }
 .rotapfel-position-overlay .position-editor-body{z-index:1!important;min-height:0!important;overflow:hidden!important}
 .rotapfel-position-overlay .position-canvas-pane{z-index:0!important;overflow:auto!important;overscroll-behavior:contain}
 .rotapfel-position-overlay .position-workspace{isolation:isolate}
 .rotapfel-position-overlay .position-options-pane{z-index:30!important}
}

/* Alpha 13.7.98: safe-area navigation, fixed compact toolbar, scroll-first mobile canvas. */
.rotapfel-position-overlay #position-nav-toggle,.rotapfel-position-overlay #position-touch-mode{display:none}
@media(max-width:767px){
 .rotapfel-position-overlay{padding-top:env(safe-area-inset-top,0px)!important}
 .rotapfel-position-overlay .position-tools{
   position:relative!important;z-index:100!important;max-height:none!important;
   overflow:visible!important;flex:0 0 auto!important;box-shadow:0 3px 10px #0002;
   padding:8px 10px!important;gap:7px!important;align-content:center!important;
 }
 .rotapfel-position-overlay .position-tools>strong{flex:1 1 100%!important;order:-3}
 .rotapfel-position-overlay .position-tools #close{
   order:0!important;position:relative!important;top:auto!important;z-index:auto!important;
   flex:1 1 100%!important;width:auto!important;min-height:46px!important;
   margin:0!important;background:var(--primary-color,#168fc0)!important;color:#fff!important;
 }
 .rotapfel-position-overlay #position-nav-toggle,.rotapfel-position-overlay #position-touch-mode,.rotapfel-position-overlay #position-mobile-select,.rotapfel-position-overlay #position-mobile-select-all{display:inline-flex;flex:1 1 125px}
 .rotapfel-position-overlay #position-nav-toggle{order:-2}
 .rotapfel-position-overlay #position-touch-mode{order:-1}
 .rotapfel-position-overlay #position-mobile-select{order:-1}
 .rotapfel-position-overlay #position-mobile-select-all{order:-1}
 .rotapfel-position-overlay .position-tools> :not(strong):not(#position-nav-toggle):not(#position-touch-mode):not(#position-mobile-select):not(#position-mobile-select-all):not(#close){display:none!important}
 .rotapfel-position-overlay.position-nav-expanded .position-tools> :not(strong):not(#position-nav-toggle):not(#position-touch-mode):not(#position-mobile-select):not(#position-mobile-select-all):not(#close){display:flex!important}
 .rotapfel-position-overlay.position-nav-expanded .position-tools #position-test-hint[hidden]{display:none!important}
 .rotapfel-position-overlay .position-canvas-pane{overflow-y:auto!important;-webkit-overflow-scrolling:touch;touch-action:pan-y pan-x!important}
 .rotapfel-position-overlay:not(.position-touch-drag) .position-tile{touch-action:pan-y pan-x!important;cursor:default!important}
 .rotapfel-position-overlay:not(.position-touch-drag) .position-tile .position-drag-handle{touch-action:pan-y pan-x!important;pointer-events:none!important}
 .rotapfel-position-overlay:not(.position-touch-drag) .position-tile .position-resize,.rotapfel-position-overlay:not(.position-touch-drag) .position-tile .position-resize-edge{pointer-events:none!important}
 .rotapfel-position-overlay.position-touch-drag .position-tile{touch-action:none!important}
 .rotapfel-position-overlay #position-touch-mode[aria-pressed="true"]{background:var(--primary-color,#168fc0)!important;color:#fff!important}
 .rotapfel-position-overlay .position-options-pane{z-index:110!important}
}
/* Alpha 13.9.33: compact touch-first editor controls and readable mode feedback. */
.rotapfel-position-overlay #position-touch-hint{display:none}
@media(max-width:767px){
 .rotapfel-position-overlay .position-tools{padding:calc(8px + env(safe-area-inset-top,0px)) 10px 8px!important;gap:6px!important}
 .rotapfel-position-overlay .position-tools #position-nav-toggle,
 .rotapfel-position-overlay .position-tools #position-touch-mode,
 .rotapfel-position-overlay .position-tools #position-mobile-select,
 .rotapfel-position-overlay .position-tools #position-mobile-select-all{
   flex:1 1 calc(50% - 6px)!important;min-width:0!important;min-height:48px!important;
 }
 .rotapfel-position-overlay .position-options-pane{padding-bottom:calc(16px + env(safe-area-inset-bottom,0px))!important}
 .rotapfel-position-overlay.position-touch-drag .position-tile .position-drag-handle{touch-action:none!important}
 .rotapfel-position-overlay .position-resize,
 .rotapfel-position-overlay .position-resize-edge{min-width:24px;min-height:24px;touch-action:none}
 .rotapfel-position-overlay #position-touch-hint{display:block;flex:1 1 100%;font-size:12px;line-height:1.35;padding:3px 6px;opacity:.9}
}
`;overlay.append(style);
    const canvasPane=overlay.querySelector('.position-canvas-pane');
    const scrollKey=JSON.stringify([this.editing,tab.id,activeRoom?.id]);
    const scrollPositions=this._positionScroll??=new Map();
    const canvasWorkspace=overlay.querySelector('.position-workspace');
    const cardLayer=document.createElement('div');
    cardLayer.className='position-card-layer';
    cardLayer.append(...canvasWorkspace.children);
    const selectionLayer=document.createElement('div');
    selectionLayer.className='position-selection-layer';
    selectionLayer.setAttribute('aria-hidden','true');
    canvasWorkspace.append(cardLayer,selectionLayer);
    const selectionFrames=new Map();
    const visibleCardInsets=new Map();
    const visibleCardBounds=(id,position)=>{
      const tile=tileFor(id);
      const slot=tile?.querySelector('.external-card-slot');
      if(!slot)return position;
      const observed=observedSurfaces.get(slot);
      const host=slot.firstElementChild;
      const surface=slot.dataset.mounted==='1'&&(
        observed?.isConnected&&observed!==host?observed:measureRotapfelCard(host)?.surface);
      // A host can retain the staging dimensions while its inner card reflows.
      const bounds=surface&&this.positionSurface(tile,slot,surface);
      if(bounds){
        const left=Math.max(0,bounds.left),top=Math.max(0,bounds.top);
        const right=Math.min(position.w,bounds.right),bottom=Math.min(position.h,bounds.bottom);
        if(right>left&&bottom>top)visibleCardInsets.set(id,{left,top,w:right-left,h:bottom-top,card:bounds.edge.localName==='ha-card',extraW:bounds.extraW,extraH:bounds.extraH});
      }
      const inset=visibleCardInsets.get(id);
      if(!inset)return null;
      const left=Math.min(inset.left,position.w),top=Math.min(inset.top,position.h);
      const w=Math.min(inset.w,position.w-left),h=Math.min(inset.h,position.h-top);
      return w>0&&h>0?{x:position.x+left,y:position.y+top,w,h}:null;
    };
    const updateSelectionFrame=(id,position)=>{
      const frame=selectionFrames.get(id);
      if(!position)return;
      const tile=tileFor(id);
      const measured=visibleCardBounds(id,position);
      if(!measured&&frame?.style.width)return;
      const {x,y,w,h}=measured??position;
      if(tile){
        const left=x-position.x,top=y-position.y;
        const right=position.w-left-w,bottom=position.h-top-h;
        const inset=left>0||top>0||right>0||bottom>0;
        // The tile is the saved staging rectangle. Paint its border on the
        // measured surface, including when the card is not selected.
        tile.toggleAttribute('data-inset',inset);
        // Keep the staging size for responsive cards. Trim only surplus paint
        // and pointer hits, never the card itself or a multi-card container.
        const paint=visibleCardInsets.get(id);
        const trim=paint?.card&&Math.max(left,top,right,bottom)>2;
        tile.style.clipPath=trim?'inset('+[top,right-paint.extraW,bottom-paint.extraH,left].map(n=>Math.max(0,n-1)+'px').join(' ')+')':'';
        if(inset)tile.style.setProperty('--surface-inset',
          [top,right,bottom,left].map(n=>(n-tile.clientLeft)+'px').join(' '));
        const handles=[
          ['x',{right,top:top+h*0.12,height:h*0.76}],
          ['y',{bottom,left:left+w*0.12,width:w*0.76}],
          ['xy',{right,bottom}]
        ];
        for(const [axis,styles] of handles){
          const handle=tile.querySelector(`[data-resize-axis="${axis}"]`);
          if(handle)for(const [property,value] of Object.entries(styles))handle.style[property]=inset?value+'px':'';
        }
      }
      if(frame)Object.assign(frame.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});
    };
    const heightLabel=overlay.querySelector('#position-height-label');
    const presentation=this.presentationFor({canvas:this.canvas,tabs:this.layout},tab);
    const german=this.t('de','en')==='de';
    const compactNavigation=()=>this._deviceLayoutProfile==='iphone'||(presentation.scaleNavigationWithCanvas===true&&
      window.matchMedia('(max-width: 767px), (max-width: 870px) and (pointer: coarse)').matches);
    const navigation=renderRotapfelNavigation(presentation,{
      german,preview:true,wide:!compactNavigation()&&width>=870,
      showSidebar:canShowRotapfelSidebar(this._hass,presentation,location.search)
    });
    const roomTabs=renderRotapfelRoomTabs(rotapfelNavigationRooms(tab.rooms||[]),activeRoom?.id,presentation,{german,onRoom:id=>{
      const select=overlay.querySelector('#position-room');
      if(select.value===id)return;
      select.value=id;
      select.dispatchEvent(new Event('change'));
    }});
    const preview=document.createElement('div');
    preview.className='position-navigation-preview';
    const navigationLayout=document.createElement('div');
    navigationLayout.className='rotapfel-navigation-layout';
    navigationLayout.toggleAttribute('data-compact',compactNavigation());
    const navigationSurface=document.createElement('div');
    navigationSurface.className='rotapfel-navigation-surface';
    if(roomTabs)navigationLayout.append(roomTabs);
    preview.append(navigationLayout);
    if(navigation)navigationLayout.append(navigation);
    navigationLayout.append(navigationSurface);
    navigationSurface.append(canvasWorkspace);
    // Navigation occupies its own non-placeable surface; clip card painting to the card workspace.
    navigationSurface.style.overflow='hidden';
    canvasWorkspace.style.overflow='hidden';
    canvasPane.prepend(preview);
    const navStyle=document.createElement('style');
    navStyle.textContent=rotapfelNavigationCss+`
      .position-navigation-preview{box-shadow:inset 0 0 0 2px #5a9cb8;padding:2px;box-sizing:border-box}
      .position-navigation-preview .position-workspace{border:0}
      .position-test-active :is(.area-frame-grip,.area-frame-edge){display:none!important}
      .position-test-active .rotapfel-area-frame > span{pointer-events:none!important}
    `;
    if(/^#[a-f0-9]{6}$/i.test(presentation.background?.color||'')){
      navigation?.style.setProperty('background-color',presentation.background.color);
    }
    overlay.append(navStyle);
    const navigationObstacles=()=>measureRotapfelNavigationObstacles(canvasWorkspace,[navigation,roomTabs]);
    const clearsNavigation=(q,previous)=>navigationObstacles().every(obstacle=>{
      if(!this.rectanglesOverlap(q,obstacle,0))return true;
      // Let a manual edit retreat from a legacy collision. No new part of
      // either bar may be covered, even if the total overlap would be smaller.
      if(!previous||q.w>previous.w||q.h>previous.h)return false;
      return Math.max(q.x,obstacle.x)>=previous.x&&Math.max(q.y,obstacle.y)>=previous.y&&
        Math.min(q.x+q.w,obstacle.x+obstacle.w)<=previous.x+previous.w&&
        Math.min(q.y+q.h,obstacle.y+obstacle.h)<=previous.y+previous.h;
    });
    const refreshCanvasHeight=()=>{
      const bottom=dynamicHeight||height<displayHeight?Math.max(height,...[...positions.values(),...areaFrames].map(q=>q.y+q.h+(dynamicHeight?16:0))):height;
      canvasWorkspace.style.height=Math.ceil(bottom)+'px';
      navigationSurface.style.height=Math.ceil(bottom*workspaceScale)+'px';
      if(heightLabel)heightLabel.textContent=`${width} × ${Math.ceil(dynamicHeight?bottom:height)} CSS-px (${dynamicHeight?this.t("Höhe dynamisch","Expandable height"):this.t("feste Displaygröße","fixed display size")})`;
    };
    this.shadowRoot.append(overlay);
    this.editorBackground(canvasWorkspace,tab,'_positionImage');
    const optionsPanel=overlay.querySelector('#position-options-panel');
    optionsPanel?.querySelectorAll('details.position-section').forEach(section=>section.addEventListener('toggle',()=>{if(section.open)requestAnimationFrame(()=>{if(section.open)optionsPanel.scrollTop=0;});}));
    const mobileOptionsButton=overlay.querySelector('#position-mobile-options');
    const setMobileOptions=open=>{
      overlay.classList.toggle('position-mobile-options-open',!!open);
      mobileOptionsButton?.setAttribute('aria-expanded',String(!!open));
      mobileOptionsButton.textContent=open?this.t("✕ Optionen schließen","✕ Close options"):this.t("⚙ Kartenoptionen","⚙ Card options");
    };
    mobileOptionsButton?.addEventListener('click',()=>setMobileOptions(!overlay.classList.contains('position-mobile-options-open')));
    const navButton=overlay.querySelector('#position-nav-toggle');
    navButton?.addEventListener('click',()=>{
      const expanded=overlay.classList.toggle('position-nav-expanded');
      navButton.setAttribute('aria-expanded',String(expanded));
      navButton.textContent=expanded?this.t("✕ Navigation schließen","✕ Close navigation"):this.t("☰ Navigation","☰ Navigation");
    });
    // Alpha 13.8.9: mobile drawer is independent of canvas drag/scroll mode.
    const mobileDrawer=document.createElement('div');
    mobileDrawer.className='position-mobile-drawer';
    mobileDrawer.setAttribute('aria-label',this.t("Werkzeuge und Kartenoptionen","Tools and card options"));
    const mobileDrawerBackdrop=document.createElement('div');
    mobileDrawerBackdrop.className='position-mobile-backdrop';
    overlay.append(mobileDrawerBackdrop,mobileDrawer);
    const mobileTools=overlay.querySelector('.position-tools');
    const navigationSettings=document.createElement('button');
    navigationSettings.type='button';
    navigationSettings.className='secondary';
    navigationSettings.textContent=this.t('Navigation konfigurieren','Configure navigation');
    navigationSettings.onclick=()=>{
      overlay.querySelector('#close').click();
      this.presentationDialog(undefined,{navigation:true});
    };
    mobileTools.append(navigationSettings);
    const mobileOptionsPane=overlay.querySelector('.position-options-pane');
    const originalOptionsParent=mobileOptionsPane.parentNode;
    const originalOptionsNext=mobileOptionsPane.nextSibling;
    const footer=document.createElement('footer');footer.className='rw-foot';
    const count=overlay.querySelector('#multi-count');count.setAttribute('role','status');
    footer.append(overlay.querySelector('#close'),count);overlay.append(footer);
    const apple=this.shadowRoot.querySelector('.rw-apple');
    if(apple)mobileTools.querySelector('strong').prepend(apple.cloneNode(true));
    const movedTools=[...mobileTools.children].filter(el=>!el.matches('strong,#position-nav-toggle'));
    const editorEvents=new AbortController();
    let drawerMode;
    const installMobileDrawer=()=>{
      const narrow=overlay.getBoundingClientRect().width<768;
      if(narrow===drawerMode)return;
      drawerMode=narrow;
      const focused=this.shadowRoot.activeElement;
      const retain=focused&&(mobileDrawer.contains(focused)||mobileOptionsPane.contains(focused)||movedTools.some(el=>el.contains(focused)));
      if(narrow){
        mobileDrawer.append(...movedTools,mobileOptionsPane);
      }else{
        mobileTools.append(...movedTools);
        originalOptionsParent.insertBefore(mobileOptionsPane,originalOptionsNext);
      }
      const open=!!(narrow&&retain);
      overlay.classList.toggle('position-nav-expanded',open);
      navButton.setAttribute('aria-expanded',String(open));
      navButton.textContent=open?this.t('✕ Navigation schließen','✕ Close navigation'):this.t('☰ Navigation','☰ Navigation');
      if(retain)focused.focus({preventScroll:true});
    };
    installMobileDrawer();
    const drawerSize=new ResizeObserver(installMobileDrawer);
    drawerSize.observe(overlay);
    editorEvents.signal.addEventListener('abort',()=>drawerSize.disconnect(),{once:true});
    overlay.addEventListener('keydown',event=>{
      if(event.defaultPrevented||event.isComposing||event.key!=='Escape')return;
      event.preventDefault();event.stopPropagation();
      if(overlay.classList.contains('position-nav-expanded')){navButton.click();navButton.focus();}
      else if(overlay.classList.contains('position-test-active'))overlay.querySelector('#position-test-toggle').click();
      else overlay.querySelector('#close').click();
    },{signal:editorEvents.signal});
    mobileDrawerBackdrop.addEventListener('click',()=>{
      overlay.classList.remove('position-nav-expanded');
      navButton?.setAttribute('aria-expanded','false');
      if(navButton)navButton.textContent=this.t("☰ Navigation","☰ Navigation");
    });
    // Allow native touch scrolling inside the drawer even while dragging cards.
    for(const eventName of ['touchstart','touchmove','pointerdown','pointermove']){
      mobileDrawer.addEventListener(eventName,ev=>ev.stopPropagation(),{passive:true});
    }
    const touchHint=document.createElement('span');
    touchHint.id='position-touch-hint';
    touchHint.setAttribute('role','status');
    touchHint.textContent=this.t("Scrollmodus: Fläche mit dem Finger verschieben.","Scroll mode: Swipe to pan the canvas.");
    overlay.querySelector('.position-tools')?.append(touchHint);
    const touchModeButton=overlay.querySelector('#position-touch-mode');
    touchModeButton?.addEventListener('click',()=>{
      const dragging=overlay.classList.toggle('position-touch-drag');
      touchModeButton.setAttribute('aria-pressed',String(dragging));
      touchModeButton.textContent=dragging?this.t('✥ Verschieben aktiv','✥ Move enabled'):this.t("↕ Scrollen","↕ Scroll");
      touchHint.textContent=dragging?this.t("Verschiebemodus: Karten mit dem Finger ziehen. Zum Scrollen erneut umschalten.","Move mode: Drag cards to reposition them. Switch modes to scroll."):this.t("Scrollmodus: Fläche mit dem Finger verschieben. Zum Bearbeiten Verschieben aktivieren.","Scroll mode: Swipe to pan the canvas. Switch to Move to edit.");
    });
    style.textContent+=`
@media(max-width:767px){
 .rotapfel-position-overlay .position-tools{height:56px!important;min-height:56px!important;max-height:56px!important;overflow:hidden!important;display:flex!important;flex-wrap:nowrap!important;padding:6px 10px!important;align-items:center!important}
 .rotapfel-position-overlay .position-tools>strong{flex:1 1 auto!important;order:0!important;font-size:13px!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
 .rotapfel-position-overlay .position-tools #position-nav-toggle{order:-1!important;flex:0 0 auto!important;min-height:42px!important}
 .rotapfel-position-overlay .position-mobile-backdrop{display:none;position:fixed;inset:0;z-index:120;background:#0007}
 .rotapfel-position-overlay.position-nav-expanded .position-mobile-backdrop{display:block}
 .rotapfel-position-overlay .position-mobile-drawer{position:fixed!important;left:0;top:env(safe-area-inset-top,0px);bottom:0;width:min(88vw,390px);z-index:121!important;display:flex!important;flex-direction:column;gap:9px;padding:16px 12px calc(20px + env(safe-area-inset-bottom,0px));box-sizing:border-box;background:var(--card-background-color,#fff);box-shadow:8px 0 24px #0004;overflow-y:auto!important;overflow-x:hidden!important;-webkit-overflow-scrolling:touch!important;overscroll-behavior:contain;touch-action:pan-y!important;transform:translateX(-110%);visibility:hidden;transition:transform .2s ease,visibility .2s}
 .rotapfel-position-overlay.position-nav-expanded .position-mobile-drawer{transform:translateX(0);visibility:visible}
 .rotapfel-position-overlay .position-mobile-drawer>button{display:flex!important;min-height:44px;flex:0 0 auto;justify-content:center;touch-action:manipulation}
 .rotapfel-position-overlay .position-mobile-drawer>label{display:flex!important;align-items:center;gap:8px;flex:0 0 auto}
 .rotapfel-position-overlay .position-mobile-drawer>span{display:block!important}
 .rotapfel-position-overlay .position-mobile-drawer #position-mobile-options{display:none!important}
  /* Reparented controls must remain visible and scroll independently of card drag. */
  .rotapfel-position-overlay .position-mobile-drawer #position-touch-mode,
  .rotapfel-position-overlay .position-mobile-drawer #position-mobile-select,
  .rotapfel-position-overlay .position-mobile-drawer #position-mobile-select-all{display:flex!important;flex:0 0 auto!important}
  .rotapfel-position-overlay .position-mobile-drawer #close{position:static!important;order:0!important;width:100%!important;margin:0!important;background:var(--primary-color,#168fc0)!important;color:#fff!important}
  .rotapfel-position-overlay .position-mobile-drawer .position-section{max-width:100%;box-sizing:border-box}
  .rotapfel-position-overlay .position-select-all-inline{width:100%;margin:5px 0 10px;min-height:44px}
  .rotapfel-position-overlay .position-mobile-drawer .position-options-pane input,
  .rotapfel-position-overlay .position-mobile-drawer .position-options-pane select{max-width:100%}
  .rotapfel-position-overlay .position-mobile-drawer .position-options-pane .align-grid{grid-template-columns:repeat(2,minmax(0,1fr))!important}
  .rotapfel-position-overlay.position-nav-expanded .position-canvas-pane{pointer-events:none!important}
 .rotapfel-position-overlay .position-mobile-drawer .position-options-pane{display:block!important;position:static!important;flex:0 0 auto;max-height:none!important;overflow:visible!important;border:0!important;box-shadow:none!important;padding:12px 0!important;width:100%!important;background:transparent!important}
 .rotapfel-position-overlay .position-editor-body{display:block!important}
}
@media(min-width:768px){.rotapfel-position-overlay .position-mobile-drawer,.rotapfel-position-overlay .position-mobile-backdrop{display:none!important}}
`;
    // Use the allocated panel width for the existing touch and drawer rules.
    style.textContent=style.textContent
      .replaceAll('@media(max-width:767px)','@container rw-position (width < 768px)')
      .replaceAll('@media(min-width:768px)','@container rw-position (width >= 768px)')
      .replaceAll('@media(max-width:800px)','@container rw-position (width <= 800px)')
      .replaceAll('@media(max-width:1000px) and (min-width:768px)','@container rw-position (768px <= width <= 1000px)');
    style.textContent+=`
      @container rw-position (width >= 1000px){
        .rotapfel-position-overlay:not(.position-test-active) .position-editor-body{grid-template-columns:minmax(0,1fr) clamp(340px,29cqw,430px)}
      }
      .rotapfel-position-overlay .position-mobile-drawer>[hidden]{display:none!important}
      .rotapfel-position-overlay .position-mobile-drawer{background:var(--rw-panel)!important;color:var(--rw-ink)}
      .rotapfel-position-overlay .position-mobile-drawer .position-selection-sticky{position:static}
      .rotapfel-position-overlay .position-options-pane{scroll-padding-block:12px}
      @media(max-height:700px){.rotapfel-position-overlay .position-selection-sticky{position:static}}
    `;
    this.mountExternalCards();
    const guideX=document.createElement('div'),guideY=document.createElement('div');
    guideX.className='rotapfel-snap-guide-x';guideY.className='rotapfel-snap-guide-y';
    for(const guide of [guideX,guideY]){guide.style.cssText='position:absolute;pointer-events:none;z-index:10001;display:none;background:#ff9800;box-shadow:0 0 2px #222';canvasWorkspace.append(guide);}
    guideX.style.width='1px';guideX.style.height='100%';guideX.style.top='0';
    guideY.style.height='1px';guideY.style.width='100%';guideY.style.left='0';
    const magnetBadge=document.createElement('div');
    magnetBadge.textContent='🧲';
    magnetBadge.title=this.t("Magnet hat die Kartenposition korrigiert","Snapped to a nearby card");
    magnetBadge.style.cssText='position:absolute;z-index:10002;pointer-events:none;display:none;font-size:22px;line-height:1;padding:5px;background:#e8f5e9;border:2px solid #20a35b;border-radius:9px;box-shadow:0 2px 8px #0003';
    canvasWorkspace.append(magnetBadge);
    const hideGuides=()=>{guideX.style.display='none';guideY.style.display='none';magnetBadge.style.display='none';};
    const showMagnetFeedback=(raw,aligned,q,snapActive)=>{
      const xSnapped=snapActive&&(Math.abs(aligned.x-raw.x)>0.001||Math.abs(aligned.w-raw.w)>0.001);
      const ySnapped=snapActive&&(Math.abs(aligned.y-raw.y)>0.001||Math.abs(aligned.h-raw.h)>0.001);
      guideX.style.background=xSnapped?'#20a35b':'#ff9800';
      guideY.style.background=ySnapped?'#20a35b':'#ff9800';
      guideX.style.width=xSnapped?'3px':'1px';
      guideY.style.height=ySnapped?'3px':'1px';
      magnetBadge.style.display=xSnapped||ySnapped?'block':'none';
      if(xSnapped||ySnapped){
        magnetBadge.style.left=Math.min(width-45,Math.max(0,q.x+q.w-12))+'px';
        magnetBadge.style.top=Math.max(0,q.y-38)+'px';
      }
    };
    const magnetize=(peers,q,axis,applySnap=false,snapped=new Set())=>{
      // Prefer exact adjacent edges over matching centers or distant edges.
      // Use the unrounded pointer coordinates; grid is only a fallback.
      const threshold=18/Math.max(0.5,workspaceScale||1);
      const overlap=(a,b,c,d)=>Math.min(b,d)-Math.max(a,c)>=-threshold;
      const choicesX=[],choicesY=[];
      const resizeGap=axis==='move'?0:fixedGap();
      const offer=(list,delta,line,priority)=>{if(Math.abs(delta)<=threshold)list.push({delta,line,priority});};
      for(const p of peers){
        if(axis==='move'){
          // Side-by-side: moving right edge to peer left, or left to peer right.
          if(overlap(q.y,q.y+q.h,p.y,p.y+p.h)){
            offer(choicesX,p.x-(q.x+q.w),p.x,0);
            offer(choicesX,p.x+p.w-q.x,p.x+p.w,0);
          }
          // Stacked cards: moving bottom to peer top, or top to peer bottom.
          if(overlap(q.x,q.x+q.w,p.x,p.x+p.w)){
            offer(choicesY,p.y-(q.y+q.h),p.y,0);
            offer(choicesY,p.y+p.h-q.y,p.y+p.h,0);
          }
          // Align corresponding edges and centers when near each other.
          for(const [delta,line] of [[p.x-q.x,p.x],[p.x+p.w-(q.x+q.w),p.x+p.w],[p.x+p.w/2-(q.x+q.w/2),p.x+p.w/2]])
            offer(choicesX,delta,line,1);
          for(const [delta,line] of [[p.y-q.y,p.y],[p.y+p.h-(q.y+q.h),p.y+p.h],[p.y+p.h/2-(q.y+q.h/2),p.y+p.h/2]])
            offer(choicesY,delta,line,1);
        }else{
          if(axis.includes('x')){
            if(overlap(q.y,q.y+q.h,p.y,p.y+p.h))
              offer(choicesX,p.x-resizeGap-(q.x+q.w),p.x-resizeGap,0);
            offer(choicesX,p.x+p.w-(q.x+q.w),p.x+p.w,1);
          }
          if(axis.includes('y')){
            if(overlap(q.x,q.x+q.w,p.x,p.x+p.w))
              offer(choicesY,p.y-resizeGap-(q.y+q.h),p.y-resizeGap,0);
            offer(choicesY,p.y+p.h-(q.y+q.h),p.y+p.h,1);
          }
        }
      }
      const pick=list=>list.sort((a,b)=>a.priority-b.priority||Math.abs(a.delta)-Math.abs(b.delta))[0]||null;
      const mx=pick(choicesX),my=pick(choicesY);
      if(applySnap){
        if(axis==='move'){if(mx)q.x+=mx.delta;if(my)q.y+=my.delta;}
        else{
          // Derive the size from the target edge to avoid fractional pointer drift.
          if(mx){q.w=mx.line-q.x;snapped.add('w');}
          if(my){q.h=my.line-q.y;snapped.add('h');}
        }
      }
      const show=overlay.querySelector('#snap-guides').checked;
      guideX.style.display=show&&mx?'block':'none';if(mx)guideX.style.left=mx.line+'px';
      guideY.style.display=show&&my?'block':'none';if(my)guideY.style.top=my.line+'px';
      return q;
    };
    const snapPosition=(raw,axis,free,peers,constrain=q=>q)=>{
      const gridActive=overlay.querySelector('#snap').checked&&!free;
      const magnetActive=overlay.querySelector('#magnet').checked&&!free;
      const keys=axis==='move'?['x','y']:[...axis].map(key=>key==='x'?'w':'h');
      const snapped=new Set();
      const aligned=magnetize(peers,{...raw},axis,magnetActive,snapped);
      const q={...raw};
      for(const key of keys){
        if(magnetActive&&(snapped.has(key)||aligned[key]!==raw[key]))q[key]=aligned[key];
        else if(gridActive)q[key]=snap(raw[key]);
      }
      const result=constrain(q);
      for(const [key,guide] of [['x',guideX],['w',guideX],['y',guideY],['h',guideY]]){
        if(result[key]!==q[key]){
          guide.style.display='none';
          aligned[key]=raw[key];
        }
      }
      showMagnetFeedback(raw,aligned,result,magnetActive);
      return result;
    };
    let workspaceScale=1;
    const zoomControl=overlay.querySelector('#position-zoom');
    zoomControl.value=this._positionZoom||'fit';
    const scaleWorkspace=()=>{
      if(!overlay.isConnected)return;
      const usableW=Math.max(1,canvasPane.clientWidth-24);
      const fittedWidth=Math.min(usableW,width);
      const zoom=zoomControl.value;
      const scaledWidth=zoom==='fit'?fittedWidth:Math.ceil(width*Number(zoom)/100)+4;
      preview.style.width=scaledWidth+'px';
      const compact=compactNavigation();
      navigationLayout.toggleAttribute('data-compact',compact);
      workspaceScale=zoom==='fit'?Math.min((navigationSurface?.clientWidth||fittedWidth)/width,1):Number(zoom)/100;
      // Preserve a usable edge target even when the profile is scaled down.
      const hit=matchMedia('(any-pointer: coarse)').matches?24:12;
      canvasWorkspace.style.setProperty('--edge-hit',(hit/Math.max(0.01,Math.min(1,workspaceScale)))+'px');
      canvasWorkspace.style.transform=`scale(${workspaceScale})`;
      scaleRotapfelNavigation(presentation,navigationLayout,navigation,roomTabs,width,workspaceScale);
      const roomHeight=!compact&&roomTabs?roomTabs.getBoundingClientRect().height+12:0;
      height=Math.max(1,displayHeight-Math.ceil(roomHeight/(zoom==='fit'?workspaceScale:Math.min(fittedWidth/width,1))));
      refreshCanvasHeight();
    };
    zoomControl.onchange=()=>{
      this._positionZoom=zoomControl.value;
      scaleWorkspace();
    };
    const testToggle=overlay.querySelector('#position-test-toggle');
    let positionTestActive=false;
    const setPositionTest=active=>{
      if(active)setMobileOptions(false);
      positionTestActive=active;
      overlay.classList.toggle('position-test-active',active);
      testToggle.textContent=active?this.t("✎ Zurück zu Bearbeiten","✎ Back to editing"):this.t("▶ Testen","▶ Test");
      testToggle.setAttribute('aria-pressed',String(active));
      overlay.querySelector('#position-test-hint').hidden=!active;
      hideGuides();
      overlay.querySelectorAll('.position-tile').forEach(tile=>{
        tile.style.touchAction=active?'auto':'none';
        tile.querySelectorAll('.external-card-slot').forEach(slot=>slot.style.pointerEvents=active?'auto':'');
      });
      // Keep the current in-memory positions and card instances; never re-render the editor.
      scaleWorkspace();
      
    };
    testToggle.onclick=()=>setPositionTest(!positionTestActive);
    refreshCanvasHeight();scaleWorkspace();
    if(scrollPositions.has(scrollKey)){
      const [left,top]=scrollPositions.get(scrollKey);
      canvasPane.scrollTo(left,top);
    }
    const canvasResizeObserver=new ResizeObserver(()=>requestAnimationFrame(scaleWorkspace));
    canvasResizeObserver.observe(canvasPane);
    // Editor-only collision indicators: geometry is based on saved card frames,
    // not on the scaled custom-card DOM. Touching edges are not collisions.
    const refreshCollisions=()=>{
      const collided=new Set(), entries=cards.map(({c})=>({id:c.id,q:positions.get(c.id)})).filter(v=>v.q);
      for(let i=0;i<entries.length;i++)for(let j=i+1;j<entries.length;j++){
        const a=entries[i].q,b=entries[j].q;
        if(Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)>1&&
           Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)>1){
          collided.add(entries[i].id);collided.add(entries[j].id);
        }
      }
      for(const tile of overlay.querySelectorAll('.position-tile[data-id]')){
        const hit=collided.has(tile.dataset.id);
        tile.classList.toggle('position-collision',hit);
        tile.title=hit?this.t("Überlappung mit einer anderen Karte","Overlaps another card"):'';
      }
    };
    let finishMeasuredAreaResize=()=>{};
    const cardsById=new Map(cards.map(({c})=>[c.id,c]));
    const openingFrames=new Set(areaFrames.filter(f=>f.autoFit!==false&&f.members.some(id=>
      cardsById.get(id)?.type==='custom')));
    const manualAreas=new Set();
    let pendingAreaResize=null;
    const fitPositionCards=()=>{
      this.fitCanvasCards(overlay,observeCardSurface);
      for(const slot of overlay.querySelectorAll('.external-card-slot[data-fit-width]')){
        this.fitInsertedCard(slot,{width:Number(slot.dataset.fitWidth),height:Number(slot.dataset.fitHeight)},update);
      }
      refreshCollisions();
      for(const id of positions.keys())updateSelectionFrame(id,positions.get(id));
      finishMeasuredAreaResize();
      fitMeasuredAreas(openingFrames,false);
      fitMeasuredAreas(manualAreas,true);
    };
    let fitQueued=false;
    const scheduleFit=()=>{if(fitQueued)return;fitQueued=true;requestAnimationFrame(()=>{fitQueued=false;if(overlay.isConnected)fitPositionCards();});};
    scheduleFit();
    requestAnimationFrame(()=>requestAnimationFrame(scheduleFit));
    const pendingFrameFits=new Map();
    let frameFitQueued=false;
    const flushFrameFits=()=>{
      frameFitQueued=false;
      if(!overlay.isConnected){pendingFrameFits.clear();return;}
      fitPositionCards();
      for(const [id,request] of pendingFrameFits){
        if(positions.get(id)!==request.position){pendingFrameFits.delete(id);continue;}
        const tile=[...overlay.querySelectorAll('.position-tile[data-id]')].find(el=>el.dataset.id===id);
        const slot=tile?.querySelector('.external-card-slot');
        const signature=[slot?.dataset.fitWidth,slot?.dataset.fitHeight,slot?.dataset.fitScale].join(':');
        if(!slot?.dataset.fitScale||signature===request.signature)continue;
        request.signature=signature;
        const changed=this.autoFitExternalFrames(tab,overlay,positions,update,id,request.preserveVisible);
        if(changed&&request.preserveVisible){pendingFrameFits.delete(id);continue;}
        request.position=positions.get(id);
      }
    };
    const queueFrameFits=()=>{if(!frameFitQueued){frameFitQueued=true;requestAnimationFrame(flushFrameFits);}};
    const requestFrameFit=(id,preserveVisible=false)=>{
      const request={position:positions.get(id),signature:null,preserveVisible};
      pendingFrameFits.set(id,request);
      queueFrameFits();
      setTimeout(()=>{if(pendingFrameFits.get(id)===request)pendingFrameFits.delete(id);},5000);
    };
    const onCardGeometry=()=>{
      scheduleFit();
      if(pendingFrameFits.size)queueFrameFits();
    };
    const positionObserver=new ResizeObserver(onCardGeometry);
    const observedHosts=new WeakMap(),observedSurfaces=new WeakMap(),redrawObservers=new Map();
    const observeCardSurface=(slot,surface)=>{
      const host=slot.firstElementChild;
      // A sizing wrapper may stay constant while its inner card changes.
      if(surface&&surface.localName!=='ha-card')surface=this.cardModSurface(host)||surface;
      const redrawObserver=redrawObservers.get(slot);
      if(redrawObserver&&host){
        redrawObserver.disconnect();
        observeRotapfelCardRedraw(redrawObserver,host,surface);
      }
      const next=surface;
      const previous=observedSurfaces.get(slot);
      if(previous===next)return;
      if(previous&&previous!==host)positionObserver.unobserve(previous);
      // Late card-mod borders can change the outer edge without changing content size.
      if(next&&next!==host)positionObserver.observe(next,{box:'border-box'});
      observedSurfaces.set(slot,next);
    };
    const observeCardHost=slot=>{
      const previous=observedHosts.get(slot),host=slot.firstElementChild;
      if(previous===host)return;
      redrawObservers.get(slot)?.disconnect();
      redrawObservers.delete(slot);
      observeCardSurface(slot,undefined);
      if(previous)positionObserver.unobserve(previous);
      if(host){
        positionObserver.observe(host);
        redrawObservers.set(slot,new MutationObserver(onCardGeometry));
      }
      observedHosts.set(slot,host);
    };
    const slotObserver=new MutationObserver(records=>{
      for(const {target} of records)observeCardHost(target);
      onCardGeometry();
    });
    overlay.querySelectorAll('.position-tile').forEach(tile=>positionObserver.observe(tile));
    overlay.querySelectorAll('.position-tile .external-card-slot').forEach(slot=>{
      observeCardHost(slot);
      slotObserver.observe(slot,{childList:true});
    });

    const editorEntryDirty=this.dirty;
    const capturePositions=()=>({order:cards.map(({c})=>c.id),frames:structuredClone(areaFrames),cards:new Map(cards.map(({c})=>[c.id,{q:{...positions.get(c.id)},position:c.position?{...c.position}:null,groupId:c.groupId||null}]))});
    const initialPositions=capturePositions();
    const tileFor=id=>[...overlay.querySelectorAll('.position-tile[data-id]')].find(el=>el.dataset.id===id);

    const layerOf=c=>Math.max(0,Math.min(9999,Math.round(Number(c.position?.z)||0)));
    const applyLayerStyle=c=>{const el=tileFor(c.id);if(el)el.style.zIndex=String(layerOf(c));};
    const undoHistory=[],redoHistory=[];
    const sameSnapshot=(a,b)=>JSON.stringify([a.frames,[...a.cards]])===JSON.stringify([b.frames,[...b.cards]]);
    const refreshHistory=()=>{
      overlay.querySelector('#undo-position').disabled=!undoHistory.length;
      overlay.querySelector('#redo-position').disabled=!redoHistory.length;
    };
    const rememberChange=()=>{
      openingFrames.clear();manualAreas.clear();
      pendingAreaResize=null;
      const current=capturePositions(),last=undoHistory[undoHistory.length-1];
      if(last&&sameSnapshot(last,current))return;
      undoHistory.push(current);if(undoHistory.length>60)undoHistory.shift();
      redoHistory.length=0;refreshHistory();
    };
    const restorePositions=snapshot=>{
      openingFrames.clear();manualAreas.clear();
      pendingAreaResize=null;
      visibleCardInsets.clear();
      for(const {c} of cards){
        const v=snapshot.cards.get(c.id);if(!v)continue;
        positions.set(c.id,{...v.q});
        if(v.position===null)delete c.position;else c.position={...v.position};if(v.groupId)c.groupId=v.groupId;else delete c.groupId;
        const el=[...overlay.querySelectorAll('.position-tile[data-id]')].find(x=>x.dataset.id===c.id);
        if(el){
          if(c.position?.frameFit)el.dataset.frameFit=JSON.stringify(c.position.frameFit);
          else delete el.dataset.frameFit;
          el.style.zIndex=String(layerOf(c));el.style.left=v.q.x+'px';el.style.top=v.q.y+'px';el.style.width=v.q.w+'px';el.style.height=v.q.h+'px';}
      }
      const rank=new Map(snapshot.order.map((id,i)=>[id,i]));
      cards.sort((a,b)=>rank.get(a.c.id)-rank.get(b.c.id));
      if(activeRoom)activeRoom.cards.splice(0,activeRoom.cards.length,...cards.map(v=>v.c));
      renderOrder();
      areaFrames=structuredClone(snapshot.frames);storeFrames();refreshAreaFrames();
      this.dirty=editorEntryDirty||!sameSnapshot(initialPositions,capturePositions());
      refreshCanvasHeight();fitPositionCards();if(active)choose(active.id);
    };
    overlay.querySelector('#undo-position').onclick=()=>{
      if(!undoHistory.length)return;
      redoHistory.push(capturePositions());restorePositions(undoHistory.pop());refreshHistory();
    };
    overlay.querySelector('#redo-position').onclick=()=>{
      if(!redoHistory.length)return;
      undoHistory.push(capturePositions());restorePositions(redoHistory.pop());refreshHistory();
    };
    const select=overlay.querySelector('#selected');
    // Set iteration order is the selection order. The first surviving ID is the reference.
    const selectedIds=selection.ids;
    let active=cardsById.get(selection.activeId);
    const referenceCard=()=>cardsById.get(selectedIds.values().next().value)??null;
    const groupMembers=id=>{const c=cards.find(v=>v.c.id===id)?.c;return c?.groupId?cards.filter(v=>v.c.groupId===c.groupId).map(v=>v.c):c?[c]:[];};
    const updateGroupControls=()=>{const members=cards.filter(v=>selectedIds.has(v.c.id)).map(v=>v.c);const current=active?.groupId;overlay.querySelector('#group-cards').disabled=members.length<2;overlay.querySelector('#ungroup-cards').disabled=!current;overlay.querySelector('#ungroup-all-cards').disabled=!cards.some(v=>v.c.groupId);overlay.querySelector('#group-status').textContent=current?`${this.t("Gruppe:","Group:")} ${groupMembers(active.id).length} ${this.t("Karten · Ziehen bewegt alle gemeinsam","cards · Drag to move them together")}`:this.t("Keine Gruppe ausgewählt","No group selected");};
    overlay.querySelector('#group-cards').onclick=()=>{const chosen=cards.filter(v=>selectedIds.has(v.c.id)).map(v=>v.c);if(chosen.length<2)return;rememberChange();const id=this.uid();for(const c of chosen)c.groupId=id;this.dirty=true;syncSelection();};
    overlay.querySelector('#ungroup-cards').onclick=()=>{if(!active?.groupId)return;rememberChange();for(const c of groupMembers(active.id))delete c.groupId;this.dirty=true;syncSelection();};
    overlay.querySelector('#ungroup-all-cards').onclick=()=>{const grouped=cards.filter(v=>v.c.groupId).map(v=>v.c);if(!grouped.length)return;const groupCount=new Set(grouped.map(c=>c.groupId)).size;if(!window.confirm(this.t(`Kartengruppen im aktiven Raum auflösen: ${groupCount}? Die Karten bleiben unverändert.`,`Ungroup the card groups in the active room: ${groupCount}? Card settings are preserved.`)))return;rememberChange();for(const c of grouped)delete c.groupId;this.dirty=true;syncSelection();};
    const syncSelection=()=>{
      const ref=referenceCard();
      for(const [id,frame] of selectionFrames){
        if(!selectedIds.has(id)){frame.remove();selectionFrames.delete(id);}
      }
      for(const id of selectedIds){
        let frame=selectionFrames.get(id);
        if(!frame){
          frame=document.createElement('div');
          frame.className='position-selection-frame';
          frame.dataset.cardId=id;
          selectionFrames.set(id,frame);
          selectionLayer.append(frame);
        }
        frame.toggleAttribute('data-reference',id===ref?.id);
        frame.style.zIndex=id===ref?.id?'1':'0';
        updateSelectionFrame(id,positions.get(id));
      }
      for(const tile of overlay.querySelectorAll('.position-tile[data-id]')){
        const id=tile.dataset.id,selected=selectedIds.has(id);
        tile.classList.toggle('selected',selected&&id===active?.id);
        tile.classList.toggle('multi-selected',selected&&id!==active?.id);
        tile.classList.toggle('reference-card',id===ref?.id);
      }
      const count=selectedIds.size===1?this.t('1 Karte ausgewählt','1 card selected'):`${selectedIds.size} ${this.t('Karten ausgewählt','cards selected')}`;
      const referenceLabel=ref?`${this.t("Referenz:","Reference:")} ${ref.title||ref.id}`:'';
      overlay.querySelector('#multi-count').textContent=count;
      overlay.querySelector('#selection-summary').textContent=ref?`${count} · ${referenceLabel}`:count;
      overlay.querySelector('#bulk-size-hint').textContent=ref
        ?`${referenceLabel} · ${selectedIds.size} ${this.t("bearbeitbar","editable")}`
        :this.t("Zuerst Karten auswählen.","Select cards first.");
      overlay.querySelectorAll('[data-bulk-size],#bulk-scale-apply,[data-align],[data-distribution-axis]').forEach(button=>{
        button.disabled=selectedIds.size<2;
      });
      updateGroupControls();
    };
    let mobileMultiSelect=false;
    const selectCard=(id,ev)=>{
      if(!cardsById.has(id))return;
      if(ev&&(ev.ctrlKey||ev.metaKey||mobileMultiSelect)){
        if(!selectedIds.delete(id))selectedIds.add(id);
      }else if(ev?.shiftKey){
        const from=cards.findIndex(v=>v.c.id===selection.anchor),to=cards.findIndex(v=>v.c.id===id);
        if(from<0)selectedIds.add(id);
        else for(let i=Math.min(from,to);i<=Math.max(from,to);i++)selectedIds.add(cards[i].c.id);
      }else{
        selectedIds.clear();
        selectedIds.add(id);
      }
      const next=selectedIds.has(id)?id:[...selectedIds].at(-1);
      selection.anchor=next;
      choose(next);
    };
    const choose=id=>{
      active=selectedIds.has(id)?cardsById.get(id):undefined;
      selection.activeId=active?.id;
      select.value=active?.id??'';
      syncSelection();
      const q=active&&positions.get(active.id);
      for(const k of ['x','y','w','h']){
        const field=overlay.querySelector('#pos-'+k);
        field.value=q?Math.round(q[k]):'';
        field.disabled=!q;
      }
    };
    // Normalize the entire stack to unique, consecutive layers after every action.
    // A single click is one atomic change, including for cards that originally
    // shared z=0 (where changing a numeric z alone may not change visible order).
    const layerPeers=()=>cards.map(({c},i)=>({c,i,z:layerOf(c)})).sort((a,b)=>a.z-b.z||a.i-b.i);
    const changeLayer=action=>{
      if(!active)return;
      const order=layerPeers().map(v=>v.c);
      const from=order.indexOf(active);
      if(from<0)return;
      // A visible layer step skips cards that do not intersect the selected
      // tile. Otherwise several clicks may change z-order without any visual
      // effect because unrelated cards occupy intermediate stack positions.
      const intersects=(a,b)=>{
        const p=positions.get(a.id),q=positions.get(b.id);
        return !!(p&&q&&this.rectanglesIntersect(p,q,0));
      };
      let to;
      if(action==='front')to=order.length-1;
      else if(action==='back')to=0;
      else if(action==='up'){
        to=order.findIndex((c,i)=>i>from&&intersects(active,c));
        if(to<0)return;
      }else{
        to=-1;
        for(let i=from-1;i>=0;i--){if(intersects(active,order[i])){to=i;break;}}
        if(to<0)return;
      }
      if(to===from)return;
      rememberChange();
      order.splice(from,1);
      order.splice(to,0,active);
      order.forEach((c,i)=>{
        c.position={...(c.position||{}),z:i};
        applyLayerStyle(c);
      });
      this.dirty=true;
      choose(active.id);
    };
    for(const action of ['front','back','up','down'])
      overlay.querySelector('#layer-'+action).onclick=()=>changeLayer(action);
    let applyingLayoutBatch=false;
    const update=(c,q,positionOnly=false)=>{
      if(positionOnly){
        const old=positions.get(c.id);
        q={...q,w:old.w,h:old.h};
      }
      const w=positionOnly?q.w:clamp(Math.round(q.w),76,width);
      const h=positionOnly?q.h:this.minimumFrameHeight(Math.round(q.h));
      const finalH=positionOnly||dynamicHeight?h:Math.min(h,height);
      const v={
        x:clamp(Math.round(q.x),0,width-w),
        y:dynamicHeight?Math.max(0,Math.round(q.y)):clamp(Math.round(q.y),0,Math.max(0,height-finalH)),
        w,h:finalH
      };
      const previous=positions.get(c.id);
      if(!applyingLayoutBatch&&!clearsNavigation(v,previous))return false;
      positions.set(c.id,v);
      c.position={...c.position,...v};
      if(q.frameFit)c.position.frameFit=q.frameFit;
      else if(previous?.w!==v.w||previous?.h!==v.h)delete c.position.frameFit;
      for(const key of ['editorLocked','manualSize','manualPosition','positionLocked','sizeLocked','thermScale','therm_scale'])delete c.position[key];
      const el=tileFor(c.id);
      if(el){
        if(c.position.frameFit)el.dataset.frameFit=JSON.stringify(c.position.frameFit);
        else delete el.dataset.frameFit;
        el.style.left=v.x+'px';el.style.top=v.y+'px';el.style.width=w+'px';el.style.height=v.h+'px';
      }
      updateSelectionFrame(c.id,v);
      this.dirty=true;
      if(!applyingLayoutBatch){refreshCanvasHeight();fitPositionCards();scheduleFit();if(active===c)choose(c.id);}
      return true;
    };
    // Apply a batch resize to the selected cards in one undo step.
    const bulkResize=(mode,percent=100)=>{
      const chosen=cards.filter(({c})=>selectedIds.has(c.id));
      const reference=referenceCard();if(!reference||selectedIds.size<2||!chosen.some(({c})=>c.id!==reference.id))return;
      const ref=positions.get(reference.id);if(!ref)return;
      const proposals=chosen.filter(({c})=>mode==='scale'||c.id!==reference.id).map(({c})=>{
        const q=positions.get(c.id);if(!q)return null;
        const w=mode==='width'||mode==='both'?ref.w:mode==='scale'?Math.round(q.w*percent/100):q.w;
        const h=mode==='height'||mode==='both'?ref.h:mode==='scale'?Math.round(q.h*percent/100):q.h;
        return {c,q:{...q,w,h}};
      }).filter(Boolean);
      if(!proposals.some(({c,q})=>{const p=positions.get(c.id);return Math.min(width,this.minimumFrameWidth(q.w))!==p.w||Math.min(height,this.minimumFrameHeight(q.h))!==p.h;}))return;
      rememberChange();for(const {c,q} of proposals)update(c,q);
      syncSelection();
    };
    overlay.querySelectorAll('[data-bulk-size]').forEach(b=>b.onclick=()=>bulkResize(b.dataset.bulkSize));
    overlay.querySelector('#bulk-scale-apply').onclick=()=>{
      const percent=Number(overlay.querySelector('#bulk-scale-percent').value);
      if(!Number.isFinite(percent)||percent<10||percent>300){alert(this.t("Bitte einen Skalierungswert zwischen 10 und 300 % eingeben.","Enter a scale between 10% and 300%."));return;}
      bulkResize('scale',percent);
    };
    const manualFrameFit=ids=>{
      if(!ids.length)return;
      rememberChange();
      for(const frame of areaFrames)if(frame.autoFit!==false&&frame.members.some(id=>ids.includes(id)))manualAreas.add(frame);
      for(const id of ids)requestFrameFit(id,true);
    };
    overlay.querySelector('#auto-fit-frames').onclick=()=>manualFrameFit(cards.map(({c})=>c.id));
    overlay.querySelector('#fit-selected-frames').onclick=()=>manualFrameFit([...selectedIds]);
    overlay.querySelector('#fit-active-frame').onclick=()=>manualFrameFit(active?[active.id]:[]);

    const fixedGap=()=>this.manualDistributionGap(overlay.querySelector('#fixed-card-gap').value);
    const selectedPositions=()=>new Map([...positions].filter(([id])=>selectedIds.has(id)));
    const reportArrangementFailure=()=>alert(this.t(
      "Keine kollisionsfreie Anordnung mit den aktuellen Kartengrößen und Displaygrenzen möglich. Die Positionen bleiben unverändert.",
      "No collision-free arrangement fits the current card sizes and display bounds. Card positions are unchanged."
    ));
    const applyAlignment=mode=>{
      if(selectedIds.size<2)return;
      const proposal=this.planCardAlignment(selectedPositions(),referenceCard()?.id,mode);
      if(!proposal||!applyAutoLayout(proposal))reportArrangementFailure();
    };
    const distributeCards=axis=>{
      if(selectedIds.size<2)return;
      const selected=selectedPositions();
      const gap=fixedGap();
      const blockers=[...positions].filter(([id])=>!selectedIds.has(id)).map(([,q])=>q);
      const availableHeight=dynamicHeight
        ?Math.max(height,...[...positions.values()].map(q=>q.y+q.h))
          +[...selected.values()].reduce((sum,q)=>sum+q.h+gap,0)
        :height;
      const mode=overlay.querySelector('#distribution-mode').value;
      const proposal=this.planCardDistribution(selected,referenceCard()?.id,axis,gap,
        overlay.querySelector('#fixed-gap-alignment').value,width,availableHeight,
        [...blockers,...navigationObstacles()],mode!=='fixed');
      if(!proposal||!applyAutoLayout(proposal))reportArrangementFailure();
    };
    overlay.querySelector('#distribution-mode').onchange=()=>{overlay.querySelector('#distribution-fixed').hidden=overlay.querySelector('#distribution-mode').value!=='fixed';};
    overlay.querySelectorAll('[data-distribution-axis]').forEach(b=>b.onclick=()=>distributeCards(b.dataset.distributionAxis));
    overlay.querySelectorAll('[data-align]').forEach(b=>b.onclick=()=>applyAlignment(b.dataset.align));
    // Alpha 13.5.17: deterministic, size-aware shelf packing of every card.
    // The arrangement is atomic: if all rectangles do not fit, nothing is changed.
    const planAutoLayout=(selection,dissolve)=>{
      const columns=Number(overlay.querySelector('#order-columns')?.value)||0;
      const vertical=overlay.querySelector('#order-direction')?.value==='columns';
      const spacing=fixedGap(),margin=0,usable=width;
      const all=cards.map(({c},i)=>({c,i,q:{...positions.get(c.id)}}));
      const byId=new Map(all.map(v=>[v.c.id,v]));
      const membership=new Map();
      const sets=new Set();
      const mergeGroup=(ids,frame)=>{
        const idsInScope=ids.filter(id=>byId.has(id));
        if(!idsInScope.length)return;
        const group={ids:new Set(idsInScope),frames:frame?[frame]:[]};
        for(const existing of new Set(idsInScope.map(id=>membership.get(id)).filter(Boolean))){
          for(const id of existing.ids)group.ids.add(id);
          group.frames.push(...existing.frames);
          sets.delete(existing);
        }
        for(const id of group.ids)membership.set(id,group);
        sets.add(group);
      };
      if(!dissolve){
        const groups=new Map();
        for(const {c} of all){
          if(!c.groupId)continue;
          if(!groups.has(c.groupId))groups.set(c.groupId,[]);
          groups.get(c.groupId).push(c.id);
        }
        for(const members of groups.values())mergeGroup(members);
        for(const frame of areaFrames)mergeGroup(frame.members,frame);
      }
      const protectedGroups=new Set(selection?[...sets].filter(group=>[...group.ids].some(id=>!selection.has(id))):[]);
      const stationary=all.filter(v=>(selection&&!selection.has(v.c.id))||protectedGroups.has(membership.get(v.c.id)));
      const singles=all.filter(v=>!stationary.includes(v)&&!membership.has(v.c.id));
      const groups=[...sets].filter(group=>!protectedGroups.has(group));
      const groupDirection=overlay.querySelector('#auto-group-direction').value;
      const spaceMode=overlay.querySelector('#auto-space-mode').value;
      const blocks=groups.map(group=>{
        const members=[...group.ids].map(id=>byId.get(id));
        const shapes=[...members.map(v=>v.q),...group.frames];
        // Layout coordinates are local to the group block; no member size changes.
        const left=Math.min(...shapes.map(q=>q.x)),top=Math.min(...shapes.map(q=>q.y));
        let local=members.map(v=>({v,dx:v.q.x-left,dy:v.q.y-top}));
        if(groupDirection!=='keep'&&!group.frames.length){
          const ordered=[...members].sort((a,b)=>a.i-b.i);
          let offset=0;
          local=ordered.map(v=>{
            const entry={v,dx:groupDirection==='horizontal'?offset:0,dy:groupDirection==='vertical'?offset:0};
            offset+=(groupDirection==='horizontal'?v.q.w:v.q.h)+spacing;
            return entry;
          });
        }
        const w=Math.max(...local.map(item=>item.dx+item.v.q.w),...group.frames.map(q=>q.x+q.w-left));
        const h=Math.max(...local.map(item=>item.dy+item.v.q.h),...group.frames.map(q=>q.y+q.h-top));
        return {members,w,h,left,top,local,frames:group.frames,group:true};
      }).sort((a,b)=>Math.min(...a.members.map(v=>v.i))-Math.min(...b.members.map(v=>v.i)));
      const orderedSingles=singles;
      if(blocks.some(b=>b.w>usable||(!dynamicHeight&&b.h>height-2*margin))||orderedSingles.some(v=>v.q.w>usable||(!dynamicHeight&&v.q.h>height-2*margin)))return null;
      const proposal=new Map(),obstacles=navigationObstacles(),frameMoves=new Map();
      const units=[...blocks,...orderedSingles.map(v=>({members:[v],w:v.q.w,h:v.q.h,left:v.q.x,top:v.q.y}))];
      const first=block=>Math.min(...block.members.map(v=>v.i));
      units.sort((a,b)=>first(a)-first(b));
      const barriers=[...stationary.map(v=>v.q),...[...protectedGroups].flatMap(group=>group.frames),...obstacles];
      const packed=this.packCardArrangement(units,barriers,width,height,spacing,dynamicHeight,{columns,vertical});
      if(!packed)return null;
      const occupied=packed.map(({block,x,y})=>{
        for(const {v,dx,dy} of block.local||block.members.map(v=>({v,dx:v.q.x-block.left,dy:v.q.y-block.top}))){
          proposal.set(v.c.id,{...v.q,x:Math.round(x+dx),y:Math.round(y+dy)});
        }
        for(const frame of block.frames||[])frameMoves.set(frame,{x:Math.round(frame.x+x-block.left),y:Math.round(frame.y+y-block.top)});
        return {...block,x,y};
      });
      if(!columns&&!vertical&&spaceMode==='wide'&&!obstacles.length&&!stationary.length&&occupied.length>1){
        // Expand gaps between independent blocks, never within a group.
        // An axis is expanded only if multiple distinct anchor coordinates exist.
        // Derive a safe expansion factor from EVERY block's right/bottom bound.
        const axisFactor=(axis,size,limit)=>{
          const origins=occupied.map(r=>r[axis]-margin);
          if(Math.max(...origins)<1)return 1;
          const safe=occupied.filter(r=>r[axis]>margin).map(r=>(limit-margin-r[size])/(r[axis]-margin));
          return Math.max(1,Math.min(...safe));
        };
        const fx=axisFactor('x','w',width-margin),fy=1; // Do not stretch vertically across an unbounded canvas.
        for(const block of occupied){
          const nx=Math.round(margin+(block.x-margin)*fx),ny=Math.round(margin+(block.y-margin)*fy);
          const dx=nx-block.x,dy=ny-block.y;
          for(const frame of block.frames||[]){const q=frameMoves.get(frame);frameMoves.set(frame,{x:q.x+dx,y:q.y+dy});}
          for(const item of block.members||[]){
            const q=proposal.get(item.c.id);
            if(q)proposal.set(item.c.id,{...q,x:q.x+dx,y:q.y+dy});
          }
        }
      }
      return {proposal,frameMoves};
    };
    const applyAutoLayout=(proposal,frameMoves=new Map(),dissolve=false)=>{
      const final=cards.map(({c})=>({id:c.id,...(proposal.get(c.id)||positions.get(c.id))}));
      if(final.some(q=>proposal.has(q.id)&&(!clearsNavigation(q)||q.x<0||q.y<0||q.x+q.w>width||(!dynamicHeight&&q.y+q.h>height)))||
         final.some((q,i)=>final.slice(i+1).some(other=>(proposal.has(q.id)||proposal.has(other.id))&&this.rectanglesOverlap(q,other,0))))return false;
      const changes=cards.filter(({c})=>{
        const q=proposal.get(c.id),old=positions.get(c.id);
        return q&&(old.x!==q.x||old.y!==q.y);
      });
      for(const {c} of cards){
        this._insertedCardFits?.delete(c);
        pendingFrameFits.delete(c.id);
      }
      const removed=dissolve&&(
        cards.some(({c})=>c.groupId&&proposal.has(c.id))||areaFrames.some(frame=>frame.members.some(id=>proposal.has(id)))
      );
      const movedFrames=[...frameMoves].filter(([frame,q])=>q.x!==frame.x||q.y!==frame.y);
      if(!changes.length&&!removed&&!movedFrames.length)return true;
      rememberChange();
      if(removed){
        for(const {c} of cards)if(proposal.has(c.id))delete c.groupId;
        for(const frame of areaFrames)frame.members=frame.members.filter(id=>!proposal.has(id));
      }
      for(const [frame,q] of movedFrames)Object.assign(frame,q);
      if(removed||movedFrames.length){storeFrames();refreshAreaFrames();this.dirty=true;}
      applyingLayoutBatch=true;
      try{for(const {c} of changes)update(c,proposal.get(c.id),true);}finally{applyingLayoutBatch=false;}
      refreshCanvasHeight();fitPositionCards();choose(active?.id);scheduleFit();return true;
    };
    // Store editor preferences per dashboard in this browser, independently of layout data.
    const prefsKey='rotapfel-auto-layout:'+String(this.editing||'default');
    try{
      const prefs=JSON.parse(localStorage.getItem(prefsKey)||'{}');
      if(Number.isInteger(prefs.gap))overlay.querySelector('#fixed-card-gap').value=this.manualDistributionGap(prefs.gap);
      if(['keep','horizontal','vertical'].includes(prefs.group))overlay.querySelector('#auto-group-direction').value=prefs.group;
      if(['compact','wide'].includes(prefs.space))overlay.querySelector('#auto-space-mode').value=prefs.space;
    }catch{}
    const saveAutoPrefs=()=>{try{localStorage.setItem(prefsKey,JSON.stringify({group:overlay.querySelector('#auto-group-direction').value,space:overlay.querySelector('#auto-space-mode').value,gap:fixedGap()}));}catch{}};
    if(Number.isInteger(this.canvas?.arrangementGap))overlay.querySelector('#fixed-card-gap').value=this.manualDistributionGap(this.canvas.arrangementGap);
    overlay.querySelector('#fixed-card-gap').addEventListener('change',()=>{
      saveAutoPrefs();
      if(!this.canvas||this.canvas.arrangementGap===fixedGap())return;
      this.canvas={...this.canvas,arrangementGap:fixedGap()};
      this.dirty=true;
    });
    overlay.querySelector('#auto-group-direction').addEventListener('change',saveAutoPrefs);
    overlay.querySelector('#auto-space-mode').addEventListener('change',saveAutoPrefs);
    const runAutoLayout=(selection=null)=>{
      if(!cards.length){alert(this.t("Keine Karten im aktuellen Bereich vorhanden.","There are no cards in the current area."));return;}
      const dissolve=overlay.querySelector('#auto-dissolve-groups').checked;
      const plan=planAutoLayout(selection,dissolve);
      if(!plan){
        alert(this.t("Für die aktuellen Kartengrößen, Abstände und Profilgrenzen wurde keine kollisionsfreie Anordnung gefunden. Die Kartenpositionen bleiben unverändert. Reduziere den Abstand, wähle weniger Karten aus oder vergrößere die Fläche.","The search found no collision-free arrangement for the current card sizes, spacing and profile bounds. Card positions are unchanged. Reduce spacing, select fewer cards, or enlarge the canvas."));
        return;
      }
      const snapshot=capturePositions(),previousDirty=this.dirty;
      const previousUndo=[...undoHistory],previousRedo=[...redoHistory];
      if(!applyAutoLayout(plan.proposal,plan.frameMoves,dissolve)){reportArrangementFailure();return;}
      if(sameSnapshot(snapshot,capturePositions()))return;
      // Let the browser paint the arrangement before asking for confirmation.
      requestAnimationFrame(()=>requestAnimationFrame(()=>{
        if(!overlay.isConnected)return;
        if(!confirm(`${this.t("Automatische Tab-Anordnung übernehmen?\n\nFlächennutzung:","Apply automatic tab arrangement?\n\nUse of space:")} ${overlay.querySelector('#auto-space-mode').value==='wide'?this.t("Großflächig verteilen","Spread across available space"):this.t("Enge Positionierung","Compact placement")}
${dissolve?this.t("Gruppen der betroffenen Karten werden aufgelöst.","Groups of the affected cards will be dissolved."):this.t("Gruppen bleiben zusammen.","Groups stay together.")}
${this.t("Abbrechen stellt Positionen und Gruppen wieder her.","Cancel to restore positions and groups.")}`)){
          restorePositions(snapshot);
          this.dirty=previousDirty;
          undoHistory.splice(0,undoHistory.length,...previousUndo);
          redoHistory.splice(0,redoHistory.length,...previousRedo);
        }
        refreshHistory();
      }));
    };
    const arrangementStatus=document.createElement('span');
    arrangementStatus.setAttribute('role','status');
    arrangementStatus.id='position-arrangement-status';
    arrangementStatus.hidden=true;
    arrangementStatus.style.cssText='position:fixed;inset-block-start:calc(env(safe-area-inset-top,0px) + 12px);inset-inline-start:50%;transform:translateX(-50%);max-width:90vw;z-index:122;pointer-events:none;padding:8px 14px;border-radius:8px;background:var(--primary-text-color,#222);color:var(--card-background-color,#fff)';
    const arrangementButtons=[overlay.querySelector('#auto-layout-tab'),overlay.querySelector('#auto-layout-selection')];
    overlay.append(arrangementStatus);
    const scheduleAutoLayout=(selection=null)=>{
      if((selection?.size??cards.length)<30){runAutoLayout(selection);return;}
      arrangementStatus.textContent=this.t("Anordnung wird berechnet …","Calculating arrangement …");
      arrangementStatus.hidden=false;
      for(const button of arrangementButtons)button.disabled=true;
      requestAnimationFrame(()=>requestAnimationFrame(()=>{
        try{if(overlay.isConnected)runAutoLayout(selection);}
        finally{
          arrangementStatus.hidden=true;
          arrangementStatus.textContent='';
          for(const button of arrangementButtons)button.disabled=false;
        }
      }));
    };
    overlay.querySelector('#auto-layout-tab').onclick=()=>scheduleAutoLayout();
    overlay.querySelector('#auto-layout-selection').onclick=()=>{if(selectedIds.size)scheduleAutoLayout(new Set(selectedIds));};
    const mobileSelectButton=overlay.querySelector('#position-mobile-select');
    // Keep layout and selection controls available on every device profile.
    mobileSelectButton?.addEventListener('click',()=>{
      mobileMultiSelect=!mobileMultiSelect;
      mobileSelectButton.setAttribute('aria-pressed',String(mobileMultiSelect));
      mobileSelectButton.textContent=mobileMultiSelect?this.t('☑ Auswahl beenden','☑ Finish selection'):this.t("☑ Karten auswählen","☑ Select cards");
    });
    overlay.querySelector('#position-mobile-select-all')?.addEventListener('click',()=>overlay.querySelector('#select-all-cards')?.click());
    overlay.querySelectorAll('[data-select-all-inline]').forEach(button=>button.addEventListener('click',()=>overlay.querySelector('#select-all-cards')?.click()));
    overlay.querySelector('#select-all-cards').onclick=()=>{
      for(const {c} of cards)selectedIds.add(c.id);
      selection.anchor=active?.id??selectedIds.values().next().value;
      choose(selection.anchor);
    };
    overlay.querySelector('#clear-multi').onclick=()=>{selectedIds.clear();selection.anchor=undefined;choose(undefined);};
    select.onchange=()=>selectCard(select.value);
    const idealSize=async (all,resultId='ideal-size-result')=>{
      const result=overlay.querySelector('#'+resultId);
      const targets=cards.filter(({c})=>(all||selectedIds.has(c.id)));
      if(!targets.length){result.textContent=this.t("Wähle Karten aus.","Select cards.");return;}
      const buttons=['#ideal-size-selected','#ideal-size-all','#auto-layout-tab','#auto-layout-selection'].map(q=>overlay.querySelector(q)).filter(Boolean);
      buttons.forEach(b=>b.disabled=true);
      const changes=[];let skipped=0;
      try{
        for(const {c} of targets){
          const old=positions.get(c.id);if(!old)continue;
          let natural=null;
          if(c.type==='custom'){try{natural=await this.standardExternalSize(c,Math.min(this.availableCardWidth(width),width-old.x));}catch{}if(!natural)skipped++;}
          const {w,h}=this.idealCardDimensions(c,width,natural,Math.min(this.availableCardWidth(width),width-old.x));
          const q={...old,w,h};
          if(q.x+w>width||(!dynamicHeight&&q.y+h>height)||
             [...positions].some(([id,other])=>id!==c.id&&this.rectanglesOverlap(q,other,0)))continue;
          if(q.w!==old.w||q.h!==old.h||q.x!==old.x||q.y!==old.y)changes.push({c,q});
        }
        if(!overlay.isConnected)return;
        let appliedCount=0;if(changes.length){rememberChange();for(const {c,q} of changes){if([...positions].some(([id,other])=>id!==c.id&&this.rectanglesOverlap(q,other,0)))continue;const before=positions.get(c.id);update(c,q);if(positions.get(c.id)!==before)appliedCount++;}syncSelection();}
        scheduleFit();
        result.textContent=`${appliedCount} ${this.t("Karten angepasst","cards resized")} · ${skipped} ${this.t("mit Ersatzmaß. Andere Geräteprofile bleiben unverändert.","used fallback sizes. Other device profiles are preserved.")}`;
      }finally{buttons.forEach(b=>b.disabled=false);}
    };
    overlay.querySelector('#ideal-size-selected').onclick=()=>idealSize(false);
    overlay.querySelector('#ideal-size-all').onclick=()=>idealSize(true);
    overlay.querySelector('#reset-native-size').onclick=async()=>{
      if(!active)return;
      const card=active;
      const before=positions.get(card.id);if(!before)return;
      const button=overlay.querySelector('#reset-native-size');
      button.disabled=true;
      try{
        const standard=await this.standardExternalSize(card);
        if(!standard){alert(this.t("Die Custom Card stellt keine zuverlässig ermittelbare Standardgröße bereit. Die Kartengröße bleibt unverändert.","The custom card has no reliably detectable default size. Its size is preserved."));return;}
        if(!overlay.isConnected)return;
        const w=Math.min(width,this.minimumFrameWidth(Math.round(standard.w)));
        const h=Math.min(height,this.minimumFrameHeight(Math.round(standard.h)));
        rememberChange();
        card.position={...(card.position||{})};
        update(card,{x:before.x,y:before.y,w,h});
        card.position={...card.position};
        choose(card.id);
      }finally{button.disabled=false;}
    };
    const solveManualPush=(base,next,movingIds,dx,dy,push,inside,overlaps,gap,frameUnits=new Map())=>{
      const preferred=Math.abs(dx)>=Math.abs(dy)?
        (dx<0?['left','right','down','up']:['right','left','down','up']):
        (dy<0?['up','down','right','left']:['down','up','right','left']);
      const units=new Map(),components=new Map();
      // An area and a card group may share members. Resolve the transitive union once.
      const join=ids=>{
        const combined=new Set(ids);
        for(const id of ids)for(const peer of components.get(units.get(id))||[])combined.add(peer);
        for(const id of combined)units.set(id,ids[0]);
        components.set(ids[0],combined);
      };
      for(const [id,members] of frameUnits)join([id,...members]);
      const grouped=new Map();
      for(const {c} of cards)if(c.groupId){
        if(!grouped.has(c.groupId))grouped.set(c.groupId,[]);
        grouped.get(c.groupId).push(c.id);
      }
      for(const members of grouped.values())if(members.some(id=>units.has(id)))join(members);
      const entries=[...cards.map(({c})=>c),...[...frameUnits.keys()].map(id=>({id}))];
      const unit=id=>units.get(id)??id;
      const shapeIds=id=>[...(components.get(unit(id))||[id])];
      const intersects=(layout,a,b)=>overlaps(layout.get(a),layout.get(b),a,b);
      const candidates=(moving,blocker)=>{
        const list={
          left:{x:moving.x-blocker.w-gap-blocker.x,y:0},
          right:{x:moving.x+moving.w+gap-blocker.x,y:0},
          up:{x:0,y:moving.y-blocker.h-gap-blocker.y},
          down:{x:0,y:moving.y+moving.h+gap-blocker.y}
        };
        return preferred.map(dir=>list[dir]).sort((a,b)=>Math.abs(a.x)+Math.abs(a.y)-Math.abs(b.x)-Math.abs(b.y));
      };
      const visited=new Set();
      const resolve=(layout,depth=0)=>{
        if(depth>entries.length*3||visited.size>250)return null;
        const activeIds=new Set(movingIds);
        for(const {id} of entries){
          const original=base.get(id),now=layout.get(id);
          if(original.x!==now.x||original.y!==now.y)activeIds.add(id);
        }
        for(const {id:a} of entries){
          if(!activeIds.has(a))continue;
          for(const {id:b} of entries){
            if(unit(a)===unit(b)||(movingIds.has(a)&&movingIds.has(b))||!intersects(layout,a,b))continue;
            if(!movingIds.has(a)&&!movingIds.has(b)&&intersects(base,a,b))continue;
            if(!push)return null;
            for(const id of [a,b]){
              const group=shapeIds(id);
              if(group.some(member=>movingIds.has(member)))continue;
              const card=entries.find(entry=>entry.id===id);
              if(!units.has(id)&&!this.canAutomaticallyMoveBlocker(card))continue;
              for(const offset of candidates(layout.get(id===a?b:a),layout.get(id))){
                const moved=group.map(member=>{
                  const q=layout.get(member);
                  return [member,{...q,x:q.x+offset.x,y:q.y+offset.y}];
                });
                if(moved.some(([member,q])=>!inside(q,member)))continue;
                const trial=new Map(layout);
                for(const [member,q] of moved)trial.set(member,q);
                const signature=JSON.stringify([...trial.values()].map(q=>[q.x,q.y]));
                if(visited.has(signature))continue;
                visited.add(signature);
                const solved=resolve(trial,depth+1);
                if(solved)return solved;
              }
            }
            return null;
          }
        }
        return layout;
      };
      return resolve(next);
    };
    const frameOptions=document.createElement('details');
    frameOptions.className='position-section area-frame-options';
    frameOptions.name='rotapfel-position-options';
    const styleFields=`      <label>${this.t("Beschriftung","Label")}<input data-frame-field="label" maxlength="80"></label>
      <label><input data-frame-field="showLabel" type="checkbox" checked> ${this.t("Beschriftung anzeigen","Show label")}</label>
      <label><input data-frame-field="inheritLabel" type="checkbox" checked> ${this.t("Hintergrundfarbe vom Bereichsrahmen übernehmen","Use area frame background")}</label>
      <label>${this.t("Beschriftungshintergrund","Label background")}<input data-frame-field="labelFill" type="color" value="#ffffff"></label>
      <label>${this.t("Schriftfarbe","Text color")}<input data-frame-field="labelColor" type="color" value="#293241"></label>
      <label>${this.t("Schriftgröße (px)","Font size (px)")}<input data-frame-field="labelSize" type="number" min="10" max="40" value="13"></label>
      <label>${this.t("Schriftstärke","Font weight")}<select data-frame-field="labelWeight"><option>400</option><option>500</option><option>600</option><option>700</option><option>800</option></select></label>
      <label>${this.t("Ausrichtung","Alignment")}<select data-frame-field="labelAlign"><option value="left">${this.t("Links","Left")}</option><option value="center">${this.t("Mittig","Center")}</option><option value="right">${this.t("Rechts","Right")}</option></select></label>
      <label>${this.t("Deckkraft der Fläche (%)","Fill opacity (%)")}<input data-frame-field="fillOpacity" type="number" min="0" max="100" value="100"></label>
      <label>${this.t("Rahmenfarbe","Border color")}<input data-frame-field="color" type="color"></label>
      <label>${this.t("Hintergrundfarbe","Background color")}<input data-frame-field="fill" type="color"></label>
      <label><input data-frame-field="transparent" type="checkbox" style="width:auto"> ${this.t("Transparenter Hintergrund","Transparent background")}</label>
      <label>${this.t("Linienstärke","Border thickness")}<input data-frame-field="stroke" type="number" min="1" max="16"></label>
      <label>${this.t("Eckenradius","Corner radius")}<input data-frame-field="radius" type="number" min="0" max="96"></label>
      <label><input data-frame-field="shadow" type="checkbox" style="width:auto"> ${this.t("Dezenter Schatten","Subtle shadow")}</label>
`;
    frameOptions.innerHTML=`<summary>${this.t("05 · Bereichsrahmen","05 · Area frames")}</summary>
      <style>
        .rotapfel-position-overlay .position-options-pane .area-frame-options > summary{min-height:36px;padding:8px 4px}
        .rotapfel-position-overlay .position-options-pane .area-frame-options label{margin:4px 0}
        .rotapfel-position-overlay .position-options-pane .area-frame-options :is(input:not([type=checkbox]),select){
          box-sizing:border-box;min-height:34px;padding:5px 8px;max-width:100%;
        }
        .rotapfel-position-overlay .position-options-pane .area-frame-options input[type=color]{height:34px}
        .rotapfel-position-overlay .position-options-pane .area-frame-options button{
          min-height:32px;padding:4px 6px;font-size:13px;line-height:1.2;white-space:normal;overflow-wrap:anywhere;
        }
        .area-frame-actions{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,112px),1fr));gap:10px;margin-top:10px}
        .area-frame-actions > button{width:100%;margin:0}
        .position-tile:is(:hover,[data-selected],.selected) .position-resize-edge::after{
          content:"";position:absolute;inset:0;margin:auto;background:var(--primary-color,#1976d2);
          border:1px solid var(--card-background-color,#fff);border-radius:4px;pointer-events:none
        }
        .position-resize-right::after{width:4px;height:min(26px,65%)}
        .position-resize-bottom::after{height:4px;width:min(26px,65%)}
        @media (max-width:767px),(pointer:coarse){
          .rotapfel-position-overlay .position-options-pane .area-frame-options :is(summary,button,input:not([type=checkbox]),select){min-height:44px}
        }
        @media (pointer:coarse){
          .rotapfel-position-overlay .position-options-pane .area-frame-options label:has(input[type=checkbox]){
            display:flex;align-items:center;gap:6px;min-height:44px;
          }
        }
      </style>
      <fieldset class="area-frame-draft"><legend>${this.t("Neuer Rahmen","New frame")}</legend>
        ${styleFields.replaceAll('data-frame-field=','data-frame-draft=')}
        <div class="area-frame-actions">
      <button type="button" data-frame-action="from-selection">${this.t("Rahmen um ausgewählte Karten","Frame selected cards")}</button>
      <button type="button" data-frame-action="add">${this.t("Rahmen hinzufügen","Add area frame")}</button>
        </div>
      <p data-frame-status class="muted" aria-live="polite"></p>
      </fieldset>
      <fieldset class="area-frame-existing"><legend>${this.t("Vorhandener Rahmen","Existing frame")}</legend>
      <label>${this.t("Bereichsrahmen","Area frame")}<select data-frame-field="selected"></select></label>
${styleFields}      <label>${this.t("X-Position","X position")}<input data-frame-field="x" type="number" min="0"></label>
      <label>${this.t("Y-Position","Y position")}<input data-frame-field="y" type="number" min="0"></label>
      <label>${this.t("Breite","Width")}<input data-frame-field="w" type="number" min="24"></label>
      <label>${this.t("Höhe","Height")}<input data-frame-field="h" type="number" min="24"></label>
      <div class="area-frame-actions"><button type="button" data-frame-action="apply">${this.t("Rahmen übernehmen","Apply area frame")}</button>
      <button type="button" data-frame-action="group">${this.t("Karten im Rahmen gruppieren","Group cards inside frame")}</button>
      <button type="button" data-frame-action="fit">${this.t("Rahmen an Karten anpassen","Fit frame to cards")}</button>
      <button type="button" data-frame-action="distribute-x">${this.t("Karten im Rahmen horizontal verteilen","Distribute cards horizontally in frame")}</button>
      <button type="button" data-frame-action="distribute-y">${this.t("Karten im Rahmen vertikal verteilen","Distribute cards vertically in frame")}</button>
      <button type="button" data-frame-action="ungroup">${this.t("Rahmengruppe auflösen","Ungroup area frame")}</button>
      <button type="button" data-frame-action="remove">${this.t("Rahmen entfernen","Remove area frame")}</button></div></fieldset>`;
    optionsPanel.append(frameOptions);
    const orderBox=document.createElement('details');
    orderBox.className='order-box';
    orderBox.innerHTML=`<summary>${this.t("Kartenreihenfolge","Card order")}</summary>
      <div id="order-table"></div>
      <label>${this.t("Spalten","Columns")}<select id="order-columns"><option value="0">${this.t("Automatisch","Automatic")}</option>
        ${cards.map((_,i)=>`<option value="${i+1}">${i+1}</option>`).join('')}</select></label>
      <label>${this.t("Richtung","Direction")}<select id="order-direction">
        <option value="rows">${this.t("Zeilenweise","By row")}</option>
        <option value="columns">${this.t("Spaltenweise","By column")}</option></select></label>
      <p class="muted">${this.t("Sortieren ändert nur die Reihenfolge. Abstand und Gruppenauflösung aus 02 gelten auch hier.","Sorting only changes order. Spacing and group dissolution from 02 also apply here.")}</p>
      <button id="order-preview">${this.t("Anordnung prüfen","Preview arrangement")}</button>`;
    const arrangeSection=overlay.querySelector('#auto-layout-tab').closest('.position-section');
    arrangeSection.querySelector('summary').after(orderBox);
    const renderOrder=()=>{
      const table=orderBox.querySelector('#order-table');
      table.innerHTML=cards.map(({c})=>`<div class="order-entry"><strong>${this.esc(c.title||this.cardKindLabel(c))}</strong></div>`).join('');
      this.bindOrder(table.children,cards,(next,i)=>{
        rememberChange();
        cards.splice(0,cards.length,...next);
        activeRoom.cards.splice(0,activeRoom.cards.length,...cards.map(({c})=>c));
        this._roomSort={...this._roomSort,[activeRoom.id]:'position'};
        this.dirty=true;renderOrder();
        table.children[i].querySelector('input').focus();
      },true);
    };
    renderOrder();
    arrangementButtons.push(orderBox.querySelector('#order-preview'));
    orderBox.querySelector('#order-preview').onclick=()=>scheduleAutoLayout();
    const frameField=name=>frameOptions.querySelector(`[data-frame-field="${name}"]`);
    const frameAction=name=>frameOptions.querySelector(`[data-frame-action="${name}"]`);
    const frameStatus=frameOptions.querySelector('[data-frame-status]');
    const frameSelect=frameField('selected');
    const frameLayer=document.createElement('div');
    frameLayer.style.cssText='position:absolute;inset:0;pointer-events:none;z-index:0';
    canvasWorkspace.prepend(frameLayer);
    let frameId=areaFrames[0]?.id;
    const frameKeys=['label','color','stroke','radius','x','y','w','h'];
    const currentFrame=()=>areaFrames.find(frame=>frame.id===frameId);
    const defaults={showLabel:true,inheritLabel:true,labelSize:13,labelColor:this.theme==='dark'?'#f4f5f7':'#293241',labelFill:'#ffffff',labelWeight:'400',labelAlign:'left',fillOpacity:100};
    const labelStyle=get=>Object.fromEntries(Object.entries(defaults).map(([key,fallback])=>{
      const field=get(key);
      return [key,field.type==='checkbox'?field.checked:field.type==='number'?
        (Number.isFinite(field.valueAsNumber)?clamp(Math.round(field.valueAsNumber),+field.min,+field.max):fallback):field.value];
    }));
    const syncLabel=(get,item)=>{
      for(const [key,fallback] of Object.entries(defaults)){
        const field=get(key);
        field.disabled=!item;
        field[field.type==='checkbox'?'checked':'value']=item?.[key]??fallback;
      }
      get('inheritLabel').onchange=()=>{get('labelFill').disabled=!item||get('inheritLabel').checked;};
      get('inheritLabel').onchange();
    };
    const syncFrameFields=()=>{
      frameSelect.closest('.area-frame-existing').hidden=!areaFrames.length;
      if(!currentFrame())frameId=areaFrames[0]?.id;
      frameSelect.replaceChildren(...areaFrames.map((frame,index)=>new Option(frame.label||String(index+1),frame.id)));
      frameSelect.value=frameId??'';
      const frame=currentFrame();
      syncLabel(frameField,frame);
      for(const field of [...frameKeys,'shadow','fill','transparent'])frameField(field).disabled=!frame;
      for(const action of ['apply','group','remove'])frameAction(action).disabled=!frame;
      const count=frame?.members.filter(id=>positions.has(id)).length??0;
      for(const action of ['ungroup','fit'])frameAction(action).disabled=!count;
      for(const action of ['distribute-x','distribute-y'])frameAction(action).disabled=!count;
      if(frame){
        for(const key of frameKeys)frameField(key).value=frame[key];
        frameField('shadow').checked=frame.shadow;
        frameField('transparent').checked=!frame.fill;
        frameField('fill').value=frame.fill||'#ffffff';
        frameField('fill').disabled=!frame.fill;
      }
    };
    const refreshAreaFrames=()=>{
      syncFrameFields();
      frameLayer.replaceChildren(...areaFrames.map(item=>{
        const area=renderRotapfelAreaFrame(item);
        area.dataset.frameId=item.id;
        area.toggleAttribute('data-selected',item.id===frameId);
        if(item.id===frameId)area.style.outline='1px dashed currentColor';
        const bind=(handle,resize=false)=>{
          handle.addEventListener('pointerdown',event=>{
            if(positionTestActive||event.button!==0)return;
            frameId=item.id;frameStatus.textContent='';syncFrameFields();frameOptions.open=true;
            for(const peer of frameLayer.children){
              peer.toggleAttribute('data-selected',peer===area);
              peer.style.outline=peer===area?'1px dashed currentColor':'';
            }
            beginFrameDrag(event,handle,item,area,resize);
          });
        };
        const label=area.firstElementChild;
        label.style.pointerEvents='auto';label.style.touchAction='none';bind(label);
        for(const edge of ['top','right','bottom','left']){
          const handle=document.createElement('span');
          const horizontal=edge==='top'||edge==='bottom';
          const stroke=Math.max(4,item.stroke);
          handle.className='area-frame-edge';
          handle.style.cssText='position:absolute;pointer-events:auto;touch-action:none;cursor:move;'+
            (horizontal?`left:0;right:0;height:${stroke}px`:`top:0;bottom:0;width:${stroke}px`)+`;${edge}:${-item.stroke}px`;
          area.append(handle);bind(handle);
        }
        for(const [resize,label] of [[false,this.t("Rahmen ziehen","Drag area frame")],[true,this.t("Rahmengröße ziehen","Drag to resize area frame")]]){
          const grip=document.createElement('span');
          grip.className='area-frame-grip';
          grip.textContent=resize?'◢':'✥';
          grip.title=label;
          grip.style.cssText='position:absolute;pointer-events:auto;touch-action:none;width:24px;height:24px;display:grid;place-items:center;user-select:none;background:var(--card-background-color,#fff);color:var(--primary-text-color,#222);'+(resize?'right:0;bottom:0;cursor:nwse-resize':'right:0;top:0;cursor:move');
          bind(grip,resize);area.append(grip);
        }
        return area;
      }));
    };
    const finishAreaChange=()=>{
      storeFrames();this.dirty=true;refreshAreaFrames();refreshCanvasHeight();
    };
    const frameGeometryKeys=new Map();
    const frameGeometryKey=frame=>{
      if(!frameGeometryKeys.has(frame.id))frameGeometryKeys.set(frame.id,Symbol(frame.id));
      return frameGeometryKeys.get(frame.id);
    };
    const planAreaChange=(frame,proposed)=>{
      const dx=proposed.x-frame.x,dy=proposed.y-frame.y;
      if(!(dx||dy))return positions;
      const frameKey=frameGeometryKey(frame);
      const frameUnits=new Map(areaFrames.map(item=>[frameGeometryKey(item),item.members.filter(id=>positions.has(id))]));
      const movingIds=new Set([frameKey,...frameUnits.get(frameKey)]);
      const base=new Map([...positions,...areaFrames.map(item=>[frameGeometryKey(item),item])]);
      const next=new Map(base);
      for(const id of frameUnits.get(frameKey)){
        const q=base.get(id);
        next.set(id,{...q,x:q.x+dx,y:q.y+dy});
      }
      next.set(frameKey,proposed);
      const inside=(q,id)=>q.x>=0&&q.y>=0&&q.x+q.w<=width&&q.y+q.h<=(dynamicHeight?100000:height)&&
        (frameUnits.has(id)||clearsNavigation(q));
      if([...movingIds].some(id=>!inside(next.get(id),id)))return null;
      const gap=fixedGap();
      const overlaps=(a,b,idA,idB)=>{
        if(frameUnits.has(idA)&&frameUnits.has(idB))return !this.rectanglesClear(a,b,gap);
        const members=frameUnits.get(idA)??frameUnits.get(idB);
        if(members)return members.length>0&&this.rectanglesOverlap(a,b,0);
        return this.rectanglesOverlap(a,b,this.collisionTolerance());
      };
      return solveManualPush(base,next,movingIds,dx,dy,overlay.querySelector('#auto-push-cards').checked,inside,
        overlaps,gap,frameUnits);
    };
    const changeAreaFrame=(frame,proposed,solved=planAreaChange(frame,proposed))=>{
      if(!solved){
        frameStatus.textContent=this.t("Die Rahmengruppe kann hier nicht platziert werden. Das Layout bleibt unverändert.","The frame group cannot be placed here. The layout is unchanged.");
        return;
      }
      rememberChange();
      if(solved!==positions){
        applyingLayoutBatch=true;
        try{
          for(const {c} of cards){
            const before=positions.get(c.id),after=solved.get(c.id);
            if(before.x===after.x&&before.y===after.y)continue;
            pendingFrameFits.delete(c.id);
            update(c,after,true);
          }
        }finally{applyingLayoutBatch=false;}
      }
      for(const item of areaFrames){
        const q=solved.get(frameGeometryKey(item));
        if(item!==frame&&q)Object.assign(item,{x:q.x,y:q.y});
      }
      Object.assign(frame,proposed);
      frameStatus.textContent='';
      finishAreaChange();
      fitPositionCards();scheduleFit();if(active)choose(active.id);
    };
    const beginFrameDrag=(event,grip,frame,area,resize)=>{
      if(positionTestActive||event.button!==0)return;
      event.preventDefault();
      const startX=event.clientX,startY=event.clientY;
      let proposed,solved;
      const constrain=q=>{
        const maxHeight=dynamicHeight?100000:height;
        if(resize)return {...q,w:clamp(Math.round(q.w),24,width-frame.x),h:clamp(Math.round(q.h),24,maxHeight-frame.y)};
        return {...q,x:clamp(Math.round(q.x),0,width-frame.w),y:clamp(Math.round(q.y),0,maxHeight-frame.h)};
      };
      const peers=[
        ...cards.filter(({c})=>!frame.members.includes(c.id)).map(({c})=>positions.get(c.id)),
        ...areaFrames.filter(other=>other!==frame)
      ];
      const paint=(layout,geometry)=>{
        for(const peer of frameLayer.children){
          const item=areaFrames.find(item=>item.id===peer.dataset.frameId);
          const q=peer===area?geometry:layout?.get(frameGeometryKey(item))??item;
          Object.assign(peer.style,{left:q.x+'px',top:q.y+'px',width:q.w+'px',height:q.h+'px'});
        }
        for(const {c} of cards){
          const q=layout?.get(c.id)??positions.get(c.id);
          const tile=tileFor(c.id);
          if(tile){tile.style.left=q.x+'px';tile.style.top=q.y+'px';}
          updateSelectionFrame(c.id,q);
        }
      };
      const preview=ev=>{
        const dx=(ev.clientX-startX)/workspaceScale,dy=(ev.clientY-startY)/workspaceScale;
        const {x,y,w,h}=frame;
        const raw=resize?{x,y,w:w+dx,h:h+dy}:{x:x+dx,y:y+dy,w,h};
        proposed=snapPosition(raw,resize?'xy':'move',ev.altKey,peers,constrain);
        solved=planAreaChange(frame,proposed);
        if(!solved)hideGuides();
        paint(solved,solved?proposed:frame);
      };
      const dragEvents=new AbortController();
      const finish=ev=>{
        dragEvents.abort();
        hideGuides();
        if(ev.type==='pointerup'&&proposed&&Object.keys(proposed).some(key=>proposed[key]!==frame[key])){
          changeAreaFrame(frame,resize?{...proposed,autoFit:false}:proposed,solved);
        }
        if(!solved||ev.type!=='pointerup')paint(null,frame);
      };
      grip.setPointerCapture(event.pointerId);
      grip.addEventListener('pointermove',preview,{signal:dragEvents.signal});
      for(const type of ['pointerup','pointercancel','lostpointercapture'])grip.addEventListener(type,finish,{signal:dragEvents.signal});
    };
    frameField('transparent').onchange=()=>{frameField('fill').disabled=frameField('transparent').checked;};
    frameSelect.onchange=()=>{frameId=frameSelect.value;frameStatus.textContent='';refreshAreaFrames();};
    const draftField=name=>frameOptions.querySelector(`[data-frame-draft="${name}"]`);
    const draftNumber=(name,fallback,min,max)=>{
      const value=draftField(name).valueAsNumber;
      return Number.isFinite(value)?clamp(Math.round(value),min,max):fallback;
    };
    syncLabel(draftField,{});
    draftField('label').value=this.t("Neuer Bereich","New area");
    draftField('color').value='#64748b';
    draftField('fill').value='#ffffff';
    draftField('stroke').value=2;
    draftField('radius').value=12;
    draftField('transparent').checked=true;
    draftField('fill').disabled=true;
    draftField('transparent').onchange=()=>{draftField('fill').disabled=draftField('transparent').checked;};
    const newAreaFrame=()=>({
      ...labelStyle(draftField),id:this.uid(),label:draftField('label').value.trim(),color:draftField('color').value,
      fill:draftField('transparent').checked?'':draftField('fill').value,
      stroke:draftNumber('stroke',2,1,16),radius:draftNumber('radius',12,0,96),shadow:draftField('shadow').checked,
      x:0,y:0,w:Math.min(width,320),h:Math.min(height,240),members:[]
    });
    const insertAreaFrame=(frame,move=null)=>{
      rememberChange();
      if(move)for(const {c} of cards){
        const q=move.get(c.id);
        if(q){pendingFrameFits.delete(c.id);update(c,q,true);}
      }
      frameId=frame.id;
      areaFrames.push(frame);
      frameStatus.textContent='';finishAreaChange();
    };
    frameAction('add').onclick=()=>{
      if(areaFrames.length>=100)return;
      const frame=newAreaFrame();
      const bounds=canvasWorkspace.getBoundingClientRect(),view=canvasPane.getBoundingClientRect();
      const x=Math.ceil(Math.max(0,view.left-bounds.left)/workspaceScale);
      const y=Math.ceil(Math.max(0,view.top-bounds.top)/workspaceScale);
      const w=Math.min(width-x,Math.floor((view.right-bounds.left)/workspaceScale)-x);
      const h=Math.min(height-y,Math.floor((view.bottom-bounds.top)/workspaceScale)-y);
      const obstacles=[...positions.values(),...areaFrames,...navigationObstacles()]
        .map(q=>({...q,x:q.x-x,y:q.y-y}));
      const shape={w:Math.min(w,frame.w),h:Math.min(h,frame.h)};
      let place=shape.w>=80&&shape.h>=80&&this.packCardArrangement([shape],obstacles,w,h,fixedGap(),false)?.[0];
      if(!place&&w>=80&&h>=80){
        shape.w=shape.h=80;
        place=this.packCardArrangement([shape],obstacles,w,h,fixedGap(),false)?.[0];
      }
      if(place)insertAreaFrame({...frame,...shape,x:x+place.x,y:y+place.y});
      else frameStatus.replaceChildren(this.t("In der sichtbaren Arbeitsfläche ist kein freier Platz für einen Rahmen.","There is no free space for a frame in the visible canvas."));
    };
    frameAction('apply').onclick=()=>{
      const frame=currentFrame();
      const value=key=>Math.round(Number(frameField(key).value));
      const x=value('x'),y=value('y'),w=value('w'),h=value('h');
      const geometryChanged=x!==frame.x||y!==frame.y||w!==frame.w||h!==frame.h;
      if(geometryChanged&&([x,y,w,h].some(v=>!Number.isFinite(v))||x<0||y<0||w<24||h<24||x+w>width||y+h>(dynamicHeight?100000:height))){
        frameStatus.textContent=this.t("Der Rahmen muss innerhalb der Arbeitsfläche liegen.","The frame must fit within the canvas.");
        return;
      }
      const next={...frame,...labelStyle(frameField),x,y,w,h,label:frameField('label').value.trim(),color:frameField('color').value,
        fill:frameField('transparent').checked?'':frameField('fill').value,stroke:clamp(value('stroke'),1,16),radius:clamp(value('radius'),0,96),shadow:frameField('shadow').checked};
      if(w!==frame.w||h!==frame.h)next.autoFit=false;
      if(frame.autoFit!==false&&!geometryChanged&&frameInsets(next).top!==frameInsets(frame).top&&frame.members.length){
        const bounds=measureMemberFrame(next)??fittedAreaBounds(next,positions,true);
        if(!bounds||!areaResizeFits(frame,bounds)){reportArrangementFailure();return;}
        changeAreaFrame(frame,{...next,...bounds},positions);
      }else changeAreaFrame(frame,next);
    };
    frameAction('group').onclick=()=>{
      const frame=currentFrame();
      rememberChange();
      frame.members=[...positions].filter(([,q])=>q.x>=frame.x&&q.y>=frame.y&&q.x+q.w<=frame.x+frame.w&&q.y+q.h<=frame.y+frame.h).map(([id])=>id);
      for(const peer of areaFrames)if(peer!==frame)peer.members=peer.members.filter(id=>!frame.members.includes(id));
      finishAreaChange();
    };
    const frameCaption=frame=>frame.label&&frame.showLabel!==false?(frame.labelSize??13)+7:0;
    const frameInsets=frame=>({pad:8+frame.stroke,top:8+frame.stroke+frameCaption(frame)});
    const fittedAreaBounds=(frame,memberPositions=positions,allowOutside=false)=>{
      const members=frame.members.map(id=>memberPositions.get(id)).filter(Boolean);
      if(!members.length)return null;
      const {pad,top}=frameInsets(frame);
      const x=Math.floor(Math.min(...members.map(q=>q.x))-pad);
      const y=Math.floor(Math.min(...members.map(q=>q.y))-top);
      const right=Math.ceil(Math.max(...members.map(q=>q.x+q.w))+pad);
      const bottom=Math.ceil(Math.max(...members.map(q=>q.y+q.h))+pad);
      if(!allowOutside&&(x<0||y<0||right>width||bottom>(dynamicHeight?100000:height)))return null;
      return {x,y,w:right-x,h:bottom-y};
    };
    frameAction('fit').onclick=()=>{
      const frame=currentFrame(),bounds=measureMemberFrame(frame);
      if(!bounds||!areaResizeFits(frame,bounds)){reportArrangementFailure();return;}
      changeAreaFrame(frame,{...bounds,autoFit:true},positions);
    };
    frameAction('from-selection').onclick=()=>{
      const selection=selectedPositions();
      if(!selection.size){
        frameStatus.textContent=this.t("Wähle zuerst mindestens eine Karte aus.","Select at least one card first.");
        return;
      }
      if(areaFrames.length>=100){
        frameStatus.textContent=this.t("Maximal 100 Bereichsrahmen möglich.","The limit is 100 area frames.");
        return;
      }
      if(areaFrames.some(peer=>peer.members.some(id=>selection.has(id)))){
        frameStatus.textContent=this.t("Löse zuerst die bestehende Rahmengruppe auf.","Ungroup the existing area frame first.");
        return;
      }
      const frame=newAreaFrame();
      frame.members=[...selection.keys()];frame.autoFit=true;
      const bounds=measureMemberFrame(frame)??fittedAreaBounds(frame,selection,true);
      const otherCards=()=>[...positions].filter(([id])=>!selection.has(id)).map(([,q])=>q);
      const fits=q=>q.x>=0&&q.y>=0&&q.x+q.w<=width&&q.y+q.h<=height&&clearsNavigation(q)&&
        !areaFrames.some(peer=>!this.rectanglesClear(q,peer,fixedGap()))&&
        !otherCards().some(peer=>this.rectanglesOverlap(q,peer,0));
      if(fits(bounds)){insertAreaFrame(Object.assign(frame,bounds));return;}
      const obstacles=[...otherCards(),...areaFrames,...navigationObstacles()];
      const place=this.packCardArrangement([bounds],obstacles,width,height,fixedGap(),false)?.[0];
      if(!place){
        if(bounds.x<0||bounds.y<0||bounds.x+bounds.w>width||bounds.y+bounds.h>height||!clearsNavigation(bounds)){
          frameStatus.textContent=this.t("Lass mehr Platz zum Rand oder zur Leiste für den Rahmen und seine Beschriftung.","Leave more space between the cards and the edge or navigation bar for the frame and label.");
        }else{
          frameStatus.textContent=this.t("Eine andere Karte oder ein Rahmen liegt im Weg. Ändere die Auswahl oder schaffe Platz.","Another card or frame is in the way. Change the selection or make space.");
        }
        return;
      }
      const target={...bounds,x:place.x,y:place.y};
      overlay.querySelector('.fut-frame-proposal')?.remove();
      const ghost=renderRotapfelAreaFrame({...frame,...target,fill:''});
      ghost.classList.add('fut-frame-proposal');
      ghost.style.cssText+=';outline:3px dashed var(--fut06-accent);pointer-events:none;z-index:10000';
      canvasWorkspace.append(ghost);
      const move=new Map([...selection].map(([id,q])=>[id,{...q,x:q.x+target.x-bounds.x,y:q.y+target.y-bounds.y}]));
      const controls=document.createElement('span');
      controls.replaceChildren(this.t("Vorschau: Auswahl gemeinsam in den markierten Rahmen verschieben?","Preview: move the selection together into the marked frame?"));
      const button=(label,action)=>{
        const b=document.createElement('button');b.type='button';b.replaceChildren(label);b.onclick=action;controls.append(b);return b;
      };
      const clear=()=>{ghost.remove();controls.remove();};
      const apply=button(this.t("Verschieben und einrahmen","Move and frame"),()=>{
        const valid=ghost.isConnected&&fits(target)&&areaFrames.length<100&&selectedIds.size===selection.size&&
          [...selection.keys()].every(id=>selectedIds.has(id))&&
          [...selection].every(([id,q])=>positions.get(id)===q)&&
          !areaFrames.some(peer=>peer.members.some(id=>selection.has(id)));
        clear();
        if(valid)insertAreaFrame({...frame,...target},move);
        else frameStatus.replaceChildren(this.t("Die Anordnung hat sich geändert. Prüfe den Rahmen erneut.","The arrangement has changed. Check the frame again."));
      });
      button(this.t("Abbrechen","Cancel"),clear);
      frameStatus.replaceChildren(controls);
      apply.focus({preventScroll:true});
    };
    const distributeInFrame=axis=>{
      const frame=currentFrame();
      // Only the stroke and visible caption consume space. The fit action's
      // extra padding would otherwise make both outer gaps larger.
      const pad=frame.stroke,top=pad+frameCaption(frame);
      const [size,cross,crossSize]=axis==='x'?['w','y','h']:['h','x','w'];
      const inner={x:frame.x+pad,y:frame.y+top,w:frame.w-2*pad,h:frame.h-pad-top};
      const selected=frame.members.filter(id=>positions.has(id)).sort((a,b)=>positions.get(a)[axis]-positions.get(b)[axis]);
      const space=inner[size]-selected.reduce((sum,id)=>sum+positions.get(id)[size],0);
      if(!selected.length)return;
      if(space<0||selected.some(id=>positions.get(id)[crossSize]>inner[crossSize])){reportArrangementFailure();return;}
      const gap=space/(selected.length+1);
      let cursor=inner[axis];
      const proposal=new Map(selected.map((id,index)=>{
        const q=positions.get(id);
        const placed={...q,[axis]:Math.round(cursor+(index+1)*gap),
          [cross]:Math.round(inner[cross]+(inner[crossSize]-q[crossSize])/2)};
        cursor+=q[size];
        return [id,placed];
      }));
      if([...proposal.values()].some(q=>q.x<inner.x||q.y<inner.y||
          q.x+q.w>inner.x+inner.w||q.y+q.h>inner.y+inner.h)||!applyAutoLayout(proposal))reportArrangementFailure();
    };
    frameAction('distribute-x').onclick=()=>distributeInFrame('x');
    frameAction('distribute-y').onclick=()=>distributeInFrame('y');
    frameAction('ungroup').onclick=()=>{rememberChange();currentFrame().members=[];finishAreaChange();};
    frameAction('remove').onclick=()=>{rememberChange();areaFrames=areaFrames.filter(frame=>frame.id!==frameId);finishAreaChange();};
    refreshAreaFrames();refreshCanvasHeight();
    const resizeStatus=document.createElement('span');
    resizeStatus.dataset.resizeStatus='';
    resizeStatus.setAttribute('role','status');
    overlay.querySelector('.position-tools').append(resizeStatus);
    const measureMemberFrame=frame=>{
      const visible=new Map();
      for(const id of frame.members){
        const position=positions.get(id),bounds=position&&visibleCardBounds(id,position);
        if(!bounds)return null;
        visible.set(id,bounds);
      }
      return fittedAreaBounds(frame,visible,true);
    };
    const areaResizeFits=(frame,bounds)=>{
      const gap=fixedGap();
      return bounds.x>=0&&bounds.y>=0&&bounds.x+bounds.w<=width
        &&bounds.y+bounds.h<=(dynamicHeight?100000:height)&&clearsNavigation(bounds)
        &&areaFrames.every(other=>other===frame||this.rectanglesClear(bounds,other,gap))
        &&[...positions].every(([id,q])=>frame.members.includes(id)||this.rectanglesClear(bounds,visibleCardBounds(id,q)??q,gap));
    };
    // ResizeObserver supplies late surfaces. Opening only changes the editor
    // copy. Explicit fitting persists the union, even for an already snug card.
    const fitMeasuredAreas=(targets,persist)=>{
      let changed=false;
      for(const frame of targets){
        const bounds=measureMemberFrame(frame);
        if(!bounds||!areaResizeFits(frame,bounds))continue;
        if(Object.keys(bounds).some(k=>frame[k]!==bounds[k])){
          Object.assign(frame,bounds);changed=true;
        }
      }
      if(changed){
        if(persist)finishAreaChange();
        else refreshAreaFrames();
      }else if(persist&&targets.size&&JSON.stringify(frameOwner.areaFrames?.[frameProfile])!==JSON.stringify(areaFrames)){
        storeFrames();this.dirty=true;
      }
    };
    const areaResizeBlocked=()=>resizeStatus.replaceChildren(this.t("Kein Platz für den Bereichsrahmen mit Innenabstand. Die letzte gültige Größe bleibt erhalten.","There is no room for the padded area frame. The last valid size is retained."));
    finishMeasuredAreaResize=()=>{
      const request=pendingAreaResize;
      if(!request||request.position!==positions.get(request.id)||!areaFrames.includes(request.frame))return;
      const bounds=measureMemberFrame(request.frame);
      if(!bounds)return;
      if(!areaResizeFits(request.frame,bounds)){
        restorePositions(request.previous);
        areaResizeBlocked();
        return;
      }
      if(Object.keys(bounds).some(key=>bounds[key]!==request.frame[key])){
        Object.assign(request.frame,bounds);
        finishAreaChange();
      }
    };
    // The grips follow the painted surface, which can be much smaller than
    // the saved tile. Use the same measurement as explicit fitting, without
    // mutating the layout on selection or before a legal drag is accepted.
    const measureDrag=(drag,tile)=>{
      const slot=tile.querySelector('.external-card-slot');
      if(slot?.dataset.mounted!=='1'||(!drag.resizeAxis&&drag.groupStart.size!==1))return;
      const {id}=drag.c,old=drag.q;
      const fit=this.measuredFrameFit(tile,slot,old);
      if(!fit)return;
      const {w,h,frameFit,bounds}=fit;
      const axis=drag.resizeAxis;
      const origin={...old,w:axis.includes('x')?w:old.w,h:axis.includes('y')?h:old.h};
      drag.q=origin;
      drag.pushBase.set(id,origin);
      if(origin.w!==w||origin.h!==h){
        // A blank margin can hit a boundary midway through a gesture. Decide
        // from the original layout on each move so retreat restores the tile.
        const normal={...origin},snug={...old,w,h},previousFit=drag.c.position?.frameFit;
        const gap=fixedGap(),push=overlay.querySelector('#auto-push-cards').checked;
        const peers=[...positions].filter(([key])=>key!==id).map(([,p])=>p);
        const frames=areaFrames.filter(f=>f.members.length&&!f.members.includes(id)).map(f=>({...f}));
        const blocked=q=>q.x+q.w>width||(!dynamicHeight&&q.y+q.h>height)||!clearsNavigation(q)||
          ((axis||push)&&(peers.some(p=>axis?!this.rectanglesClear(q,p,gap):this.rectanglesOverlap(q,p,this.collisionTolerance()))||
            frames.some(f=>!this.rectanglesClear(q,f,gap))));
        const initial=blocked(normal)&&!blocked(snug);
        drag.fitTarget=q=>{
          const target={x:Math.round(q.x),y:Math.round(q.y),
            w:axis.includes('x')?Math.round(q.w):normal.w,h:axis.includes('y')?Math.round(q.h):normal.h};
          const trim=initial||(blocked(target)&&!blocked({...target,
            w:axis.includes('x')?target.w:w,h:axis.includes('y')?target.h:h}));
          Object.assign(origin,trim?snug:normal);
          if(!axis){
            if(trim)drag.trimMove=true;
            drag.groupStart.set(id,{...origin,frameFit:trim?frameFit:previousFit});
          }
        };
        drag.fitTarget(origin);
        drag.snapOrigin={...origin};
      }
      // A width-limited, full-width HA surface needs a narrower rendering
      // stage to grow vertically. Keep a single proportional scale and let
      // fitStoredRotapfelScale cap it after the card reflows or redraws.
      if(!axis||drag.c.custom_config?.type==='custom:energy-cockpit-flow-card'||
        bounds.edge.localName!=='ha-card'||bounds.extraW||bounds.extraH)return;
      const {stageWidth,scale,insetX,insetY}=frameFit;
      const paintedW=bounds.right-insetX,paintedH=bounds.bottom-insetY;
      if(!(paintedH>0&&paintedW>0)||Math.abs(paintedW-stageWidth*scale)>2)return;
      drag.resizeFit=q=>{
        const targetW=paintedW+(q.w-origin.w),targetH=paintedH+(q.h-origin.h);
        if(!(targetW>0&&targetH>0))return q;
        const nextScale=scale*targetH/paintedH;
        const nextWidth=this.minimumFrameWidth(targetW/nextScale);
        const nextFit=rotapfelFrameFit({...frameFit,stageWidth:Math.min(10000,nextWidth),scale:nextScale});
        return nextFit?{...q,frameFit:nextFit}:q;
      };
    };
    const fitResize=(origin,target,accept)=>{
      const full=accept(target);
      if(full)return full;
      // Shrink first, then find the last valid pixel on each growing axis.
      const candidate={...origin,w:Math.min(origin.w,target.w),h:Math.min(origin.h,target.h)};
      let best=accept(candidate);
      if(!best)return null;
      for(const key of ['w','h']){
        let low=candidate[key],high=target[key];
        while(high-low>=1){
          const mid=Math.ceil((low+high)/2);
          const result=accept({...candidate,[key]:mid});
          if(result){low=mid;best=result;}
          else high=mid-1;
        }
        candidate[key]=low;
      }
      return best;
    };
    const applyMemberResize=(card,candidate,frame,drag)=>{
      if(drag.resizeFit)candidate=drag.resizeFit(candidate);
      pendingAreaResize=null;
      if([...positions].some(([id,q])=>id!==card.id&&this.rectanglesOverlap(candidate,q,0))){
        areaResizeBlocked();
        return;
      }
      if(frame.autoFit===false){
        const {pad,top}=frameInsets(frame);
        if(candidate.x<frame.x+pad||candidate.y<frame.y+top||
          candidate.x+candidate.w>frame.x+frame.w-pad||candidate.y+candidate.h>frame.y+frame.h-pad){
          areaResizeBlocked();return;
        }
        if(!drag.historyCaptured){rememberChange();drag.historyCaptured=true;}
        if(update(card,candidate))resizeStatus.replaceChildren();
        return;
      }
      const previous=capturePositions();
      if(!update(card,candidate))return;
      const bounds=measureMemberFrame(frame);
      if(bounds&&!areaResizeFits(frame,bounds)){
        restorePositions(previous);
        areaResizeBlocked();
        return;
      }
      if(!drag.historyCaptured){
        // Record the card geometry and its frame before the first accepted move.
        undoHistory.push(previous);
        if(undoHistory.length>60)undoHistory.shift();
        redoHistory.length=0;refreshHistory();
        drag.historyCaptured=true;
      }
      resizeStatus.replaceChildren();
      pendingAreaResize={id:card.id,position:positions.get(card.id),frame,previous};
      finishMeasuredAreaResize();
    };
    const refreshResizedCard=(card,before)=>{
      const after=positions.get(card.id);
      if(!before||!after||(before.w===after.w&&before.h===after.h)
        ||!String(card.custom_config?.type||'').startsWith('custom:'))return;
      const type=card.custom_config.type;
      if(type==='custom:energy-cockpit-flow-card'||type==='custom:appliance-card'||type==='custom:simple-thermostat'){
        // These hosts reflow in place. Remounting discards the styled surface
        // and briefly measures an unstyled replacement before card-mod loads.
        fitPositionCards();
        return;
      }
      const slot=tileFor(card.id)?.querySelector('.external-card-slot');
      if(!slot||slot.dataset.mounted!=='1')return;
      // Some cards cache their responsive mode from their first mount.
      // Keep the old contents visible until the replacement is ready.
      delete slot.dataset.mounted;
      this.mountExternalCard(slot,card).then(scheduleFit);
    };
    overlay.querySelector('#apply-pos').onclick=()=>{
      if(!active)return;
      const q=Object.fromEntries(['x','y','w','h'].map(key=>[key,Number(overlay.querySelector('#pos-'+key).value)]));
      if(Object.values(q).some(value=>!Number.isFinite(value)))return;
      const before=positions.get(active.id);
      const frame=areaFrames.find(f=>f.members.includes(active.id));
      if(frame&&(q.w!==before.w||q.h!==before.h)){
        openingFrames.clear();manualAreas.clear();
        applyMemberResize(active,q,frame,{});
        refreshResizedCard(active,before);
        return;
      }
      rememberChange();
      if(update(active,q))refreshResizedCard(active,before);
    };
    canvasWorkspace.addEventListener('click',ev=>{if(!positionTestActive&&!ev.target.closest('.position-tile'))overlay.querySelector('#clear-multi').click();});
    overlay.querySelectorAll('.position-tile').forEach(el=>{el.addEventListener('click',ev=>{if(!positionTestActive&&drawerMode&&!overlay.classList.contains('position-touch-drag')&&ev.pointerType==='touch'){ev.stopPropagation();selectCard(el.dataset.id,ev);}});});
    overlay.querySelectorAll('.position-tile').forEach(el=>{let start=null;el.addEventListener('pointerdown',ev=>{if(start||positionTestActive||(ev.button!==0&&!ev.metaKey&&!ev.ctrlKey))return;if(ev.pointerType==='touch'&&drawerMode&&!overlay.classList.contains('position-touch-drag'))return;const c=cards.find(v=>v.c.id===el.dataset.id)?.c;if(!c)return;pendingFrameFits.delete(c.id);pendingAreaResize=null;openingFrames.clear();manualAreas.clear();if(ev.metaKey||ev.ctrlKey||ev.shiftKey||(mobileMultiSelect&&!(ev.pointerType==='touch'&&overlay.classList.contains('position-touch-drag')))){selectCard(c.id,ev);ev.preventDefault();return;}if(!selectedIds.has(c.id)||selectedIds.size===1)selectCard(c.id);start={pointerId:ev.pointerId,px:ev.clientX,py:ev.clientY,q:{...positions.get(c.id)},c,historyCaptured:false,resizeAxis:ev.target.closest('[data-resize-axis]')?.dataset.resizeAxis||'',groupStart:new Map([...new Map((selectedIds.has(c.id)?[...selectedIds].flatMap(groupMembers):groupMembers(c.id)).map(member=>[member.id,member])).values()].map(member=>[member.id,{...positions.get(member.id)}])),pushBase:new Map([...positions].map(([id,v])=>[id,{...v}]))};measureDrag(start,el);el.setPointerCapture(ev.pointerId);ev.preventDefault();});el.addEventListener('pointermove',ev=>{
          if(start?.pointerId!==ev.pointerId)return;
          if(ev.pointerType!=='touch'&&!(ev.buttons&1)){start=null;hideGuides();return;}const dx=(ev.clientX-start.px)/workspaceScale,dy=(ev.clientY-start.py)/workspaceScale;const distance=start.resizeAxis==='x'?Math.abs(dx):start.resizeAxis==='y'?Math.abs(dy):Math.abs(dx)+Math.abs(dy);
          if(!start.historyCaptured&&distance*workspaceScale<4)return;
          if(!start.historyCaptured&&!start.resizeAxis){rememberChange();start.historyCaptured=true;}let q={...(start.snapOrigin||start.q)};if(start.resizeAxis){if(start.resizeAxis.includes('x'))q.w+=dx;if(start.resizeAxis.includes('y'))q.h+=dy;}else{q.x+=dx;q.y+=dy;}q=snapPosition(q,start.resizeAxis||'move',ev.altKey,
          cards.filter(({c})=>c.id!==start.c.id&&(!start.c.groupId||c.groupId!==start.c.groupId)).map(({c})=>positions.get(c.id)));
          start.fitTarget?.(q);
        // Calculate the optional push chain before applying any movement.
        {
          const resizing=!!start.resizeAxis;
          const movingIds=new Set(resizing?[start.c.id]:start.groupStart.keys());
          const push=overlay.querySelector('#auto-push-cards').checked;
          const intended={...q,w:start.q.w,h:start.q.h};
          intended.x=clamp(Math.round(intended.x),0,width-intended.w);
          intended.y=Math.max(0,Math.round(intended.y));
          const fixed=!!this.editingProfiles()[this._deviceLayoutProfile||'fire_hd']?.fixed;
          const gap=fixedGap();
          const overlaps=(a,b)=>this.rectanglesOverlap(a,b,this.collisionTolerance());
          const inside=(v,id)=>v.x>=0&&v.y>=0&&v.x+v.w<=width&&(!fixed||v.y+v.h<=height)&&
            clearsNavigation(v,movingIds.has(id)?positions.get(id):undefined);
          // Recompute from the pointer-down layout on every move. This prevents
          // displaced cards from accumulating offsets or needing another drag.
          const base=start.pushBase||new Map([...positions].map(([id,v])=>[id,{...v}]));
          const next=new Map([...base].map(([id,v])=>[id,{...v}]));
          let minDx=-Infinity,maxDx=Infinity,minDy=-Infinity,maxDy=Infinity;
          for(const original of start.groupStart.values()){minDx=Math.max(minDx,-original.x);maxDx=Math.min(maxDx,width-original.w-original.x);minDy=Math.max(minDy,-original.y);if(fixed)maxDy=Math.min(maxDy,height-original.h-original.y);}
          const dx=clamp(intended.x-start.q.x,minDx,maxDx),dy=clamp(intended.y-start.q.y,minDy,maxDy);
          if(resizing){
            const resized={...start.q};
            if(start.resizeAxis.includes('x'))resized.w=clamp(Math.round(q.w),76,width-start.q.x);
            if(start.resizeAxis.includes('y'))resized.h=clamp(Math.round(q.h),60,fixed?height-start.q.y:Infinity);
            if(resized.w===start.q.w&&resized.h===start.q.h&&!start.historyCaptured)return;
            this._insertedCardFits?.delete(start.c);
            next.set(start.c.id,resized);
          }else for(const [id,original] of start.groupStart)next.set(id,{...original,x:original.x+dx,y:original.y+dy});
          if(!resizing&&[...movingIds].some(id=>!inside(next.get(id),id)))return;
          if(resizing){
            const frame=areaFrames.find(item=>item.members.includes(start.c.id));
            if(frame){
              const {pad,top}=frameInsets(frame);
              const target=next.get(start.c.id);
              // A horizontal corner drag must fit the member and its whole frame atomically.
              if(start.resizeAxis==='xy'&&target.h===start.q.h&&inside(target,start.c.id)){
                applyMemberResize(start.c,target,frame,start);
                return;
              }
              const fitted=fitResize(start.q,target,v=>{
                if(!inside(v,start.c.id))return null;
                if(frame.autoFit===false&&(v.x<frame.x+pad||v.y<frame.y+top||
                  v.x+v.w>frame.x+frame.w-pad||v.y+v.h>frame.y+frame.h-pad))return null;
                for(const [id,peer] of positions){
                  if(id!==start.c.id&&(!this.rectanglesClear(v,peer,gap)||this.rectanglesOverlap(v,peer,0)))return null;
                }
                return v;
              });
              if(!fitted){areaResizeBlocked();return;}
              if(fitted.w!==target.w)guideX.style.display='none';
              if(fitted.h!==target.h)guideY.style.display='none';
              const current=positions.get(start.c.id);
              if(fitted.w===current.w&&fitted.h===current.h)return;
              applyMemberResize(start.c,fitted,frame,start);
              return;
            }
          }

          if(!push&&!resizing&&movingIds.size===1){update(start.c,next.get(start.c.id),!start.trimMove);return;}
          // A resize outside an occupied area must push the area and all
          // its cards from the same pointer-down snapshot on every move.
          const units=new Map();
          if(resizing||push){
            start.areas??=areaFrames.filter(f=>f.members.some(id=>positions.has(id))&&!f.members.some(id=>movingIds.has(id))).map(f=>[frameGeometryKey(f),structuredClone(f)]);
            for(const [key,f] of start.areas){
              units.set(key,f.members.filter(id=>positions.has(id)));
              base.set(key,f);next.set(key,f);
            }
          }
          if(resizing&&start.resizeAxis==='xy'&&!push&&[...units.keys()].some(id=>!this.rectanglesClear(next.get(start.c.id),next.get(id),gap))){
            areaResizeBlocked();return;
          }
          const collide=(a,b,i,j)=>units.has(i)||units.has(j)?!this.rectanglesClear(a,b,gap):
            overlaps(a,b)||(resizing&&!this.rectanglesClear(a,b,gap));
          const solved=resizing?fitResize(start.q,next.get(start.c.id),v=>{
            if(!inside(v,start.c.id))return null;
            const trial=new Map(next);
            trial.set(start.c.id,v);
            return solveManualPush(base,trial,movingIds,v.w-start.q.w,v.h-start.q.h,push,inside,collide,gap,units);
          }):solveManualPush(base,next,movingIds,dx,dy,push,inside,collide,gap,units);
          if(!solved&&resizing){areaResizeBlocked();return;}
          if(solved){
            if(resizing){
              const fitted=solved.get(start.c.id),target=next.get(start.c.id);
              if(fitted.w!==target.w)guideX.style.display='none';
              if(fitted.h!==target.h)guideY.style.display='none';
              if(!start.historyCaptured&&fitted.w===start.q.w&&fitted.h===start.q.h){areaResizeBlocked();return;}
            }
            if(!start.historyCaptured){rememberChange();start.historyCaptured=true;}
            resizeStatus.replaceChildren();
            let movedArea=false;
            for(const f of areaFrames){
              const q=solved.get(frameGeometryKey(f));
              if(q&&(q.x!==f.x||q.y!==f.y)){
                Object.assign(f,{x:q.x,y:q.y});movedArea=true;
              }
            }
            if(movedArea)finishAreaChange();
            for(const {c:peer} of cards){
              const before=positions.get(peer.id),after=solved.get(peer.id);
              if(before.x!==after.x||before.y!==after.y||before.w!==after.w||before.h!==after.h){
                const activeCard=peer.id===start.c.id;
                const proposal=activeCard&&start.resizeFit?start.resizeFit(after):after;
                update(peer,proposal,!(activeCard&&(resizing||start.trimMove)));
              }
            }
          }
          return;
        }
        });const finishResize=ev=>{
          if(start?.pointerId!==ev.pointerId)return;
          const finished=start;
          start=null;hideGuides();
          if(ev.type!=='pointerup')return;
          if(!finished.historyCaptured&&!finished.resizeAxis){if(!selectedIds.has(finished.c.id))selectCard(finished.c.id);return;}
          if(!finished.historyCaptured)return;
          if(finished.resizeAxis)fitPositionCards();else scheduleFit();
          if(finished.resizeAxis)refreshResizedCard(finished.c,finished.q);
        };
        el.addEventListener('pointerup',finishResize);
        el.addEventListener('pointercancel',finishResize);
        el.addEventListener('lostpointercapture',finishResize);});
    // Keyboard undo/redo is scoped to the open positioning editor. Never
    // intercept text-field undo, and remove the listener when the editor closes.
    const onPositionHistoryKey=ev=>{
      if(!overlay.isConnected||overlay.inert||!(ev.ctrlKey||ev.metaKey)||ev.altKey)return;
      const target=ev.composedPath()[0];
      if(target?.closest?.('input,textarea,select,[contenteditable], [role="textbox"]'))return;
      const key=ev.key.toLowerCase();
      const redo=(key==='z'&&ev.shiftKey)||(key==='y'&&!ev.shiftKey);
      const undo=key==='z'&&!ev.shiftKey;
      if(!redo&&!undo)return;
      ev.preventDefault();ev.stopPropagation();
      overlay.querySelector(redo?'#redo-position':'#undo-position')?.click();
    };
    document.addEventListener('keydown',onPositionHistoryKey,{capture:true,signal:editorEvents.signal});
    overlay.querySelector('#position-room').onchange=ev=>{
      const roomId=ev.target.value;
      this._activeRoomByTab={...(this._activeRoomByTab||{}),[tab.id]:roomId};
      this.render();
    };
    const closePositionEditor=()=>{
      scrollPositions.set(scrollKey,[canvasPane.scrollLeft,canvasPane.scrollTop]);
      this._positionEditor=null;
      editorEvents.abort();
      pendingFrameFits.clear();
      slotObserver.disconnect();
      positionObserver.disconnect();
      for(const observer of redrawObservers.values())observer.disconnect();
      canvasResizeObserver.disconnect();
      this._positionImage?.();
      overlay.remove();
    };
    this._positionEditor={close:closePositionEditor};
    overlay.querySelector('#close').onclick=()=>{
      closePositionEditor();
      this.render();
    };
    choose(active?.id);
  }
  // Alpha 13.7.105: Kopien erhalten unabhängige IDs, Konfiguration und Profil-Layouts bleiben erhalten.
  remapAreaFrameMembers(scope,cardIds){
    for(const frames of Object.values(scope.areaFrames||{})){
      for(const frame of frames)frame.members=frame.members.map(id=>cardIds.get(id)).filter(Boolean);
    }
  }
  cloneRoomForLayout(room){
    const copy=structuredClone(room),cardIds=new Map();
    copy.id=this.uid();
    for(const card of copy.cards||[]){
      const id=this.uid();cardIds.set(card.id,id);card.id=id;
    }
    this.remapAreaFrameMembers(copy,cardIds);
    return copy;
  }
  cloneTabForLayout(tab){
    const copy=structuredClone(tab);
    copy.id=this.uid();
    copy.rooms=(tab.rooms||[]).map(room=>{
      const cloned=this.cloneRoomForLayout(room);
      if(room.id===tab.id+'-direct'){
        cloned.id=copy.id+'-direct';
        this.remapAreaFrameMembers(copy,new Map((room.cards||[]).map((card,index)=>[card.id,cloned.cards[index].id])));
      }
      return cloned;
    });
    return copy;
  }
  frameFeedbackActions(){
    return [
      ['frameOpen','Bereichsrahmen öffnen','Open area frames'],['frameSelect','Vorhandenen Rahmen wählen','Choose existing frame'],
      ['frameTap','Rahmen am Rand, Griff oder Titel auswählen','Select frame by border, grip or label'],['frameCards','Karten für Rahmen auswählen','Select cards for frame'],
      ['frameNew','Rahmen hinzufügen','Add area frame'],['frameSelection','Rahmen um ausgewählte Karten','Frame selected cards'],
      ['frameProposal','Verschieben und einrahmen','Move and frame'],['frameCancel','Rahmenvorschlag abbrechen','Cancel frame proposal'],
      ['frameMove','Rahmen am Griff ziehen','Drag frame by grip'],['frameEdge','Rahmen am Rand ziehen','Drag frame by border'],
      ['frameLabelMove','Rahmen an Beschriftung ziehen','Drag frame by label'],['frameResize','Rahmengröße ziehen','Drag to resize area frame'],
      ['frameMember','Mitgliedskarte mit Rahmen skalieren','Resize member card and frame'],['frameXY','Rahmenposition eingeben','Enter frame position'],
      ['frameSize','Rahmenmaße eingeben','Enter frame dimensions'],['frameName','Beschriftung ändern','Change frame label'],['frameShow','Beschriftung anzeigen oder verbergen','Show or hide label'],
      ['frameInherit','Rahmenhintergrund übernehmen','Use area frame background'],['frameLabelFill','Beschriftungshintergrund wählen','Choose label background'],
      ['frameFont','Schriftfarbe wählen','Choose text color'],['frameFontSize','Schriftgröße ändern','Change font size'],['frameWeight','Schriftstärke ändern','Change font weight'],
      ['frameAlign','Beschriftung ausrichten','Align label'],['frameOpacity','Deckkraft der Fläche ändern','Change fill opacity'],['frameColor','Rahmenfarbe ändern','Change frame color'],
      ['frameFill','Rahmenhintergrund ändern','Change frame background'],['frameTransparent','Transparenten Hintergrund umschalten','Toggle transparent background'],
      ['frameStroke','Linienstärke ändern','Change border thickness'],['frameRadius','Eckenradius ändern','Change corner radius'],['frameShadow','Schatten umschalten','Toggle shadow'],
      ['frameApply','Rahmen übernehmen','Apply area frame'],['frameGroup','Karten im Rahmen gruppieren','Group cards inside frame'],['frameFit','Rahmen an Karten anpassen','Fit frame to cards'],
      ['frameX','Karten im Rahmen horizontal verteilen','Distribute cards horizontally in frame'],['frameY','Karten im Rahmen vertikal verteilen','Distribute cards vertically in frame'],
      ['frameUngroup','Rahmengruppe auflösen','Ungroup area frame'],['frameRemove','Rahmen entfernen','Remove area frame']
    ];
  }
  transferRoomDialog(sourceTab,room,change){
    const destinations=(this.layout||[]).filter(tab=>tab.id!==sourceTab.id);
    if(!destinations.length){alert(this.t("Bitte zuerst einen weiteren Tab anlegen.","Create another tab first."));return;}
    const dialog=document.createElement('dialog');
    dialog.style.cssText='border:1px solid #888;border-radius:14px;padding:22px;max-width:min(480px,92vw);width:100%;box-sizing:border-box;color:var(--primary-text-color,#222);background:var(--card-background-color,#fff)';
    dialog.innerHTML=`<form method="dialog" style="display:grid;gap:12px"><h3 style="margin:0">${this.t("Raum kopieren oder verschieben","Copy or move room")}</h3><p style="margin:0">${this.esc(room.name)} · ${this.esc(sourceTab.name)}</p><label>${this.t("Aktion","Action")}<select id="room-transfer-mode" style="width:100%;padding:9px"><option value="copy">${this.t("Kopieren (Original behalten)","Copy (keep original)")}</option><option value="move">${this.t("Verschieben (Original entfernen)","Move (remove original)")}</option></select></label><label>${this.t("Ziel-Tab","Destination tab")}<select id="room-transfer-target" style="width:100%;padding:9px">${destinations.map(tab=>`<option value="${this.esc(tab.id)}">${this.esc(tab.name)}</option>`).join('')}</select></label><p class="muted">${this.t("Alle Karten, Einstellungen und Geräteprofil-Layouts werden übernommen. Kopien erhalten unabhängige IDs.","All cards, settings and device profile layouts are retained. Copies get their own IDs.")}</p><div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap"><button type="button" class="secondary" id="room-transfer-cancel">${this.t("Abbrechen","Cancel")}</button><button type="submit" id="room-transfer-confirm">${this.t("Kopieren","Copy")}</button></div></form>`;
    this.shadowRoot.append(dialog);
    dialog.querySelector('#room-transfer-cancel').onclick=()=>dialog.close();
    const mode=dialog.querySelector('#room-transfer-mode');
    mode.onchange=()=>dialog.querySelector('#room-transfer-confirm').textContent=mode.value==='move'?this.t("Verschieben","Move"):this.t("Kopieren","Copy");
    dialog.querySelector('form').onsubmit=ev=>{
      ev.preventDefault();
      const target=this.layout.find(tab=>tab.id===dialog.querySelector('#room-transfer-target').value);
      if(!target)return;
      target.rooms=target.rooms||[];
      const next=mode.value==='copy'?this.cloneRoomForLayout(room):room;
      if(mode.value==='move'){
        sourceTab.rooms=sourceTab.rooms.filter(r=>r.id!==room.id);
        if(this._activeRoomByTab?.[sourceTab.id]===room.id)this._activeRoomByTab[sourceTab.id]=sourceTab.rooms[0]?.id;
      }
      target.rooms.push(next);
      this._activeRoomByTab={...(this._activeRoomByTab||{}),[target.id]:next.id};
      this.tabId=target.id;
      dialog.close();change();
    };
    dialog.addEventListener('close',()=>dialog.remove(),{once:true});
    showRotapfelDialog(dialog);
  }
  bindEditor(){const root=this.shadowRoot,change=()=>{this.dirty=true;this.render();},ask=(title,value='')=>{const v=prompt(title,value);return v===null?null:v.trim().slice(0,80);};
    root.querySelector('#back').onclick=()=>this.closeLayoutEditor();
    const frame=root.querySelector('.rw-layout'),roomPreview=root.querySelector('#fut-room-preview');
    const enlarge=root.querySelector('#fut-open-preview');
    const expanded=value=>{
      frame.toggleAttribute('data-expanded',value);
      enlarge.setAttribute('aria-expanded',String(value));
      enlarge.textContent=value?this.t('Zurück zur Bearbeitung','Back to editing'):this.t('Vorschau vergrößern','Enlarge preview');
      if(value)this._layoutWindowState.index=2;
      this._applyPreviewZoom?.();
    };
    enlarge.onclick=()=>expanded(!frame.hasAttribute('data-expanded'));
    frame.addEventListener('keydown',event=>{
      if(event.key!=='Escape'||event.isComposing||!frame.hasAttribute('data-expanded'))return;
      event.preventDefault();event.stopImmediatePropagation();expanded(false);enlarge.focus();
    });
    const side=root.querySelector('.room-editor-side');
    if(side){
      side.dataset.room=side.closest('[data-room]').dataset.room;
      roomPreview.after(side);
    }
    const batch=root.querySelector('.batch-actions');
    if(batch){
      const details=document.createElement('details'),summary=document.createElement('summary');
      details.className='rw-batch';details.open=!!this._layoutWindowState.batchOpen;
      summary.textContent=this.t('Mehrfachauswahl und Aktionen','Multiple selection and actions');
      batch.before(details);details.append(summary,batch);
      details.ontoggle=()=>{if(details.isConnected)this._layoutWindowState.batchOpen=details.open;};
    }
    const preview=root.querySelector('#preview-scaled');
    if(preview&&!this._roomTestMode)preview.inert=true;
    root.querySelectorAll('.room-card-thumbnail').forEach(node=>node.inert=true);
    root.querySelector('#dashboard-appearance').onclick=()=>this.presentationDialog();

    const roomOptions=root.querySelector('.room-editor-options');
    if(roomOptions)roomOptions.addEventListener('toggle',()=>{this._roomOptionsOpen=roomOptions.open;});
    root.querySelector('#save-layout').onclick=()=>this.saveLayout();
    if(this._undoInsertion&&this.layout?.some(tab=>tab.rooms?.includes(this._undoInsertion.room))){
      const undo=document.createElement('button');
      undo.className='secondary';
      undo.textContent=this.t("Einfügen rückgängig","Undo insertion");
      undo.onclick=()=>this.undoCardInsertion();
      root.querySelector('#save-layout').after(undo);
    }

    root.querySelector('#canvas-settings').onclick=()=>this.canvasDialog();
    root.querySelector('#theme-select').onchange=ev=>{this.theme=ev.target.value;this.syncManagerTheme();if(root.querySelector("dialog[open],.manager-popup,.design-dialog,.editor-card-preview"))this.dirty=true;else change();};
    root.querySelector('#import-profile-colors').onclick=()=>this.profileColorDialog();
    root.querySelector('#manage-layout-templates').onclick=()=>this.manageLayoutTemplates();
    root.querySelector('#add-tab').onclick=()=>{const name=ask(this.t("Name des neuen Tabs","New tab name"));if(!name)return;const t={id:this.uid(),name,rooms:[]};this.layout.push(t);this.tabId=t.id;change();};
    root.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{this.tabId=b.dataset.tab;this.render();});
    const t=this.layout.find(x=>x.id===this.tabId);if(!t)return;
    this.bindLayoutOrder(root,t,change);
    root.querySelector('#copy-tab-url')?.addEventListener('click',()=>this.copyTabPublicationPath(root));
    root.querySelectorAll('[data-fut-scope]').forEach(button=>button.onclick=()=>{
      this._activeRoomByTab={...(this._activeRoomByTab||{}),[t.id]:button.dataset.futScope};
      this.render();
    });

    root.querySelector('#tab-canvas').onclick=()=>this.canvasDialog(t);
    root.querySelector('#tab-appearance').onclick=()=>this.presentationDialog(t);
    root.querySelector('#dashboard-appearance').onclick=()=>this.presentationDialog();
    root.querySelector('#dashboard-navigation-settings').onclick=()=>this.presentationDialog(undefined,{navigation:true});
    const openPosition=()=>this.openPositionEditor(t);
    for(const button of frame.querySelectorAll('#position-editor,#fut-position'))button.onclick=openPosition;
    
    root.querySelector('#active-room-preview')?.addEventListener('change',ev=>{
      const keepPreviewOpen=frame.hasAttribute('data-expanded');
      this._activeRoomByTab={...(this._activeRoomByTab||{}),[t.id]:ev.target.value};this.render();
      if(keepPreviewOpen)this.shadowRoot.querySelector('#fut-open-preview')?.click();
    });
    root.querySelectorAll('.room-collapsible').forEach(section=>section.addEventListener('toggle',()=>{
      if(!section.isConnected||!section.open)return;
      const rid=section.dataset.room;
      this._activeRoomByTab={...(this._activeRoomByTab||{}),[t.id]:rid};
      // Switch preview without rebuilding the expanded editor or losing focus.
      const picker=root.querySelector('#active-room-preview');if(picker&&picker.value!==rid){picker.value=rid;this.render();}
    }));
    root.querySelector('#show-layout-miniatures')?.addEventListener('change',ev=>{
      try{localStorage.setItem(this.layoutMiniaturesKey(),String(ev.target.checked));}catch{
        ev.target.checked=this.layoutMiniaturesEnabled();
      }
      root.querySelector('#layout-miniatures').innerHTML=this.renderLayoutMiniatures();
    });
    this.bindPreviewZoom();
    for(const input of root.querySelectorAll('[data-display]'))input.onchange=()=>{
      const tab=input.dataset.display==='tab';
      const entries=tab?this.layout.filter(v=>!v.lovelaceImport?.options?.subview):rotapfelNavigationRooms(t.rooms);
      const entry=tab?t:t.rooms.find(r=>r.id===input.closest('[data-room]').dataset.room);
      if(!input.checked&&!entries.some(v=>v!==entry&&v.showInNavigation!==false)&&
          !confirm(this.t('Letzten Eintrag ausblenden? Die Leiste entfällt. Direktlinks bleiben aktiv.','Hide last entry? The bar disappears. Direct links remain active.'))){input.checked=true;return;}
      entry.showInNavigation=input.checked;
      change();
    };
    root.querySelector('#duplicate-tab').onclick=()=>{const copy=this.cloneTabForLayout(t);copy.name=t.name+this.t(" (Kopie)"," (Copy)");this.layout.splice(this.layout.indexOf(t)+1,0,copy);this.tabId=copy.id;this._activeRoomByTab={...(this._activeRoomByTab||{}),[copy.id]:copy.rooms[0]?.id};change();};
    root.querySelector('#rename-tab').onclick=()=>{const name=ask(this.t("Tab umbenennen","Rename tab"),t.name);if(name){t.name=name;change();}};
    root.querySelector('#remove-tab').onclick=()=>{if(!confirm(this.t(`Tab „${t.name}“ samt Räumen entfernen?`,`Remove tab “${t.name}” and its rooms?`)))return;this.layout=this.layout.filter(x=>x!==t);this.tabId=this.layout[0]?.id;change();};
    root.querySelector('#add-tab-card').onclick=()=>{let r=t.rooms.find(x=>x.id===t.id+'-direct');if(!r){r={id:t.id+'-direct',name:this.t('Direkte Tab-Karten','Direct tab cards'),cards:[]};t.rooms.unshift(r);this.dirty=true;}this._activeRoomByTab={...(this._activeRoomByTab||{}),[t.id]:r.id};this.openCardTypePicker(r,change);};
    root.querySelector('#add-room').onclick=()=>{const name=ask(this.t("Name des Raums","Room name"));if(name){const r={id:this.uid(),name,cards:[]};t.rooms.push(r);this._activeRoomByTab={...(this._activeRoomByTab||{}),[t.id]:r.id};change();}};
    this.bindBatch(root,t,change);
    root.querySelectorAll('[data-room-action]').forEach(b=>b.onclick=()=>{const r=t.rooms.find(x=>x.id===b.closest('[data-room]').dataset.room),a=b.dataset.roomAction;if(a==='rename'){const name=ask(this.t("Raum umbenennen","Rename room"),r.name);if(name){r.name=name;change();}}else if(a==='duplicate'){const copy=JSON.parse(JSON.stringify(r));copy.id=this.uid();copy.name=r.name+this.t(" (Kopie)"," (Copy)");copy.cards=(copy.cards||[]).map(c=>{c.id=this.uid();return c;});t.rooms.splice(t.rooms.indexOf(r)+1,0,copy);this._activeRoomByTab={...(this._activeRoomByTab||{}),[t.id]:copy.id};change();}else if(a==='transfer'){this.transferRoomDialog(t,r,change);}else if(a==='remove'){if(confirm(this.t(`Raum „${r.name}“ entfernen?`,`Remove room “${r.name}”?`))){t.rooms=t.rooms.filter(x=>x!==r);if(this._activeRoomByTab?.[t.id]===r.id)this._activeRoomByTab[t.id]=t.rooms[0]?.id;change();}}else if(a==='paste'){this.batchCommit('paste',t,r,t.id,r.id,change);}else if(a==='add-type'){this.openCardTypePicker(r,change);}else if(a==='library'){this.openCardLibrary(r,change);}});
    root.querySelectorAll('.room-sort').forEach(sel=>sel.onchange=()=>{const id=sel.closest('[data-room]').dataset.room;this._roomSort={...(this._roomSort||{}),[id]:sel.value};this.render();});
    root.querySelectorAll('.room-card-item').forEach(el=>{const choose=()=>{const rid=el.closest('[data-room]').dataset.room;this._selectedCards={...(this._selectedCards||{}),[rid]:el.dataset.card};this.render();};el.addEventListener('click',ev=>{if(ev.target.closest('[data-toggle]'))return;choose();});el.addEventListener('keydown',ev=>{if(ev.target===el&&(ev.key==='Enter'||ev.key===' ')){ev.preventDefault();choose();}});});
    root.querySelectorAll('[data-side-action]').forEach(b=>b.onclick=()=>{const room=b.closest('[data-room]'),r=t.rooms.find(x=>x.id===room.dataset.room),c=r.cards.find(x=>x.id===this._selectedCards?.[r.id])||r.cards[0];if(!c)return;const a=b.dataset.sideAction;
      if(a==='design')this.editDesign(c,change);
      else if(a==='custom')this.configureCustomCard(c,change);
      else if(a==='rename'){const title=ask(this.t("Kartentitel","Card title"),c.title);if(title){this.applyCardTitle(c,title);change();}}
      else if(a==='transfer'){this.openCardTransferDialog(t,r,c);}
      else if(a==='save-library'){this.saveCardToLibrary(c);}
      else if(a==='copy'){this._cardClipboard=JSON.parse(JSON.stringify(c));this.render();}
      else if(a==='duplicate'){const copy=JSON.parse(JSON.stringify(c));copy.id=this.uid();delete copy.groupId;copy.title=(c.title||this.t("Karte","Card"))+this.t(" (Kopie)"," (Copy)");delete copy.position;delete copy.deviceLayouts;const size=this.cardPositions(t,this.effectiveCanvas(t),r).find(p=>p.c===c);this.previewCardInsertion(r,copy,()=>{
        this._batchIds=new Set([copy.id]);
        change();
      },size);}else if(a==='remove'){if(confirm(this.t(`Karte „${c.title}“ entfernen?`,`Remove card “${c.title}”?`))){r.cards=r.cards.filter(x=>x!==c);this._selectedCards={...(this._selectedCards||{}),[r.id]:r.cards[0]?.id};change();}}
      else if(a==='left'||a==='right'){const i=r.cards.indexOf(c),j=i+(a==='left'?-1:1);if(j>=0&&j<r.cards.length){r.cards.splice(i,1);r.cards.splice(j,0,c);change();}}
    });
  }
  applyCardTitle(card,title){
    card.title=title;
    // The manager title is metadata; original card configuration is edited separately.
  }
  libraryCardData(card){
    const result=JSON.parse(JSON.stringify(card));
    delete result.id;
    delete result.groupId;
    delete result.position;
    delete result.deviceLayouts;
    return result;
  }
  cardFeedbackAreas(){
    const apply=['apply','Übernehmen','Apply'],cancel=['cancel','Abbrechen','Cancel'],close=['close','Schließen','Close'];
    const library=[['open','Kartenbibliothek öffnen','Open card library'],['save','In Kartenbibliothek speichern','Save to card library'],
      ['name','Kartenvorlage benennen','Name card template'],['update','Vorlage aktualisieren','Update template'],
      ['search','Kartenvorlagen suchen','Search card templates'],['select','Vorlage auswählen oder abwählen','Select or deselect template'],
      ['destination','Zielraum oder Tab wählen','Choose destination room or tab'],['insert','Karte einfügen','Insert card'],
      ['batch','Auswahl einfügen','Insert selection'],['all','Alle einfügen','Insert all'],['rename','Kartenvorlage umbenennen','Rename card template'],
      ['edit','Kartenvorlage bearbeiten','Edit card template'],['delete','Kartenvorlage löschen','Delete card template']];
    const templates=[['templates','Designvorlagen öffnen','Open design templates'],['template','Designvorlage auswählen','Select design template'],
      ['load','Vorlage laden','Load template'],['store','Als Vorlage speichern','Save as template'],['overwrite','Designvorlage überschreiben','Overwrite design template'],
      ['deleteDesign','Designvorlage löschen','Delete design template'],['commit','Vorlagenänderungen übernehmen','Apply template changes']];
    const tools=[['pane','Reiter wechseln','Switch panels'],['keyboard','Reiter mit Tastatur wechseln','Switch panels with keyboard'],
      ['title','Internen Kartennamen ändern','Change internal card name'],['preview','Live-Vorschau ein- oder ausklappen','Expand or collapse live preview'],
      ['refresh','Vorschau aktualisieren','Refresh preview'],['details','Technische Details öffnen','Open technical details'],['copy','Diagnose kopieren','Copy diagnostics'],
      ...templates,['files','Design sichern und importieren öffnen','Open design backup and import'],['export','Design als Datei sichern','Save design to file'],
      ['import','Design importieren','Import design'],['reset','Design zurücksetzen','Reset design'],apply,cancel,['escape','Mit Escape abbrechen','Cancel with Escape']];
    const design=[['original','Home Assistant Standard wählen','Choose Home Assistant default'],['custom','Individuelles Design wählen','Choose custom design'],
      ['trial','Kartenfläche statt Außenrahmen ausprobieren','Try the card surface instead of the outer frame'],
      ['transfer','Fläche mit Card-Mod vorab ansehen','Preview surface with card-mod'],['back','Zurück zum Außenrahmen','Back to outer frame'],
      ['bg','Hintergrundfarbe wählen','Choose background color'],['fg','Schriftfarbe wählen','Choose text color'],['accent','Akzentfarbe wählen','Choose accent color'],
      ['border','Rahmenfarbe ändern','Change border color'],['opacity','Deckkraft regeln','Adjust opacity'],['stroke','Rahmenstärke ändern','Change border width'],
      ['corners','Eckenmodus wählen','Choose corner mode'],['radius','Eckenrundung ändern','Change corner radius'],['shadow','Schatten ändern','Change shadow'],
      ['transparent','Hintergrundtransparenz umschalten','Toggle background transparency'],['transparency','Transparenz ändern','Change transparency'],
      ['font','Schriftgröße ändern','Change font size'],['align','Text ausrichten','Align text'],['showName','Kartennamen ein- oder ausblenden','Show or hide card name'],
      ['showId','Entitäts-ID ein- oder ausblenden','Show or hide entity ID'],['width','Breite in Spalten wählen','Choose width in columns'],['height','Höhe ändern','Change height']];
    const entities=[['entity','Entität auswählen','Select entity'],['multiple','Mehrere Entitäten auswählen','Select multiple entities'],
      ['searchEntity','Entitäten suchen','Search entities'],['domain','Nach Entitätstyp filtern','Filter by entity type'],['removeEntity','Entität abwählen','Deselect entity'],
      ['applyEntities','Entitäten übernehmen','Apply entities'],['cancelEntities','Entitätsauswahl abbrechen','Cancel entity selection']];
    const mod=this.cardModFeedbackActions();
    return [
      ['cards','Karten und Kartenoptionen','Cards and card options',[
        ['expand','Raum aufklappen','Expand room'],['options','Kartenoptionen aufklappen','Expand card options'],['select','Karte auswählen','Select card'],
        ['configure','Karte konfigurieren','Configure card'],['design','Design öffnen','Open design'],['position','Position öffnen','Open position'],
        ['rename','Umbenennen','Rename'],['duplicate','Karte duplizieren','Duplicate card'],['save','In Kartenbibliothek speichern','Save to card library'],
        ['copy','Karte kopieren','Copy card'],['paste','Karte einfügen','Paste card'],['transfer','In anderen Raum oder Tab','Move or copy to another room or tab'],
        ['previous','Zurück','Previous'],['next','Weiter','Next'],['remove','Karte entfernen','Remove card'],['retry','Erneut laden','Retry load']]],
      ['library','Kartenbibliothek','Card library',[
        ['find','Kartentyp suchen','Search card types'],['category','Kategorie filtern','Filter category'],['favorites','Favoriten anzeigen','Show favorites'],
        ['favorite','Als Favorit markieren','Add to favorites'],['unfavorite','Favorit entfernen','Remove from favorites'],['type','Kartentyp auswählen','Select card type'],
        ['native','Home-Assistant-Karte wählen','Choose Home Assistant card'],['approved','Freigegebene Custom Card wählen','Choose approved custom card'],
        ['custom','Eigene Custom Card wählen','Choose custom card'],['horizontal','Horizontale Beschriftung hinzufügen','Add horizontal label'],
        ['vertical','Vertikale Beschriftung hinzufügen','Add vertical label'],['placeholder','Platzhalterkarte hinzufügen','Add placeholder card'],
        ['text','Beschriftung oder Titel eingeben','Enter label or title'],['add','Karte hinzufügen','Add card'],...library,cancel,close]],
      ['templates','Vorlagen','Templates',[
        ['layout','Layout-Vorlagen öffnen','Open layout templates'],['selectLayout','Layout-Vorlage auswählen','Select layout template'],
        ['layoutName','Layout-Vorlage benennen','Name layout template'],['layoutSave','Aktuelles Layout speichern','Save current layout'],
        ['layoutOverwrite','Layout-Vorlage überschreiben','Overwrite layout template'],['layoutApply','Vorlage anwenden','Apply template'],
        ['layoutDelete','Layout-Vorlage löschen','Delete layout template'],...templates,...library,cancel,close]],
      ['card','Karteneditor','Card editor',[
        ['configure','Karte konfigurieren','Configure card'],['shortcuts','Kartentyp und Entitäten aufklappen','Expand card type and entities'],
        ['jump','Kartentyp unter Rotapfel auswählen','Select card type under Rotapfel'],['type','Installierten Kartentyp auswählen','Select installed card type'],
        ['manual','Anderen Kartentyp manuell eingeben','Enter another card type manually'],...entities,
        ['visual','Grafischen Editor öffnen','Open visual editor'],['native','Im HA-Originaleditor bearbeiten','Edit in HA visual editor'],
        ['customEditor','Im Custom-Card-Editor bearbeiten','Edit in custom card editor'],['code','Zu YAML oder JSON wechseln','Switch to YAML or JSON'],
        ['yaml','YAML bearbeiten','Edit YAML'],['json','JSON bearbeiten','Edit JSON'],['paste','Text einfügen','Paste text'],
        ['decode','Dekodierten Text übernehmen','Use decoded text'],['discard','Vorschau verwerfen','Discard preview'],
        ['design','Design bearbeiten','Edit design'],...design,...tools]],
      ['design','Designeditor','Design editor',[...design,...mod,...tools]],
      ['mod','Card-Mod','Card-mod',[...mod,...this.cardModDetailActions(),apply,cancel]]
    ];
  }
  async saveCardToLibrary(card){
    const name=window.prompt(this.t("Name für die Kartenvorlage","Card template name"),card.title||this.t("Meine Karte","My card"));
    if(!name?.trim())return;
    try{
      const response=await this.api('card_library');
      const cards=[...(response.cards||[])];
      const index=cards.findIndex(item=>item.name.trim().toLowerCase()===name.trim().toLowerCase());
      if(index<0)cards.push({id:this.uid(),name:name.trim(),card:this.libraryCardData(card)});
      else{
        const dialog=document.createElement('dialog');
        dialog.className='feedback-dialog';
        dialog.style.width='min(360px,85vw)';
        dialog.innerHTML=`<form method="dialog">
          <p>${this.t('Vorlage aktualisieren?','Update template?')} <strong>${this.esc(cards[index].name)}</strong></p>
          <div class="actions"><button autofocus value="cancel" class="secondary">${this.t('Abbrechen','Cancel')}</button>
          <button value="update">${this.t('Aktualisieren','Update')}</button></div></form>`;
        this.shadowRoot.append(dialog);
        const confirmed=await new Promise(resolve=>{
          dialog.onclose=()=>{dialog.remove();resolve(dialog.returnValue==='update');};
          showRotapfelDialog(dialog);
        });
        if(!confirmed)return;
        cards[index]={...cards[index],card:this.libraryCardData(card)};
      }
      await this.api('save_card_library',{cards});
      window.alert(this.t("Kartenvorlage gespeichert. Sie ist in allen Dashboards verfügbar.","Card template saved. It is available in all dashboards."));
    }catch(err){window.alert(this.t("Kartenbibliothek konnte nicht gespeichert werden: ","Could not save the card library: ")+this.managerErrorText(err));}
  }
  async openCardLibrary(room,change){
    let cards;
    try{cards=(await this.api('card_library')).cards||[];}
    catch(err){window.alert(this.t("Kartenbibliothek konnte nicht geladen werden: ","Could not load the card library: ")+String(err?.message||err));return;}
    this.shadowRoot.querySelector('#rotapfel-card-library-dialog')?.remove();
    const dialog=document.createElement('dialog');
    dialog.id='rotapfel-card-library-dialog';
    dialog.style.cssText='width:min(840px,96vw);max-width:96vw;max-height:88vh;overflow:auto;border:1px solid var(--divider-color,#999);border-radius:14px;padding:20px;box-sizing:border-box;background:var(--card-background-color,#fff);color:var(--primary-text-color,#222);box-shadow:0 12px 50px #0005';
    dialog.innerHTML=`<h2 style="margin:0 0 10px">${this.t("Rotapfel Kartenbibliothek","Rotapfel card library")}</h2>`
      +`<p class="muted">${this.t("Vorlagen durchsuchen, bearbeiten und in einen Zielraum einfügen. Bereits eingefügte Karten bleiben bei Änderungen an Vorlagen unverändert.","Find, edit and insert templates into a room. Template changes leave previously inserted cards unchanged.")}</p>`
      +`<input id="rl-search" type="search" aria-label="${this.t('Kartenvorlagen suchen','Search card templates')}" placeholder="${this.t("Kartenname, Kartentyp oder Entität suchen …","Search by card name, type or entity …")}" style="width:100%;box-sizing:border-box;padding:10px;margin:8px 0 16px">`
      +'<div id="rl-list" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px;max-height:55vh;overflow:auto"></div>'
      +`<div class="actions" style="margin-top:18px"><label>${this.t("Zielraum","Destination room")}<select id="rl-room"></select></label><button type="button" id="rl-batch" disabled>${this.t("Auswahl einfügen","Insert selection")}</button><button type="button" id="rl-close" class="secondary">${this.t("Schließen","Close")}</button></div>`;
    this.shadowRoot.append(dialog);
    dialog.addEventListener('close',()=>dialog.remove(),{once:true});
    dialog.querySelector('#rl-close').onclick=()=>dialog.close();
    const list=dialog.querySelector('#rl-list'),search=dialog.querySelector('#rl-search');
    const selected=new Set();
    const targets=this.layout.flatMap(tab=>{
      const direct=tab.id+'-direct';
      const scopes=tab.rooms.some(r=>r.id===direct)?tab.rooms:[room.id===direct?room:this.transferDestination(tab,direct),...tab.rooms];
      return scopes.map(target=>({tab,target}));
    });
    const targetSelect=dialog.querySelector('#rl-room');
    targetSelect.replaceChildren(...targets.map(({tab,target},index)=>new Option(tab.name+' / '+target.name,index,false,target===room)));
    const batch=dialog.querySelector('#rl-batch');
    const updateSelection=()=>{
      const count=cards.filter(item=>selected.has(item.id)).length;
      batch.disabled=!count;
      batch.textContent=count?`${this.t("Auswahl einfügen","Insert selection")} (${count})`:this.t("Auswahl einfügen","Insert selection");
    };
    const canInsert=card=>card.type==='label'||card.type==='placeholder'||(card.type==='custom'&&
      (card.variant==='ha-native'?!!card.custom_config?.type:this.isSelectableCustomType(card.custom_config?.type)));
    const insert=(items)=>{
      if(!items.length||items.some(item=>!canInsert(item.card)))return;
      const destination=targets[Number(targetSelect.value)];
      if(!destination)return;
      const copies=items.map(item=>{
        const card=this.libraryCardData(item.card);
        card.id=this.uid();
        this.applyCardTitle(card,item.name);
        return card;
      });
      const complete=()=>{
        this.tabId=destination.tab.id;
        this._activeRoomByTab={...this._activeRoomByTab,[destination.tab.id]:destination.target.id};
        dialog.close();
        change();
      };
      const {tab,target}=destination;
      // The placement planner needs a scope. Detach an empty provisional scope on every exit.
      const provisional=!tab.rooms.includes(target);
      if(provisional)tab.rooms.unshift(target);
      const cleanup=()=>{
        if(provisional&&!target.cards.length)tab.rooms=tab.rooms.filter(r=>r!==target);
      };
      const preview=copies.length===1?this.previewCardInsertion(target,copies[0],complete):this.previewBatchInsertion(target,copies,complete);
      preview.then(dlg=>{
        if(dlg?.open)dlg.addEventListener('close',cleanup,{once:true});
        else cleanup();
      },err=>{cleanup();this.reportInsertionSpace();});

    };
    batch.onclick=()=>insert(cards.filter(item=>selected.has(item.id)));
    const describe=card=>{
      const cfg=card.custom_config||{};
      const entity=cfg.entity||card.entity_id||cfg.entities?.[0]?.entity||cfg.entities?.[0]||'';
      const type=cfg.type||card.variant||card.type||this.t("Karte","Card");
      return {entity:String(entity),type:String(type)};
    };
    const persist=async(next)=>{
      await this.api('save_card_library',{cards:next});
      cards=next;
      draw();
    };
    const draw=()=>{
      const query=search.value.toLocaleLowerCase('de').trim();
      const visible=cards.map((item,index)=>({item,index,...describe(item.card)}))
        .filter(x=>[x.item.name,x.type,x.entity].some(value=>String(value).toLocaleLowerCase('de').includes(query)));
      list.innerHTML=visible.length?visible.map(x=>'<section data-rl-index="'+x.index+'" style="border:1px solid var(--divider-color,#9996);border-radius:12px;padding:14px;min-width:0;display:grid;gap:9px">'
        +'<label><input style="width:auto;display:inline" type="checkbox" data-rl-select '+(!canInsert(x.item.card)?'disabled':selected.has(x.item.id)?'checked':'')+'> '+this.esc(x.item.name)+'</label>'
        +'<div class="muted" style="font-size:12px;overflow-wrap:anywhere">'+this.esc(x.type)+'</div>'
        +'<div style="font-size:12px;overflow-wrap:anywhere">'+this.esc(x.entity||this.t("Ohne direkte Entität","No direct entity"))+'</div>'
        +`<div style="display:flex;gap:5px;flex-wrap:wrap"><button type="button" data-rl-action="insert" ${canInsert(x.item.card)?'':'disabled'}>${this.t("Einfügen","Insert")}</button><button type="button" class="secondary" data-rl-action="rename">${this.t("Umbenennen","Rename")}</button><button type="button" class="secondary" data-rl-action="edit">${this.t("Bearbeiten","Edit")}</button><button type="button" class="secondary" data-rl-action="delete">${this.t("Löschen","Delete")}</button></div></section>`).join('')
        :'<p class="muted">'+(cards.length?this.t("Keine passenden Vorlagen.","No matching templates."):this.t("Noch keine Kartenvorlagen gespeichert.","No saved card templates yet."))+'</p>';
      updateSelection();
      list.querySelectorAll('[data-rl-select]').forEach(input=>input.onchange=()=>{
        const item=cards[Number(input.closest('[data-rl-index]').dataset.rlIndex)];
        if(input.checked)selected.add(item.id);
        else selected.delete(item.id);
        updateSelection();
      });
      list.querySelectorAll('[data-rl-action]').forEach(button=>button.onclick=async()=>{
        const index=Number(button.closest('[data-rl-index]').dataset.rlIndex);
        const item=cards[index];if(!item)return;
        const action=button.dataset.rlAction;
        if(action==='insert'){
          insert([item]);
        }else if(action==='rename'){
          const name=window.prompt(this.t("Neuer Name der Kartenvorlage","New card template name"),item.name);
          if(!name?.trim())return;
          if(cards.some((other,i)=>i!==index&&other.name.toLocaleLowerCase('de')===name.trim().toLocaleLowerCase('de'))){window.alert(this.t("Der Name ist bereits vergeben.","This name is already in use."));return;}
          const next=JSON.parse(JSON.stringify(cards));next[index].name=name.trim();
          try{await persist(next);}catch(err){window.alert(this.t("Umbenennen fehlgeschlagen: ","Could not rename: ")+String(err));}
        }else if(action==='delete'){
          if(!window.confirm(this.t(`Kartenvorlage „${item.name}“ wirklich löschen? Bereits eingefügte Karten bleiben bestehen.`,`Delete card template “${item.name}”? Previously inserted cards are preserved.`)))return;
          try{await persist(cards.filter((_entry,i)=>i!==index));}catch(err){window.alert(this.t("Löschen fehlgeschlagen: ","Could not delete: ")+String(err));}
        }else if(action==='edit'){
          const draft=JSON.parse(JSON.stringify(item.card));
          dialog.close();
          const saveDraft=async()=>{
            const next=JSON.parse(JSON.stringify(cards));
            const position=next.findIndex(entry=>entry.id===item.id);
            if(position<0)return;
            next[position].card=this.libraryCardData(draft);
            try{await this.api('save_card_library',{cards:next});}
            catch(err){window.alert(this.t("Vorlage konnte nicht gespeichert werden: ","Could not save the template: ")+String(err));return;}
            this.openCardLibrary(room,change);
          };
          if(draft.type==='custom'||draft.custom_config)this.configureCustomCard(draft,saveDraft);
          else{
            const title=window.prompt(this.t("Kartentitel bearbeiten","Edit card title"),draft.title||item.name);
            if(title===null){this.openCardLibrary(room,change);return;}
            draft.title=title.trim()||draft.title;
            saveDraft();
          }
        }
      });
    };
    search.addEventListener('input',draw);
    draw();showRotapfelDialog(dialog);
  }
  transferCard(sourceRoom,targetRoom,sourceCard,mode){
    const index=sourceRoom.cards?.indexOf(sourceCard)??-1;
    if(index<0||!targetRoom||!['copy','move'].includes(mode)||mode==='move'&&sourceRoom===targetRoom)return null;
    const card=mode==='copy'?JSON.parse(JSON.stringify(sourceCard)):sourceCard;
    if(mode==='copy'){card.id=this.uid();card.title=(card.title||this.t("Karte","Card"))+this.t(" (Kopie)"," (Copy)");}
    delete card.groupId;
    if(mode==='move')sourceRoom.cards.splice(index,1);
    (targetRoom.cards||=[]).push(card);
    return card;
  }
  transferDestination(tab,id){
    return tab?.rooms?.find(r=>r.id===id)||(tab&&id===tab.id+'-direct'?{id,name:this.t('Direkte Tab-Karten','Direct tab cards'),cards:[]}:null);
  }
  openCardTransferDialog(sourceTab,sourceRoom,sourceCard){
    const esc=v=>this.esc(String(v??''));
    const dialog=document.createElement('dialog');
    dialog.style.cssText='border:1px solid var(--divider-color,#999);border-radius:14px;padding:22px;width:min(500px,94vw);max-width:94vw;color:var(--primary-text-color,#222);background:var(--card-background-color,#fff);box-shadow:0 12px 50px #0005';
    dialog.innerHTML=`<form method="dialog" style="display:grid;gap:12px"><h3 style="margin:0">${this.t("Karte verschieben oder kopieren","Move or copy card")}</h3><p style="margin:0">${esc(sourceCard.title||this.t("Karte","Card"))} · ${esc(sourceTab.name)} / ${esc(sourceRoom.name)}</p><label>${this.t("Aktion","Action")}<select id="transfer-mode" style="width:100%;padding:9px"><option value="copy">${this.t("Kopieren (Original behalten)","Copy (keep original)")}</option><option value="move">${this.t("Verschieben (Original entfernen)","Move (remove original)")}</option></select></label><label>${this.t("Ziel-Tab","Destination tab")}<select id="transfer-tab" style="width:100%;padding:9px"></select></label><label>${this.t("Ziel-Raum","Destination room")}<select id="transfer-room" style="width:100%;padding:9px"></select></label><p class="muted" style="margin:0">${this.t("Kartenkonfiguration und Positionen sämtlicher Geräteprofile werden übernommen. Bei Überlagerungen kannst du die Karte anschließend im Positionierungseditor verschieben.","The card configuration and positions for all device profiles are carried over. If cards overlap, move the card in the positioning editor.")}</p><p id="transfer-error" style="color:var(--error-color,#c33);margin:0"></p><div style="display:flex;justify-content:flex-end;gap:8px"><button type="button" id="transfer-cancel" class="secondary">${this.t("Abbrechen","Cancel")}</button><button type="submit" id="transfer-apply">${this.t("Kopieren","Copy")}</button></div></form>`;
    this.shadowRoot.append(dialog);
    const tabSelect=dialog.querySelector('#transfer-tab'),roomSelect=dialog.querySelector('#transfer-room'),mode=dialog.querySelector('#transfer-mode');
    tabSelect.innerHTML=(this.layout||[]).map(t=>`<option value="${esc(t.id)}" ${t.id===sourceTab.id?'selected':''}>${esc(t.name)}</option>`).join('');
    const updateRooms=()=>{const tab=this.layout.find(t=>t.id===tabSelect.value);roomSelect.innerHTML=(tab?.rooms?.some(r=>r.id===tab.id+'-direct')?'':`<option value="${esc(tab?.id+'-direct')}">${this.t('Direkt im Tab','Directly in tab')}</option>`)+(tab?.rooms||[]).map(r=>`<option value="${esc(r.id)}" ${r.id===sourceRoom.id?'selected':''}>${esc(r.name)}</option>`).join('');dialog.querySelector('#transfer-apply').disabled=!roomSelect.options.length;};
    tabSelect.onchange=updateRooms;mode.onchange=()=>dialog.querySelector('#transfer-apply').textContent=mode.value==='copy'?this.t("Kopieren","Copy"):this.t("Verschieben","Move");
    dialog.querySelector('#transfer-cancel').onclick=()=>dialog.close();
    dialog.addEventListener('close',()=>dialog.remove(),{once:true});
    dialog.querySelector('form').onsubmit=ev=>{
      ev.preventDefault();const targetTab=this.layout.find(t=>t.id===tabSelect.value),existingRoom=targetTab?.rooms?.find(r=>r.id===roomSelect.value),targetRoom=this.transferDestination(targetTab,roomSelect.value);
      if(!targetRoom){dialog.querySelector('#transfer-error').textContent=this.t("Bitte einen Zielraum auswählen.","Select a destination room.");return;}
      if(mode.value==='move'&&targetRoom===sourceRoom){dialog.querySelector('#transfer-error').textContent=this.t("Die Karte befindet sich bereits in diesem Raum.","This card is already in that room.");return;}
      const original=sourceCard.position;
      const plan=this.planCardPlacement(targetRoom,sourceCard,original,original,targetTab)||this.planCardPlacement(targetRoom,sourceCard,original,null,targetTab);
      if(!plan||plan.moves.length){dialog.querySelector('#transfer-error').textContent=this.t("Kein freier Platz im Ziel.","No free space at destination.");return;}
      const card=this.transferCard(sourceRoom,targetRoom,sourceCard,mode.value);
      if(card)card.position={...card.position,...plan.position};
      if(!card){dialog.querySelector('#transfer-error').textContent=this.t("Karte konnte nicht übertragen werden.","Card could not be transferred.");return;}
      if(!existingRoom)(targetTab.rooms||=[]).unshift(targetRoom);
      this._selectedCards={...(this._selectedCards||{}),[sourceRoom.id]:mode.value==='move'?sourceRoom.cards[0]?.id:this._selectedCards?.[sourceRoom.id],[targetRoom.id]:card.id};
      this._activeRoomByTab={...(this._activeRoomByTab||{}),[targetTab.id]:targetRoom.id};
      this.tabId=targetTab.id;this.dirty=true;dialog.close();this.render();
    };
    updateRooms();showRotapfelDialog(dialog);
  }
  nativeCardTypes(){
    // Cards exposed by the Home Assistant picker, plus supported built-in
    // dashboard cards that the picker does not list.
    return [
      'alarm-panel','alert','area','button','calendar','clock','conditional','date',
      'discovered-devices','distribution','empty-state','entities','entity','entity-button',
      'entity-filter','gauge','glance','grid','heading','history-graph','home-summary',
      'horizontal-stack','humidifier','iframe','light','logbook','map','markdown','media-control',
      'picture','picture-elements','picture-entity','picture-glance','plant-status','repairs',
      'section','sensor','shopping-list','shortcut','statistic','statistics-graph','thermostat',
      'todo-list','toggle-group','updates','vertical-stack','weather-forecast',
      'energy-carbon-consumed-gauge','energy-compare','energy-date-selection',
      'energy-devices-detail-graph','energy-devices-graph','energy-distribution',
      'energy-gas-graph','energy-grid-balance','energy-grid-neutrality-gauge',
      'energy-sankey','energy-self-sufficiency-gauge','energy-solar-consumed-gauge',
      'energy-solar-graph','energy-sources-table','energy-usage-graph','energy-water-graph',
      'gas-flow-sankey','gas-sankey','power-sankey','power-sources-graph',
      'water-flow-sankey','water-sankey'
    ];
  }
  nativeCardName(type,hass=this._hass){
    return hass?.localize?.('ui.panel.lovelace.editor.card.'+type+'.name')||type;
  }
  async nativeCardEditorHass(){
    // The Rotapfel panel can open before Home Assistant has loaded Lovelace.
    const hass=this._hass;
    try{
      const localize=await hass?.loadFragmentTranslation?.('lovelace');
      if(typeof localize==='function')return {...(this._hass||hass),localize};
    }catch{}
    return this._hass||hass;
  }
  preserveEditorFields(previous,next){
    const isObject=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
    if(!isObject(previous)||!isObject(next))return next;
    return {...previous,...Object.fromEntries(Object.entries(next).map(([key,value])=>[
      key,Object.hasOwn(previous,key)?this.preserveEditorFields(previous[key],value):value
    ]))};
  }
  editorPreviewHass(){
    const hass=this._hass;
    if(!hass)return hass;
    if(this._editorPreviewHassSource===hass)return this._editorPreviewHass;
    // The preview reads live state, but interactive service and API calls
    // must stay in the actual dashboard.
    const readMethods=new Set([
      'localize','formatEntityName','formatEntityState','formatEntityAttributeName',
      'formatEntityAttributeValue','formatEntityStateAttributeValue','formatEntityStateName',
      'formatEntityStateValue','formatEntityAttributeState','formatEntityStateAttributeName',
      'formatEntityAttribute','formatEntityStateWithUnit','formatEntityStateToParts',
      'formatEntityAttributeValueToParts','hassUrl','localizeKey'
    ]);
    const snapshot=Object.fromEntries(Object.entries(hass).filter(([key,value])=>
      !['auth','connection'].includes(key)&&(typeof value!=='function'||readMethods.has(key))
    ));
    for(const name of readMethods)if(typeof hass[name]==='function')snapshot[name]=hass[name].bind(hass);
    const ignore=async()=>undefined;
    const wsReads=new Set(['get_states','history/history_during_period','recorder/statistics_during_period',
      'energy/get_prefs','energy/info','recorder/list_statistic_ids',
      'recorder/get_statistics_metadata','recorder/statistic_during_period',
      'config/entity_registry/list','config/device_registry/list','config/area_registry/list',
      'config/entity_registry/get','config/entity_registry/get_entries','lovelace/resources','get_panels']);
    const subscribeReads=new Set(['calendar/event/subscribe','weather/subscribe_forecast','render_template','subscribe_entities',
      'recorder/statistics_during_period','energy/get_prefs']);
    // Keep connection-based display subscriptions separate from service calls.
    if(hass.connection){
      const conn=hass.connection;
      snapshot.connection={
        connected:conn.connected,
        haVersion:conn.haVersion,
        sendMessagePromise:message=>wsReads.has(message?.type)&&conn.sendMessagePromise
          ?conn.sendMessagePromise(message):ignore(),
        subscribeMessage:(callback,message)=>subscribeReads.has(message?.type)&&conn.subscribeMessage
          ?conn.subscribeMessage(callback,message):Promise.resolve(ignore),
        addEventListener:(...args)=>conn.addEventListener?.(...args),
        removeEventListener:(...args)=>conn.removeEventListener?.(...args)
      };
    }
    const apiRead=/^(?:states(?:\/[a-z0-9_]+\.[a-z0-9_]+)?|history\/period(?:\/[0-9T:.+Z-]+)?|calendars(?:\/calendar\.[a-z0-9_]+)?)(?:\?[^#]*)?$/;
    Object.assign(snapshot,{
      callService:ignore,sendWS:ignore,
      callWS:message=>wsReads.has(message?.type)&&typeof hass.callWS==='function'?hass.callWS(message):ignore(),
      callApi:(method,path)=>method==='GET'&&typeof path==='string'&&apiRead.test(path)&&typeof hass.callApi==='function'
        ?hass.callApi(method,path):ignore()
    });
    this._editorPreviewHassSource=hass;
    this._editorPreviewHass=snapshot;
    return snapshot;
  }
  previewDiagnostic(editor,phase,card,error,stage,host){
    const version=value=>/^\d{1,4}\.\d{1,4}\.\d{1,4}(?:(?:a|b|rc)\d{1,4})?$/.test(value||'')?value:'—';
    const browser=navigator.userAgent.match(/(Edg|Firefox|Chrome)\/([0-9.]+)/)
      ??navigator.userAgent.match(/(Version)\/([0-9.]+).*Safari/);
    const type=card?.custom_config?.type;
    const knownType=typeof type==='string'&&/^[a-z][a-z0-9_-]{0,59}$/.test(type)
      &&this.nativeCardTypes().includes(type)?type:type?.startsWith?.('custom:')?'Custom Card':'—';
    const errorClass=error instanceof RotapfelCardValidationError?'RotapfelCardValidationError':
      ['TypeError','RangeError','SyntaxError','DataCloneError','AbortError'].includes(error?.name)?error.name:'Error';
    const size=element=>{
      if(!element)return '—';
      const box=element.getBoundingClientRect();
      return Math.round(box.width)+' × '+Math.round(box.height)+' CSS-px';
    };
    const text={
      configuration:this.t('Entwurf konnte nicht gelesen werden.','Could not read the draft.'),
      layout:this.t('Vorschaufläche konnte nicht vorbereitet werden.','Could not prepare the preview surface.'),
      mount:this.t('Kartenressource oder Karteninitialisierung fehlgeschlagen.','Card resource or initialization failed.'),
      render:this.t('Karteninhalt konnte nicht dargestellt werden.','Could not render card content.')
    };
    return [
      'Rotapfel '+version(ROTAPFEL_FRONTEND_VERSION)+' · Home Assistant '+version(this._hass?.config?.version),
      (browser?browser[1].replace('Version','Safari')+' '+browser[2]:'—')+' · '+editor,
      this.t('Kartentyp','Card type')+' · '+knownType,
      this.t('Phase','Phase')+' · '+phase+' · '+errorClass+' · '+text[phase],
      'Card Helpers · '+(typeof window.loadCardHelpers==='function'?this.t('verfügbar','available'):this.t('fehlen','missing')),
      this.t('Initialisierung','Initialization')+' · '+(host?this.t('eingehängt','mounted'):this.t('ausstehend','pending')),
      this.t('Rendering','Rendering')+' · '+this.t('fehlgeschlagen','failed'),
      this.t('Vorschaufläche','Preview surface')+' · '+size(stage),
      this.t('Kartenfläche','Card surface')+' · '+size(host)
    ].join('\n');
  }
  addLiveEditorPreview(parent,readDraft,{editor='card'}={}){
    const details=document.createElement('details');
    details.className='editor-card-preview';
    details.open=!window.matchMedia('(max-width:760px)').matches;
    details.innerHTML=`<summary>${this.t("Live-Vorschau","Live preview")}</summary>
      <p class="muted">${this.t("Nur Vorschau. Die Karte kann hier nicht bedient werden.","Preview only. Card controls are inactive.")}</p>
      <div class="editor-card-preview-stage" inert></div><p class="muted" role="status"></p>`;
    parent.prepend(details);
    const stage=details.querySelector('.editor-card-preview-stage'),status=details.lastElementChild;
    let diagnostic,detailsText;
    if(this.feedbackKind()==='checklist'){
      diagnostic=document.createElement('details');
      diagnostic.hidden=true;
      diagnostic.innerHTML=`<summary>${this.t('Technische Details','Technical details')}</summary>
        <textarea readonly rows="8" aria-label="${this.t('Vorschau-Diagnose','Preview diagnostics')}"></textarea>
        <button type="button" class="secondary">${this.t('Diagnose kopieren','Copy diagnostics')}</button>`;
      status.after(diagnostic);
      detailsText=diagnostic.querySelector('textarea');
      diagnostic.querySelector('button').onclick=async()=>{
        try{await navigator.clipboard.writeText(detailsText.value);}
        catch{detailsText.focus();detailsText.select();}
      };
    }
    const previewSession=this._session;
    const showDiagnostic=(phase,draft,error,host)=>{
      if(!diagnostic)return;
      detailsText.value=this.previewDiagnostic(editor,phase,draft,error,stage,host);
      if(this._session===previewSession)this._lastPreviewDiagnostic=detailsText.value;
      diagnostic.hidden=false;
    };
    let timer,generation=0,pending=null,shown=null,fitShown;
    let stageWidth=0;
    const contentResize=new ResizeObserver(()=>fitShown?.());
    const contentRedraw=new MutationObserver(()=>fitShown?.());
    const resize=new ResizeObserver(()=>{
      if(!details.isConnected){resize.disconnect();contentResize.disconnect();contentRedraw.disconnect();return;}
      if(stageWidth===stage.clientWidth)return;
      stageWidth=stage.clientWidth;
      fitShown?.();
    });
    resize.observe(stage);
    const update=()=>{
      const token=++generation;
      clearTimeout(timer);
      pending?.remove();
      pending=null;
      if(!details.open)return;
      timer=setTimeout(async()=>{
        const current=()=>token===generation&&details.isConnected&&details.open;
        if(!current())return;
        let frame,draft,phase='configuration';
        try{
          draft=await readDraft();
          phase='layout';
          if(!draft.id)draft.id=this.uid();
          if(!current())return;
          const tab=this.layout?.find(item=>item.id===this.tabId);
          const profile=this.effectiveCanvas(tab??{});
          const viewport=Number(profile?.width)||1280;
          const design=this.design(draft);
          const configuredWidth=Math.min(viewport,Math.max(76,Number(draft.position?.w)||Math.round(design.width*viewport/4)));
          const previewWidth=()=>Math.min(configuredWidth,Math.max(76,stage.clientWidth||configuredWidth));
          const width=previewWidth();
          const height=Math.max(60,Number(draft.position?.h)||design.height);
          frame=document.createElement('div');
          const surface=document.createElement('div');
          surface.innerHTML=this.renderCanvasTile(draft,{name:''},{x:0,y:0,w:width,h:height});
          surface.className='editor-card-preview-surface';
          Object.assign(surface.style,{width:width+'px',height:height+'px'});
          Object.assign(frame.style,{position:'absolute',visibility:'hidden',inset:'0 auto auto 0'});
          frame.append(surface);
          stage.append(frame);
          pending=frame;
          const slot=frame.querySelector('[data-external-card]');
          if(slot){
            phase='mount';
            slot.setAttribute('data-editor-preview-card','');
            let timeout;
            try{
              await Promise.race([
                this.mountExternalCard(slot,draft,false,{preview:true}),
                new Promise((_,reject)=>{timeout=setTimeout(()=>reject(new RotapfelCardValidationError(
                  this.t('Kartenressource antwortet nicht. Konfiguration und Ressourcen prüfen.','Card resource timed out. Check configuration and resources.'))),8000);})
              ]);
            }finally{clearTimeout(timeout);}
            if(!slot.firstElementChild)throw new RotapfelCardValidationError(
              this.t('Keine Kartenvorschau verfügbar.','Card preview unavailable.'));
            if(!current())return;
          }
          phase='render';
          // Keep the old valid card in place throughout parsing and mounting.
          this.fitCanvasCards(surface,undefined,height);
          contentResize.disconnect();
          contentRedraw.disconnect();
          shown?.remove();
          shown=frame;
          pending=null;
          frame.style.cssText='';
          const host=slot?.firstElementChild;
          let observedSurface;
          if(host)contentResize.observe(host);
          const fit=()=>{
            if(shown!==frame||!frame.isConnected||!details.open)return;
            const visibleWidth=previewWidth();
            const tile=surface.querySelector('.position-tile');
            surface.style.width=visibleWidth+'px';
            if(tile)tile.style.width=visibleWidth+'px';
            this.fitCanvasCards(surface,(_slot,element)=>{
              const next=element===host?undefined:element;
              if(next!==observedSurface){
                if(observedSurface)contentResize.unobserve(observedSurface);
                if(next)contentResize.observe(next);
                observedSurface=next;
              }
              contentRedraw.disconnect();
              if(host)observeRotapfelCardRedraw(contentRedraw,host,element);
            },height);
            const contentHeight=tile?.offsetHeight||height;
            const maxHeight=editor==='design'&&window.innerWidth<=760?Math.max(90,window.innerHeight*0.34-110):Infinity;
            const scale=Math.min(1,(stage.clientWidth||visibleWidth)/visibleWidth,maxHeight/contentHeight);
            surface.style.transform=`scale(${scale})`;
            surface.style.height=contentHeight+'px';
            frame.style.height=Math.ceil(contentHeight*scale)+'px';
          };
          fitShown=fit;
          fit();
          requestAnimationFrame(()=>requestAnimationFrame(fit));
          if(slot?.firstElementChild?.updateComplete)Promise.resolve(slot.firstElementChild.updateComplete).then(fit,fit);
          status.textContent='';
          if(diagnostic)diagnostic.hidden=true;
          const checkRendered=()=>{
            if(!current()||!host||shown!==frame)return;
            const face=host.shadowRoot||host;
            if(face.querySelector('hui-error-card,hui-warning')||
              (!face.childNodes.length&&!host.getBoundingClientRect().height)){
              status.textContent=this.t('Keine sichtbare Vorschau. Entitäten und Kartenressource prüfen.',
                'No visible preview. Check entities and card resource.');
              showDiagnostic('render',draft,null,host);
            }
          };
          setTimeout(checkRendered,1800);
        }catch(error){
          if(frame&&frame!==shown)frame.remove();
          if(pending===frame)pending=null;
          if(current()){
            const detail=phase!=='configuration'&&!(error instanceof RotapfelCardValidationError)
              ?this.t("Karte konnte nicht dargestellt werden. Kartenkonfiguration, Entitäten und Ressourcen prüfen.",
                "Could not render the card. Check its configuration, entities and resources.")
              :this.cardEditorErrorText(error);
            status.textContent=this.t("Vorschau konnte nicht aktualisiert werden: ","Could not update the preview: ")+detail;
            showDiagnostic(phase,draft,error,frame?.querySelector('[data-external-card]')?.firstElementChild);
          }
        }
      },150);
    };
    details.addEventListener('toggle',update);
    update();
    return update;
  }
  async configureNativeCard(card,change,designFirst=false){
    const type=card.custom_config.type;
    const dialog=document.createElement('dialog'),source=document.createElement('div');
    source.innerHTML=`<strong>${this.esc(this.nativeCardName(type))}</strong>
      <button type="button" class="secondary" data-switch hidden></button>
      <div data-editor></div>
      <label>${this.t('Kartenkonfiguration (YAML oder JSON)','Card configuration (YAML or JSON)')}<textarea data-config rows="14" style="display:block;font-family:monospace"></textarea></label>
      <p class="muted" data-status role="status"></p>`;
    const field=source.querySelector('[data-config]');
    const status=source.querySelector('[data-status]');
    const host=source.querySelector('[data-editor]'),toggle=source.querySelector('[data-switch]');
    field.value=JSON.stringify(card.custom_config,null,2);
    const readConfig=async()=>{
      let config;
      try{config=JSON.parse(field.value);}
      catch{config=(await this.api('parse_card_yaml',{yaml:field.value})).config;}
      if(!config||typeof config!=='object'||Array.isArray(config))throw new RotapfelCardValidationError(this.t("Die Konfiguration muss ein Objekt sein.","The configuration must be an object."));
      if(config.type&&config.type!==type)throw new RotapfelCardValidationError(this.t("Der Kartentyp darf sich nicht ändern.","The card type must not change."));
      return {...config,type};
    };
    let userCode=false;
    field.addEventListener('input',()=>{userCode=true;});
    const updatePreview=this.openCardWorkspace(card,change,{overlay:dialog,source,field,readConfig,designFirst});
    try{
      const [helpers,hass]=await Promise.all([
        this.nativeCardHelpers(),
        this.nativeCardEditorHass()
      ]);
      if(!dialog.open)return;
      source.querySelector('strong').textContent=this.nativeCardName(type,hass);
      helpers.createCardElement({type});
      const tag=type.startsWith('custom:')?type.slice(7):'hui-'+type+'-card';
      const cardClass=customElements.get(tag)||await Promise.race([
        customElements.whenDefined(tag),
        new Promise(resolve=>setTimeout(resolve,2000))
      ]);
      if(!dialog.open)return;
      const editor=await cardClass?.getConfigElement?.();
      if(!dialog.open)return;
      if(!designFirst&&!userCode&&Object.keys(card.custom_config).length===1&&cardClass?.getStubConfig){
        const stub=await cardClass.getStubConfig(this._hass,Object.keys(this._hass?.states||{}),[]);
        if(dialog.open&&stub&&!userCode&&field.value===JSON.stringify(card.custom_config,null,2)){field.value=JSON.stringify({...stub,type},null,2);updatePreview();}
      }
      if(!dialog.open)return;
      if(!editor?.setConfig){
        status.textContent=this.t("Kein grafischer Originaleditor verfügbar. YAML/JSON bleibt verfügbar.","No original visual editor available. YAML/JSON remains available.");
        return;
      }
      if(!hass?.localize?.('ui.panel.lovelace.editor.card.generic.entity')){
        status.textContent=this.t("Die Home-Assistant-Beschriftungen konnten nicht geladen werden. Du kannst die Karte über YAML oder JSON konfigurieren.","Home Assistant labels could not be loaded. You can configure the card using YAML or JSON.");
        return;
      }
      editor.hass=hass;
      editor.classList.add('embedded-controls');
      let visualConfig,visualText;
      const code=()=>{
        host.hidden=true;
        field.closest('label').hidden=false;
        toggle.textContent=this.t('Visuell','Visual');
      };
      code();toggle.hidden=false;
      field.addEventListener('input',code);
      editor.addEventListener('config-changed',event=>{
        if(!dialog.open||host.hidden||field.value!==visualText||!event.detail?.config||typeof event.detail.config!=='object'||Array.isArray(event.detail.config))return;
        visualConfig={...this.preserveEditorFields(visualConfig,event.detail.config),type};
        visualText=field.value=JSON.stringify(visualConfig,null,2);
        updatePreview();
      });
      const visual=async(auto=false)=>{
        const text=field.value;
        toggle.disabled=true;
        try{
          if(text!==visualText){
            const config=await readConfig();
            if(!dialog.open||text!==field.value||auto&&(userCode||field.matches(':focus')))return;
            editor.setConfig(structuredClone(config));
            visualConfig=config;visualText=text;
          }
          if(!host.contains(editor))host.append(editor);
          host.hidden=false;field.closest('label').hidden=true;
          toggle.textContent=this.t('Zu YAML / JSON wechseln','Switch to YAML / JSON');
          status.textContent=this.t('Nicht ausgegebene Felder bleiben erhalten. Entferne solche Felder bei Bedarf im YAML/JSON-Editor.','Fields omitted by the visual editor are preserved. Remove those fields in YAML/JSON if needed.');
        }catch(e){code();status.textContent=this.cardEditorErrorText(e);}
        finally{toggle.disabled=false;}
      };
      toggle.onclick=()=>host.hidden?visual():code();
      if(!userCode&&!field.matches(':focus'))await visual(true);
    }catch{
      if(dialog.open)status.textContent=this.t("Diese Karte kann hier über YAML oder JSON konfiguriert werden.","Configure this card with YAML or JSON.");
    }
  }
  async openCardTypePicker(room,change){
    await this.loadCustomCardPolicy();
    const hass=await this.nativeCardEditorHass();
    const overlay=document.createElement('div');overlay.className='card-type-overlay';overlay.classList.add('manager-popup');overlay.style.cssText='position:fixed;inset:0;background:#0009;z-index:9999;display:grid;place-items:center;padding:16px';
    const catalog=[
      ['label-horizontal',this.t("Beschriftung horizontal","Horizontal label"),this.t("Sonstige","Other"),this.t("Leserichtung von links nach rechts.","Reads from left to right.")],
      ['label-vertical',this.t("Beschriftung vertikal","Vertical label"),this.t("Sonstige","Other"),this.t("Leserichtung von unten nach oben.","Reads from bottom to top.")],
      ['placeholder',this.t("Freie Platzhalterkarte","Placeholder card"),this.t("Sonstige","Other"),this.t("Karte ohne Entität.","Card without an entity.")],
      ['custom',this.t("Eigene Custom Card","Custom card"),this.t("Sonstige","Other"),this.t("Eigener Custom-Card-Typ.","Specify your own custom card type.")],
      ...this.nativeCardTypes().map(type=>['ha:'+type,this.nativeCardName(type,hass),'Home Assistant',type])
    ];
    for(const type of this.allowedCustomTypes(this._customCardAllowed||[])){catalog.push(['approved:'+type,type.slice(7),this.t('Freigegebene Custom Cards','Approved custom cards'),type]);}
    const favKey='rotapfel-card-favorites-v1';
    let favorites=[];try{const saved=JSON.parse(localStorage.getItem(favKey)||'[]');if(Array.isArray(saved))favorites=saved.filter(v=>catalog.some(x=>x[0]===v));}catch{}
    const esc=v=>this.esc(v);
    overlay.innerHTML=`<div style="background:var(--card-background-color,#fff);color:var(--primary-text-color,#222);padding:22px;border-radius:14px;width:min(640px,96vw);max-height:90vh;overflow:auto"><h2>${this.t("Kartenbibliothek","Card library")}</h2><p class="muted">${this.t("Vorhandene Kartentypen suchen, filtern und als Favoriten markieren.","Search and filter card types and mark favorites.")}</p><label>${this.t("Suche","Search")}<input id="card-search" type="search" placeholder="${this.t("Name oder Kartentyp","Name or card type")}" autocomplete="off"></label><label>${this.t("Kategorie","Category")}<select id="card-category"><option value="">${this.t("Alle Kategorien","All categories")}</option><option value="Favoriten">${this.t("★ Favoriten","★ Favorites")}</option>${[...new Set(catalog.map(x=>x[2]))].map(v=>`<option value="${esc(v)}">${esc(v)}</option>`).join('')}</select></label><div id="card-catalog" style="display:grid;gap:7px;max-height:42vh;overflow-y:auto;margin:12px 0"></div><p id="type-help" class="muted"></p><div class="actions"><button id="type-add">${this.t("Karte hinzufügen","Add card")}</button><button class="secondary" id="type-cancel">${this.t("Abbrechen","Cancel")}</button></div></div>`;
    this.shadowRoot.appendChild(overlay);
    const search=overlay.querySelector('#card-search'),category=overlay.querySelector('#card-category'),list=overlay.querySelector('#card-catalog'),help=overlay.querySelector('#type-help');
    let selected=catalog[0][0];
    const draw=()=>{
      const q=search.value.toLocaleLowerCase('de').trim(),cat=category.value;
      const visible=catalog.filter(x=>(!cat||(cat==='Favoriten'?favorites.includes(x[0]):x[2]===cat))&&(!q||x.slice(1).join(' ').toLocaleLowerCase('de').includes(q)));
      if(!visible.some(x=>x[0]===selected)&&visible.length)selected=visible[0][0];
      list.innerHTML=visible.length?visible.map(x=>`<div style="display:flex;align-items:stretch;gap:6px"><button type="button" data-card-choice="${esc(x[0])}" class="${selected===x[0]?'':'secondary'}" style="flex:1;text-align:left;white-space:normal;padding:10px"><strong>${esc(x[1])}</strong><br><small>${esc(x[2])} · ${esc(x[3])}</small></button><button type="button" class="secondary" data-card-fav="${esc(x[0])}" aria-label="${favorites.includes(x[0])?this.t("Favorit entfernen","Remove from favorites"):this.t("Als Favorit markieren","Add to favorites")}" title="${this.t("Favorit","Favorite")}" style="min-width:44px">${favorites.includes(x[0])?'★':'☆'}</button></div>`).join(''):`<p class="muted">${this.t("Keine passenden Kartentypen gefunden.","No matching card types.")}</p>`;
      list.querySelectorAll('[data-card-choice]').forEach(btn=>btn.onclick=()=>{selected=btn.dataset.cardChoice;draw();});
      list.querySelectorAll('[data-card-fav]').forEach(btn=>btn.onclick=()=>{const id=btn.dataset.cardFav;favorites=favorites.includes(id)?favorites.filter(x=>x!==id):[...favorites,id];try{localStorage.setItem(favKey,JSON.stringify(favorites));}catch{}draw();});
      help.textContent=visible.length?(catalog.find(x=>x[0]===selected)?.[3]||''):'';
      overlay.querySelector('#type-add').disabled=!visible.length;
    };
    search.oninput=draw;category.onchange=draw;draw();
    overlay.querySelector('#type-cancel').onclick=()=>overlay.remove();
    overlay.querySelector('#type-add').onclick=async()=>{
      const choice=selected;overlay.remove();
      if(choice==='label-horizontal'||choice==='label-vertical'){
        const title=prompt(this.t("Text der Beschriftung","Label text"))?.trim();
        if(!title)return;
        const c={id:this.uid(),type:'label',variant:choice,title,design:{...this.design({}),opacity:0,font_size:18}};
        if(!await this.placeNewCard(room,c))return;
        room.cards.push(c);
        this._selectedCards={...this._selectedCards,[room.id]:c.id};
        change();
        return;
      }
      if(choice==='placeholder'){
        const title=prompt(this.t("Titel der Platzhalterkarte","Placeholder card title"),this.t("Neue Karte","New card"));if(title?.trim()){const c={id:this.uid(),type:'placeholder',title:title.trim().slice(0,80)};if(!await this.placeNewCard(room,c))return;room.cards.push(c);this._selectedCards={...(this._selectedCards||{}),[room.id]:c.id};change();}return;
      }
      if(choice.startsWith('ha:')){
        const type=choice.slice(3);
        const c={id:this.uid(),type:'custom',variant:'ha-native',title:this.nativeCardName(type,hass),custom_config:{type}};
        this.configureNativeCard(c,async()=>{
          if(!await this.placeNewCard(room,c))return;
          room.cards.push(c);
          this._selectedCards={...this._selectedCards,[room.id]:c.id};
          change();
        });
        return;
      }
      if(choice==='custom'||choice.startsWith('approved:')){
        const type=choice.startsWith('approved:')?choice.slice(9):'';
        const c={id:this.uid(),type:'custom',title:type?type.slice(7):this.t("Neue Custom Card","New custom card"),custom_config:type?{type}:undefined};
        this.configureCustomCard(c,async()=>{if(!await this.placeNewCard(room,c))return;room.cards.push(c);this._selectedCards={...(this._selectedCards||{}),[room.id]:c.id};change();});return;
      }
    };
  }
  configureCustomCard(c,change,designFirst=false){
    if(c.variant==='ha-native')return this.configureNativeCard(c,change,designFirst);
    const overlay=document.createElement('dialog');
    const esc=v=>this.esc(v);
    const stored=c.custom_config&&typeof c.custom_config==='object'?c.custom_config:null;
    const initialType=stored?.type||'';
    const catalog=this.allowedCustomTypes([...new Set([...(this._customCardAllowed||[]),...(this._customCardCatalog||[])])]);
    const knownTypes=[...new Set([...catalog,initialType].filter(Boolean))].sort((a,b)=>a.localeCompare(b,'de'));
    const typeOptions=knownTypes.map(type=>`<option value="${esc(type)}">${esc(type.replace(/^custom:/,'').replace(/-/g,' '))}</option>`).join('');
    const initialText=stored?JSON.stringify(stored,null,2):'{}';
    overlay.innerHTML=`<div><label>${this.t("Installierte Custom Cards","Installed custom cards")}<select id="custom-type-select" style="width:100%"><option value="">${this.t("Kartentyp auswählen …","Select card type …")}</option>${typeOptions}<option value="__manual__">${this.t("Anderen Kartentyp manuell eingeben …","Enter another card type …")}</option></select></label><p id="custom-marketplace-status" class="muted" style="font-size:12px;margin:6px 0">${this.t("Kartenabgleich läuft automatisch im Hintergrund.","Card discovery runs in the background.")}</p><label>${this.t("Home-Assistant-Entität","Home Assistant entity")} <button class="secondary" type="button" id="custom-pick-entity">${this.t("Entität auswählen …","Select entity …")}</button> <span id="custom-entity-label" class="muted"></span></label><label>${this.t("Custom-Card-Typ","Custom card type")}<input id="custom-type" value="${esc(initialType)}" placeholder="custom:..."></label><label>${this.t("Konfiguration (YAML oder JSON, mit oder ohne type)","Configuration (YAML or JSON, with or without type)")}<textarea id="custom-config" rows="11" style="width:100%;box-sizing:border-box;font-family:monospace">${esc(initialText)}</textarea></label></div>`;
    const source=overlay.firstElementChild;
    const select=overlay.querySelector('#custom-type-select'),typeInput=overlay.querySelector('#custom-type');
    if(knownTypes.includes(initialType))select.value=initialType;
    else if(initialType)select.value='__manual__';
    const configInput=overlay.querySelector('#custom-config');
    const entityLabel=overlay.querySelector('#custom-entity-label');
    const lockType=()=>{typeInput.readOnly=select.value!=='__manual__'&&select.value!=='';};
    lockType();
    select.onchange=async()=>{
      lockType();
      if(!typeInput.readOnly)return;
      const type=select.value,raw=configInput.value;
      typeInput.value=type;
      closeVisual();
      try{
        let obj;
        try{obj=JSON.parse(raw.trim()||'{}');}catch{obj=(await this.api('parse_card_yaml',{yaml:raw})).config;}
        if(!overlay.open||typeInput.value!==type||configInput.value!==raw)return;
        if(!obj||typeof obj!=='object'||Array.isArray(obj))throw new RotapfelCardValidationError(this.t('Ungültige Konfiguration','Invalid configuration'));
        configInput.value=JSON.stringify({...obj,type},null,2);
        configInput.dispatchEvent(new Event('input',{bubbles:true}));
      }catch(e){editorStatus.textContent=this.cardEditorErrorText(e);}
    };
    const fillTypes=types=>{
      const current=typeInput.value.trim();
      select.innerHTML=`<option value="">${this.t("Kartentyp auswählen …","Select card type …")}</option>`+[...new Set([...types,current].filter(Boolean))].sort((a,b)=>a.localeCompare(b,'de')).map(type=>`<option value="${esc(type)}">${esc(type.replace(/^custom:/,'').replace(/-/g,' '))}</option>`).join('')+`<option value="__manual__">${this.t("Anderen Kartentyp manuell eingeben …","Enter another card type …")}</option>`;
      select.value=typeInput.readOnly&&current&&[...select.options].some(o=>o.value===current)?current:'__manual__';
      lockType();
    };
    const detectType=()=>{
      const source=configInput.value;
      // YAML and JSON are both accepted; read the type scalar without changing
      // the user's input or requiring an asynchronous request on every keystroke.
      let detected='';
      try{const obj=JSON.parse(source);if(obj&&typeof obj.type==='string')detected=obj.type.trim();}catch{
        const match=source.match(/^[ \t]*['"]?type['"]?\s*:\s*['"]?((?:custom:)?[a-z0-9_-]+)['"]?[ \t]*(?:#.*)?$/im)||source.match(/^\s*\{\s*['"]?type['"]?\s*:\s*['"]?((?:custom:)?[a-z0-9_-]+)['"]?\s*[,}]/i);
        if(match)detected=match[1];
      }
      if(!detected)return;
      typeInput.value=detected;
      const option=[...select.options].find(o=>o.value===detected);
      if(option)select.value=detected;
      else{select.value='__manual__';typeInput.readOnly=false;}
    };
    configInput.addEventListener('input',detectType);

    // Observe the browser's normal paste; never replace clipboard text implicitly.
    let pasteVersion=0,pendingPaste=null,pastePreview=null;
    const clearPaste=()=>{
      pasteVersion++;pendingPaste=null;
      pastePreview?.remove();pastePreview=null;
    };
    configInput.addEventListener('paste',event=>{
      clearPaste();
      if(!event.isTrusted||event.defaultPrevented||configInput.selectionStart!==0||configInput.selectionEnd!==configInput.value.length)return;
      const raw=event.clipboardData?.getData('text/plain');
      if(!raw||raw.length>100000||/\s/.test(raw)||!/%20/i.test(raw)||!/%0a/i.test(raw)||
         !/(?:^|%0a)(?:%20)*type(?::|%3a)%20/i.test(raw)||/%(?![0-9a-f]{2})/i.test(raw))return;
      pendingPaste=raw;
    });
    configInput.addEventListener('input',async event=>{
      const raw=pendingPaste;
      clearPaste();
      if(!raw||!event.isTrusted||event.inputType!=='insertFromPaste'||configInput.value!==raw)return;
      const version=pasteVersion;
      const current=()=>version===pasteVersion&&overlay.isConnected&&configInput.value===raw;
      try{
        await this.api('parse_card_yaml',{yaml:raw});
        return;
      }catch(err){
        const status=err?.status_code??err?.status;
        if(!current()||(status!=null&&status!==400))return;
        const diagnostic=this.cardEditorErrorText(err);
        if(diagnostic!=='Die Konfiguration muss ein YAML-Objekt sein'&&diagnostic!=='Configuration must be a YAML object')return;
      }
      let decoded,config;
      try{
        decoded=decodeURIComponent(raw).replace(/\r\n/g,'\n');
        if(!decoded.trim().includes('\n')||/\r|%[0-9a-f]{2}/i.test(decoded))return;
        const result=await this.api('parse_card_yaml',{yaml:decoded});
        config=result?.config;
      }catch{return;}
      if(!current()||!config||typeof config!=='object'||Array.isArray(config)||typeof config.type!=='string')return;
      const type=config.type;
      if(!this.nativeCardTypes().includes(type)&&!/^custom:[a-z0-9_-]+$/i.test(type))return;
      // Only offer a type that the existing input handler will also recognize.
      const match=decoded.match(/^[ \t]*type\s*:\s*['"]?((?:custom:)?[a-z0-9_-]+)['"]?[ \t]*(?:#.*)?$/im);
      if(match?.[1]!==type)return;
      const panel=document.createElement('section'),hint=document.createElement('p');
      hint.setAttribute('role','status');
      hint.append(document.createTextNode(this.t('Prozentkodiertes YAML erkannt. Vorschau der dekodierten Konfiguration:','Percent-encoded YAML detected. Preview of the decoded configuration:')));
      const preview=document.createElement('pre');
      preview.style.cssText='max-height:14em;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere';
      preview.append(document.createTextNode(decoded));
      const accept=document.createElement('button'),discard=document.createElement('button');
      accept.type=discard.type='button';discard.className='secondary';
      accept.append(document.createTextNode(this.t('Dekodierten Text übernehmen','Use decoded text')));
      discard.append(document.createTextNode(this.t('Vorschau verwerfen','Discard preview')));
      accept.onclick=()=>{
        if(!current()||pastePreview!==panel)return;
        clearPaste();
        configInput.value=decoded;
        configInput.dispatchEvent(new Event('input',{bubbles:true}));
        configInput.dispatchEvent(new Event('change',{bubbles:true}));
      };
      discard.onclick=()=>{if(pastePreview===panel)clearPaste();};
      panel.append(hint,preview,accept,discard);
      pastePreview=panel;configInput.closest('label').after(panel);
    });
    const getConfiguredEntity=()=>{
      try{const obj=JSON.parse(configInput.value);if(typeof obj?.entity==='string')return obj.entity;}catch{}
      return configInput.value.match(/^entity:\s*['"]?([a-z_]+\.[a-z0-9_]+)['"]?\s*$/m)?.[1]||'';
    };
    entityLabel.textContent=getConfiguredEntity();
    overlay.querySelector('#custom-pick-entity').onclick=async()=>{
      const type=typeInput.value.trim(),error=overlay.querySelector('#custom-error');
      if(!type){error.textContent=this.t("Bitte zuerst einen Kartentyp auswählen.","Select a card type first.");return;}
      let obj;
      try{const raw=configInput.value.trim();try{obj=raw?JSON.parse(raw):{type};}catch{obj=(await this.api('parse_card_yaml',{yaml:raw})).config;}if(!obj||typeof obj!=='object'||Array.isArray(obj))throw new RotapfelCardValidationError(this.t('Ungültige Konfiguration','Invalid configuration'));}
      catch(err){error.textContent=this.cardEditorErrorText(err);return;}
      if(!overlay.open||!overlay.isConnected)return;
      const multi=Array.isArray(obj.entities);
      const previous=multi?(obj.entities||[]).map(x=>typeof x==='string'?x:x?.entity).filter(Boolean):obj.entity;
      this.pickEntity(previous,selection=>{
        if(multi){
          const old=Array.isArray(obj.entities)?obj.entities:[];
          obj.entities=selection.map(id=>old.find(x=>(typeof x==='string'?x:x?.entity)===id)??(old.some(x=>typeof x==='object')?{entity:id}:id));
          delete obj.entity;
        }else{obj.entity=selection;}
        configInput.value=JSON.stringify(obj,null,2);
        entityLabel.textContent=Array.isArray(selection)?selection.join(', '):selection;detectType();updatePreview();
       },{multiple:multi});
    };
    const multiButton=document.createElement('button');multiButton.type='button';multiButton.className='secondary';multiButton.textContent=this.t('Mehrere Entitäten auswählen','Select multiple entities');
    overlay.querySelector('#custom-pick-entity').after(multiButton);
    multiButton.onclick=async()=>{
      try{const raw=configInput.value.trim();let obj;try{obj=raw?JSON.parse(raw):{type:typeInput.value.trim()};}catch{obj=(await this.api('parse_card_yaml',{yaml:raw})).config;}if(!obj||typeof obj!=='object'||Array.isArray(obj))throw new RotapfelCardValidationError(this.t('Ungültige Konfiguration','Invalid configuration'));
        if(!overlay.open||!overlay.isConnected)return;
        const old=Array.isArray(obj.entities)?obj.entities:[];this.pickEntity(old.map(x=>typeof x==='string'?x:x?.entity).filter(Boolean),ids=>{obj.entities=ids.map(id=>old.find(x=>(typeof x==='string'?x:x?.entity)===id)??(old.some(x=>typeof x==='object')?{entity:id}:id));delete obj.entity;configInput.value=JSON.stringify(obj,null,2);entityLabel.textContent=ids.join(', ');detectType();updatePreview();},{multiple:true});
      }catch(err){overlay.querySelector('#custom-error').textContent=this.cardEditorErrorText(err);}
    };

    detectType();
    const editorPanel=document.createElement('section');
    const editorButton=document.createElement('button');editorButton.type='button';editorButton.className='secondary';
    editorButton.textContent=this.t('Grafischen Editor öffnen','Open visual editor');
    const editorStatus=document.createElement('p');editorStatus.className='muted';editorStatus.setAttribute('role','status');
    const editorHost=document.createElement('div');editorPanel.append(editorButton,editorStatus,editorHost);
    const codeLabel=configInput.closest('label');codeLabel.before(editorPanel);
    let visual=null,visualType='',generation=0;
    const readVisualConfig=async(type)=>{
      const raw=configInput.value.trim();let obj;
      try{obj=raw?JSON.parse(raw):{};}catch{obj=(await this.api('parse_card_yaml',{yaml:raw})).config;}
      if(!obj||typeof obj!=='object'||Array.isArray(obj))throw new RotapfelCardValidationError(this.t('Ungültige Konfiguration','Invalid configuration'));
      if(obj.type&&obj.type!==type)throw new RotapfelCardValidationError(this.t('Kartentyp stimmt nicht überein','Card type mismatch'));
      return {...obj,type};
    };
    const readConfig=async()=>{
      const type=typeInput.value.trim();
      const config=await readVisualConfig(type);
      if(!this.nativeCardTypes().includes(type)&&(!/^custom:[a-z0-9_-]+$/i.test(type)||(type!==initialType&&!this.allowedCustomTypes([type]).length))){
        throw new RotapfelCardValidationError(this.t('Wähle eine freigegebene Custom Card.','Select an approved custom card.'));
      }
      return config;
    };
    const updatePreview=this.openCardWorkspace(c,change,{overlay,source,field:configInput,typeInput,readConfig,designFirst});
    // Keep Rotapfel's optional shortcuts out of the card's original editor.
    const shortcuts=document.createElement('details');
    const heading=document.createElement('summary');
    heading.textContent=this.t('Kartentyp und Entitäten','Card type and entities');
    shortcuts.append(heading,select.closest('label'),source.querySelector('#custom-marketplace-status'),typeInput.closest('label'),entityLabel.closest('label'));
    shortcuts.open=!initialType;
    overlay.querySelector('.card-settings > small').after(shortcuts);
    if(!initialType){
      const jump=document.createElement('button');
      jump.className='secondary';jump.type='button';
      jump.textContent=this.t('Kartentyp unter Rotapfel auswählen','Select card type under Rotapfel');
      jump.onclick=()=>{
        const tabs=overlay.querySelector('.rw-tabs');
        if(!tabs.hidden)tabs.children[1].click();
        shortcuts.open=true;select.focus();
      };
      source.prepend(jump);
    }
    select.addEventListener('change',updatePreview);
    typeInput.addEventListener('input',updatePreview);
    const closeVisual=()=>{generation++;visual=null;visualType='';editorHost.replaceChildren();codeLabel.hidden=false;editorButton.disabled=false;editorButton.textContent=this.t('Grafischen Editor öffnen','Open visual editor');};
    const openVisual=async(auto=false)=>{
      const type=typeInput.value.trim(),native=this.nativeCardTypes().includes(type);
      if(!native&&(!/^custom:[a-z0-9_-]+$/i.test(type)||(type!==initialType&&!this.allowedCustomTypes([type]).length))){
        editorStatus.textContent=this.t('Wähle eine freigegebene Custom Card.','Select an approved custom card.');return;
      }
      const text=configInput.value;
      const token=++generation;editorButton.disabled=true;editorStatus.textContent=this.t('Grafischer Editor wird gesucht …','Looking for visual editor …');
      try{
        const hass=await this.nativeCardEditorHass();
        const tag=native?'hui-'+type+'-card':type.slice(7);
        if(!native){try{await this.ensureGenericCustomResource(tag);}catch{}}
        if(!customElements.get(tag)){try{const helpers=await this.nativeCardHelpers();helpers.createCardElement(await readVisualConfig(type));}catch{}}
        if(!customElements.get(tag))await Promise.race([customElements.whenDefined(tag),new Promise(resolve=>setTimeout(resolve,1800))]);
        const cls=customElements.get(tag);
        if(!cls?.getConfigElement)throw new RotapfelCardValidationError(this.t('Kein grafischer Originaleditor verfügbar. YAML/JSON bleibt verfügbar.','No original visual editor available. YAML/JSON remains available.'));
        const editor=await cls.getConfigElement();
        if(!overlay.isConnected||token!==generation||typeInput.value.trim()!==type)return;
        if(!editor?.setConfig)throw new RotapfelCardValidationError(this.t('Grafischer Editor nicht verfügbar','Visual editor unavailable'));
        let config=await readVisualConfig(type);
        const needsStub=Object.keys(config).length===1;
        if(!designFirst&&needsStub&&cls.getStubConfig){try{const stub=await cls.getStubConfig(hass,Object.keys(hass?.states||{}),[]);if(stub&&typeof stub==='object')config={...stub,type};}catch{}}
        if(!overlay.open||!overlay.isConnected||token!==generation||typeInput.value.trim()!==type)return;
        if(configInput.value!==text||auto&&configInput.matches(':focus')){editorStatus.textContent='';return;}
        editor.hass=hass;editor.setConfig(structuredClone(config));
        if(needsStub&&Object.keys(config).length>1){configInput.value=JSON.stringify(config,null,2);updatePreview();}visual=editor;visualType=type;
        editor.addEventListener('config-changed',event=>{
          if(!overlay.open||visual!==editor||typeInput.value.trim()!==type||!event.detail?.config||typeof event.detail.config!=='object'||Array.isArray(event.detail.config))return;
          config={...this.preserveEditorFields(config,event.detail.config),type};
          configInput.value=JSON.stringify(config,null,2);detectType();entityLabel.textContent=getConfiguredEntity();updatePreview();
        });
        editor.classList.add('embedded-controls');editorHost.replaceChildren(editor);codeLabel.hidden=true;editorStatus.textContent=this.t("Nicht ausgegebene Felder bleiben erhalten und können in YAML/JSON entfernt werden.","Omitted fields are preserved and can be removed in YAML/JSON.");editorButton.textContent=this.t('Zu YAML / JSON wechseln','Switch to YAML / JSON');
      }catch(err){if(token===generation&&overlay.isConnected){closeVisual();editorStatus.textContent=this.cardEditorErrorText(err);}}
      finally{if(token===generation)editorButton.disabled=false;}
    };
    editorButton.onclick=()=>{if(visual){closeVisual();editorStatus.textContent='';}else openVisual();};
    const invalidateVisual=()=>{
      if(visual||editorButton.disabled){closeVisual();editorStatus.textContent='';}
    };
    configInput.addEventListener('input',()=>{invalidateVisual();entityLabel.textContent=getConfiguredEntity();});
    overlay.addEventListener('click',event=>{if(event.target.closest?.('#custom-pick-entity')||event.target===multiButton)invalidateVisual();});
    typeInput.addEventListener('input',()=>{if(typeInput.value.trim()!==visualType)invalidateVisual();});
    if(initialType)openVisual(true);
    // Refresh the catalog without blocking the editor.
    this.refreshCustomCardCatalog().then(types=>{
      if(overlay.isConnected){
        fillTypes(this.allowedCustomTypes([...new Set([...types,...(this._customCardAllowed||[])])]));
        const report=this._marketplaceCardReport;
        overlay.querySelector('#custom-marketplace-status').textContent=report
          ?this.t(`Marketplace: ${report.installed} installierte Dashboard-Erweiterungen, ${report.matched} anhand der Ressourcen zugeordnet. Eine Erweiterung kann mehrere Kartentypen enthalten.`,`Marketplace: ${report.installed} installed dashboard extensions, ${report.matched} matched to resources. An extension can contain multiple card types.`)
          :this.t("Kartentypen automatisch aus Lovelace-Ressourcen und Browserregistrierung erkannt; Marketplace-Abgleich nicht verfügbar.","Card types detected from Lovelace resources and browser registrations. Marketplace lookup is unavailable.");
      }
    });
    detectType();

  }
  // Probe only the mounted card. Card-mod uses "$" to cross a shadow boundary.
  // Parse a detached sheet. Never mount imported CSS or evaluate template expressions.
  cardModDefaults(style){
    const css=typeof style==='string'?style:style?.['.'];
    const values={},custom=new Set();
    if(!css)return {values,custom};
    if(typeof css!=='string'||/\{[{%#]/.test(css)||typeof CSSStyleSheet!=='function'){
      custom.add('CSS');return {values,custom};
    }
    const sheet=new CSSStyleSheet(),resolved=document.createElement('span').style;
    try{sheet.replaceSync(css);}catch{custom.add('CSS');return {values,custom};}
    for(const rule of sheet.cssRules){
      if(rule.selectorText!=='ha-card'){custom.add(rule.selectorText||'CSS');continue;}
      for(const name of rule.style){
        const priority=rule.style.getPropertyPriority(name);
        if(priority||!resolved.getPropertyPriority(name))
          resolved.setProperty(name,rule.style.getPropertyValue(name),priority);
      }
    }
    const hex=channels=>'#'+channels.map(n=>Math.round(n).toString(16).padStart(2,'0')).join('');
    const color=(key,text,alpha)=>{
      if(!text)return;
      const probe=document.createElement('span').style;
      probe.color=text.trim();
      const parts=probe.color.match(/^rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)$/);
      if(!parts||(!alpha&&parts[4])){custom.add(key);return;}
      values[key]=hex(parts.slice(1,4).map(Number));
      if(alpha)values[alpha]=Math.round(100*(1-Number(parts[4]??1)));
    };
    const px=(key,v)=>{
      if(!v)return;
      if(/^-?\d+px$/.test(v))values[key]=parseInt(v,10);
      else custom.add(key);
    };
    if(resolved.backgroundImage&&!['none','initial'].includes(resolved.backgroundImage))custom.add('background');
    color('bg',resolved.backgroundColor,'transparent');
    if(values.bg)values.paint=true;
    for(const [key,name] of [['text','color'],['primary','--primary-text-color'],['secondary','--secondary-text-color'],['border','border-color']])
      color(key,resolved.getPropertyValue(name));
    for(const [key,name] of [['stroke','borderWidth'],['radius','borderRadius'],['font','fontSize'],['margin','margin'],['padding','padding']])
      px(key,resolved[name]);
    if(resolved.borderStyle){
      if(['solid','dotted','dashed','double'].includes(resolved.borderStyle))values.line=resolved.borderStyle;
      else custom.add('border-style');
    }
    const shadow=resolved.boxShadow;
    if(shadow){
      const parts=shadow.match(/^(rgba?\([^)]+\)) (-?\d+px) (-?\d+px) (\d+px)(?: 0px)?$/);
      if(parts){
        color('shadow',parts[1],'shadowAlpha');
        for(const [i,key] of ['dx','dy','blur'].entries())px(key,parts[i+2]);
        values.shadowAlpha=Math.round(255*(1-values.shadowAlpha/100));
        const alpha=parts[1].match(/, ([\d.]+)\)$/);
        if(parts[1].startsWith('rgba')&&alpha)values.shadowAlpha=Math.round(255*Number(alpha[1]));
      }else custom.add('box-shadow');
    }
    return {values,custom};
  }

  // Follow transparent component wrappers, never cross a Lovelace card collection.
  cardModSurface(host){
    const visited=new Set(),found=new Set();
    const walk=(el,depth)=>{
      if(!el||depth>8||visited.has(el))return;
      visited.add(el);
      if(el.localName==='ha-card'){found.add(el);return;}
      if(el!==host&&el.localName.endsWith('-card')&&!el.localName.startsWith('appliance-')&&!el.localName.startsWith('ac-impl-'))return;
      for(const child of [...el.children,...(el.shadowRoot?.children||[])])walk(child,depth+1);
    };
    walk(host,0);
    return found.size===1?[...found][0]:null;
  }

  cardModFeedbackActions(){
    return [
      ['hacs','HACS öffnen','Open HACS'],['install','Card-Mod-Installation öffnen','Open card-mod installation'],['check','Erneut prüfen','Check again'],
      ['paint','Eigenen Hintergrund umschalten','Toggle custom background'],['color','Farbe wählen','Pick color'],['hex','HEX eingeben','Enter HEX'],['rgb','RGB eingeben','Enter RGB'],
      ['alpha','Flächentransparenz regeln','Adjust surface transparency'],['gradient','Farbverlauf umschalten','Toggle gradient'],['end','Zielfarbe ändern','Change end color'],
      ['text','Kartentextfarbe ändern','Change card text color'],['primary','Primärfarbe ändern','Change primary color'],['secondary','Sekundärfarbe ändern','Change secondary color'],
      ['fontSize','Kartenschriftgröße regeln','Adjust card font size'],['condition','Hintergrund bei Bedingung ändern','Change background when matched'],
      ['entity','Bedingungsentität wählen','Choose condition entity'],['comparison','Vergleich auswählen','Choose comparison'],['threshold','Grenzwert eingeben','Enter threshold'],
      ['matched','Trefferfarbe wählen','Choose match color'],['conditionText','Schrift bei Bedingung ändern','Change text when matched'],['matchedText','Schriftfarbe bei Treffer wählen','Choose matched text color'],
      ['conditionIcon','Symbol bei Bedingung ändern','Change icon when matched'],['matchedIcon','Symbolfarbe bei Treffer wählen','Choose matched icon color'],
      ['contrast','Automatischen Schriftkontrast umschalten','Toggle automatic text contrast'],['modBorder','Card-Mod-Rahmenfarbe ändern','Change card-mod border color'],
      ['modStroke','Linienstärke ändern','Change line width'],['line','Linienstil wählen','Choose line style'],['modRadius','Flächenradius ändern','Change surface radius'],
      ['shadowColor','Schattenfarbe ändern','Change shadow color'],['shadowAlpha','Schattendeckkraft ändern','Change shadow opacity'],
      ['dx','Schatten horizontal verschieben','Move shadow horizontally'],['dy','Schatten vertikal verschieben','Move shadow vertically'],
      ['blur','Unschärfe ändern','Change blur'],['padding','Innenabstand ändern','Change padding'],['margin','Außenabstand ändern','Change margin'],['glass','Glasunschärfe ändern','Change glass blur'],
      ['arc','Aktiven Bogen färben','Color active arc'],['track','Skalenhintergrund färben','Color dial track'],['detail','Kartenspezifische Details ändern','Edit card-specific details'],
      ['css','Eigenes CSS bearbeiten','Edit custom CSS'],['default','Einzelwert auf Standard zurücksetzen','Reset individual value to default'],
      ['section','Abschnitt zurücksetzen','Reset section'],['slider','Regler ziehen','Drag slider']
    ];
  }
  cardModDetailActions(){
    const fields=[['size','Größe','Size'],['color','Farbe','Color'],['weight','Schriftstärke','Font weight'],
      ['italic','Kursiv','Italic'],['align','Ausrichtung','Alignment'],['hide','Ausblenden','Hide']];
    return [
      ['heading','Überschrift','Heading'],['room','Raumname','Room name'],['setpoint','Solltemperatur','Target temperature'],
      ['tileLabel','Kachelbeschriftungen','Tile labels'],['tileValue','Kachelwerte','Tile values'],['tileUnit','Kacheleinheiten','Tile units'],
      ['event','Termintitel','Event title'],['forecast','Wettertemperatur','Weather temperature'],['device','Gerätetitel','Device title'],
      ['appliance','Gerätename','Appliance name'],['temperature','Temperatur','Temperature'],['button','Button-Beschriftung','Button label'],
      ['state','Zustand','State'],['icon','Symbol','Icon'],['label','Bezeichnung','Label'],['extra','Zusatzinformationen','Additional information'],
      ['primary','Primärtext','Primary text'],['secondary','Sekundärtext','Secondary text'],['value','Messwert','Reading'],['unit','Einheit','Unit']
    ].flatMap(([key,de,en])=>(key==='icon'?fields.slice(0,2):fields).map(([field,a,b])=>[key+'.'+field,de+' · '+a,en+' · '+b]));
  }
  cardModTargets(host){
    const type=host?.localName,surface=this.cardModSurface(host),root=surface?.getRootNode();
    const targets={};
    const add=(id,name,selector,path='.')=>{
      let roots=[root];
      if(path!=='.')for(const part of path.split('$').map(x=>x.trim()).filter(Boolean)){
        roots=roots.flatMap(r=>[...r.querySelectorAll(part)].map(n=>n.shadowRoot).filter(Boolean));
      }
      if(roots.some(r=>r.querySelector(selector)))targets[id]={name,path,selector};
    };
    if(!surface||!root.host)return targets;
    add('surface',this.t('Kartenfläche','Card surface'),'ha-card');
    add('heading',this.t('Überschrift','Heading'),'.card-header .name');
    if(type==='appliance-card'||type==='appliance-trv-card'){
      add('roomName',this.t('Raumname','Room name'),'.head .title:not(#wstitle):not(#dbtitle)');
      add('setpoint',this.t('Solltemperatur','Target temperature'),'.set > b');
      if(targets.setpoint){
        add('tileLabel',this.t('Kachelbeschriftungen','Tile labels'),'.tile .l .lbl');
        add('tileValue',this.t('Kachelwerte','Tile values'),'.tile > .v');
        add('tileUnit',this.t('Kacheleinheiten','Tile units'),'.tile > .v > small');
      }
    }
    if(type.startsWith('appliance-')){
      // Only label glyphs, never controls, camera images or appliance artwork.
      add('applianceIcons',this.t('Kachelsymbole','Tile icons'),
        '.set ha-icon, .tile .l ha-icon, ha-card .tile .lbl ha-icon[icon]');
      // Several appliances create all optional tiles up front, even when hidden.
      if(targets.applianceIcons&&surface.isConnected&&
          ![...surface.querySelectorAll(targets.applianceIcons.selector)].some(icon=>
            icon.offsetWidth&&icon.offsetHeight&&getComputedStyle(icon).visibility==='visible')){
        delete targets.applianceIcons;
      }
    }
    if(type==='calendar-card-pro')add('eventTitle',this.t('Termintitel','Event title'),'.event-title:not(.empty-day-title)');
    if(type==='ha-forecast-card')add('forecastTemperature',this.t('Wettertemperatur','Weather temperature'),'.header .temperature');
    if(['appliance-wood-stove-card','appliance-video-doorbell-card','appliance-card'].includes(type)){
      add('applianceTitle',this.t('Gerätetitel','Device title'),'.head > :is(#wstitle,#dbtitle)');
      if(targets.applianceTitle&&root.querySelector('.compact .head > #dbtitle')){
        targets.applianceTitle.compactTitle=true;
      }
    }
    if(['appliance-washer-card','appliance-pellet-stove-card','appliance-card'].includes(type))add('washerName',this.t('Gerätename','Appliance name'),'.head .info .name');
    if(type==='hui-thermostat-card'){
      add('temperature',this.t('Temperatur','Temperature'),'.primary-state','ha-state-control-climate-temperature $');
      const dial=root.querySelector('ha-state-control-climate-temperature')?.shadowRoot?.querySelector('ha-control-circular-slider');
      if(dial?.shadowRoot?.querySelector('path.arc-colored')&&dial.shadowRoot.querySelector('path.background')){
        add('dial',this.t('Thermostatskala','Thermostat dial'),'ha-control-circular-slider','ha-state-control-climate-temperature $');
      }
    }
    if(type==='hui-button-card'){
      add('button',this.t('Button-Beschriftung','Button label'),'ha-card > span:not(.state)');
      add('state',this.t('Zustand','State'),'ha-card > span.state');
      add('icon',this.t('Symbol','Icon'),'ha-card > ha-state-icon');
    }
    if(type==='hui-entities-card'){
      const rows=[...root.querySelectorAll('#states .type-entity')];
      const tags=[...new Set(rows.filter(r=>r.shadowRoot?.querySelector('hui-generic-entity-row')).map(r=>r.localName))];
      for(const tag of tags){
        const path=tag+' $ hui-generic-entity-row $';
        add('label-'+tag,this.t('Bezeichnung','Label')+(tags.length>1?' · '+tag:''),'.info',path);
        add('extra-'+tag,this.t('Zusatzinformationen','Additional information'),'.info .secondary',path);
        if(tag==='hui-sensor-entity-row')add('state-'+tag,this.t('Zustand','State'),'.text-content .state',path);
        else add('state-'+tag,this.t('Zustand','State'),'.state',tag+' $');
      }
    }
    if(type.startsWith('mushroom-')){
      add('primary',this.t('Primärtext','Primary text'),'.primary','mushroom-state-info $');
      add('secondary',this.t('Sekundärtext','Secondary text'),'.secondary','mushroom-state-info $');
    }
    if(type==='hui-sensor-card'||type==='hui-entity-card'){
      add('label',this.t('Bezeichnung','Label'),'.header .name');
      add('icon',this.t('Symbol','Icon'),'.header ha-state-icon');
      add('value',this.t('Messwert','Reading'),'.value');
      add('unit',this.t('Einheit','Unit'),'.measurement');
    }
    return targets;
  }

  // Keep the source separate. Rebuild once from the source rather than appending to the last output.
  cardModResult(config,previous,patch){
    const conflict=()=>{throw new RotapfelCardValidationError(this.t(
      'Card-Mod-Konflikt. Die vorhandenen Regeln bleiben erhalten. Prüfe das CSS im Karteneditor.',
      'Card-mod conflict. Existing rules are preserved. Review the CSS in the card editor.'));};
    if(!previous&&!patch)return {config:structuredClone(config)};
    const mod=config.card_mod;
    const current=mod?.style;
    if(previous&&JSON.stringify(current)!==JSON.stringify(previous.output))conflict();
    const base=previous?previous.base:current;
    if(mod!==undefined&&(!mod||typeof mod!=='object'||Array.isArray(mod)))conflict();
    const result=structuredClone(config);
    if(!patch){
      if(!previous)return {config:result};
      if(base===undefined)delete result.card_mod.style;
      else result.card_mod.style=structuredClone(base);
      if(!previous.existed&&!Object.keys(result.card_mod).length)delete result.card_mod;
      return {config:result};
    }
    if(base!==undefined&&typeof base!=='string'&&(!base||typeof base!=='object'||Array.isArray(base)))conflict();
    const rules=typeof base==='string'?{'.':base}:structuredClone(base||{});
    for(const [path,css] of Object.entries(patch)){
      const old=rules[path];
      if(old!==undefined&&(typeof old!=='string'||/\{[%{]|\{#|\/\* Rotapfel/.test(old)))conflict();
      rules[path]=(old?old+'\n':'')+'/* Rotapfel */\n'+css;
    }
    const output=Object.keys(rules).length===1&&typeof base!=='object'&&rules['.']?rules['.']:rules;
    result.card_mod={...mod,style:output};
    return {config:result,source:{base,output,existed:previous?.existed??(mod!==undefined)}};
  }

  mountCardModDesigner(card,overlay,refresh){
    const t=this.t.bind(this),mode=overlay.querySelector('#d-external-mode');
    const choice=overlay.querySelector('#d-design-mode'),transfer=overlay.querySelector('#d-transfer');
    const legacy=()=>mode.value==='wrapper';
    let config=card.custom_config||{};
    const previous=card.design?.modSource;
    const energy=()=>config.type==='custom:energy-cockpit-flow-card';
    const panel=document.createElement('section');
    panel.className='mod-designer';
    transfer.after(overlay.querySelector('#d-layer'),overlay.querySelector('#d-back-wrapper'),panel);
    panel.innerHTML=`<p data-status role="status"></p><div data-install>
      <a href="https://github.com/hacs/integration" target="_blank" rel="noopener">HACS</a> ·
      <a href="https://my.home-assistant.io/redirect/hacs_repository/?owner=thomasloven&repository=lovelace-card-mod&category=plugin" target="_blank" rel="noopener">Card-Mod ↗</a>
      <button type="button" class="secondary" data-check>${t('Erneut prüfen','Check again')}</button></div>
      <div data-controls></div><p data-conflict role="alert"></p>`;
    const controls=panel.querySelector('[data-controls]'),status=panel.querySelector('[data-status]');
    const warn=panel.querySelector('[data-conflict]');
    panel.after(warn);
    let imported=this.cardModDefaults(previous?previous.base:config.card_mod?.style);
    let defaults=imported.values;
    const initial=structuredClone(card.design?.modValues||{});
    let values=structuredClone(initial),targets={},signature='',inspectedMode='',available=false;
    const transferHint=overlay.querySelector('#d-transfer-hint');
    let detection='idle';
    const moduleHint=()=>{
      if(detection==='loading'||detection==='waiting')return t('Card-Mod wird initialisiert.','Card-mod is initializing.');
      if(detection==='missing')return t('Card-Mod ist nicht geladen. Keine passende Dashboard-Ressource gefunden.','Card-mod is unavailable. No matching dashboard resource found.');
      return t('Card-Mod ist nicht geladen oder nicht prüfbar. Prüfe die Ressource und wähle „Erneut prüfen“.','Card-mod is unavailable or could not be verified. Check the resource and select Check again.');
    };
    const transferBlocker=()=>{
      const slot=overlay.querySelector('#d-preview [data-editor-preview-card]');
      const host=slot?.firstElementChild;
      if(config.card_mod||previous)return t('Eigene Regeln oder Vorlagen sind vorhanden.','Existing rules or templates detected.');
      if(Number(overlay.querySelector('#d-border_width').value)!==0)return t('Der Außenrahmen hat eine eigene Linienstärke.','The outer frame has a custom border width.');
      if(overlay.querySelector('#d-shadow').value!=='none')return t('Der Schatten gehört zum Außenrahmen.','The shadow belongs to the outer frame.');
      if(!available)return moduleHint();
      if(slot?.dataset.loading==='1')return t('Die Vorschau lädt noch.','The preview is still loading.');
      if(!targets.surface||energy()||slot?.dataset.mounted!=='1'||
        !['appliance-card','appliance-trv-card','appliance-washer-card','hui-button-card','hui-entities-card','hui-sensor-card','hui-thermostat-card','mushroom-entity-card','calendar-card-pro','ha-forecast-card'].includes(host?.localName))
        return t('Keine eindeutig unterstützte Kartenfläche erkannt.','No supported card surface could be identified.');
      return '';
    };
    transfer.setAttribute('aria-describedby',transferHint.id);
    const describe=()=>{
      const reason=transferBlocker();
      transfer.hidden=!legacy();
      transfer.disabled=!!reason;
      overlay.querySelector('#d-trial').hidden=!legacy()||!available||!!previous||card.design?.external_mode==='wrapper'||!reason;
      transferHint.hidden=!legacy();
      if(!legacy())return;
      const hint=reason?reason+' '+t('Bearbeite die Fläche weiter unter „Äußerer Rahmen & Farben“. Alle Regeln bleiben erhalten.','Keep editing under Outer frame and colors. All rules are preserved.'):
        t('Vorschau für Hintergrund, Deckkraft und gewählte Rundung. Rahmen und Schatten bleiben aus. Erst Übernehmen speichert.','Preview background, opacity and selected radius. Border and shadow stay off. Only Apply saves changes.');
      if(transferHint.textContent!==hint)transferHint.textContent=hint;
    };
    const showError=e=>{warn.textContent=e.message;};
    const color=(key,label,fallback)=>`<label>${label}<input type="color" data-mod="${key}" value="${fallback}"></label>`;
    const check=(key,label)=>`<label><input type="checkbox" data-mod="${key}"> ${label}</label>`;
    const number=(key,label,min,max,value,slider=false)=>`<label>${label}
      ${slider?`<input type="range" min="${min}" max="${max}" value="${value}" data-slider="${key}">`:''}
      <input type="number" min="${min}" max="${max}" value="${value}" data-mod="${key}"></label>`;
    const choices=(key,label,options)=>`<label>${label}<select data-mod="${key}">${Object.entries(options).map(([v,n])=>`<option value="${v}">${n}</option>`).join('')}</select></label>`;
    const reset=(key,title='')=>`<button type="button" class="secondary" data-default="${key}">${this.esc(title||t('Abschnitt','Section'))} ↺ ${t('Standard','Default')}</button>`;
    const fields=()=>[...controls.querySelectorAll('[data-mod]')];
    const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
    const sync=hex=>{
      controls.querySelector('[data-hex]').value=hex.toUpperCase();
      controls.querySelector('[data-mod="bg"]').value=hex;
      rgb(hex).forEach((v,i)=>controls.querySelectorAll('[data-rgb]')[i].value=v);
    };
    const draw=()=>{
      const preset={...defaults,...values};
      controls.innerHTML=`<details open><summary>${t('Kartenfläche','Card surface')}</summary>
        ${check('paint',t('Eigener Hintergrund','Custom background'))}
        ${color('bg',t('Farbe','Color'),'#00897b')}
        <label>HEX<input data-hex pattern="#[a-fA-F0-9]{6}" required maxlength="7"></label>
        <div class="mod-rgb">${['R','G','B'].map(k=>`<label>${k}<input type="number" data-rgb required min="0" max="255"></label>`).join('')}</div>
        ${number('transparent',t('Transparenz (%)','Transparency (%)'),0,100,0,true)}
        ${check('gradient',t('Farbverlauf','Gradient'))}${color('end',t('Zielfarbe','End color'),'#16324a')}${reset('paint',t('Hintergrund','Background'))}
        </details><details><summary>${t('Text der Karte','Card text')}</summary>
        ${color('text',t('Textfarbe','Text color'),'#172b2b')}
        ${color('primary',t('Primärfarbe','Primary color'),'#172b2b')}
        ${color('secondary',t('Sekundärfarbe','Secondary color'),'#68513c')}
        ${number('font',t('Schriftgröße (px)','Font size (px)'),8,96,16,true)}
        </details><details><summary>${t('Zustandsfarbe','State color')}</summary>
        ${check('condition',t('Hintergrund bei Bedingung ändern','Change background when matched'))}
        <label>${t('Entität','Entity')}<input data-mod="entity" list="mod-entities" placeholder="sensor.example"></label>
        <datalist id="mod-entities">${Object.keys(this._hass?.states||{}).map(id=>'<option value="'+this.esc(id)+'"></option>').join('')}</datalist>
        ${choices('comparison',t('Vergleich','Comparison'),{on:t('Ein','On'),off:t('Aus','Off'),gt:'>',lt:'<',ge:'≥',le:'≤',eq:'='})}
        ${number('threshold',t('Grenzwert','Threshold'),-1000000000,1000000000,0)}
        ${color('matched',t('Trefferfarbe','Match color'),'#00897b')}
        ${check('conditionText',t('Schrift bei Bedingung ändern','Change text when matched'))}
        ${color('matchedText',t('Schriftfarbe bei Treffer','Matched text color'),'#ffffff')}
        ${check('conditionIcon',t('Symbol bei Bedingung ändern','Change icon when matched'))}
        ${color('matchedIcon',t('Symbolfarbe bei Treffer','Matched icon color'),'#ffb300')}
        ${check('contrast',t('Automatischer Schriftkontrast','Automatic text contrast'))}
        <p>${t('Kontrast nur bei eindeutiger, deckender Fläche. Bei Durchsicht, Verlauf oder eigener Schriftfarbe bleibt die Schrift erhalten. Manche Karten bestimmen Farben selbst.','Contrast applies to known solid backgrounds only. Transparent surfaces, gradients and explicit text colors retain the text style. Some cards control their own colors.')}</p>
        <p>${t('Sonst bleibt der normale Hintergrund erhalten, auch bei fehlenden oder ungültigen Werten.','Otherwise the normal background remains, including for unavailable or invalid values.')}</p>
        </details><details><summary>${t('Rahmen, Schatten und Abstände','Border, shadow and spacing')}</summary>
        ${color('border',t('Rahmenfarbe','Border color'),'#64748b')}
        ${number('stroke',t('Stärke (px)','Width (px)'),0,24,1)}
        ${choices('line',t('Linie','Line'),{solid:t('Durchgezogen','Solid'),dashed:t('Gestrichelt','Dashed'),dotted:t('Gepunktet','Dotted'),double:t('Doppelt','Double')})}
        ${number('radius',t('Radius (px)','Radius (px)'),0,120,12)}
        ${color('shadow',t('Schattenfarbe','Shadow color'),'#364353')}
        ${number('shadowAlpha',t('Schattendeckkraft (0–255)','Shadow opacity (0–255)'),0,255,255)}
        ${number('dx','X (px)',-60,60,0)}${number('dy','Y (px)',-60,60,3)}${number('blur',t('Unschärfe (px)','Blur (px)'),0,100,10)}
        ${number('padding',t('Innenabstand (px)','Padding (px)'),0,80,0)}${number('margin',t('Außenabstand (px)','Margin (px)'),0,80,0)}
        ${CSS.supports('backdrop-filter','blur(1px)')?number('glass',t('Glasunschärfe bei Transparenz (px)','Glass blur with transparency (px)'),0,40,0):''}
        </details>`;
      for(const [id,target] of Object.entries(targets)){
        if(id==='surface'||id==='applianceIcons')continue;
        const k=id+'/';
        if(id==='dial'){
          controls.insertAdjacentHTML('beforeend',`<details><summary>${this.esc(target.name)}</summary>
            ${color(k+'arc',t('Aktiver Bogen','Active arc'),'#ff6f22')}
            ${color(k+'track',t('Skalenhintergrund','Dial track'),'#bdbdbd')}</details>`);
          continue;
        }
        controls.insertAdjacentHTML('beforeend',`<details><summary>${this.esc(target.name)}</summary>
          ${number(k+'size',t('Größe (px)','Size (px)'),8,96,id==='icon'?32:16,true)}
          ${color(k+'color',t('Farbe','Color'),'#263849')}
          ${id==='icon'?'':choices(k+'weight',t('Schriftstärke','Font weight'),{300:300,400:400,500:500,600:600,700:700,800:800,900:900})
            +check(k+'italic',t('Kursiv','Italic'))
            +choices(k+'align',t('Ausrichtung','Alignment'),{left:t('Links','Left'),center:t('Mittig','Center'),right:t('Rechts','Right')})
            +check(k+'hide',t('Ausblenden','Hide'))}
          ${reset(k,target.name)}</details>`);
      }
      controls.insertAdjacentHTML('beforeend',`<details><summary>${t('Erweitert · Eigenes CSS','Advanced · Custom CSS')}</summary>
       <label>${t('CSS-Eigenschaften für ha-card ohne Selektor oder Klammern','CSS declarations for ha-card without selector or braces')}
       <textarea data-mod="manual" rows="5" placeholder="letter-spacing: 1px;"></textarea></label>${reset('manual','CSS')}</details>`);
      for(const f of fields()){
        const k=f.dataset.mod;
        if(k==='threshold')f.step='any';
        if(Object.hasOwn(preset,k))f[f.type==='checkbox'?'checked':'value']=preset[k];
        if(f.type==='number')f.required=true;
        const slider=controls.querySelector('[data-slider="'+k+'"]');
        if(slider)slider.value=f.value;
        if(k!=='paint'&&k!=='manual'&&k!=='bg'){
          const label=f.closest('label');
          label.insertAdjacentHTML('afterend',reset(k,(f.type==='checkbox'?label.lastChild:label.firstChild).textContent.trim()));
        }
      }
      sync(preset.bg||'#00897b');
      if(config.type?.startsWith('custom:appliance')){
        if(!targets.applianceIcons){
          const toggle=controls.querySelector('[data-mod=conditionIcon]');
          for(const k of ['conditionIcon','matchedIcon']){
            const input=controls.querySelector('[data-mod="'+k+'"]');
            input.disabled=true;
            const reset=controls.querySelector('[data-default="'+k+'"]');
            if(reset)reset.disabled=true;
          }
          const hint=document.createElement('p');
          hint.textContent=t('Kein färbbares Symbol erkannt. Gerätebilder und feste Illustrationen bleiben unverändert.','No colorable icon detected. Device images and fixed illustrations stay unchanged.');
          toggle.closest('label').after(hint);
        }
        if(!targets.applianceTitle&&!targets.roomName&&!targets.washerName){
          const hint=document.createElement('p');
          hint.textContent=t('Kein Gerätetitel erkannt. Prüfe Kopfzeile und Kartenvariante.','No device title detected. Check the header and card variant.');
          controls.append(hint);
        }
      }
      // Keep surface ownership exclusive. A legacy frame can still use supported text and icon targets.
      if(legacy()){
        for(const key of ['paint','border','manual'])controls.querySelector('[data-mod="'+key+'"]').closest('details').hidden=true;
        for(const key of ['condition','matched','contrast']){
          controls.querySelector('[data-mod="'+key+'"]').closest('label').hidden=true;
          controls.querySelector('[data-default="'+key+'"]')?.setAttribute('hidden','');
        }
      }
    };
    const inspect=()=>{
      const host=overlay.querySelector('#d-preview [data-editor-preview-card][data-mounted="1"]')?.firstElementChild;
      const ready=!!customElements.get('card-mod');
      const next=this.cardModTargets(host);
      if(!host&&signature&&available&&ready&&Object.keys(targets).length&&inspectedMode===mode.value){
        describe();status.textContent=t('Vorschau lädt …','Preview loading…');return;
      }
      // Alpha 6 treated a device title on a generic host as a room name.
      // Keep its saved keys for old cards, but label the single control correctly.
      if(next.applianceTitle&&!next.roomName&&Object.keys(values).some(k=>k.startsWith('roomName/'))&&!Object.keys(values).some(k=>k.startsWith('applianceTitle/'))){
        next.roomName=next.applianceTitle;delete next.applianceTitle;
      }
      const key=JSON.stringify([ready,next,mode.value]);
      const surface=this.cardModSurface(host);
      const measured=surface&&getComputedStyle(surface).backgroundColor;
      const uncertain=t('Wirkung unbestätigt. Du kannst Grundwerte ausprobieren und mit Übernehmen speichern.','Effect unconfirmed. Try basic settings and choose Apply to save.');
      if(ready){
        status.textContent=(!host?t('Vorschau lädt …','Preview loading…'):energy()||!surface||!measured||measured==='rgba(0, 0, 0, 0)'?uncertain:
          t('Kartenfläche erkannt. Prüfe die Wirkung in der Vorschau.','Card surface detected. Check the preview for the effect.'))+
          (imported.custom.size?' '+t('Individuell: ','Custom: ')+[...imported.custom].join(', '):'');
      }
      if(key===signature){describe();return;}
      signature=key;inspectedMode=mode.value;available=ready;targets=next;describe();
      panel.querySelector('[data-install]').hidden=ready;
      controls.hidden=!ready;
      if(!ready)status.textContent=moduleHint();
      if(ready){
        const open=[...controls.querySelectorAll('details[open]')].map(d=>d.querySelector('summary').textContent);
        const all=[...controls.querySelectorAll('input,select,textarea')];
        const active=overlay.getRootNode().activeElement;
        const focus=all.includes(active)?active.dataset.mod:null;
        const scroll=controls.closest('.rw-pane')||controls;
        const offset=scroll.scrollTop;
        const invalid=all.filter(f=>!f.validity.valid).map(f=>[all.indexOf(f),f.value]);
        draw();
        for(const d of controls.querySelectorAll('details'))if(open.includes(d.querySelector('summary').textContent))d.open=true;
        for(const [id,value] of invalid){
          const field=controls.querySelectorAll('input,select,textarea')[id];
          if(field)field.value=value;
        }
        if(focus)fields().find(f=>f.dataset.mod===focus)?.focus({preventScroll:true});
        scroll.scrollTop=offset;
      }
    };
    let beforeTransfer=null;
    const back=overlay.querySelector('#d-back-wrapper');
    const update=()=>{
      choice.value=mode.value==='original'?'original':'individual';
      panel.hidden=choice.value==='original';
      const outer=overlay.querySelector('#d-wrapper-options');
      const inactive=mode.value==='card-mod';
      outer.style.display=panel.hidden?'none':'block';
      outer.disabled=inactive;
      const hint=overlay.querySelector('#d-layer');
      hint.hidden=!inactive;
      hint.textContent=beforeTransfer?t('Vorschau der Kartenfläche. Der Außenrahmen ist inaktiv. Zurück stellt deine Eingaben wieder her.','Card surface preview. The outer frame is inactive. Back restores your inputs.'):
        t('Die Kartenfläche ist aktiv. Die Werte des Außenrahmens werden nicht zusätzlich angewendet.','The card surface is active. Outer frame settings are not applied on top.');
      back.hidden=!inactive||!beforeTransfer;
      describe();
      if(panel.hidden)return;
      if(!customElements.get('card-mod')&&detection==='idle'&&this._hass?.callWS){
        detection='loading';
        this.loadRegisteredCardMod().then(state=>{
          detection=state;
          if(!overlay.isConnected||panel.hidden)return;
          const late=!available&&customElements.get('card-mod');
          signature='';inspect();
          if(late)refresh();
        });
      }
      overlay.querySelector('#d-preview details').open=true;inspect();
    };
    panel.querySelector('[data-check]').onclick=()=>{if(detection!=='loading')detection='idle';signature='';update();refresh();};
    const timer=setInterval(()=>{
      if(!overlay.isConnected){clearInterval(timer);return;}
      if(!panel.hidden){const late=!available&&customElements.get('card-mod');inspect();if(late)refresh();}
    },400);
    mode.addEventListener('change',update);
    let preferred=mode.value==='original'?null:mode.value;
    const route=value=>{
      mode.value=value;
      mode.dispatchEvent(new Event('change',{bubbles:true}));
    };
    choice.onchange=()=>{
      if(choice.value==='original'){
        if(mode.value!=='original')preferred=mode.value;
        route('original');return;
      }
      const host=overlay.querySelector('#d-preview [data-editor-preview-card]')?.firstElementChild;
      const supported=this.cardModSurface(host)&&!energy()&&!card.design?.background_transparent;
      route(preferred||(customElements.get('card-mod')&&(supported||config.card_mod)?'card-mod':'wrapper'));
    };
    overlay.querySelector('#d-trial').onclick=()=>{
      preferred='card-mod';route(preferred);
    };
    transfer.onclick=()=>{
      if(!legacy()||transferBlocker())return;
      const field=key=>overlay.querySelector('#d-'+key);
      beforeTransfer=structuredClone(values);
      const radius=field('radius_mode').value;
      values={...values,paint:true,bg:field('bg').value,
        transparent:field('background_transparent').checked?Number(field('background_transparency').value):100-Number(field('opacity').value)};
      if(radius!=='auto')values.radius=radius==='square'?0:Number(field('radius').value);
      preferred='card-mod';route(preferred);
    };
    back.onclick=()=>{
      if(!beforeTransfer)return;
      values=beforeTransfer;beforeTransfer=null;preferred='wrapper';route(preferred);
      transfer.focus({preventScroll:true});
    };
    overlay.querySelector('#d-wrapper-options').addEventListener('input',describe);
    controls.onclick=e=>{
      const key=e.target.dataset.default;if(!key)return;
      for(const k of Object.keys(values))if(k===key||key.endsWith('/')&&k.startsWith(key)||key==='paint'&&['bg','gradient','end','transparent'].includes(k))delete values[k];
      const open=[...controls.querySelectorAll('details')].map(d=>d.open);
      draw();controls.querySelectorAll('details').forEach((d,i)=>d.open=open[i]);refresh();
    };
    controls.oninput=e=>{
      let f=e.target;
      const key=f.dataset.slider;
      if(key){const slider=f;f=controls.querySelector('[data-mod="'+key+'"]');f.value=slider.value;}
      if(f.matches('[data-hex],[data-rgb]')){
        if(!f.validity.valid)return;
        if(f.hasAttribute('data-rgb')){
          const channels=[...controls.querySelectorAll('[data-rgb]')];
          if(channels.some(item=>!item.validity.valid))return;
          sync('#'+channels.map(item=>Number(item.value).toString(16).padStart(2,'0')).join(''));
        }else sync(f.value);
        f=controls.querySelector('[data-mod="bg"]');
      }
      if(!f.dataset.mod||!f.validity.valid)return;
      const k=f.dataset.mod;
      values[k]=f.type==='checkbox'?f.checked:f.type==='number'?f.valueAsNumber:f.value;
      const slider=controls.querySelector('[data-slider="'+k+'"]');
      if(slider)slider.value=f.value;
      if(k==='bg')sync(f.value);
      if(['bg','transparent','gradient','end'].includes(k))controls.querySelector('[data-mod="paint"]').checked=values.paint=true;
      refresh();
    };
    const patch=()=>{
      if(!available)throw Error(status.textContent);
      const invalid=controls.querySelector(':invalid');
      if(invalid){invalid.closest('details').open=true;invalid.reportValidity();throw Error(t('Prüfe HEX, RGB und Zahlenbereiche.','Check HEX, RGB and numeric ranges.'));}
      const rules={};
      const missing=t('Das Design enthält nicht verfügbare Ziele. Prüfe den Kartentyp oder setze das Design zurück.','Unavailable design targets. Check the card type or reset the design.');
      for(const k of Object.keys(values)){
        const field=fields().find(f=>f.dataset.mod===k);
        if(!field)throw Error(missing);
        const current=field.type==='checkbox'?field.checked:field.type==='number'?field.valueAsNumber:field.value;
        if(current!==values[k])throw Error(missing);
      }
      const v={...defaults,...values},has=(...keys)=>keys.some(k=>Object.hasOwn(values,k));
      const add=(id,props)=>{
        if(!props.length)return;
        const {selector,path}=targets[id]||{selector:'ha-card',path:'.'};
        rules[path]=(rules[path]||'')+selector+' { '+props.join(' !important; ')+' !important; }\n';
      };
      const box=[];
      for(const [key,name] of [['text','color'],['primary','--primary-text-color'],['secondary','--secondary-text-color']])
        if(has(key))box.push(name+': '+v[key]);
      if(has('font'))box.push('font-size: '+v.font+'px');
      if(v.paint&&has('paint','bg','transparent','gradient','end')){
        const rgba=hex=>'rgba('+rgb(hex).join(',')+','+(100-(v.transparent??0))/100+')';
        const start=rgba(v.bg||'#00897b');
        box.push('background: '+(v.gradient?'linear-gradient(135deg,'+start+','+rgba(v.end||'#16324a')+')':start));
      }
      if(has('stroke'))box.push('border-width: '+v.stroke+'px');
      if(has('line')||has('stroke')&&!v.line)box.push('border-style: '+(v.line||'solid'));
      if(has('border'))box.push('border-color: '+v.border);
      if(has('radius'))box.push('border-radius: '+v.radius+'px');
      if(has('shadow','dx','dy','blur','shadowAlpha')&&imported.custom.has('box-shadow'))
        throw Error(t('Individuellen Schatten im CSS bearbeiten.','Edit the custom shadow in CSS.'));
      if(has('shadow','dx','dy','blur','shadowAlpha'))box.push('box-shadow: '+(v.dx??0)+'px '+(v.dy??3)+'px '+(v.blur??10)+'px '+(v.shadow||'#364353')+(v.shadowAlpha??255).toString(16).padStart(2,'0'));
      if(has('glass'))box.push('backdrop-filter: blur('+v.glass+'px)');
      for(const prop of ['padding','margin'])if(has(prop))box.push(prop+': '+v[prop]+'px');
      if(v.manual?.trim()){
        const style=document.createElement('div').style;
        style.cssText=v.manual;
        if(!style.length||/[{}@<>]|url\s*\(|\/\*/i.test(v.manual))throw Error(t('Nur gültige lokale CSS-Eigenschaften ohne URLs verwenden.','Use valid local CSS declarations without URLs.'));
        for(const key of style)box.push(key+': '+style.getPropertyValue(key));
      }
      add('surface',box);
      const explicitText=has('text','primary')||defaults.text||defaults.primary||imported.custom.has('text')||imported.custom.has('primary')||/color\s*:/i.test(v.manual||'');
      const textRules=hex=>'color: '+hex+' !important; --primary-text-color: '+hex+' !important;';
      const auto=v.contrast&&!explicitText;
      const foreground=hex=>{
        const linear=rgb(hex).map(n=>n/255).map(n=>n<=0.04045?n/12.92:((n+0.055)/1.055)**2.4);
        const luminance=linear[0]*0.2126+linear[1]*0.7152+linear[2]*0.0722;
        return luminance>0.1791288?'#000000':'#ffffff';
      };
      if(auto&&v.paint&&v.bg&&!v.gradient&&!v.transparent&&!imported.custom.has('background'))
        rules['.']=(rules['.']||'')+'ha-card { '+textRules(foreground(v.bg))+' }\n';
      if(v.condition||v.conditionText||v.conditionIcon){
        const op=v.comparison||'on',entity=v.entity||'';
        if(!/^[a-z][a-z0-9_]*\.[a-z0-9_]+$/.test(entity))
          throw Error(t('Wähle eine gültige Entität.','Choose a valid entity.'));
        const state="states('"+entity+"')";
        const compare={gt:'>',lt:'<',ge:'>=',le:'<=',eq:'=='};
        const expression=['on','off'].includes(op)?state+" == '"+op+"'":
          'is_number('+state+') and ('+state+' | float(0)) '+compare[op]+' '+Number(v.threshold??0);
        const bg=v.matched||'#00897b',icon=v.matchedIcon||'#ffb300';
        const props=[];
        if(v.condition)props.push('background: '+bg+' !important;');
        if(v.conditionText)props.push(textRules(v.matchedText||'#ffffff'));
        else if(v.condition&&auto)props.push(textRules(foreground(bg)));
        if(v.conditionIcon&&!targets.applianceIcons)props.push('--state-icon-color: '+icon+' !important;');
        const glyph=targets.applianceIcons||targets.icon;
        const iconRule=v.conditionIcon&&glyph?' '+glyph.selector+' { color: '+icon+' !important; }':'';
        rules['.']=(rules['.']||'')+'{% if '+expression+' %}ha-card { '+props.join(' ')+' }'+iconRule+'{% endif %}\n';
      }
      for(const id of Object.keys(targets)){
        const k=id+'/',props=[];
        if(id==='dial'){
          if(has(k+'arc'))props.push('--control-circular-slider-color: '+v[k+'arc']);
          if(has(k+'track'))props.push('--control-circular-slider-background: '+v[k+'track']);
          add(id,props);continue;
        }
        // The TRV tiles set explicit font sizes instead of inheriting from ha-card.
        if(has('font')&&!has(k+'size')&&['tileLabel','tileValue','tileUnit'].includes(id))
          props.push('font-size: '+v.font+'px');
        if(has(k+'size')){
          props.push('font-size: '+v[k+'size']+'px');
          // Compact doorbells otherwise clip a larger font to a fixed 16px line.
          if(targets[id].compactTitle&&v[k+'size']>12)props.push('line-height: 1.3');
          if(id==='icon')for(const key of ['--mdc-icon-size','width','height'])props.push(key+': '+v[k+'size']+'px');
        }
        for(const [field,prop] of [['color','color'],['weight','font-weight'],['align','text-align']])
          if(has(k+field))props.push(prop+': '+v[k+field]);
        if(has(k+'italic'))props.push('font-style: '+(v[k+'italic']?'italic':'normal'));
        if(v[k+'hide'])props.push('display: none');
        add(id,props);
      }
      return Object.keys(rules).length?rules:null;
    };
    const build=(design,source)=>{
      // Always patch the current *unmodified* editor source. Preview output
      // must never become the input of the next patch.
      if(!previous&&JSON.stringify(config.card_mod?.style)!==JSON.stringify(source.card_mod?.style)){
        imported=this.cardModDefaults(source.card_mod?.style);
        defaults=imported.values;
        signature='';
      }
      config=source;
      warn.textContent='';
      const active=mode.value==='card-mod'||legacy()&&(!!previous||Object.keys(values).length>0);
      if(legacy()&&active&&['paint','bg','condition','contrast','manual','stroke','border','line','radius','shadow','shadowAlpha','dx','dy','blur','padding','margin','glass'].some(k=>Object.hasOwn(values,k)))
        throw Error(t('Flächenkonflikt. Die vorhandene Gestaltung bleibt erhalten.','Surface conflict. Existing styling is preserved.'));
      if(active&&available&&controls.querySelector(':invalid'))patch();
      if(active&&card.design?.external_mode===mode.value&&JSON.stringify(values)===JSON.stringify(initial)){
        if(previous&&JSON.stringify(config.card_mod?.style)!==JSON.stringify(previous.output))this.cardModResult(config,previous,null);
        return {...card,custom_config:structuredClone(config),design};
      }
      const result=this.cardModResult(config,previous,active&&Object.keys(values).length?patch():null);
      delete design.modSource;delete design.modValues;
      if(active){
        if(!legacy())design.background_transparent=false;
        if(result.source){
          design.modValues=structuredClone(values);design.modSource=result.source;
        }
      }
      return {...card,custom_config:result.config,design};
    };
    return {update,showError,build,
      reset(){beforeTransfer=null;values={};draw();update();},
      template(){
        if(mode.value==='original'||legacy()&&!Object.keys(values).length)return undefined;
        patch();
        const {manual,entity,condition,comparison,threshold,matched,conditionText,conditionIcon,matchedText,matchedIcon,...visual}=values;
        if(visual.paint){
          visual.bg??=defaults.bg||'#00897b';
          visual.transparent??=defaults.transparent??0;
        }
        return structuredClone(visual);
      },
      load(visual){
        if(!visual){values={};if(targets.surface)draw();return;}
        inspect();
        if(!available)throw Error(status.textContent);
        const old=values;
        values=structuredClone(visual);
        try{draw();patch();}catch(e){values=old;draw();throw e;}
      }
    };
  }

  editDesign(c,change){
    if(c.type==='custom')return this.configureCustomCard(c,change,true);
    return this.openCardWorkspace(c,change,{designFirst:true});
  }

  openCardWorkspace(c,change,{overlay=document.createElement('dialog'),source,field,readConfig,typeInput,designFirst=false}){
    const t=this.t.bind(this),custom=!!typeInput;
    const initialText=field?.value,initialType=c.custom_config?.type;
    const unchanged=()=>field?.value===initialText&&(!custom||typeInput.value.trim()===initialType);
    const original=JSON.parse(JSON.stringify(c.design||{}));
    const originalDisplay=JSON.parse(JSON.stringify(c.display||{}));
    const x=this.design(c),external=!!field;
    const externalMode=c.design?.external_mode||'original';
    overlay.className='card-workspace';
    overlay.setAttribute('aria-labelledby','rw-rw-card-title');
    const num=(v,lo,hi,def)=>Math.min(hi,Math.max(lo,Number.isFinite(Number(v))?Number(v):def));
    const color=(v,def)=>/^#[0-9a-f]{6}$/i.test(v||'')?v:def;
    const selected=(v,expected)=>v===expected?'selected':'';
    const titleMarkup=`<label>${external?t('Name im Layoutmanager','Name in layout manager'):t('Kartentitel','Card title')}<input data-title ${custom?'id="custom-title"':''} maxlength="80" value="${this.esc(c.title??'')}"></label>`;
    const settings=`<div class="card-settings">
      ${external?titleMarkup+`<small class="muted">${t('Nur für die Kartenliste. Der Name auf der Karte bleibt unverändert.','For the card list only. The name on the card stays unchanged.')}</small>`:''}
      ${external?`<div class="design-choice">
        <label>${this.t("Gestaltung","Styling")}<select id="d-design-mode">
          <option value="original">${this.t("Home Assistant Standard","Home Assistant default")}</option>
          <option value="individual">${this.t("Individuelles Design","Custom design")}</option>
        </select></label>
        <input type="hidden" id="d-external-mode" value="${this.esc(externalMode)}">
        <button type="button" class="secondary" id="d-trial" hidden>${this.t("Kartenfläche statt Außenrahmen ausprobieren","Try the card surface instead of the outer frame")}</button>
        <p class="muted" id="d-transfer-hint" hidden></p>
        <button type="button" class="secondary" id="d-transfer" hidden>${this.t("Fläche mit Card-Mod vorab ansehen","Preview surface with card-mod")}</button>
      </div>`:''}
      ${external?`<p class="muted" id="d-layer" hidden></p><button type="button" class="secondary" id="d-back-wrapper" hidden>${this.t('Zurück zum Außenrahmen','Back to outer frame')}</button>`:''}
      <fieldset id="d-wrapper-options" style="border:0;padding:0;margin:0;min-width:0;display:${external&&externalMode!=='wrapper'?'none':'block'}"><details open><summary><strong>${external?this.t("Äußerer Rahmen & Farben","Outer frame and colors"):this.t("Hintergrund & Farben","Background and colors")}</strong></summary>
        ${[['bg',external?this.t("Containerhintergrund","Container background"):this.t("Hintergrund","Background"),x.bg],['fg',this.t("Schrift","Text"),x.fg],['accent',this.t("Akzent","Accent"),x.accent],['border_color',this.t("Rahmenfarbe","Border color"),color(original.border_color,'#64748b')]].map(([key,label,val])=>`<label class="color-row"><span>${label}</span><input type="color" id="d-${key}" value="${val}"><span id="v-${key}">${val}</span></label>`).join('')}
        <label>${this.t("Deckkraft ohne Transparenzschalter","Opacity with transparency off")} <input type="range" id="d-opacity" min="0" max="100" value="${num(original.opacity,0,100,100)}"><span id="v-opacity"></span></label>
      </details>
      <details open><summary><strong>${this.t("Rahmen & Effekte","Border and effects")}</strong></summary>
        <label>${this.t("Rahmenstärke (px)","Border width (px)")}<input type="number" id="d-border_width" min="0" max="12" value="${num(original.border_width,0,12,0)}"></label>
        ${external?`<label>${this.t("Eckenrundung","Corner radius")}<select id="d-radius_mode">
          <option value="auto" ${selected(original.radius_mode||(Object.hasOwn(original,'radius')?'custom':'auto'),'auto')}>${this.t("Automatisch","Automatic")}</option>
          <option value="custom" ${selected(original.radius_mode||(Object.hasOwn(original,'radius')?'custom':'auto'),'custom')}>${this.t("Individuell","Custom")}</option>
          <option value="square" ${selected(original.radius_mode,'square')}>${this.t("Ohne Rundung","Square corners")}</option>
        </select></label>`:''}
        <label>${this.t("Eckenrundung (px)","Corner radius (px)")}<input type="number" id="d-radius" min="0" max="48" value="${num(original.radius,0,48,12)}"></label>
        <label>${this.t("Schatten","Shadow")}<select id="d-shadow"><option value="none" ${selected(original.shadow||'none','none')}>${this.t("Kein Schatten","No shadow")}</option><option value="soft" ${selected(original.shadow,'soft')}>${this.t("Dezent","Subtle")}</option><option value="strong" ${selected(original.shadow,'strong')}>${this.t("Stark","Strong")}</option></select></label>
      </details>
      </fieldset>
      <details open><summary><strong>${this.t("Hintergrundtransparenz","Background transparency")}</strong></summary>
        <label><input id="d-background_transparent" type="checkbox" ${original.background_transparent===true?'checked':''}>${this.t("Hintergrundtransparenz verwenden","Use background transparency")}</label>
        <label>${this.t("Transparenz (%)","Transparency (%)")}<input id="d-background_transparency" type="number" min="0" max="100" step="1" value="${num(original.background_transparency,0,100,0)}"></label>
        ${String(c.custom_config?.type||'').startsWith('custom:')?'<p class="muted">'+this.t("Die Transparenz wirkt auf den Rotapfel-Container bei eigener Farbgestaltung. Den inneren Hintergrund steuert die Custom Card.","Transparency applies to the Rotapfel container when custom colors are enabled. The custom card controls its internal background.")+'</p>':''}
      </details><details style="display:${external?'none':''}"><summary><strong>${this.t("Text & Anzeige","Text and display")}</strong></summary>
        <label>${this.t("Schriftgröße (px)","Font size (px)")}<input type="number" id="d-font_size" min="10" max="32" value="${num(original.font_size,10,32,14)}"></label>
        <label>${this.t("Textausrichtung","Text alignment")}<select id="d-text_align"><option value="left" ${selected(original.text_align||'left','left')}>${this.t("Links","Left")}</option><option value="center" ${selected(original.text_align,'center')}>${this.t("Zentriert","Centered")}</option><option value="right" ${selected(original.text_align,'right')}>${this.t("Rechts","Right")}</option></select></label>
        <label><input id="d-show-name" type="checkbox" style="width:auto" ${c.display?.show_name!==false?'checked':''}> ${this.t("Kartenname anzeigen","Show card name")}</label>
        <label><input id="d-show-id" type="checkbox" style="width:auto" ${c.display?.show_entity_id===true?'checked':''}> ${this.t("Entitäts-ID anzeigen","Show entity ID")}</label>
      </details>
      <details open><summary><strong>${this.t("Größe","Size")}</strong></summary>
        <label>${this.t("Breite (1–4 Spalten)","Width (1–4 columns)")}<select id="d-width">${[1,2,3,4].map(n=>`<option value="${n}" ${n===x.width?'selected':''}>${n} ${this.t("von 4","of 4")}</option>`).join('')}</select></label>
        <label>${this.t("Höhe (px)","Height (px)")}<input id="d-height" type="number" min="76" max="320" value="${num(original.height,76,320,x.height)}"></label>
      </details>
        <button class="secondary" id="d-reset" type="button">${t('Design zurücksetzen','Reset design')}</button>
      </div>`;
    const tools=`<div id="d-preview">
        <details open><summary>${t('Designvorlagen','Design templates')}</summary>
          <label>${this.t("Vorlage","Template")}<select id="d-template"><option value="">${this.t("Vorlage auswählen …","Select template …")}</option></select></label>
          <div class="actions" style="flex-wrap:wrap"><button class="secondary" id="d-template-load" type="button">${this.t("Vorlage laden","Load template")}</button><button class="secondary" id="d-template-save" type="button">${this.t("Als Vorlage speichern","Save as template")}</button><button class="secondary" id="d-template-delete" type="button">${this.t("Vorlage löschen","Delete template")}</button></div>
          <p class="muted">${this.t("Vorlagen und Designdateien enthalten nur Gestaltung und Anzeigeoptionen, kein eigenes CSS oder Bedingungen. Größe, Entität und Position bleiben unverändert.","Templates and design files contain appearance and display settings only, not custom CSS or conditions. Size, entity and position are preserved.")}</p><p id="d-template-status" class="muted" role="status"></p>
        </details>
        <details><summary>${t('Design sichern und importieren','Design backup and import')}</summary>
          <button type="button" class="secondary" id="d-export">${t('Design als Datei sichern','Save design to file')}</button>
          <label>${t('Design importieren','Import design')}<input type="file" accept=".json,application/json" id="d-import"></label>
          <p id="d-file-status" role="status" class="muted"></p>
        </details>
      </div>`;
    overlay.innerHTML=this.renderManagerWindow({key:'rw-card',title:t('Karte konfigurieren','Configure card'),
      panes:[
        {label:external?'Home Assistant':t('Karte','Card'),icon:'M3 11l9-8 9 8v10H3z M9 21v-8h6v8',content:external?'':titleMarkup},
        {label:'Rotapfel',icon:'M3 6h18M3 12h18M3 18h18M7 3v6M16 9v6M9 15v6',content:settings},
        {label:t('Vorschau','Preview'),icon:'M2 12Q12 -3 22 12Q12 27 2 12z M9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0',content:tools}
      ],
      status:`<p role="alert" ${custom?'id="custom-error"':''}></p>`,
      actions:`<button type="button" class="secondary" data-cancel id="${custom&&!designFirst?'custom':'d'}-cancel">${t('Abbrechen','Cancel')}</button>
        <button type="button" class="rw-primary" data-save id="${custom&&!designFirst?'custom':'d'}-save">${t('Übernehmen','Apply')}</button>`
    });
    if(source){source.className='card-source';overlay.querySelector('.rw-pane').append(source);}
    const titleField=overlay.querySelector('[data-title]'),save=overlay.querySelector('[data-save]');
    const cancel=overlay.querySelector('[data-cancel]'),error=overlay.querySelector('.rw-status [role=alert]');
    const el=id=>overlay.querySelector('#d-'+id);
    this.shadowRoot.append(overlay);
    overlay.show();
    const bounds=overlay.querySelector('.rw-bounds');
    const dispose=bindRotapfelWindow(bounds,{index:designFirst?1:0});
    const removed=new MutationObserver(()=>{if(!overlay.isConnected){dispose();removed.disconnect();}});
    removed.observe(this.shadowRoot,{childList:true});
    overlay.addEventListener('close',()=>overlay.remove(),{once:true});
    cancel.onclick=()=>{overlay.close();overlay.remove();};
    let revision=0;
    const active=()=>overlay.open&&overlay.isConnected;

    // A non-modal dialog may initially focus the first pane itself. Respect
    // the design entry point even on browsers that autofocus before binding.
    if(designFirst){
      const tabs=bounds.querySelector('.rw-tabs');
      if(!tabs.hidden)tabs.children[1].click();
      else titleField.focus({preventScroll:true});
    }
    const read=()=>({
      ...original,
      width:Number(el('width').value),height:Math.round(num(el('height').value,76,320,110)),
      ...(external?{external_mode:el('external-mode').value,radius_mode:el('radius_mode').value}:{}),
      background_transparent:el('background_transparent').checked,
      background_transparency:num(el('background_transparency').value,0,100,0),
      bg:el('bg').value,fg:el('fg').value,accent:el('accent').value,
      border_color:el('border_color').value,opacity:num(el('opacity').value,0,100,100),
      border_width:num(el('border_width').value,0,12,0),radius:num(el('radius').value,0,48,12),
      shadow:el('shadow').value,font_size:num(el('font_size').value,10,32,14),text_align:el('text_align').value
    });
    const opened=read();
    const mod=external?this.mountCardModDesigner(c,overlay,()=>preview()):null;
    const draft=config=>{
      const design=read();
      const result=mod?mod.build(design,config):{...c,design,display:{...originalDisplay,show_name:el('show-name').checked,show_entity_id:el('show-id').checked}};
      if(custom&&this.nativeCardTypes().includes(config.type))result.variant='ha-native';
      result.title=titleField.value.trim()||c.title;
      return result;
    };
    const readSource=()=>unchanged()&&initialType?structuredClone(c.custom_config):readConfig?.();
    const updatePreview=this.addLiveEditorPreview(el('preview'),async()=>{
      const token=revision,config=await readSource();
      if(!active()||token!==revision)throw Error();
      return draft(config);
    },{inline:true,editor:designFirst?'design':'card'});
    const previewPane=el('preview').closest('.rw-pane');
    const reveal=new MutationObserver(()=>{
      if(!previewPane.hidden)el('preview').querySelector('.editor-card-preview').open=true;
    });
    reveal.observe(previewPane,{attributes:true,attributeFilter:['hidden']});
    overlay.addEventListener('close',()=>reveal.disconnect(),{once:true});
    const preview=()=>{
      revision++;
      const d=read();
      el('background_transparency').disabled=!d.background_transparent;
      if(external)el('radius').disabled=d.radius_mode!=='custom';
      updatePreview();
      for(const key of ['bg','fg','accent','border_color'])overlay.querySelector('#v-'+key).textContent=el(key).value;
      overlay.querySelector('#v-opacity').textContent=d.opacity+' %';
    };
    mod?.update();

    overlay.querySelectorAll('.card-settings input,.card-settings select,[data-title]').forEach(input=>{input.addEventListener('input',preview);input.addEventListener('change',preview);});
    field?.addEventListener('input',preview);
    el('reset').onclick=()=>{
      mod?.reset();
      const defaults={bg:this.theme==='dark'?'#293241':'#e5e7eb',fg:this.theme==='dark'?'#f4f5f7':'#202124',accent:'#009ac4',border_color:'#64748b',opacity:100,border_width:0,radius:12,shadow:'none',font_size:14,text_align:'left'};
      for(const [key,val] of Object.entries(defaults))if(el(key))el(key).value=val;
      el('background_transparent').checked=false;
      el('background_transparency').value=0;
      if(external&&el('external-mode')){
        el('radius_mode').value='auto';
        el('external-mode').value='original';
        el('external-mode').dispatchEvent(new Event('change',{bubbles:true}));
      }
      preview();
    };
    // Design templates are stored centrally in Home Assistant, not only in this browser.
    // Apply appearance fields only: never overwrite dimensions, placement or identity.
    const visualKeys=['bg','fg','accent','border_color','opacity','border_width','radius','shadow','font_size','text_align',
      'background_transparent','background_transparency',...(external?['radius_mode','external_mode']:[])];
    const templateSelect=el('template'),templateStatus=el('template-status');
    let templates=[],templatesDirty=false;
    el('template-save').disabled=el('template-delete').disabled=true;
    const stageTemplates=(next,index)=>{
      templates=next;templatesDirty=true;revision++;
      populate();templateSelect.value=index;
      setStatus(t('Vorlagenänderungen vorgemerkt. Erst „Übernehmen“ speichert sie.','Template changes pending. Choose Apply to save them.'));
    };
    const appearance=()=>{
      const current=read(),design=Object.fromEntries(visualKeys.map(k=>[k,current[k]]));
      const display={show_name:el('show-name').checked,show_entity_id:el('show-id').checked};
      if(mod)design.modValues=mod.template();
      return {design,display};
    };
    const setStatus=msg=>{templateStatus.textContent=msg;};
    const populate=()=>{const current=templateSelect.value;templateSelect.replaceChildren(new Option(this.t("Vorlage auswählen …","Select template …"),''),...templates.map((t,i)=>new Option(t.name,String(i))));if(templates[Number(current)]&&current!=='')templateSelect.value=current;};
    // Use the authenticated Home Assistant API client already used for dashboards.
    // This avoids accessing undocumented auth internals and prevents silent failures.
    const storeTemplates=async(next)=>{
      const data=await this.api('save_design_templates',{templates:next});
      if(!data||!Array.isArray(data.templates))throw Error(this.t("Ungültige Serverantwort beim Speichern","Invalid server response while saving"));
      templates=data.templates;
      populate();
    };
    const loadTemplates=async()=>{
      try{
        const data=await this.api('design_templates');
        if(!data||!Array.isArray(data.templates))throw Error(this.t("Ungültige Serverantwort","Invalid server response"));
        templates=data.templates;populate();
        el('template-save').disabled=el('template-delete').disabled=false;
        if(templates.length)setStatus(templates.length+this.t(" Designvorlage(n) verfügbar."," design templates available."));
      }catch(err){setStatus(this.t('Vorlagen konnten nicht geladen werden.','Could not load templates.'));}
    };
    loadTemplates();
    el('template-save').onclick=async()=>{
      const name=prompt(this.t("Name der neuen Designvorlage:","New design template name:"));if(name===null)return;
      const clean=name.trim().slice(0,60);if(!clean){setStatus(this.t("Bitte einen Namen angeben.","Enter a name."));return;}
      const existing=templates.findIndex(t=>t.name.toLocaleLowerCase()===clean.toLocaleLowerCase());
      if(existing>=0&&!confirm(this.t(`Vorlage „${clean}“ überschreiben?`,`Overwrite template “${clean}” with the current settings?`)))return;
      if(existing<0&&templates.length>=60){setStatus(t('Maximal 60 Vorlagen.','Maximum of 60 templates.'));return;}
      try{
        const next=[...templates],index=existing>=0?existing:next.length;
        next[index]={name:clean,...appearance()};
        stageTemplates(next,String(index));
      }catch(e){setStatus(this.t('Die Vorlage konnte nicht gespeichert werden.','Could not save the template.'));}
    };
    el('template-load').onclick=()=>{
      const t=templates[Number(templateSelect.value)];if(templateSelect.value===''||!t){setStatus(this.t("Bitte eine Vorlage auswählen.","Select a template."));return;}
      try{applyAppearance(t);setStatus(this.t('Vorlage geladen. Mit „Übernehmen“ auf diese Karte anwenden.','Template loaded. Choose “Apply” to apply it to this card.'));}
      catch(e){setStatus(this.t('Die Vorlage konnte nicht angewendet werden.','Could not apply the template.'));}
    };
    const applyAppearance=t=>{
      if(t.design.external_mode==='card-mod'&&!mod)throw Error(this.t('Nur für Lovelace-Karten.','For Lovelace cards only.'));
      mod?.load(t.design.modValues);
      for(const key of visualKeys){
        const field=el(key==='external_mode'?'external-mode':key);
        if(t.design[key]===undefined||!field)continue;
        if(field.type==='checkbox')field.checked=t.design[key]===true;
        else field.value=t.design[key];
      }
      el('external-mode')?.dispatchEvent(new Event('change',{bubbles:true}));
      el('show-name').checked=t.display?.show_name!==false;
      el('show-id').checked=t.display?.show_entity_id===true;
      preview();
    };
    // The portable file has the same appearance-only boundary as a template.
    // Never pass imported config, source CSS, manual declarations or conditions to a card.
    const fileStatus=el('file-status');
    el('export').onclick=()=>{
      try{
        const payload=JSON.stringify({format:'rotapfel-design',...appearance()},null,2);
        const url=URL.createObjectURL(new Blob([payload],{type:'application/json'}));
        const a=document.createElement('a');
        a.href=url;a.download='rotapfel-design.json';overlay.append(a);
        try{a.click();}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);}
        fileStatus.textContent=t('Design als Datei gesichert.','Design saved to file.');
      }catch(e){fileStatus.textContent=t('Die Designdatei konnte nicht gespeichert werden.','Could not save the design file.');}
    };
    const validateFile=data=>{
      const invalid=()=>{throw Error(t('Ungültige Designdatei.','Invalid design file.'));};
      const object=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
      if(!object(data)||data.format!=='rotapfel-design'||Object.keys(data).length!==3||!object(data.design)||!object(data.display))invalid();
      const {design,display}=data;
      if(Object.keys(display).length!==2||typeof display.show_name!=='boolean'||typeof display.show_entity_id!=='boolean')invalid();
      if(!['bg','fg','accent'].every(k=>/^#[0-9a-f]{6}$/i.test(design[k])))invalid();
      for(const [key,value] of Object.entries(design)){
        if(key==='modValues'){
          if(!mod||!object(value)||!['wrapper','card-mod'].includes(design.external_mode))invalid();
          for(const [name,v] of Object.entries(value)){
            if(!/^(?:paint|bg|transparent|gradient|end|text|primary|secondary|font|contrast|border|stroke|line|radius|shadow|shadowAlpha|dx|dy|blur|padding|margin|glass|[a-zA-Z0-9]+\/(?:arc|track|size|color|weight|italic|align|hide))$/.test(name))invalid();
            if(typeof v!=='boolean'&&!Number.isInteger(v)&&!(typeof v==='string'&&/^(?:#[a-fA-F0-9]{6}|solid|dashed|dotted|double|left|center|right|[3-9]00)$/.test(v)))invalid();
            if(name==='bg'&&(typeof v!=='string'||!/^#[a-fA-F0-9]{6}$/.test(v)))invalid();
          }
          continue;
        }
        if(!visualKeys.includes(key))invalid();
        const control=el(key==='external_mode'?'external-mode':key);
        if(key==='external_mode'){if(!['original','wrapper','card-mod'].includes(value))invalid();}
        else if(control.type==='checkbox'){if(typeof value!=='boolean')invalid();}
        else if(control.type==='color'){if(typeof value!=='string'||!/^#[0-9a-f]{6}$/i.test(value))invalid();}
        else if(control.options){if(![...control.options].some(o=>o.value===value))invalid();}
        else if(!Number.isInteger(value)||value<Number(control.min)||value>Number(control.max))invalid();
      }
      return data;
    };
    el('import').onchange=async event=>{
      const input=event.currentTarget,file=input.files?.[0];
      if(!file)return;
      input.value='';
      const token=++revision;
      try{
        if(file.size>65536)throw Error(t('Designdatei zu groß.','Design file too large.'));
        const text=await file.text();
        if(!active()||save.disabled||token!==revision)return;
        applyAppearance(validateFile(JSON.parse(text)));
        fileStatus.textContent=t('Design importiert. Vorschau prüfen und übernehmen.','Design imported. Review the preview and apply.');
      }catch(e){fileStatus.textContent=file.size>65536?t('Designdatei zu groß.','Design file too large.'):t('Die Designdatei konnte nicht gelesen oder übernommen werden.','Could not read or apply the design file.');}
    };
    el('template-delete').onclick=async()=>{
      const idx=Number(templateSelect.value),t=templates[idx];if(templateSelect.value===''||!t)return;
      if(!confirm(this.t(`Designvorlage „${t.name}“ dauerhaft löschen?`,`Permanently delete design template “${t.name}”?`)))return;
      stageTemplates(templates.filter((_,i)=>i!==idx),'');
    };
    save.onclick=async()=>{
      if(!active()||save.disabled)return;
      save.disabled=true;
      error.textContent='';
      const token=revision;
      let result;
      try{
        if(custom&&!titleField.value.trim()&&(!designFirst||c.title))throw new RotapfelCardValidationError(t('Bitte einen Kartentitel eingeben.','Enter a card title.'));
        let config=readSource();
        if(config instanceof Promise)config=await config;
        if(!active())return;
        if(custom&&(!designFirst||!unchanged())&&!this.nativeCardTypes().includes(config.type)){
          await this.loadCustomCardPolicy();
          if(!this.allowedCustomTypes([config.type]).length)throw new RotapfelCardValidationError(t('Kartentyp ist nicht freigegeben. Bitte im Hauptmanager freigeben.','Card type is not allowed. Enable it in the main manager.'));
        }
        if(!active())return;
        if(token!==revision)throw new RotapfelCardValidationError(t('Entwurf geändert. Bitte erneut übernehmen.','Draft changed. Please apply again.'));
        try{result=draft(config);}catch(e){const failure=new RotapfelCardValidationError(t('Prüfe die Designeinstellungen und versuche es erneut.','Check the design settings and try again.'));mod?.showError(failure);throw failure;}
        // A no-op edit must not fill in defaults, clamp old dimensions or add a design object.
        for(const [key,value] of Object.entries(opened)){
          if(['modSource','modValues'].includes(key))continue;
          if(result.design[key]===value){
            if(Object.hasOwn(original,key))result.design[key]=original[key];
            else delete result.design[key];
          }
        }
        // Imported Lovelace cards may have no design. The first edit must provide
        // all five mandatory fields without normalising untouched existing designs.
        if(JSON.stringify(result.design)!==JSON.stringify(original)){
          for(const key of ['width','height','bg','fg','accent'])result.design[key]??=opened[key];
        }
        if(templatesDirty){
          // Only start the central write after both halves have validated.
          // Once started it cannot be cancelled by closing the local window.
          cancel.disabled=true;
          bounds.querySelector('.rw-body').inert=true;
          await storeTemplates(templates);
          if(!active())return;
        }
      }catch(e){
        error.textContent=this.cardEditorErrorText(e);
        const status=source?.querySelector('[data-status]');
        if(status)status.textContent=error.textContent;
        return;
      }finally{
        if(!result||!cancel.disabled){save.disabled=false;}
        if(cancel.disabled&&error.textContent){
          bounds.querySelector('.rw-body').inert=false;
          cancel.disabled=save.disabled=false;
        }
      }
      // Commit only editor-owned fields, never preview geometry or device overrides.
      if(JSON.stringify(result.design)!==JSON.stringify(original))c.design=result.design;
      if(external){
        c.custom_config=result.custom_config;
        if(result.variant==='ha-native')c.variant=result.variant;
      }else if(el('show-name').checked!==(originalDisplay.show_name!==false)||el('show-id').checked!==(originalDisplay.show_entity_id===true))c.display=result.display;
      if(titleField.value!==String(c.title??''))c.title=result.title;
      overlay.close();overlay.remove();change();
    };
    overlay.addEventListener('cancel',event=>{if(cancel.disabled)event.preventDefault();});
    preview();
    return preview;
  }
  pickEntity(current,callback,{multiple=false}={}){
    const states=this._hass?.states||{};
    const entries=Object.keys(states).sort();
    const allowed=[...new Set(entries.map(id=>id.split('.')[0]))].sort();
    const selected=new Set((Array.isArray(current)?current:[current]).filter(Boolean));
    const overlay=document.createElement('div');
    overlay.classList.add('manager-popup');overlay.style.cssText='position:fixed;inset:0;background:#0009;z-index:9999;display:grid;place-items:center;padding:16px';
    overlay.innerHTML=`<div style="background:var(--card-background-color,#fff);color:var(--primary-text-color,#222);padding:22px;border-radius:14px;width:min(560px,95vw);max-height:85vh;overflow:auto"><h2>${this.t("Home Assistant Entität auswählen","Select a Home Assistant entity")}</h2><label>${this.t("Suche","Search")}<input id="entity-search" placeholder="${this.t("Name oder entity_id","Name or entity ID")}" autocomplete="off"></label><label>${this.t("Entitätstyp","Entity type")}<select id="entity-domain"><option value="">${this.t("Alle Typen","All types")}</option>${allowed.map(x=>`<option>${x}</option>`).join('')}</select></label><label>${this.t("Entität","Entity")}<select id="entity-select" ${multiple?'multiple':''} size="12" style="height:250px"></select></label><div class="actions"><button id="entity-accept">${this.t("Übernehmen","Apply")}</button><button class="secondary" id="entity-cancel">${this.t("Abbrechen","Cancel")}</button></div><p class="muted">${this.t("Es werden nur Entitäten angezeigt, die Home Assistant aktuell an das Frontend liefert.","The list shows entities currently exposed to the frontend by Home Assistant.")}</p></div>`;
    this.shadowRoot.appendChild(overlay);
    const search=overlay.querySelector('#entity-search'),domain=overlay.querySelector('#entity-domain'),select=overlay.querySelector('#entity-select');
    const refresh=()=>{const q=search.value.toLocaleLowerCase(),d=domain.value;const filtered=entries.filter(id=>(!d||id.startsWith(d+'.'))&&(id.toLowerCase().includes(q)||String(states[id]?.attributes?.friendly_name||'').toLowerCase().includes(q))).slice(0,500);select.replaceChildren(...filtered.map(id=>{const o=document.createElement('option');o.value=id;o.textContent=`${states[id]?.attributes?.friendly_name||id} · ${id}`;if(selected.has(id))o.selected=true;return o;}));};
    select.onchange=()=>{if(!multiple)selected.clear();for(const o of select.options){if(o.selected)selected.add(o.value);else selected.delete(o.value);}};
    search.oninput=refresh;domain.onchange=refresh;refresh();
    overlay.querySelector('#entity-cancel').onclick=()=>overlay.remove();
    overlay.querySelector('#entity-accept').onclick=()=>{if(multiple?selected.size:select.value){callback(multiple?[...selected]:select.value);overlay.remove();}};
    overlay.addEventListener('click',ev=>{if(ev.target===overlay)overlay.remove();});search.focus();
  }

}
customElements.define('rotapfel-dashboard-manager',RotapfelDashboardManager);
