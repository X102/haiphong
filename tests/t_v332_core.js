// Bản 3.32: lõi đánh giá (dg_core.js) và phần bổ sung của cd_core.js (lọc nhiễu hạt, ngưỡng theo ô, EM, lớp theo luật, từ – sang,
// lệch đăng ký). Chạy bằng node, cảnh giả lập có đáp án; ví dụ số của Olofsson et al. (2014, Bảng 8).
const {ok, xong} = require("./kiemtra");
const C = require("../cd_core.js"), DG = require("../dg_core.js");
let hat = 4242; const rnd = () => { hat = (hat * 1103515245 + 12345) % 2147483648; return hat / 2147483648; };
const gauss = () => { let u = 0, v = 0; while (!u) u = rnd(); while (!v) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const gamma4 = m => { let s = 0; for (let k = 0; k < 4; k++) s -= Math.log(rnd() || 1e-12); return m * s / 4; };   // nhiễu hạt, 4 nhìn

// 1. Olofsson 2014, Bảng 8: mất rừng, tăng rừng, rừng ổn định, không rừng ổn định; ảnh 30 m (0,09 ha)
const NI = [200000, 150000, 3200000, 6450000], M8 = [[66, 0, 5, 4], [0, 55, 8, 12], [1, 0, 153, 11], [2, 1, 9, 313]], mau8 = [];
M8.forEach((r, i) => r.forEach((n, j) => { for (let q = 0; q < n; q++) mau8.push({tang: i + 1, tc: j + 1}); }));
const O = DG.olofsson([1, 2, 3, 4], NI, mau8, 1e7 * 0.09);
ok(Math.abs(O.dt[0] - 21158) < 5, `diện tích mất rừng ước lượng ${O.dt[0].toFixed(0)} ha (bài báo: 21 158 ha), bản đồ ${O.dtBD[0].toFixed(0)} ha`);
ok(Math.abs(O.ua[0] - 0.88) < 1e-9 && Math.abs(O.pa[0] - 0.7487) < 0.001 && Math.abs(O.oa - 0.9465) < 0.001, `UA ${O.ua[0].toFixed(2)}, PA ${O.pa[0].toFixed(3)} (bài báo 0,75), OA ${O.oa.toFixed(3)} (0,95)`);
ok(Math.abs(O.oaCI - 0.0185) < 0.001 && Math.abs(O.dtCI[0] - 6158) < 20, `khoảng tin cậy 95 %: OA ± ${O.oaCI.toFixed(3)} (bài báo ± 0,02), mất rừng ± ${O.dtCI[0].toFixed(0)} ha`);
ok(Math.abs(O.pc.reduce((s, x) => s + x, 0) - 1) < 1e-9 && Math.abs(O.dt.reduce((s, x) => s + x, 0) - 9e5) < 1e-3 && O.nMau === 640, "tỉ lệ diện tích cộng lại 1, tổng diện tích giữ nguyên, 640 mẫu");
ok(O.paSE.every(x => x > 0) && O.uaCI[2] > 0, "sai số chuẩn của độ chính xác người sản xuất tính được cho mọi lớp");
ok(DG.coMau([0.02, 0.015, 0.32, 0.645], [0.7, 0.6, 0.9, 0.95], 0.01) === 641, `cỡ mẫu (công thức 13, S(Ô) = 0,01): ${DG.coMau([0.02, 0.015, 0.32, 0.645], [0.7, 0.6, 0.9, 0.95], 0.01)} điểm (bài báo: 641)`);
const PB = DG.phanBo([500, 30, 100000], [true, true, false], 300, 100, 100); ok(PB.join() === "100,30,170", `phân bổ: tầng thay đổi 100 (tầng nhỏ chỉ có 30 điểm ảnh), tầng không đổi phần còn lại: ${PB.join(", ")}`);
// lấy mẫu phân tầng
const w = 200, h = 150, N = w * h, L = new Uint8Array(N); for (let i = 0; i < N; i++) L[i] = i % w < 20 ? 1 : i % w < 30 ? 2 : i % 37 === 0 ? 255 : 0;
const LM = DG.layMau(L, w, h, {0: 60, 1: 40, 2: 30}, 5, 4);
const dem = [0, 0, 0]; LM.forEach(q => dem[q.tang]++);
let gan = 0; for (let a = 0; a < LM.length; a++) for (let b = a + 1; b < LM.length; b++) { const pa = LM[a].i, pb = LM[b].i; if (((pa % w) - (pb % w)) ** 2 + (Math.floor(pa / w) - Math.floor(pb / w)) ** 2 < 16) gan++; }
ok(dem.join() === "60,40,30" && LM.every(q => L[q.i] === q.tang) && gan === 0, `lấy mẫu phân tầng: ${dem.join("/")} điểm, đúng tầng, cách nhau ≥ 4 điểm ảnh, không lấy ô thiếu số liệu`);
ok(JSON.stringify(DG.layMau(L, w, h, {0: 60, 1: 40, 2: 30}, 5, 4)) === JSON.stringify(LM), "cùng hạt ngẫu nhiên: cùng bộ điểm");

// 2. kiểm định chéo
const xy = [], lab = [];
for (let i = 0; i < 400; i++) { const x = rnd() * 10000, y = rnd() * 10000; xy.push([x, y]); lab.push(((Math.floor(x / 2500) + Math.floor(y / 2500)) % 3)); }   // nhãn theo mảng 2,5 km
const blk = DG.khoi(xy, 2500), gK = DG.chiaKhoi(blk, 5, 3);
const nhat = new Map(); let lien = true; blk.forEach((b, i) => { if (nhat.has(b) && nhat.get(b) !== gK[i]) lien = false; nhat.set(b, gK[i]); });
const kc = [0, 0, 0, 0, 0]; gK.forEach(f => kc[f]++);
ok(lien && Math.max(...kc) - Math.min(...kc) <= 40, `gập theo khối: cả khối vào cùng một gập; số mẫu các gập ${kc.join(", ")}`);
const gN = DG.chiaNgauNhien(lab, 5, 3), pt = [0, 1, 2].map(c => [0, 1, 2, 3, 4].map(f => lab.filter((l, i) => l === c && gN[i] === f).length));
ok(pt.every(r => Math.max(...r) - Math.min(...r) <= 1), "gập ngẫu nhiên phân tầng theo nhãn: mỗi lớp chia đều các gập");
const CS = DG.chiSo([[50, 0], [10, 40]]); ok(Math.abs(CS.oa - 0.9) < 1e-9 && Math.abs(CS.kappa - 0.8) < 1e-9 && Math.abs(CS.P[0] - 50 / 60) < 1e-9 && Math.abs(CS.R[1] - 0.8) < 1e-9, `chỉ số: OA ${CS.oa}, kappa ${CS.kappa.toFixed(2)}, F1 vĩ mô ${CS.macroF1.toFixed(3)}`);
// đặc trưng chỉ mang thông tin vị trí (trường ngẫu nhiên trơn), không mang thông tin lớp: 1-NN trông rất tốt khi chia ngẫu nhiên, về mức đoán mò khi chia theo khối
const feat = xy.map(([x, y]) => [x / 10000 + 0.01 * gauss(), y / 10000 + 0.01 * gauss()]);   // phổ biến thiên trơn theo không gian
const nn1 = (tr, te) => te.map(i => { let b = -1, d = Infinity; tr.forEach(j => { const e = (feat[i][0] - feat[j][0]) ** 2 + (feat[i][1] - feat[j][1]) ** 2; if (e < d) { d = e; b = j; } }); return lab[b]; });
const kN = DG.kiemDinh(lab, 3, gN, nn1), kB = DG.kiemDinh(lab, 3, DG.chiaKhoi(DG.khoi(xy, 2500), 5, 9), nn1);
ok(kN.cs.oa > 0.8 && kB.cs.oa < 0.6 && kN.cs.n === 400, `tự tương quan không gian: kiểm định ngẫu nhiên OA ${kN.cs.oa.toFixed(2)} (lạc quan), theo khối 2,5 km OA ${kB.cs.oa.toFixed(2)}`);
// chọn điểm bất định
const u = new Float32Array(N).fill(NaN); for (let i = 0; i < N; i++) if (i % 3) u[i] = (i % w) / w;
const CB = DG.chonBatDinh(u, w, h, 50, 0.2, 5, 1), bd = CB.filter(q => q.loai === "bd"), nn = CB.filter(q => q.loai === "nn");
let gan2 = 0; for (let a = 0; a < CB.length; a++) for (let b = a + 1; b < CB.length; b++) { const pa = CB[a].i, pb = CB[b].i; if (((pa % w) - (pb % w)) ** 2 + (Math.floor(pa / w) - Math.floor(pb / w)) ** 2 < 25) gan2++; }
ok(bd.length === 40 && nn.length === 10 && gan2 === 0 && bd.every(q => (q.i % w) >= 185) && CB.every(q => q.i % 3), `chọn 40 điểm bất định nhất (u ≥ ${Math.min(...bd.map(q => q.u)).toFixed(2)}) + 10 điểm ngẫu nhiên, cách nhau ≥ 5 điểm ảnh, bỏ ô NaN`);

// 3. lọc nhiễu hạt
const W2 = 120, H2 = 100, N2 = W2 * H2, I0 = new Float32Array(N2); for (let i = 0; i < N2; i++) I0[i] = gamma4(i % W2 < 60 ? 0.1 : 0.4);
const cv = (a, x0, x1) => { let s = 0, q = 0, n = 0; for (let y = 5; y < H2 - 5; y++) for (let x = x0; x < x1; x++) { const v = a[y * W2 + x]; s += v; q += v * v; n++; } const m = s / n; return [m, Math.sqrt(q / n - m * m) / m]; };
const Le = C.lee(I0, W2, H2, {r: 2, enl: 4}), Fr = C.frost(I0, W2, H2, {r: 2}), c0 = cv(I0, 5, 50), cL = cv(Le, 5, 50), cF = cv(Fr, 5, 50);
ok(cL[1] < 0.5 * c0[1] && Math.abs(cL[0] / c0[0] - 1) < 0.03, `Lee 5 × 5: hệ số biến thiên vùng đồng nhất ${c0[1].toFixed(2)} → ${cL[1].toFixed(2)}, trung bình giữ (${(cL[0] / c0[0]).toFixed(3)})`);
ok(cF[1] < 0.6 * c0[1] && Math.abs(cF[0] / c0[0] - 1) < 0.05, `Frost 5 × 5: ${c0[1].toFixed(2)} → ${cF[1].toFixed(2)}`);
const bien = a => cv(a, 63, 66)[0] / cv(a, 54, 57)[0]; ok(bien(Le) > 3 && bien(Fr) > 3, `giữ biên: tỉ số hai bên ranh giới sau lọc ${bien(Le).toFixed(2)} (Lee), ${bien(Fr).toFixed(2)} (Frost), gốc 4`);
// log tỉ số radar có nhiễu hạt: lọc trước thì báo động giả ít hơn
const A3 = new Float32Array(N2), B3 = new Float32Array(N2), D3 = new Uint8Array(N2);
for (let i = 0; i < N2; i++) { const x = i % W2, y = Math.floor(i / W2), doi = x > 80 && x < 105 && y > 30 && y < 60; D3[i] = doi ? 1 : 0; A3[i] = gamma4(0.1); B3[i] = gamma4(doi ? 0.4 : 0.1); }
const chamFA = R => { let fp = 0, n0 = 0, tp = 0, n1 = 0; for (let i = 0; i < N2; i++) { if (D3[i]) { n1++; if (R.L[i]) tp++; } else { n0++; if (R.L[i]) fp++; } } return [tp / n1, fp / n0]; };
const R0 = C.chay([A3], [B3], {phep: "logTiSo", w: W2, h: H2, nguong: {cach: "ki"}, minPx: 0}), R1 = C.chay([C.lee(A3, W2, H2)], [C.lee(B3, W2, H2)], {phep: "logTiSo", w: W2, h: H2, nguong: {cach: "ki"}, minPx: 0});
const f0 = chamFA(R0), f1 = chamFA(R1); ok(f1[1] < f0[1] && f1[0] > 0.9, `log tỉ số Sentinel-1 giả lập: không lọc PA ${(100 * f0[0]).toFixed(0)} %, báo động giả ${(100 * f0[1]).toFixed(1)} %; lọc Lee PA ${(100 * f1[0]).toFixed(0)} %, báo động giả ${(100 * f1[1]).toFixed(1)} %`);

// 4. ngưỡng theo ô, EM
const W4 = 512, H4 = 512, N4 = W4 * H4, V4 = new Float32Array(N4), D4 = new Uint8Array(N4);
for (let i = 0; i < N4; i++) { const x = i % W4, y = Math.floor(i / W4), doi = [[60, 60], [300, 120], [150, 380], [420, 430]].some(([a, b]) => x >= a && x < a + 25 && y >= b && y < b + 25); D4[i] = doi ? 1 : 0; V4[i] = gauss() + (doi ? -5 : 0); }
const TO = C.nguong(V4, {cach: "kiO", w: W4, h: H4, o: 64}, "hai"), L4 = C.phanLop(V4, TO, "hai");
let tp4 = 0, fp4 = 0; for (let i = 0; i < N4; i++) { if (D4[i] && L4[i] === 1) tp4++; if (!D4[i] && L4[i] === 1) fp4++; }
ok(TO.nO[0] >= 3 && tp4 / 2500 > 0.95 && fp4 / (N4 - 2500) < 0.01, `K–I theo ô (thay đổi chiếm ${(100 * 2500 / N4).toFixed(2)} % cảnh): ${TO.nO[0]} ô hợp lệ phía giảm, ngưỡng ${TO.lo.toFixed(2)}, PA ${(100 * tp4 / 2500).toFixed(1)} %, báo động giả phía giảm ${(100 * fp4 / (N4 - 2500)).toFixed(2)} %`);
const TN = C.nguong(new Float32Array(N4).map(() => gauss()), {cach: "kiO", w: W4, h: H4, o: 64}, "hai"); ok(TN.nO[0] < 3, "cảnh không thay đổi: không có ô hợp lệ, lùi về ngưỡng toàn cảnh");
const hh = []; for (let i = 0; i < 20000; i++) hh.push(gauss()); for (let i = 0; i < 5000; i++) hh.push(6 + 2.5 * gauss()); const S = Float64Array.from(hh); S.sort();
let tb = 0, eb = Infinity; for (let x = 0; x < 6; x += 0.001) { const e = Math.abs(0.8 * Math.exp(-x * x / 2) - 0.2 / 2.5 * Math.exp(-((x - 6) ** 2) / 12.5)); if (e < eb) { eb = e; tb = x; } }
const te = C.em2(S); ok(Math.abs(te - tb) < 0.4, `EM hai Gauss: ngưỡng ${te.toFixed(2)}, ngưỡng Bayes ${tb.toFixed(2)}`);
const RE = C.chay([new Float32Array(N4)], [V4], {phep: "hieu", w: W4, h: H4, nguong: {cach: "em"}, minPx: 4}); ok(RE.th.lo < -2 && RE.th.lo > -4.5, `phép hiệu với ngưỡng EM: ngưỡng dưới ${RE.th.lo.toFixed(2)}`);

// 5. lớp theo luật, từ – sang
const nd = Float32Array.from([0.7, 0.3, 0.1, -0.2, NaN, 0.6]), nw = Float32Array.from([-0.3, -0.2, -0.1, 0.4, NaN, NaN]);
ok(C.lopLuat(nd, nw).join() === "2,3,4,1,0,2", "lớp theo luật: thực vật dày, thưa, xây dựng – đất trống, nước, thiếu số liệu");
const TS = C.tuSang(Uint8Array.from([2, 2, 3, 1]), Uint8Array.from([4, 2, 4, 1]), Uint8Array.from([1, 0, 1, 255]), 4);
ok(TS.trong[2][4] === 1 && TS.trong[3][4] === 1 && TS.ngoai[2][2] === 1 && TS.ngoai[1][1] === 0, "ma trận từ – sang trong và ngoài mặt nạ, bỏ ô thiếu số liệu");

// 6. lệch đăng ký (tương quan pha)
const W6 = 200, H6 = 160, GW = W6 + 20, nen6 = new Float32Array(GW * (H6 + 20)).map(() => gauss());
for (let lap = 0; lap < 2; lap++) { const t = Float32Array.from(nen6); for (let y = 1; y < H6 + 19; y++) for (let x = 1; x < GW - 1; x++) { let s9 = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) s9 += t[(y + a) * GW + x + b]; nen6[y * GW + x] = s9 / 9; } }
const f = (x, y) => { x += 10; y += 10; const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, g = (i, j) => nen6[j * GW + i];   // kết cấu ngẫu nhiên trơn, nội suy song tuyến
  return (1 - fx) * (1 - fy) * g(x0, y0) + fx * (1 - fy) * g(x0 + 1, y0) + (1 - fx) * fy * g(x0, y0 + 1) + fx * fy * g(x0 + 1, y0 + 1); };
