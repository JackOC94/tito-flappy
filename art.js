"use strict";

const ink = "#342821";
const cream = "#fff7d6";
const glyphs = {
  A:[14,17,17,31,17,17,17], B:[30,17,17,30,17,17,30], C:[15,16,16,16,16,16,15],
  D:[30,17,17,17,17,17,30], E:[31,16,16,30,16,16,31], F:[31,16,16,30,16,16,16],
  G:[15,16,16,23,17,17,15], H:[17,17,17,31,17,17,17], I:[31,4,4,4,4,4,31],
  J:[7,2,2,2,18,18,12], K:[17,18,20,24,20,18,17], L:[16,16,16,16,16,16,31],
  M:[17,27,21,21,17,17,17], N:[17,25,21,19,17,17,17], O:[14,17,17,17,17,17,14],
  P:[30,17,17,30,16,16,16], Q:[14,17,17,17,21,18,13], R:[30,17,17,30,20,18,17],
  S:[15,16,16,14,1,1,30], T:[31,4,4,4,4,4,4], U:[17,17,17,17,17,17,14],
  V:[17,17,17,17,17,10,4], W:[17,17,17,21,21,27,17], X:[17,17,10,4,10,17,17],
  Y:[17,17,10,4,4,4,4], Z:[31,1,2,4,8,16,31],
  0:[14,17,19,21,25,17,14], 1:[4,12,4,4,4,4,14], 2:[14,17,1,2,4,8,31],
  3:[30,1,1,14,1,1,30], 4:[2,6,10,18,31,2,2], 5:[31,16,16,30,1,1,30],
  6:[14,16,16,30,17,17,14], 7:[31,1,2,4,8,8,8], 8:[14,17,17,14,17,17,14],
  9:[14,17,17,15,1,1,14], "-":[0,0,0,31,0,0,0],
};

function rect(ctx, color, x, y, w, h) {
  if (w <= 0 || h <= 0) return;
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function letters(ctx, content, x, y, size, fill, outline = null, align = "center") {
  const value = String(content);
  const width = (value.length * 6 - 1) * size;
  x = Math.round(align === "center" ? x - width / 2 : align === "right" ? x - width : x);
  y = Math.round(y);
  const pixels = [];
  for (const [i, char] of [...value].entries()) {
    glyphs[char]?.forEach((row, dy) => {
      for (let dx = 0; dx < 5; dx++) {
        if (row & (16 >> dx)) pixels.push([x + (i * 6 + dx) * size, y + dy * size]);
      }
    });
  }
  if (outline) {
    const edge = Math.max(1, Math.round(size / 2));
    for (const [px, py] of pixels) {
      rect(ctx, ink, px - edge, py - edge + 2, size + edge * 2, size + edge * 2);
    }
    for (const [px, py] of pixels) {
      rect(ctx, outline, px - edge, py - edge, size + edge * 2, size + edge * 2);
    }
  }
  for (const [px, py] of pixels) rect(ctx, fill, px, py, size, size);
}

const titoFace = [
  "..................KKK..",
  "..KKK............KhlaK.",
  ".KhlaK..........KladsaK",
  "KlaadaK........KladbdaK",
  "KadbbdK........KadbrdsK",
  "KsdbrdaK......KasbrrdsK",
  "KsdrrdaKKKKKKKKasbrrdsK",
  "KsdbbsaallhhllaaadbbdsK",
  "KsdbaallaalaaaassasddsK",
  ".KsaallassasaallaassdK.",
  ".KaalasddssasdssaasasK.",
  ".KaasdKKKdsasdKKKdsasK.",
  ".KasKwwNNKallKwwNNKsaK.",
  ".KssKwNNNKsssKwNNNKsaK.",
  ".KsadNooNKlllKNooNdssK.",
  ".KsatdKKsKaKKKKsKKdsK..",
  "..KasasasNNKdKNNasasK..",
  "..KsaalasadNNNdaalasK..",
  "..KdasalsasaNasaasaaK..",
  "...KssaaasKrrrKsaaasK..",
  "...KdsasdKdddddKdasdK..",
  "....KKdddsaaaassddKK...",
  "......KKKsssssKKKK.....",
  ".........KKKKK.........",
];

const titoBody = [
  "......KKKKKKKKKKK.......",
  "....KKlllaaaaaaasKK.....",
  "...KhlattasaasssssdKK...",
  "..KlaataassssdddddssdK..",
  "..KaatassdssdddccdddsKK.",
  "..KasssssdddddscWcccssdK",
  "..KssdssdddddssscWWWcsdK",
  "...KsdddddddddcWWcWWWcK.",
  "....KKdddddddscWWWWWWcK.",
  "......KKKdddcWWWWWWWcK..",
  ".........KddcccWWWccK...",
  "..........KKKKKKKKKK....",
];

const palette = {
  K:"#191721", d:"#2d2b35", s:"#43414b", a:"#605d65", l:"#88858b", h:"#b4a9a2",
  t:"#936b54", b:"#5b4043", r:"#ab7169", W:"#fffbee", c:"#ccbfba",
  o:"#b97744", N:"#0e0c14", w:"#ffffff",
};

function spriteRows(ctx, rows, x, y) {
  rows.forEach((row, dy) => {
    for (let dx = 0; dx < row.length; dx++) {
      const color = palette[row[dx]];
      if (color) rect(ctx, color, x + dx, y + dy, 1, 1);
    }
  });
}

const rearUp = ["..KKKK...", ".KtaaaKK.", "KtasasssK", "KbsdsssdK", ".KKKKKKK."];
const rearDown = ["....KKKK.", "...KsaasK", "..KasassK", ".KtassdK.", "KtbsdKK..", ".KKKK...."];
const frontUp = ["...KKKKK.", "..KacWWWK", ".KascWcWK", "KassKKKK.", "KssK.....", ".KK......"];
const frontDown = ["KK....", "KsaK..", "KasaK.", ".KssK.", ".KcWWK", ".KcWcK", "..KKK."];

function titoFrame(raised) {
  const frame = document.createElement("canvas");
  frame.width = 32;
  frame.height = 29;
  const pixels = frame.getContext("2d");
  spriteRows(pixels, titoBody, 0, 15);
  spriteRows(pixels, raised ? rearUp : rearDown, 0, raised ? 17 : 19);
  spriteRows(pixels, titoFace, 9, 0);
  spriteRows(pixels, raised ? frontUp : frontDown, 8, raised ? 21 : 22);
  return frame;
}

const pawsUp = titoFrame(true);
const pawsDown = titoFrame(false);

function drawTito(ctx, x, y, scale, angle, flapping) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(flapping ? pawsUp : pawsDown, -16, -15);
  ctx.restore();
}
