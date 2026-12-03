window.__timelines=window.__timelines||{};
const tl=gsap.timeline({paused:true});
const total=Number(document.querySelector('#root').dataset.duration);
const shots=Array.from(document.querySelectorAll('.scene'));
function random(seed){let x=seed>>>0;return ()=>{x=(1664525*x+1013904223)>>>0;return x/4294967296;}}
shots.forEach((shot,i)=>{
 const st=Number(shot.dataset.start),dur=Number(shot.dataset.duration),end=st+dur;
 const camera=shot.querySelector('.camera'),frame=shot.dataset.frame, img=Number(shot.dataset.image);
 const d=shot.querySelector('.dust'),haze=shot.querySelector('.haze');
 // Explicit visibility bounds also support out-of-order browser seeks.
 tl.set(shot,{autoAlpha:0},0);tl.set(shot,{visibility:'visible'},st);
 tl.fromTo(shot,{opacity:i?0:1},{opacity:1,duration:i?.34:.01,ease:'power2.inOut',immediateRender:false},st);
 if(i<shots.length-1)tl.set(shot,{autoAlpha:0},end);
 if(frame!=='map'){
  let a,b;
  if(frame==='wide'){a={scale:1.06,x:0,y:0};b={scale:1.16,x:i%2?24:-24,y:-25};}
  else if(frame==='detail'){a={scale:1.38,x:i%2?74:-74,y:-70};b={scale:1.25,x:0,y:-16};}
  else {a={scale:1.22,x:i%2?55:-55,y:22};b={scale:1.32,x:i%2?-45:45,y:-35};}
  tl.fromTo(camera,a,{...b,duration:dur,ease:'sine.inOut',immediateRender:false},st);
  tl.fromTo(haze,{x:-100,y:60,opacity:.22},{x:110,y:-65,opacity:.76,duration:dur,ease:'none',immediateRender:false},st);
  const rand=random(173+i*89),fire=img===4;
  for(let n=0;n<(fire?28:18);n++){
   const el=document.createElement('i'),size=2+rand()*5, x=rand()*1080,y=fire?850+rand()*800:400+rand()*1350;
   Object.assign(el.style,{width:size+'px',height:size+'px',left:x+'px',top:y+'px'});d.appendChild(el);
   const offset=rand()*Math.min(1.1,dur*.22),len=dur-offset;
   tl.fromTo(el,{x:0,y:0,opacity:0},{x:(rand()-.5)*250,y:-(70+rand()*260),opacity:fire?.62:.20,duration:len*.42,ease:'sine.out',immediateRender:false},st+offset);
   tl.to(el,{x:(rand()-.5)*290,y:-(160+rand()*300),opacity:0,duration:len*.58,ease:'sine.in'},st+offset+len*.42);
  }
 }
 const g=shot.querySelector('.graphic');if(g)tl.fromTo(g,{opacity:0,y:24},{opacity:1,y:0,duration:Math.min(.62,dur*.3),ease:'power2.out',immediateRender:false},st+.12);
 const flag=shot.querySelector('.flagcloth');if(flag){const base='M22 7Q56 1 90 12L84 48Q53 38 22 46Z';const wave='M22 7Q55 17 90 6L84 42Q53 54 22 46Z';const n=Math.floor(dur/.7);for(let j=0;j<n;j++){tl.to(flag,{attr:{d:j%2?base:wave},duration:.7,ease:'sine.inOut'},st+j*.7);}}
 const p=shot.querySelector('.routeactive');if(p){const length=p.getTotalLength(),dot=shot.querySelector('.routepoint'),reverse=dot.dataset.reverse==='1';const progress={v:0};p.style.strokeDasharray=String(length);p.style.strokeDashoffset=String(reverse?-length:length);tl.fromTo(progress,{v:0},{v:1,duration:Math.max(1,dur-.75),ease:'sine.inOut',immediateRender:false,onUpdate:()=>{const v=progress.v; p.style.strokeDashoffset=String((reverse?-1:1)*length*(1-v));const pt=p.getPointAtLength(length*(reverse?1-v:v));dot.setAttribute('cx',pt.x);dot.setAttribute('cy',pt.y);}},st+.25);}
});
document.querySelectorAll('.sub').forEach(el=>{const st=Number(el.dataset.start),d=Number(el.dataset.duration);tl.set(el,{autoAlpha:0},0);tl.fromTo(el,{autoAlpha:0,y:9},{autoAlpha:1,y:0,duration:Math.min(.12,d*.15),ease:'power1.out',immediateRender:false},st);tl.to(el,{autoAlpha:0,duration:Math.min(.12,d*.15),ease:'none'},st+d-Math.min(.12,d*.15));});
tl.fromTo('#progressfill',{scaleX:0},{scaleX:1,duration:total,ease:'none',immediateRender:false},0);
window.__timelines.main=tl;window.seekFrame=(time)=>tl.totalTime(Math.max(0,Math.min(total-.001,time)),false).pause();window.seekFrame(0);
