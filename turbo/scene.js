"use strict";

const canvas = document.querySelector("canvas");
const ctx = canvas.getContext("2d", { alpha:false });
const H = 800;
let W;
const ink = "#11213b";
function resize() {
  W = H * canvas.clientWidth / canvas.clientHeight;
  const scale = Math.min(2, devicePixelRatio, 2100 / Math.max(canvas.clientWidth,canvas.clientHeight));
  canvas.width = Math.round(canvas.clientWidth * scale);
  canvas.height = Math.round(canvas.clientHeight * scale);
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
}

function polygon(color, ...coords) {
  ctx.beginPath();
  ctx.moveTo(coords[0], coords[1]);
  for (let i = 2; i < coords.length; i += 2) ctx.lineTo(coords[i], coords[i+1]);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}
function box(color, x, y, w, h, r = 0) {
  ctx.fillStyle = color;
  if (!r) return ctx.fillRect(x, y, w, h);
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}
function oval(color, x, y, rx, ry) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}
function gradient(top, bottom, a, b) {
  const g = ctx.createLinearGradient(0,top,0,bottom);
  g.addColorStop(0,a);
  g.addColorStop(1,b);
  return g;
}
function mountain(x,y,s) {
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(s,s);
  polygon("#5aa3cf",-190,25,-93,-65,-70,-57,-7,-153,21,-131,65,-68,83,-76,160,25);
  polygon("#4185bf",-4,-138,75,-17,130,26,-53,26,4,-70,-20,-61);
  polygon("#edffff",-70,-57,-7,-153,21,-131,65,-68,29,-91,19,-78,-8,-114,-28,-81,-32,-93);
  polygon("#acdff8",-8,-114,-7,-153,21,-131,65,-68,29,-91,19,-78);
  polygon("#88cfde",-185,23,-93,-65,-108,-25,-83,-29,-92,23);
  ctx.restore();
}
function pine(x, y, size) {
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(size,size);
  box("#824727",-.08,-.42,.16,.42);
  for (let i=0;i<3;i++) {
    const w=.39-i*.066, h=-.18-i*.19;
    polygon(["#09725e","#0a9661","#40b941"][i], -w,h,0,h-.49,w,h,0,h+.084);
    polygon(i===2?"#96e242":"#70d738",-w,h,0,h-.49,-w*.16,h-.12);
    polygon("#12514940",0,h-.49,w,h,0,h+.084);
  }
  ctx.restore();
}

function sky(horizon, heading, time) {
  box(gradient(0,horizon,"#1689eb","#a0efff"),0,0,W,H);
  const shift = heading * 200;
  const sunX = W * .74 - Math.sin(heading)*W*.15;
  for (let i=0;i<22;i++) {
    ctx.save();
    ctx.translate(sunX,horizon-150);
    ctx.rotate(i*Math.PI/11);
    polygon("#ffffff0d",0,0,-42,-690,42,-690);
    ctx.restore();
  }
  oval("#ffffff52",sunX,horizon-150,53,53);
  oval("#fffcd6",sunX,horizon-150,40,40);
  for (let i=-1;i<W/238+2;i++) {
    const x = i*238 + ((time*4-shift)%238);
    const y = horizon-150 + 35 * Math.sin((i-Math.trunc((time*4-shift)/238))*7.7);
    oval("#dcf5ff",x,y+10,87,14);
    for (let j=0;j<5;j++) oval("#fff",x-55+j*27,y+2,27,12+[0,18,36,19,5][j]);
  }
  for (let i=-2;i<W/224+3;i++) {
    const x = i*224 - shift%448;
    mountain(x+88,horizon+6,i%2 ? .91 : 1.19);
  }
  for (let i=-2;i<W/172+4;i++) {
    oval(i%2 ? "#3cbb93":"#39a98a",i*172-(shift*1.2)%344,horizon+52,170,i%2?114:93);
  }
  for (let i=-2;i<W/21+3;i++) {
    const x=i*21-(shift*1.5)%21;
    const h=23+22*Math.abs(Math.sin((i+Math.trunc(shift*1.5/21))*42));
    polygon("#1a8866",x-16,horizon+4,x,horizon-h,x+16,horizon+4);
  }
  box("#90d846",0,horizon,W,H);
}

function roadStrip(a,b,left,right,color) {
  polygon(color,a.x+a.w*left,a.y+.45,a.x+a.w*right,a.y+.45,
    b.x+b.w*right,b.y,b.x+b.w*left,b.y);
}
function road(a,b,idx) {
  const light = idx%4<2;
  box(light?"#9ada39":"#8ed334",0,b.y,W,a.y-b.y);
  roadStrip(a,b,-1.22,1.22,"#70ba39");
  roadStrip(a,b,-1.12,1.12,light?"#fffaf0":"#ff4046");
  roadStrip(a,b,-1,1,light?"#535d79":"#505a75");
  for (const sign of [-1,1]) {
    roadStrip(a,b,.936*sign,.955*sign,"#fcfaff");
    if (light) roadStrip(a,b,.32*sign,.341*sign,"#e1ecf6");
  }
}

