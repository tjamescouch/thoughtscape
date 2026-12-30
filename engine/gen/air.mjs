// Written by engine/tools/compile_sel.py. Do not edit: change sel/air.sel and run it again.
// sha256 of sel/air.sel: e093805bf44e1fd39e1ea64bbac7e2c7c114d4b6a3bb054aca7ffa377ae97e5a
// sel 1.3.0, sel2metal 0.2.0

export function plain_x(x, y, z, w0, wz0, swirl) {
  const $0 = 0.018 * y;
  const $1 = 0.52 + $0;
  const $2 = w0 * $1;
  const $3 = 0.016 * z;
  const $4 = 0.022 * y;
  const $5 = $3 + $4;
  const $6 = Math.sin($5);
  const $7 = swirl * $6;
  const $8 = 0.012 * x;
  const $9 = Math.cos($8);
  const $10 = $7 * $9;
  const $11 = $2 + $10;
  const $12 = 0.45 * swirl;
  const $13 = 0.009 * z;
  const $14 = 0.034 * y;
  const $15 = $13 - $14;
  const $16 = Math.cos($15);
  const $17 = $12 * $16;
  const $18 = $11 + $17;
  return $18;
}

export function plain_y(x, y, z, w0, wz0, swirl) {
  const $0 = 0.36 * swirl;
  const $1 = 0.018 * x;
  const $2 = Math.cos($1);
  const $3 = $0 * $2;
  const $4 = 0.017 * z;
  const $5 = Math.sin($4);
  const $6 = $3 * $5;
  const $7 = 0.024 * x;
  const $8 = 0.015 * z;
  const $9 = $7 - $8;
  const $10 = Math.sin($9);
  const $11 = 0.24 * $10;
  const $12 = $6 + $11;
  return $12;
}

export function plain_z(x, y, z, w0, wz0, swirl) {
  const $0 = 0.017 * y;
  const $1 = 0.58 + $0;
  const $2 = wz0 * $1;
  const $3 = 0.015 * x;
  const $4 = 0.019 * y;
  const $5 = $3 - $4;
  const $6 = Math.cos($5);
  const $7 = swirl * $6;
  const $8 = 0.017 * z;
  const $9 = Math.sin($8);
  const $10 = $7 * $9;
  const $11 = $2 + $10;
  const $12 = 0.4 * swirl;
  const $13 = 0.011 * x;
  const $14 = 0.028 * y;
  const $15 = $13 + $14;
  const $16 = Math.sin($15);
  const $17 = $12 * $16;
  const $18 = $11 - $17;
  return $18;
}

export const wind_top = 200;

export function low(h) {
  const $0 = Math.max(h, 0);
  const $1 = Math.min($0, 200);
  return $1;
}

export function grown(h) {
  const $0 = Math.max(h, 0);
  const $1 = Math.min($0, 200);
  const $2 = $1 * $1;
  const $3 = $2 / 400;
  const $4 = $1 - $3;
  return $4;
}

export function fresh(t, p) {
  const $0 = 0.11 * t;
  const $1 = $0 + p;
  const $2 = Math.sin($1);
  const $3 = 0.16 * $2;
  const $4 = 1 + $3;
  return $4;
}

export function veer(t, q) {
  const $0 = 0.067 * t;
  const $1 = $0 + q;
  const $2 = Math.sin($1);
  const $3 = 0.2 * $2;
  return $3;
}

export function along(x, z, w0, wz0) {
  const $0 = x * w0;
  const $1 = z * wz0;
  const $2 = $0 + $1;
  const $3 = w0 * w0;
  const $4 = wz0 * wz0;
  const $5 = $3 + $4;
  const $6 = $5 + 0.0001;
  const $7 = Math.sqrt($6);
  const $8 = $2 / $7;
  return $8;
}

