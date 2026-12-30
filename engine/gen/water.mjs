// Written by engine/tools/compile_sel.py. Do not edit: change sel/water.sel and run it again.
// sha256 of sel/water.sel: 6fbdc9028b509aedccb96047814e7c8a103421d9818757139fe8ad08238d539c
// sel 1.5.0, sel2metal 0.2.0

export const g = 9.81;

export function swell(x, z, t, w0, wz0) {
  const $0 = 0.0041 * z;
  const $1 = Math.sin($0);
  const $2 = 14 * $1;
  const $3 = x + $2;
  const $4 = 0.0205 * $3;
  const $5 = 0.0037 * x;
  const $6 = Math.cos($5);
  const $7 = 14 * $6;
  const $8 = z - $7;
  const $9 = 0.0071 * $8;
  const $10 = $4 + $9;
  const $11 = 0.055 * w0;
  const $12 = 0.462 + $11;
  const $13 = 0.019 * wz0;
  const $14 = $12 + $13;
  const $15 = t * $14;
  const $16 = $10 - $15;
  const $17 = Math.sin($16);
  const $18 = 0.62 * $17;
  const $19 = 2 * $16;
  const $20 = Math.cos($19);
  const $21 = 0.11 * $20;
  const $22 = $18 - $21;
  const $23 = 0.0049 * z;
  const $24 = Math.cos($23);
  const $25 = 11 * $24;
  const $26 = x + $25;
  const $27 = (-0.0312) * $26;
  const $28 = 0.0043 * x;
  const $29 = Math.sin($28);
  const $30 = 11 * $29;
  const $31 = z + $30;
  const $32 = 0.0136 * $31;
  const $33 = $27 + $32;
  const $34 = 0.062 * w0;
  const $35 = 0.578 - $34;
  const $36 = 0.027 * wz0;
  const $37 = $35 + $36;
  const $38 = t * $37;
  const $39 = $33 - $38;
  const $40 = Math.sin($39);
  const $41 = 0.46 * $40;
  const $42 = $22 + $41;
  const $43 = 2 * $39;
  const $44 = Math.cos($43);
  const $45 = 0.08 * $44;
  const $46 = $42 - $45;
  const $47 = 0.0222 * x;
  const $48 = 0.0498 * z;
  const $49 = $47 - $48;
  const $50 = 0.0073 * x;
  const $51 = 0.0061 * z;
  const $52 = $50 + $51;
  const $53 = Math.sin($52);
  const $54 = 0.35 * $53;
  const $55 = $49 + $54;
  const $56 = 0.038 * w0;
  const $57 = 0.731 + $56;
  const $58 = 0.084 * wz0;
  const $59 = $57 - $58;
  const $60 = t * $59;
  const $61 = $55 - $60;
  const $62 = Math.sin($61);
  const $63 = 0.33 * $62;
  const $64 = $46 + $63;
  const $65 = 0.0291 * x;
  const $66 = 0.0872 * z;
  const $67 = $65 + $66;
  const $68 = 0.0089 * z;
  const $69 = 0.0053 * x;
  const $70 = $68 - $69;
  const $71 = Math.cos($70);
  const $72 = 0.32 * $71;
  const $73 = $67 - $72;
  const $74 = 0.041 * w0;
  const $75 = 0.949 + $74;
  const $76 = 0.118 * wz0;
  const $77 = $75 + $76;
  const $78 = t * $77;
  const $79 = $73 - $78;
  const $80 = Math.sin($79);
  const $81 = 0.23 * $80;
  const $82 = $64 + $81;
  const $83 = (-0.1338) * x;
  const $84 = 0.0742 * z;
  const $85 = $83 - $84;
  const $86 = 0.013 * z;
  const $87 = Math.sin($86);
  const $88 = 0.28 * $87;
  const $89 = $85 + $88;
  const $90 = 0.115 * w0;
  const $91 = 1.225 - $90;
  const $92 = 0.064 * wz0;
  const $93 = $91 - $92;
  const $94 = t * $93;
  const $95 = $89 - $94;
  const $96 = Math.sin($95);
  const $97 = 0.15 * $96;
  const $98 = $82 + $97;
  const $99 = 0.2415 * x;
  const $100 = 0.058 * z;
  const $101 = $99 - $100;
  const $102 = 0.135 * w0;
  const $103 = 1.561 + $102;
  const $104 = 0.032 * wz0;
  const $105 = $103 - $104;
  const $106 = t * $105;
  const $107 = $101 - $106;
  const $108 = Math.sin($107);
  const $109 = 0.095 * $108;
  const $110 = $98 + $109;
  const $111 = (-0.218) * x;
  const $112 = 0.3235 * z;
  const $113 = $111 + $112;
  const $114 = 0.095 * w0;
  const $115 = 1.956 - $114;
  const $116 = 0.142 * wz0;
  const $117 = $115 + $116;
  const $118 = t * $117;
  const $119 = $113 - $118;
  const $120 = Math.sin($119);
  const $121 = 0.058 * $120;
  const $122 = $110 + $121;
  return $122;
}

