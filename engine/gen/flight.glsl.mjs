// Written by engine/tools/compile_sel.py. Do not edit: change sel/flight.sel and run it again.
// sha256 of sel/flight.sel: e5a125ec07f57224fc84599ea7f1a37cecc0a5e070f2bd988d07b0c3d64a28c1
// sel 1.5.0, sel2metal 0.2.0

export const glsl = {

g: `const float flight_g = 9.81;`,

shell_dt: `const float flight_shell_dt = 0.058;`,

shell_drag: `const float flight_shell_drag = 0.036;`,

start_x: `float flight_start_x(float a_elevation, float a_bearing, float a_speed) {
  float s0 = cos(a_elevation);
  float s1 = a_speed * s0;
  float s2 = cos(a_bearing);
  float s3 = s1 * s2;
  return s3;
}`,

start_y: `float flight_start_y(float a_elevation, float a_speed) {
  float s0 = sin(a_elevation);
  float s1 = a_speed * s0;
  return s1;
}`,

start_z: `float flight_start_z(float a_elevation, float a_bearing, float a_speed) {
  float s0 = cos(a_elevation);
  float s1 = a_speed * s0;
  float s2 = sin(a_bearing);
  float s3 = s1 * s2;
  return s3;
}`,

shell_level: `float flight_shell_level(float a_v, float a_w) {
  float s0 = a_w - a_v;
  float s1 = 0.036 * s0;
  float s2 = s1 * 0.058;
  float s3 = a_v + s2;
  return s3;
}`,

shell_up: `float flight_shell_up(float a_v, float a_w) {
  float s0 = a_w - a_v;
  float s1 = 0.036 * s0;
  float s2 = (-9.81) + s1;
  float s3 = s2 * 0.058;
  float s4 = a_v + s3;
  return s4;
}`,

aim_loss: `float flight_aim_loss(float a_dx, float a_dz, float a_speed) {
  float s0 = a_dx * a_dx;
  float s1 = a_dz * a_dz;
  float s2 = s0 + s1;
  float s3 = a_speed * a_speed;
  float s4 = 0.00045 * s3;
  float s5 = s2 + s4;
  return s5;
}`,

aim_low: `const float flight_aim_low = 0.174532925;`,

aim_high: `const float flight_aim_high = 1.25663706;`,

aim_slowest: `const float flight_aim_slowest = 30.0;`,

aim_fastest: `const float flight_aim_fastest = 240.0;`,

piece: `float flight_piece(float a_v, float a_w, float a_pull, float a_slip, float a_drag, float a_dt) {
  float s0 = a_v - a_w;
  float s1 = a_pull * a_dt;
  float s2 = s0 + s1;
  float s3 = a_drag * a_slip;
  float s4 = s3 * a_dt;
  float s5 = 1.0 + s4;
  float s6 = s2 / s5;
  float s7 = a_w + s6;
  return s7;
}`,

piece_falls: `float flight_piece_falls(float a_drag) {
  float s0 = 9.81 / a_drag;
  float s1 = sqrt(s0);
  return s1;
}`,

bounce_off: `float flight_bounce_off(float a_normal, float a_rest) {
  float s0 = 0.0 - a_normal;
  float s1 = max(s0, 0.0);
  float s2 = s1 * a_rest;
  return s2;
}`,

bounce_along: `float flight_bounce_along(float a_v) {
  float s0 = 0.58 * a_v;
  return s0;
}`,

piece_stops: `const float flight_piece_stops = 0.5;`,

drone_thrust: `const float flight_drone_thrust = 68.0;`,

drone_level: `float flight_drone_level(float a_v, float a_w, float a_push, float a_dt) {
  float s0 = a_push * 68.0;
  float s1 = a_w - a_v;
  float s2 = s1 * 1.45;
  float s3 = s0 + s2;
  float s4 = a_v * 1.35;
  float s5 = s3 - s4;
  float s6 = s5 * a_dt;
  float s7 = a_v + s6;
  return s7;
}`,

drone_up: `float flight_drone_up(float a_v, float a_w, float a_push, float a_dt) {
  float s0 = a_push * 68.0;
  float s1 = s0 * 0.72;
  float s2 = a_w - a_v;
  float s3 = s2 * 1.25;
  float s4 = s1 + s3;
  float s5 = a_v * 1.35;
  float s6 = s4 - s5;
  float s7 = s6 * a_dt;
  float s8 = a_v + s7;
  return s8;
}`,

drone_turn: `float flight_drone_turn(float a_turn, float a_side, float a_dt) {
  float s0 = a_turn * 1.75;
  float s1 = a_side * 0.014;
  float s2 = s0 - s1;
  float s3 = s2 * a_dt;
  return s3;
}`,

drone_nose: `float flight_drone_nose(float a_push, float a_gust) {
  float s0 = 0.32 * a_push;
  float s1 = 0.035 * a_gust;
  float s2 = s0 - s1;
  float s3 = max(s2, (-0.42));
  float s4 = min(s3, 0.42);
  return s4;
}`,

drone_lean: `float flight_drone_lean(float a_push, float a_gust) {
  float s0 = 0.36 * a_push;
  float s1 = 0.042 * a_gust;
  float s2 = s0 - s1;
  float s3 = max(s2, (-0.46));
  float s4 = min(s3, 0.46);
  return s4;
}`,

drone_tilt: `float flight_drone_tilt(float a_before, float a_want, float a_dt) {
  float s0 = a_want - a_before;
  float s1 = (-8.0) * a_dt;
  float s2 = exp(s1);
  float s3 = 1.0 - s2;
  float s4 = s0 * s3;
  float s5 = a_before + s4;
  return s5;
}`,

drone_floor: `const float flight_drone_floor = 3.2;`,

};