export function gust(x, z, h, t, w0, wz0, p, q) {
  const $0 = Math.max(h, 0);
  const $1 = Math.min($0, 200);
  const $2 = $1 / 200;
  const $3 = 1 - $2;
  const $4 = $3 * $3;
  const $5 = x * w0;
  const $6 = z * wz0;
  const $7 = $5 + $6;
  const $8 = w0 * w0;
  const $9 = wz0 * wz0;
  const $10 = $8 + $9;
  const $11 = $10 + 0.0001;
  const $12 = Math.sqrt($11);
  const $13 = $7 / $12;
  const $14 = Math.sqrt($10);
  const $15 = t * $14;
  const $16 = $13 - $15;
  const $17 = 0.024 * $16;
  const $18 = -x;
  const $19 = z * w0;
  const $20 = $18 * wz0;
  const $21 = $19 + $20;
  const $22 = $21 / $12;
  const $23 = 0.013 * $22;
  const $24 = $23 + q;
  const $25 = Math.sin($24);
  const $26 = 1.1 * $25;
  const $27 = $17 + $26;
  const $28 = $27 + p;
  const $29 = Math.sin($28);
  const $30 = 0.2 * $29;
  const $31 = 0.09 * $16;
  const $32 = 0.041 * $22;
  const $33 = $32 + p;
  const $34 = Math.sin($33);
  const $35 = 1.4 * $34;
  const $36 = $31 + $35;
  const $37 = $36 + q;
  const $38 = Math.sin($37);
  const $39 = 0.14 * $38;
  const $40 = $30 + $39;
  const $41 = $4 * $40;
  return $41;
}

export function eddy_x(x, z, h, t, swirl, p, q) {
  const $0 = 0.016 * z;
  const $1 = Math.max(h, 0);
  const $2 = Math.min($1, 200);
  const $3 = 0.022 * $2;
  const $4 = $0 + $3;
  const $5 = 0.21 * t;
  const $6 = $4 + $5;
  const $7 = $6 + p;
  const $8 = Math.sin($7);
  const $9 = swirl * $8;
  const $10 = 0.012 * x;
  const $11 = $10 + q;
  const $12 = Math.cos($11);
  const $13 = $9 * $12;
  const $14 = 0.45 * swirl;
  const $15 = 0.009 * z;
  const $16 = 0.034 * $2;
  const $17 = $15 - $16;
  const $18 = 0.13 * t;
  const $19 = $17 + $18;
  const $20 = $19 + q;
  const $21 = Math.cos($20);
  const $22 = $14 * $21;
  const $23 = $13 + $22;
  return $23;
}

export function eddy_z(x, z, h, t, swirl, p, q) {
  const $0 = 0.75 * swirl;
  const $1 = 0.016 * z;
  const $2 = Math.max(h, 0);
  const $3 = Math.min($2, 200);
  const $4 = 0.022 * $3;
  const $5 = $1 + $4;
  const $6 = 0.21 * t;
  const $7 = $5 + $6;
  const $8 = $7 + p;
  const $9 = Math.cos($8);
  const $10 = $0 * $9;
  const $11 = 0.012 * x;
  const $12 = $11 + q;
  const $13 = Math.sin($12);
  const $14 = $10 * $13;
  const $15 = 0 - $14;
  const $16 = 0.4 * swirl;
  const $17 = 0.011 * x;
  const $18 = 0.028 * $3;
  const $19 = $17 + $18;
  const $20 = 0.17 * t;
  const $21 = $19 + $20;
  const $22 = $21 + p;
  const $23 = Math.sin($22);
  const $24 = $16 * $23;
  const $25 = $15 - $24;
  return $25;
}

