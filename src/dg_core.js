/* =============================== BẢN 3.32: LÕI ĐÁNH GIÁ (dg_core.js) =============================== */
/* ① Đánh giá độ chính xác và ước lượng diện tích theo Olofsson et al. (2013, 2014): lấy mẫu ngẫu nhiên phân tầng theo lớp của bản đồ, ma trận
     sai số theo tỉ lệ diện tích p̂_ij = W_i·n_ij / n_i., độ chính xác toàn bộ, người dùng, người sản xuất kèm sai số chuẩn, diện tích hiệu
     chỉnh Â_j = A·Σ_i p̂_ij và khoảng tin cậy 95 %; cỡ mẫu n = (Σ W_i·S_i / S(Ô))², S_i = √(U_i(1 − U_i)) (Olofsson 2014, công thức 13).
   ② Kiểm định chéo: chia gập ngẫu nhiên phân tầng theo nhãn, chia gập theo khối không gian (cả khối vào cùng một gập), ma trận nhầm lẫn,
     độ chính xác toàn bộ, kappa, độ chính xác, độ nhạy, F1 từng lớp, F1 vĩ mô.
   ③ Chọn điểm cần gán tiếp: các điểm ảnh bất định nhất (cách nhau tối thiểu) trộn một phần điểm ngẫu nhiên.
   Không phụ thuộc DOM, chạy được trong node. */
