// Rain or snow over the 2.5D view, in screen pixels. The drops follow the map
// (pan) so that walking crosses them instead of dragging them along.
const seeds=Array.from({length:260},(_,i)=>{const r=n=>{const v=Math.sin(i*n+n)*43758.5453;return v-Math.floor(v);};return [r(12.9898),r(78.233),r(37.719)];});
const wrap=(v,size)=>((v%size)+size)%size;
export function drawSculptWeatherV1(ctx,{weather,interior=false,width,height,dpr=1,pan,timeSeconds}){
 const kind=weather?.precipitation,rain=kind==='rain';
 if(interior||(!rain&&kind!=='snow')||!(width>0&&height>0))return 0;
 const count=Math.min(seeds.length,Math.round(width*height/2600*weather.intensityPct/50)),W=width+60,H=height+60,wind=weather.windPct/50;
 ctx.save();ctx.setTransform(dpr,0,0,dpr,0,0);
 if(rain){ctx.strokeStyle='rgba(205,222,245,.5)';ctx.lineWidth=1.2;}else ctx.fillStyle='rgba(255,255,255,.9)';
 ctx.beginPath();
 for(let i=0;i<count;i++){
  const [a,b,c]=seeds[i],near=.6+.6*c,fall=(rain?620:46)*near,drift=(rain?150:34)*wind*near;
  const sway=rain?0:Math.sin(timeSeconds*(.7+c)+i)*9;
  const x=wrap(a*W+drift*timeSeconds+sway+pan.x*near,W)-30,y=wrap(b*H+fall*timeSeconds+pan.y*near,H)-30;
  if(rain){const long=15*near;ctx.moveTo(x,y);ctx.lineTo(x-long*drift/fall,y-long);}
  else{const r=1.1+1.7*c;ctx.moveTo(x+r,y);ctx.arc(x,y,r,0,6.2832);}
 }
 if(rain)ctx.stroke();else ctx.fill();
 ctx.restore();return count;
}
