const root=document.querySelector('#root');
const tl=gsap.timeline({paused:true});window.__timelines=window.__timelines||{};
const scenes=[...root.querySelectorAll('.scene')];const total=Number(root.dataset.duration);
function move(t,element,a,b,duration,ease='sine.inOut'){if(element)tl.fromTo(element,a,{...b,duration,ease,immediateRender:false},t);}
scenes.forEach((el,i)=>{
 const start=+el.dataset.start,dur=+el.dataset.duration,end=start+dur,kind=el.dataset.kind;
 tl.set(el,{opacity:0},0);
 move(start,el,{opacity:i?0:1},{opacity:1},i?.28:.001,'power1.inOut');
 if(i<scenes.length-1)tl.set(el,{opacity:0},end);
 const q=s=>el.querySelector(s),all=s=>[...el.querySelectorAll(s)];
 move(start+.1,q('.heading'),{opacity:0,y:-20},{opacity:1,y:0},.7,'power2.out');
 if(kind!=='map'&&kind!=='diagram'){
   move(start,q('.world'),{scale:1.015,x:0,y:0},{scale:1.055,x:i%2?12:-12,y:-9},dur);
 }
 all('.waves').forEach((v,j)=>move(start,v,{x:-18*(j+1),y:0},{x:24*(j+1),y:6},dur,'sine.inOut'));
 all('.boat').forEach((v,j)=>{const cycles=Math.max(2,Math.floor(dur/2));for(let k=0;k<cycles;k++){
   move(start+k*dur/cycles,v,{y:k%2?6:-5,rotation:k%2?1.5:-1.5,transformOrigin:'50% 80%'},{y:k%2?-5:6,rotation:k%2?-1.5:1.5},dur/cycles);
 }});
 all('.clouds').forEach(v=>move(start,v,{x:-45},{x:65},dur,'none'));
 all('.stars').forEach(v=>move(start,v,{opacity:.6},{opacity:1},dur));
 all('.light').forEach(v=>{const cycles=Math.floor(dur/2);for(let k=0;k<cycles;k++)move(start+k*2,v,{opacity:k%2?.96:.64},{opacity:k%2?.64:.96},2);});
 if(kind==='map'){
   const marker=q('.mapmarker');move(start+.25,marker,{scale:.2,opacity:0,transformOrigin:'50% 50%'},{scale:1,opacity:1},.8,'back.out(1.3)');
   move(start+1.05,marker,{opacity:1},{opacity:.75},dur-1.05);
 }
 if(kind==='build'){
   move(start,q('.hoist'),{y:70},{y:-35},dur*.65,'power1.inOut');
   all('.person').forEach((v,j)=>move(start+.2*j,v,{rotation:-3,transformOrigin:'50% 100%'},{rotation:4},dur*.7));
 }
 if(kind==='diagram'){
   ['.tower-base','.tower-mid','.tower-upper'].forEach((s,j)=>move(start+.28+j*.7,q(s),{opacity:0,y:35},{opacity:1,y:0},.6,'power2.out'));
   move(start+2.1,q('.diagramlabels'),{opacity:0,x:18},{opacity:1,x:0},.7,'power2.out');
 }
 if(kind==='beacon')move(start+1,q('.route'),{opacity:0,x:-60},{opacity:1,x:0},Math.min(3,dur*.4));
 if(kind==='mirror')move(start+2,q('.mirror'),{opacity:0,scale:.8,transformOrigin:'50% 50%'},{opacity:1,scale:1},1.1,'power2.out');
 if(kind==='centuries')move(start+.8,q('.manuscript'),{opacity:0,y:25},{opacity:1,y:0},.9);
 if(kind==='quake'){
   let sh=q('.shaking'),debris=q('.debris');
   for(let k=0;k<12;k++)tl.to(sh,{x:k%2?10:-10,rotation:k%2?.6:-.6,transformOrigin:'50% 100%',duration:.105,ease:'none'},start+.7+k*.105);
   tl.to(sh,{x:0,rotation:0,duration:.24},start+1.96);
   move(start+.8,debris,{y:-70,opacity:.1},{y:160,opacity:0},2.5,'power2.in');
 }
 if(kind==='fort')move(start+.15,q('.fort'),{opacity:.15,y:22},{opacity:1,y:0},1.2,'power2.out');
 if(kind==='dive'){
   all('.swimmer').forEach((v,j)=>move(start,v,{x:-40-j*20,y:12},{x:65,y:-14},dur,'sine.inOut'));
   move(start,q('.bubbles'),{y:90,opacity:.45},{y:-150,opacity:.8},dur,'none');
 }
});
root.querySelectorAll('.caption').forEach(el=>{
 const t=+el.dataset.start,d=+el.dataset.duration;tl.set(el,{opacity:0},0);
 move(t,el,{opacity:0,y:8},{opacity:1,y:0},.13,'power1.out');
 tl.to(el,{opacity:0,duration:.12,ease:'none'},t+d-.12);
});
move(0,root.querySelector('.fill'),{scaleX:0},{scaleX:1},total,'none');
window.__timelines.main=tl;window.seekFrame=t=>tl.totalTime(Math.max(0,Math.min(total-.001,t)),false).pause();
window.seekFrame(0);
