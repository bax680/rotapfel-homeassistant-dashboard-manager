// Rotapfel Lovelace renderer — does not modify existing dashboards.

const managedBackgroundPath=/^\/rotapfel_dashboard_manager\/backgrounds\/[a-f0-9]{64}\.(?:png|jpg|webp)$/;

export function styleRotapfelBackground(layer,background){
  layer.style.backgroundPosition=['center','top','right','bottom','left'].includes(background.position)?background.position:'center';
  layer.style.backgroundSize=background.size==='stretch'?'100% 100%':['cover','contain','auto'].includes(background.size)?background.size:'cover';
  layer.style.backgroundRepeat=['repeat','repeat-x','repeat-y'].includes(background.repeat)?background.repeat:'no-repeat';
  layer.style.opacity=rotapfelNumber(background.opacity,0,100,100)/100;
}

export async function loadRotapfelBackground(layer,background,hass,root,saveUrl){
  let path=background?.image;
  if(typeof path!=='string'||!path)return;
  try{
    if(path.startsWith('media-source://')){
      if(!hass)return;
      const resource=await hass.callWS({type:'media_source/resolve_media',media_content_id:path});
      path=resource.url;
    }else if(managedBackgroundPath.test(path)){
      if(!hass)return;
      // A fresh signature on a retry handles expiry between signing and fetching.
      for(let attempt=0;attempt<2;attempt++){
        const signed=await hass.callWS({type:'auth/sign_path',path});
        if(!layer.isConnected||!root?.contains(layer))return;
        const url=new URL(signed.path,location.origin);
        if(url.origin!==location.origin||url.pathname!==path||!url.searchParams.has('authSig'))return;
        const response=await fetch(url,{cache:'no-store',redirect:'error'});
        if(response.ok){
          const image=await response.blob();
          if(!layer.isConnected||!root?.contains(layer))return;
          const objectUrl=URL.createObjectURL(image);
          saveUrl(objectUrl);
          layer.style.backgroundImage='url('+JSON.stringify(objectUrl)+')';
          return;
        }
        if(response.status!==401&&response.status!==403)return;
      }
      return;
    }else if(!/^\/(?:local\/|api\/image\/serve\/)/.test(path))return;
    const url=new URL(path,location.origin);
    if(url.origin!==location.origin||!root?.contains(layer))return;
    layer.style.backgroundImage='url('+JSON.stringify(url.href)+')';
  }catch{console.warn('Rotapfel: Background unavailable');}
}

// Shared untransformed surface measurement and proportional fit (AP12).
export function measureRotapfelCard(host){
  if(!host)return null;
  const roots=host.shadowRoot?[host.shadowRoot,host]:[host];
  let surface=null;
  for(let i=0;i<roots.length;i++){
    const root=roots[i];
    const candidate=root.querySelector('ha-card,.hd,.card,.container,.main,.wrapper');
    if(candidate&&candidate.offsetWidth>0&&candidate.offsetHeight>0&&!surface)surface=candidate;
    for(const el of root.querySelectorAll('*'))if(el.shadowRoot)roots.push(el.shadowRoot);
  }
  const el=surface||host;
  const width=Math.max(el.offsetWidth||0,el.scrollWidth||0,host.offsetWidth||0,host.scrollWidth||0);
  const height=Math.max(el.offsetHeight||0,el.scrollHeight||0,host.offsetHeight||0,host.scrollHeight||0);
  return width>=8&&height>=8?{width,height,surface:el}:null;
}
// A card can replace its measured surface without changing the host's size.
export function observeRotapfelCardRedraw(observer,host,surface){
  observer.observe(host.shadowRoot||host,{childList:true,subtree:true});
  for(let root=surface?.getRootNode();root instanceof ShadowRoot&&root!==host.shadowRoot;root=root.host.getRootNode()){
    observer.observe(root,{childList:true,subtree:true});
  }
}

export function rotapfelCardRenderConfig(config){
  // Energy Cockpit normally fits against the browser viewport using the
  // card's absolute screen position. The Rotapfel canvas owns this fit.
  if(config?.type==='custom:energy-cockpit-flow-card'&&!Object.hasOwn(config,'fit_screen')){
    return {...config,fit_screen:false};
  }
  return config;
}

export function rotapfelCardStageWidth(frameWidth,frameHeight=0,energyCockpit=false){
  if(energyCockpit&&frameHeight>0){
    // Use Energy Cockpit's responsive layout to make tall target frames
    // useful before scaling uniformly. The wider layouts use less height.
    const reflowWidth=Math.round(170+480*frameWidth/frameHeight);
    return Math.max(320,Math.min(frameWidth,reflowWidth));
  }
  return Math.max(320,frameWidth||0);
}

// A fitted frame keeps the rendering stage that produced its visible card.
export function rotapfelFrameFit(value){
  if(!value||![value.stageWidth,value.scale,value.insetX,value.insetY].every(Number.isFinite)
    ||value.stageWidth<1||value.scale<=0||value.insetX<0||value.insetY<0)return null;
  return {stageWidth:value.stageWidth,scale:value.scale,insetX:value.insetX,insetY:value.insetY};
}

// A visible child may extend past the card's border box. Manual fitting and
// restoring a saved scale must reserve exactly the same space for it.
export function rotapfelSurfaceOverflow(surface){
  const style=getComputedStyle(surface);
  return {
    x:style.overflowX==='visible'?Math.max(0,surface.scrollWidth-surface.offsetWidth):0,
    y:style.overflowY==='visible'?Math.max(0,surface.scrollHeight-surface.offsetHeight):0
  };
}

// Keep the saved layout width, but cap the scale at the currently visible bounds.
export function fitStoredRotapfelScale(frameFit,stage,surface,width,height){
  if(!surface)return frameFit.scale;
  const stageRect=stage.getBoundingClientRect(),cardRect=surface.getBoundingClientRect();
  const zoom=stageRect.width/stage.offsetWidth;
  if(!zoom||!cardRect.width||!cardRect.height)return frameFit.scale;
  const overflow=rotapfelSurfaceOverflow(surface);
  const right=(cardRect.right-stageRect.left)/zoom+overflow.x;
  const bottom=(cardRect.bottom-stageRect.top)/zoom+overflow.y;
  const fit=calculateRotapfelFit(right,bottom,width,height);
  return fit?Math.min(frameFit.scale,fit.scale):frameFit.scale;
}

export function calculateRotapfelFit(width,height,targetWidth,targetHeight){
  if(![width,height,targetWidth,targetHeight].every(v=>Number.isFinite(v)&&v>0))return null;
  const scale=Math.min(targetWidth/width,targetHeight/height);
  return {scale,width:Math.ceil(width*scale),height:Math.ceil(height*scale)};
}

