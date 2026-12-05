// Bản 3.34: lõi nhiệt và môi trường nước ven biển (nh_core.js) trên chuỗi cảnh giả lập có đáp án. Chạy bằng node.
// Bờ biển dọc x = 30 (đất bên trái). Ba nguồn: xả ấm thường xuyên tại (30, 30) (+3 °C mọi cảnh), nước ngầm 24 °C trộn tại (30, 90)
// (lạnh mùa nóng, ấm mùa lạnh, nhiệt độ ổn định), cửa sông đục tại (30, 60) (ấm mùa nóng, lạnh mùa lạnh, độ đục cao).
// Một sự kiện nóng đột xuất ngoài khơi ở một cảnh. Mây che ngẫu nhiên. Nhiễu 0,2 °C.
const {ok, xong} = require("./kiemtra");
const H = require("../nh_core.js");
let hat = 4242; const rnd = () => { hat = (hat * 1103515245 + 12345) % 2147483648; return hat / 2147483648; };
const gauss = () => { let u = 0, v = 0; while (!u) u = rnd(); while (!v) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const w = 160, h = 120, N = w * h, res = 30, BO = 30;
const dist = (x, y, a, b) => Math.hypot(x - a, y - b);

// 0. khoảng cách Euclid
{ const m = new Uint8Array(21 * 17); m[5 * 21 + 7] = 1; m[12 * 21 + 18] = 1; const D = H.edt(m, 21, 17); let sai = 0;
  for (let i = 0; i < m.length; i++) { const x = i % 21, y = (i / 21) | 0; sai = Math.max(sai, Math.abs(D[i] - Math.min(dist(x, y, 7, 5), dist(x, y, 18, 12)))); }
  ok(sai < 1e-9, "biến đổi khoảng cách đúng (sai " + sai + ")"); }
// 1. thống kê bền
{ const v = Float32Array.from({length: 20000}, () => 5 + 0.3 * gauss()); for (let i = 0; i < 1000; i++) v[i] = 50; const b = H.ben(v);
  ok(Math.abs(b.tv - 5) < 0.05 && Math.abs(b.s - 0.3) < 0.05, `trung vị ${b.tv.toFixed(3)}, σ bền ${b.s.toFixed(3)} (5 % ngoại lai chỉ lệch nhẹ; trung bình và độ lệch chuẩn thường lệch hẳn)`); }

// ---------- cảnh giả lập
const nuoc = new Uint8Array(N); for (let i = 0; i < N; i++) nuoc[i] = i % w >= BO ? 1 : 0;
const ngay = []; for (let k = 0; k < 24; k++) ngay.push({thang: 1 + (k * 7) % 12, nam: 2023 + (k >= 12 ? 1 : 0)});
const nong = t => t >= 5 && t <= 10;
const canh = ngay.map((d, k) => {
  const hot = nong(d.thang), sea = hot ? 30 : 20, sst = new Float32Array(N), duc = new Float32Array(N), hop = new Uint8Array(N).fill(1);
  const cx = Math.floor(rnd() * w), cy = Math.floor(rnd() * h), cr = k % 3 === 0 ? 0 : 12;          // một đám mây mỗi cảnh (trừ mỗi cảnh thứ ba)
  for (let i = 0; i < N; i++) { const x = i % w, y = (i / w) | 0;
    if (cr && dist(x, y, cx, cy) < cr) { hop[i] = 0; sst[i] = NaN; duc[i] = NaN; continue; }
    if (!nuoc[i]) { sst[i] = sea + 8 + gauss(); duc[i] = NaN; continue; }
    let t = sea + 0.004 * (x - BO) + 0.2 * gauss(); let tu = 3 + 0.3 * rnd();
    const d1 = dist(x, y, BO, 30), d2 = dist(x, y, BO, 90), d3 = dist(x, y, BO, 60);
    if (d1 < 18) t += 3 * Math.exp(-d1 / 6);                                   // xả ấm
    if (d2 < 14) t += (24 - sea) * 0.6 * Math.exp(-d2 / 5);                    // nước ngầm 24 °C
    if (d3 < 16) { t += (hot ? 2.5 : -2.5) * Math.exp(-d3 / 6); tu += 40 * Math.exp(-d3 / 6); }   // cửa sông đục
    if (k === 7 && dist(x, y, 120, 60) < 6) t += 4;                             // sự kiện đột xuất
    sst[i] = t; duc[i] = tu; }
  return {d, hot, sst, duc, hop};
});

// 2. mặt nạ nước dùng cho SST
const c0 = canh[2];                                                            // cảnh có mây
const M0 = H.matNaSST(nuoc, c0.hop, w, h, {rBo: 4, rMay: 2});
{ let sai = 0; for (let i = 0; i < N; i++) { const x = i % w; if (M0.m[i] && (x < BO + 4 || !c0.hop[i])) sai++; }
  let gm = 0; for (let i = 0; i < N; i++) if (M0.m[i]) { const x = i % w, y = (i / w) | 0; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < w && yy < h && !c0.hop[yy * w + xx] && Math.hypot(dx, dy) <= 2) gm++; } }
  ok(sai === 0 && gm === 0 && M0.nDung > 0.6 * M0.nNuoc && Math.abs(M0.dBo[60 * w + 50] - 21) < 1e-9, `mặt nạ: bỏ dải 4 ô ven bờ và viền mây 2 ô; giữ ${M0.nDung}/${M0.nNuoc} ô nước`); }

