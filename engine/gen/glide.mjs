// Written by engine/tools/compile_sel.py. Do not edit: change sel/glide.sel and run it again.
// sha256 of sel/glide.sel: 8a68401f07084320d8447bbd4aaa16a11e9d31ea0d1cf9949055ac4bed4afa9e
// sel 1.5.0, sel2metal 0.2.0

export const g = 9.81;

export const airspeed_min = 19;

export const airspeed_max = 50;

export const bank_max = 0.7853981633974483;

export const airspeed_rate = 3;

export const bank_rate = 0.8;

export const glide_best = 34;

export const glide_at = 26;

export function sink(airspeed, bank) {
  const $0 = airspeed / 26;
  const $1 = $0 * $0;
  const $2 = $1 * $0;
  const $3 = Math.cos(bank);
  const $4 = $3 * $3;
  const $5 = airspeed * $4;
  const $6 = 26 / $5;
  const $7 = $2 + $6;
  const $8 = 0.38235294117647056 * $7;
  return $8;
}

export function turn(airspeed, bank) {
  const $0 = Math.sin(bank);
  const $1 = 9.81 * $0;
  const $2 = Math.cos(bank);
  const $3 = $2 * airspeed;
  const $4 = $1 / $3;
  return $4;
}

export function energy(y, airspeed) {
  const $0 = airspeed * airspeed;
  const $1 = $0 / 19.62;
  const $2 = y + $1;
  return $2;
}

export function along(airspeed, climb) {
  const $0 = airspeed * airspeed;
  const $1 = climb * climb;
  const $2 = $0 - $1;
  const $3 = Math.max($2, 0);
  const $4 = Math.sqrt($3);
  return $4;
}

export function ramp(from, to, rate, dt) {
  const $0 = to - from;
  const $1 = rate * dt;
  const $2 = 0 - $1;
  const $3 = Math.max($0, $2);
  const $4 = Math.min($3, $1);
  const $5 = from + $4;
  return $5;
}

export function ramp_mean(from, to, rate, dt) {
  const $0 = to - from;
  const $1 = rate * dt;
  const $2 = Math.abs($0);
  const $3 = Math.max($2, 1e-09);
  const $4 = 2 * $3;
  const $5 = $1 / $4;
  const $6 = 1 - $5;
  const $7 = 2 * rate;
  const $8 = $7 * dt;
  const $9 = $2 / $8;
  const $10 = Math.min($9, 0.5);
  const $11 = Math.max($6, $10);
  const $12 = $0 * $11;
  const $13 = to - $12;
  return $13;
}

export const ahead = 4;

export const clear = 15;