export function swell_gx(x, z, t, w0, wz0) {
  const $0 = 0.0041 * z;
  const $1 = Math.sin($0);
  const $2 = 14 * $1;
  const $3 = x + $2;
  const $4 = 0.0205 * $3;
  const $5 = 0.0037 * x;
  const $6 = Math.cos($5);
  const $7 = 14 * $6;
  const $8 = z - $7;
  const $9 = 0.0071 * $8;
  const $10 = $4 + $9;
  const $11 = 0.055 * w0;
  const $12 = 0.462 + $11;
  const $13 = 0.019 * wz0;
  const $14 = $12 + $13;
  const $15 = t * $14;
  const $16 = $10 - $15;
  const $17 = 2 * $16;
  const $18 = 0.0049 * z;
  const $19 = Math.cos($18);
  const $20 = 11 * $19;
  const $21 = x + $20;
  const $22 = (-0.0312) * $21;
  const $23 = 0.0043 * x;
  const $24 = Math.sin($23);
  const $25 = 11 * $24;
  const $26 = z + $25;
  const $27 = 0.0136 * $26;
  const $28 = $22 + $27;
  const $29 = 0.062 * w0;
  const $30 = 0.578 - $29;
  const $31 = 0.027 * wz0;
  const $32 = $30 + $31;
  const $33 = t * $32;
  const $34 = $28 - $33;
  const $35 = 2 * $34;
  const $36 = 0.0222 * x;
  const $37 = 0.0498 * z;
  const $38 = $36 - $37;
  const $39 = 0.0073 * x;
  const $40 = 0.0061 * z;
  const $41 = $39 + $40;
  const $42 = Math.sin($41);
  const $43 = 0.35 * $42;
  const $44 = $38 + $43;
  const $45 = 0.038 * w0;
  const $46 = 0.731 + $45;
  const $47 = 0.084 * wz0;
  const $48 = $46 - $47;
  const $49 = t * $48;
  const $50 = $44 - $49;
  const $51 = 0.0291 * x;
  const $52 = 0.0872 * z;
  const $53 = $51 + $52;
  const $54 = 0.0089 * z;
  const $55 = 0.0053 * x;
  const $56 = $54 - $55;
  const $57 = Math.cos($56);
  const $58 = 0.32 * $57;
  const $59 = $53 - $58;
  const $60 = 0.041 * w0;
  const $61 = 0.949 + $60;
  const $62 = 0.118 * wz0;
  const $63 = $61 + $62;
  const $64 = t * $63;
  const $65 = $59 - $64;
  const $66 = (-0.1338) * x;
  const $67 = 0.0742 * z;
  const $68 = $66 - $67;
  const $69 = 0.013 * z;
  const $70 = Math.sin($69);
  const $71 = 0.28 * $70;
  const $72 = $68 + $71;
  const $73 = 0.115 * w0;
  const $74 = 1.225 - $73;
  const $75 = 0.064 * wz0;
  const $76 = $74 - $75;
  const $77 = t * $76;
  const $78 = $72 - $77;
  const $79 = 0.2415 * x;
  const $80 = 0.058 * z;
  const $81 = $79 - $80;
  const $82 = 0.135 * w0;
  const $83 = 1.561 + $82;
  const $84 = 0.032 * wz0;
  const $85 = $83 - $84;
  const $86 = t * $85;
  const $87 = $81 - $86;
  const $88 = (-0.218) * x;
  const $89 = 0.3235 * z;
  const $90 = $88 + $89;
  const $91 = 0.095 * w0;
  const $92 = 1.956 - $91;
  const $93 = 0.142 * wz0;
  const $94 = $92 + $93;
  const $95 = t * $94;
  const $96 = $90 - $95;
  const $97 = Math.sin($5);
  const $98 = $97 * 0.0037;
  const $99 = -$98;
  const $100 = 14 * $99;
  const $101 = -$100;
  const $102 = 0.0071 * $101;
  const $103 = 0.0205 + $102;
  const $104 = Math.cos($16);
  const $105 = $104 * $103;
  const $106 = 0.62 * $105;
  const $107 = 2 * $103;
  const $108 = Math.sin($17);
  const $109 = $108 * $107;
  const $110 = -$109;
  const $111 = 0.11 * $110;
  const $112 = $106 - $111;
  const $113 = Math.cos($23);
  const $114 = $113 * 0.0043;
  const $115 = 11 * $114;
  const $116 = 0.0136 * $115;
  const $117 = (-0.0312) + $116;
  const $118 = Math.cos($34);
  const $119 = $118 * $117;
  const $120 = 0.46 * $119;
  const $121 = $112 + $120;
  const $122 = 2 * $117;
  const $123 = Math.sin($35);
  const $124 = $123 * $122;
  const $125 = -$124;
  const $126 = 0.08 * $125;
  const $127 = $121 - $126;
  const $128 = Math.cos($41);
  const $129 = $128 * 0.0073;
  const $130 = 0.35 * $129;
  const $131 = 0.0222 + $130;
  const $132 = Math.cos($50);
  const $133 = $132 * $131;
  const $134 = 0.33 * $133;
  const $135 = $127 + $134;
  const $136 = Math.sin($56);
  const $137 = $136 * (-0.0053);
  const $138 = -$137;
  const $139 = 0.32 * $138;
  const $140 = 0.0291 - $139;
  const $141 = Math.cos($65);
  const $142 = $141 * $140;
  const $143 = 0.23 * $142;
  const $144 = $135 + $143;
  const $145 = Math.cos($78);
  const $146 = $145 * (-0.1338);
  const $147 = 0.15 * $146;
  const $148 = $144 + $147;
  const $149 = Math.cos($87);
  const $150 = $149 * 0.2415;
  const $151 = 0.095 * $150;
  const $152 = $148 + $151;
  const $153 = Math.cos($96);
  const $154 = $153 * (-0.218);
  const $155 = 0.058 * $154;
  const $156 = $152 + $155;
  return $156;
}