// 3. nền bền và dị thường một cảnh (mùa nóng)
const kN = canh.findIndex(c => c.hot && c.hop.every(x => x));
const cN = canh[kN], MN = H.matNaSST(nuoc, cN.hop, w, h, {rBo: 2, rMay: 2});
const NN = H.nen(cN.sst, MN.m, w, h, {o: 40, lap: 2, k: 2.5, dmin: 0.8});
{ let e = 0, n = 0; for (let i = 0; i < N; i++) { const x = i % w, y = (i / w) | 0; if (!MN.m[i] || dist(x, y, BO, 30) < 25 || dist(x, y, BO, 90) < 20 || dist(x, y, BO, 60) < 22) continue; e += Math.abs(NN.B[i] - (30 + 0.004 * (x - BO))); n++; }
  ok(e / n < 0.15 && NN.s > 0.15 && NN.s < 0.3, `nền: sai số trung bình ${(e / n).toFixed(3)} °C ngoài vùng nguồn; σ bền ${NN.s.toFixed(3)} °C (nhiễu 0,2)`); }
const dT = new Float32Array(N).fill(NaN); for (let i = 0; i < N; i++) if (MN.m[i]) dT[i] = cN.sst[i] - NN.B[i];
const ducTS = new Float32Array(N).fill(NaN); { const tv = H.ben(cN.duc, MN.m).tv; for (let i = 0; i < N; i++) if (MN.m[i]) ducTS[i] = cN.duc[i] / tv; }
const PH = H.phatHien(dT, MN.m, w, h, {k: 3, s: NN.s, dmin: 1, minPx: 4, dBo: MN.dBo, boMax: 6, phu: ducTS, vanh: 3});
{ const am = PH.ds.find(q => q.dau > 0 && dist(q.cx, q.cy, BO + 4, 30) < 8), lanh = PH.ds.find(q => q.dau < 0 && dist(q.cx, q.cy, BO + 3, 90) < 8), song = PH.ds.find(q => q.dau > 0 && dist(q.cx, q.cy, BO + 4, 60) < 8);
  ok(!!am && am.cuc > 2 && Math.abs(Math.floor(am.nguon / w) - 30) <= 2 && am.gan <= 4, `luồng xả ấm: ${am && am.n} ô, ΔT lớn nhất ${am && am.cuc.toFixed(2)} °C, điểm nguồn hàng ${am && Math.floor(am.nguon / w)}, cách đất ${am && am.gan.toFixed(1)} ô`);
  ok(!!lanh && lanh.cuc < -2, `nước ngầm mùa nóng là dị thường lạnh (ΔT ${lanh && lanh.cuc.toFixed(2)} °C)`);
  ok(!!song && song.phuTrong / song.phuVanh > 1.3 && am.phuTrong / am.phuVanh < 1.15, `cửa sông: độ đục trong mảng gấp ${song && (song.phuTrong / song.phuVanh).toFixed(1)} lần vành quanh; luồng xả ấm ${am && (am.phuTrong / am.phuVanh).toFixed(2)}`);
  ok(PH.ds.length <= 4, `không báo nhầm ngoài khơi: ${PH.ds.length} mảng`); }

