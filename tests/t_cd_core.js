// Bản 3.31: lõi phát hiện thay đổi cổ điển (cd_core.js) trên cảnh giả lập có đáp án biết trước. Chạy bằng node.
const {ok, xong} = require("./kiemtra");
const C = require("../cd_core.js");
let hat = 12345; const rnd = () => { hat = (hat * 1103515245 + 12345) % 2147483648; return hat / 2147483648; };
const gauss = () => { let u = 0, v = 0; while (!u) u = rnd(); while (!v) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const w = 200, h = 150, N = w * h;
// đáp án: khối giảm (x 20..59, y 20..59), khối tăng (x 120..169, y 70..119), 1 điểm lẻ thay đổi mạnh (đo bỏ mảng nhỏ)
const DA = new Uint8Array(N); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (x >= 20 && x < 60 && y >= 20 && y < 60) DA[i] = 1; else if (x >= 120 && x < 170 && y >= 70 && y < 120) DA[i] = 2; }
const cham = (L, ten) => { let tp = 0, fp = 0, fn = 0, sai = 0; for (let i = 0; i < N; i++) { const d = DA[i] ? 1 : 0, p = L[i] && L[i] !== 255 ? 1 : 0; if (d && p) { tp++; if (L[i] !== DA[i]) sai++; } else if (p) fp++; else if (d) fn++; }
  return {tp, fp, fn, sai, pa: tp / (tp + fn), ua: tp / Math.max(1, tp + fp), ten}; };
// ảnh nền: phản xạ ~0,2 có kết cấu, nhiễu nhỏ mỗi ngày
const nen = Float32Array.from({length: N}, (_, i) => 0.2 + 0.1 * Math.sin(i % w / 9) * Math.cos(Math.floor(i / w) / 7));
const A1 = Float32Array.from(nen, x => x + 0.01 * gauss()), B1 = Float32Array.from(nen, (x, i) => x + 0.01 * gauss() + (DA[i] === 1 ? -0.1 : DA[i] === 2 ? 0.1 : 0));
B1[5 * w + 190] = 0.9;                                     // điểm lẻ

