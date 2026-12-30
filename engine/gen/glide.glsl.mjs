// Written by engine/tools/compile_sel.py. Do not edit: change sel/glide.sel and run it again.
// sha256 of sel/glide.sel: 8a68401f07084320d8447bbd4aaa16a11e9d31ea0d1cf9949055ac4bed4afa9e
// sel 1.5.0, sel2metal 0.2.0

export const glsl = {

g: `const float glide_g = 9.81;`,

airspeed_min: `const float glide_airspeed_min = 19.0;`,

airspeed_max: `const float glide_airspeed_max = 50.0;`,

bank_max: `const float glide_bank_max = 0.785398163;`,

airspeed_rate: `const float glide_airspeed_rate = 3.0;`,

bank_rate: `const float glide_bank_rate = 0.8;`,

glide_best: `const float glide_glide_best = 34.0;`,

glide_at: `const float glide_glide_at = 26.0;`,

sink: `float glide_sink(float a_airspeed, float a_bank) {
  float s0 = a_airspeed / 26.0;
  float s1 = s0 * s0;
  float s2 = s1 * s0;
  float s3 = cos(a_bank);
  float s4 = s3 * s3;
  float s5 = a_airspeed * s4;
  float s6 = 26.0 / s5;
  float s7 = s2 + s6;
  float s8 = 0.382352941 * s7;
  return s8;
}`,

turn: `float glide_turn(float a_airspeed, float a_bank) {
  float s0 = sin(a_bank);
  float s1 = 9.81 * s0;
  float s2 = cos(a_bank);
  float s3 = s2 * a_airspeed;
  float s4 = s1 / s3;
  return s4;
}`,

energy: `float glide_energy(float a_y, float a_airspeed) {
  float s0 = a_airspeed * a_airspeed;
  float s1 = s0 / 19.62;
  float s2 = a_y + s1;
  return s2;
}`,

along: `float glide_along(float a_airspeed, float a_climb) {
  float s0 = a_airspeed * a_airspeed;
  float s1 = a_climb * a_climb;
  float s2 = s0 - s1;
  float s3 = max(s2, 0.0);
  float s4 = sqrt(s3);
  return s4;
}`,

ramp: `float glide_ramp(float a_from, float a_to, float a_rate, float a_dt) {
  float s0 = a_to - a_from;
  float s1 = a_rate * a_dt;
  float s2 = 0.0 - s1;
  float s3 = max(s0, s2);
  float s4 = min(s3, s1);
  float s5 = a_from + s4;
  return s5;
}`,

ramp_mean: `float glide_ramp_mean(float a_from, float a_to, float a_rate, float a_dt) {
  float s0 = a_to - a_from;
  float s1 = a_rate * a_dt;
  float s2 = abs(s0);
  float s3 = max(s2, 1e-09);
  float s4 = 2.0 * s3;
  float s5 = s1 / s4;
  float s6 = 1.0 - s5;
  float s7 = 2.0 * a_rate;
  float s8 = s7 * a_dt;
  float s9 = s2 / s8;
  float s10 = min(s9, 0.5);
  float s11 = max(s6, s10);
  float s12 = s0 * s11;
  float s13 = a_to - s12;
  return s13;
}`,

ahead: `const float glide_ahead = 4.0;`,

clear: `const float glide_clear = 15.0;`,

};