export function swell_gz(x, z, t, w0, wz0) {
  const $0 = 0.0041 * z;
  const $1 = Math.sin($0);
  const $2 = 14 * $1;
  const $3 = x + $2;
  const $4 = 0.0205 * $3;
  const $5 = 0.0037 * x;
  const $6 = Math.cos($5);
  const $7 = 14 * $6;
  const $8 = z - $7;
  const $9 = 0.0071 * $8;
  const $10 = $4 + $9;
  const $11 = 0.055 * w0;
  const $12 = 0.462 + $11;
  const $13 = 0.019 * wz0;
  const $14 = $12 + $13;
  const $15 = t * $14;
  const $16 = $10 - $15;
  const $17 = 2 * $16;
  const $18 = 0.0049 * z;
  const $19 = Math.cos($18);
  const $20 = 11 * $19;
  const $21 = x + $20;
  const $22 = (-0.0312) * $21;
  const $23 = 0.0043 * x;
  const $24 = Math.sin($23);
  const $25 = 11 * $24;
  const $26 = z + $25;
  const $27 = 0.0136 * $26;
  const $28 = $22 + $27;
  const $29 = 0.062 * w0;
  const $30 = 0.578 - $29;
  const $31 = 0.027 * wz0;
  const $32 = $30 + $31;
  const $33 = t * $32;
  const $34 = $28 - $33;
  const $35 = 2 * $34;
  const $36 = 0.0222 * x;
  const $37 = 0.0498 * z;
  const $38 = $36 - $37;
  const $39 = 0.0073 * x;
  const $40 = 0.0061 * z;
  const $41 = $39 + $40;
  const $42 = Math.sin($41);
  const $43 = 0.35 * $42;
  const $44 = $38 + $43;
  const $45 = 0.038 * w0;
  const $46 = 0.731 + $45;
  const $47 = 0.084 * wz0;
  const $48 = $46 - $47;
  const $49 = t * $48;
  const $50 = $44 - $49;
  const $51 = 0.0291 * x;
  const $52 = 0.0872 * z;
  const $53 = $51 + $52;
  const $54 = 0.0089 * z;
  const $55 = 0.0053 * x;
  const $56 = $54 - $55;
  const $57 = Math.cos($56);
  const $58 = 0.32 * $57;
  const $59 = $53 - $58;
  const $60 = 0.041 * w0;
  const $61 = 0.949 + $60;
  const $62 = 0.118 * wz0;
  const $63 = $61 + $62;
  const $64 = t * $63;
  const $65 = $59 - $64;
  const $66 = (-0.1338) * x;
  const $67 = 0.0742 * z;
  const $68 = $66 - $67;
  const $69 = 0.013 * z;
  const $70 = Math.sin($69);
  const $71 = 0.28 * $70;
  const $72 = $68 + $71;
  const $73 = 0.115 * w0;
  const $74 = 1.225 - $73;
  const $75 = 0.064 * wz0;
  const $76 = $74 - $75;
  const $77 = t * $76;
  const $78 = $72 - $77;
  const $79 = 0.2415 * x;
  const $80 = 0.058 * z;
  const $81 = $79 - $80;
  const $82 = 0.135 * w0;
  const $83 = 1.561 + $82;
  const $84 = 0.032 * wz0;
  const $85 = $83 - $84;
  const $86 = t * $85;
  const $87 = $81 - $86;
  const $88 = (-0.218) * x;
  const $89 = 0.3235 * z;
  const $90 = $88 + $89;
  const $91 = 0.095 * w0;
  const $92 = 1.956 - $91;
  const $93 = 0.142 * wz0;
  const $94 = $92 + $93;
  const $95 = t * $94;
  const $96 = $90 - $95;
  const $97 = Math.cos($0);
  const $98 = $97 * 0.0041;
  const $99 = 14 * $98;
  const $100 = 0.0205 * $99;
  const $101 = $100 + 0.0071;
  const $102 = Math.cos($16);
  const $103 = $102 * $101;
  const $104 = 0.62 * $103;
  const $105 = 2 * $101;
  const $106 = Math.sin($17);
  const $107 = $106 * $105;
  const $108 = -$107;
  const $109 = 0.11 * $108;
  const $110 = $104 - $109;
  const $111 = Math.sin($18);
  const $112 = $111 * 0.0049;
  const $113 = -$112;
  const $114 = 11 * $113;
  const $115 = (-0.0312) * $114;
  const $116 = $115 + 0.0136;
  const $117 = Math.cos($34);
  const $118 = $117 * $116;
  const $119 = 0.46 * $118;
  const $120 = $110 + $119;
  const $121 = 2 * $116;
  const $122 = Math.sin($35);
  const $123 = $122 * $121;
  const $124 = -$123;
  const $125 = 0.08 * $124;
  const $126 = $120 - $125;
  const $127 = Math.cos($41);
  const $128 = $127 * 0.0061;
  const $129 = 0.35 * $128;
  const $130 = (-0.0498) + $129;
  const $131 = Math.cos($50);
  const $132 = $131 * $130;
  const $133 = 0.33 * $132;
  const $134 = $126 + $133;
  const $135 = Math.sin($56);
  const $136 = $135 * 0.0089;
  const $137 = -$136;
  const $138 = 0.32 * $137;
  const $139 = 0.0872 - $138;
  const $140 = Math.cos($65);
  const $141 = $140 * $139;
  const $142 = 0.23 * $141;
  const $143 = $134 + $142;
  const $144 = Math.cos($69);
  const $145 = $144 * 0.013;
  const $146 = 0.28 * $145;
  const $147 = (-0.0742) + $146;
  const $148 = Math.cos($78);
  const $149 = $148 * $147;
  const $150 = 0.15 * $149;
  const $151 = $143 + $150;
  const $152 = Math.cos($87);
  const $153 = $152 * (-0.058);
  const $154 = 0.095 * $153;
  const $155 = $151 + $154;
  const $156 = Math.cos($96);
  const $157 = $156 * 0.3235;
  const $158 = 0.058 * $157;
  const $159 = $155 + $158;
  return $159;
}

