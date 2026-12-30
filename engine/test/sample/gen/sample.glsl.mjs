// Written by engine/tools/compile_sel.py. Do not edit: change sel/sample.sel and run it again.
// sha256 of sel/sample.sel: d57df274a55a192ac0a67af96afbefdfda2e168eb23637ee9bd6c2e45e4ebcf2
// sel 1.3.0, sel2metal 0.2.0

export const glsl = {

tall: `const float sample_tall = 60.0;`,

wide: `const float sample_wide = 1800.0;`,

third: `const float sample_third = 0.333333333;`,

exact: `const float sample_exact = 0.123456789;`,

hill: `float sample_hill(float a_x, float a_z) {
  float s0 = a_x - 40.0;
  float s1 = s0 * s0;
  float s2 = a_z - 30.0;
  float s3 = s2 * s2;
  float s4 = s1 + s3;
  float s5 = -s4;
  float s6 = s5 / 1800.0;
  float s7 = exp(s6);
  float s8 = 60.0 * s7;
  return s8;
}`,

hill_gx: `float sample_hill_gx(float a_x, float a_z) {
  float s0 = a_x - 40.0;
  float s1 = s0 * s0;
  float s2 = a_z - 30.0;
  float s3 = s2 * s2;
  float s4 = s1 + s3;
  float s5 = -s4;
  float s6 = s5 / 1800.0;
  float s7 = exp(s6);
  float s8 = 2.0 * s0;
  float s9 = -s8;
  float s10 = s9 / 1800.0;
  float s11 = s7 * s10;
  float s12 = 60.0 * s11;
  return s12;
}`,

hill_gz: `float sample_hill_gz(float a_x, float a_z) {
  float s0 = a_x - 40.0;
  float s1 = s0 * s0;
  float s2 = a_z - 30.0;
  float s3 = s2 * s2;
  float s4 = s1 + s3;
  float s5 = -s4;
  float s6 = s5 / 1800.0;
  float s7 = exp(s6);
  float s8 = 2.0 * s2;
  float s9 = -s8;
  float s10 = s9 / 1800.0;
  float s11 = s7 * s10;
  float s12 = 60.0 * s11;
  return s12;
}`,

gust: `float sample_gust(float a_x, float a_z, float a_t) {
  bool s0b = a_x < 10.0;
  float s1 = 0.11 * a_t;
  float s2 = s1 + 0.123456789;
  float s3 = sin(s2);
  float s4 = 2.5 * s3;
  float s5 = 7.5 + s4;
  float s6 = a_z / 50.0;
  float s7 = tanh(s6);
  float s8 = max(0.0, s7);
  float s9 = s0b ? s5 : s8;
  float s10 = a_x - a_t;
  float s11 = mod(s10, 7.0);
  float s12 = 0.333333333 * s11;
  float s13 = s9 + s12;
  float s14 = abs(a_z);
  float s15 = pow(s14, 1.5);
  float s16 = 0.01 * s15;
  float s17 = s13 + s16;
  return s17;
}`,

speed: `float sample_speed(float a_u, float a_w) {
  float s0 = a_u * a_u;
  float s1 = a_w * a_w;
  float s2 = s0 + s1;
  float s3 = s2 + 1e-09;
  float s4 = sqrt(s3);
  return s4;
}`,

};
