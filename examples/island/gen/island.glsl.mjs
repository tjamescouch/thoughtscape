// Written by engine/tools/compile_sel.py. Do not edit: change sel/island.sel and run it again.
// sha256 of sel/island.sel: 853bdce9df37b7ff1541def28b5481bd3061cc6eb3078b43f064a9b0bddf7748
// sel 1.3.0, sel2metal 0.2.0

export const glsl = {

archipelago: `float island_archipelago(float a_x, float a_z, float a_seed) {
  float s0 = a_x + 20.0;
  float s1 = s0 * s0;
  float s2 = s1 / 108900.0;
  float s3 = a_z * a_z;
  float s4 = s3 / 87025.0;
  float s5 = s2 + s4;
  float s6 = -s5;
  float s7 = exp(s6);
  float s8 = 22.0 * s7;
  float s9 = (-18.0) + s8;
  float s10 = a_seed * 1.31;
  float s11 = sin(s10);
  float s12 = 10.0 * s11;
  float s13 = 132.0 + s12;
  float s14 = a_x + 215.0;
  float s15 = a_seed * 0.73;
  float s16 = cos(s15);
  float s17 = 12.0 * s16;
  float s18 = s14 + s17;
  float s19 = s18 / 88.0;
  float s20 = s19 * s19;
  float s21 = a_z - 8.0;
  float s22 = s21 / 170.0;
  float s23 = s22 * s22;
  float s24 = s20 + s23;
  float s25 = -s24;
  float s26 = exp(s25);
  float s27 = s13 * s26;
  float s28 = s9 + s27;
  float s29 = a_seed * 1.77;
  float s30 = cos(s29);
  float s31 = 8.0 * s30;
  float s32 = 98.0 + s31;
  float s33 = a_x + 65.0;
  float s34 = s33 / 145.0;
  float s35 = s34 * s34;
  float s36 = a_z + 158.0;
  float s37 = a_seed * 0.91;
  float s38 = sin(s37);
  float s39 = 10.0 * s38;
  float s40 = s36 + s39;
  float s41 = s40 / 82.0;
  float s42 = s41 * s41;
  float s43 = s35 + s42;
  float s44 = -s43;
  float s45 = exp(s44);
  float s46 = s32 * s45;
  float s47 = s28 + s46;
  float s48 = a_seed * 2.09;
  float s49 = sin(s48);
  float s50 = 8.0 * s49;
  float s51 = 94.0 + s50;
  float s52 = a_x + 60.0;
  float s53 = s52 / 145.0;
  float s54 = s53 * s53;
  float s55 = a_z - 158.0;
  float s56 = a_seed * 1.13;
  float s57 = cos(s56);
  float s58 = 10.0 * s57;
  float s59 = s55 - s58;
  float s60 = s59 / 82.0;
  float s61 = s60 * s60;
  float s62 = s54 + s61;
  float s63 = -s62;
  float s64 = exp(s63);
  float s65 = s51 * s64;
  float s66 = s47 + s65;
  float s67 = a_x - 92.0;
  float s68 = s67 / 74.0;
  float s69 = s68 * s68;
  float s70 = a_z + 126.0;
  float s71 = s70 / 68.0;
  float s72 = s71 * s71;
  float s73 = s69 + s72;
  float s74 = -s73;
  float s75 = exp(s74);
  float s76 = 56.0 * s75;
  float s77 = s66 + s76;
  float s78 = a_z - 124.0;
  float s79 = s78 / 68.0;
  float s80 = s79 * s79;
  float s81 = s69 + s80;
  float s82 = -s81;
  float s83 = exp(s82);
  float s84 = 54.0 * s83;
  float s85 = s77 + s84;
  float s86 = a_x + 56.0;
  float s87 = s86 / 56.0;
  float s88 = s87 * s87;
  float s89 = a_z / 62.0;
  float s90 = s89 * s89;
  float s91 = s88 + s90;
  float s92 = -s91;
  float s93 = exp(s92);
  float s94 = 21.5 * s93;
  float s95 = s85 - s94;
  float s96 = a_x - 42.0;
  float s97 = s96 / 46.0;
  float s98 = s97 * s97;
  float s99 = a_z / 34.0;
  float s100 = s99 * s99;
  float s101 = s98 + s100;
  float s102 = -s101;
  float s103 = exp(s102);
  float s104 = 5.1 * s103;
  float s105 = s95 - s104;
  float s106 = a_x - 115.0;
  float s107 = s106 / 58.0;
  float s108 = s107 * s107;
  float s109 = a_z / 68.0;
  float s110 = s109 * s109;
  float s111 = s108 + s110;
  float s112 = -s111;
  float s113 = exp(s112);
  float s114 = 9.2 * s113;
  float s115 = s105 - s114;
  float s116 = a_x - 205.0;
  float s117 = s116 / 75.0;
  float s118 = s117 * s117;
  float s119 = a_z / 54.0;
  float s120 = s119 * s119;
  float s121 = s118 + s120;
  float s122 = -s121;
  float s123 = exp(s122);
  float s124 = 7.5 * s123;
  float s125 = s115 - s124;
  float s126 = a_seed * 2.41;
  float s127 = cos(s126);
  float s128 = 6.0 * s127;
  float s129 = 62.0 + s128;
  float s130 = a_x - 285.0;
  float s131 = s130 / 56.0;
  float s132 = s131 * s131;
  float s133 = a_z + 215.0;
  float s134 = s133 / 54.0;
  float s135 = s134 * s134;
  float s136 = s132 + s135;
  float s137 = -s136;
  float s138 = exp(s137);
  float s139 = s129 * s138;
  float s140 = s125 + s139;
  float s141 = a_seed * 1.93;
  float s142 = sin(s141);
  float s143 = 6.0 * s142;
  float s144 = 56.0 + s143;
  float s145 = a_x + 275.0;
  float s146 = s145 / 54.0;
  float s147 = s146 * s146;
  float s148 = a_z - 250.0;
  float s149 = s148 / 58.0;
  float s150 = s149 * s149;
  float s151 = s147 + s150;
  float s152 = -s151;
  float s153 = exp(s152);
  float s154 = s144 * s153;
  float s155 = s140 + s154;
  float s156 = 0.017 * a_x;
  float s157 = 0.013 * a_z;
  float s158 = s156 + s157;
  float s159 = a_seed * 0.7;
  float s160 = s158 + s159;
  float s161 = sin(s160);
  float s162 = 2.6 * s161;
  float s163 = 0.015 * a_z;
  float s164 = 0.011 * a_x;
  float s165 = s163 - s164;
  float s166 = a_seed * 1.1;
  float s167 = s165 + s166;
  float s168 = cos(s167);
  float s169 = s162 * s168;
  float s170 = a_x * a_x;
  float s171 = s170 + s3;
  float s172 = s171 / 129600.0;
  float s173 = -s172;
  float s174 = exp(s173);
  float s175 = s169 * s174;
  float s176 = s155 + s175;
  float s177 = 0.049 * a_x;
  float s178 = 0.043 * a_z;
  float s179 = s177 - s178;
  float s180 = a_seed * 1.9;
  float s181 = s179 + s180;
  float s182 = sin(s181);
  float s183 = 0.95 * s182;
  float s184 = s171 / 115600.0;
  float s185 = -s184;
  float s186 = exp(s185);
  float s187 = s183 * s186;
  float s188 = s176 + s187;
  float s189 = a_x / 470.0;
  float s190 = s189 * s189;
  float s191 = a_z / 470.0;
  float s192 = s191 * s191;
  float s193 = s190 + s192;
  float s194 = s193 * s193;
  float s195 = s194 * s194;
  float s196 = -s195;
  float s197 = exp(s196);
  float s198 = 1.0 - s197;
  float s199 = 10.0 * s198;
  float s200 = s188 - s199;
  return s200;
}`,

archipelago_gx: `float island_archipelago_gx(float a_x, float a_z, float a_seed) {
  float s0 = a_x + 20.0;
  float s1 = s0 * s0;
  float s2 = s1 / 108900.0;
  float s3 = a_z * a_z;
  float s4 = s3 / 87025.0;
  float s5 = s2 + s4;
  float s6 = -s5;
  float s7 = exp(s6);
  float s8 = a_seed * 1.31;
  float s9 = sin(s8);
  float s10 = 10.0 * s9;
  float s11 = 132.0 + s10;
  float s12 = a_x + 215.0;
  float s13 = a_seed * 0.73;
  float s14 = cos(s13);
  float s15 = 12.0 * s14;
  float s16 = s12 + s15;
  float s17 = s16 / 88.0;
  float s18 = s17 * s17;
  float s19 = a_z - 8.0;
  float s20 = s19 / 170.0;
  float s21 = s20 * s20;
  float s22 = s18 + s21;
  float s23 = -s22;
  float s24 = exp(s23);
  float s25 = a_seed * 1.77;
  float s26 = cos(s25);
  float s27 = 8.0 * s26;
  float s28 = 98.0 + s27;
  float s29 = a_x + 65.0;
  float s30 = s29 / 145.0;
  float s31 = s30 * s30;
  float s32 = a_z + 158.0;
  float s33 = a_seed * 0.91;
  float s34 = sin(s33);
  float s35 = 10.0 * s34;
  float s36 = s32 + s35;
  float s37 = s36 / 82.0;
  float s38 = s37 * s37;
  float s39 = s31 + s38;
  float s40 = -s39;
  float s41 = exp(s40);
  float s42 = a_seed * 2.09;
  float s43 = sin(s42);
  float s44 = 8.0 * s43;
  float s45 = 94.0 + s44;
  float s46 = a_x + 60.0;
  float s47 = s46 / 145.0;
  float s48 = s47 * s47;
  float s49 = a_z - 158.0;
  float s50 = a_seed * 1.13;
  float s51 = cos(s50);
  float s52 = 10.0 * s51;
  float s53 = s49 - s52;
  float s54 = s53 / 82.0;
  float s55 = s54 * s54;
  float s56 = s48 + s55;
  float s57 = -s56;
  float s58 = exp(s57);
  float s59 = a_x - 92.0;
  float s60 = s59 / 74.0;
  float s61 = s60 * s60;
  float s62 = a_z + 126.0;
  float s63 = s62 / 68.0;
  float s64 = s63 * s63;
  float s65 = s61 + s64;
  float s66 = -s65;
  float s67 = exp(s66);
  float s68 = a_z - 124.0;
  float s69 = s68 / 68.0;
  float s70 = s69 * s69;
  float s71 = s61 + s70;
  float s72 = -s71;
  float s73 = exp(s72);
  float s74 = a_x + 56.0;
  float s75 = s74 / 56.0;
  float s76 = s75 * s75;
  float s77 = a_z / 62.0;
  float s78 = s77 * s77;
  float s79 = s76 + s78;
  float s80 = -s79;
  float s81 = exp(s80);
  float s82 = a_x - 42.0;
  float s83 = s82 / 46.0;
  float s84 = s83 * s83;
  float s85 = a_z / 34.0;
  float s86 = s85 * s85;
  float s87 = s84 + s86;
  float s88 = -s87;
  float s89 = exp(s88);
  float s90 = a_x - 115.0;
  float s91 = s90 / 58.0;
  float s92 = s91 * s91;
  float s93 = a_z / 68.0;
  float s94 = s93 * s93;
  float s95 = s92 + s94;
  float s96 = -s95;
  float s97 = exp(s96);
  float s98 = a_x - 205.0;
  float s99 = s98 / 75.0;
  float s100 = s99 * s99;
  float s101 = a_z / 54.0;
  float s102 = s101 * s101;
  float s103 = s100 + s102;
  float s104 = -s103;
  float s105 = exp(s104);
  float s106 = a_seed * 2.41;
  float s107 = cos(s106);
  float s108 = 6.0 * s107;
  float s109 = 62.0 + s108;
  float s110 = a_x - 285.0;
  float s111 = s110 / 56.0;
  float s112 = s111 * s111;
  float s113 = a_z + 215.0;
  float s114 = s113 / 54.0;
  float s115 = s114 * s114;
  float s116 = s112 + s115;
  float s117 = -s116;
  float s118 = exp(s117);
  float s119 = a_seed * 1.93;
  float s120 = sin(s119);
  float s121 = 6.0 * s120;
  float s122 = 56.0 + s121;
  float s123 = a_x + 275.0;
  float s124 = s123 / 54.0;
  float s125 = s124 * s124;
  float s126 = a_z - 250.0;
  float s127 = s126 / 58.0;
  float s128 = s127 * s127;
  float s129 = s125 + s128;
  float s130 = -s129;
  float s131 = exp(s130);
  float s132 = 0.017 * a_x;
  float s133 = 0.013 * a_z;
  float s134 = s132 + s133;
  float s135 = a_seed * 0.7;
  float s136 = s134 + s135;
  float s137 = sin(s136);
  float s138 = 2.6 * s137;
  float s139 = 0.015 * a_z;
  float s140 = 0.011 * a_x;
  float s141 = s139 - s140;
  float s142 = a_seed * 1.1;
  float s143 = s141 + s142;
  float s144 = cos(s143);
  float s145 = s138 * s144;
  float s146 = a_x * a_x;
  float s147 = s146 + s3;
  float s148 = s147 / 129600.0;
  float s149 = -s148;
  float s150 = exp(s149);
  float s151 = 0.049 * a_x;
  float s152 = 0.043 * a_z;
  float s153 = s151 - s152;
  float s154 = a_seed * 1.9;
  float s155 = s153 + s154;
  float s156 = sin(s155);
  float s157 = 0.95 * s156;
  float s158 = s147 / 115600.0;
  float s159 = -s158;
  float s160 = exp(s159);
  float s161 = a_x / 470.0;
  float s162 = s161 * s161;
  float s163 = a_z / 470.0;
  float s164 = s163 * s163;
  float s165 = s162 + s164;
  float s166 = s165 * s165;
  float s167 = s166 * s166;
  float s168 = -s167;
  float s169 = exp(s168);
  float s170 = 2.0 * s0;
  float s171 = s170 / 108900.0;
  float s172 = -s171;
  float s173 = s7 * s172;
  float s174 = 22.0 * s173;
  float s175 = 2.0 * s17;
  float s176 = s175 * 0.0113636364;
  float s177 = -s176;
  float s178 = s24 * s177;
  float s179 = s11 * s178;
  float s180 = s174 + s179;
  float s181 = 2.0 * s30;
  float s182 = s181 * 0.00689655172;
  float s183 = -s182;
  float s184 = s41 * s183;
  float s185 = s28 * s184;
  float s186 = s180 + s185;
  float s187 = 2.0 * s47;
  float s188 = s187 * 0.00689655172;
  float s189 = -s188;
  float s190 = s58 * s189;
  float s191 = s45 * s190;
  float s192 = s186 + s191;
  float s193 = 2.0 * s60;
  float s194 = s193 * 0.0135135135;
  float s195 = -s194;
  float s196 = s67 * s195;
  float s197 = 56.0 * s196;
  float s198 = s192 + s197;
  float s199 = s73 * s195;
  float s200 = 54.0 * s199;
  float s201 = s198 + s200;
  float s202 = 2.0 * s75;
  float s203 = s202 * 0.0178571429;
  float s204 = -s203;
  float s205 = s81 * s204;
  float s206 = 21.5 * s205;
  float s207 = s201 - s206;
  float s208 = 2.0 * s83;
  float s209 = s208 * 0.0217391304;
  float s210 = -s209;
  float s211 = s89 * s210;
  float s212 = 5.1 * s211;
  float s213 = s207 - s212;
  float s214 = 2.0 * s91;
  float s215 = s214 * 0.0172413793;
  float s216 = -s215;
  float s217 = s97 * s216;
  float s218 = 9.2 * s217;
  float s219 = s213 - s218;
  float s220 = 2.0 * s99;
  float s221 = s220 * 0.0133333333;
  float s222 = -s221;
  float s223 = s105 * s222;
  float s224 = 7.5 * s223;
  float s225 = s219 - s224;
  float s226 = 2.0 * s111;
  float s227 = s226 * 0.0178571429;
  float s228 = -s227;
  float s229 = s118 * s228;
  float s230 = s109 * s229;
  float s231 = s225 + s230;
  float s232 = 2.0 * s124;
  float s233 = s232 * 0.0185185185;
  float s234 = -s233;
  float s235 = s131 * s234;
  float s236 = s122 * s235;
  float s237 = s231 + s236;
  float s238 = cos(s136);
  float s239 = s238 * 0.017;
  float s240 = 2.6 * s239;
  float s241 = sin(s143);
  float s242 = s241 * (-0.011);
  float s243 = -s242;
  float s244 = s240 * s144;
  float s245 = s138 * s243;
  float s246 = s244 + s245;
  float s247 = 2.0 * a_x;
  float s248 = s247 / 129600.0;
  float s249 = -s248;
  float s250 = s150 * s249;
  float s251 = s246 * s150;
  float s252 = s145 * s250;
  float s253 = s251 + s252;
  float s254 = s237 + s253;
  float s255 = cos(s155);
  float s256 = s255 * 0.049;
  float s257 = 0.95 * s256;
  float s258 = s247 / 115600.0;
  float s259 = -s258;
  float s260 = s160 * s259;
  float s261 = s257 * s160;
  float s262 = s157 * s260;
  float s263 = s261 + s262;
  float s264 = s254 + s263;
  float s265 = 2.0 * s161;
  float s266 = s265 * 0.00212765957;
  float s267 = s166 * s165;
  float s268 = 4.0 * s267;
  float s269 = s268 * s266;
  float s270 = -s269;
  float s271 = s169 * s270;
  float s272 = -s271;
  float s273 = 10.0 * s272;
  float s274 = s264 - s273;
  return s274;
}`,

archipelago_gz: `float island_archipelago_gz(float a_x, float a_z, float a_seed) {
  float s0 = a_x + 20.0;
  float s1 = s0 * s0;
  float s2 = s1 / 108900.0;
  float s3 = a_z * a_z;
  float s4 = s3 / 87025.0;
  float s5 = s2 + s4;
  float s6 = -s5;
  float s7 = exp(s6);
  float s8 = a_seed * 1.31;
  float s9 = sin(s8);
  float s10 = 10.0 * s9;
  float s11 = 132.0 + s10;
  float s12 = a_x + 215.0;
  float s13 = a_seed * 0.73;
  float s14 = cos(s13);
  float s15 = 12.0 * s14;
  float s16 = s12 + s15;
  float s17 = s16 / 88.0;
  float s18 = s17 * s17;
  float s19 = a_z - 8.0;
  float s20 = s19 / 170.0;
  float s21 = s20 * s20;
  float s22 = s18 + s21;
  float s23 = -s22;
  float s24 = exp(s23);
  float s25 = a_seed * 1.77;
  float s26 = cos(s25);
  float s27 = 8.0 * s26;
  float s28 = 98.0 + s27;
  float s29 = a_x + 65.0;
  float s30 = s29 / 145.0;
  float s31 = s30 * s30;
  float s32 = a_z + 158.0;
  float s33 = a_seed * 0.91;
  float s34 = sin(s33);
  float s35 = 10.0 * s34;
  float s36 = s32 + s35;
  float s37 = s36 / 82.0;
  float s38 = s37 * s37;
  float s39 = s31 + s38;
  float s40 = -s39;
  float s41 = exp(s40);
  float s42 = a_seed * 2.09;
  float s43 = sin(s42);
  float s44 = 8.0 * s43;
  float s45 = 94.0 + s44;
  float s46 = a_x + 60.0;
  float s47 = s46 / 145.0;
  float s48 = s47 * s47;
  float s49 = a_z - 158.0;
  float s50 = a_seed * 1.13;
  float s51 = cos(s50);
  float s52 = 10.0 * s51;
  float s53 = s49 - s52;
  float s54 = s53 / 82.0;
  float s55 = s54 * s54;
  float s56 = s48 + s55;
  float s57 = -s56;
  float s58 = exp(s57);
  float s59 = a_x - 92.0;
  float s60 = s59 / 74.0;
  float s61 = s60 * s60;
  float s62 = a_z + 126.0;
  float s63 = s62 / 68.0;
  float s64 = s63 * s63;
  float s65 = s61 + s64;
  float s66 = -s65;
  float s67 = exp(s66);
  float s68 = a_z - 124.0;
  float s69 = s68 / 68.0;
  float s70 = s69 * s69;
  float s71 = s61 + s70;
  float s72 = -s71;
  float s73 = exp(s72);
  float s74 = a_x + 56.0;
  float s75 = s74 / 56.0;
  float s76 = s75 * s75;
  float s77 = a_z / 62.0;
  float s78 = s77 * s77;
  float s79 = s76 + s78;
  float s80 = -s79;
  float s81 = exp(s80);
  float s82 = a_x - 42.0;
  float s83 = s82 / 46.0;
  float s84 = s83 * s83;
  float s85 = a_z / 34.0;
  float s86 = s85 * s85;
  float s87 = s84 + s86;
  float s88 = -s87;
  float s89 = exp(s88);
  float s90 = a_x - 115.0;
  float s91 = s90 / 58.0;
  float s92 = s91 * s91;
  float s93 = a_z / 68.0;
  float s94 = s93 * s93;
  float s95 = s92 + s94;
  float s96 = -s95;
  float s97 = exp(s96);
  float s98 = a_x - 205.0;
  float s99 = s98 / 75.0;
  float s100 = s99 * s99;
  float s101 = a_z / 54.0;
  float s102 = s101 * s101;
  float s103 = s100 + s102;
  float s104 = -s103;
  float s105 = exp(s104);
  float s106 = a_seed * 2.41;
  float s107 = cos(s106);
  float s108 = 6.0 * s107;
  float s109 = 62.0 + s108;
  float s110 = a_x - 285.0;
  float s111 = s110 / 56.0;
  float s112 = s111 * s111;
  float s113 = a_z + 215.0;
  float s114 = s113 / 54.0;
  float s115 = s114 * s114;
  float s116 = s112 + s115;
  float s117 = -s116;
  float s118 = exp(s117);
  float s119 = a_seed * 1.93;
  float s120 = sin(s119);
  float s121 = 6.0 * s120;
  float s122 = 56.0 + s121;
  float s123 = a_x + 275.0;
  float s124 = s123 / 54.0;
  float s125 = s124 * s124;
  float s126 = a_z - 250.0;
  float s127 = s126 / 58.0;
  float s128 = s127 * s127;
  float s129 = s125 + s128;
  float s130 = -s129;
  float s131 = exp(s130);
  float s132 = 0.017 * a_x;
  float s133 = 0.013 * a_z;
  float s134 = s132 + s133;
  float s135 = a_seed * 0.7;
  float s136 = s134 + s135;
  float s137 = sin(s136);
  float s138 = 2.6 * s137;
  float s139 = 0.015 * a_z;
  float s140 = 0.011 * a_x;
  float s141 = s139 - s140;
  float s142 = a_seed * 1.1;
  float s143 = s141 + s142;
  float s144 = cos(s143);
  float s145 = s138 * s144;
  float s146 = a_x * a_x;
  float s147 = s146 + s3;
  float s148 = s147 / 129600.0;
  float s149 = -s148;
  float s150 = exp(s149);
  float s151 = 0.049 * a_x;
  float s152 = 0.043 * a_z;
  float s153 = s151 - s152;
  float s154 = a_seed * 1.9;
  float s155 = s153 + s154;
  float s156 = sin(s155);
  float s157 = 0.95 * s156;
  float s158 = s147 / 115600.0;
  float s159 = -s158;
  float s160 = exp(s159);
  float s161 = a_x / 470.0;
  float s162 = s161 * s161;
  float s163 = a_z / 470.0;
  float s164 = s163 * s163;
  float s165 = s162 + s164;
  float s166 = s165 * s165;
  float s167 = s166 * s166;
  float s168 = -s167;
  float s169 = exp(s168);
  float s170 = 2.0 * a_z;
  float s171 = s170 / 87025.0;
  float s172 = -s171;
  float s173 = s7 * s172;
  float s174 = 22.0 * s173;
  float s175 = 2.0 * s20;
  float s176 = s175 * 0.00588235294;
  float s177 = -s176;
  float s178 = s24 * s177;
  float s179 = s11 * s178;
  float s180 = s174 + s179;
  float s181 = 2.0 * s37;
  float s182 = s181 * 0.012195122;
  float s183 = -s182;
  float s184 = s41 * s183;
  float s185 = s28 * s184;
  float s186 = s180 + s185;
  float s187 = 2.0 * s54;
  float s188 = s187 * 0.012195122;
  float s189 = -s188;
  float s190 = s58 * s189;
  float s191 = s45 * s190;
  float s192 = s186 + s191;
  float s193 = 2.0 * s63;
  float s194 = s193 * 0.0147058824;
  float s195 = -s194;
  float s196 = s67 * s195;
  float s197 = 56.0 * s196;
  float s198 = s192 + s197;
  float s199 = 2.0 * s69;
  float s200 = s199 * 0.0147058824;
  float s201 = -s200;
  float s202 = s73 * s201;
  float s203 = 54.0 * s202;
  float s204 = s198 + s203;
  float s205 = 2.0 * s77;
  float s206 = s205 * 0.0161290323;
  float s207 = -s206;
  float s208 = s81 * s207;
  float s209 = 21.5 * s208;
  float s210 = s204 - s209;
  float s211 = 2.0 * s85;
  float s212 = s211 * 0.0294117647;
  float s213 = -s212;
  float s214 = s89 * s213;
  float s215 = 5.1 * s214;
  float s216 = s210 - s215;
  float s217 = 2.0 * s93;
  float s218 = s217 * 0.0147058824;
  float s219 = -s218;
  float s220 = s97 * s219;
  float s221 = 9.2 * s220;
  float s222 = s216 - s221;
  float s223 = 2.0 * s101;
  float s224 = s223 * 0.0185185185;
  float s225 = -s224;
  float s226 = s105 * s225;
  float s227 = 7.5 * s226;
  float s228 = s222 - s227;
  float s229 = 2.0 * s114;
  float s230 = s229 * 0.0185185185;
  float s231 = -s230;
  float s232 = s118 * s231;
  float s233 = s109 * s232;
  float s234 = s228 + s233;
  float s235 = 2.0 * s127;
  float s236 = s235 * 0.0172413793;
  float s237 = -s236;
  float s238 = s131 * s237;
  float s239 = s122 * s238;
  float s240 = s234 + s239;
  float s241 = cos(s136);
  float s242 = s241 * 0.013;
  float s243 = 2.6 * s242;
  float s244 = sin(s143);
  float s245 = s244 * 0.015;
  float s246 = -s245;
  float s247 = s243 * s144;
  float s248 = s138 * s246;
  float s249 = s247 + s248;
  float s250 = s170 / 129600.0;
  float s251 = -s250;
  float s252 = s150 * s251;
  float s253 = s249 * s150;
  float s254 = s145 * s252;
  float s255 = s253 + s254;
  float s256 = s240 + s255;
  float s257 = cos(s155);
  float s258 = s257 * (-0.043);
  float s259 = 0.95 * s258;
  float s260 = s170 / 115600.0;
  float s261 = -s260;
  float s262 = s160 * s261;
  float s263 = s259 * s160;
  float s264 = s157 * s262;
  float s265 = s263 + s264;
  float s266 = s256 + s265;
  float s267 = 2.0 * s163;
  float s268 = s267 * 0.00212765957;
  float s269 = s166 * s165;
  float s270 = 4.0 * s269;
  float s271 = s270 * s268;
  float s272 = -s271;
  float s273 = s169 * s272;
  float s274 = -s273;
  float s275 = 10.0 * s274;
  float s276 = s266 - s275;
  return s276;
}`,

crater_delta: `float island_crater_delta(float a_ox, float a_oz, float a_radius, float a_depth) {
  float s0 = a_ox * a_ox;
  float s1 = a_oz * a_oz;
  float s2 = s0 + s1;
  float s3 = -s2;
  float s4 = a_radius * a_radius;
  float s5 = 0.65 * s4;
  float s6 = s3 / s5;
  float s7 = exp(s6);
  float s8 = a_depth * s7;
  float s9 = 4.0 * s4;
  float s10 = s2 / s9;
  float s11 = s10 * s10;
  float s12 = s11 * s11;
  float s13 = 1.0 - s12;
  float s14 = max(0.0, s13);
  float s15 = s14 * s14;
  float s16 = s8 * s15;
  return s16;
}`,

crater_delta_gx: `float island_crater_delta_gx(float a_ox, float a_oz, float a_radius, float a_depth) {
  float s0 = a_ox * a_ox;
  float s1 = a_oz * a_oz;
  float s2 = s0 + s1;
  float s3 = -s2;
  float s4 = a_radius * a_radius;
  float s5 = 0.65 * s4;
  float s6 = s3 / s5;
  float s7 = exp(s6);
  float s8 = a_depth * s7;
  float s9 = 4.0 * s4;
  float s10 = s2 / s9;
  float s11 = s10 * s10;
  float s12 = s11 * s11;
  float s13 = 1.0 - s12;
  float s14 = max(0.0, s13);
  float s15 = s14 * s14;
  float s16 = 2.0 * a_ox;
  float s17 = -s16;
  float s18 = s17 / s5;
  float s19 = s7 * s18;
  float s20 = a_depth * s19;
  float s21 = s16 / s9;
  float s22 = s11 * s10;
  float s23 = 4.0 * s22;
  float s24 = s23 * s21;
  float s25 = -s24;
  bool s26b = s13 < 0.0;
  float s26 = s26b ? 1.0 : 0.0;
  bool s27b = 0.0 == s13;
  float s27 = s27b ? 1.0 : 0.0;
  float s28 = 0.5 * s27;
  float s29 = s26 + s28;
  float s30 = 1.0 - s29;
  float s31 = s30 * s25;
  float s32 = 2.0 * s14;
  float s33 = s32 * s31;
  float s34 = s20 * s15;
  float s35 = s8 * s33;
  float s36 = s34 + s35;
  return s36;
}`,

crater_delta_gz: `float island_crater_delta_gz(float a_ox, float a_oz, float a_radius, float a_depth) {
  float s0 = a_ox * a_ox;
  float s1 = a_oz * a_oz;
  float s2 = s0 + s1;
  float s3 = -s2;
  float s4 = a_radius * a_radius;
  float s5 = 0.65 * s4;
  float s6 = s3 / s5;
  float s7 = exp(s6);
  float s8 = a_depth * s7;
  float s9 = 4.0 * s4;
  float s10 = s2 / s9;
  float s11 = s10 * s10;
  float s12 = s11 * s11;
  float s13 = 1.0 - s12;
  float s14 = max(0.0, s13);
  float s15 = s14 * s14;
  float s16 = 2.0 * a_oz;
  float s17 = -s16;
  float s18 = s17 / s5;
  float s19 = s7 * s18;
  float s20 = a_depth * s19;
  float s21 = s16 / s9;
  float s22 = s11 * s10;
  float s23 = 4.0 * s22;
  float s24 = s23 * s21;
  float s25 = -s24;
  bool s26b = s13 < 0.0;
  float s26 = s26b ? 1.0 : 0.0;
  bool s27b = 0.0 == s13;
  float s27 = s27b ? 1.0 : 0.0;
  float s28 = 0.5 * s27;
  float s29 = s26 + s28;
  float s30 = 1.0 - s29;
  float s31 = s30 * s25;
  float s32 = 2.0 * s14;
  float s33 = s32 * s31;
  float s34 = s20 * s15;
  float s35 = s8 * s33;
  float s36 = s34 + s35;
  return s36;
}`,

swe_dry: `const float island_swe_dry = 0.001;`,

swe_film: `const float island_swe_film = 0.01;`,

swe_sharp: `const float island_swe_sharp = 1.3;`,

swe_speed: `float island_swe_speed(float a_h, float a_q) {
  bool s0b = a_h < 0.001;
  float s1 = max(a_h, 0.001);
  float s2 = a_q / s1;
  float s3 = s0b ? 0.0 : s2;
  return s3;
}`,

swe_gentle: `float island_swe_gentle(float a_dm, float a_dp) {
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

swe_above: `float island_swe_above(float a_h, float a_e, float a_bl, float a_br) {
  float s0 = max(a_bl, a_br);
  float s1 = a_e - s0;
  float s2 = max(0.0, s1);
  float s3 = min(a_h, s2);
  return s3;
}`,

swe_c: `float island_swe_c(float a_h, float a_g) {
  float s0 = max(a_g, 0.0);
  float s1 = max(a_h, 0.0);
  float s2 = s0 * s1;
  float s3 = sqrt(s2);
  return s3;
}`,

swe_quick: `float island_swe_quick(float a_hl, float a_ul, float a_hr, float a_ur, float a_g) {
  float s0 = abs(a_ul);
  float s1 = max(a_g, 0.0);
  float s2 = max(a_hl, 0.0);
  float s3 = s1 * s2;
  float s4 = sqrt(s3);
  float s5 = s0 + s4;
  float s6 = abs(a_ur);
  float s7 = max(a_hr, 0.0);
  float s8 = s1 * s7;
  float s9 = sqrt(s8);
  float s10 = s6 + s9;
  float s11 = max(s5, s10);
  return s11;
}`,

swe_flux_h: `float island_swe_flux_h(float a_hl, float a_ul, float a_hr, float a_ur, float a_a) {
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

swe_flux_q: `float island_swe_flux_q(float a_hl, float a_ul, float a_hr, float a_ur, float a_a, float a_g) {
  float s0 = a_hl * a_ul;
  float s1 = s0 * a_ul;
  float s2 = 0.5 * a_g;
  float s3 = s2 * a_hl;
  float s4 = s3 * a_hl;
  float s5 = s1 + s4;
  float s6 = a_hr * a_ur;
  float s7 = s6 * a_ur;
  float s8 = s5 + s7;
  float s9 = s2 * a_hr;
  float s10 = s9 * a_hr;
  float s11 = s8 + s10;
  float s12 = 0.5 * s11;
  float s13 = 0.5 * a_a;
  float s14 = s6 - s0;
  float s15 = s13 * s14;
  float s16 = s12 - s15;
  return s16;
}`,

swe_flux_v: `float island_swe_flux_v(float a_hl, float a_ul, float a_vl, float a_hr, float a_ur, float a_vr, float a_a) {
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

swe_step_push: `float island_swe_step_push(float a_h, float a_hs, float a_g) {
  float s0 = 0.5 * a_g;
  float s1 = a_h * a_h;
  float s2 = a_hs * a_hs;
  float s3 = s1 - s2;
  float s4 = s0 * s3;
  return s4;
}`,

swe_bed_push: `float island_swe_bed_push(float a_h, float a_de, float a_dh, float a_g) {
  float s0 = a_g * a_h;
  float s1 = a_de - a_dh;
  float s2 = s0 * s1;
  return s2;
}`,

swe_stage: `float island_swe_stage(float a_u0, float a_uc, float a_flux_out, float a_dt_dx, float a_w) {
  float s0 = a_w * a_u0;
  float s1 = 1.0 - a_w;
  float s2 = a_dt_dx * a_flux_out;
  float s3 = a_uc - s2;
  float s4 = s1 * s3;
  float s5 = s0 + s4;
  return s5;
}`,

swe_rub: `float island_swe_rub(float a_q, float a_h, float a_speed_mag, float a_wind_stress, float a_drag_c, float a_dt) {
  bool s0b = a_h < 0.001;
  float s1 = a_dt * a_wind_stress;
  float s2 = a_q + s1;
  float s3 = a_dt * a_drag_c;
  float s4 = s3 * a_speed_mag;
  float s5 = max(a_h, 0.001);
  float s6 = s4 / s5;
  float s7 = 1.0 + s6;
  float s8 = s2 / s7;
  float s9 = s0b ? 0.0 : s8;
  return s9;
}`,

swe_heap: `float island_swe_heap(float a_r2) {
  float s0 = 1.0 - a_r2;
  float s1 = max(0.0, s0);
  float s2 = s1 * s1;
  return s2;
}`,

swe_dent: `float island_swe_dent(float a_r2) {
  float s0 = 1.0 - a_r2;
  float s1 = 0.25 * a_r2;
  float s2 = 1.0 - s1;
  float s3 = max(0.0, s2);
  float s4 = s3 * s3;
  float s5 = s0 * s4;
  return s5;
}`,

air_top: `const float island_air_top = 220.0;`,

air_low: `float island_air_low(float a_agl) {
  float s0 = max(a_agl, 0.0);
  float s1 = min(s0, 220.0);
  return s1;
}`,

air_shear: `float island_air_shear(float a_agl) {
  float s0 = max(a_agl, 0.0);
  float s1 = min(s0, 220.0);
  float s2 = s1 * s1;
  float s3 = s2 / 440.0;
  float s4 = s1 - s3;
  float s5 = 0.0042 * s4;
  float s6 = 0.58 + s5;
  return s6;
}`,

air_gust: `float island_air_gust(float a_x, float a_z, float a_agl, float a_t, float a_w0, float a_wz0) {
  float s0 = max(a_agl, 0.0);
  float s1 = min(s0, 220.0);
  float s2 = s1 / 220.0;
  float s3 = 1.0 - s2;
  float s4 = s3 * s3;
  float s5 = s4 * 0.16;
  float s6 = a_w0 * a_t;
  float s7 = a_x - s6;
  float s8 = 0.021 * s7;
  float s9 = a_wz0 * a_t;
  float s10 = a_z - s9;
  float s11 = 0.016 * s10;
  float s12 = s8 + s11;
  float s13 = sin(s12);
  float s14 = s5 * s13;
  return s14;
}`,

air_eddy_x: `float island_air_eddy_x(float a_x, float a_z, float a_agl, float a_t, float a_swirl) {
  float s0 = 0.014 * a_z;
  float s1 = max(a_agl, 0.0);
  float s2 = min(s1, 220.0);
  float s3 = 0.021 * s2;
  float s4 = s0 + s3;
  float s5 = 0.19 * a_t;
  float s6 = s4 + s5;
  float s7 = sin(s6);
  float s8 = 0.62 * s7;
  float s9 = 0.011 * a_x;
  float s10 = cos(s9);
  float s11 = s8 * s10;
  float s12 = 0.009 * a_z;
  float s13 = 0.028 * s2;
  float s14 = s12 - s13;
  float s15 = 0.13 * a_t;
  float s16 = s14 + s15;
  float s17 = cos(s16);
  float s18 = 0.34 * s17;
  float s19 = s11 + s18;
  float s20 = a_swirl * s19;
  return s20;
}`,

air_eddy_z: `float island_air_eddy_z(float a_x, float a_z, float a_agl, float a_t, float a_swirl) {
  float s0 = 0.014 * a_z;
  float s1 = max(a_agl, 0.0);
  float s2 = min(s1, 220.0);
  float s3 = 0.021 * s2;
  float s4 = s0 + s3;
  float s5 = 0.19 * a_t;
  float s6 = s4 + s5;
  float s7 = cos(s6);
  float s8 = 0.52 * s7;
  float s9 = 0.011 * a_x;
  float s10 = sin(s9);
  float s11 = s8 * s10;
  float s12 = 0.0 - s11;
  float s13 = 0.01 * a_x;
  float s14 = 0.024 * s2;
  float s15 = s13 + s14;
  float s16 = 0.17 * a_t;
  float s17 = s15 + s16;
  float s18 = sin(s17);
  float s19 = 0.34 * s18;
  float s20 = s12 - s19;
  float s21 = a_swirl * s20;
  return s21;
}`,

air_wx: `float island_air_wx(float a_x, float a_z, float a_agl, float a_t, float a_w0, float a_wz0, float a_swirl) {
  float s0 = max(a_agl, 0.0);
  float s1 = min(s0, 220.0);
  float s2 = s1 * s1;
  float s3 = s2 / 440.0;
  float s4 = s1 - s3;
  float s5 = 0.0042 * s4;
  float s6 = 0.58 + s5;
  float s7 = a_w0 * s6;
  float s8 = s1 / 220.0;
  float s9 = 1.0 - s8;
  float s10 = s9 * s9;
  float s11 = s10 * 0.16;
  float s12 = a_w0 * a_t;
  float s13 = a_x - s12;
  float s14 = 0.021 * s13;
  float s15 = a_wz0 * a_t;
  float s16 = a_z - s15;
  float s17 = 0.016 * s16;
  float s18 = s14 + s17;
  float s19 = sin(s18);
  float s20 = s11 * s19;
  float s21 = 1.0 + s20;
  float s22 = s7 * s21;
  float s23 = 0.014 * a_z;
  float s24 = 0.021 * s1;
  float s25 = s23 + s24;
  float s26 = 0.19 * a_t;
  float s27 = s25 + s26;
  float s28 = sin(s27);
  float s29 = 0.62 * s28;
  float s30 = 0.011 * a_x;
  float s31 = cos(s30);
  float s32 = s29 * s31;
  float s33 = 0.009 * a_z;
  float s34 = 0.028 * s1;
  float s35 = s33 - s34;
  float s36 = 0.13 * a_t;
  float s37 = s35 + s36;
  float s38 = cos(s37);
  float s39 = 0.34 * s38;
  float s40 = s32 + s39;
  float s41 = a_swirl * s40;
  float s42 = s22 + s41;
  return s42;
}`,

air_wz: `float island_air_wz(float a_x, float a_z, float a_agl, float a_t, float a_w0, float a_wz0, float a_swirl) {
  float s0 = max(a_agl, 0.0);
  float s1 = min(s0, 220.0);
  float s2 = s1 * s1;
  float s3 = s2 / 440.0;
  float s4 = s1 - s3;
  float s5 = 0.0042 * s4;
  float s6 = 0.58 + s5;
  float s7 = a_wz0 * s6;
  float s8 = s1 / 220.0;
  float s9 = 1.0 - s8;
  float s10 = s9 * s9;
  float s11 = s10 * 0.16;
  float s12 = a_w0 * a_t;
  float s13 = a_x - s12;
  float s14 = 0.021 * s13;
  float s15 = a_wz0 * a_t;
  float s16 = a_z - s15;
  float s17 = 0.016 * s16;
  float s18 = s14 + s17;
  float s19 = sin(s18);
  float s20 = s11 * s19;
  float s21 = 1.0 + s20;
  float s22 = s7 * s21;
  float s23 = 0.014 * a_z;
  float s24 = 0.021 * s1;
  float s25 = s23 + s24;
  float s26 = 0.19 * a_t;
  float s27 = s25 + s26;
  float s28 = cos(s27);
  float s29 = 0.52 * s28;
  float s30 = 0.011 * a_x;
  float s31 = sin(s30);
  float s32 = s29 * s31;
  float s33 = 0.0 - s32;
  float s34 = 0.01 * a_x;
  float s35 = 0.024 * s1;
  float s36 = s34 + s35;
  float s37 = 0.17 * a_t;
  float s38 = s36 + s37;
  float s39 = sin(s38);
  float s40 = 0.34 * s39;
  float s41 = s33 - s40;
  float s42 = a_swirl * s41;
  float s43 = s22 + s42;
  return s43;
}`,

air_follow: `float island_air_follow(float a_agl) {
  float s0 = a_agl - 1.0;
  float s1 = max(s0, 0.0);
  float s2 = s1 / 78.0;
  float s3 = 0.0 - s2;
  float s4 = exp(s3);
  return s4;
}`,

air_shore_mask: `float island_air_shore_mask(float a_bed, float a_sea) {
  float s0 = a_sea - a_bed;
  float s1 = max(s0, 0.0);
  float s2 = s1 / 2.5;
  float s3 = 0.0 - s2;
  float s4 = exp(s3);
  return s4;
}`,

ridge_updraft: `float island_ridge_updraft(float a_ux, float a_uz, float a_gx, float a_gz, float a_agl) {
  float s0 = a_agl - 1.0;
  float s1 = max(s0, 0.0);
  float s2 = s1 / 78.0;
  float s3 = 0.0 - s2;
  float s4 = exp(s3);
  float s5 = a_ux * a_gx;
  float s6 = a_uz * a_gz;
  float s7 = s5 + s6;
  float s8 = s4 * s7;
  return s8;
}`,

air_thermal: `float island_air_thermal(float a_agl, float a_gx, float a_gz, float a_thermal_gain) {
  float s0 = a_gx * a_gx;
  float s1 = a_gz * a_gz;
  float s2 = s0 + s1;
  float s3 = a_thermal_gain * s2;
  float s4 = s2 + 0.06;
  float s5 = s3 / s4;
  float s6 = max(a_agl, 0.0);
  float s7 = s6 / 85.0;
  float s8 = s5 * s7;
  float s9 = 1.0 - s7;
  float s10 = exp(s9);
  float s11 = s8 * s10;
  return s11;
}`,

air_wy: `float island_air_wy(float a_x, float a_z, float a_agl, float a_t, float a_ux, float a_uz, float a_gx, float a_gz, float a_swirl, float a_thermal_gain) {
  float s0 = a_agl - 1.0;
  float s1 = max(s0, 0.0);
  float s2 = s1 / 78.0;
  float s3 = 0.0 - s2;
  float s4 = exp(s3);
  float s5 = a_ux * a_gx;
  float s6 = a_uz * a_gz;
  float s7 = s5 + s6;
  float s8 = s4 * s7;
  float s9 = 1.0 - s4;
  float s10 = s9 * 0.26;
  float s11 = s10 * a_swirl;
  float s12 = 0.016 * a_x;
  float s13 = cos(s12);
  float s14 = s11 * s13;
  float s15 = 0.015 * a_z;
  float s16 = 0.12 * a_t;
  float s17 = s15 + s16;
  float s18 = sin(s17);
  float s19 = s14 * s18;
  float s20 = s8 + s19;
  float s21 = a_gx * a_gx;
  float s22 = a_gz * a_gz;
  float s23 = s21 + s22;
  float s24 = a_thermal_gain * s23;
  float s25 = s23 + 0.06;
  float s26 = s24 / s25;
  float s27 = max(a_agl, 0.0);
  float s28 = s27 / 85.0;
  float s29 = s26 * s28;
  float s30 = 1.0 - s28;
  float s31 = exp(s30);
  float s32 = s29 * s31;
  float s33 = s20 + s32;
  return s33;
}`,

g_earth: `const float island_g_earth = 9.81;`,

glide_ld: `const float island_glide_ld = 34.0;`,

glide_v_ref: `const float island_glide_v_ref = 26.0;`,

glide_bank_max: `const float island_glide_bank_max = 0.785398163;`,

glide_v_trim: `float island_glide_v_trim(float a_g, float a_rho_rel) {
  float s0 = max(a_g, 0.1);
  float s1 = max(a_rho_rel, 0.05);
  float s2 = 9.81 * s1;
  float s3 = s0 / s2;
  float s4 = sqrt(s3);
  float s5 = 26.0 * s4;
  return s5;
}`,

glide_sink: `float island_glide_sink(float a_airspeed, float a_bank, float a_g, float a_rho_rel) {
  float s0 = max(a_g, 0.1);
  float s1 = max(a_rho_rel, 0.05);
  float s2 = 9.81 * s1;
  float s3 = s0 / s2;
  float s4 = sqrt(s3);
  float s5 = 26.0 * s4;
  float s6 = s5 / 68.0;
  float s7 = a_airspeed / s5;
  float s8 = s7 * s7;
  float s9 = s8 * s7;
  float s10 = max(a_airspeed, 2.0);
  float s11 = cos(a_bank);
  float s12 = s11 * s11;
  float s13 = max(s12, 0.12);
  float s14 = s10 * s13;
  float s15 = s5 / s14;
  float s16 = s9 + s15;
  float s17 = s6 * s16;
  return s17;
}`,

glide_turn: `float island_glide_turn(float a_airspeed, float a_bank, float a_g) {
  float s0 = sin(a_bank);
  float s1 = a_g * s0;
  float s2 = cos(a_bank);
  float s3 = max(s2, 0.25);
  float s4 = max(a_airspeed, 2.0);
  float s5 = s3 * s4;
  float s6 = s1 / s5;
  return s6;
}`,

energy_height: `float island_energy_height(float a_y, float a_airspeed, float a_g) {
  float s0 = a_airspeed * a_airspeed;
  float s1 = max(a_g, 0.1);
  float s2 = 2.0 * s1;
  float s3 = s0 / s2;
  float s4 = a_y + s3;
  return s4;
}`,

glide_climb: `float island_glide_climb(float a_v_prev, float a_v_next, float a_v_mean, float a_bank_mean, float a_dt, float a_g, float a_rho_rel) {
  float s0 = max(a_g, 0.1);
  float s1 = max(a_rho_rel, 0.05);
  float s2 = 9.81 * s1;
  float s3 = s0 / s2;
  float s4 = sqrt(s3);
  float s5 = 26.0 * s4;
  float s6 = s5 / 68.0;
  float s7 = a_v_mean / s5;
  float s8 = s7 * s7;
  float s9 = s8 * s7;
  float s10 = max(a_v_mean, 2.0);
  float s11 = cos(a_bank_mean);
  float s12 = s11 * s11;
  float s13 = max(s12, 0.12);
  float s14 = s10 * s13;
  float s15 = s5 / s14;
  float s16 = s9 + s15;
  float s17 = s6 * s16;
  float s18 = 0.0 - s17;
  float s19 = a_v_next * a_v_next;
  float s20 = a_v_prev * a_v_prev;
  float s21 = s19 - s20;
  float s22 = 2.0 * s0;
  float s23 = max(a_dt, 0.0001);
  float s24 = s22 * s23;
  float s25 = s21 / s24;
  float s26 = s18 - s25;
  return s26;
}`,

glide_horiz: `float island_glide_horiz(float a_v_mean, float a_climb_air) {
  float s0 = a_v_mean * a_v_mean;
  float s1 = a_climb_air * a_climb_air;
  float s2 = s0 - s1;
  float s3 = max(s2, 0.0);
  float s4 = sqrt(s3);
  return s4;
}`,

glide_ramp: `float island_glide_ramp(float a_from_val, float a_to_val, float a_rate, float a_dt) {
  float s0 = a_to_val - a_from_val;
  float s1 = a_rate * a_dt;
  float s2 = 0.0 - s1;
  float s3 = max(s0, s2);
  float s4 = min(s3, s1);
  float s5 = a_from_val + s4;
  return s5;
}`,

ballistic_vel: `float island_ballistic_vel(float a_v, float a_wind_v, float a_accel, float a_slip, float a_drag_k, float a_dt) {
  float s0 = a_v - a_wind_v;
  float s1 = a_accel * a_dt;
  float s2 = s0 + s1;
  float s3 = a_drag_k * a_slip;
  float s4 = s3 * a_dt;
  float s5 = 1.0 + s4;
  float s6 = s2 / s5;
  float s7 = a_wind_v + s6;
  return s7;
}`,

buoy_submerged: `float island_buoy_submerged(float a_y, float a_water_y, float a_radius) {
  float s0 = a_y - a_radius;
  float s1 = a_water_y - s0;
  float s2 = max(a_radius, 0.05);
  float s3 = 2.0 * s2;
  float s4 = s1 / s3;
  float s5 = max(0.0, s4);
  float s6 = min(1.0, s5);
  return s6;
}`,

buoy_vy: `float island_buoy_vy(float a_vy, float a_g, float a_sub, float a_buoy_ratio, float a_damp_y, float a_dt) {
  float s0 = a_buoy_ratio * a_sub;
  float s1 = s0 - 1.0;
  float s2 = a_g * s1;
  float s3 = s2 * a_dt;
  float s4 = a_vy + s3;
  float s5 = a_damp_y * a_sub;
  float s6 = s5 * a_dt;
  float s7 = 1.0 + s6;
  float s8 = s4 / s7;
  return s8;
}`,

buoy_vh: `float island_buoy_vh(float a_vh, float a_u_water, float a_w_air, float a_sub, float a_c_water, float a_c_air, float a_dt) {
  float s0 = a_c_water * a_sub;
  float s1 = s0 * a_u_water;
  float s2 = 0.5 * a_sub;
  float s3 = 1.0 - s2;
  float s4 = a_c_air * s3;
  float s5 = s4 * a_w_air;
  float s6 = s1 + s5;
  float s7 = s6 * a_dt;
  float s8 = a_vh + s7;
  float s9 = s0 + s4;
  float s10 = s9 * a_dt;
  float s11 = 1.0 + s10;
  float s12 = s8 / s11;
  return s12;
}`,

};
