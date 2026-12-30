// Written by engine/tools/compile_sel.py. Do not edit: change sel/sample.sel and run it again.
// sha256 of sel/sample.sel: c9b0741a2e3a7834054b69c98f092f3eae0b3d07b317c7a8eee584d698b91c53
// sel 1.3.0, sel2metal 0.2.0

const mod = (a, b) => { const r = a % b; return r !== 0 && r < 0 !== b < 0 ? r + b : r; };

export const tall = 60;

export const wide = 1800;

export const third = 0.3333333333333333;

export const exact = 0.123456789012345;

export function hill(x, z) {
  const $0 = x - 40;
  const $1 = $0 * $0;
  const $2 = z - 30;
  const $3 = $2 * $2;
  const $4 = $1 + $3;
  const $5 = -$4;
  const $6 = $5 / 1800;
  const $7 = Math.exp($6);
  const $8 = 60 * $7;
  return $8;
}

export function hill_gx(x, z) {
  const $0 = x - 40;
  const $1 = $0 * $0;
  const $2 = z - 30;
  const $3 = $2 * $2;
  const $4 = $1 + $3;
  const $5 = -$4;
  const $6 = $5 / 1800;
  const $7 = Math.exp($6);
  const $8 = 2 * $0;
  const $9 = -$8;
  const $10 = $9 / 1800;
  const $11 = $7 * $10;
  const $12 = 60 * $11;
  return $12;
}

export function hill_gz(x, z) {
  const $0 = x - 40;
  const $1 = $0 * $0;
  const $2 = z - 30;
  const $3 = $2 * $2;
  const $4 = $1 + $3;
  const $5 = -$4;
  const $6 = $5 / 1800;
  const $7 = Math.exp($6);
  const $8 = 2 * $2;
  const $9 = -$8;
  const $10 = $9 / 1800;
  const $11 = $7 * $10;
  const $12 = 60 * $11;
  return $12;
}

export function gust(x, z, t) {
  const $0b = x < 10;
  const $1 = 0.11 * t;
  const $2 = $1 + 0.123456789012345;
  const $3 = Math.sin($2);
  const $4 = 2.5 * $3;
  const $5 = 7.5 + $4;
  const $6 = z / 50;
  const $7 = Math.tanh($6);
  const $8 = Math.max(0, $7);
  const $9 = $0b ? $5 : $8;
  const $10 = x - t;
  const $11 = mod($10, 7);
  const $12 = 0.3333333333333333 * $11;
  const $13 = $9 + $12;
  const $14 = Math.abs(z);
  const $15 = Math.pow($14, 1.5);
  const $16 = 0.01 * $15;
  const $17 = $13 + $16;
  return $17;
}

export function speed(u, w) {
  const $0 = u * u;
  const $1 = w * w;
  const $2 = $0 + $1;
  const $3 = $2 + 1e-09;
  const $4 = Math.sqrt($3);
  return $4;
}

export function small(a) {
  const $0 = Math.expm1(a);
  const $1 = a * a;
  const $2 = Math.log1p($1);
  const $3 = 2 * $2;
  const $4 = $0 + $3;
  const $5 = Math.tanh(a);
  const $6 = 3 * $5;
  const $7 = $4 + $6;
  return $7;
}

export function past(far) {
  const $0 = far - 5000;
  const $1 = Math.log($0);
  return $1;
}
