// Written by engine/tools/compile_sel.py. Do not edit: change sel/effects.sel and run it again.
// sha256 of sel/effects.sel: c938dfd6cf5d16457d8d5135935864a625b56c57c6fe3111c5f894ba1bc8d9f5
// sel 1.5.0, sel2metal 0.2.0

export function clip(x) {
  const $0 = Math.min(1, x);
  const $1 = Math.max(0, $0);
  return $1;
}

export function ease(x) {
  const $0 = Math.min(1, x);
  const $1 = Math.max(0, $0);
  const $2 = $1 * $1;
  const $3 = 2 * $1;
  const $4 = 3 - $3;
  const $5 = $2 * $4;
  return $5;
}

export const blast_time = 1.55;

export const blast_rise = 0.22;

export const blast_size = 7.2;

export function blast_core(u) {
  const $0 = u + 1e-09;
  const $1 = Math.pow($0, 0.42);
  const $2 = 6.4 * $1;
  const $3 = 0.8 + $2;
  return $3;
}

export function blast_ring(u) {
  const $0 = u + 1e-09;
  const $1 = Math.pow($0, 0.55);
  const $2 = 15.5 * $1;
  const $3 = 1.2 + $2;
  return $3;
}

export function blast_light(age) {
  const $0 = age / 0.22;
  const $1 = Math.min(1, $0);
  const $2 = Math.max(0, $1);
  const $3 = $2 * $2;
  const $4 = 2 * $2;
  const $5 = 3 - $4;
  const $6 = $3 * $5;
  const $7 = age / 1.55;
  const $8 = Math.min(1, $7);
  const $9 = Math.max(0, $8);
  const $10 = 1 - $9;
  const $11 = $10 * $10;
  const $12 = $6 * $11;
  return $12;
}

export function ring_seen(u) {
  const $0 = 8 * u;
  const $1 = Math.min(1, $0);
  const $2 = Math.max(0, $1);
  const $3 = $2 * $2;
  const $4 = 2 * $2;
  const $5 = 3 - $4;
  const $6 = $3 * $5;
  const $7 = Math.min(1, u);
  const $8 = Math.max(0, $7);
  const $9 = 1 - $8;
  const $10 = Math.pow($9, 1.5);
  const $11 = $6 * $10;
  return $11;
}

export const mushroom_time = 9.5;

export const mushroom_top = 146;

export function mushroom_rise(u) {
  const $0 = Math.min(1, u);
  const $1 = Math.max(0, $0);
  const $2 = 1 - $1;
  const $3 = Math.pow($2, 2.4);
  const $4 = 1 - $3;
  return $4;
}

export function cap_height(u) {
  const $0 = Math.min(1, u);
  const $1 = Math.max(0, $0);
  const $2 = 1 - $1;
  const $3 = Math.pow($2, 2.4);
  const $4 = 1 - $3;
  const $5 = 128 * $4;
  const $6 = 18 + $5;
  return $6;
}

export function cap_radius(u) {
  const $0 = Math.min(1, u);
  const $1 = Math.max(0, $0);
  const $2 = 1 - $1;
  const $3 = Math.pow($2, 2.4);
  const $4 = 1 - $3;
  const $5 = 2.15 * $4;
  const $6 = 0.55 + $5;
  const $7 = 20.65 * $6;
  return $7;
}

export function stem_radius(u) {
  const $0 = Math.min(1, u);
  const $1 = Math.max(0, $0);
  const $2 = 1 - $1;
  const $3 = Math.pow($2, 2.4);
  const $4 = 1 - $3;
  const $5 = 1.35 * $4;
  const $6 = 0.75 + $5;
  const $7 = 9 * $6;
  return $7;
}

export function mushroom_seen(u) {
  const $0 = u - 0.62;
  const $1 = $0 / 0.38;
  const $2 = Math.min(1, $1);
  const $3 = Math.max(0, $2);
  const $4 = $3 * $3;
  const $5 = 2 * $3;
  const $6 = 3 - $5;
  const $7 = $4 * $6;
  const $8 = 1 - $7;
  return $8;
}

export function mushroom_heat(age) {
  const $0 = age / 0.5;
  const $1 = Math.min(1, $0);
  const $2 = Math.max(0, $1);
  const $3 = $2 * $2;
  const $4 = 2 * $2;
  const $5 = 3 - $4;
  const $6 = $3 * $5;
  const $7 = age / 9.5;
  const $8 = Math.min(1, $7);
  const $9 = Math.max(0, $8);
  const $10 = 1 - $9;
  const $11 = Math.pow($10, 2.2);
  const $12 = $6 * $11;
  return $12;
}

export function carried(v, w, soak, dt) {
  const $0 = v - w;
  const $1 = soak * dt;
  const $2 = 0 - $1;
  const $3 = Math.exp($2);
  const $4 = $0 * $3;
  const $5 = w + $4;
  return $5;
}

export function puff_grown(u) {
  const $0 = u + 1e-09;
  const $1 = Math.sqrt($0);
  const $2 = 0.65 * $1;
  const $3 = 0.35 + $2;
  return $3;
}

export function puff_seen(u) {
  const $0 = 6 * u;
  const $1 = Math.min(1, $0);
  const $2 = Math.max(0, $1);
  const $3 = $2 * $2;
  const $4 = 2 * $2;
  const $5 = 3 - $4;
  const $6 = $3 * $5;
  const $7 = Math.min(1, u);
  const $8 = Math.max(0, $7);
  const $9 = 1 - $8;
  const $10 = Math.pow($9, 1.5);
  const $11 = $6 * $10;
  return $11;
}

export const glow_full = 200;

export function glow(speed) {
  const $0 = speed / 200;
  const $1 = $0 * $0;
  const $2 = $1 * $0;
  const $3 = Math.min(1, $2);
  return $3;
}

export const tip_ratio = 6;

export const rotor_fastest = 2.5;

export function rotor_spin(speed, radius) {
  const $0 = 6 * speed;
  const $1 = $0 / radius;
  const $2 = Math.min(2.5, $1);
  return $2;
}

export function rotor_turns(dt) {
  const $0 = 0.8 * dt;
  const $1 = 0 - $0;
  const $2 = Math.exp($1);
  const $3 = 1 - $2;
  return $3;
}

export const shake_time = 1.6;

export function shake_left(age) {
  const $0 = 4.2 * age;
  const $1 = 0 - $0;
  const $2 = Math.exp($1);
  const $3 = $2 - 0.0012065382139580395;
  const $4 = Math.max(0, $3);
  const $5 = $4 / 0.998793461786042;
  return $5;
}

export function shake_side(age) {
  const $0 = 4.2 * age;
  const $1 = 0 - $0;
  const $2 = Math.exp($1);
  const $3 = $2 - 0.0012065382139580395;
  const $4 = Math.max(0, $3);
  const $5 = $4 / 0.998793461786042;
  const $6 = 9.5 * age;
  const $7 = Math.sin($6);
  const $8 = $5 * $7;
  return $8;
}

export function shake_up(age) {
  const $0 = 4.2 * age;
  const $1 = 0 - $0;
  const $2 = Math.exp($1);
  const $3 = $2 - 0.0012065382139580395;
  const $4 = Math.max(0, $3);
  const $5 = $4 / 0.998793461786042;
  const $6 = 8.1 * age;
  const $7 = Math.sin($6);
  const $8 = $5 * $7;
  return $8;
}

export function shake_felt(far) {
  const $0 = far / 60;
  const $1 = 1 + $0;
  const $2 = 1 / $1;
  return $2;
}