export function wind_x(x, z, h, t, w0, wz0, swirl, p, q) {
  const $0 = 0.067 * t;
  const $1 = $0 + q;
  const $2 = Math.sin($1);
  const $3 = 0.2 * $2;
  const $4 = $3 * wz0;
  const $5 = w0 - $4;
  const $6 = Math.max(h, 0);
  const $7 = Math.min($6, 200);
  const $8 = $7 * $7;
  const $9 = $8 / 400;
  const $10 = $7 - $9;
  const $11 = 0.018 * $10;
  const $12 = 0.52 + $11;
  const $13 = $5 * $12;
  const $14 = 0.11 * t;
  const $15 = $14 + p;
  const $16 = Math.sin($15);
  const $17 = 0.16 * $16;
  const $18 = 1 + $17;
  const $19 = $7 / 200;
  const $20 = 1 - $19;
  const $21 = $20 * $20;
  const $22 = x * w0;
  const $23 = z * wz0;
  const $24 = $22 + $23;
  const $25 = w0 * w0;
  const $26 = wz0 * wz0;
  const $27 = $25 + $26;
  const $28 = $27 + 0.0001;
  const $29 = Math.sqrt($28);
  const $30 = $24 / $29;
  const $31 = Math.sqrt($27);
  const $32 = t * $31;
  const $33 = $30 - $32;
  const $34 = 0.024 * $33;
  const $35 = -x;
  const $36 = z * w0;
  const $37 = $35 * wz0;
  const $38 = $36 + $37;
  const $39 = $38 / $29;
  const $40 = 0.013 * $39;
  const $41 = $40 + q;
  const $42 = Math.sin($41);
  const $43 = 1.1 * $42;
  const $44 = $34 + $43;
  const $45 = $44 + p;
  const $46 = Math.sin($45);
  const $47 = 0.2 * $46;
  const $48 = 0.09 * $33;
  const $49 = 0.041 * $39;
  const $50 = $49 + p;
  const $51 = Math.sin($50);
  const $52 = 1.4 * $51;
  const $53 = $48 + $52;
  const $54 = $53 + q;
  const $55 = Math.sin($54);
  const $56 = 0.14 * $55;
  const $57 = $47 + $56;
  const $58 = $21 * $57;
  const $59 = $18 + $58;
  const $60 = $13 * $59;
  const $61 = 0.016 * z;
  const $62 = 0.022 * $7;
  const $63 = $61 + $62;
  const $64 = 0.21 * t;
  const $65 = $63 + $64;
  const $66 = $65 + p;
  const $67 = Math.sin($66);
  const $68 = swirl * $67;
  const $69 = 0.012 * x;
  const $70 = $69 + q;
  const $71 = Math.cos($70);
  const $72 = $68 * $71;
  const $73 = 0.45 * swirl;
  const $74 = 0.009 * z;
  const $75 = 0.034 * $7;
  const $76 = $74 - $75;
  const $77 = 0.13 * t;
  const $78 = $76 + $77;
  const $79 = $78 + q;
  const $80 = Math.cos($79);
  const $81 = $73 * $80;
  const $82 = $72 + $81;
  const $83 = $60 + $82;
  return $83;
}

export function wind_z(x, z, h, t, w0, wz0, swirl, p, q) {
  const $0 = 0.067 * t;
  const $1 = $0 + q;
  const $2 = Math.sin($1);
  const $3 = 0.2 * $2;
  const $4 = $3 * w0;
  const $5 = wz0 + $4;
  const $6 = Math.max(h, 0);
  const $7 = Math.min($6, 200);
  const $8 = $7 * $7;
  const $9 = $8 / 400;
  const $10 = $7 - $9;
  const $11 = 0.018 * $10;
  const $12 = 0.52 + $11;
  const $13 = $5 * $12;
  const $14 = 0.11 * t;
  const $15 = $14 + p;
  const $16 = Math.sin($15);
  const $17 = 0.16 * $16;
  const $18 = 1 + $17;
  const $19 = $7 / 200;
  const $20 = 1 - $19;
  const $21 = $20 * $20;
  const $22 = x * w0;
  const $23 = z * wz0;
  const $24 = $22 + $23;
  const $25 = w0 * w0;
  const $26 = wz0 * wz0;
  const $27 = $25 + $26;
  const $28 = $27 + 0.0001;
  const $29 = Math.sqrt($28);
  const $30 = $24 / $29;
  const $31 = Math.sqrt($27);
  const $32 = t * $31;
  const $33 = $30 - $32;
  const $34 = 0.024 * $33;
  const $35 = -x;
  const $36 = z * w0;
  const $37 = $35 * wz0;
  const $38 = $36 + $37;
  const $39 = $38 / $29;
  const $40 = 0.013 * $39;
  const $41 = $40 + q;
  const $42 = Math.sin($41);
  const $43 = 1.1 * $42;
  const $44 = $34 + $43;
  const $45 = $44 + p;
  const $46 = Math.sin($45);
  const $47 = 0.2 * $46;
  const $48 = 0.09 * $33;
  const $49 = 0.041 * $39;
  const $50 = $49 + p;
  const $51 = Math.sin($50);
  const $52 = 1.4 * $51;
  const $53 = $48 + $52;
  const $54 = $53 + q;
  const $55 = Math.sin($54);
  const $56 = 0.14 * $55;
  const $57 = $47 + $56;
  const $58 = $21 * $57;
  const $59 = $18 + $58;
  const $60 = $13 * $59;
  const $61 = 0.75 * swirl;
  const $62 = 0.016 * z;
  const $63 = 0.022 * $7;
  const $64 = $62 + $63;
  const $65 = 0.21 * t;
  const $66 = $64 + $65;
  const $67 = $66 + p;
  const $68 = Math.cos($67);
  const $69 = $61 * $68;
  const $70 = 0.012 * x;
  const $71 = $70 + q;
  const $72 = Math.sin($71);
  const $73 = $69 * $72;
  const $74 = 0 - $73;
  const $75 = 0.4 * swirl;
  const $76 = 0.011 * x;
  const $77 = 0.028 * $7;
  const $78 = $76 + $77;
  const $79 = 0.17 * t;
  const $80 = $78 + $79;
  const $81 = $80 + p;
  const $82 = Math.sin($81);
  const $83 = $75 * $82;
  const $84 = $74 - $83;
  const $85 = $60 + $84;
  return $85;
}