export const way_x = 0.9510565162951535;

export const way_z = 0.3090169943749474;

export const tide_rate = 0.03490658503988659;

export const tide_wave = 0.0012460281848517705;

export function tide_turn(x, z, t) {
  const $0 = x * 0.9510565162951535;
  const $1 = z * 0.3090169943749474;
  const $2 = $0 + $1;
  const $3 = 0.0012460281848517705 * $2;
  const $4 = 0.03490658503988659 * t;
  const $5 = $3 - $4;
  const $6 = Math.cos($5);
  return $6;
}

export function current_x(x, z, t, w0) {
  const $0 = x * 0.9510565162951535;
  const $1 = z * 0.3090169943749474;
  const $2 = $0 + $1;
  const $3 = 0.0012460281848517705 * $2;
  const $4 = 0.03490658503988659 * t;
  const $5 = $3 - $4;
  const $6 = Math.cos($5);
  const $7 = 0.55 * $6;
  const $8 = 0.85 + $7;
  const $9 = $8 * 0.9510565162951535;
  const $10 = 0.08 * w0;
  const $11 = $10 * 0.7;
  const $12 = $9 + $11;
  return $12;
}

export function current_z(x, z, t, wz0) {
  const $0 = x * 0.9510565162951535;
  const $1 = z * 0.3090169943749474;
  const $2 = $0 + $1;
  const $3 = 0.0012460281848517705 * $2;
  const $4 = 0.03490658503988659 * t;
  const $5 = $3 - $4;
  const $6 = Math.cos($5);
  const $7 = 0.55 * $6;
  const $8 = 0.85 + $7;
  const $9 = $8 * 0.3090169943749474;
  const $10 = 0.08 * wz0;
  const $11 = $10 * 0.75;
  const $12 = $9 + $11;
  return $12;
}

