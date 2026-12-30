// Written by engine/tools/compile_sel.py. Do not edit: change sel/air.sel and run it again.
// sha256 of sel/air.sel: e093805bf44e1fd39e1ea64bbac7e2c7c114d4b6a3bb054aca7ffa377ae97e5a
// sel 1.3.0, sel2metal 0.2.0

export const glsl = {

plain_x: `float air_plain_x(float a_x, float a_y, float a_z, float a_w0, float a_wz0, float a_swirl) {
  float s0 = 0.018 * a_y;
  float s1 = 0.52 + s0;
  float s2 = a_w0 * s1;
  float s3 = 0.016 * a_z;
  float s4 = 0.022 * a_y;
  float s5 = s3 + s4;
  float s6 = sin(s5);
  float s7 = a_swirl * s6;
  float s8 = 0.012 * a_x;
  float s9 = cos(s8);
  float s10 = s7 * s9;
  float s11 = s2 + s10;
  float s12 = 0.45 * a_swirl;
  float s13 = 0.009 * a_z;
  float s14 = 0.034 * a_y;
  float s15 = s13 - s14;
  float s16 = cos(s15);
  float s17 = s12 * s16;
  float s18 = s11 + s17;
  return s18;
}`,

plain_y: `float air_plain_y(float a_x, float a_y, float a_z, float a_w0, float a_wz0, float a_swirl) {
  float s0 = 0.36 * a_swirl;
  float s1 = 0.018 * a_x;
  float s2 = cos(s1);
  float s3 = s0 * s2;
  float s4 = 0.017 * a_z;
  float s5 = sin(s4);
  float s6 = s3 * s5;
  float s7 = 0.024 * a_x;
  float s8 = 0.015 * a_z;
  float s9 = s7 - s8;
  float s10 = sin(s9);
  float s11 = 0.24 * s10;
  float s12 = s6 + s11;
  return s12;
}`,

plain_z: `float air_plain_z(float a_x, float a_y, float a_z, float a_w0, float a_wz0, float a_swirl) {
  float s0 = 0.017 * a_y;
  float s1 = 0.58 + s0;
  float s2 = a_wz0 * s1;
  float s3 = 0.015 * a_x;
  float s4 = 0.019 * a_y;
  float s5 = s3 - s4;
  float s6 = cos(s5);
  float s7 = a_swirl * s6;
  float s8 = 0.017 * a_z;
  float s9 = sin(s8);
  float s10 = s7 * s9;
  float s11 = s2 + s10;
  float s12 = 0.4 * a_swirl;
  float s13 = 0.011 * a_x;
  float s14 = 0.028 * a_y;
  float s15 = s13 + s14;
  float s16 = sin(s15);
  float s17 = s12 * s16;
  float s18 = s11 - s17;
  return s18;
}`,

wind_top: `const float air_wind_top = 200.0;`,

low: `float air_low(float a_h) {
  float s0 = max(a_h, 0.0);
  float s1 = min(s0, 200.0);
  return s1;
}`,

grown: `float air_grown(float a_h) {
  float s0 = max(a_h, 0.0);
  float s1 = min(s0, 200.0);
  float s2 = s1 * s1;
  float s3 = s2 / 400.0;
  float s4 = s1 - s3;
  return s4;
}`,

fresh: `float air_fresh(float a_t, float a_p) {
  float s0 = 0.11 * a_t;
  float s1 = s0 + a_p;
  float s2 = sin(s1);
  float s3 = 0.16 * s2;
  float s4 = 1.0 + s3;
  return s4;
}`,

veer: `float air_veer(float a_t, float a_q) {
  float s0 = 0.067 * a_t;
  float s1 = s0 + a_q;
  float s2 = sin(s1);
  float s3 = 0.2 * s2;
  return s3;
}`,

along: `float air_along(float a_x, float a_z, float a_w0, float a_wz0) {
  float s0 = a_x * a_w0;
  float s1 = a_z * a_wz0;
  float s2 = s0 + s1;
  float s3 = a_w0 * a_w0;
  float s4 = a_wz0 * a_wz0;
  float s5 = s3 + s4;
  float s6 = s5 + 0.0001;
  float s7 = sqrt(s6);
  float s8 = s2 / s7;
  return s8;
}`,

gust: `float air_gust(float a_x, float a_z, float a_h, float a_t, float a_w0, float a_wz0, float a_p, float a_q) {
  float s0 = max(a_h, 0.0);
  float s1 = min(s0, 200.0);
  float s2 = s1 / 200.0;
  float s3 = 1.0 - s2;
  float s4 = s3 * s3;
  float s5 = a_x * a_w0;
  float s6 = a_z * a_wz0;
  float s7 = s5 + s6;
  float s8 = a_w0 * a_w0;
  float s9 = a_wz0 * a_wz0;
  float s10 = s8 + s9;
  float s11 = s10 + 0.0001;
  float s12 = sqrt(s11);
  float s13 = s7 / s12;
  float s14 = sqrt(s10);
  float s15 = a_t * s14;
  float s16 = s13 - s15;
  float s17 = 0.024 * s16;
  float s18 = -a_x;
  float s19 = a_z * a_w0;
  float s20 = s18 * a_wz0;
  float s21 = s19 + s20;
  float s22 = s21 / s12;
  float s23 = 0.013 * s22;
  float s24 = s23 + a_q;
  float s25 = sin(s24);
  float s26 = 1.1 * s25;
  float s27 = s17 + s26;
  float s28 = s27 + a_p;
  float s29 = sin(s28);
  float s30 = 0.2 * s29;
  float s31 = 0.09 * s16;
  float s32 = 0.041 * s22;
  float s33 = s32 + a_p;
  float s34 = sin(s33);
  float s35 = 1.4 * s34;
  float s36 = s31 + s35;
  float s37 = s36 + a_q;
  float s38 = sin(s37);
  float s39 = 0.14 * s38;
  float s40 = s30 + s39;
  float s41 = s4 * s40;
  return s41;
}`,

eddy_x: `float air_eddy_x(float a_x, float a_z, float a_h, float a_t, float a_swirl, float a_p, float a_q) {
  float s0 = 0.016 * a_z;
  float s1 = max(a_h, 0.0);
  float s2 = min(s1, 200.0);
  float s3 = 0.022 * s2;
  float s4 = s0 + s3;
  float s5 = 0.21 * a_t;
  float s6 = s4 + s5;
  float s7 = s6 + a_p;
  float s8 = sin(s7);
  float s9 = a_swirl * s8;
  float s10 = 0.012 * a_x;
  float s11 = s10 + a_q;
  float s12 = cos(s11);
  float s13 = s9 * s12;
  float s14 = 0.45 * a_swirl;
  float s15 = 0.009 * a_z;
  float s16 = 0.034 * s2;
  float s17 = s15 - s16;
  float s18 = 0.13 * a_t;
  float s19 = s17 + s18;
  float s20 = s19 + a_q;
  float s21 = cos(s20);
  float s22 = s14 * s21;
  float s23 = s13 + s22;
  return s23;
}`,

eddy_z: `float air_eddy_z(float a_x, float a_z, float a_h, float a_t, float a_swirl, float a_p, float a_q) {
  float s0 = 0.75 * a_swirl;
  float s1 = 0.016 * a_z;
  float s2 = max(a_h, 0.0);
  float s3 = min(s2, 200.0);
  float s4 = 0.022 * s3;
  float s5 = s1 + s4;
  float s6 = 0.21 * a_t;
  float s7 = s5 + s6;
  float s8 = s7 + a_p;
  float s9 = cos(s8);
  float s10 = s0 * s9;
  float s11 = 0.012 * a_x;
  float s12 = s11 + a_q;
  float s13 = sin(s12);
  float s14 = s10 * s13;
  float s15 = 0.0 - s14;
  float s16 = 0.4 * a_swirl;
  float s17 = 0.011 * a_x;
  float s18 = 0.028 * s3;
  float s19 = s17 + s18;
  float s20 = 0.17 * a_t;
  float s21 = s19 + s20;
  float s22 = s21 + a_p;
  float s23 = sin(s22);
  float s24 = s16 * s23;
  float s25 = s15 - s24;
  return s25;
}`,

wind_x: `float air_wind_x(float a_x, float a_z, float a_h, float a_t, float a_w0, float a_wz0, float a_swirl, float a_p, float a_q) {
  float s0 = 0.067 * a_t;
  float s1 = s0 + a_q;
  float s2 = sin(s1);
  float s3 = 0.2 * s2;
  float s4 = s3 * a_wz0;
  float s5 = a_w0 - s4;
  float s6 = max(a_h, 0.0);
  float s7 = min(s6, 200.0);
  float s8 = s7 * s7;
  float s9 = s8 / 400.0;
  float s10 = s7 - s9;
  float s11 = 0.018 * s10;
  float s12 = 0.52 + s11;
  float s13 = s5 * s12;
  float s14 = 0.11 * a_t;
  float s15 = s14 + a_p;
  float s16 = sin(s15);
  float s17 = 0.16 * s16;
  float s18 = 1.0 + s17;
  float s19 = s7 / 200.0;
  float s20 = 1.0 - s19;
  float s21 = s20 * s20;
  float s22 = a_x * a_w0;
  float s23 = a_z * a_wz0;
  float s24 = s22 + s23;
  float s25 = a_w0 * a_w0;
  float s26 = a_wz0 * a_wz0;
  float s27 = s25 + s26;
  float s28 = s27 + 0.0001;
  float s29 = sqrt(s28);
  float s30 = s24 / s29;
  float s31 = sqrt(s27);
  float s32 = a_t * s31;
  float s33 = s30 - s32;
  float s34 = 0.024 * s33;
  float s35 = -a_x;
  float s36 = a_z * a_w0;
  float s37 = s35 * a_wz0;
  float s38 = s36 + s37;
  float s39 = s38 / s29;
  float s40 = 0.013 * s39;
  float s41 = s40 + a_q;
  float s42 = sin(s41);
  float s43 = 1.1 * s42;
  float s44 = s34 + s43;
  float s45 = s44 + a_p;
  float s46 = sin(s45);
  float s47 = 0.2 * s46;
  float s48 = 0.09 * s33;
  float s49 = 0.041 * s39;
  float s50 = s49 + a_p;
  float s51 = sin(s50);
  float s52 = 1.4 * s51;
  float s53 = s48 + s52;
  float s54 = s53 + a_q;
  float s55 = sin(s54);
  float s56 = 0.14 * s55;
  float s57 = s47 + s56;
  float s58 = s21 * s57;
  float s59 = s18 + s58;
  float s60 = s13 * s59;
  float s61 = 0.016 * a_z;
  float s62 = 0.022 * s7;
  float s63 = s61 + s62;
  float s64 = 0.21 * a_t;
  float s65 = s63 + s64;
  float s66 = s65 + a_p;
  float s67 = sin(s66);
  float s68 = a_swirl * s67;
  float s69 = 0.012 * a_x;
  float s70 = s69 + a_q;
  float s71 = cos(s70);
  float s72 = s68 * s71;
  float s73 = 0.45 * a_swirl;
  float s74 = 0.009 * a_z;
  float s75 = 0.034 * s7;
  float s76 = s74 - s75;
  float s77 = 0.13 * a_t;
  float s78 = s76 + s77;
  float s79 = s78 + a_q;
  float s80 = cos(s79);
  float s81 = s73 * s80;
  float s82 = s72 + s81;
  float s83 = s60 + s82;
  return s83;
}`,

wind_z: `float air_wind_z(float a_x, float a_z, float a_h, float a_t, float a_w0, float a_wz0, float a_swirl, float a_p, float a_q) {
  float s0 = 0.067 * a_t;
  float s1 = s0 + a_q;
  float s2 = sin(s1);
  float s3 = 0.2 * s2;
  float s4 = s3 * a_w0;
  float s5 = a_wz0 + s4;
  float s6 = max(a_h, 0.0);
  float s7 = min(s6, 200.0);
  float s8 = s7 * s7;
  float s9 = s8 / 400.0;
  float s10 = s7 - s9;
  float s11 = 0.018 * s10;
  float s12 = 0.52 + s11;
  float s13 = s5 * s12;
  float s14 = 0.11 * a_t;
  float s15 = s14 + a_p;
  float s16 = sin(s15);
  float s17 = 0.16 * s16;
  float s18 = 1.0 + s17;
  float s19 = s7 / 200.0;
  float s20 = 1.0 - s19;
  float s21 = s20 * s20;
  float s22 = a_x * a_w0;
  float s23 = a_z * a_wz0;
  float s24 = s22 + s23;
  float s25 = a_w0 * a_w0;
  float s26 = a_wz0 * a_wz0;
  float s27 = s25 + s26;
  float s28 = s27 + 0.0001;
  float s29 = sqrt(s28);
  float s30 = s24 / s29;
  float s31 = sqrt(s27);
  float s32 = a_t * s31;
  float s33 = s30 - s32;
  float s34 = 0.024 * s33;
  float s35 = -a_x;
  float s36 = a_z * a_w0;
  float s37 = s35 * a_wz0;
  float s38 = s36 + s37;
  float s39 = s38 / s29;
  float s40 = 0.013 * s39;
  float s41 = s40 + a_q;
  float s42 = sin(s41);
  float s43 = 1.1 * s42;
  float s44 = s34 + s43;
  float s45 = s44 + a_p;
  float s46 = sin(s45);
  float s47 = 0.2 * s46;
  float s48 = 0.09 * s33;
  float s49 = 0.041 * s39;
  float s50 = s49 + a_p;
  float s51 = sin(s50);
  float s52 = 1.4 * s51;
  float s53 = s48 + s52;
  float s54 = s53 + a_q;
  float s55 = sin(s54);
  float s56 = 0.14 * s55;
  float s57 = s47 + s56;
  float s58 = s21 * s57;
  float s59 = s18 + s58;
  float s60 = s13 * s59;
  float s61 = 0.75 * a_swirl;
  float s62 = 0.016 * a_z;
  float s63 = 0.022 * s7;
  float s64 = s62 + s63;
  float s65 = 0.21 * a_t;
  float s66 = s64 + s65;
  float s67 = s66 + a_p;
  float s68 = cos(s67);
  float s69 = s61 * s68;
  float s70 = 0.012 * a_x;
  float s71 = s70 + a_q;
  float s72 = sin(s71);
  float s73 = s69 * s72;
  float s74 = 0.0 - s73;
  float s75 = 0.4 * a_swirl;
  float s76 = 0.011 * a_x;
  float s77 = 0.028 * s7;
  float s78 = s76 + s77;
  float s79 = 0.17 * a_t;
  float s80 = s78 + s79;
  float s81 = s80 + a_p;
  float s82 = sin(s81);
  float s83 = s75 * s82;
  float s84 = s74 - s83;
  float s85 = s60 + s84;
  return s85;
}`,

follow: `float air_follow(float a_h) {
  float s0 = a_h - 1.0;
  float s1 = max(s0, 0.0);
  float s2 = s1 / 75.0;
  float s3 = -s2;
  float s4 = exp(s3);
  return s4;
}`,

churn: `float air_churn(float a_x, float a_z, float a_t, float a_swirl, float a_p, float a_q) {
  float s0 = 0.36 * a_swirl;
  float s1 = 0.018 * a_x;
  float s2 = s1 + a_p;
  float s3 = cos(s2);
  float s4 = s0 * s3;
  float s5 = 0.017 * a_z;
  float s6 = 0.1 * a_t;
  float s7 = s5 + s6;
  float s8 = s7 + a_q;
  float s9 = sin(s8);
  float s10 = s4 * s9;
  float s11 = 0.024 * a_x;
  float s12 = 0.015 * a_z;
  float s13 = s11 - s12;
  float s14 = sin(s13);
  float s15 = 0.24 * s14;
  float s16 = s10 + s15;
  return s16;
}`,

warmth: `float air_warmth(float a_gx, float a_gz, float a_sx, float a_sy, float a_sz) {
  float s0 = a_sy * a_sy;
  float s1 = 0.3276 * s0;
  float s2 = 1.0 - s1;
  float s3 = 0.9028 / s2;
  float s4 = sqrt(s3);
  float s5 = a_sy * s4;
  float s6 = s5 + 0.1;
  float s7 = s6 / 0.32;
  float s8 = max(s7, 0.0);
  float s9 = min(s8, 1.0);
  float s10 = s9 * s9;
  float s11 = 2.0 * s9;
  float s12 = 3.0 - s11;
  float s13 = s10 * s12;
  float s14 = a_gx * a_sx;
  float s15 = a_sy - s14;
  float s16 = a_gz * a_sz;
  float s17 = s15 - s16;
  float s18 = max(s17, 0.0);
  float s19 = s13 * s18;
  float s20 = a_gx * a_gx;
  float s21 = 1.0 + s20;
  float s22 = a_gz * a_gz;
  float s23 = s21 + s22;
  float s24 = sqrt(s23);
  float s25 = s19 / s24;
  float s26 = s20 + s22;
  float s27 = s25 * s26;
  float s28 = s26 + 0.04;
  float s29 = s27 / s28;
  return s29;
}`,

thermal: `float air_thermal(float a_h, float a_gx, float a_gz, float a_sx, float a_sy, float a_sz) {
  float s0 = a_sy * a_sy;
  float s1 = 0.3276 * s0;
  float s2 = 1.0 - s1;
  float s3 = 0.9028 / s2;
  float s4 = sqrt(s3);
  float s5 = a_sy * s4;
  float s6 = s5 + 0.1;
  float s7 = s6 / 0.32;
  float s8 = max(s7, 0.0);
  float s9 = min(s8, 1.0);
  float s10 = s9 * s9;
  float s11 = 2.0 * s9;
  float s12 = 3.0 - s11;
  float s13 = s10 * s12;
  float s14 = a_gx * a_sx;
  float s15 = a_sy - s14;
  float s16 = a_gz * a_sz;
  float s17 = s15 - s16;
  float s18 = max(s17, 0.0);
  float s19 = s13 * s18;
  float s20 = a_gx * a_gx;
  float s21 = 1.0 + s20;
  float s22 = a_gz * a_gz;
  float s23 = s21 + s22;
  float s24 = sqrt(s23);
  float s25 = s19 / s24;
  float s26 = s20 + s22;
  float s27 = s25 * s26;
  float s28 = s26 + 0.04;
  float s29 = s27 / s28;
  float s30 = 2.2 * s29;
  float s31 = max(a_h, 0.0);
  float s32 = s30 * s31;
  float s33 = s32 / 90.0;
  float s34 = s31 / 90.0;
  float s35 = 1.0 - s34;
  float s36 = exp(s35);
  float s37 = s33 * s36;
  return s37;
}`,

wind_y: `float air_wind_y(float a_x, float a_z, float a_h, float a_t, float a_u, float a_v, float a_gx, float a_gz, float a_swirl, float a_p, float a_q, float a_sx, float a_sy, float a_sz) {
  float s0 = a_h - 1.0;
  float s1 = max(s0, 0.0);
  float s2 = s1 / 75.0;
  float s3 = -s2;
  float s4 = exp(s3);
  float s5 = a_u * a_gx;
  float s6 = a_v * a_gz;
  float s7 = s5 + s6;
  float s8 = s4 * s7;
  float s9 = 1.0 - s4;
  float s10 = 0.36 * a_swirl;
  float s11 = 0.018 * a_x;
  float s12 = s11 + a_p;
  float s13 = cos(s12);
  float s14 = s10 * s13;
  float s15 = 0.017 * a_z;
  float s16 = 0.1 * a_t;
  float s17 = s15 + s16;
  float s18 = s17 + a_q;
  float s19 = sin(s18);
  float s20 = s14 * s19;
  float s21 = 0.024 * a_x;
  float s22 = 0.015 * a_z;
  float s23 = s21 - s22;
  float s24 = sin(s23);
  float s25 = 0.24 * s24;
  float s26 = s20 + s25;
  float s27 = s9 * s26;
  float s28 = s8 + s27;
  float s29 = a_sy * a_sy;
  float s30 = 0.3276 * s29;
  float s31 = 1.0 - s30;
  float s32 = 0.9028 / s31;
  float s33 = sqrt(s32);
  float s34 = a_sy * s33;
  float s35 = s34 + 0.1;
  float s36 = s35 / 0.32;
  float s37 = max(s36, 0.0);
  float s38 = min(s37, 1.0);
  float s39 = s38 * s38;
  float s40 = 2.0 * s38;
  float s41 = 3.0 - s40;
  float s42 = s39 * s41;
  float s43 = a_gx * a_sx;
  float s44 = a_sy - s43;
  float s45 = a_gz * a_sz;
  float s46 = s44 - s45;
  float s47 = max(s46, 0.0);
  float s48 = s42 * s47;
  float s49 = a_gx * a_gx;
  float s50 = 1.0 + s49;
  float s51 = a_gz * a_gz;
  float s52 = s50 + s51;
  float s53 = sqrt(s52);
  float s54 = s48 / s53;
  float s55 = s49 + s51;
  float s56 = s54 * s55;
  float s57 = s55 + 0.04;
  float s58 = s56 / s57;
  float s59 = 2.2 * s58;
  float s60 = max(a_h, 0.0);
  float s61 = s59 * s60;
  float s62 = s61 / 90.0;
  float s63 = s60 / 90.0;
  float s64 = 1.0 - s63;
  float s65 = exp(s64);
  float s66 = s62 * s65;
  float s67 = s28 + s66;
  return s67;
}`,

shore: `float air_shore(float a_ground, float a_sea) {
  float s0 = a_sea - a_ground;
  float s1 = max(s0, 0.0);
  float s2 = s1 / 2.0;
  float s3 = -s2;
  float s4 = exp(s3);
  return s4;
}`,

hour_turn: `const float air_hour_turn = 0.261799388;`,

sun_sine: `float air_sun_sine(float a_hour) {
  float s0 = a_hour - 6.0;
  float s1 = s0 * 0.261799388;
  float s2 = sin(s1);
  return s2;
}`,

sun_long: `float air_sun_long(float a_hour) {
  float s0 = a_hour - 6.0;
  float s1 = s0 * 0.261799388;
  float s2 = cos(s1);
  float s3 = 0.82 * s2;
  float s4 = s3 * s3;
  float s5 = sin(s1);
  float s6 = s5 * s5;
  float s7 = s4 + s6;
  float s8 = s7 + 0.2304;
  float s9 = sqrt(s8);
  return s9;
}`,

sun_x: `float air_sun_x(float a_hour) {
  float s0 = a_hour - 6.0;
  float s1 = s0 * 0.261799388;
  float s2 = cos(s1);
  float s3 = 0.82 * s2;
  float s4 = s3 * s3;
  float s5 = sin(s1);
  float s6 = s5 * s5;
  float s7 = s4 + s6;
  float s8 = s7 + 0.2304;
  float s9 = sqrt(s8);
  float s10 = s3 / s9;
  return s10;
}`,

sun_y: `float air_sun_y(float a_hour) {
  float s0 = a_hour - 6.0;
  float s1 = s0 * 0.261799388;
  float s2 = sin(s1);
  float s3 = cos(s1);
  float s4 = 0.82 * s3;
  float s5 = s4 * s4;
  float s6 = s2 * s2;
  float s7 = s5 + s6;
  float s8 = s7 + 0.2304;
  float s9 = sqrt(s8);
  float s10 = s2 / s9;
  return s10;
}`,

sun_z: `float air_sun_z(float a_hour) {
  float s0 = a_hour - 6.0;
  float s1 = s0 * 0.261799388;
  float s2 = cos(s1);
  float s3 = 0.82 * s2;
  float s4 = s3 * s3;
  float s5 = sin(s1);
  float s6 = s5 * s5;
  float s7 = s4 + s6;
  float s8 = s7 + 0.2304;
  float s9 = sqrt(s8);
  float s10 = 0.48 / s9;
  float s11 = 0.0 - s10;
  return s11;
}`,

sine_of: `float air_sine_of(float a_sy) {
  float s0 = a_sy * a_sy;
  float s1 = 0.3276 * s0;
  float s2 = 1.0 - s1;
  float s3 = 0.9028 / s2;
  float s4 = sqrt(s3);
  float s5 = a_sy * s4;
  return s5;
}`,

smooth: `float air_smooth(float a_far) {
  float s0 = max(a_far, 0.0);
  float s1 = min(s0, 1.0);
  float s2 = s1 * s1;
  float s3 = 2.0 * s1;
  float s4 = 3.0 - s3;
  float s5 = s2 * s4;
  return s5;
}`,

daylight: `float air_daylight(float a_sine) {
  float s0 = a_sine + 0.1;
  float s1 = s0 / 0.32;
  float s2 = max(s1, 0.0);
  float s3 = min(s2, 1.0);
  float s4 = s3 * s3;
  float s5 = 2.0 * s3;
  float s6 = 3.0 - s5;
  float s7 = s4 * s6;
  return s7;
}`,

dusk: `float air_dusk(float a_sine) {
  float s0 = a_sine - 0.04;
  float s1 = s0 / 0.16;
  float s2 = s1 * s1;
  float s3 = -s2;
  float s4 = exp(s3);
  return s4;
}`,

flux: `float air_flux(float a_far, float a_near, float a_beyond, float a_part) {
  float s0 = 1.0 - a_part;
  float s1 = a_near - a_far;
  float s2 = a_beyond - a_near;
  float s3 = s1 * s2;
  float s4 = max(s3, 0.0);
  float s5 = s0 * s4;
  float s6 = a_beyond - a_far;
  float s7 = abs(s6);
  float s8 = s7 + 1e-12;
  float s9 = s5 / s8;
  float s10 = s6 / s8;
  float s11 = s9 * s10;
  float s12 = a_near + s11;
  float s13 = a_part * s12;
  return s13;
}`,

steer: `float air_steer(float a_dt) {
  float s0 = abs(a_dt);
  float s1 = s0 + 1e-12;
  float s2 = a_dt / s1;
  return s2;
}`,

holds: `float air_holds(float a_lift) {
  float s0 = max(a_lift, (-1.0));
  float s1 = min(s0, 1.5);
  float s2 = 0.3 * s1;
  float s3 = 1.0 - s2;
  return s3;
}`,

condense: `float air_condense(float a_vapour, float a_water, float a_lift, float a_dt) {
  float s0 = max(a_lift, (-1.0));
  float s1 = min(s0, 1.5);
  float s2 = 0.3 * s1;
  float s3 = 1.0 - s2;
  float s4 = a_vapour - s3;
  float s5 = max(s4, 0.0);
  float s6 = s5 * a_dt;
  float s7 = s6 / 40.0;
  float s8 = s3 - a_vapour;
  float s9 = max(s8, 0.0);
  float s10 = s9 * a_dt;
  float s11 = s10 / 20.0;
  float s12 = min(s11, a_water);
  float s13 = s7 - s12;
  return s13;
}`,

fed: `float air_fed(float a_vapour, float a_want, float a_dt) {
  float s0 = a_want - a_vapour;
  float s1 = s0 * a_dt;
  float s2 = s1 / 60.0;
  return s2;
}`,

thinned: `float air_thinned(float a_water, float a_dt) {
  float s0 = a_water * a_dt;
  float s1 = s0 / 120.0;
  return s1;
}`,

supply: `float air_supply(float a_far) {
  float s0 = max(a_far, 0.0);
  float s1 = min(s0, 1.0);
  float s2 = s1 * s1;
  float s3 = 2.0 * s1;
  float s4 = 3.0 - s3;
  float s5 = s2 * s4;
  float s6 = 1.133 * s5;
  float s7 = 0.7 + s6;
  return s7;
}`,

lean: `float air_lean(float a_speed) {
  float s0 = 0.07 * a_speed;
  float s1 = s0 / 1.2;
  float s2 = -s1;
  float s3 = exp(s2);
  float s4 = 1.0 - s3;
  float s5 = 1.2 * s4;
  return s5;
}`,

};
