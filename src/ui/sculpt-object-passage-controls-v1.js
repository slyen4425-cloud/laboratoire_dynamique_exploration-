import {PASSAGE_GRID_V1 as N,blankObjectPassageProfileV1,normalizeObjectPassageProfileV1} from '../world/world-object-passage-profile-v1.js';
// No asset or world writer here: the parent commits the ONE selected placement.
export function mountSculptObjectPassageControlsV1({root,getSelected,resolve,imageFor,assetFor,onCommit,onTerrainAppuis=null,modelFor=()=>null,onSaveModel=null}){
 if(!root)return null;
 const q=id=>root.querySelector('[data-passage="'+id+'"]');
 const dialog=q('dialog'),canvas=q('canvas'),ctx=canvas.getContext('2d');
 let selection=null,draft=null,art=null,rect=null,stroke=null,history=[],redo=[],token=0,sectionIndex=0;
 const copy=p=>JSON.parse(JSON.stringify(p));
 const key=o=>o&&o.id+'|'+o.visual?.assetId;
 const compatible=o=>!!o&&['bridge','stairs'].includes(o.kind)&&!assetFor(o.visual?.assetId)?.animation;
 function current(){const placed=getSelected();return placed&&resolve(placed);}
 function sync(){
  const o=current();root.hidden=!compatible(o);
  if(!dialog.hidden&&key(o)!==selection)close();
  q('summary').textContent=o?.passageProfile?'Personnalisé':'Automatique';
  q('model-save').hidden=!onSaveModel;
  q('model-load').hidden=!onSaveModel;
  q('model-load').disabled=!o||!modelFor(o.objectDefinitionId,o.visual?.assetId);
  q('terrain-appuis').hidden=!(onTerrainAppuis&&o?.kind==='stairs');
 }
 function close(){token++;if(dialog.open&&dialog.close)dialog.close();dialog.hidden=true;draft=null;stroke=null;selection=null;}
 dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
 function redraw(){
  if(!draft||!art)return;
  const w=canvas.width,h=canvas.height;
  ctx.clearRect(0,0,w,h);
  const aw=art.naturalWidth??art.width,ah=art.naturalHeight??art.height;
  const scale=Math.min(w/aw,h/ah);
  rect={x:(w-aw*scale)/2,y:(h-ah*scale)/2,w:aw*scale,h:ah*scale};
  ctx.drawImage(art,rect.x,rect.y,rect.w,rect.h);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
   const bits=Number(draft.rows[y][x]),left=rect.x+x*rect.w/N,top=rect.y+y*rect.h/N;
   if(bits&3){ctx.fillStyle=bits&1?'rgba(45,220,123,.48)':'rgba(243,67,86,.50)';ctx.fillRect(left,top,rect.w/N,rect.h/N);}
   if(bits&4){
    const cw=rect.w/N,ch=rect.h/N;
    ctx.fillStyle='rgba(99,154,255,.65)';
    // Keep both authored meanings visible when occlusion shares a cell
    // with walk/block. The split is visual only, never a partial mask.
    if(bits&3){ctx.beginPath();ctx.moveTo(left+cw,top);ctx.lineTo(left+cw,top+ch);ctx.lineTo(left,top+ch);ctx.closePath();ctx.fill();}
    else ctx.fillRect(left,top,cw,ch);
   }
  }
  const multi=draft.version===2;
  q('mode').value=multi?'sections':'simple';
  if(!multi)q('section-controls').hidden=true;
  q('width').disabled=multi;
  q('simple-width').hidden=multi;
  q('point-help').hidden=!multi;
  q('point-tools').hidden=!multi;
  q('point-edit').textContent=q('tool').value==='points'?'Revenir au pinceau':'Modifier le contour';
  q('point-edit').setAttribute('aria-pressed',String(q('tool').value==='points'));
  for(const opt of q('tool').options){
   if(['a','b'].includes(opt.value))opt.disabled=multi;
   if(opt.value==='points')opt.hidden=opt.disabled=!multi;
  }
  if(q('tool').selectedOptions[0]?.disabled)q('tool').value='walk';
  if(multi){
   sectionIndex=Math.min(sectionIndex,draft.sections.length-1);
   const select=q('section-index');
   select.replaceChildren(...draft.sections.map((s,i)=>new Option((i===0?'Entrée':i===draft.sections.length-1?'Sortie':'Section '+(i+1))+' · '+Math.round(s.t*100)+' %',String(i))));
   select.value=String(sectionIndex);
   q('section-add').disabled=draft.sections.length>=12;
   const endpoint=sectionIndex===0||sectionIndex===draft.sections.length-1;
   q('section-remove').disabled=endpoint;
   q('remove-point').disabled=endpoint;
   q('point-count').textContent=String(draft.sections.length*2)+' points';
   const physical=draft.sections[0].support!==undefined;
   q('physical-controls').hidden=current()?.kind!=='bridge';
   q('physical-enable').checked=physical;
   q('physical-settings').hidden=!physical;
   q('physical-left').disabled=endpoint;q('physical-right').disabled=endpoint;
   q('physical-left').value=String(Math.round((draft.sections[sectionIndex].support?.left??-.5)*100));
   q('physical-right').value=String(Math.round((draft.sections[sectionIndex].support?.right??.5)*100));
   q('section-position').disabled=endpoint;
   q('section-position').min=String(endpoint?0:Math.ceil((draft.sections[sectionIndex-1].t+.015)*100));
   q('section-position').max=String(endpoint?100:Math.floor((draft.sections[sectionIndex+1].t-.015)*100));
   q('section-position').value=String(draft.sections[sectionIndex].t*100);
   const preview=q('physical-preview'),pc=preview.getContext('2d');
   const px=s=>20+s.t*(preview.width-40),py=v=>preview.height/2+v*(preview.height-18)/3;
   pc.clearRect(0,0,preview.width,preview.height);
   pc.strokeStyle='#7e9c99';pc.setLineDash([4,3]);pc.strokeRect(20,py(-.5),preview.width-40,py(.5)-py(-.5));pc.setLineDash([]);
   pc.beginPath();
   const outline=[...draft.sections.map(s=>[px(s),py(s.support?.left??-.5)]),...draft.sections.slice().reverse().map(s=>[px(s),py(s.support?.right??.5)])];
   outline.forEach(([x,y],i)=>pc[i?'lineTo':'moveTo'](x,y));pc.closePath();pc.fillStyle='rgba(45,220,123,.32)';pc.fill();pc.strokeStyle='#4ade80';pc.stroke();
   draft.sections.forEach((s,i)=>{pc.beginPath();pc.moveTo(px(s),py(s.support?.left??-.5));pc.lineTo(px(s),py(s.support?.right??.5));pc.strokeStyle=i===sectionIndex?'#fff':'#ffe27a';pc.stroke();});
   const at=p=>({x:rect.x+p.x*rect.w,y:rect.y+p.y*rect.h});
   const line=(points,closed=false)=>{
    ctx.beginPath();points.map(at).forEach((p,i)=>ctx[i?'lineTo':'moveTo'](p.x,p.y));
    if(closed)ctx.closePath();ctx.stroke();
   };
   const valid=!!normalizeObjectPassageProfileV1(draft);
   q('contour-warning').hidden=valid;
   ctx.save();ctx.strokeStyle=valid?'#ffe27a':'#ff6576';ctx.lineWidth=2;
   line([...draft.sections.map(s=>s.left),...draft.sections.slice().reverse().map(s=>s.right)],true);
   // Only the contour and touch handles are shown; internal sections remain
   // an implementation detail. Painting tools do not capture point handles.
   const editing=q('tool').value==='points';
   if(editing){
    const scale=canvas.width/Math.max(1,canvas.getBoundingClientRect().width);
    const radius=Math.min(19,Math.max(8,8*scale));
    for(const [i,s] of draft.sections.entries()){
     for(const side of ['left','right']){
      const a=at(s[side]);ctx.fillStyle=i===sectionIndex?'#fff':'#ffe27a';ctx.strokeStyle='#40351d';ctx.lineWidth=2;
      ctx.beginPath();ctx.arc(a.x,a.y,radius,0,Math.PI*2);ctx.fill();ctx.stroke();
     }
    }
    if(draft.sections.length<12)for(const p of addHandles()){
     const a=at(p);ctx.fillStyle='#253b39';ctx.strokeStyle='#ffe27a';ctx.lineWidth=2;
     ctx.beginPath();ctx.arc(a.x,a.y,radius*.85,0,Math.PI*2);ctx.fill();ctx.stroke();
     ctx.fillStyle='#ffe27a';ctx.font='bold '+Math.round(radius*1.6)+'px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('+',a.x,a.y);
    }
   }
   ctx.restore();
  }else{
  q('contour-warning').hidden=true;
  const dx=draft.b.x-draft.a.x,dy=draft.b.y-draft.a.y,len=Math.hypot(dx,dy)||1;
  const ox=-dy/len*draft.width/2,oy=dx/len*draft.width/2;
  const corners=[{x:draft.a.x+ox,y:draft.a.y+oy},{x:draft.b.x+ox,y:draft.b.y+oy},
   {x:draft.b.x-ox,y:draft.b.y-oy},{x:draft.a.x-ox,y:draft.a.y-oy}];
  ctx.save();ctx.beginPath();ctx.rect(rect.x,rect.y,rect.w,rect.h);ctx.clip();
  ctx.beginPath();for(let i=0;i<corners.length;i++){const p=corners[i];ctx[i?'lineTo':'moveTo'](rect.x+p.x*rect.w,rect.y+p.y*rect.h);}
  ctx.closePath();ctx.strokeStyle='#ffe27a';ctx.lineWidth=1;ctx.setLineDash([5,4]);ctx.stroke();ctx.restore();
  ctx.strokeStyle='#ffe27a';ctx.lineWidth=2;ctx.beginPath();
  ctx.moveTo(rect.x+draft.a.x*rect.w,rect.y+draft.a.y*rect.h);
  ctx.lineTo(rect.x+draft.b.x*rect.w,rect.y+draft.b.y*rect.h);ctx.stroke();
  for(const name of ['a','b']){const p=draft[name],x=rect.x+p.x*rect.w,y=rect.y+p.y*rect.h;
   ctx.fillStyle='#ffe27a';ctx.beginPath();ctx.arc(x,y,7,0,Math.PI*2);ctx.fill();
   ctx.fillStyle='#222';ctx.font='bold 11px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(name.toUpperCase(),x,y);}
  }
  q('width').value=String(Math.round(draft.width*100));q('occlusion-mode').value=draft.occlusionMode;
  q('undo').disabled=!history.length;q('redo').disabled=!redo.length;
 }
 function checkpoint(){history.push(copy(draft));if(history.length>30)history.shift();redo=[];}
 function addHandles(){
  const out=[];
  if(draft?.version!==2)return out;
  for(let i=0;i<draft.sections.length-1;i++){
   const a=draft.sections[i],b=draft.sections[i+1];
   if(b.t-a.t<.03)continue;
   for(const side of ['left','right'])out.push({i,side,x:(a[side].x+b[side].x)/2,y:(a[side].y+b[side].y)/2});
  }
  return out;
 }
 function pointDistance(p,q){
  const box=canvas.getBoundingClientRect();
  return Math.hypot((p.x-q.x)*rect.w*box.width/canvas.width,(p.y-q.y)*rect.h*box.height/canvas.height);
 }
 function closest(p,items){
  let best=null,dist=Infinity;
  for(const item of items){const d=pointDistance(p,item);if(d<dist){best=item;dist=d;}}
  return dist<=20?best:null;
 }
 function insertSection(i){
  if(draft?.version!==2||draft.sections.length>=12)return false;
  const a=draft.sections[i],b=draft.sections[i+1];
  if(!a||!b||b.t-a.t<.03)return false;
  const mid=(p,q)=>({x:(p.x+q.x)/2,y:(p.y+q.y)/2});
  draft.sections.splice(i+1,0,{t:(a.t+b.t)/2,left:mid(a.left,b.left),right:mid(a.right,b.right),
   ...(a.support?{support:{left:(a.support.left+b.support.left)/2,right:(a.support.right+b.support.right)/2}}:{})});
  sectionIndex=i+1;return true;
 }
 function paint(p){
  const tool=q('tool').value;
  if(tool==='occlusion')draft.occlusionMode='painted';
  if(tool==='a'||tool==='b'){draft[tool]={x:p.x,y:p.y};return;}
  if(tool==='points')return;
  const radius=Number(q('brush').value)||1,cx=Math.floor(p.x*N),cy=Math.floor(p.y*N);
  const rows=draft.rows.map(s=>s.split(''));
  for(let y=Math.max(0,cy-radius+1);y<=Math.min(N-1,cy+radius-1);y++)
   for(let x=Math.max(0,cx-radius+1);x<=Math.min(N-1,cx+radius-1);x++){
    if(Math.hypot(x-cx,y-cy)>radius-.5)continue;
    const v=Number(rows[y][x]);
    rows[y][x]=String(tool==='walk'?(v&4)|1:tool==='block'?(v&4)|2:tool==='occlusion'?v|4:0);
   }
  draft.rows=rows.map(s=>s.join(''));
 }
 function point(e,allowOutside=false){
  if(!rect)return null;
  const box=canvas.getBoundingClientRect();
  const x=((e.clientX-box.left)*canvas.width/box.width-rect.x)/rect.w;
  const y=((e.clientY-box.top)*canvas.height/box.height-rect.y)/rect.h;
  if(allowOutside)return {x:Math.max(0,Math.min(1,x)),y:Math.max(0,Math.min(1,y))};
  return x>=0&&x<1&&y>=0&&y<1?{x,y}:null;
 }
 canvas.addEventListener('pointerdown',e=>{
  if(!draft||stroke!==null)return;
  const p=point(e);if(!p)return;
  if(draft.version===2&&q('tool').value==='points'){
   const handles=draft.sections.flatMap((s,i)=>['left','right'].map(side=>({...s[side],i,side})));
   const hit=closest(p,[...handles.map(h=>({...h,kind:'point'})),...(draft.sections.length<12?addHandles().map(h=>({...h,kind:'plus'})):[])]);
   const handle=hit?.kind==='point'?hit:null,plus=hit?.kind==='plus'?hit:null;
   if(!handle&&!plus){q('status').textContent='Glisse un point jaune ou touche un + sur le contour.';return;}
   if(plus&&draft.sections.length>=12)return;
   e.preventDefault();canvas.setPointerCapture(e.pointerId);checkpoint();
   if(plus){if(!insertSection(plus.i))return;stroke={id:e.pointerId,p,handle:{i:sectionIndex,side:plus.side},offset:{x:plus.x-p.x,y:plus.y-p.y}};}
   else{sectionIndex=handle.i;stroke={id:e.pointerId,p,handle,offset:{x:handle.x-p.x,y:handle.y-p.y}};}
   redraw();return;
  }
  e.preventDefault();canvas.setPointerCapture(e.pointerId);checkpoint();stroke={id:e.pointerId,p};paint(p);redraw();
 });
 canvas.addEventListener('pointermove',e=>{if(stroke?.id!==e.pointerId||!draft)return;const p=point(e,!!stroke.handle);if(!p)return;
  if(stroke.handle){
   const {i,side}=stroke.handle,clamp=v=>Math.max(0,Math.min(1,v));
   draft.sections[i][side]={x:clamp(p.x+stroke.offset.x),y:clamp(p.y+stroke.offset.y)};stroke.p=p;redraw();return;
  }
  if(['a','b'].includes(q('tool').value)){paint(p);stroke.p=p;redraw();return;}
  const a=stroke.p,steps=Math.max(1,Math.ceil(Math.hypot(p.x-a.x,p.y-a.y)*N*2));
  for(let i=1;i<=steps;i++)paint({x:a.x+(p.x-a.x)*i/steps,y:a.y+(p.y-a.y)*i/steps});
  stroke.p=p;redraw();});
 for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,e=>{if(stroke?.id===e.pointerId)stroke=null;});
 q('mode').addEventListener('change',()=>{
  if(!draft)return;
  const want=q('mode').value==='sections';
  if(want===(draft.version===2))return;
  checkpoint();
  if(want){
   const dx=draft.b.x-draft.a.x,dy=draft.b.y-draft.a.y,len=Math.hypot(dx,dy)||1;
   const ox=-dy/len*draft.width/2,oy=dx/len*draft.width/2,clamp=v=>Math.max(0,Math.min(1,v));
   draft.sections=[draft.a,draft.b].map((p,t)=>({t,left:{x:clamp(p.x-ox),y:clamp(p.y-oy)},right:{x:clamp(p.x+ox),y:clamp(p.y+oy)}}));
   draft.version=2;sectionIndex=0;q('tool').value='points';q('status').textContent='Glisse les points jaunes. Touche un + pour ajouter une paire de points.';
  }else{
   const mid=s=>({x:(s.left.x+s.right.x)/2,y:(s.left.y+s.right.y)/2});
   draft.a=mid(draft.sections[0]);draft.b=mid(draft.sections.at(-1));delete draft.sections;draft.version=1;q('tool').value='a';
  }
  redraw();
 });
 q('section-index').addEventListener('change',()=>{sectionIndex=Number(q('section-index').value);redraw();});
 q('section-add').addEventListener('click',()=>{
  if(draft?.version!==2||draft.sections.length>=12)return;
  const i=Math.min(sectionIndex,draft.sections.length-2);
  if(draft.sections[i+1].t-draft.sections[i].t<.03)return;
  checkpoint();insertSection(i);redraw();
 });
 function removeSelectedPair(){
  if(draft?.version!==2||sectionIndex===0||sectionIndex===draft.sections.length-1)return;
  checkpoint();draft.sections.splice(sectionIndex,1);sectionIndex--;redraw();
 }
 q('section-remove').addEventListener('click',removeSelectedPair);
 q('remove-point').addEventListener('click',removeSelectedPair);
 q('tool').addEventListener('change',()=>redraw());
 q('point-edit').addEventListener('click',()=>{if(draft?.version!==2)return;q('tool').value=q('tool').value==='points'?'walk':'points';redraw();});
 q('expert-toggle').addEventListener('click',()=>{const panel=q('section-controls');panel.hidden=!panel.hidden;q('expert-toggle').setAttribute('aria-expanded',String(!panel.hidden));});
 q('section-position').addEventListener('change',()=>{
  if(draft?.version!==2||sectionIndex===0||sectionIndex===draft.sections.length-1)return;
  const t=Number(q('section-position').value)/100;
  if(!Number.isFinite(t)||t-draft.sections[sectionIndex-1].t<.015||draft.sections[sectionIndex+1].t-t<.015){redraw();return;}
  checkpoint();draft.sections[sectionIndex].t=t;redraw();
 });
 q('physical-enable').addEventListener('change',()=>{
  if(draft?.version!==2||current()?.kind!=='bridge')return;
  checkpoint();
  for(const s of draft.sections){if(q('physical-enable').checked)s.support={left:-.5,right:.5};else delete s.support;}
  redraw();
 });
 for(const side of ['left','right'])q('physical-'+side).addEventListener('change',()=>{
  if(draft?.version!==2||sectionIndex===0||sectionIndex===draft.sections.length-1||!draft.sections[sectionIndex].support)return;
  const v=Number(q('physical-'+side).value)/100;
  const old=draft.sections[sectionIndex].support;
  if(!Number.isFinite(v)||v< -1.5||v>1.5||(side==='left'?(v>-.05||old.right-v<.2):(v<.05||v-old.left<.2))){redraw();return;}
  checkpoint();old[side]=v;redraw();
 });
 q('undo').addEventListener('click',()=>{if(history.length){redo.push(copy(draft));draft=history.pop();redraw();}});
 q('redo').addEventListener('click',()=>{if(redo.length){history.push(copy(draft));draft=redo.pop();redraw();}});
 q('width').addEventListener('change',()=>{if(!draft)return;checkpoint();draft.width=Number(q('width').value)/100;redraw();});
 q('occlusion-mode').addEventListener('change',()=>{if(!draft)return;checkpoint();draft.occlusionMode=q('occlusion-mode').value;redraw();});
 q('clear').addEventListener('click',()=>{if(!draft)return;checkpoint();draft.rows=Array(N).fill('0'.repeat(N));redraw();});
 q('open').addEventListener('click',async()=>{
  const o=current();if(!compatible(o))return;
  const mine=++token;selection=key(o);history=[];redo=[];rect=null;art=null;
  q('section-controls').hidden=true;q('expert-toggle').setAttribute('aria-expanded','false');q('contour-warning').hidden=true;
  sectionIndex=0;draft=copy(o.passageProfile??blankObjectPassageProfileV1(o.visual.assetId,{vertical:o.visual.bridgeArtOrientation==='vertical'||o.visual.assetId.includes('.vertical.'),stairs:o.kind==='stairs'}));
  dialog.hidden=false;if(dialog.showModal&&!dialog.open)dialog.showModal();q('save').disabled=true;q('model-save').disabled=true;q('model-load').disabled=true;q('status').textContent='Chargement du sprite…';
  let img=imageFor(o.visual.assetId);
  try{if(img?.decode)await img.decode();}catch{}
  if(mine!==token)return;
  img=imageFor(o.visual.assetId);
  if(!img||(img instanceof Image&&!img.complete)||!(img.naturalWidth??img.width)){q('status').textContent='Image indisponible : aucun changement enregistré.';return;}
  art=img;q('tool').value='walk';redraw();q('save').disabled=false;q('model-save').disabled=false;q('model-load').disabled=!modelFor(o.objectDefinitionId,o.visual.assetId);q('status').textContent='Peins les zones sur l’image. Pour modifier le contour, choisis les points multiples.';
 });
 q('cancel').addEventListener('click',close);
 q('terrain-appuis').addEventListener('click',()=>{if(current()?.kind==='stairs'&&onTerrainAppuis){close();onTerrainAppuis();}});
 function commit(remove=false){
  const o=current(),placed=getSelected();if(!compatible(o)||!placed||(selection&&key(o)!==selection))return;
  const p=remove?null:normalizeObjectPassageProfileV1(draft);
  if(!remove&&!p){q('status').textContent=draft?.version===2?'Le contour se croise : déplace les points jaunes pour que les bords ne se coupent pas.':'A et B doivent être distincts ; vérifie les réglages.';return;}
  const old=placed.overrides?.passageProfiles??[];
  const next=old.filter(v=>v.assetId!==o.visual.assetId);
  if(p&&next.length>=16){q('status').textContent='Limite de 16 variantes configurées.';return;}
  if(p)next.push(p);
  try{
   onCommit({passageProfiles:next});
   const saved=current()?.passageProfile??null;
   if(JSON.stringify(saved)!==JSON.stringify(p))throw Error('Profil non appliqué à l’objet : aucun succès annoncé.');
   close();sync();
  }catch(error){q('status').textContent=error.message;}
 }
 q('model-save').addEventListener('click',async()=>{
  if(!onSaveModel||!draft||q('model-save').disabled)return;
  const o=current(),profile=normalizeObjectPassageProfileV1(draft);
  if(!o||key(o)!==selection||!profile){q('status').textContent='Corrige le profil avant de l’enregistrer comme modèle.';return;}
  const mine=token;q('model-save').disabled=true;
  try{
   await onSaveModel(o.objectDefinitionId,profile);
   if(mine===token){q('status').textContent='Modèle enregistré dans la bibliothèque. Enregistre aussi cet objet si souhaité.';q('model-load').disabled=false;}
  }catch(error){if(mine===token)q('status').textContent=error.message;}
  finally{if(mine===token)q('model-save').disabled=false;}
 });
 q('model-load').addEventListener('click',()=>{
  const o=current(),profile=o&&modelFor(o.objectDefinitionId,o.visual?.assetId);
  if(!draft||!profile||key(o)!==selection)return;
  checkpoint();draft=copy(profile);sectionIndex=0;redraw();q('status').textContent='Modèle chargé. Enregistre le profil pour appliquer à cet objet.';
 });
 q('save').addEventListener('click',()=>commit());
 q('reset').addEventListener('click',()=>commit(true));
 return Object.freeze({sync,close});
}