const DG = (function () {
  const huu = x => x === x && x !== Infinity && x !== -Infinity;
  function rng(seed) { let a = (seed >>> 0) || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  /* ---------------- ① Olofsson ---------------- */
  function coMau(W, U, S0) {                               // cỡ mẫu tổng để sai số chuẩn của độ chính xác toàn bộ ≈ S0
    let s = 0; for (let i = 0; i < W.length; i++) s += W[i] * Math.sqrt(Math.max(0, U[i] * (1 - U[i]))); return Math.ceil((s / Math.max(1e-9, S0)) ** 2);
  }
  /* phân bổ: mỗi tầng thay đổi nDoi điểm (không quá số điểm ảnh của tầng), tầng không đổi phần còn lại, ít nhất nOn */
  function phanBo(NI, laDoi, n, nDoi, nOn) {
    const out = NI.map((N_, i) => (laDoi[i] ? Math.min(N_, nDoi) : 0)); const da = out.reduce((s, x) => s + x, 0);
    const iOn = NI.map((_, i) => i).filter(i => !laDoi[i]), tongOn = iOn.reduce((s, i) => s + NI[i], 0), con = Math.max(nOn || 0, (n || 0) - da);
    iOn.forEach(i => { out[i] = Math.min(NI[i], Math.max(iOn.length > 1 ? 1 : 0, Math.round(con * NI[i] / Math.max(1, tongOn)))); });
    return out;
  }
  /* lấy mẫu ngẫu nhiên phân tầng trên lưới mã lớp L (bỏ mã trong boQua): nI[c] điểm cho mã c; kc: khoảng cách tối thiểu (điểm ảnh) */
  function layMau(L, w, h, nI, seed, kc, boQua) {
    const r = rng(seed || 7), out = [], bq = new Set(boQua || [255]), ds = new Map();
    for (let i = 0; i < L.length; i++) { const c = L[i]; if (bq.has(c) || !(nI[c] > 0)) continue; if (!ds.has(c)) ds.set(c, []); ds.get(c).push(i); }
    const o = Math.max(0, kc || 0), luoi = new Map(), cell = Math.max(1, o), key = (x, y) => Math.floor(x / cell) + "," + Math.floor(y / cell);
    const gan = (x, y) => { if (!o) return false; const cx = Math.floor(x / cell), cy = Math.floor(y / cell);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const q = luoi.get((cx + a) + "," + (cy + b)); if (q) for (const [px, py] of q) if ((px - x) ** 2 + (py - y) ** 2 < o * o) return true; } return false; };
    [...ds.keys()].sort((a, b) => a - b).forEach(c => {
      const a = ds.get(c), can = Math.min(nI[c], a.length); let lay = 0;
      for (let k = 0; k < a.length && lay < can; k++) { const j = k + Math.floor(r() * (a.length - k)); const t = a[k]; a[k] = a[j]; a[j] = t;
        const i = a[k], x = i % w, y = (i - x) / w; if (gan(x, y)) continue;
        if (o) { const kk = key(x, y); if (!luoi.has(kk)) luoi.set(kk, []); luoi.get(kk).push([x, y]); }
        out.push({i, tang: c}); lay++; }
    });
    return out;
  }
  /* lop: mã các lớp (tầng bản đồ = lớp tham chiếu cùng tập mã); NI[k]: số điểm ảnh bản đồ lớp lop[k]; mau: [{tang, tc}] (tc = mã tham chiếu,
     null = chưa gán / không rõ); A: tổng diện tích (ha). Trả các ước lượng kèm sai số chuẩn (SE) và nửa khoảng tin cậy 95 % (ci = 1,96·SE) */
  function olofsson(lop, NI, mau, A) {
    const K = lop.length, idx = new Map(lop.map((c, k) => [c, k])), n = Array.from({length: K}, () => new Float64Array(K));
    mau.forEach(m => { const i = idx.get(m.tang), j = idx.get(m.tc); if (i != null && j != null) n[i][j]++; });
    const ni = n.map(r => r.reduce((s, x) => s + x, 0)), Nt = NI.reduce((s, x) => s + x, 0), W = NI.map(x => x / Math.max(1, Nt));
    const p = n.map((r, i) => Array.from(r, x => (ni[i] ? W[i] * x / ni[i] : 0))), pc = lop.map((_, j) => p.reduce((s, r) => s + r[j], 0)), pr = p.map(r => r.reduce((s, x) => s + x, 0));
    const z = 1.96, se2 = (i, j) => (ni[i] > 1 ? W[i] * W[i] * (n[i][j] / ni[i]) * (1 - n[i][j] / ni[i]) / (ni[i] - 1) : NaN);
    const oa = pc.reduce((s, _, k) => s + p[k][k], 0);
    let vOA = 0; for (let i = 0; i < K; i++) { const U = ni[i] ? n[i][i] / ni[i] : NaN; vOA += ni[i] > 1 ? W[i] * W[i] * U * (1 - U) / (ni[i] - 1) : 0; }
    const ua = lop.map((_, i) => (ni[i] ? n[i][i] / ni[i] : NaN)), uaSE = ua.map((U, i) => (ni[i] > 1 ? Math.sqrt(U * (1 - U) / (ni[i] - 1)) : NaN));
    const Nh = lop.map((_, j) => NI.reduce((s, Ni, i) => s + (ni[i] ? Ni * n[i][j] / ni[i] : 0), 0));      // số điểm ảnh ước lượng của lớp tham chiếu j
    const pa = lop.map((_, j) => (pc[j] > 0 ? p[j][j] / pc[j] : NaN));
    const paSE = lop.map((_, j) => { if (!(Nh[j] > 0) || !(ni[j] > 1)) return NaN; const P = pa[j], U = ua[j];
      let t = NI[j] * NI[j] * (1 - P) * (1 - P) * U * (1 - U) / (ni[j] - 1);
      for (let i = 0; i < K; i++) if (i !== j && ni[i] > 1) t += P * P * NI[i] * NI[i] * (n[i][j] / ni[i]) * (1 - n[i][j] / ni[i]) / (ni[i] - 1);
      return Math.sqrt(t) / Nh[j]; });
    const pcSE = lop.map((_, j) => { let t = 0; for (let i = 0; i < K; i++) { const v = se2(i, j); if (huu(v)) t += v; } return Math.sqrt(t); });
    return {lop, n, ni, W, p, pc, pr, oa, oaSE: Math.sqrt(vOA), oaCI: z * Math.sqrt(vOA), ua, uaSE, uaCI: uaSE.map(x => z * x), pa, paSE, paCI: paSE.map(x => z * x),
      dt: pc.map(x => x * A), dtSE: pcSE.map(x => x * A), dtCI: pcSE.map(x => z * x * A), dtBD: W.map(x => x * A), nMau: ni.reduce((s, x) => s + x, 0)};
  }

  /* ---------------- ② kiểm định chéo ---------------- */
  function khoi(xy, B) {                                   // xy: [[x, y] mét]; B: cạnh khối (mét) -> Int32Array mã khối
    const m = new Map(), out = new Int32Array(xy.length);
    xy.forEach(([x, y], i) => { const k = Math.floor(x / B) + "," + Math.floor(y / B); if (!m.has(k)) m.set(k, m.size); out[i] = m.get(k); });
    return out;
  }
  function chiaKhoi(blk, k, seed) {                        // trộn các khối rồi lần lượt đưa vào gập đang ít mẫu nhất
    const r = rng(seed || 11), dem = new Map(); blk.forEach(b => dem.set(b, (dem.get(b) || 0) + 1));
    const ds = [...dem.keys()]; for (let i = ds.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [ds[i], ds[j]] = [ds[j], ds[i]]; }
    ds.sort((a, b) => dem.get(b) - dem.get(a));
    const tong = new Float64Array(k), gap = new Map(); ds.forEach(b => { let f = 0; for (let q = 1; q < k; q++) if (tong[q] < tong[f]) f = q; gap.set(b, f); tong[f] += dem.get(b); });
    return Int8Array.from(blk, b => gap.get(b));
  }
  function chiaNgauNhien(lab, k, seed) {                   // phân tầng theo nhãn
    const r = rng(seed || 13), out = new Int8Array(lab.length), theo = new Map();
    lab.forEach((c, i) => { if (!theo.has(c)) theo.set(c, []); theo.get(c).push(i); });
    let lech = 0; theo.forEach(a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } a.forEach((q, t) => { out[q] = (t + lech) % k; }); lech += a.length; });
    return out;
  }
  function chiSo(M) {                                      // M[nhãn][dự đoán]
    const K = M.length; let n = 0, d = 0; const rs = new Float64Array(K), cs = new Float64Array(K);
    for (let i = 0; i < K; i++) for (let j = 0; j < K; j++) { n += M[i][j]; rs[i] += M[i][j]; cs[j] += M[i][j]; if (i === j) d += M[i][j]; }
    const oa = n ? d / n : NaN; let pe = 0; for (let i = 0; i < K; i++) pe += rs[i] * cs[i]; pe = n ? pe / (n * n) : 0;
    const P = cs.map((c, k) => (c ? M[k][k] / c : NaN)), R = rs.map((r, k) => (r ? M[k][k] / r : NaN)), F = P.map((p, k) => (huu(p) && huu(R[k]) && p + R[k] > 0 ? 2 * p * R[k] / (p + R[k]) : huu(R[k]) ? 0 : NaN));
    const fo = F.filter((f, k) => rs[k] > 0 && huu(f)), mf = fo.length ? fo.reduce((s, x) => s + x, 0) / fo.length : NaN;
    return {n, oa, kappa: pe < 1 ? (oa - pe) / (1 - pe) : NaN, P, R, F, macroF1: mf};
  }
  /* kiểm định chéo chung: du(train[], test[]) -> nhãn dự đoán của test; gap[i]: số gập của mẫu i */
  function kiemDinh(lab, K, gap, du) {
    const M = Array.from({length: K}, () => new Float64Array(K)), nG = Math.max(...gap) + 1, pred = new Int16Array(lab.length).fill(-1);
    for (let f = 0; f < nG; f++) { const tr = [], te = []; for (let i = 0; i < lab.length; i++) (gap[i] === f ? te : tr).push(i); if (!tr.length || !te.length) continue;
      const p = du(tr, te); te.forEach((i, t) => { if (p[t] >= 0) { pred[i] = p[t]; M[lab[i]][p[t]]++; } }); }
    return {M, pred, cs: chiSo(M)};
  }

  /* ---------------- ③ chọn điểm cần gán ---------------- */
  /* u: độ bất định (lớn = bất định, NaN = bỏ); n: tổng số điểm; tiNN: phần điểm ngẫu nhiên (0..1); kc: cách nhau tối thiểu (điểm ảnh) */
  function chonBatDinh(u, w, h, n, tiNN, kc, seed) {
    const r = rng(seed || 17), nNN = Math.round(n * Math.max(0, Math.min(1, tiNN || 0))), nBD = n - nNN, ok = [];
    for (let i = 0; i < u.length; i++) if (huu(u[i])) ok.push(i);
    const o = Math.max(0, kc || 0), luoi = new Map(), cell = Math.max(1, o), out = [];
    const gan = (x, y) => { if (!o) return false; const cx = Math.floor(x / cell), cy = Math.floor(y / cell);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const q = luoi.get((cx + a) + "," + (cy + b)); if (q) for (const [px, py] of q) if ((px - x) ** 2 + (py - y) ** 2 < o * o) return true; } return false; };
    const them = (i, loai) => { const x = i % w, y = (i - x) / w; if (gan(x, y)) return false; if (o) { const k = Math.floor(x / cell) + "," + Math.floor(y / cell); if (!luoi.has(k)) luoi.set(k, []); luoi.get(k).push([x, y]); } out.push({i, loai, u: u[i]}); return true; };
    const xep = ok.slice().sort((a, b) => u[b] - u[a] || a - b); let k = 0;
    for (let t = 0; t < xep.length && k < nBD; t++) if (them(xep[t], "bd")) k++;
    const dung = new Set(out.map(q => q.i)); let m = 0;
    for (let t = ok.length - 1; t >= 0 && m < nNN; t--) { const j = Math.floor(r() * (t + 1)); [ok[t], ok[j]] = [ok[j], ok[t]]; if (dung.has(ok[t])) continue; if (them(ok[t], "nn")) m++; }
    return out;
  }
  return {rng, coMau, phanBo, layMau, olofsson, khoi, chiaKhoi, chiaNgauNhien, chiSo, kiemDinh, chonBatDinh};
})();
if (typeof module !== "undefined" && module.exports) module.exports = DG;