// 1. thống kê, phân vị
let t = C.thongKe(A1); ok(t.n === N && Math.abs(t.tb - 0.2) < 0.01 && t.mad > 0 && t.p02 < t.tv && t.tv < t.p98, `thống kê: n ${t.n}, tb ${t.tb.toFixed(3)}, MAD bền ${t.mad.toFixed(4)}`);
ok(C.phanVi(Float64Array.from([1, 2, 3, 4, 5]), 0.5) === 3 && C.phanVi(Float64Array.from([0, 10]), 0.25) === 2.5, "phân vị nội suy");
// 2. bốn phép một biến
let v = C.motBien("hieu", A1, B1); ok(Math.abs(v[30 * w + 30] + 0.1) < 0.05 && Math.abs(v[90 * w + 140] - 0.1) < 0.05 && Math.abs(v[5 * w + 5]) < 0.05, "hiệu B − A: khối giảm ≈ −0,1, khối tăng ≈ +0,1, nền ≈ 0");
const a2 = Float32Array.from([0.2, 0.2, 0, -0.1, NaN]), b2 = Float32Array.from([0.4, 0.1, 0.2, 0.1, 0.3]);
const r = C.motBien("tiSo", a2, b2), lr = C.motBien("logTiSo", a2, b2), nd = C.motBien("hieuCH", a2, b2);
ok(Math.abs(r[0] - 2) < 1e-6 && Math.abs(r[1] - 0.5) < 1e-6 && isNaN(r[2]) && isNaN(r[3]) && isNaN(r[4]), "tỉ số: gấp đôi = 2, giảm nửa = 0,5 (bất đối xứng); mẫu ≤ 0 hoặc thiếu: không tính");
ok(Math.abs(lr[0] + lr[1]) < 1e-6 && Math.abs(lr[0] - Math.log(2)) < 1e-6, "log tỉ số đối xứng: ln 2 và −ln 2");
ok(Math.abs(nd[0] - Math.tanh(lr[0] / 2)) < 1e-6 && Math.abs(nd[1] - Math.tanh(lr[1] / 2)) < 1e-6 && Math.abs(nd[2] - 1) < 1e-6, "hiệu chuẩn hoá = tanh(log tỉ số / 2), trong [−1, 1]");
// 3. Otsu, Kittler – Illingworth trên hỗn hợp hai Gauss
const hh = []; for (let i = 0; i < 20000; i++) hh.push(gauss()); for (let i = 0; i < 5000; i++) hh.push(6 + 2.5 * gauss());
const S = Float64Array.from(hh); S.sort();
const to = C.otsu(S), tk = C.kittler(S);
// ngưỡng Bayes (sai số nhỏ nhất) của 0,8·N(0,1) + 0,2·N(6, 2,5²): tìm số
let tb = 0, eb = Infinity; for (let x = 0; x < 6; x += 0.001) { const f1 = 0.8 * Math.exp(-x * x / 2), f2 = 0.2 / 2.5 * Math.exp(-((x - 6) ** 2) / (2 * 6.25)); const e = Math.abs(f1 - f2); if (e < eb) { eb = e; tb = x; } }
ok(to > 1.5 && to < 5, `Otsu nằm giữa hai mốt: ${to.toFixed(2)}`);
ok(Math.abs(tk - tb) < 0.5, `Kittler – Illingworth gần ngưỡng Bayes (${tb.toFixed(2)}): ${tk.toFixed(2)}`);
ok(Math.abs(tk - tb) <= Math.abs(to - tb) + 0.05, `phương sai hai lớp lệch nhau: K–I sát ngưỡng Bayes hơn Otsu (lệch ${Math.abs(tk - tb).toFixed(2)} so với ${Math.abs(to - tb).toFixed(2)})`);
// 4. chạy trọn: hiệu + các cách ngưỡng
const chay = (phep, ng, them) => C.chay([A1], [B1], Object.assign({phep, w, h, nguong: ng, minPx: 4}, them || {}));
[["ks", {cach: "ks", k: 3}], ["otsu", {cach: "otsu"}], ["ki", {cach: "ki"}]].forEach(([ten, ng]) => {
  const R = chay("hieu", ng), c = cham(R.L);
  ok(c.pa > 0.95 && c.ua > 0.9 && c.sai === 0, `hiệu + ngưỡng ${ten}: PA ${(100 * c.pa).toFixed(1)} %, UA ${(100 * c.ua).toFixed(1)} %, nhầm chiều ${c.sai}; ngưỡng ${R.th.lo.toFixed(3)} / ${R.th.hi.toFixed(3)}`);
});
let R = chay("hieu", {cach: "pv", p: 6}), cv = cham(R.L);
ok(cv.pa < 0.95 && cv.ua > 0.99, `phân vị ép tỉ lệ: mỗi phía 6 % thì bỏ sót phần khối tăng (8,3 % diện tích): PA ${(100 * cv.pa).toFixed(1)} %`);
R = chay("hieu", {cach: "pv", p: 9}); cv = cham(R.L); ok(cv.pa > 0.99, `phân vị 9 %: đủ hai khối, PA ${(100 * cv.pa).toFixed(1)} %, UA ${(100 * cv.ua).toFixed(1)} % (báo động giả phần lớn bị lọc vì mảng nhỏ)`);
R = chay("hieu", {cach: "ks", k: 3}); ok(R.L[5 * w + 190] === 0 && R.L0[5 * w + 190] === 2, "điểm lẻ thay đổi mạnh bị bỏ vì nhỏ hơn diện tích tối thiểu");
ok(R.mang.length === 2 && R.mang.some(d => d.lop === 1 && d.n > 1500) && R.mang.some(d => d.lop === 2 && d.n > 2300), `còn đúng 2 mảng: ${R.mang.map(d => d.lop + ":" + d.n).join(", ")}`);
ok(R.dem.tat[1] > 1500 && R.dem.tat[2] > 2300 && R.dem.tong.n === N, "đếm điểm ảnh theo lớp");
R = chay("hieu", {cach: "otsu", doiXung: true}); ok(cham(R.L).pa > 0.95, "Otsu đối xứng quanh trung vị");
R = chay("hieu", {cach: "tay", lo: -0.05, hi: 0.05}); ok(cham(R.L).pa > 0.95 && R.th.lo === -0.05, "ngưỡng tự nhập");
R = chay("hieu", {cach: "ks", k: 2, ben: false}); ok(Math.abs(R.th.tam - C.thongKe(R.v).tb) < 1e-9, "thống kê không bền: tâm là trung bình");
// 5. lệch bức xạ toàn cảnh: hiệu thường báo động giả, hồi quy ảnh và chuẩn hoá PIF thì không
const B3 = Float32Array.from(B1, x => 0.03 + 1.25 * x);
R = C.chay([A1], [B3], {phep: "hieu", w, h, nguong: {cach: "pv", p: 6}, minPx: 4}); const cH = cham(R.L);
const RQ = C.chay([A1], [B3], {phep: "hoiQuy", w, h, nguong: {cach: "ks", k: 3}, minPx: 4}), cQ = cham(RQ.L);
const KD = C.khop(A1, B3, Uint8Array.from(DA, x => (x ? 0 : 1)));
ok(Math.abs(RQ.phu.hoiQuy.beta - KD.beta) < 0.02 && Math.abs(RQ.phu.hoiQuy.alpha - KD.alpha) < 0.005 && RQ.phu.hoiQuy.r2 > 0.85, `hồi quy (cắt dần) khớp như bình phương nhỏ nhất trên đúng các điểm không đổi (β ${KD.beta.toFixed(3)}): α ${RQ.phu.hoiQuy.alpha.toFixed(3)}, β ${RQ.phu.hoiQuy.beta.toFixed(3)}, R² ${RQ.phu.hoiQuy.r2.toFixed(3)}`);
ok(cQ.pa > 0.95 && cQ.ua > 0.9 && cQ.sai === 0, `hồi quy ảnh dò đúng hai khối dù lệch bức xạ: PA ${(100 * cQ.pa).toFixed(1)} %, UA ${(100 * cQ.ua).toFixed(1)} %`);
const RN = C.chay([A1], [B3], {phep: "hieu", w, h, chuanHoa: true, nguong: {cach: "ks", k: 3}, minPx: 4}), cN = cham(RN.L);
ok(cN.pa > 0.95 && cN.ua > 0.9 && Math.abs(RN.phu.chuanHoa.he[0].beta - 0.8) < 0.04, `chuẩn hoá PIF rồi lấy hiệu: PA ${(100 * cN.pa).toFixed(1)} %, UA ${(100 * cN.ua).toFixed(1)} %, β ${RN.phu.chuanHoa.he[0].beta.toFixed(3)} (≈ 1/1,25)`);
ok(cH.sai > 0 || cH.ua < cN.ua, `không chuẩn hoá: hiệu bị lệch (UA ${(100 * cH.ua).toFixed(1)} %, nhầm chiều ${cH.sai})`);
// 6. CVA hai biến (ΔNDVI, ΔNDBI): mất thực vật + tăng xây dựng = cung 3 (−, +)
const nv1 = Float32Array.from({length: N}, () => 0.6 + 0.02 * gauss()), nb1 = Float32Array.from({length: N}, () => -0.2 + 0.02 * gauss());
const nv2 = Float32Array.from(nv1, (x, i) => x + 0.02 * gauss() + (DA[i] === 2 ? -0.4 : DA[i] === 1 ? 0.2 : 0)), nb2 = Float32Array.from(nb1, (x, i) => x + 0.02 * gauss() + (DA[i] === 2 ? 0.4 : DA[i] === 1 ? 0.2 : 0));
const RC = C.chay([nv1, nb1], [nv2, nb2], {phep: "cva", w, h, nguong: {cach: "otsu"}, minPx: 4}), cC = cham(RC.L);
ok(RC.phia === "tren" && RC.kieu === "cung" && cC.pa > 0.95 && cC.ua > 0.9, `CVA: độ lớn một phía, PA ${(100 * cC.pa).toFixed(1)} %, UA ${(100 * cC.ua).toFixed(1)} %`);
ok(RC.L[90 * w + 140] === 3 && RC.L[30 * w + 30] === 4, "CVA hướng: khối đô thị hoá mã 3 (ΔNDVI −, ΔNDBI +), khối kia mã 4 (+, +)");
const g = RC.phu.cva.goc[90 * w + 140]; ok(g > 100 && g < 170, `góc thay đổi của khối đô thị hoá ≈ 135°: ${g.toFixed(0)}°`);
ok(Math.abs(RC.v[90 * w + 140] - Math.hypot(0.4, 0.4)) < 0.08, "độ lớn ≈ ‖(−0,4; 0,4)‖");
// 7. PCA đa thời gian: cảnh có thay đổi chiếm ít diện tích (1,5 %), như thường gặp; cảnh ở trên (13,6 % thay đổi) cho thấy giới hạn
const DA2 = new Uint8Array(N); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (x >= 30 && x < 45 && y >= 30 && y < 45) DA2[i] = 1; else if (x >= 140 && x < 155 && y >= 80 && y < 95) DA2[i] = 2; }
const A5 = Float32Array.from(nen, x => x + 0.01 * gauss()), B5 = Float32Array.from(nen, (x, i) => x + 0.01 * gauss() + (DA2[i] === 1 ? -0.1 : DA2[i] === 2 ? 0.1 : 0));
const cham2 = L => { let tp = 0, fp = 0, fn = 0, sai = 0; for (let i = 0; i < N; i++) { const d = DA2[i] ? 1 : 0, p = L[i] && L[i] !== 255 ? 1 : 0; if (d && p) { tp++; if (L[i] !== DA2[i]) sai++; } else if (p) fp++; else if (d) fn++; } return {pa: tp / (tp + fn), ua: tp / Math.max(1, tp + fp), sai}; };
const RP = C.chay([A5], [B5], {phep: "pca", w, h, nguong: {cach: "ks", k: 3}, minPx: 4}), cP = cham2(RP.L);
ok(RP.phu.pca.chuan && RP.phu.pca.chon === 1 && RP.phu.pca.sc[1] > 0.95 && RP.phu.pca.sc[0] < 0.1, `một băng hai ngày (ma trận tương quan): PC1 không đổi (tương phản ${RP.phu.pca.sc[0].toFixed(2)}), chọn PC2 (tương phản ${RP.phu.pca.sc[1].toFixed(2)})`);
ok(cP.pa > 0.95 && cP.ua > 0.9 && cP.sai === 0, `PCA: PA ${(100 * cP.pa).toFixed(1)} %, UA ${(100 * cP.ua).toFixed(1)} %, dấu xoay đúng (tăng = dương, nhầm chiều ${cP.sai})`);
const RPv = C.chay([A5], [B5], {phep: "pca", w, h, pcaChuan: false, nguong: {cach: "ks", k: 3}, minPx: 4}), cPv = cham2(RPv.L);
ok(!RPv.phu.pca.chuan && cPv.pa > 0.9, `PCA ma trận hiệp phương sai: PA ${(100 * cPv.pa).toFixed(1)} %`);
const RPx = C.chay([A1], [B1], {phep: "pca", w, h, nguong: {cach: "ks", k: 3}, minPx: 4}), cPx = cham(RPx.L), cHx = cham(C.chay([A1], [B1], {phep: "hieu", w, h, nguong: {cach: "ks", k: 3}, minPx: 4}).L);
ok(cPx.pa < cHx.pa, `thay đổi chiếm 13,6 % cảnh: phương sai ngày sau tăng, kết cấu nền lọt vào thành phần thay đổi (PCA PA ${(100 * cPx.pa).toFixed(1)} % so với hiệu ${(100 * cHx.pa).toFixed(1)} %)`);
const RP2 = C.chay([nv1, nb1], [nv2, nb2], {phep: "pca", w, h, nguong: {cach: "otsu"}, minPx: 4});
ok(RP2.phu.pca.W.length === 4 && Math.abs(RP2.phu.pca.phan.reduce((s, x) => s + x, 0) - 1) < 1e-6 && RP2.phu.pca.chuan && RP2.phu.pca.sc[RP2.phu.pca.chon] >= 0.6, "PCA hai biến: 4 thành phần, tỉ lệ phương sai cộng lại 1, thành phần chọn có độ tương phản ≥ 0,6");
const E = C.jacobi([[4, 1, 0], [1, 3, 0], [0, 0, 1]]), l1 = (7 + Math.sqrt(5)) / 2;
ok(Math.abs(E.lam[0] - l1) < 1e-9 && Math.abs(E.lam[2] - 1) < 1e-9, `Jacobi: trị riêng ${E.lam.map(x => x.toFixed(4)).join(", ")}`);
// 8. hình thái học
const m = new Uint8Array(100); for (let y = 2; y < 8; y++) for (let x = 2; x < 8; x++) m[y * 10 + x] = 1; m[0] = 1; m[5 * 10 + 5] = 0;
const mm = C.mo(m, 10, 10, 1), dd = C.dong(m, 10, 10, 1);
ok(mm[0] === 0 && mm[3 * 10 + 3] === 1, "mở: xoá điểm lẻ, giữ khối");
ok(dd[5 * 10 + 5] === 1, "đóng: lấp lỗ một điểm ảnh");
const M2 = C.hauXuLy(Uint8Array.from(m, (x, i) => (i === 99 ? 255 : x)), 10, 10, {mo: 1, minPx: 2}); ok(M2.L[99] === 255 && M2.L[0] === 0 && M2.ds.length === 1, "hậu xử lý giữ ô thiếu số liệu");
// 9. thiếu số liệu
const A4 = Float32Array.from(A1), B4 = Float32Array.from(B1); for (let i = 0; i < 300; i++) A4[i] = NaN;
R = C.chay([A4], [B4], {phep: "hieu", w, h, nguong: {cach: "otsu"}, minPx: 4}); ok(R.L[10] === 255 && R.dem.tat[255] === 300 && R.dem.tong.n === N - 300, "điểm ảnh thiếu: mã 255, không tính vào tỉ lệ");
// 10. đếm trong / ngoài vùng
const mat = Uint8Array.from(DA, x => (x === 2 ? 1 : 0)); R = chay("hieu", {cach: "ks", k: 3}, {mat}); ok(R.dem.tongTrong.ti > 0.95 && R.dem.tongNgoai.ti < 0.07, `tỉ lệ thay đổi trong vùng ${(100 * R.dem.tongTrong.ti).toFixed(1)} %, ngoài vùng ${(100 * R.dem.tongNgoai.ti).toFixed(1)} %`);
// 11. thay đổi chiếm quá nửa cảnh: trung vị rơi vào phần đã đổi; tâm = 0 thì đúng
const DA3 = Uint8Array.from({length: N}, (_, i) => (i % w < 140 ? 1 : 0)), A6 = Float32Array.from(nen, x => x + 0.01 * gauss()), B6 = Float32Array.from(nen, (x, i) => x + 0.01 * gauss() - (DA3[i] ? 0.1 : 0));
const tl = (L, d) => { let a = 0, n = 0; for (let i = 0; i < N; i++) if (DA3[i] === d) { n++; if (L[i] === 1) a++; } return a / n; };
const R6 = C.chay([A6], [B6], {phep: "hieu", w, h, nguong: {cach: "ki"}, minPx: 4}), R7 = C.chay([A6], [B6], {phep: "hieu", w, h, nguong: {cach: "ki", tamLT: true}, minPx: 4});
ok(tl(R6.L, 1) < 0.5 && tl(R7.L, 1) > 0.95 && tl(R7.L, 0) < 0.05 && R7.th.tam === 0, `70 % cảnh giảm: tâm trung vị chỉ nhận ${(100 * tl(R6.L, 1)).toFixed(0)} %; tâm = 0 nhận ${(100 * tl(R7.L, 1)).toFixed(1)} %, báo động giả ${(100 * tl(R7.L, 0)).toFixed(1)} %`);
const R8 = C.chay([Float32Array.from(A6, x => x + 1)], [Float32Array.from(B6, x => x + 1)], {phep: "tiSo", w, h, nguong: {cach: "ki", tamLT: true}, minPx: 4}); ok(R8.th.tam === 1, "tỉ số: tâm = 1");
// 12. màu
const rb = C.rgbaBien(Float32Array.from([-1, 0, 1, NaN]), 1, "hai", 0); ok(rb[0] > rb[2] && rb[8] < rb[10] && rb[4] === 247 && rb[15] === 0, "thang phân kì: đỏ – trắng – xanh, thiếu số liệu trong suốt");
const rl = C.rgbaLop(Uint8Array.from([0, 1, 2, 255]), "hai"); ok(rl[3] === 0 && rl[4] === 217 && rl[10] === 239 && rl[15] === 0, "màu lớp: giảm đỏ, tăng xanh");
ok(C.mauLop(3, "cung").join() === C.MAU_CUNG[3].join() && C.mauLop(5, "mot")[0] === 217, "màu cung CVA");
xong();
