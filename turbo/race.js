"use strict";

const laps = 3;
const lengthM = 960;
const finish = lengthM * laps;
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const wrap = z => (z % lengthM + lengthM) % lengthM;
const pads = [[57, 0], [183, 2.4], [327, -2.4], [474, 0], [645, 2.4], [804, -2.4]];
const corners = [
  [48, 164, .012], [195, 315, -.014], [332, 403, .012],
  [417, 503, -.011], [540, 686, .015], [711, 836, -.014], [854, 915, .008],
];

function bend(z) {
  const s = wrap(z);
  for (const [from, to, strength] of corners) {
    if (s >= from && s <= to) return strength * Math.sin(Math.PI * (s - from) / (to - from));
  }
  return 0;
}

function elevation(z) {
  const a = z * 2 * Math.PI / lengthM;
  return -13 * Math.cos(2 * a) + 3 * Math.sin(4 * a) - 2 * Math.cos(5 * a);
}

const colors = ["#ffce27", "#12d4ad", "#b579ff", "#ff73b0", "#36adff"];
function newRace() {
  return {
    x:0, z:0, steer:0, speed:0, time:0, heading:0, boost:0, bump:0,
    rank:6, grass:false, won:false,
    rivals: colors.map((color,i) => ({
      x:(i % 2 ? -1 : 1) * 2.35, z:8 + i * 6, color, speed:0, pace:33 + i * 1.6,
    })),
  };
}

function tick(car, input, dt, emit) {
  const before = car.z;
  const turn = bend(car.z);
  const grade = (elevation(car.z + 2) - elevation(car.z)) / 2;
  car.boost = Math.max(0, car.boost - dt);
  car.bump = Math.max(0, car.bump - dt);
  car.grass = Math.abs(car.x) > 5.1;
  const target = (car.grass ? 18 : car.boost ? 54 : 38) - grade * 21;
  car.speed += clamp(target - car.speed, -26 * dt, (car.boost ? 41 : 15) * dt);
  // Stop all karts at Tito's exact crossing time, not the end of the frame.
  if (car.z + car.speed * dt >= finish) {
    dt = (finish - car.z) / car.speed;
    car.z = finish;
  } else {
    car.z += car.speed * dt;
  }
  car.time += dt;
  car.heading += turn * car.speed * dt;
  car.steer += (input - car.steer) * (1 - Math.exp(-13 * dt));
  const drift = turn * car.speed * Math.min(42,car.speed) * .275;
  const lateral = 10.8 * car.steer - drift - car.x * (car.grass ? .45 : .14);
  car.x = clamp(car.x + dt * lateral * Math.min(1, car.speed / 10), -6.25, 6.25);

  for (const [at,x] of pads) {
    const distance = wrap(at - before);
    if (distance < car.z - before && Math.abs(x - car.x) < 1.85) {
      car.boost = 1.24;
      emit("boost");
    }
  }
  for (const [i, other] of car.rivals.entries()) {
    const catchUp = clamp((car.z - other.z) * .055, -2.1, 2.5);
    other.speed = Math.min(other.speed + 13 * dt, other.pace + catchUp);
    other.z += dt * other.speed;
    other.x = (i % 2 ? -1 : 1) * 2.35 + 1.65 * Math.sin((other.z-8-i*6) * .021 + i * Math.PI);
    if (!car.bump && Math.abs(other.z - car.z) < 2.6 && Math.abs(other.x - car.x) < 1.73) {
      const side = other.x > car.x ? -1 : 1;
      car.x = clamp(other.x + side * 1.9, -6.25, 6.25);
      car.bump = .6;
      if (!car.boost) car.speed *= .87;
      emit("bump");
    }
  }
  car.rank = 1 + car.rivals.filter(other => other.z > car.z).length;
  if (car.z >= finish) {
    car.won = car.rank === 1;
    emit("finish");
  } else if (Math.floor(car.z / lengthM) !== Math.floor(before / lengthM)) {
    emit("lap");
  }
}