export function follow(h) {
  const $0 = h - 1;
  const $1 = Math.max($0, 0);
  const $2 = $1 / 75;
  const $3 = -$2;
  const $4 = Math.exp($3);
  return $4;
}

export function churn(x, z, t, swirl, p, q) {
  const $0 = 0.36 * swirl;
  const $1 = 0.018 * x;
  const $2 = $1 + p;
  const $3 = Math.cos($2);
  const $4 = $0 * $3;
  const $5 = 0.017 * z;
  const $6 = 0.1 * t;
  const $7 = $5 + $6;
  const $8 = $7 + q;
  const $9 = Math.sin($8);
  const $10 = $4 * $9;
  const $11 = 0.024 * x;
  const $12 = 0.015 * z;
  const $13 = $11 - $12;
  const $14 = Math.sin($13);
  const $15 = 0.24 * $14;
  const $16 = $10 + $15;
  return $16;
}

export function warmth(gx, gz, sx, sy, sz) {
  const $0 = sy * sy;
  const $1 = 0.3276 * $0;
  const $2 = 1 - $1;
  const $3 = 0.9028 / $2;
  const $4 = Math.sqrt($3);
  const $5 = sy * $4;
  const $6 = $5 + 0.1;
  const $7 = $6 / 0.32;
  const $8 = Math.max($7, 0);
  const $9 = Math.min($8, 1);
  const $10 = $9 * $9;
  const $11 = 2 * $9;
  const $12 = 3 - $11;
  const $13 = $10 * $12;
  const $14 = gx * sx;
  const $15 = sy - $14;
  const $16 = gz * sz;
  const $17 = $15 - $16;
  const $18 = Math.max($17, 0);
  const $19 = $13 * $18;
  const $20 = gx * gx;
  const $21 = 1 + $20;
  const $22 = gz * gz;
  const $23 = $21 + $22;
  const $24 = Math.sqrt($23);
  const $25 = $19 / $24;
  const $26 = $20 + $22;
  const $27 = $25 * $26;
  const $28 = $26 + 0.04;
  const $29 = $27 / $28;
  return $29;
}

export function thermal(h, gx, gz, sx, sy, sz) {
  const $0 = sy * sy;
  const $1 = 0.3276 * $0;
  const $2 = 1 - $1;
  const $3 = 0.9028 / $2;
  const $4 = Math.sqrt($3);
  const $5 = sy * $4;
  const $6 = $5 + 0.1;
  const $7 = $6 / 0.32;
  const $8 = Math.max($7, 0);
  const $9 = Math.min($8, 1);
  const $10 = $9 * $9;
  const $11 = 2 * $9;
  const $12 = 3 - $11;
  const $13 = $10 * $12;
  const $14 = gx * sx;
  const $15 = sy - $14;
  const $16 = gz * sz;
  const $17 = $15 - $16;
  const $18 = Math.max($17, 0);
  const $19 = $13 * $18;
  const $20 = gx * gx;
  const $21 = 1 + $20;
  const $22 = gz * gz;
  const $23 = $21 + $22;
  const $24 = Math.sqrt($23);
  const $25 = $19 / $24;
  const $26 = $20 + $22;
  const $27 = $25 * $26;
  const $28 = $26 + 0.04;
  const $29 = $27 / $28;
  const $30 = 2.2 * $29;
  const $31 = Math.max(h, 0);
  const $32 = $30 * $31;
  const $33 = $32 / 90;
  const $34 = $31 / 90;
  const $35 = 1 - $34;
  const $36 = Math.exp($35);
  const $37 = $33 * $36;
  return $37;
}

