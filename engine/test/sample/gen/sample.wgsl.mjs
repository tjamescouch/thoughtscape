// Written by engine/tools/compile_sel.py. Do not edit: change sel/sample.sel and run it again.
// sha256 of sel/sample.sel: c9b0741a2e3a7834054b69c98f092f3eae0b3d07b317c7a8eee584d698b91c53
// sel 1.3.0, sel2metal 0.2.0

export const wgsl = {

tall: `const sample_tall: f32 = 60.0;`,

wide: `const sample_wide: f32 = 1800.0;`,

third: `const sample_third: f32 = 0.333333333;`,

exact: `const sample_exact: f32 = 0.123456789;`,

hill: `fn sample_hill(a_x: f32, a_z: f32) -> f32 {
  let s0: f32 = a_x - 40.0;
  let s1: f32 = s0 * s0;
  let s2: f32 = a_z - 30.0;
  let s3: f32 = s2 * s2;
  let s4: f32 = s1 + s3;
  let s5: f32 = -s4;
  let s6: f32 = s5 / 1800.0;
  let s7: f32 = exp(s6);
  let s8: f32 = 60.0 * s7;
  return s8;
}`,

hill_gx: `fn sample_hill_gx(a_x: f32, a_z: f32) -> f32 {
  let s0: f32 = a_x - 40.0;
  let s1: f32 = s0 * s0;
  let s2: f32 = a_z - 30.0;
  let s3: f32 = s2 * s2;
  let s4: f32 = s1 + s3;
  let s5: f32 = -s4;
  let s6: f32 = s5 / 1800.0;
  let s7: f32 = exp(s6);
  let s8: f32 = 2.0 * s0;
  let s9: f32 = -s8;
  let s10: f32 = s9 / 1800.0;
  let s11: f32 = s7 * s10;
  let s12: f32 = 60.0 * s11;
  return s12;
}`,

hill_gz: `fn sample_hill_gz(a_x: f32, a_z: f32) -> f32 {
  let s0: f32 = a_x - 40.0;
  let s1: f32 = s0 * s0;
  let s2: f32 = a_z - 30.0;
  let s3: f32 = s2 * s2;
  let s4: f32 = s1 + s3;
  let s5: f32 = -s4;
  let s6: f32 = s5 / 1800.0;
  let s7: f32 = exp(s6);
  let s8: f32 = 2.0 * s2;
  let s9: f32 = -s8;
  let s10: f32 = s9 / 1800.0;
  let s11: f32 = s7 * s10;
  let s12: f32 = 60.0 * s11;
  return s12;
}`,

gust: `fn sample_gust(a_x: f32, a_z: f32, a_t: f32) -> f32 {
  let s0b = a_x < 10.0;
  let s1: f32 = 0.11 * a_t;
  let s2: f32 = s1 + 0.123456789;
  let s3: f32 = sin(s2);
  let s4: f32 = 2.5 * s3;
  let s5: f32 = 7.5 + s4;
  let s6: f32 = a_z / 50.0;
  let s7: f32 = select(tanh(clamp(s6, -20.0, 20.0)), s6 * (1.0 - s6 * s6 * (1.0 / 3.0 - s6 * s6 * (2.0 / 15.0 - s6 * s6 * (17.0 / 315.0 - s6 * s6 * 62.0 / 2835.0)))), abs(s6) < 0.25);
  let s8: f32 = max(0.0, s7);
  let s9: f32 = select(s8, s5, s0b);
  let s10: f32 = a_x - a_t;
  let s11: f32 = (s10 - 7.0 * floor(s10 / 7.0));
  let s12: f32 = 0.333333333 * s11;
  let s13: f32 = s9 + s12;
  let s14: f32 = abs(a_z);
  let s15: f32 = pow(s14, 1.5);
  let s16: f32 = 0.01 * s15;
  let s17: f32 = s13 + s16;
  return s17;
}`,

speed: `fn sample_speed(a_u: f32, a_w: f32) -> f32 {
  let s0: f32 = a_u * a_u;
  let s1: f32 = a_w * a_w;
  let s2: f32 = s0 + s1;
  let s3: f32 = s2 + 1e-09;
  let s4: f32 = sqrt(s3);
  return s4;
}`,

small: `fn sample_small(a_a: f32) -> f32 {
  let s0: f32 = select(exp(a_a) - 1.0, a_a * (1.0 + a_a / 2.0 * (1.0 + a_a / 3.0 * (1.0 + a_a / 4.0 * (1.0 + a_a / 5.0 * (1.0 + a_a / 6.0 * (1.0 + a_a / 7.0)))))), abs(a_a) < 0.5);
  let s1: f32 = a_a * a_a;
  let s2: f32 = select(log(1.0 + s1), 2.0 * (s1 / (2.0 + s1)) * (1.0 + (s1 / (2.0 + s1)) * (s1 / (2.0 + s1)) * (1.0 / 3.0 + (s1 / (2.0 + s1)) * (s1 / (2.0 + s1)) * (0.2 + (s1 / (2.0 + s1)) * (s1 / (2.0 + s1)) * (1.0 / 7.0 + (s1 / (2.0 + s1)) * (s1 / (2.0 + s1)) / 9.0)))), abs(s1) < 0.5);
  let s3: f32 = 2.0 * s2;
  let s4: f32 = s0 + s3;
  let s5: f32 = select(tanh(clamp(a_a, -20.0, 20.0)), a_a * (1.0 - a_a * a_a * (1.0 / 3.0 - a_a * a_a * (2.0 / 15.0 - a_a * a_a * (17.0 / 315.0 - a_a * a_a * 62.0 / 2835.0)))), abs(a_a) < 0.25);
  let s6: f32 = 3.0 * s5;
  let s7: f32 = s4 + s6;
  return s7;
}`,

past: `fn sample_past(a_far: f32) -> f32 {
  let s0: f32 = a_far - 5000.0;
  let s1: f32 = log(s0);
  return s1;
}`,

};
