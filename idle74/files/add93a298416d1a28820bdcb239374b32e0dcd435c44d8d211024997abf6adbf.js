(function(){
'use strict';
window.createValleyCamera=function(scene){
 let frame=[80,45,420,440],floor=0;const pointers=new Map();let safeBottom=null;let map=null,box=null,target=null,labMap=null,labScale=0,labBase=new WeakMap(),drag=null,pinch=null,moved=false,suppressUntil=0,raf=0;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 // The map may pan past its edges by the space the floating top bar, bottom bar and side buttons cover (screen px),
 // so towns at the very top or bottom can still be brought into a clear, tappable spot.
 const PAD={top:0,bottom:0,side:0};  // at rest the map fills the screen to its edges on all sides
 // While dragging, the map can be pulled a little further with resistance (rubber band) and springs back on release.
 const STRETCH=60,GIVE=.35;
 function bounds(b){const H=scene.clientHeight,W=scene.clientWidth,h=clamp(b.h,frame[3]/4,Math.min(frame[3],frame[2]*H/W)),w=h*W/H,free=safeBottom===null,side=free?PAD.side*w/W:0;
    return {x:clamp(b.x,frame[0]-side,frame[0]+frame[2]-w+side),y:clamp(b.y,frame[1]-(free?PAD.top*h/H:h*150/H),frame[1]+frame[3]-h*(free?1:safeBottom/H)+(free?(PAD.bottom+floor)*h/H:0)),w,h};}
 function sized(){return scene.clientWidth>0&&scene.clientHeight>0;}
 // The painted map picture and the weather sit in their own layers (see app.js render): the picture is only moved by a GPU transform,
 // so caravans and weather never make the phone redraw the 4096 px map (iPhones redraw a whole SVG for any change inside it).
 function layers(){if(!scene.querySelector)return;const W=scene.clientWidth,H=scene.clientHeight,sx=W/box.w,sy=H/box.h,img=scene.querySelector('.terrain-layer');
  if(img){const [fx,fy]=img.dataset.frame.split(' ').map(Number),k=+img.dataset.k||1;img.style.transform='translate3d('+((fx-box.x)*sx).toFixed(2)+'px,'+((fy-box.y)*sy).toFixed(2)+'px,0) scale('+(sx/k).toFixed(6)+','+(sy/k).toFixed(6)+')';}
  const amb=scene.querySelector('.ambient-layer');if(amb)place(amb,sx,sy);}
 // Flashing fix (2026-12-10): changing an SVG's viewBox makes the phone redraw the whole layer, and its pictures (caravans, town
 // buttons) can show blank for a moment while redrawn. A pan (same zoom) now only moves the layer with a GPU transform, like the
 // map picture: nothing is redrawn. The viewBox is set again only when the zoom really changes.
 // Flashing fix 2 (2026-12-10, live phone check): with overflow visible the layer was as big as ALL its content times the zoom, the
 // phone ran out of tile memory ("tile memory limits exceeded") and dropped caravans and walkers for a frame. Each layer is now the
 // screen plus a fixed MARGIN on every side, clipped: its size never grows with zoom. A pan moves it inside that margin; past it, redraw.
 const anchors=new WeakMap();
 function place(svg,sx,sy){const W=scene.clientWidth,H=scene.clientHeight,a=anchors.get(svg);
  if(a&&Math.abs(a.w-box.w)<=a.w*1e-6&&Math.abs(a.h-box.h)<=a.h*1e-6&&a.W===W&&a.H===H){const tx=(a.x-box.x)*sx,ty=(a.y-box.y)*sy;
   if(Math.abs(tx)<=a.M&&Math.abs(ty)<=a.M){svg.style.transform='translate3d('+tx.toFixed(2)+'px,'+ty.toFixed(2)+'px,0)';return;}}
  const M=Math.round(Math.max(W,H)*.4),mx=M/sx,my=M/sy;
  svg.style.left=svg.style.top=-M+'px';svg.style.width=W+2*M+'px';svg.style.height=H+2*M+'px';
  svg.setAttribute('viewBox',[box.x-mx,box.y-my,box.w+2*mx,box.h+2*my].join(' '));svg.style.transform='';anchors.set(svg,{...box,W,H,M});}
 function paint(){if(!map||!box||!sized())return;place(map,scene.clientWidth/box.w,scene.clientHeight/box.h);layers();const scale=scene.clientHeight/box.h;
   // Town tags keep the same screen size: they only need measuring again when the zoom changes or a new map is mounted, not on every pan frame
   // (each tag measure forces a layout; regions 7-8 have 8 tags). All font sizes first, then all measures, then all writes: no read-write-read thrash.
   if(map===labMap&&Math.abs(scale-labScale)<=scale*1e-6)return;const fresh=map!==labMap;labMap=map;labScale=scale;
   const labels=[...map.querySelectorAll('.town-name,.town-role')];for(const label of labels){label.style.fontSize=(label.classList.contains('town-name')?12:9)/scale+'px';label.style.strokeWidth=2/scale+'px';}
   // The text box grows exactly with 1/scale around its middle and its baseline, so it is measured once per map (or after a font loads)
   // and worked out from the zoom on later frames: no getBBox, so no forced layout, while the camera zooms (heat sweep 2026-11-29).
   const tags=labels.filter(l=>l.classList.contains('town-name')&&l.parentNode.querySelector('.town-name-frame')).map(l=>{let o=labBase.get(l);if(fresh||!o){const m=l.getBBox();o={x:m.x,y:m.y,w:m.width,h:m.height,s:scale};labBase.set(l,o);}const k=o.s/scale,w=o.w*k,yb=+l.getAttribute('y');return [l,{x:o.x+o.w/2-w/2,y:yb-(yb-o.y)*k,width:w,height:o.h*k}];});
   for(const [label,b] of tags){const g=label.parentNode,r=g.querySelector('.town-name-frame');
    // Tag = parchment frame + round product badge + icon (built in app.js); keep them the same screen size as the text.
    const h=b.height+6/scale,pad=h-2/scale,x0=b.x-5/scale-pad;r.setAttribute('x',x0);r.setAttribute('y',b.y-3/scale);r.setAttribute('width',b.width+10/scale+pad);r.setAttribute('height',h);r.setAttribute('rx',h/2);
    const badge=g.querySelector('.tag-badge'),pic=badge?.nextElementSibling;if(badge){const cx=x0+h/2,cy=b.y-3/scale+h/2;badge.setAttribute('cx',cx);badge.setAttribute('cy',cy);badge.setAttribute('r',h/2+1/scale);if(pic){pic.setAttribute('x',cx-h*.36);pic.setAttribute('y',cy-h*.36);pic.setAttribute('width',h*.72);pic.setAttribute('height',h*.72);}}
    g.querySelectorAll('.tag-pips circle').forEach((c,i)=>{c.setAttribute('cx',b.x+b.width/2+(i-1)*9/scale);c.setAttribute('cy',b.y-3/scale+h+5/scale);c.setAttribute('r',3.4/scale);});}}
 function animate(){if(!map||!target)return;let delta=0;for(const k of ['x','y','w','h']){const d=target[k]-box[k];delta+=Math.abs(d);box[k]+=d*.24;}paint();if(delta>.025)raf=requestAnimationFrame(animate);else{box={...target};paint();raf=0;}}
 function set(b,smooth=false){if(!sized())return;target=bounds(b);if(!box||!smooth){box={...target};paint();}else if(!raf)raf=requestAnimationFrame(animate);}
 function rubber(b){if(!sized())return;const r=bounds(b),k=r.h/scene.clientHeight,give=v=>Math.sign(v)*Math.min(STRETCH*k,Math.abs(v)*GIVE);if(raf){cancelAnimationFrame(raf);raf=0;}box={...r,x:r.x+give(b.x-r.x),y:r.y+give(b.y-r.y)};target={...box};paint();}
 function zoom(f,x=scene.clientWidth/2,y=scene.clientHeight/2){if(!box)return;const ax=x/scene.clientWidth,ay=y/scene.clientHeight,h=clamp(box.h/f,frame[3]/4,frame[3]),w=h*scene.clientWidth/scene.clientHeight;set({x:box.x+ax*(box.w-w),y:box.y+ay*(box.h-h),h},true);}
 function focus(point,bottom){if(!map)return;const top=150;safeBottom=Math.max(top+100,bottom);const height=safeBottom-top,ratio=(top+height/2)/scene.clientHeight,h=Math.min(frame[3],Math.max(frame[3]/1.35,scene.clientHeight*96/height)),w=h*scene.clientWidth/scene.clientHeight;set({x:point[0]-w/2,y:point[1]-2-ratio*h,h},true);}
 function release(){safeBottom=null;if(box)set(box,true);}
 function mount(node,nextFrame=frame,extraBottom=0){floor=extraBottom;labMap=null;/* re-measure tags (fonts may have loaded) */if(nextFrame.join(',')!==frame.join(',')){frame=[...nextFrame];box=null;safeBottom=null;}if(map===node){if(box)set(box);return;}map=node;if(raf)cancelAnimationFrame(raf);raf=0;map.setAttribute('preserveAspectRatio','none');if(box)set(box);else if(sized()){
  // Start a little zoomed in: the map is then taller than the screen, so it can be dragged up and down as well as sideways.
  const h=frame[3]*START,w=h*scene.clientWidth/scene.clientHeight;set({x:frame[0]+frame[2]/2-w/2,y:frame[1]+(frame[3]-h)/2,h});}}
 /* a web font that finishes loading after the map was drawn changes the tag width: measure the tags again */if(typeof document!=='undefined')document.fonts?.addEventListener?.('loadingdone',()=>{labMap=null;if(map&&box)paint();});const START=.7;
 function local(e){const r=scene.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top};}
 scene.addEventListener('pointerdown',e=>{if(!map||!map.isConnected)return;pointers.set(e.pointerId,local(e));moved=false;if(pointers.size===1)drag={point:local(e),box:{...box}};if(pointers.size===2){const a=[...pointers.values()];pinch={distance:Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y),box:{...box},mid:{x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2}};}});
 scene.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId)||!map?.isConnected)return;const p=local(e);pointers.set(e.pointerId,p);if(pointers.size===2&&pinch){const a=[...pointers.values()],d=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y),h=clamp(pinch.box.h*pinch.distance/Math.max(1,d),frame[3]/4,frame[3]),w=h*scene.clientWidth/scene.clientHeight,ax=pinch.mid.x/scene.clientWidth,ay=pinch.mid.y/scene.clientHeight;set({x:pinch.box.x+ax*(pinch.box.w-w),y:pinch.box.y+ay*(pinch.box.h-h),h});moved=true;}else if(drag){const dx=p.x-drag.point.x,dy=p.y-drag.point.y;if(Math.hypot(dx,dy)>5)moved=true;if(moved){scene.setPointerCapture(e.pointerId);rubber({x:drag.box.x-dx*drag.box.w/scene.clientWidth,y:drag.box.y-dy*drag.box.h/scene.clientHeight,h:drag.box.h});}}});
 function end(e){if(moved){suppressUntil=Date.now()+400;if(box)set(box,true);}pointers.delete(e.pointerId);pinch=null;drag=null;if(pointers.size===1){const p=[...pointers.values()][0];drag={point:p,box:{...box}};}if(scene.hasPointerCapture(e.pointerId))scene.releasePointerCapture(e.pointerId);}
 scene.addEventListener('pointerup',end);scene.addEventListener('pointercancel',end);
 scene.addEventListener('click',e=>{if(map?.isConnected&&Date.now()<suppressUntil){e.preventDefault();e.stopImmediatePropagation();}},true);
 scene.addEventListener('wheel',e=>{if(!map?.isConnected)return;e.preventDefault();const p=local(e);zoom(e.deltaY<0?1.15:1/1.15,p.x,p.y);},{passive:false});
 return {view:()=>box&&map?.isConnected?{...box}:null,mount,focus,zoom,release,reset:point=>{release();focus(point,scene.clientHeight-85);safeBottom=null;}};
};
})();
