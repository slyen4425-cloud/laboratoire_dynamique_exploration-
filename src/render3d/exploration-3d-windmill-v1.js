// The windmill, repainted in volume and validated by the author on 2026-12-24.
// Its sails turn with the wind of the map.
const SUN=[-.45,.75,.5].map((v,_i,a)=>v/Math.hypot(...a));
// The small pictures share one sheet: [x, y, width, height] of 1024 x 512.
const SHEET={grass:[0,0,320,320],sail:[324,0,204,404],door:[532,0,240,372],hub:[776,0,240,240],step:[776,244,224,100],
 stone:[776,348,208,112],wood:[0,324,160,160],arch:[164,412,512,64]};
const HUB=3.42,TURNS={front:0,three_quarters_left:.55,three_quarters_right:-.55};
export const EXPLORATION_WINDMILL_WIDTH_3D_V1=7.7; // of the whole square drawing
export function explorationWindmill3DV1(assetId){
 const view=/(?:^|\.)animation\.windmill\.([a-z_]+)\.01$/.exec(String(assetId??''))?.[1];
 return Object.hasOwn(TURNS,view??'')?{name:'windmill',turn:TURNS[view]}:null;
}
export const explorationWindmillPictures3DV1=()=>['mur','toit','details'].map(name=>'buildings/moulin_'+name);
export function buildExplorationWindmill3DV1(_name,[wall,roof,details],_filled,THREE){
 const T=THREE,part=(picture,more)=>({picture,position:[],uv:[],tone:[],...more});
 const walls=part(wall),tiles=part(roof),fixed=part(details),sails=part(details,{spin:[0,HUB]}),ground=part(details,{soft:true}),leaves=part(null,{soft:true});
 const rotor=new T.Matrix4().compose(new T.Vector3(0,HUB,1.68),new T.Quaternion(),new T.Vector3(.9,.9,1));
 // Appends a shape, with its light painted in; `cut` is its place on the sheet.
 const n=new T.Vector3(),p=new T.Vector3(),turned=new T.Matrix3();
 function add(to,geometry,{cut=null,at=[0,0,0],spin=0,inside=null,color=null}={}){
  const flat=geometry.index?geometry.toNonIndexed():geometry,m=new T.Matrix4().makeTranslation(...at);
  if(inside)m.premultiply(new T.Matrix4().makeRotationZ(spin)).premultiply(inside);
  turned.getNormalMatrix(m);
  const {position,normal,uv}=flat.attributes;
  for(let i=0;i<position.count;i++){
   p.fromBufferAttribute(position,i).applyMatrix4(m);n.fromBufferAttribute(normal,i).applyMatrix3(turned).normalize();
   const light=color?1:.74+.42*Math.max(0,n.x*SUN[0]+n.y*SUN[1]+n.z*SUN[2]);
   to.position.push(p.x,p.y,p.z);
   to.tone.push(...(color?[color.r,color.g,color.b]:[light,light,light]));
   const u=uv?.getX(i)??0,v=uv?.getY(i)??0;
   if(cut){const [x,y,w,h]=SHEET[cut];to.uv.push((x+2+u*(w-4))/1024,1-(y+2+(1-v)*(h-4))/512);}else to.uv.push(u,v);
  }
 }
 const lathe=(points,sides)=>new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),sides,Math.PI,Math.PI*2);
 const chance=i=>{const x=Math.sin(i*91.7+13.1)*43758.5;return x-Math.floor(x);};

 // Grass and stones.
 const lawn=new T.CircleGeometry(2.3,48),g=lawn.attributes.position;
 for(let i=1;i<g.count;i++){const a=Math.atan2(g.getY(i),g.getX(i)),e=1+.05*Math.sin(a*7)+.035*Math.sin(a*13+1);g.setXY(i,g.getX(i)*e,g.getY(i)*e);}
 add(ground,lawn.rotateX(-Math.PI/2),{cut:'grass',at:[0,.06,0]});
 [[1,1.5,.27],[-1.75,.3,.2],[1.8,.2,.18],[-.85,-1.4,.24],[1.05,-1.25,.2],[-.72,1.72,.11],[.66,1.95,.09]].forEach(([x,z,r],i)=>{
  const stone=new T.IcosahedronGeometry(r,1),s=stone.attributes.position;
  for(let j=0;j<s.count;j++){const h=1+.16*Math.sin(s.getX(j)*31+s.getY(j)*17+s.getZ(j)*23+i);s.setXYZ(j,s.getX(j)*h,s.getY(j)*h*.68,s.getZ(j)*h);}
  stone.computeVertexNormals();add(ground,stone,{cut:'stone',at:[x,r*.35,z]});
 });
 // Bushes, leaf by leaf in the greens of the drawing, with a few daisies.
 const leaf=new T.Shape();leaf.moveTo(0,-1);leaf.quadraticCurveTo(.75,-.2,0,1);leaf.quadraticCurveTo(-.75,-.2,0,-1);
 const blade=new T.ShapeGeometry(leaf,2),greens=[0x2f5a14,0x4a7a1a,0x6c9a22,0x8fb82c,0xb4cf45].map(c=>new T.Color(c)),white=new T.Color(0xf6f1dc),yellow=new T.Color(0xe9b52d),o=new T.Object3D();
 for(const [x,z,r,seed] of [[-1.35,.95,.52,1],[1.4,.88,.55,2],[-1.5,-.55,.34,3],[1.48,-.72,.36,4],[.3,-1.52,.36,5]]){
  for(let i=0,count=Math.round(150+r*260);i<count;i++){
   const b=i%5,a=b*1.7+seed,d=b?r*.62:0,q=r*(b?.52:.72),v=chance(i*7+seed)*2-1,f=chance(i*13+seed)*Math.PI*2,s=Math.sqrt(1-v*v);
   const dir=[s*Math.cos(f),Math.abs(v)*(i%4?1:-.6),s*Math.sin(f)],size=.065+.035*chance(i*5);
   o.position.set(x+Math.cos(a)*d+dir[0]*q,q*.7+(b?0:r*.18)+dir[1]*q*.85,z+Math.sin(a)*d+dir[2]*q);
   o.lookAt(o.position.x+dir[0],o.position.y+dir[1]+.5,o.position.z+dir[2]);o.rotateZ(chance(i*3+seed)*Math.PI*2);
   o.scale.set(size,size*1.15,size);o.updateMatrix();
   add(leaves,blade,{inside:o.matrix,color:greens[Math.max(0,Math.min(4,Math.floor(dir[1]*3+1+chance(i*11)*1.6)))]});
  }
  for(let i=0;i<5;i++){
   const a=i*1.9+seed,px=x+Math.cos(a)*r*.95,pz=z+Math.sin(a)*r*.95,py=r*(.85+.45*chance(i+seed*7));
   for(let j=0;j<5;j++)add(leaves,new T.OctahedronGeometry(.03),{color:white,at:[px+Math.cos(j*1.256)*.035,py,pz+Math.sin(j*1.256)*.035]});
   add(leaves,new T.OctahedronGeometry(.026),{color:yellow,at:[px,py+.015,pz]});
  }
 }
 // Tower, door and its stone arch, pressed on the curve of the wall.
 const radius=y=>1.22-.2*Math.min(1,y/2.75);
 add(walls,lathe([[1.26,0],[1.22,.12],...[.9,1.8,2.8].map(y=>[radius(y),y])],48));
 const press=(shape,out)=>{
  const s=shape.attributes.position;for(let i=0;i<s.count;i++)s.setZ(i,Math.sqrt(Math.max(0,radius(s.getY(i))**2-s.getX(i)**2))+out);
  shape.computeVertexNormals();return shape;
 };
 const door=new T.PlaneGeometry(.68,.9,12,18),d=door.attributes;
 for(let i=0;i<d.position.count;i++){
  const y=d.position.getY(i)+.69;let x=d.position.getX(i);
  if(y>.8)x*=Math.sqrt(Math.max(0,.34**2-(y-.8)**2))/.34;
  d.position.setXY(i,x,y);d.uv.setXY(i,(x+.34)/.68,(y-.24)/.9);
 }
 add(fixed,press(door,.012),{cut:'door'});
 const arch=new T.PlaneGeometry(1,1,60,2),a=arch.attributes,side=.56,round=Math.PI*.34;
 for(let i=0;i<a.position.count;i++){
  const along=a.uv.getX(i)*(side*2+round),r=.33+a.uv.getY(i)*.17;
  if(along<side)a.position.setXY(i,-r,.24+along);
  else if(along<side+round){const t=Math.PI*(1-(along-side)/round);a.position.setXY(i,r*Math.cos(t),.8+r*Math.sin(t));}
  else a.position.setXY(i,r,.8-(along-side-round));
 }
 add(fixed,press(arch,.07),{cut:'arch'});
 for(let i=0;i<3;i++)add(fixed,new T.BoxGeometry(.78+i*.16,.09,.24),{cut:'step',at:[0,.23-i*.085,1.31+i*.2]});
 // Pointed dome, in overlapping rows of tiles.
 const dome=t=>[1.48*Math.cos(t*1.47)**.85*(1-.08*t),2.76+1.45*t**.95],rows=[[1.02,2.72],[1.52,2.66],[1.51,2.76]];
 for(let i=1;i<=6;i++){const [r,y]=dome((i-.35)/6);rows.push([r+.045,y],dome(i/6));}
 add(tiles,lathe([...rows,[.06,4.26],[0,4.28]],40));
 const wood={cut:'wood'};
 add(fixed,new T.SphereGeometry(.11,12,8),{...wood,at:[0,4.3,0]});
 add(fixed,new T.CylinderGeometry(.14,.17,.75,12).rotateX(Math.PI/2),{...wood,at:[0,HUB,1.28]});
 // Sails.
 const sail=(shape,cut,at,spin=0)=>add(sails,shape,{cut,at,spin,inside:rotor});
 for(let i=0;i<4;i++){
  const turn=i*Math.PI/2,bar=(w,h,deep,x,y,z)=>sail(new T.BoxGeometry(w,h,deep),'wood',[x,y,z],turn);
  bar(.09,2.05,.08,-.36,1.22,-.01);sail(new T.PlaneGeometry(.82,1.66),'sail',[.01,1.43,.04],turn);
  for(const x of [-.37,.39])bar(.055,1.66,.075,x,1.43,.02);
  for(const y of [.62,1.43,2.24])bar(.8,.055,.07,.01,y,.02);
  bar(.13,.7,.1,0,.34,-.02);
 }
 sail(new T.CylinderGeometry(.33,.33,.14,24).rotateX(Math.PI/2),'wood',[0,0,.02]);
 sail(new T.CircleGeometry(.36,32),'hub',[0,0,.1]);sail(new T.SphereGeometry(.12,16,10),'hub',[0,0,.08]);
 return [walls,tiles,fixed,ground,leaves,sails];
}
