// Written by engine/tools/compile_sel.py. Do not edit: change sel/effects.sel and run it again.
// sha256 of sel/effects.sel: c938dfd6cf5d16457d8d5135935864a625b56c57c6fe3111c5f894ba1bc8d9f5
// sel 1.5.0, sel2metal 0.2.0

export const glsl = {

clip: `float effects_clip(float a_x) {
  float s0 = min(1.0, a_x);
  float s1 = max(0.0, s0);
  return s1;
}`,

ease: `float effects_ease(float a_x) {
  float s0 = min(1.0, a_x);
  float s1 = max(0.0, s0);
  float s2 = s1 * s1;
  float s3 = 2.0 * s1;
  float s4 = 3.0 - s3;
  float s5 = s2 * s4;
  return s5;
}`,

blast_time: `const float effects_blast_time = 1.55;`,

blast_rise: `const float effects_blast_rise = 0.22;`,

blast_size: `const float effects_blast_size = 7.2;`,

blast_core: `float effects_blast_core(float a_u) {
  float s0 = a_u + 1e-09;
  float s1 = pow(s0, 0.42);
  float s2 = 6.4 * s1;
  float s3 = 0.8 + s2;
  return s3;
}`,

blast_ring: `float effects_blast_ring(float a_u) {
  float s0 = a_u + 1e-09;
  float s1 = pow(s0, 0.55);
  float s2 = 15.5 * s1;
  float s3 = 1.2 + s2;
  return s3;
}`,

blast_light: `float effects_blast_light(float a_age) {
  float s0 = a_age / 0.22;
  float s1 = min(1.0, s0);
  float s2 = max(0.0, s1);
  float s3 = s2 * s2;
  float s4 = 2.0 * s2;
  float s5 = 3.0 - s4;
  float s6 = s3 * s5;
  float s7 = a_age / 1.55;
  float s8 = min(1.0, s7);
  float s9 = max(0.0, s8);
  float s10 = 1.0 - s9;
  float s11 = s10 * s10;
  float s12 = s6 * s11;
  return s12;
}`,

ring_seen: `float effects_ring_seen(float a_u) {
  float s0 = 8.0 * a_u;
  float s1 = min(1.0, s0);
  float s2 = max(0.0, s1);
  float s3 = s2 * s2;
  float s4 = 2.0 * s2;
  float s5 = 3.0 - s4;
  float s6 = s3 * s5;
  float s7 = min(1.0, a_u);
  float s8 = max(0.0, s7);
  float s9 = 1.0 - s8;
  float s10 = pow(s9, 1.5);
  float s11 = s6 * s10;
  return s11;
}`,

mushroom_time: `const float effects_mushroom_time = 9.5;`,

mushroom_top: `const float effects_mushroom_top = 146.0;`,

mushroom_rise: `float effects_mushroom_rise(float a_u) {
  float s0 = min(1.0, a_u);
  float s1 = max(0.0, s0);
  float s2 = 1.0 - s1;
  float s3 = pow(s2, 2.4);
  float s4 = 1.0 - s3;
  return s4;
}`,

cap_height: `float effects_cap_height(float a_u) {
  float s0 = min(1.0, a_u);
  float s1 = max(0.0, s0);
  float s2 = 1.0 - s1;
  float s3 = pow(s2, 2.4);
  float s4 = 1.0 - s3;
  float s5 = 128.0 * s4;
  float s6 = 18.0 + s5;
  return s6;
}`,

cap_radius: `float effects_cap_radius(float a_u) {
  float s0 = min(1.0, a_u);
  float s1 = max(0.0, s0);
  float s2 = 1.0 - s1;
  float s3 = pow(s2, 2.4);
  float s4 = 1.0 - s3;
  float s5 = 2.15 * s4;
  float s6 = 0.55 + s5;
  float s7 = 20.65 * s6;
  return s7;
}`,

stem_radius: `float effects_stem_radius(float a_u) {
  float s0 = min(1.0, a_u);
  float s1 = max(0.0, s0);
  float s2 = 1.0 - s1;
  float s3 = pow(s2, 2.4);
  float s4 = 1.0 - s3;
  float s5 = 1.35 * s4;
  float s6 = 0.75 + s5;
  float s7 = 9.0 * s6;
  return s7;
}`,

mushroom_seen: `float effects_mushroom_seen(float a_u) {
  float s0 = a_u - 0.62;
  float s1 = s0 / 0.38;
  float s2 = min(1.0, s1);
  float s3 = max(0.0, s2);
  float s4 = s3 * s3;
  float s5 = 2.0 * s3;
  float s6 = 3.0 - s5;
  float s7 = s4 * s6;
  float s8 = 1.0 - s7;
  return s8;
}`,

mushroom_heat: `float effects_mushroom_heat(float a_age) {
  float s0 = a_age / 0.5;
  float s1 = min(1.0, s0);
  float s2 = max(0.0, s1);
  float s3 = s2 * s2;
  float s4 = 2.0 * s2;
  float s5 = 3.0 - s4;
  float s6 = s3 * s5;
  float s7 = a_age / 9.5;
  float s8 = min(1.0, s7);
  float s9 = max(0.0, s8);
  float s10 = 1.0 - s9;
  float s11 = pow(s10, 2.2);
  float s12 = s6 * s11;
  return s12;
}`,

carried: `float effects_carried(float a_v, float a_w, float a_soak, float a_dt) {
  float s0 = a_v - a_w;
  float s1 = a_soak * a_dt;
  float s2 = 0.0 - s1;
  float s3 = exp(s2);
  float s4 = s0 * s3;
  float s5 = a_w + s4;
  return s5;
}`,

puff_grown: `float effects_puff_grown(float a_u) {
  float s0 = a_u + 1e-09;
  float s1 = sqrt(s0);
  float s2 = 0.65 * s1;
  float s3 = 0.35 + s2;
  return s3;
}`,

puff_seen: `float effects_puff_seen(float a_u) {
  float s0 = 6.0 * a_u;
  float s1 = min(1.0, s0);
  float s2 = max(0.0, s1);
  float s3 = s2 * s2;
  float s4 = 2.0 * s2;
  float s5 = 3.0 - s4;
  float s6 = s3 * s5;
  float s7 = min(1.0, a_u);
  float s8 = max(0.0, s7);
  float s9 = 1.0 - s8;
  float s10 = pow(s9, 1.5);
  float s11 = s6 * s10;
  return s11;
}`,

glow_full: `const float effects_glow_full = 200.0;`,

glow: `float effects_glow(float a_speed) {
  float s0 = a_speed / 200.0;
  float s1 = s0 * s0;
  float s2 = s1 * s0;
  float s3 = min(1.0, s2);
  return s3;
}`,

tip_ratio: `const float effects_tip_ratio = 6.0;`,

rotor_fastest: `const float effects_rotor_fastest = 2.5;`,

rotor_spin: `float effects_rotor_spin(float a_speed, float a_radius) {
  float s0 = 6.0 * a_speed;
  float s1 = s0 / a_radius;
  float s2 = min(2.5, s1);
  return s2;
}`,

rotor_turns: `float effects_rotor_turns(float a_dt) {
  float s0 = 0.8 * a_dt;
  float s1 = 0.0 - s0;
  float s2 = exp(s1);
  float s3 = 1.0 - s2;
  return s3;
}`,

shake_time: `const float effects_shake_time = 1.6;`,

shake_left: `float effects_shake_left(float a_age) {
  float s0 = 4.2 * a_age;
  float s1 = 0.0 - s0;
  float s2 = exp(s1);
  float s3 = s2 - 0.00120653821;
  float s4 = max(0.0, s3);
  float s5 = s4 / 0.998793462;
  return s5;
}`,

shake_side: `float effects_shake_side(float a_age) {
  float s0 = 4.2 * a_age;
  float s1 = 0.0 - s0;
  float s2 = exp(s1);
  float s3 = s2 - 0.00120653821;
  float s4 = max(0.0, s3);
  float s5 = s4 / 0.998793462;
  float s6 = 9.5 * a_age;
  float s7 = sin(s6);
  float s8 = s5 * s7;
  return s8;
}`,

shake_up: `float effects_shake_up(float a_age) {
  float s0 = 4.2 * a_age;
  float s1 = 0.0 - s0;
  float s2 = exp(s1);
  float s3 = s2 - 0.00120653821;
  float s4 = max(0.0, s3);
  float s5 = s4 / 0.998793462;
  float s6 = 8.1 * a_age;
  float s7 = sin(s6);
  float s8 = s5 * s7;
  return s8;
}`,

shake_felt: `float effects_shake_felt(float a_far) {
  float s0 = a_far / 60.0;
  float s1 = 1.0 + s0;
  float s2 = 1.0 / s1;
  return s2;
}`,

};