const rotapfelHex=(v,fallback)=>/^#[0-9a-f]{6}$/i.test(v||'')?v:fallback;
const rotapfelNumber=(v,lo,hi,def)=>{const n=Number(v);return Number.isFinite(n)?Math.min(hi,Math.max(lo,n)):def;};
const rotapfelCardLanguage=(hass)=>{
  let override;
  if(hass?.user?.id){
    try{override=localStorage.getItem('rotapfel-language:'+hass.user.id);}catch{}
  }
  if(override==='en'||override==='de')return override;
  const profileLanguage = hass?.selectedLanguage;
  if (profileLanguage) return /^de(?:[-_]|$)/i.test(profileLanguage) ? 'de' : 'en';
  const country=String(hass?.config?.country||'').trim().toUpperCase();
  if(country)return ['DE','AT','CH'].includes(country)?'de':'en';
  return /^de(?:[-_]|$)/i.test(navigator.language)?'de':'en';
};

class RotapfelLabelCard extends HTMLElement {
  setConfig(config){
    const root=this.shadowRoot||this.attachShadow({mode:'open'});
    const d=config.design||{};
    const bg=rotapfelHex(d.bg,'#e5e7eb');
    const rgb=[1,3,5].map(i=>parseInt(bg.slice(i,i+2),16));
    root.innerHTML=`<style>
      :host{box-sizing:border-box;width:var(--rotapfel-frame-width,100%);height:var(--rotapfel-frame-height,100%);display:grid;place-items:center;padding:8px;overflow:hidden;
        background:rgba(${rgb.join(',')},${rotapfelBackgroundAlpha(d,rotapfelNumber(d.opacity,0,100,0)/100)});color:${rotapfelHex(d.fg,'#202124')};
        border:${rotapfelNumber(d.border_width,0,12,0)}px solid ${rotapfelHex(d.border_color,'#64748b')};
        border-radius:${rotapfelNumber(d.radius,0,48,12)}px;font-size:${rotapfelNumber(d.font_size,10,32,18)}px;font-weight:700}
      span{white-space:pre-wrap;overflow-wrap:anywhere;text-align:center;max-width:100%;max-height:100%}
      .vertical{writing-mode:vertical-rl;transform:rotate(180deg)}
    </style><span class="${config.vertical===true?'vertical':''}"></span>`;
    root.querySelector('span').textContent=String(config.text??'');
  }
  getCardSize(){return 1;}
}
if(!customElements.get('rotapfel-label-card'))customElements.define('rotapfel-label-card',RotapfelLabelCard);

export const rotapfelNavigationCss=`
      .rotapfel-navigation-layout{position:relative;min-width:0;isolation:isolate}
      .rotapfel-navigation-surface{width:100%;min-width:0;overflow:clip}
      .rotapfel-navigation-layout>.rotapfel-tabs{position:absolute;z-index:10001;top:0;left:0;width:max-content;max-width:100%;box-sizing:border-box;background:var(--rotapfel-tab-frame-background,var(--rotapfel-navigation-background));border-radius:8px}
      .rotapfel-navigation-layout>.rotapfel-tabs[data-position="center"]{left:50%;transform:translateX(-50%)}
      .rotapfel-navigation-layout>.rotapfel-tabs[data-position="bottom"]{top:auto;bottom:0;left:50%;transform:translateX(-50%)}
      .rotapfel-navigation-layout>.rotapfel-tabs:is([data-position="left"],[data-position="right"]){max-width:35%;flex-direction:column;flex-wrap:nowrap;align-items:stretch}
      .rotapfel-navigation-layout>.rotapfel-tabs[data-position="right"]{left:auto;right:0}
      .rotapfel-tabs :is(a,span){overflow-wrap:anywhere}

      .rotapfel-tabs{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding-block:8px}
      .rotapfel-tabs :is(a,span),.rotapfel-menu{box-sizing:border-box;padding:8px 12px;color:var(--primary-text-color);text-decoration:none;font:inherit}
      .rotapfel-tabs[data-mode="manager"] :is(a,span),.rotapfel-menu{border:1px solid var(--divider-color);border-radius:4px}
      .rotapfel-tabs[data-mode="bar"]{border-bottom:1px solid var(--divider-color);gap:0}
      .rotapfel-tabs[data-mode="bar"] :is(a,span)[aria-current]{border-bottom:3px solid var(--primary-color)}
      .rotapfel-tabs[data-mode="buttons"] :is(a,span){border:1px solid var(--divider-color);border-radius:14px}
      .rotapfel-tabs :is(a,span)[aria-current]{font-weight:bold;color:var(--primary-color)}
      .rotapfel-navigation-layout>.rotapfel-room-tabs{position:absolute;z-index:10002;right:0;top:0;width:max-content;max-width:100%;margin:0;background:var(--rotapfel-tab-frame-background,var(--rotapfel-navigation-background));border-radius:8px}.rotapfel-navigation-layout:has(>.rotapfel-tabs[data-position="right"])>.rotapfel-room-tabs{right:auto;left:0}.rotapfel-room-tabs{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:4px 0;margin:0 0 12px}
      .rotapfel-room-tabs .rotapfel-tab-item{display:inline-block;box-sizing:border-box;font:inherit;cursor:pointer;
        text-align:center;padding:9px 14px;border:1px solid var(--divider-color,#bbb);border-radius:8px;
        color:var(--primary-text-color,#222)}
      .rotapfel-room-tabs .rotapfel-tab-item[aria-current]{color:var(--text-primary-color,#fff)}
      .rotapfel-tabs .rotapfel-tab-item,.rotapfel-room-tabs .rotapfel-tab-item{
        font-size:var(--rotapfel-tab-font-size,inherit)
      }
      :is(.rotapfel-tabs,.rotapfel-room-tabs)[data-tab-padding] .rotapfel-tab-item{
        padding:var(--rotapfel-tab-padding) calc(1.5 * var(--rotapfel-tab-padding))
      }
      :is(.rotapfel-tabs,.rotapfel-room-tabs)[data-tab-style="underline"] .rotapfel-tab-item{
        border:0;border-bottom:3px solid transparent;border-radius:0;color:var(--primary-text-color,#222)
      }
      :is(.rotapfel-tabs,.rotapfel-room-tabs)[data-tab-style="underline"] .rotapfel-tab-item[aria-current]{
        border-bottom-color:var(--rotapfel-tab-active-color,var(--primary-color));color:var(--primary-color)
      }
      :is(.rotapfel-tabs,.rotapfel-room-tabs)[data-tab-style="pill"] .rotapfel-tab-item{
        border:1px solid var(--divider-color,#bbb);border-radius:999px;
        color:var(--primary-text-color,#222)
      }
      :is(.rotapfel-tabs,.rotapfel-room-tabs)[data-tab-style="pill"] .rotapfel-tab-item[aria-current]{
        color:var(--text-primary-color,#fff)
      }
      :is(.rotapfel-tabs,.rotapfel-room-tabs)[data-tab-style="plain"] .rotapfel-tab-item{
        border:0;border-radius:0;color:var(--primary-text-color,#222)
      }
      :is(.rotapfel-tabs,.rotapfel-room-tabs)[data-tab-style="plain"] .rotapfel-tab-item[aria-current]{
        color:var(--primary-color);font-weight:bold
      }
      :is(.rotapfel-tabs,.rotapfel-room-tabs)[data-tab-color] .rotapfel-tab-item:not([aria-current]){color:var(--rotapfel-tab-color)}
      :is(.rotapfel-tabs,.rotapfel-room-tabs)[data-tab-active-color] .rotapfel-tab-item[aria-current]{color:var(--rotapfel-tab-active-color)}
      :is(.rotapfel-tabs,.rotapfel-room-tabs) .rotapfel-tab-item{
        background:var(--rotapfel-tab-background,var(--rotapfel-navigation-background));
      }
      :is(.rotapfel-tabs,.rotapfel-room-tabs) .rotapfel-tab-item[aria-current]{
        background:var(--rotapfel-tab-active-background,var(--rotapfel-tab-background,var(--rotapfel-navigation-background)));
      }
      :is(.rotapfel-tabs,.rotapfel-room-tabs):not([data-tab-active-background]) .rotapfel-tab-item[aria-current]{
        color:var(--rotapfel-tab-active-color,var(--primary-color,#03a9f4));font-weight:bold
      }
      .rotapfel-menu{cursor:pointer;background:var(--rotapfel-tab-background,var(--rotapfel-navigation-background))}
      .rotapfel-navigation-layout>.rotapfel-tabs[hidden],.rotapfel-tabs>.rotapfel-menu[hidden]{display:none!important}
      .rotapfel-navigation-layout[data-compact]{display:grid;grid-template:"tabs" auto "rooms" auto "surface" auto / minmax(0,1fr)}
      .rotapfel-navigation-layout[data-compact]:has(>.rotapfel-tabs[data-position="bottom"]){grid-template-areas:"rooms" "surface" "tabs"}
      .rotapfel-navigation-layout[data-compact]:has(>.rotapfel-tabs[data-position="left"]){grid-template:"rooms rooms" auto "tabs surface" auto / fit-content(35%) minmax(0,1fr)}
      .rotapfel-navigation-layout[data-compact]:has(>.rotapfel-tabs[data-position="right"]){grid-template:"rooms rooms" auto "surface tabs" auto / minmax(0,1fr) fit-content(35%)}
      .rotapfel-navigation-layout[data-compact]>.rotapfel-tabs{grid-area:tabs;position:static;transform:none;max-width:100%;min-width:0;align-self:start;padding:2px 4px}
      .rotapfel-navigation-layout[data-compact]>.rotapfel-tabs:is([data-position="center"],[data-position="bottom"]){justify-self:center}
      .rotapfel-navigation-layout[data-compact]>.rotapfel-tabs[data-position="left"]{margin-inline-end:4px}
      .rotapfel-navigation-layout[data-compact]>.rotapfel-tabs[data-position="right"]{margin-inline-start:4px}
      .rotapfel-navigation-layout[data-compact]>.rotapfel-room-tabs{grid-area:rooms;position:static;justify-self:end;min-width:0;padding:4px}
      .rotapfel-navigation-layout[data-compact]>.rotapfel-navigation-surface{grid-area:surface}
      .rotapfel-navigation-layout[data-compact] .rotapfel-menu{display:inline-grid;place-items:center;min-width:44px;min-height:44px;padding:0;font-size:20px;line-height:1}

      .rotapfel-navigation-layout:not([data-compact]) .rotapfel-tabs[data-wide] .rotapfel-menu{display:none}
      .rotapfel-navigation-layout:not([data-compact]) .rotapfel-tabs[data-wide]:not(:has(a,span)){display:none}
`;