export function shoal(depth) {
  const $0 = depth / 14;
  const $1 = 1 - $0;
  const $2 = Math.max(0, $1);
  const $3 = Math.min(0.92, $2);
  return $3;
}

export function ashore(u, w, gx, gz) {
  const $0 = u * gx;
  const $1 = w * gz;
  const $2 = $0 + $1;
  const $3 = Math.max(0, $2);
  const $4 = gx * gx;
  const $5 = gz * gz;
  const $6 = $4 + $5;
  const $7 = Math.max($6, 1e-06);
  const $8 = $3 / $7;
  return $8;
}

export function turned(v, way, u, w, depth, gx, gz) {
  const $0 = u * gx;
  const $1 = w * gz;
  const $2 = $0 + $1;
  const $3 = Math.max(0, $2);
  const $4 = gx * gx;
  const $5 = gz * gz;
  const $6 = $4 + $5;
  const $7 = Math.max($6, 1e-06);
  const $8 = $3 / $7;
  const $9 = $8 * way;
  const $10 = depth / 14;
  const $11 = 1 - $10;
  const $12 = Math.max(0, $11);
  const $13 = Math.min(0.92, $12);
  const $14 = $9 * $13;
  const $15 = v - $14;
  const $16 = 0.38 * $13;
  const $17 = 1 + $16;
  const $18 = $15 * $17;
  return $18;
}

export function wave_c2(depth) {
  const $0 = depth * depth;
  const $1 = $0 + 0.01;
  const $2 = Math.sqrt($1);
  const $3 = depth + $2;
  const $4 = 4.905 * $3;
  return $4;
}

export function wave_step(u_c, u_prev, u_n, u_s, u_e, u_w, c2_c, c2_n, c2_s, c2_e, c2_w, inv_dx2, dt, damp, force) {
  const $0 = 2 * u_c;
  const $1 = $0 - u_prev;
  const $2 = u_c - u_prev;
  const $3 = damp * $2;
  const $4 = $1 - $3;
  const $5 = dt * dt;
  const $6 = $5 * inv_dx2;
  const $7 = c2_c + c2_e;
  const $8 = 0.5 * $7;
  const $9 = u_e - u_c;
  const $10 = $8 * $9;
  const $11 = c2_c + c2_w;
  const $12 = 0.5 * $11;
  const $13 = u_c - u_w;
  const $14 = $12 * $13;
  const $15 = $10 - $14;
  const $16 = c2_c + c2_n;
  const $17 = 0.5 * $16;
  const $18 = u_n - u_c;
  const $19 = $17 * $18;
  const $20 = $15 + $19;
  const $21 = c2_c + c2_s;
  const $22 = 0.5 * $21;
  const $23 = u_c - u_s;
  const $24 = $22 * $23;
  const $25 = $20 - $24;
  const $26 = $6 * $25;
  const $27 = $4 + $26;
  const $28 = $5 * force;
  const $29 = $27 + $28;
  return $29;
}

export const dry = 0.001;

export const film = 0.01;

export const sharp = 1.3;

export function speed(h, q) {
  const $0b = h < 0.001;
  const $1 = Math.max(h, 0.001);
  const $2 = q / $1;
  const $3 = $0b ? 0 : $2;
  return $3;
}