export function wind_y(x, z, h, t, u, v, gx, gz, swirl, p, q, sx, sy, sz) {
  const $0 = h - 1;
  const $1 = Math.max($0, 0);
  const $2 = $1 / 75;
  const $3 = -$2;
  const $4 = Math.exp($3);
  const $5 = u * gx;
  const $6 = v * gz;
  const $7 = $5 + $6;
  const $8 = $4 * $7;
  const $9 = 1 - $4;
  const $10 = 0.36 * swirl;
  const $11 = 0.018 * x;
  const $12 = $11 + p;
  const $13 = Math.cos($12);
  const $14 = $10 * $13;
  const $15 = 0.017 * z;
  const $16 = 0.1 * t;
  const $17 = $15 + $16;
  const $18 = $17 + q;
  const $19 = Math.sin($18);
  const $20 = $14 * $19;
  const $21 = 0.024 * x;
  const $22 = 0.015 * z;
  const $23 = $21 - $22;
  const $24 = Math.sin($23);
  const $25 = 0.24 * $24;
  const $26 = $20 + $25;
  const $27 = $9 * $26;
  const $28 = $8 + $27;
  const $29 = sy * sy;
  const $30 = 0.3276 * $29;
  const $31 = 1 - $30;
  const $32 = 0.9028 / $31;
  const $33 = Math.sqrt($32);
  const $34 = sy * $33;
  const $35 = $34 + 0.1;
  const $36 = $35 / 0.32;
  const $37 = Math.max($36, 0);
  const $38 = Math.min($37, 1);
  const $39 = $38 * $38;
  const $40 = 2 * $38;
  const $41 = 3 - $40;
  const $42 = $39 * $41;
  const $43 = gx * sx;
  const $44 = sy - $43;
  const $45 = gz * sz;
  const $46 = $44 - $45;
  const $47 = Math.max($46, 0);
  const $48 = $42 * $47;
  const $49 = gx * gx;
  const $50 = 1 + $49;
  const $51 = gz * gz;
  const $52 = $50 + $51;
  const $53 = Math.sqrt($52);
  const $54 = $48 / $53;
  const $55 = $49 + $51;
  const $56 = $54 * $55;
  const $57 = $55 + 0.04;
  const $58 = $56 / $57;
  const $59 = 2.2 * $58;
  const $60 = Math.max(h, 0);
  const $61 = $59 * $60;
  const $62 = $61 / 90;
  const $63 = $60 / 90;
  const $64 = 1 - $63;
  const $65 = Math.exp($64);
  const $66 = $62 * $65;
  const $67 = $28 + $66;
  return $67;
}

export function shore(ground, sea) {
  const $0 = sea - ground;
  const $1 = Math.max($0, 0);
  const $2 = $1 / 2;
  const $3 = -$2;
  const $4 = Math.exp($3);
  return $4;
}

export const hour_turn = 0.2617993877991494;

export function sun_sine(hour) {
  const $0 = hour - 6;
  const $1 = $0 * 0.2617993877991494;
  const $2 = Math.sin($1);
  return $2;
}

export function sun_long(hour) {
  const $0 = hour - 6;
  const $1 = $0 * 0.2617993877991494;
  const $2 = Math.cos($1);
  const $3 = 0.82 * $2;
  const $4 = $3 * $3;
  const $5 = Math.sin($1);
  const $6 = $5 * $5;
  const $7 = $4 + $6;
  const $8 = $7 + 0.2304;
  const $9 = Math.sqrt($8);
  return $9;
}

export function sun_x(hour) {
  const $0 = hour - 6;
  const $1 = $0 * 0.2617993877991494;
  const $2 = Math.cos($1);
  const $3 = 0.82 * $2;
  const $4 = $3 * $3;
  const $5 = Math.sin($1);
  const $6 = $5 * $5;
  const $7 = $4 + $6;
  const $8 = $7 + 0.2304;
  const $9 = Math.sqrt($8);
  const $10 = $3 / $9;
  return $10;
}