// 4. front nhiệt
{ const F = H.front(cN.sst, MN.m, w, h, res); const ria = F[30 * w + BO + 5], bien = F[100 * w + 130];
  ok(ria > 3 * bien && ria > 3, `front: gradient ở mép luồng xả ${ria.toFixed(2)} °C/km, ngoài khơi ${bien.toFixed(2)} °C/km`); }

// 5. nhiều cảnh: tổng hợp, phân loại, điểm nghi
const cs = [], cols = [];
canh.forEach((c, k) => { const M = H.matNaSST(nuoc, c.hop, w, h, {rBo: 2, rMay: 2}), B = H.nen(c.sst, M.m, w, h, {o: 40, lap: 2, k: 2.5, dmin: 0.8});
  const d = new Float32Array(N).fill(NaN); for (let i = 0; i < N; i++) if (M.m[i]) d[i] = c.sst[i] - B.B[i];
  const tv = H.ben(c.duc, M.m).tv, p = new Float32Array(N).fill(NaN); for (let i = 0; i < N; i++) if (M.m[i]) p[i] = c.duc[i] / tv;
  const P = H.phatHien(d, M.m, w, h, {k: 3, s: B.s, dmin: 1, minPx: 4});
  const s = new Float32Array(N).fill(NaN); for (let i = 0; i < N; i++) if (M.m[i]) s[i] = c.sst[i];
  cs.push({dT: d, A: P.A, nong: c.hot, sst: s, phu: p, ds: P.ds}); cols.push(d); });
const TH = H.tongHop(cs, w, h, {nMin: 4});
const C = H.phanLoai(TH, w, h, {fMin: 0.3, theta: 0.5, dmin: 1, sdMax: 0.7, ducMax: 1.5, boSGD: 15, dBo: M0.dBo});
const DN = H.diemNghi(C, TH, w, h, {dBo: M0.dBo, minPx: 3});
{ const lopTai = (x, y) => C[y * w + x], d1 = DN.ds.find(q => q.lop === 1), d2 = DN.ds.find(q => q.lop === 2), d4 = DN.ds.find(q => q.lop === 4);
  ok(lopTai(BO + 4, 30) === 1 && d1 && dist(d1.cx, d1.cy, BO + 5, 30) < 8 && d1.fW > 0.6, `xả ấm thường xuyên tại (34, 30): tần suất ấm ${d1 && (100 * d1.fW).toFixed(0)} %`);
  ok(lopTai(BO + 3, 90) === 2 && d2 && d2.tbN < -0.8 && d2.tbL > 0.5 && d2.tsBD < 0.9, `nước ngầm tại (33, 90): ΔT mùa nóng ${d2 && d2.tbN.toFixed(2)}, mùa lạnh ${d2 && d2.tbL.toFixed(2)} °C, độ biến động ${d2 && d2.tsBD.toFixed(2)} so với mặt nước chung`);
  ok(lopTai(BO + 4, 60) === 4 && d4 && d4.duc > 1.5, `cửa sông đục tại (34, 60): đổi dấu theo mùa, độ đục gấp ${d4 && d4.duc.toFixed(1)} lần`);
  let sai = 0; for (let i = 0; i < N; i++) { const x = i % w, y = (i / w) | 0; if (C[i] && dist(x, y, BO, 30) > 22 && dist(x, y, BO, 90) > 18 && dist(x, y, BO, 60) > 20) sai++; }
  ok(sai < 20 && DN.ds.filter(q => q.n >= 3).length <= 5, `phân loại sạch: ${sai} ô ngoài các nguồn, ${DN.ds.length} điểm nghi`); }

// 6. Gi* và kiểm soát phát hiện sai
{ const z = H.gi(TH.fW, TH.fW.map(x => (x === x ? 1 : 0)), w, h, 3), F = H.fdr(z, 0.05);
  let ngoai = 0, nTong = 0; for (let i = 0; i < N; i++) { const x = i % w, y = (i / w) | 0; if (z[i] === z[i] && Math.abs(z[i]) >= F.zc) { nTong++; if (dist(x, y, BO, 30) > 25 && dist(x, y, BO, 90) > 22 && dist(x, y, BO, 60) > 22 && dist(x, y, 120, 60) > 10) ngoai++; } }
  ok(z[30 * w + BO + 5] > F.zc && F.n > 50 && ngoai === 0 && z[60 * w + 120] < z[30 * w + BO + 5], `Gi* trên tần suất ấm: luồng xả là điểm nóng (z ${z[30 * w + BO + 5].toFixed(1)} > ${F.zc.toFixed(2)}), ${F.n} ô có ý nghĩa (FDR 5 %), ${ngoai} ô ngoài các nguồn và sự kiện; sự kiện một lần có z ${z[60 * w + 120].toFixed(1)}`); }

