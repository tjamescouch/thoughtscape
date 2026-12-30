// Written by engine/tools/compile_sel.py. Do not edit: change sel/flight.sel and run it again.
// sha256 of sel/flight.sel: e5a125ec07f57224fc84599ea7f1a37cecc0a5e070f2bd988d07b0c3d64a28c1
// sel 1.5.0, sel2metal 0.2.0

export const g = 9.81;

export const shell_dt = 0.058;

export const shell_drag = 0.036;

export function start_x(elevation, bearing, speed) {
  const $0 = Math.cos(elevation);
  const $1 = speed * $0;
  const $2 = Math.cos(bearing);
  const $3 = $1 * $2;
  return $3;
}

export function start_y(elevation, speed) {
  const $0 = Math.sin(elevation);
  const $1 = speed * $0;
  return $1;
}

export function start_z(elevation, bearing, speed) {
  const $0 = Math.cos(elevation);
  const $1 = speed * $0;
  const $2 = Math.sin(bearing);
  const $3 = $1 * $2;
  return $3;
}

export function shell_level(v, w) {
  const $0 = w - v;
  const $1 = 0.036 * $0;
  const $2 = $1 * 0.058;
  const $3 = v + $2;
  return $3;
}

export function shell_up(v, w) {
  const $0 = w - v;
  const $1 = 0.036 * $0;
  const $2 = (-9.81) + $1;
  const $3 = $2 * 0.058;
  const $4 = v + $3;
  return $4;
}

export function aim_loss(dx, dz, speed) {
  const $0 = dx * dx;
  const $1 = dz * dz;
  const $2 = $0 + $1;
  const $3 = speed * speed;
  const $4 = 0.00045 * $3;
  const $5 = $2 + $4;
  return $5;
}

export const aim_low = 0.17453292519943295;

export const aim_high = 1.2566370614359172;

export const aim_slowest = 30;

export const aim_fastest = 240;

export function piece(v, w, pull, slip, drag, dt) {
  const $0 = v - w;
  const $1 = pull * dt;
  const $2 = $0 + $1;
  const $3 = drag * slip;
  const $4 = $3 * dt;
  const $5 = 1 + $4;
  const $6 = $2 / $5;
  const $7 = w + $6;
  return $7;
}

export function piece_falls(drag) {
  const $0 = 9.81 / drag;
  const $1 = Math.sqrt($0);
  return $1;
}

export function bounce_off(normal, rest) {
  const $0 = 0 - normal;
  const $1 = Math.max($0, 0);
  const $2 = $1 * rest;
  return $2;
}

export function bounce_along(v) {
  const $0 = 0.58 * v;
  return $0;
}

export const piece_stops = 0.5;

export const drone_thrust = 68;

export function drone_level(v, w, push, dt) {
  const $0 = push * 68;
  const $1 = w - v;
  const $2 = $1 * 1.45;
  const $3 = $0 + $2;
  const $4 = v * 1.35;
  const $5 = $3 - $4;
  const $6 = $5 * dt;
  const $7 = v + $6;
  return $7;
}

export function drone_up(v, w, push, dt) {
  const $0 = push * 68;
  const $1 = $0 * 0.72;
  const $2 = w - v;
  const $3 = $2 * 1.25;
  const $4 = $1 + $3;
  const $5 = v * 1.35;
  const $6 = $4 - $5;
  const $7 = $6 * dt;
  const $8 = v + $7;
  return $8;
}

export function drone_turn(turn, side, dt) {
  const $0 = turn * 1.75;
  const $1 = side * 0.014;
  const $2 = $0 - $1;
  const $3 = $2 * dt;
  return $3;
}

export function drone_nose(push, gust) {
  const $0 = 0.32 * push;
  const $1 = 0.035 * gust;
  const $2 = $0 - $1;
  const $3 = Math.max($2, (-0.42));
  const $4 = Math.min($3, 0.42);
  return $4;
}

export function drone_lean(push, gust) {
  const $0 = 0.36 * push;
  const $1 = 0.042 * gust;
  const $2 = $0 - $1;
  const $3 = Math.max($2, (-0.46));
  const $4 = Math.min($3, 0.46);
  return $4;
}

export function drone_tilt(before, want, dt) {
  const $0 = want - before;
  const $1 = (-8) * dt;
  const $2 = Math.exp($1);
  const $3 = 1 - $2;
  const $4 = $0 * $3;
  const $5 = before + $4;
  return $5;
}

export const drone_floor = 3.2;
