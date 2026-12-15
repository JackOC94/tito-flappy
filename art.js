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

const tito = [
  ".............KKK.....KKK.......",
  "............KaaK....KaaaK......",
  "............KarK....KarraK.....",
  "............KarK....KarraK.....",
  "............KrrbKKKKKarbaK.....",
  "............KbaaaaaaaabaaK.....",
  "...........KaaallaaaallaaaK....",
  "...........KallaalaalaallaaK...",
  "...........KaaKKlaaaKKlaaaaK...",
  "..........KKaaKwKaaaKwKaaabK...",
  ".........KbaaalKlaaalKlaaaabKK.",
  "....KKKKKbbbaaaallaaalmmmmmmbbK",
  "..KKaaaaabbbaaaaaaaammmKKKmmmbK",
  ".KbaallaaabbbaaaaaammmmKKKKmmbK",
  "KbaaallaaabbbaaaaaammmmmbbmmmbK",
  "KbaabaaabaabbaaaaalmmmmKKKmmmbK",
  ".KbaabbaaabbbaaaallmbmbbKmmmbK.",
  ".KbaaabbaaaabbbaalllbbbbbbKKK..",
  "..KbaaaaaaaaaabbllllbbbKKK.....",
  "...KKbbbbbaaaaaaCCCCCcKK.......",
  ".....KKKKKKKKbbbbcYccK.........",
  ".............KKKKKKKK..........",
];

const palette = {
  K:ink, a:"#da9a5f", b:"#aa6748", l:"#f8c389", r:"#d98076",
  m:"#60433e", w:"#fff4d6", C:"#e4584b", c:"#ab3934", Y:"#ffdf79",
};

function spriteRows(ctx, rows, x, y) {
  rows.forEach((row, dy) => {
    for (let dx = 0; dx < row.length; dx++) {
      const color = palette[row[dx]];
      if (color) rect(ctx, color, x + dx, y + dy, 1, 1);
    }
  });
}

const raisedPaw = ["..KK....", ".KlaKKK.", "KlaaabbK", ".KbbbbK.", "..KKKK.."];
const loweredPaw = ["..KK....", ".KaaK...", ".KbaaK..", "..KbaaK.", "...KKKK."];

function drawTito(ctx, x, y, scale, angle, flapping) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  spriteRows(ctx, flapping ? raisedPaw : loweredPaw, -17, flapping ? 0 : 4);
  spriteRows(ctx, tito, -15, -13);
  spriteRows(ctx, flapping ? raisedPaw : loweredPaw, -8, flapping ? 3 : 5);
  ctx.restore();
}