export function gentle(dm, dp) {
  const $0 = dm * dp;
  const $1b = $0 < 0;
  const $2 = dm + dp;
  const $3b = $2 < 0;
  const $4 = $3b ? (-1) : 1;
  const $5 = Math.abs(dm);
  const $6 = 1.3 * $5;
  const $7 = Math.abs(dp);
  const $8 = 1.3 * $7;
  const $9 = Math.min($6, $8);
  const $10 = Math.abs($2);
  const $11 = 0.5 * $10;
  const $12 = Math.min($9, $11);
  const $13 = $4 * $12;
  const $14 = $1b ? 0 : $13;
  return $14;
}

export function above(h, e, bl, br) {
  const $0 = Math.max(bl, br);
  const $1 = e - $0;
  const $2 = Math.max(0, $1);
  const $3 = Math.min(h, $2);
  return $3;
}

export function quick(hl, ul, hr, ur) {
  const $0 = Math.abs(ul);
  const $1 = 9.81 * hl;
  const $2 = Math.sqrt($1);
  const $3 = $0 + $2;
  const $4 = Math.abs(ur);
  const $5 = 9.81 * hr;
  const $6 = Math.sqrt($5);
  const $7 = $4 + $6;
  const $8 = Math.max($3, $7);
  return $8;
}

export function through(hl, ul, hr, ur, a) {
  const $0 = hl * ul;
  const $1 = hr * ur;
  const $2 = $0 + $1;
  const $3 = 0.5 * $2;
  const $4 = 0.5 * a;
  const $5 = hr - hl;
  const $6 = $4 * $5;
  const $7 = $3 - $6;
  return $7;
}

export function push(hl, ul, hr, ur, a) {
  const $0 = hl * ul;
  const $1 = $0 * ul;
  const $2 = 4.905 * hl;
  const $3 = $2 * hl;
  const $4 = $1 + $3;
  const $5 = hr * ur;
  const $6 = $5 * ur;
  const $7 = $4 + $6;
  const $8 = 4.905 * hr;
  const $9 = $8 * hr;
  const $10 = $7 + $9;
  const $11 = 0.5 * $10;
  const $12 = 0.5 * a;
  const $13 = $5 - $0;
  const $14 = $12 * $13;
  const $15 = $11 - $14;
  return $15;
}

export function carried(hl, ul, vl, hr, ur, vr, a) {
  const $0 = hl * ul;
  const $1 = $0 * vl;
  const $2 = hr * ur;
  const $3 = $2 * vr;
  const $4 = $1 + $3;
  const $5 = 0.5 * $4;
  const $6 = 0.5 * a;
  const $7 = hr * vr;
  const $8 = hl * vl;
  const $9 = $7 - $8;
  const $10 = $6 * $9;
  const $11 = $5 - $10;
  return $11;
}

export function step_push(h, hs) {
  const $0 = h * h;
  const $1 = hs * hs;
  const $2 = $0 - $1;
  const $3 = 4.905 * $2;
  return $3;
}

export function bed_push(h, de, dh) {
  const $0 = 9.81 * h;
  const $1 = de - dh;
  const $2 = $0 * $1;
  return $2;
}

export function stage(u0, uc, out, dt_dx, w) {
  const $0 = w * u0;
  const $1 = 1 - w;
  const $2 = dt_dx * out;
  const $3 = uc - $2;
  const $4 = $1 * $3;
  const $5 = $0 + $4;
  return $5;
}

export const drag = 0.0025;

export const wind_push = 1.5e-06;

export function rubbed(q, h, fast, push, dt) {
  const $0b = h < 0.001;
  const $1 = dt * push;
  const $2 = q + $1;
  const $3 = dt * 0.0025;
  const $4 = $3 * fast;
  const $5 = Math.max(h, 0.001);
  const $6 = $4 / $5;
  const $7 = 1 + $6;
  const $8 = $2 / $7;
  const $9 = $0b ? 0 : $8;
  return $9;
}

export function heap(r2) {
  const $0 = 1 - r2;
  const $1 = Math.max(0, $0);
  const $2 = $1 * $1;
  return $2;
}

export function dent(r2) {
  const $0 = 1 - r2;
  const $1 = 0.25 * r2;
  const $2 = 1 - $1;
  const $3 = Math.max(0, $2);
  const $4 = $3 * $3;
  const $5 = $0 * $4;
  return $5;
}