const A6 = new Float32Array(W6 * H6), B6 = new Float32Array(W6 * H6), B7 = new Float32Array(W6 * H6);
for (let y = 0; y < H6; y++) for (let x = 0; x < W6; x++) { A6[y * W6 + x] = f(x, y) + 0.02 * gauss(); B6[y * W6 + x] = f(x - 3, y + 2) + 0.02 * gauss(); B7[y * W6 + x] = f(x - 1.5, y) + 0.02 * gauss(); }
const P0 = C.lechDK(A6, A6, W6, H6), P1 = C.lechDK(A6, B6, W6, H6), P2 = C.lechDK(A6, B7, W6, H6);
ok(Math.abs(P0.dx) < 0.05 && Math.abs(P0.dy) < 0.05 && P0.n === 128, `cùng ảnh: lệch (${P0.dx.toFixed(2)}, ${P0.dy.toFixed(2)}), khung ${P0.n}`);
ok(Math.abs(P1.dx - 3) < 0.2 && Math.abs(P1.dy + 2) < 0.2, `ảnh sau dời (3; −2) điểm ảnh: đo được (${P1.dx.toFixed(2)}; ${P1.dy.toFixed(2)}), đỉnh ${P1.dinh.toFixed(2)}`);
ok(Math.abs(P2.dx - 1.5) < 0.35 && Math.abs(P2.dy) < 0.2, `dời nửa điểm ảnh (1,5; 0): đo được (${P2.dx.toFixed(2)}; ${P2.dy.toFixed(2)})`);
ok(C.lechDK(A6, B6, 12, 12) === null, "ảnh quá nhỏ: không tính");
xong();