function banner(x,y,s,dir,turn) {
  ctx.save();ctx.translate(x,y);ctx.scale(s,s);
  box("#3b4860",-3,-92,6,92);
  if (turn) {
    box(ink,-28,-98,56,54,5);
    box("#ffdc26",-25,-95,50,48,4);
    ctx.scale(Math.sign(turn),1);
    polygon(ink,-17,-91,1,-91,18,-71,1,-51,-17,-51,1,-71);
  } else {
    ctx.scale(dir,1);
    polygon("#f63946",0,-113,42,-101,33,-25,0,-36);
    polygon("white",0,-82,39,-69,38,-56,0,-69);
    polygon("#ffdb42",0,-65,37,-52,36,-45,0,-58);
  }
  ctx.restore();
}

function finishLine(p) {
  for(let row=0;row<3;row++) {
    const a={...p,y:p.y-row*p.w/12,w:p.w*(1-row*.08)};
    const b={...p,y:p.y-(row+1)*p.w/12,w:p.w*(1-(row+1)*.08)};
    for(let j=0;j<22;j++) roadStrip(a,b,j/11-1,(j+1)/11-1,(row+j)%2?"#fff":ink);
  }
}
function boostPad(p, x) {
  ctx.save();
  ctx.translate(p.x+p.w*x/5.6,p.y);
  ctx.scale(p.w/100,p.w/100);
  polygon("#fff4a1",-29,0,29,0,24,-22,-24,-22);
  polygon("#ff7829",-27,-1,27,-1,22,-21,-22,-21);
  for(let i=0;i<2;i++) {
    const y=-1-10*i;
    polygon("#fff652",-22,y,0,y-9,22,y,10,y,0,y-4,-10,y);
  }
  ctx.restore();
}

function kart(x,y,width,color,driver,lean,boost,clock) {
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(width/126,width/126);
  oval("#12152c88",0,-3,65,10);
  ctx.rotate(lean*.05);
  for (const side of [-1,1]) {
    const a=side*46;
    box(ink,a-16,-42,32,42,8);
    box("#34415a",a-13,-39,26,27,5);
    for(let i=-1;i<2;i++) box("#152039",a+6*i-1,-39,3,38);
    box("#9eafb8",a-6,-33,12,3);
  }
  box(ink,-43,-54,86,40,10);
  box(color,-39,-51,78,34,9);
  ctx.save();
  ctx.translate(lean*9,Math.sin(clock*29)*1.2);
  ctx.rotate(.1*lean);
  if(driver) {
    for(const s of [-1,1]) {
      ctx.save();ctx.scale(s,1);
      ctx.beginPath();ctx.moveTo(11,-80);ctx.bezierCurveTo(17,-132,48,-139,33,-76);ctx.closePath();
      ctx.fillStyle="#596e8e";ctx.fill();ctx.strokeStyle=ink;ctx.lineWidth=5;ctx.stroke();
      ctx.restore();
    }
    oval(ink,0,-72,39,32);
    oval(gradient(-100,-45,"#829aba","#364969"),0,-73,35,29);
    oval("#98aecb",-10,-94,10,3);
    box(ink,-29,-53,58,14,6);
    box("#ff4337",-27,-51,54,9,5);
    polygon("#ffca31",-20,-46,-52,-40+6*Math.sin(clock*20),-44,-34,-55,-30,-25,-36);
  } else {
    oval(ink,0,-65,34,32);
    oval(color,0,-65,30,28);
    box("white",-6,-93,12,55);
    box(ink,-27,-64,54,9,4);
  }
  ctx.restore();
  box(ink,-47,-44,94,22,6);
  box(color,-44,-41,88,11,4);
  box("#ffffff8a",-41,-40,82,3);
  box(ink,-39,-24,78,21,5);
  box("#fff4ca",-17,-26,34,18,3);
  ctx.font="13px Russo";ctx.fillStyle=ink;ctx.textAlign="center";
  ctx.fillText(driver?"TITO":"GO",0,-12);
  for(const s of [-1,1]) {
    const a=s*28;
    oval("#a2bbcb",a,-16,8,8);
    oval("#050e22",a,-16,6,6);
    if(boost) {
      const flame=26+11*Math.sin(clock*60);
      polygon("#00dafe",a-6,-16,a,flame,a+6,-16);
      polygon("#fff",a-4,-16,a,flame*.55,a+4,-16);
    }
  }
  ctx.restore();
}