export function sun_y(hour) {
  const $0 = hour - 6;
  const $1 = $0 * 0.2617993877991494;
  const $2 = Math.sin($1);
  const $3 = Math.cos($1);
  const $4 = 0.82 * $3;
  const $5 = $4 * $4;
  const $6 = $2 * $2;
  const $7 = $5 + $6;
  const $8 = $7 + 0.2304;
  const $9 = Math.sqrt($8);
  const $10 = $2 / $9;
  return $10;
}

export function sun_z(hour) {
  const $0 = hour - 6;
  const $1 = $0 * 0.2617993877991494;
  const $2 = Math.cos($1);
  const $3 = 0.82 * $2;
  const $4 = $3 * $3;
  const $5 = Math.sin($1);
  const $6 = $5 * $5;
  const $7 = $4 + $6;
  const $8 = $7 + 0.2304;
  const $9 = Math.sqrt($8);
  const $10 = 0.48 / $9;
  const $11 = 0 - $10;
  return $11;
}

export function sine_of(sy) {
  const $0 = sy * sy;
  const $1 = 0.3276 * $0;
  const $2 = 1 - $1;
  const $3 = 0.9028 / $2;
  const $4 = Math.sqrt($3);
  const $5 = sy * $4;
  return $5;
}

export function smooth(far) {
  const $0 = Math.max(far, 0);
  const $1 = Math.min($0, 1);
  const $2 = $1 * $1;
  const $3 = 2 * $1;
  const $4 = 3 - $3;
  const $5 = $2 * $4;
  return $5;
}

export function daylight(sine) {
  const $0 = sine + 0.1;
  const $1 = $0 / 0.32;
  const $2 = Math.max($1, 0);
  const $3 = Math.min($2, 1);
  const $4 = $3 * $3;
  const $5 = 2 * $3;
  const $6 = 3 - $5;
  const $7 = $4 * $6;
  return $7;
}

export function dusk(sine) {
  const $0 = sine - 0.04;
  const $1 = $0 / 0.16;
  const $2 = $1 * $1;
  const $3 = -$2;
  const $4 = Math.exp($3);
  return $4;
}

export function flux(far, near, beyond, part) {
  const $0 = 1 - part;
  const $1 = near - far;
  const $2 = beyond - near;
  const $3 = $1 * $2;
  const $4 = Math.max($3, 0);
  const $5 = $0 * $4;
  const $6 = beyond - far;
  const $7 = Math.abs($6);
  const $8 = $7 + 1e-12;
  const $9 = $5 / $8;
  const $10 = $6 / $8;
  const $11 = $9 * $10;
  const $12 = near + $11;
  const $13 = part * $12;
  return $13;
}

export function steer(dt) {
  const $0 = Math.abs(dt);
  const $1 = $0 + 1e-12;
  const $2 = dt / $1;
  return $2;
}

export function holds(lift) {
  const $0 = Math.max(lift, (-1));
  const $1 = Math.min($0, 1.5);
  const $2 = 0.3 * $1;
  const $3 = 1 - $2;
  return $3;
}

export function condense(vapour, water, lift, dt) {
  const $0 = Math.max(lift, (-1));
  const $1 = Math.min($0, 1.5);
  const $2 = 0.3 * $1;
  const $3 = 1 - $2;
  const $4 = vapour - $3;
  const $5 = Math.max($4, 0);
  const $6 = $5 * dt;
  const $7 = $6 / 40;
  const $8 = $3 - vapour;
  const $9 = Math.max($8, 0);
  const $10 = $9 * dt;
  const $11 = $10 / 20;
  const $12 = Math.min($11, water);
  const $13 = $7 - $12;
  return $13;
}

export function fed(vapour, want, dt) {
  const $0 = want - vapour;
  const $1 = $0 * dt;
  const $2 = $1 / 60;
  return $2;
}

export function thinned(water, dt) {
  const $0 = water * dt;
  const $1 = $0 / 120;
  return $1;
}

export function supply(far) {
  const $0 = Math.max(far, 0);
  const $1 = Math.min($0, 1);
  const $2 = $1 * $1;
  const $3 = 2 * $1;
  const $4 = 3 - $3;
  const $5 = $2 * $4;
  const $6 = 1.133 * $5;
  const $7 = 0.7 + $6;
  return $7;
}

export function lean(speed) {
  const $0 = 0.07 * speed;
  const $1 = $0 / 1.2;
  const $2 = -$1;
  const $3 = Math.exp($2);
  const $4 = 1 - $3;
  const $5 = 1.2 * $4;
  return $5;
}
