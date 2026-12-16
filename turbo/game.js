"use strict";

const el = id => document.getElementById(id);
const app = el("app");
const key = "tito-turbo:";
function read(name) {
  try { return localStorage.getItem(key+name); } catch { return null; }
}
function save(name,value) {
  try { localStorage.setItem(key+name,value); } catch {}
}

const positions=["1ST","2ND","3RD","4TH","5TH","6TH"];
const format = sec => {
  const ticks = Math.round(sec*100);
  return Math.floor(ticks/6000)+":"+String(Math.floor(ticks/100)%60).padStart(2,"0")+"."+String(ticks%100).padStart(2,"0");
};
let record=Number(read("record"))||0;
let enabled=read("sound")!=="off";
let audio,engine,volume,master;
let car,mode,pausedMode,countdown,notice,until;
let last=0,clock=0,carry=0;
const pointers=new Map(),keys=new Set();
const markers=[...colors,"#ff343b"].map(color=>{
  const marker=document.createElement("i");
  marker.style.background=color;
  el("progress").append(marker);
  return marker;
});

function initAudio() {
  if(!enabled) return;
  try {
    if(!audio) {
      audio=new AudioContext();
      master=audio.createGain();
      master.connect(audio.destination);
      engine=audio.createOscillator();
      volume=audio.createGain();
      engine.type="triangle";
      engine.connect(volume).connect(master);
      volume.gain.value=0;
      engine.start();
    }
    if(audio.state==="suspended") audio.resume().catch(()=>{});
  } catch {}
}
function chime(notes, duration=.14) {
  if(!audio || !enabled) return;
  notes.forEach((freq,i)=>{
    const at=audio.currentTime+duration*i;
    const osc=audio.createOscillator(), gain=audio.createGain();
    osc.type="triangle";
    osc.frequency.value=freq;
    gain.gain.setValueAtTime(.17,at);
    gain.gain.exponentialRampToValueAtTime(.0001,at+duration*1.4);
    osc.connect(gain).connect(master);
    osc.start(at);osc.stop(at+duration*1.4);
  });
}
function clearInput() {
  keys.clear();pointers.clear();
  el("left").classList.remove("pressed");
  el("right").classList.remove("pressed");
}
function switchTo(next) {
  mode=app.dataset.mode=next;
  const driving=mode==="race"||mode==="count";
  el("menu").hidden=el("best").hidden=mode!=="menu";
  el("pause").hidden=el("controls").hidden=el("hud").hidden=!driving;
  el("overlay").hidden=driving||mode==="menu";
  el("record").textContent=record?format(record):"--:--.--";
  el("call").textContent="";
  if(!driving) {
    clearInput();
    if(volume) volume.gain.value=0;
  }
}
function start() {
  initAudio();
  car=newRace();
  countdown=3;
  notice="";until=0;
  switchTo("count");
  chime([420]);
}
function popup(caption,title,detail,action) {
  el("caption").textContent=caption;
  el("title").textContent=title;
  el("details").textContent=detail;
  el("again").textContent=action;
}
function pause() {
  if(mode==="paused") {
    initAudio();
    switchTo(pausedMode);
    last=0;
  } else if(mode==="race"||mode==="count") {
    pausedMode=mode;
    switchTo("paused");
    popup("PINE PEAK","PAUSED","Hold left or right to steer.\nRide the yellow arrows for turbo!","RESUME");
  }
}
function eventSound(type) {
  if(type==="finish") {
    const saved=Number(read("record"));
    if(saved>0 && (!record||saved<record)) record=saved;
    const improved=!record||car.time<record;
    if(improved) {record=car.time;save("record",record);}
    switchTo("done");
    chime(car.won?[523,659,784,1046,1318]:[392,523,659,784]);
    popup(improved?"NEW BEST TIME":"FINISH LINE",car.won?"VICTORY!":positions[car.rank-1]+" PLACE",
      `TIME   ${format(car.time)}\nBEST   ${format(record)}`,"RACE AGAIN");
  }
  if(type==="lap") {
    notice=car.z>=2*lengthM?"FINAL LAP!":"LAP 2";
    until=car.time+1.2;
    chime([660,990]);
  }
  if(type==="boost") chime([490,740,990,1480],.06);
  if(type==="bump") chime([140,70],.09);
}
function steer() {
  const directions=[...pointers.values()];
  const left=directions.includes(-1)||keys.has("ArrowLeft")||keys.has("KeyA");
  const right=directions.includes(1)||keys.has("ArrowRight")||keys.has("KeyD");
  el("left").classList.toggle("pressed",left);
  el("right").classList.toggle("pressed",right);
  return Number(right)-Number(left);
}
function update(dt,input) {
  if(mode==="count") {
    const previous=Math.ceil(countdown);
    countdown-=dt;
    if(countdown<=0) {
      switchTo("race");
      chime([880],.4);
      notice="GO!";until=.85;
    } else if(previous!==Math.ceil(countdown)) chime([420]);
  } else if(mode==="race") tick(car,input,dt,eventSound);
}
function hud() {
  const label=mode==="count"?Math.ceil(countdown):car.time<until?notice:car.boost?"TURBO!":car.grass?"OFF ROAD":"";
  el("call").textContent=label;
  el("place").textContent=positions[car.rank-1];
  el("clock").textContent=format(car.time);
  el("lap").textContent=`LAP ${Math.floor(car.z/lengthM)+1}/${laps}`;
  el("speed").textContent=Math.round(car.speed*3.6);
  markers.forEach((marker,i)=>{
    marker.style.left=Math.min(100,(car.rivals[i]||car).z/finish*100)+"%";
  });
  if(volume) {
    engine.frequency.value=65+car.speed*2.8+Math.sin(clock*22)*3;
    volume.gain.value=enabled ? .047 : 0;
  }
}
function frame(now) {
  const dt=last?Math.min(.1,(now-last)/1000):0;
  last=now;
  if(mode==="menu"||mode==="count"||mode==="race") clock+=dt;
  if(mode==="menu") menuScene(clock);
  else {
    if(mode==="count"||mode==="race") {
      carry+=dt;
      const input=steer();
      while(carry>=1/120) {
        update(1/120,input);
        carry-=1/120;
      }
      if(mode==="count"||mode==="race") hud();
    }
    track(car,clock);
  }
  requestAnimationFrame(frame);
}

