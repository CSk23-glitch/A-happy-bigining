"use strict";
const $=id=>document.getElementById(id);
const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
let chapters=[], idx=0, countdownTimer, playing=false, unlocked=false;
const releaseAt = Date.parse("2027-01-01T00:00:00+05:30");
// The countdown uses India Standard Time, regardless of the visitor's timezone.
function waitForRelease(){
 if(Date.now()>=releaseAt)return Promise.resolve();
 const gate=$("gate");
 $("gate-message").textContent="A little surprise is waiting for you. The letter opens when the new year begins.";
 const counter=document.createElement("div");
 counter.className="countdown";
 counter.setAttribute("role","timer");
 counter.setAttribute("aria-label","Time until the New Year surprise opens");
 counter.setAttribute("aria-live","off");
 const date=document.createElement("p");
 date.className="lead";
 date.style.marginTop="16px";
 date.style.fontSize="14px";
 date.textContent="1 January 2027 · 12:00 AM IST";
 const units=[["days",86400],["hours",3600],["mins",60],["secs",1]];
 const digits=units.map(([label])=>{
  const tile=document.createElement("div"),value=document.createElement("strong"),caption=document.createElement("small");
  caption.textContent=label;tile.append(value,caption);counter.append(tile);return value;
 });
 const audioButton=document.createElement("button");
 audioButton.id="gate-music";
 audioButton.type="button";
 audioButton.className="primary";
 audioButton.style.marginTop="24px";
 audioButton.textContent="Play music ♫";
 audioButton.setAttribute("aria-pressed","false");
 audioButton.addEventListener("click",toggleMusic);
 gate.append(counter,date,audioButton);
 return new Promise(resolve=>{
  let interval,finished=false;
  function tick(){
   if(finished)return;
   const remaining=releaseAt-Date.now();
   if(remaining<=0){
    finished=true;clearInterval(interval);
    document.removeEventListener("visibilitychange",tick);
    counter.hidden=true;date.hidden=true;
    $("gate-message").textContent="Happy New Year! Opening your little surprise…";
    resolve();return;
   }
   const seconds=Math.ceil(remaining/1000);
   const values=[Math.floor(seconds/86400),Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60];
   digits.forEach((el,i)=>{const value=String(values[i]).padStart(2,"0");if(el.textContent!==value)el.textContent=value});
  }
  interval=setInterval(tick,250);
  document.addEventListener("visibilitychange",tick);
  tick();
 });
}
const b64=s=>Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));
async function unlock(){
 try{
  const token=location.hash.slice(1);
  if(!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) throw new Error("missing");
  await waitForRelease();
  const key=await crypto.subtle.importKey("raw",b64(token),"AES-GCM",false,["decrypt"]);
  const bytes=await crypto.subtle.decrypt({name:"AES-GCM",iv:b64(window.ENVELOPE.iv)},key,b64(window.ENVELOPE.data));
  chapters=JSON.parse(new TextDecoder().decode(bytes));
  if(!Array.isArray(chapters)||!chapters.length) throw Error("Invalid letter");
  unlocked=true;
  $("gate").hidden=true; $("story").hidden=false; $("footer").hidden=false; $("sound").hidden=false;
  render(0,false);
 } catch(err) {
  $("gate-message").textContent="This little letter is private. Please open the complete special link you were sent.";
 }
}
function render(i,focus=true){
 if(!unlocked||i<0||i>=chapters.length) return;
 idx=i;const c=chapters[i];
 document.body.dataset.scene=c.scene;
 $("eyebrow").textContent=c.eyebrow;
 const head=$("headline");head.replaceChildren(document.createTextNode(c.title));
 if(c.accent){head.append(document.createElement("br"));const em=document.createElement("em");em.textContent=c.accent;head.append(em)}
 const msg=$("message");msg.replaceChildren();
 for(const [kind,content] of c.paragraphs){const p=document.createElement("p");p.className=kind;p.textContent=content;if(content.includes("\n"))p.style.whiteSpace="pre-line";msg.append(p)}
 $("next").textContent=c.button;$("back").hidden=i===0;
 $("signature").hidden=!c.signature;$("signature").textContent=c.signature||"";
 $("decoration").innerHTML='<span></span>'+ (c.scene==="reveal"||c.scene==="finale"?"♡":"✧")+'<span></span>';
 $("countdown").hidden=!c.countdown;clearInterval(countdownTimer);
 if(c.countdown){updateCountdown();countdownTimer=setInterval(updateCountdown,1000)}
 $("progress").replaceChildren(...chapters.map((_,n)=>{const s=document.createElement("span");s.className=n===i?"current":n<i?"done":"";return s}));
 $("step").textContent=(i+1)+" of "+chapters.length;
 const card=$("story");card.classList.remove("enter");void card.offsetWidth;card.classList.add("enter");
 if(focus){head.focus({preventScroll:true});window.scrollTo({top:0,behavior:"instant"})}
 if(c.scene==="reveal")burst("hearts");
 if(c.scene==="finale")burst("fireworks");
}
function updateCountdown(){
 const ms=Date.parse("2027-01-01T00:00:00+05:30")-Date.now();
 const counter=$("countdown");counter.replaceChildren();
 if(ms<=0){counter.textContent="Happy New Year 2027!";return}
 const t=Math.floor(ms/1000);
 const parts=[["days",Math.floor(t/86400)],["hours",Math.floor(t/3600)%24],["mins",Math.floor(t/60)%60],["secs",t%60]];
 for(const [label,n] of parts){const box=document.createElement("div");const strong=document.createElement("strong");strong.textContent=String(n).padStart(2,"0");const small=document.createElement("small");small.textContent=label;box.append(strong,small);counter.append(box)}
}
$("next").addEventListener("click",()=>render(idx===chapters.length-1?0:idx+1));
$("back").addEventListener("click",()=>render(idx-1));
document.addEventListener("keydown",e=>{if(!unlocked||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;if(e.key==="ArrowLeft")render(idx-1);if(e.key==="ArrowRight"&&idx<chapters.length-1)render(idx+1)});
let musicBusy=false;
function syncMusicControls(label){
 const text=label||(playing?"Pause music":"Play music");
 $("sound").setAttribute("aria-pressed",String(playing));
 $("sound-label").textContent=text;
 $("sound").disabled=musicBusy;
 const gateButton=$("gate-music");
 if(gateButton){
  gateButton.setAttribute("aria-pressed",String(playing));
  gateButton.textContent=text+" ♫";
  gateButton.disabled=musicBusy;
 }
}
async function toggleMusic(){
 if(musicBusy)return;
 const music=$("music");
 if(playing){music.pause();playing=false;syncMusicControls();return}
 musicBusy=true;syncMusicControls("Loading music…");
 let label;
 try{
  music.volume=.35;
  await music.play();
  playing=true;
 }catch(error){
  playing=false;
  label="Try music again";
 }finally{
  musicBusy=false;syncMusicControls(label);
 }
}
$("sound").addEventListener("click",toggleMusic);
$("music").addEventListener("pause",()=>{playing=false;syncMusicControls()});
$("music").addEventListener("playing",()=>{playing=true;if(!musicBusy)syncMusicControls()});
const canvas=$("sky"),ctx=canvas.getContext("2d");let W=0,H=0,D=1,stars=[],particles=[];
function resize(){D=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;canvas.width=W*D;canvas.height=H*D;ctx.setTransform(D,0,0,D,0,0);stars=Array.from({length:Math.max(65,Math.min(220,Math.round(W*H/6500)))},()=>({x:Math.random()*W,y:Math.random()*H,r:.35+Math.random()*1.15,phase:Math.random()*6.28,a:.28+Math.random()*.55}));if(reduced)draw(0)}
function burst(kind){
 if(reduced)return;
 if(kind==="hearts"){
 for(let n=0;n<26;n++)particles.push({kind:"heart",x:W*(.15+Math.random()*.7),y:H*(.65+Math.random()*.32),vx:(Math.random()-.5)*.7,vy:-.65-Math.random()*1.9,life:1,decay:.004+Math.random()*.005,r:9+Math.random()*12,rot:Math.random()-.5,c:Math.random()>.4?"#ffc4ce":"#ffe2a1"})
 }else{
  for(let b=0;b<7;b++){const x=W*(.12+Math.random()*.76),y=H*(.10+Math.random()*.36),h=["#f7d08a","#ffa9bd","#ccc1fa","#d6e8ff"][b%4];for(let n=0;n<34;n++){let a=Math.random()*Math.PI*2,r=1.1+Math.random()*4.8;particles.push({kind:"spark",x,y,vx:Math.cos(a)*r,vy:Math.sin(a)*r,life:1,decay:.008+Math.random()*.007,r:1.2+Math.random()*1.8,c:h,delay:b*13})}}
 }
}
function draw(t){ctx.clearRect(0,0,W,H);
 for(const s of stars){ctx.globalAlpha=s.a*(reduced?1:.72+.28*Math.sin(t*.0012+s.phase));ctx.fillStyle="#fff4d8";ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,Math.PI*2);ctx.fill()}
 for(const p of particles){if(p.delay>0){p.delay--;continue}p.x+=p.vx;p.y+=p.vy;p.life-=p.decay;if(p.kind==="spark"){p.vy+=.024;p.vx*=.99;p.vy*=.99}ctx.globalAlpha=Math.max(0,p.life);ctx.fillStyle=p.c;if(p.kind==="heart"){ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rot);ctx.font=p.r+"px Georgia";ctx.fillText("♥",0,0);ctx.restore()}else{ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill()}}
 particles=particles.filter(p=>p.life>0);ctx.globalAlpha=1;
 if(!reduced)requestAnimationFrame(draw)
}
window.addEventListener("resize",resize);resize();if(!reduced)requestAnimationFrame(draw);unlock();