export function normalizeRotapfelTabStyle(style={}){
  const normalized={};
  if(!style||typeof style!=='object')return normalized;
  if(['underline','pill','plain'].includes(style.variant))normalized.variant=style.variant;
  for(const field of ['color','activeColor','background','activeBackground','frameBackground']){
    if(typeof style[field]==='string'&&/^#[a-f0-9]{6}$/i.test(style[field]))normalized[field]=style[field];
  }
  for(const [field,min,max] of [['fontSize',10,36],['padding',4,24]]){
    if(Number.isInteger(style[field])&&style[field]>=min&&style[field]<=max)normalized[field]=style[field];
  }
  return normalized;
}

function styleRotapfelTabs(nav,style,config){
  const dashboardColor=(config?.dashboardBackground??config?.background)?.color;
  nav.style.setProperty('--rotapfel-navigation-background',rotapfelHex(dashboardColor,'var(--primary-background-color,#fff)'));
  const settings=normalizeRotapfelTabStyle(style);
  if(settings.variant)nav.dataset.tabStyle=settings.variant;
  for(const [field,name] of [['color','color'],['activeColor','active-color'],['background','background'],['activeBackground','active-background'],['frameBackground','frame-background'],['fontSize','font-size'],['padding','padding']]){
    if(settings[field]===undefined)continue;
    nav.setAttribute('data-tab-'+name,'');
    nav.style.setProperty('--rotapfel-tab-'+name,typeof settings[field]==='number'?settings[field]+'px':settings[field]);
  }
}

// A decorative layer shared by the editor and the published canvas.
export function renderRotapfelAreaFrame(frame){
  const area=document.createElement('div');
  area.className='rotapfel-area-frame';
  const color=rotapfelHex(frame.color,'#64748b');
  Object.assign(area.style,{
    position:'absolute',boxSizing:'border-box',pointerEvents:'none',zIndex:'0',
    left:rotapfelNumber(frame.x,0,10000,0)+'px',top:rotapfelNumber(frame.y,0,100000,0)+'px',
    width:rotapfelNumber(frame.w,24,10000,24)+'px',height:rotapfelNumber(frame.h,24,100000,24)+'px',
    border:rotapfelNumber(frame.stroke,1,16,2)+'px solid '+color,
    borderRadius:rotapfelNumber(frame.radius,0,96,12)+'px',
    backgroundColor:rotapfelHex(frame.fill,'transparent')+(rotapfelHex(frame.fill,'')?Math.round(rotapfelNumber(frame.fillOpacity,0,100,100)*255/100).toString(16).padStart(2,'0'):''),
    boxShadow:frame.shadow===true?'inset 0 0 0 1px #fff5, 0 2px 6px #0003':'none'
  });
  const label=document.createElement('span');
  label.style.cssText='position:absolute;top:0;left:8px;max-width:calc(100% - 16px);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:1px 5px;border-radius:0 0 4px 4px';
  label.textContent=String(frame.label??'');
  label.hidden=!label.textContent||frame.showLabel===false;
  const size=rotapfelNumber(frame.labelSize,10,40,13);
  Object.assign(label.style,{
    background:frame.inheritLabel===false?rotapfelHex(frame.labelFill,'#ffffff'):'transparent',
    color:rotapfelHex(frame.labelColor,'var(--primary-text-color,#222)'),
    fontSize:size+'px',lineHeight:(size+5)+'px',
    fontWeight:['400','500','600','700','800'].includes(frame.labelWeight)?frame.labelWeight:'400',
    textAlign:['center','right'].includes(frame.labelAlign)?frame.labelAlign:'left',
    right:'8px',boxSizing:'border-box',maxHeight:'100%'
  });
  area.append(label);
  return area;
}

export function rotapfelNavigationRooms(rooms){
  return rooms.filter(room=>!String(room.id).endsWith('-direct'));
}

export function rotapfelBackgroundAlpha(design, fallback=1){
  return design?.background_transparent===true
    ?1-rotapfelNumber(design.background_transparency,0,100,0)/100
    :fallback;
}

export function rotapfelWrapperStyle(design){
  if(design?.external_mode!=='wrapper')return '';
  const color=rotapfelHex(design.bg,'#e5e7eb');
  const alpha=rotapfelBackgroundAlpha(design,rotapfelNumber(design.opacity,0,100,100)/100);
  const border=rotapfelNumber(design.border_width,0,12,0);
  const shadows=[];
  if(border)shadows.push(`inset 0 0 0 ${border}px ${rotapfelHex(design.border_color,'#64748b')}`);
  if(design.shadow==='soft')shadows.push('0 4px 12px #0003');
  if(design.shadow==='strong')shadows.push('0 12px 26px #0006');
  const radius=design.radius_mode==='square'?0:rotapfelNumber(design.radius,0,48,12);
  return `background-color:color-mix(in srgb,${color} ${alpha*100}%,transparent);border-radius:${radius}px;box-shadow:${shadows.join(',')||'none'};`;
}

const rotapfelOriginalDesign = new WeakMap();

// Style the painted card when it exposes a Home Assistant card surface. For
// closed shadow roots keep the outer container as the compatibility fallback.
export function applyRotapfelCardDesign(surface,container,design){
  if(surface?.localName!=='ha-card'||!container)return;
  const previous=rotapfelOriginalDesign.get(surface);
  if(design?.external_mode!=='wrapper'){
    if(previous){
      for(const [name,value] of previous.inline)surface.style[name]=value;
      rotapfelOriginalDesign.delete(surface);
    }
    return;
  }
  const original=previous||{
    inline:['backgroundColor','boxShadow','borderRadius'].map(name=>[name,surface.style[name]]),
    shadow:getComputedStyle(surface).boxShadow
  };
  if(!previous)rotapfelOriginalDesign.set(surface,original);
  const style=document.createElement('div').style;
  style.cssText=rotapfelWrapperStyle(design);
  const shadows=[style.boxShadow,original.shadow].filter(value=>value&&value!=='none');
  const radius=design.radius_mode==='auto'?original.inline[2][1]:style.borderRadius;
  for(const [name,value] of [['backgroundColor',style.backgroundColor],['boxShadow',shadows.join(',')],['borderRadius',radius]]){
    if(surface.style[name]!==value)surface.style[name]=value;
  }
  container.style.setProperty('background-color','transparent');
  container.style.setProperty('box-shadow','none');
}

export function applyRotapfelNativeTransparency(card,config,design){
  if(design?.background_transparent!==true||String(config?.type||'').startsWith('custom:'))return;
  const style=getComputedStyle(card);
  const background=style.getPropertyValue('--ha-card-background').trim()
    ||style.getPropertyValue('--card-background-color').trim()||'#fff';
  card.style.setProperty('--ha-card-background',`color-mix(in srgb,${background} ${rotapfelBackgroundAlpha(design)*100}%,transparent)`);
}

export function renderRotapfelRoomTabs(rooms,activeRoom,settings,{german,onRoom}={}){
  rooms=rooms.filter(room=>!room.hidden&&room.showInNavigation!==false);
  if(settings?.showRoomTabs===false||!rooms.length)return;
  const nav=document.createElement('nav');
  nav.className='rotapfel-room-tabs';
  nav.setAttribute('aria-label',german?'Raumauswahl':'Select room');
  styleRotapfelTabs(nav,settings?.roomTabStyle,settings);
  for(const room of rooms){
    const item=document.createElement(onRoom?'button':'span');
    item.className='rotapfel-tab-item';
    item.textContent=room.name||(german?'Raum':'Room');
    if(String(room.id)===String(activeRoom))item.setAttribute('aria-current','true');
    if(onRoom){
      item.type='button';
      item.onclick=()=>onRoom(room.id);
    }
    nav.append(item);
  }
  return nav;
}

export function roomRoutes(rooms){
  const used=new Set(),routes=new Map();
  for(const room of rooms){
    const base=String(room.name||'room').toLowerCase().normalize('NFKD')
      .replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'room';
    let path=base;
    for(let suffix=2;used.has(path);suffix++)path=base+'-'+suffix;
    used.add(path);
    routes.set(room.id,path);
  }
  return routes;
}

export function canShowRotapfelSidebar(hass,cfg,search){
  return !!hass&&!hass.kioskMode&&hass.dockedSidebar!=='always_hidden'&&!cfg?.shared&&
    !(cfg?.kiosk===true&&!new URLSearchParams(search).has('rotapfel_exit_kiosk'));
}

function rotapfelHomeAssistantMain(element){
  for(let node=element;node;node=node.getRootNode().host){
    const main=node.closest('home-assistant-main');
    if(main)return main;
  }
  return null;
}

export function scaleRotapfelNavigation(settings,navigationLayout,navigation,roomTabs,width,scale){
  if(settings?.scaleNavigationWithCanvas===true){
    const compact=navigationLayout.hasAttribute('data-compact');
    for(const bar of [navigation,roomTabs]){
      if(!bar)continue;
      bar.style.zoom=compact?'':String(scale);
      const side=bar.dataset.position==='left'||bar.dataset.position==='right';
      bar.style.maxWidth=compact?'':(side?width*.35:width)+'px';
    }
  }
}

export function measureRotapfelNavigationObstacles(canvas,controls){
  const bounds=canvas.getBoundingClientRect();
  const scale=bounds.width/canvas.offsetWidth;
  if(!scale||!bounds.height)return [];
  return controls.flatMap(control=>{
    if(!control)return [];
    const r=control.getBoundingClientRect();
    const left=Math.max(r.left,bounds.left),right=Math.min(r.right,bounds.right);
    const top=Math.max(r.top,bounds.top),bottom=Math.min(r.bottom,bounds.bottom);
    return right>left+0.01&&bottom>top+0.01
      ?[{x:(left-bounds.left)/scale,y:(top-bounds.top)/scale,w:(right-left)/scale,h:(bottom-top)/scale}]
      :[];
  });
}

export function renderRotapfelNavigation(cfg,{german,preview=false,wide=false,showSidebar=true,onMenu,userId}={}){
  if(!cfg)return;
  const url=new URL(location.href);
  const kiosk=cfg.kiosk===true&&!url.searchParams.has('rotapfel_exit_kiosk');
  const nav=document.createElement('nav');
  nav.className='rotapfel-tabs';
  styleRotapfelTabs(nav,cfg.navigationStyle,cfg);
  nav.toggleAttribute('data-wide',wide);
  nav.dataset.mode=['manager','bar','buttons','none'].includes(cfg.navigation)?cfg.navigation:'manager';
  nav.dataset.position=nav.dataset.mode==='bar'
    ?(['center','top','bottom','left','right'].includes(cfg.navigationPosition)?cfg.navigationPosition:'center')
    :'top';
  nav.setAttribute('aria-label',german?'Dashboard-Tabs':'Dashboard tabs');
  if(!cfg.shared&&(onMenu||(!kiosk&&showSidebar))){
    const menu=document.createElement('button');
    menu.className='rotapfel-menu';
    menu.type='button';
    menu.textContent='☰';
    menu.hidden=!!onMenu;
    menu.setAttribute('aria-label',german?'Home Assistant Seitenleiste umschalten':'Toggle Home Assistant sidebar');
    if(preview)menu.disabled=true;
    else menu.onclick=onMenu;
    nav.append(menu);
  }
  const appendTab=tab=>{
    if(tab.hidden)return;
    if(!preview&&(tab.visible===false||Array.isArray(tab.visible)&&!tab.visible.some(item=>item.user===userId)))return;
    if(typeof tab?.path!=='string'||!/^[a-z0-9_-]+$/i.test(tab.path))return;
    const link=document.createElement(preview?'span':'a');
    link.className='rotapfel-tab-item';
    const target=new URL(url);
    target.searchParams.delete('raum');
    if(cfg.shared&&cfg.sharedPath){
      target.pathname='/'+cfg.sharedPath+'/'+encodeURIComponent(tab.path);
      target.searchParams.delete('rotapfel_tab');
    }else if(cfg.shared)target.searchParams.set('rotapfel_tab',tab.path);
    else target.pathname='/'+url.pathname.split('/')[1]+'/'+encodeURIComponent(tab.path);
    if(!preview)link.href=target.pathname+target.search+target.hash;
    link.textContent=typeof tab.label==='string'&&tab.label.trim()?tab.label:tab.path;
    if(typeof tab.icon==='string'&&tab.icon){
      const icon=document.createElement('ha-icon');
      icon.setAttribute('icon',tab.icon);
      icon.setAttribute('aria-hidden','true');
      link.prepend(icon);
    }
    if(tab.path===cfg.path)link.setAttribute('aria-current','page');
    nav.append(link);
  };
  if(cfg.backPath)appendTab({path:cfg.backPath,label:german?'Zurück':'Back',icon:'mdi:arrow-left'});
  if(nav.dataset.mode!=='none'&&Array.isArray(cfg.tabs))cfg.tabs.forEach(appendTab);
  if(nav.childElementCount&&(!cfg.tabs?.some(tab=>tab.hidden)||nav.querySelector('.rotapfel-tab-item')))return nav;
}

class RotapfelCanvasCard extends HTMLElement {
  setConfig(config){
    if(!config||!Array.isArray(config.elements))throw new Error(rotapfelCardLanguage(this._hass)==='de'?'Rotapfel Canvas: elements erforderlich':'Rotapfel Canvas requires elements');
    const profile=config.layout_profile;
    const matches=map=>Object.keys(map??{}).every(key=>key===profile);
    if(!['fire_hd','desktop','iphone','tablet'].includes(profile)||!matches(config.device_profiles)||
        !matches(config.area_frames)||!config.elements.every(element=>matches(element.device_layouts))){
      throw new Error(rotapfelCardLanguage(this._hass)==='de'
        ?'Rotapfel Canvas benötigt genau ein Geräteprofil. Alte Mehrprofil-Layouts werden nicht unterstützt.'
        :'Rotapfel Canvas requires exactly one device profile. Legacy multi-profile layouts are unsupported.');
    }
    this._config=structuredClone(config);
    const rooms=rotapfelNavigationRooms(Array.isArray(this._config.rooms)?this._config.rooms:[]);
    const roomPath=config.presentation?.roomPath||new URLSearchParams(location.search).get('raum');
    const routes=roomRoutes(rooms);
    const selected=rooms.find(room=>routes.get(room.id)===roomPath);
    this._activeRoomId=selected?.id??rooms.find(room=>!room.hidden)?.id??rooms[0]?.id??null;
    if(!this.shadowRoot)this.attachShadow({mode:'open'});
    this._render();
    if(this.isConnected)this._watchIdle();
  }
  set hass(hass){
    const firstHass=!this._hass;
    const userChanged=this._hass?.user?.id!==hass?.user?.id;
    const kioskChanged=this._hass?.kioskMode!==hass?.kioskMode;
    this._hass=hass;
    const presentation=this._config?.presentation;
    const userSensitive=userChanged&&(managedBackgroundPath.test(presentation?.background?.image||'')||
      presentation?.tabs?.some(tab=>Array.isArray(tab.visible)));
    if(this._config&&(this._language!==rotapfelCardLanguage(hass)||userSensitive))this._render();
    else if(firstHass&&this._backgroundLayer)this._setBackground(this._backgroundLayer,this._config?.presentation?.background);
    if((firstHass||userChanged)&&presentation?.tabs?.some(t=>t.hidden)){
      const url=new URL(location.href);
      const current=presentation.tabs.find(t=>t.path===presentation.path);
      if(!url.pathname.split('/')[2]&&!url.searchParams.has('rotapfel_tab')&&!url.searchParams.has('raum')&&current?.hidden){
        const first=presentation.tabs.find(t=>!t.hidden&&(t.visible==null||t.visible===true||
          Array.isArray(t.visible)&&t.visible.some(v=>v.user===hass.user?.id)));
        if(first&&/^[a-z0-9_-]+$/i.test(first.path)){
          url.pathname='/'+url.pathname.split('/')[1]+'/'+first.path;
          history.replaceState(history.state,'',url);
          window.dispatchEvent(new CustomEvent('location-changed',{detail:{replace:true}}));
        }
      }
    }
    if(kioskChanged)this._applyChrome();
    this._syncSidebarMenu?.();
    for(const tile of this._visibilityTiles||[])tile.hidden=!rotapfelCardVisible(tile._rotapfelItem.visibility,hass);
    for(const card of this._cards||[])card.hass=hass;
  }
  getCardSize(){return 8;}
  connectedCallback(){
    this._panelPath=location.pathname.split('/')[1];
    this._onRoute=()=>{
      this._applyChrome();this._syncSidebarMenu?.();
      if(location.pathname.split('/')[1]!==this._panelPath)this._stopIdle?.();
    };
    window.addEventListener('location-changed',this._onRoute);
    window.addEventListener('popstate',this._onRoute);
    if(this._config){this._render();this._watchIdle();}
  }
  _watchIdle(){
    this._stopIdle?.();
    const cfg=this._config.presentation, idle=cfg?.idleReturn;
    const duration=idle?.delay*idle?.unit*1000;
    if(!idle?.enabled||!(duration>=1000&&duration<=2147483647))return;
    const events=new AbortController(), pointers=new Set(), dialogs=new Set();
    let timer;
    const stop=this._stopIdle=()=>{clearTimeout(timer);events.abort();};
    const schedule=()=>{
      clearTimeout(timer);
      if(!pointers.size&&!dialogs.size)timer=setTimeout(restore,duration);
    };
    const restore=()=>{
      if(!this.isConnected||location.pathname.split('/')[1]!==this._panelPath)return stop();
      let active=document.activeElement;
      while(active?.shadowRoot?.activeElement)active=active.shadowRoot.activeElement;
      if(active?.matches('input:not([type=button],[type=checkbox],[type=radio],[type=range],[type=submit]),textarea,select,[contenteditable=true]')||document.querySelector('dialog[open]'))return schedule();
      const allowed=cfg.tabs.filter(t=>t.visible==null||t.visible===true||
        (Array.isArray(t.visible)&&this._hass?.user?.id&&t.visible.some(v=>v.user===this._hass.user.id)));
      const target=allowed.find(t=>t.id===idle.tabId)||allowed.find(t=>!t.hidden);
      if(!target||!/^[a-z0-9_-]+$/i.test(target.path))return;
      const url=new URL(location.href);
      const room=cfg.showRoomTabs!==false&&target.id===idle.tabId&&idle.roomId&&Object.hasOwn(target.roomPaths||{},idle.roomId)?target.roomPaths[idle.roomId]:null;
      if(target.path===cfg.path){
        const rooms=rotapfelNavigationRooms(this._config.rooms||[]);
        const id=room?idle.roomId:(rooms.find(r=>!r.hidden)||rooms[0])?.id;
        if(!id||id===this._activeRoomId||cfg.showRoomTabs===false)return;
        this._activeRoomId=id;
        this._render();
      }
      url.searchParams.delete('raum');
      if(cfg.shared&&!cfg.sharedPath)url.searchParams.set('rotapfel_tab',target.path);
      else{
        url.pathname='/'+(cfg.sharedPath||this._panelPath)+'/'+target.path;
        url.searchParams.delete('rotapfel_tab');
      }
      if(room){
        if(cfg.sharedPath)url.pathname+='/'+encodeURIComponent(room);
        else url.searchParams.set('raum',room);
      }
      history.replaceState(history.state,'',url);
      window.dispatchEvent(new CustomEvent('location-changed',{detail:{replace:true}}));
      clearTimeout(timer);
    };
    for(const type of ['pointerdown','pointerup','pointercancel','touchstart','touchend','touchcancel','click','keydown','input','wheel','scroll','focusout','dialog-opened','dialog-closed','blur','popstate','location-changed']){
      window.addEventListener(type,event=>{
        if(location.pathname.split('/')[1]!==this._panelPath)return stop();
        if(type==='blur'&&event.target===window)pointers.clear();
        if(type==='scroll'&&event.target?.nodeType===1&&event.target.matches('.canvas'))return;
        if(type==='touchstart')pointers.add('touch');
        if((type==='touchend'||type==='touchcancel')&&!event.touches?.length)pointers.delete('touch');
        if(type==='pointerdown')pointers.add(event.pointerId);
        if(type==='pointerup'||type==='pointercancel')pointers.delete(event.pointerId);
        if(type==='dialog-opened')dialogs.add(event.detail?.dialog);
        if(type==='dialog-closed')dialogs.delete(event.detail?.dialog);
        schedule();
      },{capture:true,passive:true,signal:events.signal});
    }
    schedule();
  }
  _applyChrome(){
    for(const style of this._chromeStyles||[])style.remove();
    this._chromeStyles=[];
    const settings=this._config?.presentation;
    if(!this.isConnected||!settings||location.pathname.split('/')[1]!==this._panelPath)return;
    const kiosk=this._hass?.kioskMode||(settings.kiosk===true&&!new URLSearchParams(location.search).has('rotapfel_exit_kiosk'));
    const inject=(root,css)=>{
      const style=document.createElement('style');
      style.textContent=css;
      root.append(style);
      this._chromeStyles.push(style);
    };
    for(let node=this;node;){
      const tree=node.getRootNode();
      const host=tree.host;
      if(!host)break;
      if(host.localName==='hui-root'){
        inject(tree,'.header{display:none!important} hui-view-container,hui-view-container.has-tab-bar{padding-top:var(--safe-area-inset-top,0px)!important}');
      }
      if(kiosk&&host.localName==='home-assistant-main'){
        const drawer=tree.querySelector('ha-drawer');
        inject(tree,'ha-sidebar{display:none!important} ha-drawer{--ha-sidebar-width:0px;--ha-top-app-bar-width:100%}');
        if(drawer?.shadowRoot)inject(drawer.shadowRoot,'.sidebar-shell,wa-drawer{display:none!important} .app-content{padding-inline-start:0!important}');
      }
      node=host;
    }
  }
  _setBackground(layer,background){
    return loadRotapfelBackground(layer,background,this._hass,this.shadowRoot,url=>{
      this._clearBackgroundObjectUrl();
      this._backgroundObjectUrl=url;
    });
  }
  _clearBackgroundObjectUrl(){
    if(!this._backgroundObjectUrl)return;
    URL.revokeObjectURL(this._backgroundObjectUrl);
    this._backgroundObjectUrl=null;
  }
  _render(){
    this._clearBackgroundObjectUrl();
    if(this._windowResizeHandler){
      window.removeEventListener('resize',this._windowResizeHandler);
      window.visualViewport?.removeEventListener('resize',this._windowResizeHandler);
    }
    this._resizeObserver?.disconnect();
    this._cardFitObservers?.forEach(observer=>observer.disconnect());
    this._cardFitObservers=[];
    this._sidebarObserver?.disconnect();
    this._syncSidebarMenu=null;
    const root=this.shadowRoot;root.replaceChildren();
    const language=this._language=rotapfelCardLanguage(this._hass);
    const german=language==='de';
    const baseWidth=rotapfelNumber(this._config.canvas_width,320,10000,1920),baseHeight=rotapfelNumber(this._config.canvas_height,240,10000,1080);
    const profile=this._config.layout_profile;
    const dims=this._config.device_profiles?.[profile]||{};
    const width=rotapfelNumber(dims.width,320,10000,baseWidth);
    const height=rotapfelNumber(dims.height,240,10000,baseHeight);
    const style=document.createElement('style');style.textContent=`:host{display:block;width:100%;min-width:0;overflow:visible!important}.viewport{width:100%;overflow-x:hidden;overflow-y:visible;position:relative}.canvas{position:relative;transform-origin:top left;background:transparent!important;background-image:none!important}.tile{position:absolute;box-sizing:border-box;overflow:hidden}.tile>*{width:100%;box-sizing:border-box}.external-fit{position:absolute;left:0;top:0;transform-origin:top left;overflow:visible}.external-fit>*{display:block;width:100%;box-sizing:border-box}`;
    root.append(style);
    style.textContent+=`
      ${rotapfelNavigationCss}
      .rotapfel-background{position:absolute;inset:0;pointer-events:none;z-index:-1}
      .viewport{isolation:isolate}
      .tile[data-native-visibility]:has(.external-fit>hui-conditional-card[hidden]){display:none}
    `;
    const navigation=renderRotapfelNavigation(this._config.presentation,{
      german,wide:window.innerWidth>=870,userId:this._hass?.user?.id,
      onMenu:()=>{
        if(!canShowRotapfelSidebar(this._hass,this._config.presentation,location.search))return;
        this.dispatchEvent(new Event('hass-toggle-menu',{bubbles:true,composed:true}));
      }
    });
    this._applyChrome();
    const rooms=rotapfelNavigationRooms(Array.isArray(this._config.rooms)?this._config.rooms:[]);
    const roomTabs=renderRotapfelRoomTabs(rooms,this._activeRoomId,this._config.presentation,{
      german,onRoom:id=>{
        if(String(this._activeRoomId)===String(id))return;
        const settings=this._config.presentation;
        const url=new URL(location.href);
        const path=roomRoutes(rooms).get(id);
        if(settings?.sharedPath){
          url.pathname='/'+settings.sharedPath+'/'+settings.path+'/'+path;
          url.searchParams.delete('rotapfel_tab');
          window.location.assign(url);
          return;
        }
        url.searchParams.set('raum',path);
        history.replaceState(history.state,'',url);
        this._activeRoomId=id;
        this._render();
      }
    });
    
    this.style.background='transparent';this.style.backgroundImage='none';
    const viewport=document.createElement('div');viewport.className='viewport';
    const navigationLayout=document.createElement('div');
    navigationLayout.className='rotapfel-navigation-layout';
    const surface=document.createElement('div');
    surface.className='rotapfel-navigation-surface';
    if(navigation)navigationLayout.append(navigation);
    if(roomTabs)navigationLayout.append(roomTabs);
    navigationLayout.append(surface);
    const menu=navigation?.querySelector('.rotapfel-menu');
    const hasTabs=!!navigation?.querySelector('.rotapfel-tab-item');
    const compactViewport=window.matchMedia('(max-width: 767px), (max-width: 870px) and (pointer: coarse)');
    let main,drawer;
    const syncExpanded=()=>menu?.setAttribute('aria-expanded',String(!!drawer?.open));
    this._sidebarObserver=new MutationObserver(()=>this._syncSidebarMenu?.());
    this._syncSidebarMenu=()=>{
      const compact=profile==='iphone'||compactViewport.matches;
      navigationLayout.toggleAttribute('data-compact',compact);
      if(!menu)return;
      const nextMain=rotapfelHomeAssistantMain(this);
      const nextDrawer=nextMain?.shadowRoot?.querySelector('ha-drawer, mwc-drawer');
      if(nextMain!==main||nextDrawer!==drawer){
        this._sidebarObserver.disconnect();
        main=nextMain;drawer=nextDrawer;
        if(main)this._sidebarObserver.observe(main,{attributes:true,attributeFilter:['modal']});
        if(drawer)this._sidebarObserver.observe(drawer,{attributes:true,attributeFilter:['open']});
      }
      // The native shell owns the drawer and its user preference.
      menu.hidden=!drawer||!canShowRotapfelSidebar(this._hass,this._config.presentation,location.search)||
        (compact&&main.narrow===false);
      navigation.hidden=!hasTabs&&menu.hidden;
      if(drawer)syncExpanded();
      else menu.removeAttribute('aria-expanded');
    };
    const background=this._config.presentation?.background;
    this._backgroundLayer=null;
    if(background){
      const layer=document.createElement('div');
      layer.className='rotapfel-background';
      styleRotapfelBackground(layer,background);
      if(/^#[a-f0-9]{6}$/i.test(background.color||''))viewport.style.backgroundColor=background.color;
      viewport.append(layer);
      this._backgroundLayer=layer;
    }
    const canvas=document.createElement('div');canvas.className='canvas';canvas.style.width=width+'px';canvas.style.height=height+'px';surface.append(canvas);viewport.append(navigationLayout);root.append(viewport);
    if(this._backgroundLayer)this._setBackground(this._backgroundLayer,background);
    const fit=()=>{
      this._syncSidebarMenu?.();
      canvas.style.width=width+'px';
      canvas.querySelectorAll('.rotapfel-area-frame').forEach(frame=>frame.remove());
      let maxBottom=0;
      const frameEntries=this._config.area_frames?.[profile];
      for(const frame of Array.isArray(frameEntries)?frameEntries:[]){
        if(this._config.presentation?.showRoomTabs!==false&&rooms.length&&frame.room_id!=null&&!String(frame.room_id).endsWith('-direct')&&String(frame.room_id)!==String(this._activeRoomId))continue;
        const area=renderRotapfelAreaFrame(frame);
        canvas.prepend(area);
        maxBottom=Math.max(maxBottom,parseFloat(area.style.top)+parseFloat(area.style.height));
      }
      for(const tile of canvas.querySelectorAll('.tile')){
        const item=tile._rotapfelItem;if(!item)continue;
        const p=item.device_layouts?.[profile]||item;
        const x=rotapfelNumber(p.x,0,10000,0),y=rotapfelNumber(p.y,0,100000,0);
        const w=Math.min(width,rotapfelNumber(p.w,0,10000,0)),h=rotapfelNumber(p.h,0,100000,0);
        for(const [key,value] of Object.entries({left:Math.min(x,Math.max(0,width-w)),top:y,width:w,height:h}))tile.style[key]=value+'px';
        tile.style.setProperty('--rotapfel-frame-width',w+'px');
        tile.style.setProperty('--rotapfel-frame-height',h+'px');
        tile.style.zIndex=String(rotapfelNumber(p.z,0,9999,0));
        maxBottom=Math.max(maxBottom,y+h);
      }
      navigation?.toggleAttribute('data-wide',width>=870);
      let scale=Math.min(1,(surface.clientWidth||width)/width);
      let panelHeight=0;
      const visual=window.visualViewport;
      if(profile==='fire_hd'&&dims.fixed!==false&&(!visual||visual.scale===1)){
        const bounds=viewport.getBoundingClientRect();
        // Compact navigation occupies grid rows. Overlay bars take no extra height.
        const bars=Math.max(0,navigationLayout.offsetHeight-surface.offsetHeight);
        const available=Math.floor((visual?.height||window.innerHeight)-bounds.top-bars);
        if(bounds.top>=0&&available>0&&surface.clientWidth){
          panelHeight=available;
          scale=Math.min(surface.clientWidth/width,available/height);
        }
      }
      // New imports measure navigation in profile pixels. Keep overlays in
      // those same units when the card canvas scales to the Lovelace viewport.
      scaleRotapfelNavigation(this._config.presentation,navigationLayout,navigation,roomTabs,width,scale);
      canvas.style.transform=`scale(${scale})`;
      const expandable=!(dims.fixed??(profile!=='iphone'));
      const effectiveHeight=expandable?Math.max(height,maxBottom+16):height;
      canvas.style.height=effectiveHeight+'px';
      surface.style.height=(panelHeight||Math.ceil(effectiveHeight*scale))+'px';
      canvas.style.marginInlineStart=panelHeight?Math.max(0,(surface.clientWidth-width*scale)/2)+'px':'';
      this.style.minHeight='0';
      this.style.height='auto';
      viewport.style.overflowX='hidden';
      viewport.style.overflowY='visible';
    };
    this._resizeObserver=new ResizeObserver(fit);this._resizeObserver.observe(viewport);
    this._windowResizeHandler=()=>fit();window.addEventListener('resize',this._windowResizeHandler);
    if(profile==='fire_hd')window.visualViewport?.addEventListener('resize',this._windowResizeHandler);
    requestAnimationFrame(fit);
    this._cards=[];
    this._visibilityTiles=[];
    const renderCards=async()=>{
      let helpers;
      try{helpers=await window.loadCardHelpers();}
      catch(e){console.error('Rotapfel: Card Helpers nicht verfügbar',e);return;}
      if(!this.isConnected||viewport.parentNode!==root)return;
      for(const item of this._config.elements.filter(item=>this._config.presentation?.showRoomTabs===false||!rooms.length||item.room_id==null||String(item.room_id).endsWith('-direct')||String(item.room_id)===String(this._activeRoomId))){
        const tile=document.createElement('div');tile.className='tile';tile._rotapfelItem=item;tile.style.background='transparent';tile.style.zIndex=String(rotapfelNumber(item.z,0,9999,0));
        for(const [key,value] of Object.entries({left:item.x,top:item.y,width:item.w,height:item.h}))tile.style[key]=rotapfelNumber(value,0,10000,0)+'px';
        const d=item.design||{};
        tile.style.cssText+=rotapfelWrapperStyle(d);
        if(item.native_visibility===true)tile.dataset.nativeVisibility='';
        if(Object.hasOwn(item,'visibility')){
          tile.hidden=!rotapfelCardVisible(item.visibility,this._hass);
          this._visibilityTiles.push(tile);
        }
        canvas.append(tile);
        try{
          const card=helpers.createCardElement(rotapfelCardRenderConfig(item.card));
          if(this._hass)card.hass=this._hass;
          const host=document.createElement('div');host.className='external-fit';
          host.append(card);tile.append(host);
          applyRotapfelNativeTransparency(card,item.card,d);
          let pending=false,observedSurface;
          const updateFit=()=>{
            pending=false;if(!host.isConnected)return;
            const geometry=item.device_layouts?.[profile]||item;
            const frameFit=rotapfelFrameFit(geometry.frameFit);
            host.style.width=(frameFit?.stageWidth??rotapfelCardStageWidth(tile.clientWidth,tile.clientHeight,
              card.localName==='energy-cockpit-flow-card'&&item.card.fit_screen!==true))+'px';
            if(frameFit){
              host.style.left=frameFit.insetX+'px';
              host.style.top=frameFit.insetY+'px';
            }
            const measured=measureRotapfelCard(card);
            const surface=measured?.surface===card?undefined:measured?.surface;
            applyRotapfelCardDesign(surface,tile,d);
            redrawObserver.disconnect();
            observeRotapfelCardRedraw(redrawObserver,card,surface);
            if(surface!==observedSurface){
              if(observedSurface)observer.unobserve(observedSurface);
              if(surface)observer.observe(surface);
              observedSurface=surface;
            }
            const fit=measured&&calculateRotapfelFit(measured.width,measured.height,tile.clientWidth,tile.clientHeight);
            const scale=frameFit
              ?fitStoredRotapfelScale(frameFit,host,measured?.surface,tile.clientWidth-frameFit.insetX,tile.clientHeight-frameFit.insetY)
              :fit?.scale;
            host.style.transform=scale?`scale(${scale})`:'';
          };
          const schedule=()=>{if(!pending){pending=true;requestAnimationFrame(updateFit);}};
          const observer=new ResizeObserver(schedule);
          observer.observe(tile);observer.observe(card);
          const redrawObserver=new MutationObserver(schedule);
          this._cardFitObservers.push(observer,redrawObserver);
          requestAnimationFrame(()=>requestAnimationFrame(updateFit));
          this._cards.push(card);
        }catch(error){
          const fallback=document.createElement('div');fallback.textContent=(german?'Karte nicht verfügbar: ':'Card unavailable: ')+String(error);tile.append(fallback);
        }
      }
      fit();
    };
    renderCards();requestAnimationFrame(fit);
  }
  disconnectedCallback(){
    this._stopIdle?.();
    this._clearBackgroundObjectUrl();
    window.removeEventListener('location-changed',this._onRoute);
    window.removeEventListener('popstate',this._onRoute);
    this._sidebarObserver?.disconnect();
    this._syncSidebarMenu=null;
    for(const style of this._chromeStyles||[])style.remove();
    this._chromeStyles=[];
    if(this._windowResizeHandler){
      window.removeEventListener('resize',this._windowResizeHandler);
      window.visualViewport?.removeEventListener('resize',this._windowResizeHandler);
    }
    this._resizeObserver?.disconnect();
    this._cardFitObservers?.forEach(observer=>observer.disconnect());
  }
}
if(!customElements.get('rotapfel-canvas-card'))customElements.define('rotapfel-canvas-card',RotapfelCanvasCard);

export function rotapfelCardVisible(rules,hass){
  if(rules===undefined)return true;
  if(!Array.isArray(rules))return false;
  return rules.every(rule=>{
    if(rule?.condition==='user')return typeof hass?.user?.id==='string'&&
      Array.isArray(rule.users)&&rule.users.includes(hass.user.id);
    if(rule?.condition!=='state')return false;
    const state=hass?.states?.[rule.entity]?.state;
    return typeof state==='string'&&(Object.hasOwn(rule,'state')||Object.hasOwn(rule,'state_not'))&&
      (!Object.hasOwn(rule,'state')||state===rule.state)&&(!Object.hasOwn(rule,'state_not')||state!==rule.state_not);
  });
}