function menuScene(time) {
  sky(341,0,time);
  const top={x:W/2,y:339,w:4}, bottom={x:W/2,y:800,w:515};
  for(let i=0;i<32;i++) {
    const section=k=>({x:W/2,y:top.y+461*(k/32)**2,w:4+bottom.w*(k/32)**2});
    road(section(i+1),section(i),i);
  }
  for (const d of [-1,1]) {
    for(let i=0;i<10;i++) {
      const n=25+i*i*7;
      pine(W/2+d*(n*1.45+20),343+n*.77,n*1.22);
      if(i%2) banner(W/2+d*n*1.19,340+n*.84,n*.007,d,0);
    }
  }
  finishLine({x:W/2,y:607,w:306});
}

function track(car,time) {
  const h=elevation(car.z);
  const slope=(elevation(car.z+10)-h)/10;
  const horizon=286+slope*220;
  const f=Math.min(512,W*1.25);
  sky(horizon,car.heading,time);
  const sections=[];
  let offset=0,angle=0,clip=H;
  const start=Math.floor(car.z/3)*3-6;
  for(let i=0;i<92;i++) {
    const z=start+i*3, dz=z-car.z;
    if(dz>0) {
      const step=Math.min(3,dz);
      const delta=step*bend(z-step/2);
      offset+=step*(angle+delta/2);
      angle+=delta;
    }
    const k=f/(dz+10);
    const p={
      x:W/2+k*(offset-car.x), y:horizon+k*(5.9*512/f+h-elevation(z)),
      w:k*5.6, z, clip, idx:wrap(z)/3,
    };
    clip=Math.min(clip,p.y);
    sections.push(p);
  }
  // A nearer ridge hides both the road and the bottoms of objects behind it.
  for(let i=sections.length-2;i>=0;i--) {
    const a=sections[i], b=sections[i+1];
    if(b.y>=a.clip || a.y<=b.y) continue;
    if(a.y>a.clip) {
      const t=(a.y-a.clip)/(a.y-b.y);
      road({...a,y:a.clip,x:a.x+(b.x-a.x)*t,w:a.w+(b.w-a.w)*t},b,a.idx);
    } else road(a,b,a.idx);
    if(a.idx===0) finishLine(a);
    const pad=pads.find(([at])=>at===a.idx*3);
    if(pad) boostPad(a,pad[1]);
  }
  for(let i=sections.length-2;i>=0;i--) {
    const a=sections[i], b=sections[i+1];
    if(a.y-a.w*2>a.clip) continue;
    ctx.save();
    ctx.beginPath();ctx.rect(0,0,W,a.clip+1);ctx.clip();
    for(const side of [-1,1]) {
      const x=a.x+side*a.w*1.4;
      if(a.idx%4===0) pine(x+side*a.w*.44,a.y,a.w*(1.4+.46*Math.sin(a.idx)));
      if(a.idx%8===2) {
        const turn=bend(a.z+24);
        if(Math.abs(turn)<.005 || side*turn<0) banner(x,a.y,a.w/90,side,Math.abs(turn)<.005?0:turn);
      }
      if(a.y>b.y && a.y<=a.clip+.1) {
        const x0=a.x+side*a.w*1.18, x1=b.x+side*b.w*1.18;
        polygon(a.idx%2?"#faf7ea":"#f53949",x0,a.y,x0,a.y-a.w*.127,x1,b.y-b.w*.127,x1,b.y);
        polygon("#22326344",x0,a.y,x0,a.y-a.w*.035,x1,b.y-b.w*.035,x1,b.y);
      }
    }
    for(const rival of car.rivals) {
      if(rival.z<a.z || rival.z>=b.z || rival.z<car.z-1) continue;
      const t=(rival.z-a.z)/3;
      const w=a.w+(b.w-a.w)*t;
      kart(a.x+(b.x-a.x)*t+rival.x*w/5.6,a.y+(b.y-a.y)*t,w*.39,rival.color,false,0,time);
    }
    ctx.restore();
  }
  const y=horizon+302;
  if(car.boost || car.grass) {
    for(let i=0;i<24;i++) {
      const t=(time*2+i*.417)%1;
      const d=i%2?-1:1;
      const x=W/2+d*(42+t*t*170);
      if(car.grass) oval("#ffca6eac",x,y+t*89,4+t*5,4+t*5);
      else polygon("#e6ffffa8",x,y-135+t*360,x+3*d,y-135+t*360,x+28*d,y-65+t*360);
    }
  }
  kart(W/2+(car.bump?Math.sin(time*53)*5:0),y,f*.239,"#fa313d",true,car.steer,car.boost,time);
}