el("hint").textContent=matchMedia("(pointer:coarse)").matches?"HOLD LEFT OR RIGHT TO STEER":"←   →   OR A / D TO STEER";
el("sound").setAttribute("aria-pressed",enabled);
el("sound").onclick=()=>{
  enabled=!enabled;
  if(master) master.gain.value=enabled ? 1 : 0;
  el("sound").setAttribute("aria-pressed",enabled);
  save("sound",enabled?"on":"off");
  initAudio();
  chime([550,880],.09);
};
el("start").onclick=start;
el("again").onclick=()=>mode==="paused"?pause():start();
el("home").onclick=()=>switchTo("menu");
el("pause").onclick=pause;
app.addEventListener("pointerdown",e=>{
  if((mode!=="race"&&mode!=="count")||e.target.closest("header")) return;
  e.preventDefault();
  app.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId,e.clientX<innerWidth/2?-1:1);
});
app.addEventListener("pointermove",e=>{
  if(pointers.has(e.pointerId)) pointers.set(e.pointerId,e.clientX<innerWidth/2?-1:1);
});
for(const event of ["pointerup","pointercancel","lostpointercapture"]) {
  app.addEventListener(event,e=>pointers.delete(e.pointerId));
}
window.addEventListener("keydown",e=>{
  if(e.repeat) return;
  if(["ArrowLeft","ArrowRight","KeyA","KeyD"].includes(e.code)) {
    keys.add(e.code);e.preventDefault();
  } else if(e.code==="Escape"||e.code==="KeyP") pause();
  else if(e.code==="Space"||e.code==="Enter") {
    if(e.target.matches("button:focus-visible")) return;
    e.preventDefault();
    if(mode==="menu"||mode==="done") start();
    else if(mode==="paused") pause();
  }
});
window.addEventListener("keyup",e=>keys.delete(e.code));
window.addEventListener("blur",clearInput);
document.addEventListener("visibilitychange",()=>{
  if(document.hidden && (mode==="race"||mode==="count")) pause();
  last=0;
});
window.addEventListener("resize",resize);
resize();
switchTo("menu");
requestAnimationFrame(frame);
if("serviceWorker" in navigator && isSecureContext && !location.hostname.endsWith(".devinapps.com")) {
  navigator.serviceWorker.register("./sw.js",{updateViaCache:"none"})
    .catch(error=>console.warn("Offline racing unavailable:",error));
}