// 7. RPCA: sự kiện đột xuất vào phần thưa
{ const mR = new Uint8Array(N); for (let i = 0; i < N; i++) if (TH.nObs[i] >= 12) mR[i] = 1;
  const R = H.rpca(cols, mR, {}), R4 = H.rpca(cols, mR, {r: 4});
  const sk = R.S[7][60 * w + 120], skKhac = Math.max(...R.S.map((S, t) => (t === 7 ? 0 : Math.abs(S[60 * w + 120] || 0)))), sXa = Math.abs(R.S[7][60 * w + 120 - 25] || 0);
  const lx = R.L[3][30 * w + BO + 5], sx = Math.abs(R.S[3][30 * w + BO + 5] || 0);
  ok(R && sk > 2.5 && skKhac < 1 && sXa < 0.5, `RPCA: sự kiện cảnh 8 nằm ở phần thưa (S ${sk.toFixed(2)} °C), các cảnh khác ${skKhac.toFixed(2)}, cạnh đó ${sXa.toFixed(2)}; ${R.it} vòng, hạng ${R.hang}, σ nhiễu ${R.sigma.toFixed(3)} °C`);
  ok(Math.abs(R4.S[7][60 * w + 120]) > 2.5 && Math.abs(R4.S[3][30 * w + BO + 5] || 0) < 0.5, `hạng 4 vẫn tách đúng nhờ loại thành phần dồn vào một cảnh (S sự kiện ${R4.S[7][60 * w + 120].toFixed(2)})`);
  ok(lx > 0.7 && sx < 0.5, `RPCA: luồng xả thường xuyên nằm ở phần hạng thấp (L ${lx.toFixed(2)}, S ${sx.toFixed(2)})`); }

// 8. chất lượng nước
{ const t1 = H.dogliotti(0.02, 0.003), t2 = H.dogliotti(0.08, 0.05), t3 = H.dogliotti(0.06, 0.02), tR = 228.1 * 0.06 / (1 - 0.06 / 0.1641), tN = 3078.9 * 0.02 / (1 - 0.02 / 0.2112);
  ok(Math.abs(t1 - 5.195) < 0.01 && Math.abs(t2 - 201.68) < 0.1 && Math.abs(t3 - (0.5 * tR + 0.5 * tN)) < 1e-9, `Dogliotti: ${t1.toFixed(2)} FNU (đỏ), ${t2.toFixed(1)} (NIR), ${t3.toFixed(1)} (chuyển tiếp)`); }
{ const trong = H.qaa([0.008, 0.007, 0.003, 0.0004].map(x => x * Math.PI), "L8"), duc = H.qaa([0.004, 0.006, 0.014, 0.012].map(x => x * Math.PI), "L8"), vua = H.qaa([0.004, 0.005, 0.007, 0.003].map(x => x * Math.PI), "L8");
  ok(trong && duc && vua && trong.zsd > 8 && duc.zsd < 1.2 && vua.zsd > duc.zsd && vua.zsd < trong.zsd && trong.nhanh === "560" && duc.nhanh === "665",
    `Secchi QAA (Lee 2016): nước trong ${trong && trong.zsd.toFixed(1)} m, trung bình ${vua && vua.zsd.toFixed(2)} m, đục ${duc && duc.zsd.toFixed(2)} m`); }
{ const lam = H.hue([0.06, 0.04, 0.015], "MSI10"), xanh = H.hue([0.03, 0.05, 0.02], "MSI10"), nau = H.hue([0.02, 0.05, 0.06], "MSI10"), e = H.hue([0.02, 0.05, 0.06], "ETM"), o = H.hue([0.018, 0.02, 0.05, 0.06], "OLI");
  ok(lam > 180 && xanh > 70 && xanh < lam && nau < 60 && Math.abs(e - nau) < 20 && Math.abs(o - nau) < 20, `góc màu: nước lam ${lam.toFixed(0)}°, lục ${xanh.toFixed(0)}°, nâu đục ${nau.toFixed(0)}° (ETM ${e.toFixed(0)}°, OLI ${o.toFixed(0)}°)`); }
xong();
