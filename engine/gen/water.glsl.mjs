// Written by engine/tools/compile_sel.py. Do not edit: change sel/water.sel and run it again.
// sha256 of sel/water.sel: 6fbdc9028b509aedccb96047814e7c8a103421d9818757139fe8ad08238d539c
// sel 1.5.0, sel2metal 0.2.0

export const glsl = {

g: `const float water_g = 9.81;`,

swell: `float water_swell(float a_x, float a_z, float a_t, float a_w0, float a_wz0) {
  float s0 = 0.0041 * a_z;
  float s1 = sin(s0);
  float s2 = 14.0 * s1;
  float s3 = a_x + s2;
  float s4 = 0.0205 * s3;
  float s5 = 0.0037 * a_x;
  float s6 = cos(s5);
  float s7 = 14.0 * s6;
  float s8 = a_z - s7;
  float s9 = 0.0071 * s8;
  float s10 = s4 + s9;
  float s11 = 0.055 * a_w0;
  float s12 = 0.462 + s11;
  float s13 = 0.019 * a_wz0;
  float s14 = s12 + s13;
  float s15 = a_t * s14;
  float s16 = s10 - s15;
  float s17 = sin(s16);
  float s18 = 0.62 * s17;
  float s19 = 2.0 * s16;
  float s20 = cos(s19);
  float s21 = 0.11 * s20;
  float s22 = s18 - s21;
  float s23 = 0.0049 * a_z;
  float s24 = cos(s23);
  float s25 = 11.0 * s24;
  float s26 = a_x + s25;
  float s27 = (-0.0312) * s26;
  float s28 = 0.0043 * a_x;
  float s29 = sin(s28);
  float s30 = 11.0 * s29;
  float s31 = a_z + s30;
  float s32 = 0.0136 * s31;
  float s33 = s27 + s32;
  float s34 = 0.062 * a_w0;
  float s35 = 0.578 - s34;
  float s36 = 0.027 * a_wz0;
  float s37 = s35 + s36;
  float s38 = a_t * s37;
  float s39 = s33 - s38;
  float s40 = sin(s39);
  float s41 = 0.46 * s40;
  float s42 = s22 + s41;
  float s43 = 2.0 * s39;
  float s44 = cos(s43);
  float s45 = 0.08 * s44;
  float s46 = s42 - s45;
  float s47 = 0.0222 * a_x;
  float s48 = 0.0498 * a_z;
  float s49 = s47 - s48;
  float s50 = 0.0073 * a_x;
  float s51 = 0.0061 * a_z;
  float s52 = s50 + s51;
  float s53 = sin(s52);
  float s54 = 0.35 * s53;
  float s55 = s49 + s54;
  float s56 = 0.038 * a_w0;
  float s57 = 0.731 + s56;
  float s58 = 0.084 * a_wz0;
  float s59 = s57 - s58;
  float s60 = a_t * s59;
  float s61 = s55 - s60;
  float s62 = sin(s61);
  float s63 = 0.33 * s62;
  float s64 = s46 + s63;
  float s65 = 0.0291 * a_x;
  float s66 = 0.0872 * a_z;
  float s67 = s65 + s66;
  float s68 = 0.0089 * a_z;
  float s69 = 0.0053 * a_x;
  float s70 = s68 - s69;
  float s71 = cos(s70);
  float s72 = 0.32 * s71;
  float s73 = s67 - s72;
  float s74 = 0.041 * a_w0;
  float s75 = 0.949 + s74;
  float s76 = 0.118 * a_wz0;
  float s77 = s75 + s76;
  float s78 = a_t * s77;
  float s79 = s73 - s78;
  float s80 = sin(s79);
  float s81 = 0.23 * s80;
  float s82 = s64 + s81;
  float s83 = (-0.1338) * a_x;
  float s84 = 0.0742 * a_z;
  float s85 = s83 - s84;
  float s86 = 0.013 * a_z;
  float s87 = sin(s86);
  float s88 = 0.28 * s87;
  float s89 = s85 + s88;
  float s90 = 0.115 * a_w0;
  float s91 = 1.225 - s90;
  float s92 = 0.064 * a_wz0;
  float s93 = s91 - s92;
  float s94 = a_t * s93;
  float s95 = s89 - s94;
  float s96 = sin(s95);
  float s97 = 0.15 * s96;
  float s98 = s82 + s97;
  float s99 = 0.2415 * a_x;
  float s100 = 0.058 * a_z;
  float s101 = s99 - s100;
  float s102 = 0.135 * a_w0;
  float s103 = 1.561 + s102;
  float s104 = 0.032 * a_wz0;
  float s105 = s103 - s104;
  float s106 = a_t * s105;
  float s107 = s101 - s106;
  float s108 = sin(s107);
  float s109 = 0.095 * s108;
  float s110 = s98 + s109;
  float s111 = (-0.218) * a_x;
  float s112 = 0.3235 * a_z;
  float s113 = s111 + s112;
  float s114 = 0.095 * a_w0;
  float s115 = 1.956 - s114;
  float s116 = 0.142 * a_wz0;
  float s117 = s115 + s116;
  float s118 = a_t * s117;
  float s119 = s113 - s118;
  float s120 = sin(s119);
  float s121 = 0.058 * s120;
  float s122 = s110 + s121;
  return s122;
}`,

swell_gx: `float water_swell_gx(float a_x, float a_z, float a_t, float a_w0, float a_wz0) {
  float s0 = 0.0041 * a_z;
  float s1 = sin(s0);
  float s2 = 14.0 * s1;
  float s3 = a_x + s2;
  float s4 = 0.0205 * s3;
  float s5 = 0.0037 * a_x;
  float s6 = cos(s5);
  float s7 = 14.0 * s6;
  float s8 = a_z - s7;
  float s9 = 0.0071 * s8;
  float s10 = s4 + s9;
  float s11 = 0.055 * a_w0;
  float s12 = 0.462 + s11;
  float s13 = 0.019 * a_wz0;
  float s14 = s12 + s13;
  float s15 = a_t * s14;
  float s16 = s10 - s15;
  float s17 = 2.0 * s16;
  float s18 = 0.0049 * a_z;
  float s19 = cos(s18);
  float s20 = 11.0 * s19;
  float s21 = a_x + s20;
  float s22 = (-0.0312) * s21;
  float s23 = 0.0043 * a_x;
  float s24 = sin(s23);
  float s25 = 11.0 * s24;
  float s26 = a_z + s25;
  float s27 = 0.0136 * s26;
  float s28 = s22 + s27;
  float s29 = 0.062 * a_w0;
  float s30 = 0.578 - s29;
  float s31 = 0.027 * a_wz0;
  float s32 = s30 + s31;
  float s33 = a_t * s32;
  float s34 = s28 - s33;
  float s35 = 2.0 * s34;
  float s36 = 0.0222 * a_x;
  float s37 = 0.0498 * a_z;
  float s38 = s36 - s37;
  float s39 = 0.0073 * a_x;
  float s40 = 0.0061 * a_z;
  float s41 = s39 + s40;
  float s42 = sin(s41);
  float s43 = 0.35 * s42;
  float s44 = s38 + s43;
  float s45 = 0.038 * a_w0;
  float s46 = 0.731 + s45;
  float s47 = 0.084 * a_wz0;
  float s48 = s46 - s47;
  float s49 = a_t * s48;
  float s50 = s44 - s49;
  float s51 = 0.0291 * a_x;
  float s52 = 0.0872 * a_z;
  float s53 = s51 + s52;
  float s54 = 0.0089 * a_z;
  float s55 = 0.0053 * a_x;
  float s56 = s54 - s55;
  float s57 = cos(s56);
  float s58 = 0.32 * s57;
  float s59 = s53 - s58;
  float s60 = 0.041 * a_w0;
  float s61 = 0.949 + s60;
  float s62 = 0.118 * a_wz0;
  float s63 = s61 + s62;
  float s64 = a_t * s63;
  float s65 = s59 - s64;
  float s66 = (-0.1338) * a_x;
  float s67 = 0.0742 * a_z;
  float s68 = s66 - s67;
  float s69 = 0.013 * a_z;
  float s70 = sin(s69);
  float s71 = 0.28 * s70;
  float s72 = s68 + s71;
  float s73 = 0.115 * a_w0;
  float s74 = 1.225 - s73;
  float s75 = 0.064 * a_wz0;
  float s76 = s74 - s75;
  float s77 = a_t * s76;
  float s78 = s72 - s77;
  float s79 = 0.2415 * a_x;
  float s80 = 0.058 * a_z;
  float s81 = s79 - s80;
  float s82 = 0.135 * a_w0;
  float s83 = 1.561 + s82;
  float s84 = 0.032 * a_wz0;
  float s85 = s83 - s84;
  float s86 = a_t * s85;
  float s87 = s81 - s86;
  float s88 = (-0.218) * a_x;
  float s89 = 0.3235 * a_z;
  float s90 = s88 + s89;
  float s91 = 0.095 * a_w0;
  float s92 = 1.956 - s91;
  float s93 = 0.142 * a_wz0;
  float s94 = s92 + s93;
  float s95 = a_t * s94;
  float s96 = s90 - s95;
  float s97 = sin(s5);
  float s98 = s97 * 0.0037;
  float s99 = -s98;
  float s100 = 14.0 * s99;
  float s101 = -s100;
  float s102 = 0.0071 * s101;
  float s103 = 0.0205 + s102;
  float s104 = cos(s16);
  float s105 = s104 * s103;
  float s106 = 0.62 * s105;
  float s107 = 2.0 * s103;
  float s108 = sin(s17);
  float s109 = s108 * s107;
  float s110 = -s109;
  float s111 = 0.11 * s110;
  float s112 = s106 - s111;
  float s113 = cos(s23);
  float s114 = s113 * 0.0043;
  float s115 = 11.0 * s114;
  float s116 = 0.0136 * s115;
  float s117 = (-0.0312) + s116;
  float s118 = cos(s34);
  float s119 = s118 * s117;
  float s120 = 0.46 * s119;
  float s121 = s112 + s120;
  float s122 = 2.0 * s117;
  float s123 = sin(s35);
  float s124 = s123 * s122;
  float s125 = -s124;
  float s126 = 0.08 * s125;
  float s127 = s121 - s126;
  float s128 = cos(s41);
  float s129 = s128 * 0.0073;
  float s130 = 0.35 * s129;
  float s131 = 0.0222 + s130;
  float s132 = cos(s50);
  float s133 = s132 * s131;
  float s134 = 0.33 * s133;
  float s135 = s127 + s134;
  float s136 = sin(s56);
  float s137 = s136 * (-0.0053);
  float s138 = -s137;
  float s139 = 0.32 * s138;
  float s140 = 0.0291 - s139;
  float s141 = cos(s65);
  float s142 = s141 * s140;
  float s143 = 0.23 * s142;
  float s144 = s135 + s143;
  float s145 = cos(s78);
  float s146 = s145 * (-0.1338);
  float s147 = 0.15 * s146;
  float s148 = s144 + s147;
  float s149 = cos(s87);
  float s150 = s149 * 0.2415;
  float s151 = 0.095 * s150;
  float s152 = s148 + s151;
  float s153 = cos(s96);
  float s154 = s153 * (-0.218);
  float s155 = 0.058 * s154;
  float s156 = s152 + s155;
  return s156;
}`,

swell_gz: `float water_swell_gz(float a_x, float a_z, float a_t, float a_w0, float a_wz0) {
  float s0 = 0.0041 * a_z;
  float s1 = sin(s0);
  float s2 = 14.0 * s1;
  float s3 = a_x + s2;
  float s4 = 0.0205 * s3;
  float s5 = 0.0037 * a_x;
  float s6 = cos(s5);
  float s7 = 14.0 * s6;
  float s8 = a_z - s7;
  float s9 = 0.0071 * s8;
  float s10 = s4 + s9;
  float s11 = 0.055 * a_w0;
  float s12 = 0.462 + s11;
  float s13 = 0.019 * a_wz0;
  float s14 = s12 + s13;
  float s15 = a_t * s14;
  float s16 = s10 - s15;
  float s17 = 2.0 * s16;
  float s18 = 0.0049 * a_z;
  float s19 = cos(s18);
  float s20 = 11.0 * s19;
  float s21 = a_x + s20;
  float s22 = (-0.0312) * s21;
  float s23 = 0.0043 * a_x;
  float s24 = sin(s23);
  float s25 = 11.0 * s24;
  float s26 = a_z + s25;
  float s27 = 0.0136 * s26;
  float s28 = s22 + s27;
  float s29 = 0.062 * a_w0;
  float s30 = 0.578 - s29;
  float s31 = 0.027 * a_wz0;
  float s32 = s30 + s31;
  float s33 = a_t * s32;
  float s34 = s28 - s33;
  float s35 = 2.0 * s34;
  float s36 = 0.0222 * a_x;
  float s37 = 0.0498 * a_z;
  float s38 = s36 - s37;
  float s39 = 0.0073 * a_x;
  float s40 = 0.0061 * a_z;
  float s41 = s39 + s40;
  float s42 = sin(s41);
  float s43 = 0.35 * s42;
  float s44 = s38 + s43;
  float s45 = 0.038 * a_w0;
  float s46 = 0.731 + s45;
  float s47 = 0.084 * a_wz0;
  float s48 = s46 - s47;
  float s49 = a_t * s48;
  float s50 = s44 - s49;
  float s51 = 0.0291 * a_x;
  float s52 = 0.0872 * a_z;
  float s53 = s51 + s52;
  float s54 = 0.0089 * a_z;
  float s55 = 0.0053 * a_x;
  float s56 = s54 - s55;
  float s57 = cos(s56);
  float s58 = 0.32 * s57;
  float s59 = s53 - s58;
  float s60 = 0.041 * a_w0;
  float s61 = 0.949 + s60;
  float s62 = 0.118 * a_wz0;
  float s63 = s61 + s62;
  float s64 = a_t * s63;
  float s65 = s59 - s64;
  float s66 = (-0.1338) * a_x;
  float s67 = 0.0742 * a_z;
  float s68 = s66 - s67;
  float s69 = 0.013 * a_z;
  float s70 = sin(s69);
  float s71 = 0.28 * s70;
  float s72 = s68 + s71;
  float s73 = 0.115 * a_w0;
  float s74 = 1.225 - s73;
  float s75 = 0.064 * a_wz0;
  float s76 = s74 - s75;
  float s77 = a_t * s76;
  float s78 = s72 - s77;
  float s79 = 0.2415 * a_x;
  float s80 = 0.058 * a_z;
  float s81 = s79 - s80;
  float s82 = 0.135 * a_w0;
  float s83 = 1.561 + s82;
  float s84 = 0.032 * a_wz0;
  float s85 = s83 - s84;
  float s86 = a_t * s85;
  float s87 = s81 - s86;
  float s88 = (-0.218) * a_x;
  float s89 = 0.3235 * a_z;
  float s90 = s88 + s89;
  float s91 = 0.095 * a_w0;
  float s92 = 1.956 - s91;
  float s93 = 0.142 * a_wz0;
  float s94 = s92 + s93;
  float s95 = a_t * s94;
  float s96 = s90 - s95;
  float s97 = cos(s0);
  float s98 = s97 * 0.0041;
  float s99 = 14.0 * s98;
  float s100 = 0.0205 * s99;
  float s101 = s100 + 0.0071;
  float s102 = cos(s16);
  float s103 = s102 * s101;
  float s104 = 0.62 * s103;
  float s105 = 2.0 * s101;
  float s106 = sin(s17);
  float s107 = s106 * s105;
  float s108 = -s107;
  float s109 = 0.11 * s108;
  float s110 = s104 - s109;
  float s111 = sin(s18);
  float s112 = s111 * 0.0049;
  float s113 = -s112;
  float s114 = 11.0 * s113;
  float s115 = (-0.0312) * s114;
  float s116 = s115 + 0.0136;
  float s117 = cos(s34);
  float s118 = s117 * s116;
  float s119 = 0.46 * s118;
  float s120 = s110 + s119;
  float s121 = 2.0 * s116;
  float s122 = sin(s35);
  float s123 = s122 * s121;
  float s124 = -s123;
  float s125 = 0.08 * s124;
  float s126 = s120 - s125;
  float s127 = cos(s41);
  float s128 = s127 * 0.0061;
  float s129 = 0.35 * s128;
  float s130 = (-0.0498) + s129;
  float s131 = cos(s50);
  float s132 = s131 * s130;
  float s133 = 0.33 * s132;
  float s134 = s126 + s133;
  float s135 = sin(s56);
  float s136 = s135 * 0.0089;
  float s137 = -s136;
  float s138 = 0.32 * s137;
  float s139 = 0.0872 - s138;
  float s140 = cos(s65);
  float s141 = s140 * s139;
  float s142 = 0.23 * s141;
  float s143 = s134 + s142;
  float s144 = cos(s69);
  float s145 = s144 * 0.013;
  float s146 = 0.28 * s145;
  float s147 = (-0.0742) + s146;
  float s148 = cos(s78);
  float s149 = s148 * s147;
  float s150 = 0.15 * s149;
  float s151 = s143 + s150;
  float s152 = cos(s87);
  float s153 = s152 * (-0.058);
  float s154 = 0.095 * s153;
  float s155 = s151 + s154;
  float s156 = cos(s96);
  float s157 = s156 * 0.3235;
  float s158 = 0.058 * s157;
  float s159 = s155 + s158;
  return s159;
}`,

way_x: `const float water_way_x = 0.951056516;`,

way_z: `const float water_way_z = 0.309016994;`,

tide_rate: `const float water_tide_rate = 0.034906585;`,

tide_wave: `const float water_tide_wave = 0.00124602818;`,

tide_turn: `float water_tide_turn(float a_x, float a_z, float a_t) {
  float s0 = a_x * 0.951056516;
  float s1 = a_z * 0.309016994;
  float s2 = s0 + s1;
  float s3 = 0.00124602818 * s2;
  float s4 = 0.034906585 * a_t;
  float s5 = s3 - s4;
  float s6 = cos(s5);
  return s6;
}`,

current_x: `float water_current_x(float a_x, float a_z, float a_t, float a_w0) {
  float s0 = a_x * 0.951056516;
  float s1 = a_z * 0.309016994;
  float s2 = s0 + s1;
  float s3 = 0.00124602818 * s2;
  float s4 = 0.034906585 * a_t;
  float s5 = s3 - s4;
  float s6 = cos(s5);
  float s7 = 0.55 * s6;
  float s8 = 0.85 + s7;
  float s9 = s8 * 0.951056516;
  float s10 = 0.08 * a_w0;
  float s11 = s10 * 0.7;
  float s12 = s9 + s11;
  return s12;
}`,

current_z: `float water_current_z(float a_x, float a_z, float a_t, float a_wz0) {
  float s0 = a_x * 0.951056516;
  float s1 = a_z * 0.309016994;
  float s2 = s0 + s1;
  float s3 = 0.00124602818 * s2;
  float s4 = 0.034906585 * a_t;
  float s5 = s3 - s4;
  float s6 = cos(s5);
  float s7 = 0.55 * s6;
  float s8 = 0.85 + s7;
  float s9 = s8 * 0.309016994;
  float s10 = 0.08 * a_wz0;
  float s11 = s10 * 0.75;
  float s12 = s9 + s11;
  return s12;
}`,

shoal: `float water_shoal(float a_depth) {
  float s0 = a_depth / 14.0;
  float s1 = 1.0 - s0;
  float s2 = max(0.0, s1);
  float s3 = min(0.92, s2);
  return s3;
}`,

ashore: `float water_ashore(float a_u, float a_w, float a_gx, float a_gz) {
  float s0 = a_u * a_gx;
  float s1 = a_w * a_gz;
  float s2 = s0 + s1;
  float s3 = max(0.0, s2);
  float s4 = a_gx * a_gx;
  float s5 = a_gz * a_gz;
  float s6 = s4 + s5;
  float s7 = max(s6, 1e-06);
  float s8 = s3 / s7;
  return s8;
}`,

turned: `float water_turned(float a_v, float a_way, float a_u, float a_w, float a_depth, float a_gx, float a_gz) {
  float s0 = a_u * a_gx;
  float s1 = a_w * a_gz;
  float s2 = s0 + s1;
  float s3 = max(0.0, s2);
  float s4 = a_gx * a_gx;
  float s5 = a_gz * a_gz;
  float s6 = s4 + s5;
  float s7 = max(s6, 1e-06);
  float s8 = s3 / s7;
  float s9 = s8 * a_way;
  float s10 = a_depth / 14.0;
  float s11 = 1.0 - s10;
  float s12 = max(0.0, s11);
  float s13 = min(0.92, s12);
  float s14 = s9 * s13;
  float s15 = a_v - s14;
  float s16 = 0.38 * s13;
  float s17 = 1.0 + s16;
  float s18 = s15 * s17;
  return s18;
}`,

wave_c2: `float water_wave_c2(float a_depth) {
  float s0 = a_depth * a_depth;
  float s1 = s0 + 0.01;
  float s2 = sqrt(s1);
  float s3 = a_depth + s2;
  float s4 = 4.905 * s3;
  return s4;
}`,

wave_step: `float water_wave_step(float a_u_c, float a_u_prev, float a_u_n, float a_u_s, float a_u_e, float a_u_w, float a_c2_c, float a_c2_n, float a_c2_s, float a_c2_e, float a_c2_w, float a_inv_dx2, float a_dt, float a_damp, float a_force) {
  float s0 = 2.0 * a_u_c;
  float s1 = s0 - a_u_prev;
  float s2 = a_u_c - a_u_prev;
  float s3 = a_damp * s2;
  float s4 = s1 - s3;
  float s5 = a_dt * a_dt;
  float s6 = s5 * a_inv_dx2;
  float s7 = a_c2_c + a_c2_e;
  float s8 = 0.5 * s7;
  float s9 = a_u_e - a_u_c;
  float s10 = s8 * s9;
  float s11 = a_c2_c + a_c2_w;
  float s12 = 0.5 * s11;
  float s13 = a_u_c - a_u_w;
  float s14 = s12 * s13;
  float s15 = s10 - s14;
  float s16 = a_c2_c + a_c2_n;
  float s17 = 0.5 * s16;
  float s18 = a_u_n - a_u_c;
  float s19 = s17 * s18;
  float s20 = s15 + s19;
  float s21 = a_c2_c + a_c2_s;
  float s22 = 0.5 * s21;
  float s23 = a_u_c - a_u_s;
  float s24 = s22 * s23;
  float s25 = s20 - s24;
  float s26 = s6 * s25;
  float s27 = s4 + s26;
  float s28 = s5 * a_force;
  float s29 = s27 + s28;
  return s29;
}`,

dry: `const float water_dry = 0.001;`,

film: `const float water_film = 0.01;`,

sharp: `const float water_sharp = 1.3;`,

speed: `float water_speed(float a_h, float a_q) {
  bool s0b = a_h < 0.001;
  float s1 = max(a_h, 0.001);
  float s2 = a_q / s1;
  float s3 = s0b ? 0.0 : s2;
  return s3;
}`,

gentle: `float water_gentle(float a_dm, float a_dp) {
  float s0 = a_dm * a_dp;
  bool s1b = s0 < 0.0;
  float s2 = a_dm + a_dp;
  bool s3b = s2 < 0.0;
  float s4 = s3b ? (-1.0) : 1.0;
  float s5 = abs(a_dm);
  float s6 = 1.3 * s5;
  float s7 = abs(a_dp);
  float s8 = 1.3 * s7;
  float s9 = min(s6, s8);
  float s10 = abs(s2);
  float s11 = 0.5 * s10;
  float s12 = min(s9, s11);
  float s13 = s4 * s12;
  float s14 = s1b ? 0.0 : s13;
  return s14;
}`,

above: `float water_above(float a_h, float a_e, float a_bl, float a_br) {
  float s0 = max(a_bl, a_br);
  float s1 = a_e - s0;
  float s2 = max(0.0, s1);
  float s3 = min(a_h, s2);
  return s3;
}`,

quick: `float water_quick(float a_hl, float a_ul, float a_hr, float a_ur) {
  float s0 = abs(a_ul);
  float s1 = 9.81 * a_hl;
  float s2 = sqrt(s1);
  float s3 = s0 + s2;
  float s4 = abs(a_ur);
  float s5 = 9.81 * a_hr;
  float s6 = sqrt(s5);
  float s7 = s4 + s6;
  float s8 = max(s3, s7);
  return s8;
}`,

through: `float water_through(float a_hl, float a_ul, float a_hr, float a_ur, float a_a) {
  float s0 = a_hl * a_ul;
  float s1 = a_hr * a_ur;
  float s2 = s0 + s1;
  float s3 = 0.5 * s2;
  float s4 = 0.5 * a_a;
  float s5 = a_hr - a_hl;
  float s6 = s4 * s5;
  float s7 = s3 - s6;
  return s7;
}`,

push: `float water_push(float a_hl, float a_ul, float a_hr, float a_ur, float a_a) {
  float s0 = a_hl * a_ul;
  float s1 = s0 * a_ul;
  float s2 = 4.905 * a_hl;
  float s3 = s2 * a_hl;
  float s4 = s1 + s3;
  float s5 = a_hr * a_ur;
  float s6 = s5 * a_ur;
  float s7 = s4 + s6;
  float s8 = 4.905 * a_hr;
  float s9 = s8 * a_hr;
  float s10 = s7 + s9;
  float s11 = 0.5 * s10;
  float s12 = 0.5 * a_a;
  float s13 = s5 - s0;
  float s14 = s12 * s13;
  float s15 = s11 - s14;
  return s15;
}`,

carried: `float water_carried(float a_hl, float a_ul, float a_vl, float a_hr, float a_ur, float a_vr, float a_a) {
  float s0 = a_hl * a_ul;
  float s1 = s0 * a_vl;
  float s2 = a_hr * a_ur;
  float s3 = s2 * a_vr;
  float s4 = s1 + s3;
  float s5 = 0.5 * s4;
  float s6 = 0.5 * a_a;
  float s7 = a_hr * a_vr;
  float s8 = a_hl * a_vl;
  float s9 = s7 - s8;
  float s10 = s6 * s9;
  float s11 = s5 - s10;
  return s11;
}`,

step_push: `float water_step_push(float a_h, float a_hs) {
  float s0 = a_h * a_h;
  float s1 = a_hs * a_hs;
  float s2 = s0 - s1;
  float s3 = 4.905 * s2;
  return s3;
}`,

bed_push: `float water_bed_push(float a_h, float a_de, float a_dh) {
  float s0 = 9.81 * a_h;
  float s1 = a_de - a_dh;
  float s2 = s0 * s1;
  return s2;
}`,

stage: `float water_stage(float a_u0, float a_uc, float a_out, float a_dt_dx, float a_w) {
  float s0 = a_w * a_u0;
  float s1 = 1.0 - a_w;
  float s2 = a_dt_dx * a_out;
  float s3 = a_uc - s2;
  float s4 = s1 * s3;
  float s5 = s0 + s4;
  return s5;
}`,

drag: `const float water_drag = 0.0025;`,

wind_push: `const float water_wind_push = 1.5e-06;`,

rubbed: `float water_rubbed(float a_q, float a_h, float a_fast, float a_push, float a_dt) {
  bool s0b = a_h < 0.001;
  float s1 = a_dt * a_push;
  float s2 = a_q + s1;
  float s3 = a_dt * 0.0025;
  float s4 = s3 * a_fast;
  float s5 = max(a_h, 0.001);
  float s6 = s4 / s5;
  float s7 = 1.0 + s6;
  float s8 = s2 / s7;
  float s9 = s0b ? 0.0 : s8;
  return s9;
}`,

heap: `float water_heap(float a_r2) {
  float s0 = 1.0 - a_r2;
  float s1 = max(0.0, s0);
  float s2 = s1 * s1;
  return s2;
}`,

dent: `float water_dent(float a_r2) {
  float s0 = 1.0 - a_r2;
  float s1 = 0.25 * a_r2;
  float s2 = 1.0 - s1;
  float s3 = max(0.0, s2);
  float s4 = s3 * s3;
  float s5 = s0 * s4;
  return s5;
}`,

};
