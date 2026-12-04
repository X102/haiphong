/* =============================== BẢN 3.31: LÕI PHÁT HIỆN THAY ĐỔI CỔ ĐIỂN (cd_core.js) =============================== */
/* Các phép đại số ảnh hai thời điểm (A: trước, B: sau; mỗi biến là một Float32Array cùng lưới, NaN = thiếu số liệu):
   ① một biến: hiệu B − A, tỉ số B / A, log tỉ số ln(B / A), hiệu chuẩn hoá (B − A) / (B + A); hiệu chỉ số (dNDVI, dNBR…) là phép hiệu
     trên chỉ số; ② hồi quy ảnh: B ≈ α + βA khớp trên điểm ảnh không đổi (cắt dần |e| > 2σ), biến thay đổi là phần dư;
   ③ phân tích vectơ thay đổi (CVA): độ lớn ‖B − A‖ và hướng (góc khi hai biến, mã cung 2ⁿ theo dấu từng biến khi n ≤ 3);
   ④ PCA đa thời gian trên chồng [A, B] (mặc định ma trận tương quan; tuỳ chọn hiệp phương sai), tự chọn thành phần thay đổi theo độ tương phản hệ số
     giữa hai ngày; ⑤ chuẩn hoá bức xạ tương đối B → A theo vùng giả bất biến (PIF), khớp từng biến.
   Ngưỡng: trung bình ± kσ (hoặc trung vị ± k·1,4826·MAD), Otsu, Kittler–Illingworth (sai số nhỏ nhất), phân vị, tự nhập; hai phía (giảm,
   tăng: tách riêng từng phía hoặc đối xứng) hoặc một phía (độ lớn). Hậu xử lý: mở, đóng hình thái (phần tử vuông), bỏ mảng nhỏ hơn diện
   tích tối thiểu (liên thông 8). Không phụ thuộc DOM: chạy được trong node để kiểm thử. */
const CDC = (function () {
  const huu = x => x === x && x !== Infinity && x !== -Infinity;
  const PHEP1 = ["hieu", "tiSo", "logTiSo", "hieuCH"];
  const PHEP = PHEP1.concat(["hoiQuy", "cva", "pca"]);

  /* ---------------- thống kê ---------------- */
  function mau(v, maxN, mat) {                            // mẫu đều các giá trị hữu hạn (đã sắp xếp), tối đa maxN
    const N = v.length; let n = 0; for (let i = 0; i < N; i++) if (huu(v[i]) && (!mat || mat[i])) n++;
    const buoc = Math.max(1, Math.floor(n / (maxN || 200000))), out = new Float64Array(Math.ceil(n / buoc)); let k = 0, c = 0;
    for (let i = 0; i < N; i++) { const x = v[i]; if (!huu(x) || (mat && !mat[i])) continue; if (c++ % buoc === 0 && k < out.length) out[k++] = x; }
    const s = out.subarray(0, k); s.sort(); return s;
  }
  function phanVi(s, p) { if (!s.length) return NaN; const r = Math.max(0, Math.min(1, p)) * (s.length - 1), a = Math.floor(r), b = Math.min(s.length - 1, a + 1); return s[a] + (s[b] - s[a]) * (r - a); }
  function thongKe(v, mat) {
    let n = 0, t = 0, t2 = 0, lo = Infinity, hi = -Infinity; const N = v.length;
    for (let i = 0; i < N; i++) { const x = v[i]; if (!huu(x) || (mat && !mat[i])) continue; n++; t += x; t2 += x * x; if (x < lo) lo = x; if (x > hi) hi = x; }
    if (!n) return {n: 0, tb: NaN, dl: NaN, tv: NaN, mad: NaN, min: NaN, max: NaN};
    const tb = t / n, dl = Math.sqrt(Math.max(0, t2 / n - tb * tb)), s = mau(v, 200000, mat), tv = phanVi(s, 0.5);
    const d = Float64Array.from(s, x => Math.abs(x - tv)); d.sort();
    return {n, tb, dl, tv, mad: 1.4826 * phanVi(d, 0.5), min: lo, max: hi, p02: phanVi(s, 0.02), p98: phanVi(s, 0.98)};
  }
  function hist(v, lo, hi, bins, mat) {                    // -> Float64Array số điểm ảnh từng ô
    const B = bins || 64, h = new Float64Array(B), w = (hi - lo) / B; if (!(w > 0)) return h;
    for (let i = 0; i < v.length; i++) { const x = v[i]; if (!huu(x) || (mat && !mat[i])) continue; const k = Math.floor((x - lo) / w); if (k >= 0 && k < B) h[k]++; else if (x === hi) h[B - 1]++; }
    return h;
  }
  /* Otsu: ngưỡng cực đại phương sai giữa hai lớp σ²_B(k) = [m_G·P₁(k) − m(k)]² / [P₁(k)(1 − P₁(k))] trên biểu đồ 256 ô */
  function otsu(s) {
    if (s.length < 2) return NaN; const lo = s[0], hi = s[s.length - 1]; if (!(hi > lo)) return lo;
    const B = 256, h = new Float64Array(B), w = (hi - lo) / B; for (let i = 0; i < s.length; i++) h[Math.min(B - 1, Math.floor((s[i] - lo) / w))]++;
    let mG = 0; for (let k = 0; k < B; k++) mG += k * h[k]; mG /= s.length;
    let P = 0, m = 0, tot = -1, kt = 0;
    for (let k = 0; k < B - 1; k++) { P += h[k] / s.length; m += k * h[k] / s.length; if (P <= 0 || P >= 1) continue; const sb = (mG * P - m) ** 2 / (P * (1 - P)); if (sb > tot) { tot = sb; kt = k; } }
    return lo + (kt + 1) * w;
  }
  /* Kittler – Illingworth (sai số nhỏ nhất, hai phân bố Gauss): J(t) = 1 + 2[P₁ ln σ₁ + P₂ ln σ₂] − 2[P₁ ln P₁ + P₂ ln P₂]; t trong khoảng
     phân vị 0,5–99,5 % để tránh nghiệm biên */
  function kittler(s) {
    if (s.length < 4) return NaN; const lo = s[0], hi = s[s.length - 1]; if (!(hi > lo)) return lo;
    const B = 256, h = new Float64Array(B), w = (hi - lo) / B, n = s.length; for (let i = 0; i < n; i++) h[Math.min(B - 1, Math.floor((s[i] - lo) / w))]++;
    const c = new Float64Array(B), c1 = new Float64Array(B), c2 = new Float64Array(B); let a = 0, b = 0, e = 0;
    for (let k = 0; k < B; k++) { const x = lo + (k + 0.5) * w; a += h[k]; b += h[k] * x; e += h[k] * x * x; c[k] = a; c1[k] = b; c2[k] = e; }
    let best = Infinity, kt = -1;
    for (let k = 0; k < B - 1; k++) {
      const n1 = c[k], n2 = n - n1; if (n1 < 0.005 * n || n2 < 0.005 * n) continue;
      const m1 = c1[k] / n1, m2 = (c1[B - 1] - c1[k]) / n2, v1 = c2[k] / n1 - m1 * m1, v2 = (c2[B - 1] - c2[k]) / n2 - m2 * m2;
      const s1 = Math.sqrt(Math.max(v1, (w * w) / 12)), s2 = Math.sqrt(Math.max(v2, (w * w) / 12)), P1 = n1 / n, P2 = n2 / n;
      const J = 1 + 2 * (P1 * Math.log(s1) + P2 * Math.log(s2)) - 2 * (P1 * Math.log(P1) + P2 * Math.log(P2));
      if (J < best) { best = J; kt = k; }
    }
    return kt < 0 ? otsu(s) : lo + (kt + 1) * w;
  }

  /* ---------------- phép đại số ảnh ---------------- */
  function motBien(phep, a, b) {
    const N = a.length, v = new Float32Array(N).fill(NaN);
    for (let i = 0; i < N; i++) { const x = a[i], y = b[i]; if (!huu(x) || !huu(y)) continue;
      if (phep === "hieu") v[i] = y - x;
      else if (phep === "tiSo") { if (x > 0 && y >= 0) v[i] = y / x; }
      else if (phep === "logTiSo") { if (x > 0 && y > 0) v[i] = Math.log(y / x); }
      else if (phep === "hieuCH") { const s = x + y; if (x >= 0 && y >= 0 && s > 0) v[i] = (y - x) / s; }
    }
    return v;
  }
  function khop(a, b, chon) {                              // b ≈ α + βa (bình phương nhỏ nhất) trên các điểm ảnh chon[i] (hoặc mọi điểm hữu hạn)
    let n = 0, sx = 0, sy = 0, sxx = 0, sxy = 0, syy = 0;
    for (let i = 0; i < a.length; i++) { if (chon && !chon[i]) continue; const x = a[i], y = b[i]; if (!huu(x) || !huu(y)) continue; n++; sx += x; sy += y; sxx += x * x; sxy += x * y; syy += y * y; }
    if (n < 3) return {alpha: 0, beta: 1, r2: NaN, n};
    const vx = sxx - sx * sx / n, vy = syy - sy * sy / n, cxy = sxy - sx * sy / n, beta = vx > 0 ? cxy / vx : 1, alpha = (sy - beta * sx) / n;
    return {alpha, beta, r2: vx > 0 && vy > 0 ? (cxy * cxy) / (vx * vy) : NaN, n};
  }
  function hoiQuy(a, b, o) {                               // phần dư e = B − (α + βA), khớp lặp trên điểm ảnh không đổi
    const N = a.length, kc = (o && o.kCat) || 2, vong = (o && o.vong) || 3, chon = new Uint8Array(N).fill(1); let f = khop(a, b, null);
    for (let r = 0; r < vong; r++) {
      let n = 0, t2 = 0; for (let i = 0; i < N; i++) { const e = b[i] - (f.alpha + f.beta * a[i]); if (huu(e)) { n++; t2 += e * e; } }
      const sd = Math.sqrt(t2 / Math.max(1, n)); if (!(sd > 0)) break;
      for (let i = 0; i < N; i++) { const e = b[i] - (f.alpha + f.beta * a[i]); chon[i] = huu(e) && Math.abs(e) <= kc * sd ? 1 : 0; }
      f = khop(a, b, chon);
    }
    const v = new Float32Array(N); let nD = 0; for (let i = 0; i < N; i++) { v[i] = b[i] - (f.alpha + f.beta * a[i]); if (chon[i]) nD++; }
    return {v, alpha: f.alpha, beta: f.beta, r2: f.r2, n: f.n, nDung: nD};
  }
  function tls(a, b, chon) {                               // b ≈ α + βa theo hồi quy trực giao (tổng bình phương nhỏ nhất), đối xứng hai ngày
    let n = 0, sx = 0, sy = 0; for (let i = 0; i < a.length; i++) { if (chon && !chon[i]) continue; const x = a[i], y = b[i]; if (!huu(x) || !huu(y)) continue; n++; sx += x; sy += y; }
    if (n < 3) return {alpha: 0, beta: 1, r2: NaN, n}; const mx = sx / n, my = sy / n; let xx = 0, yy = 0, xy = 0;
    for (let i = 0; i < a.length; i++) { if (chon && !chon[i]) continue; const x = a[i] - mx, y = b[i] - my; if (!huu(x) || !huu(y)) continue; xx += x * x; yy += y * y; xy += x * y; }
    const beta = Math.abs(xy) > 1e-300 ? (yy - xx + Math.sqrt((yy - xx) ** 2 + 4 * xy * xy)) / (2 * xy) : (yy >= xx ? 1 : 1);
    return {alpha: my - beta * mx, beta, r2: xx > 0 && yy > 0 ? (xy * xy) / (xx * yy) : NaN, n};
  }
  /* chuẩn hoá bức xạ tương đối B → A, từng biến: đường A = α + βB theo trục chính rút gọn (β = s_A / s_B, đối xứng hai ngày) khớp lặp có
     trọng số Tukey (c = 4,685·MAD phần dư): điểm ảnh thay đổi nằm xa đường nên trọng số về 0, điểm ảnh không đổi giữ trọng số gần 1 trên cả
     dải giá trị. Không chọn cứng vùng bất biến từ đầu, vì chọn theo độ lệch chuẩn hoá sẽ tự giữ lại thang ban đầu (thiên lệch chọn mẫu).
     PIF = điểm ảnh có trọng số ≥ 0,5 ở mọi biến */
  function rma(a, b, wt) {                                 // b ≈ α + βa, trục chính rút gọn có trọng số
    let n = 0, sw = 0, sx = 0, sy = 0; for (let i = 0; i < a.length; i++) { const w = wt ? wt[i] : 1, x = a[i], y = b[i]; if (!(w > 0) || !huu(x) || !huu(y)) continue; n++; sw += w; sx += w * x; sy += w * y; }
    if (n < 3 || !(sw > 0)) return {alpha: 0, beta: 1, r2: NaN, n}; const mx = sx / sw, my = sy / sw; let xx = 0, yy = 0, xy = 0;
    for (let i = 0; i < a.length; i++) { const w = wt ? wt[i] : 1, x = a[i] - mx, y = b[i] - my; if (!(w > 0) || !huu(x) || !huu(y)) continue; xx += w * x * x; yy += w * y * y; xy += w * x * y; }
    const beta = xx > 0 ? (xy < 0 ? -1 : 1) * Math.sqrt(yy / xx) : 1;
    return {alpha: my - beta * mx, beta, r2: xx > 0 && yy > 0 ? (xy * xy) / (xx * yy) : NaN, n};
  }
  function chuanHoa(A, B, o) {
    const n = A.length, N = A[0].length, vong = (o && o.vong) || 10, c = (o && o.c) || 4.685, pif = new Uint8Array(N).fill(1), r = new Float32Array(N);
    const he = B.map((b, k) => {
      const a = A[k], ta = thongKe(a), tb = thongKe(b), wt = new Float32Array(N);
      let f = {alpha: ta.tv - (ta.mad / (tb.mad || 1)) * tb.tv, beta: tb.mad > 0 ? ta.mad / tb.mad : 1};
      for (let v = 0; v < vong; v++) {
        for (let i = 0; i < N; i++) r[i] = a[i] - f.alpha - f.beta * b[i];
        const s = thongKe(r).mad || 1e-12;
        for (let i = 0; i < N; i++) { const u = r[i] / (c * s); wt[i] = huu(u) && Math.abs(u) < 1 ? (1 - u * u) ** 2 : 0; }
        const f2 = rma(b, a, wt); if (Math.abs(f2.beta - f.beta) < 1e-7 && Math.abs(f2.alpha - f.alpha) < 1e-9) { f = f2; break; } f = f2;
      }
      for (let i = 0; i < N; i++) if (!(wt[i] >= 0.5)) pif[i] = 0;
      return f;
    });
    let nP = 0; for (let i = 0; i < N; i++) nP += pif[i];
    const Bn = B.map((b, k) => { const f = he[k], o2 = new Float32Array(N); for (let i = 0; i < N; i++) o2[i] = f.alpha + f.beta * b[i]; return o2; });
    return {B: Bn, he, nPIF: nP, pif};
  }
  function cva(A, B, o) {                                  // -> {v: độ lớn, goc (n = 2, độ 0–360), ma (cung 1..2^min(n,3)), sc (thang từng biến)}
    const n = A.length, N = A[0].length, D = A.map((a, k) => { const d = new Float32Array(N); for (let i = 0; i < N; i++) d[i] = B[k][i] - a[i]; return d; });
    const sc = D.map(d => { if (!(o && o.chuan)) return 1; const t = thongKe(d); return t.mad > 0 ? t.mad : t.dl > 0 ? t.dl : 1; });
    const v = new Float32Array(N).fill(NaN), ma = new Uint8Array(N), goc = n === 2 ? new Float32Array(N).fill(NaN) : null, nm = Math.min(n, 3);
    for (let i = 0; i < N; i++) { let s = 0, ok = true, m = 0;
      for (let k = 0; k < n; k++) { const d = D[k][i] / sc[k]; if (!huu(d)) { ok = false; break; } s += d * d; if (k < nm && d > 0) m |= 1 << k; }
      if (!ok) continue; v[i] = Math.sqrt(s); ma[i] = m + 1;
      if (goc) { let g = Math.atan2(D[1][i] / sc[1], D[0][i] / sc[0]) * 180 / Math.PI; if (g < 0) g += 360; goc[i] = g; } }
    return {v, ma, goc, sc, n, nCung: 1 << nm};
  }
  function jacobi(M) {                                     // trị riêng, vectơ riêng của ma trận đối xứng (Jacobi vòng) -> {lam, V (cột)}
    const n = M.length, a = M.map(r => r.slice()), V = Array.from({length: n}, (_, i) => Array.from({length: n}, (_, j) => (i === j ? 1 : 0)));
    for (let sw = 0; sw < 100; sw++) {
      let off = 0; for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) off += a[p][q] * a[p][q]; if (off < 1e-22) break;
      for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
        if (Math.abs(a[p][q]) < 1e-300) continue; const th = (a[q][q] - a[p][p]) / (2 * a[p][q]), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
        for (let k = 0; k < n; k++) { const akp = a[k][p], akq = a[k][q]; a[k][p] = c * akp - s * akq; a[k][q] = s * akp + c * akq; }
        for (let k = 0; k < n; k++) { const apk = a[p][k], aqk = a[q][k]; a[p][k] = c * apk - s * aqk; a[q][k] = s * apk + c * aqk; }
        for (let k = 0; k < n; k++) { const vkp = V[k][p], vkq = V[k][q]; V[k][p] = c * vkp - s * vkq; V[k][q] = s * vkp + c * vkq; }
      }
    }
    const id = a.map((_, i) => i).sort((i, j) => a[j][j] - a[i][i]);
    return {lam: id.map(i => a[i][i]), V: id.map(i => V.map(r => r[i]))};  // V[c] = vectơ riêng thứ c
  }
  /* PCA đa thời gian: X = [A₁..Aₙ, B₁..Bₙ]; độ tương phản s_c = Σ|w_k − w_{n+k}| / Σ(|w_k| + |w_{n+k}|) (1: hai ngày ngược dấu = thay đổi);
     tự chọn: thành phần có trị riêng lớn nhất trong các thành phần s_c ≥ 0,6 (không có thì s_c lớn nhất); dấu xoay để dương = tăng */
  function pca(A, B, o) {
    const n = A.length, m = 2 * n, N = A[0].length, X = A.concat(B), chuan = !o || o.chuan !== false;
    const ok = new Uint8Array(N); let nOk = 0; for (let i = 0; i < N; i++) { let t = true; for (let k = 0; k < m; k++) if (!huu(X[k][i])) { t = false; break; } if (t) { ok[i] = 1; nOk++; } }
    const tb = new Float64Array(m), dl = new Float64Array(m).fill(1), C = Array.from({length: m}, () => new Float64Array(m)), buoc = Math.max(1, Math.floor(nOk / 250000));
    let nm = 0; for (let i = 0, c = 0; i < N; i++) if (ok[i] && c++ % buoc === 0) { nm++; for (let k = 0; k < m; k++) tb[k] += X[k][i]; }
    for (let k = 0; k < m; k++) tb[k] /= Math.max(1, nm);
    for (let i = 0, c = 0; i < N; i++) if (ok[i] && c++ % buoc === 0) for (let p = 0; p < m; p++) { const dp = X[p][i] - tb[p]; for (let q = p; q < m; q++) C[p][q] += dp * (X[q][i] - tb[q]); }
    for (let p = 0; p < m; p++) for (let q = p; q < m; q++) { C[p][q] /= Math.max(1, nm - 1); C[q][p] = C[p][q]; }
    if (chuan) { for (let k = 0; k < m; k++) dl[k] = Math.sqrt(C[k][k]) || 1; for (let p = 0; p < m; p++) for (let q = 0; q < m; q++) C[p][q] /= dl[p] * dl[q]; }
    const E = jacobi(C.map(r => Array.from(r))), tong = E.lam.reduce((s, x) => s + Math.max(0, x), 0) || 1;
    const W = E.V.map(w => { let d = 0; for (let k = 0; k < n; k++) d += w[n + k] - w[k]; return d < 0 ? w.map(x => -x) : w; });
    const sc = W.map(w => { let a = 0, b = 0; for (let k = 0; k < n; k++) { a += Math.abs(w[k] - w[n + k]); b += Math.abs(w[k]) + Math.abs(w[n + k]); } return b > 0 ? a / b : 0; });
    let chon = o && o.chon != null && o.chon !== "tu" ? Math.max(0, Math.min(m - 1, +o.chon)) : -1;
    if (chon < 0) { for (let c = 0; c < m; c++) if (sc[c] >= 0.6 && E.lam[c] / tong >= 0.001) { chon = c; break; } if (chon < 0) chon = sc.indexOf(Math.max(...sc)); }
    const pc = c => { const v = new Float32Array(N).fill(NaN), w = W[c]; for (let i = 0; i < N; i++) if (ok[i]) { let s = 0; for (let k = 0; k < m; k++) s += w[k] * (X[k][i] - tb[k]) / dl[k]; v[i] = s; } return v; };
    return {v: pc(chon), chon, lam: E.lam, phan: E.lam.map(x => Math.max(0, x) / tong), W, sc, chuan, pc};
  }

  /* ---------------- ngưỡng và phân lớp ---------------- */
  /* o: {cach: "ks"|"otsu"|"ki"|"kiO" (theo ô, cần w, h, o = cạnh ô)|"em"|"pv"|"tay", k, p (%), ben (thống kê bền), doiXung, lo, hi, tam0 (tâm cho trước thay cho trung vị), tamLT (qua chay: tâm = 0, tỉ số: 1)}; phia: "hai" (giảm < lo, tăng > hi) | "tren" (> hi) */
  function nguong(v, o, phia, mat) {
    o = o || {}; const cach = o.cach || "ks", k = o.k == null ? 2 : +o.k, p = Math.max(0.01, Math.min(49, o.p == null ? 2 : +o.p)) / 100, t = thongKe(v, mat);
    const c = o.tam0 != null && isFinite(o.tam0) ? +o.tam0 : o.ben === false ? t.tb : t.tv, s = o.ben === false ? t.dl : t.mad, out = {cach, tam: c, s, tk: t, lo: -Infinity, hi: Infinity};
    if (!t.n) return out;
    if (cach === "tay") { out.lo = phia === "hai" && o.lo !== "" && o.lo != null && isFinite(+o.lo) ? +o.lo : -Infinity; out.hi = o.hi !== "" && o.hi != null && isFinite(+o.hi) ? +o.hi : Infinity; return out; }
    if (cach === "kiO") return nguongO(v, o, phia, c, s, out);
    const S = mau(v, 200000, mat), f = cach === "otsu" ? otsu : cach === "ki" ? kittler : cach === "em" ? em2 : null;
    if (phia === "tren") {
      out.hi = cach === "ks" ? c + k * s : cach === "pv" ? phanVi(S, 1 - p) : f(S);
      return out;
    }
    if (cach === "ks") { out.lo = c - k * s; out.hi = c + k * s; return out; }
    if (cach === "pv") { out.lo = phanVi(S, p); out.hi = phanVi(S, 1 - p); return out; }
    const lech = (dk) => { const a = []; for (let i = 0; i < S.length; i++) { const d = dk(S[i]); if (d > 0) a.push(d); } const q = Float64Array.from(a); q.sort(); return q; };
    if (o.doiXung) { const q = lech(x => Math.abs(x - c)), d = q.length ? f(q) : NaN; out.lo = c - d; out.hi = c + d; return out; }
    const qL = lech(x => c - x), qH = lech(x => x - c);
    out.lo = qL.length > 3 ? c - f(qL) : -Infinity; out.hi = qH.length > 3 ? c + f(qH) : Infinity;
    return out;
  }
  /* bản 3.32: hỗn hợp hai Gauss (EM trên biểu đồ 256 ô, khởi đầu từ Otsu): ngưỡng là chỗ hai thành phần có xác suất hậu nghiệm bằng nhau */
  function em2(s) {
    const n = s.length; if (n < 10) return otsu(s); const lo = s[0], hi = s[s.length - 1]; if (!(hi > lo)) return lo;
    const B = 256, h = new Float64Array(B), w = (hi - lo) / B, x = new Float64Array(B); for (let i = 0; i < n; i++) h[Math.min(B - 1, Math.floor((s[i] - lo) / w))]++;
    for (let k = 0; k < B; k++) x[k] = lo + (k + 0.5) * w;
    const t0 = otsu(s), nhom = f => { let a = 0, b = 0, c = 0; for (let k = 0; k < B; k++) if (f(x[k])) { a += h[k]; b += h[k] * x[k]; c += h[k] * x[k] * x[k]; } const m = a ? b / a : 0; return [a / n, m, Math.sqrt(Math.max(c / Math.max(a, 1) - m * m, w * w / 4))]; };
    let [p1, m1, s1] = nhom(v => v < t0), [p2, m2, s2] = nhom(v => v >= t0); if (!(p1 > 0 && p2 > 0)) return t0;
    const N = (v, m, sd) => Math.exp(-0.5 * ((v - m) / sd) ** 2) / sd;
    for (let it = 0; it < 200; it++) {
      let a1 = 0, b1 = 0, c1 = 0, a2 = 0, b2 = 0, c2 = 0;
      for (let k = 0; k < B; k++) { if (!h[k]) continue; const f1 = p1 * N(x[k], m1, s1), f2 = p2 * N(x[k], m2, s2), r = f1 + f2 > 0 ? f1 / (f1 + f2) : (x[k] < t0 ? 1 : 0);
        a1 += h[k] * r; b1 += h[k] * r * x[k]; c1 += h[k] * r * x[k] * x[k]; a2 += h[k] * (1 - r); b2 += h[k] * (1 - r) * x[k]; c2 += h[k] * (1 - r) * x[k] * x[k]; }
      if (a1 < 1 || a2 < 1) break;
      const q1 = b1 / a1, q2 = b2 / a2, d = Math.abs(q1 - m1) + Math.abs(q2 - m2);
      p1 = a1 / n; p2 = a2 / n; m1 = q1; m2 = q2; s1 = Math.sqrt(Math.max(c1 / a1 - q1 * q1, w * w / 4)); s2 = Math.sqrt(Math.max(c2 / a2 - q2 * q2, w * w / 4));
      if (d < w * 1e-4) break;
    }
    if (m1 > m2) { [p1, p2] = [p2, p1]; [m1, m2] = [m2, m1]; [s1, s2] = [s2, s1]; }
    const g = v => Math.log(p1 * N(v, m1, s1) + 1e-300) - Math.log(p2 * N(v, m2, s2) + 1e-300);
    let a = m1, b = m2; if (!(g(a) > 0 && g(b) < 0)) return t0;
    for (let i = 0; i < 60; i++) { const c = (a + b) / 2; if (g(c) > 0) a = c; else b = c; }
    return (a + b) / 2;
  }
  /* bản 3.32: Kittler – Illingworth theo ô (chia ảnh thành ô cạnh o điểm ảnh, chỉ dùng ô có cả hai lớp: 10–90 % điểm ảnh lệch quá 2σ khỏi tâm;
     ngưỡng = trung vị ngưỡng các ô), hợp cảnh lớn có ít thay đổi; thiếu ô hợp lệ (dưới 3 ô) thì dùng ngưỡng toàn cảnh */
  function nguongO(v, o, phia, c, s, out) {
    const w = o.w, h = o.h; if (!w || !h || w * h !== v.length) return nguong(v, Object.assign({}, o, {cach: "ki"}), phia);
    const T = Math.max(16, Math.round(o.o || 64)), sd = s > 0 ? s : 1e-12;
    const mot = (dk, nguongChon) => {
      const ts = [];
      for (let ty = 0; ty < h; ty += T) for (let tx = 0; tx < w; tx += T) {
        const a = []; let nv = 0, nc = 0;
        for (let y = ty; y < Math.min(h, ty + T); y++) for (let x = tx; x < Math.min(w, tx + T); x++) { const q0 = v[y * w + x]; if (!huu(q0)) continue; nv++; const q = dk(q0); if (q > 0) a.push(q); if (q > nguongChon) nc++; }
        if (nv < 0.25 * T * T || a.length < 30) continue; const fr = nc / nv; if (fr < 0.1 || fr > 0.9) continue;
        const q = Float64Array.from(a); q.sort(); const t = kittler(q); if (huu(t)) ts.push(t);
      }
      if (ts.length >= 3) { ts.sort((p, q) => p - q); return {t: ts[Math.floor(ts.length / 2)], n: ts.length}; }
      const all = []; for (let i = 0; i < v.length; i++) { if (!huu(v[i])) continue; const q = dk(v[i]); if (q > 0) all.push(q); }
      const q = Float64Array.from(all); q.sort(); return {t: q.length > 3 ? kittler(q) : NaN, n: 0};
    };
    if (phia === "tren") { const r = mot(x => x, c + 2 * sd); out.hi = r.t; out.nO = [0, r.n]; return out; }
    const L = mot(x => c - x, 2 * sd), H = mot(x => x - c, 2 * sd);
    out.lo = huu(L.t) ? c - L.t : -Infinity; out.hi = huu(H.t) ? c + H.t : Infinity; out.nO = [L.n, H.n]; out.o = T;
    return out;
  }
  /* -> Uint8Array: 255 thiếu số liệu, 0 không đổi; hai phía: 1 giảm, 2 tăng; một phía: mã cung (ma) hoặc 1 */
  function phanLop(v, th, phia, ma) {
    const N = v.length, L = new Uint8Array(N);
    for (let i = 0; i < N; i++) { const x = v[i]; if (!huu(x)) { L[i] = 255; continue; }
      if (phia === "hai") L[i] = x < th.lo ? 1 : x > th.hi ? 2 : 0; else L[i] = x > th.hi ? (ma ? ma[i] : 1) : 0; }
    return L;
  }

  /* ---------------- hình thái học, mảng ---------------- */
  function loc1(m, w, h, r, gian, ngang) {                 // giãn (gian = true) hoặc co theo một chiều với cửa sổ 2r + 1 (cắt ở mép ảnh)
    const o = new Uint8Array(w * h), L = ngang ? w : h, M = ngang ? h : w, cs = new Int32Array(L + 1);
    for (let j = 0; j < M; j++) {
      for (let i = 0; i < L; i++) cs[i + 1] = cs[i] + (m[ngang ? j * w + i : i * w + j] ? 1 : 0);
      for (let i = 0; i < L; i++) { const a = Math.max(0, i - r), b = Math.min(L - 1, i + r), s = cs[b + 1] - cs[a]; o[ngang ? j * w + i : i * w + j] = gian ? (s > 0 ? 1 : 0) : (s === b - a + 1 ? 1 : 0); }
    }
    return o;
  }
  function gian(m, w, h, r) { return r > 0 ? loc1(loc1(m, w, h, r, true, true), w, h, r, true, false) : m; }
  function co(m, w, h, r) { return r > 0 ? loc1(loc1(m, w, h, r, false, true), w, h, r, false, false) : m; }
  function mo(m, w, h, r) { return gian(co(m, w, h, r), w, h, r); }
  function dong(m, w, h, r) { return co(gian(m, w, h, r), w, h, r); }
  /* mảng liên thông 8 của từng lớp (1..254); bỏ mảng < minPx -> {L (đã lọc), ds: [{id, lop, n, x0, y0, x1, y1, cx, cy}], nhan: Int32Array} */
  function mang(L0, w, h, minPx, v) {
    const N = w * h, L = Uint8Array.from(L0), nhan = new Int32Array(N), ds = [], st = new Int32Array(N); let id = 0;
    for (let i0 = 0; i0 < N; i0++) {
      const c = L[i0]; if (!c || c === 255 || nhan[i0]) continue;
      id++; let sp = 0, n = 0, x0 = w, y0 = h, x1 = -1, y1 = -1, sx = 0, sy = 0, sv = 0, nv = 0; st[sp++] = i0; nhan[i0] = id;
      while (sp) { const i = st[--sp], x = i % w, y = (i - x) / w; n++; sx += x; sy += y; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        if (v && huu(v[i])) { sv += v[i]; nv++; }
        for (let dy = -1; dy <= 1; dy++) { const yy = y + dy; if (yy < 0 || yy >= h) continue; for (let dx = -1; dx <= 1; dx++) { const xx = x + dx; if (xx < 0 || xx >= w || (!dx && !dy)) continue; const q = yy * w + xx; if (!nhan[q] && L[q] === c) { nhan[q] = id; st[sp++] = q; } } } }
      ds.push({id, lop: c, n, x0, y0, x1, y1, cx: sx / n, cy: sy / n, tb: nv ? sv / nv : NaN});
    }
    const giu = new Uint8Array(id + 1); ds.forEach(d => { giu[d.id] = d.n >= (minPx || 0) ? 1 : 0; });
    for (let i = 0; i < N; i++) if (nhan[i] && !giu[nhan[i]]) { L[i] = 0; nhan[i] = 0; }
    return {L, ds: ds.filter(d => giu[d.id]), nhan};
  }
  function hauXuLy(L0, w, h, o) {                          // mở rồi đóng từng lớp riêng (giữ ô thiếu số liệu), rồi bỏ mảng nhỏ
    const rm = Math.max(0, Math.round((o && o.mo) || 0)), rd = Math.max(0, Math.round((o && o.dong) || 0)), N = w * h;
    let L = L0;
    if (rm || rd) {
      const lop = new Set(); for (let i = 0; i < N; i++) if (L0[i] && L0[i] !== 255) lop.add(L0[i]);
      L = new Uint8Array(N); for (let i = 0; i < N; i++) if (L0[i] === 255) L[i] = 255;
      [...lop].sort((a, b) => a - b).forEach(c => { let m = new Uint8Array(N); for (let i = 0; i < N; i++) m[i] = L0[i] === c ? 1 : 0;
        if (rm) m = mo(m, w, h, rm); if (rd) m = dong(m, w, h, rd); for (let i = 0; i < N; i++) if (m[i] && L[i] === 0) L[i] = c; });
    }
    return mang(L, w, h, (o && o.minPx) || 0, o && o.v);
  }
  function dem(L, mat) {                                   // số điểm ảnh từng mã lớp (0..255), trong và ngoài mặt nạ
    const a = new Float64Array(256), t = new Float64Array(256), g = new Float64Array(256);
    for (let i = 0; i < L.length; i++) { a[L[i]]++; if (mat) { if (mat[i]) t[L[i]]++; else g[L[i]]++; } }
    const ti = h => { let n = 0, d = 0; for (let c = 0; c < 255; c++) { n += h[c]; if (c) d += h[c]; } return {n, doi: d, ti: n ? d / n : NaN}; };
    return {tat: a, trong: t, ngoai: g, tong: ti(a), tongTrong: mat ? ti(t) : null, tongNgoai: mat ? ti(g) : null};
  }

  /* ---------------- chạy trọn một phép ---------------- */
  /* A, B: mảng các biến (Float32Array); o: {phep, w, h, chuanHoa, pif, cvaChuan, pcaChuan, pcaChon, nguong: {...}, mo, dong, minPx, mat} */
  function chay(A, B, o) {
    const phep = PHEP.includes(o.phep) ? o.phep : "hieu", w = o.w, h = o.h, phu = {};
    if (!A.length || A.length !== B.length) throw new Error("hai ngày phải có cùng các biến");
    let Bx = B;
    if (o.chuanHoa) { const R = chuanHoa(A, B, {pif: o.pif}); Bx = R.B; phu.chuanHoa = {he: R.he, nPIF: R.nPIF}; }
    let v, phia = "hai", ma = null;
    if (PHEP1.includes(phep)) v = motBien(phep, A[0], Bx[0]);
    else if (phep === "hoiQuy") { const R = hoiQuy(A[0], Bx[0]); v = R.v; phu.hoiQuy = {alpha: R.alpha, beta: R.beta, r2: R.r2, n: R.n, nDung: R.nDung}; }
    else if (phep === "cva") { const R = cva(A, Bx, {chuan: o.cvaChuan}); v = R.v; phia = "tren"; ma = o.cvaHuong === false ? null : R.ma; phu.cva = {n: R.n, sc: R.sc, nCung: R.nCung, goc: R.goc, ma: R.ma}; }
    else { const R = pca(A, Bx, {chuan: o.pcaChuan !== false, chon: o.pcaChon}); v = R.v; phu.pca = {chon: R.chon, lam: R.lam, phan: R.phan, W: R.W, sc: R.sc, chuan: R.chuan}; }
    const ng = Object.assign({w, h}, o.nguong || {});        // tâm = giá trị không đổi lý thuyết (0; tỉ số: 1) khi thay đổi có thể chiếm quá nửa cảnh
    if (ng.tamLT && phia === "hai" && phep !== "pca") ng.tam0 = phep === "tiSo" ? 1 : 0;
    const th = nguong(v, ng, phia), L0 = phanLop(v, th, phia, ma), M = hauXuLy(L0, w, h, {mo: o.mo, dong: o.dong, minPx: o.minPx, v});
    return {phep, phia, kieu: phia === "hai" ? "hai" : ma ? "cung" : "mot", v, th, L0, L: M.L, mang: M.ds, nhan: M.nhan, dem: dem(M.L, o.mat), tk: th.tk, phu};
  }
  /* bảng màu: giảm đỏ, tăng xanh; cung CVA (8 màu); thang phân kì cho biến có dấu, thang độ lớn */
  const MAU_LOP = {1: [217, 45, 32], 2: [21, 112, 239]};
  const MAU_CUNG = [[0, 0, 0], [0, 114, 178], [230, 159, 0], [0, 158, 115], [213, 94, 0], [86, 180, 233], [240, 228, 66], [204, 121, 167], [102, 102, 102]];
  function mauPhanKi(t) {                                   // t ∈ [−1, 1]: đỏ (giảm) – trắng – xanh (tăng)
    t = Math.max(-1, Math.min(1, t)); const a = Math.abs(t), d = t < 0 ? [178, 24, 43] : [33, 102, 172];
    return [Math.round(247 + (d[0] - 247) * a), Math.round(247 + (d[1] - 247) * a), Math.round(247 + (d[2] - 247) * a)];
  }
  function mauDoLon(t) {                                    // t ∈ [0, 1]: vàng nhạt – cam – đỏ sẫm – tím than
    t = Math.max(0, Math.min(1, t)); const P = [[255, 255, 204], [254, 178, 76], [240, 59, 32], [128, 0, 38], [40, 0, 40]], r = t * (P.length - 1), k = Math.min(P.length - 2, Math.floor(r)), f = r - k;
    return [0, 1, 2].map(c => Math.round(P[k][c] + (P[k + 1][c] - P[k][c]) * f));
  }
  function rgbaBien(v, R, phia, tam) {                     // biến thay đổi -> RGBA (R: nửa khoảng hiển thị quanh tâm, hoặc max độ lớn)
    const N = v.length, out = new Uint8ClampedArray(N * 4);
    for (let i = 0; i < N; i++) { const x = v[i]; if (!huu(x)) continue; const c = phia === "hai" ? mauPhanKi((x - tam) / R) : mauDoLon(x / R);
      out[i * 4] = c[0]; out[i * 4 + 1] = c[1]; out[i * 4 + 2] = c[2]; out[i * 4 + 3] = 255; }
    return out;
  }
  function mauLop(c, kieu) { return kieu === "hai" ? MAU_LOP[c] || [0, 0, 0] : kieu === "cung" ? MAU_CUNG[c] || [217, 45, 32] : [217, 45, 32]; }
  function rgbaLop(L, kieu, nen) {                         // lớp -> RGBA (kieu: "hai" | "cung" | "mot"); nen (RGBA, tuỳ chọn): ảnh nền xám nhạt dưới mặt nạ
    const N = L.length, out = new Uint8ClampedArray(N * 4);
    for (let i = 0; i < N; i++) { const c = L[i];
      if (c && c !== 255) { const m = mauLop(c, kieu); out[i * 4] = m[0]; out[i * 4 + 1] = m[1]; out[i * 4 + 2] = m[2]; out[i * 4 + 3] = 255; }
      else if (nen && c !== 255 && nen[i * 4 + 3]) { const g = Math.round(0.6 * 255 + 0.4 * (0.299 * nen[i * 4] + 0.587 * nen[i * 4 + 1] + 0.114 * nen[i * 4 + 2])); out[i * 4] = out[i * 4 + 1] = out[i * 4 + 2] = g; out[i * 4 + 3] = 255; }
    }
    return out;
  }
  /* ---------------- bản 3.32: lọc nhiễu hạt radar (cường độ tuyến tính) ---------------- */
  function hopTK(a, w, h, r) {                              // trung bình, phương sai cửa sổ (2r + 1)² bỏ qua NaN (ảnh tích phân)
    const W = w + 1, S = new Float64Array(W * (h + 1)), Q = new Float64Array(W * (h + 1)), C = new Float64Array(W * (h + 1)), N = w * h, m = new Float32Array(N), v = new Float32Array(N);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = (y + 1) * W + x + 1, q = a[y * w + x], ok = huu(q);
      S[k] = S[k - 1] + S[k - W] - S[k - W - 1] + (ok ? q : 0); Q[k] = Q[k - 1] + Q[k - W] - Q[k - W - 1] + (ok ? q * q : 0); C[k] = C[k - 1] + C[k - W] - C[k - W - 1] + (ok ? 1 : 0); }
    for (let y = 0; y < h; y++) { const y0 = Math.max(0, y - r), y1 = Math.min(h, y + r + 1);
      for (let x = 0; x < w; x++) { const x0 = Math.max(0, x - r), x1 = Math.min(w, x + r + 1), A = y0 * W + x0, B = y0 * W + x1, Cc = y1 * W + x0, D = y1 * W + x1;
        const n = C[D] - C[B] - C[Cc] + C[A], i = y * w + x; if (n < 1) { m[i] = NaN; v[i] = NaN; continue; }
        const mm = (S[D] - S[B] - S[Cc] + S[A]) / n; m[i] = mm; v[i] = Math.max(0, (Q[D] - Q[B] - Q[Cc] + Q[A]) / n - mm * mm); } }
    return {m, v};
  }
  /* Lee: x̂ = m + k(x − m), k = max(0, (v − m²/L) / ((1 + 1/L)·v)), L = số nhìn tương đương (ENL) */
  function lee(a, w, h, o) {
    const r = Math.max(1, (o && o.r) || 2), cu2 = 1 / Math.max(1, (o && o.enl) || 4.4), T = hopTK(a, w, h, r), out = new Float32Array(w * h);
    for (let i = 0; i < out.length; i++) { const x = a[i]; if (!huu(x)) { out[i] = NaN; continue; } const m = T.m[i], vv = T.v[i];
      if (!(vv > 0) || !(m > 0)) { out[i] = huu(m) ? m : x; continue; } const k = Math.max(0, Math.min(1, (vv - m * m * cu2) / ((1 + cu2) * vv))); out[i] = m + k * (x - m); }
    return out;
  }
  /* Frost: trung bình có trọng số w = exp(−D·C²·d), C² = v / m² (hệ số biến thiên cục bộ), d khoảng cách tới tâm cửa sổ */
  function frost(a, w, h, o) {
    const r = Math.max(1, (o && o.r) || 2), D = (o && o.D) || 2, T = hopTK(a, w, h, r), out = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!huu(a[i])) { out[i] = NaN; continue; } const m = T.m[i], c2 = m > 0 ? T.v[i] / (m * m) : 0;
      let sw = 0, sx = 0; for (let dy = -r; dy <= r; dy++) { const yy = y + dy; if (yy < 0 || yy >= h) continue; for (let dx = -r; dx <= r; dx++) { const xx = x + dx; if (xx < 0 || xx >= w) continue; const q = a[yy * w + xx]; if (!huu(q)) continue;
        const wt = Math.exp(-D * c2 * Math.sqrt(dx * dx + dy * dy)); sw += wt; sx += wt * q; } } out[i] = sw > 0 ? sx / sw : a[i]; }
    return out;
  }
  /* ---------------- bản 3.32: lớp theo luật chỉ số, ma trận từ – sang ---------------- */
  const LOP_LUAT = [[1, "nước", [33, 102, 172]], [2, "thực vật dày", [26, 152, 80]], [3, "thực vật thưa", [166, 217, 106]], [4, "xây dựng, đất trống", [215, 48, 39]]];
  function lopLuat(ndvi, nuoc, o) {                         // 1 nước (chỉ số nước > ngưỡng), 2 NDVI ≥ 0,5, 3 NDVI ≥ 0,2, 4 còn lại; 0 thiếu số liệu
    const tn = o && o.nuoc != null ? o.nuoc : 0, td = o && o.day != null ? o.day : 0.5, tt = o && o.thua != null ? o.thua : 0.2, out = new Uint8Array(ndvi.length);
    for (let i = 0; i < out.length; i++) { const v = ndvi[i], q = nuoc ? nuoc[i] : NaN; if (!huu(v) && !huu(q)) continue;
      out[i] = huu(q) && q > tn ? 1 : !huu(v) ? 0 : v >= td ? 2 : v >= tt ? 3 : 4; }
    return out;
  }
  function tuSang(c1, c2, L, nLop) {                        // ma trận (nLop + 1)² số điểm ảnh: trong mặt nạ thay đổi và ngoài mặt nạ (chỉ số 0 = không rõ lớp)
    const K = nLop + 1, trong = Array.from({length: K}, () => new Float64Array(K)), ngoai = Array.from({length: K}, () => new Float64Array(K));
    for (let i = 0; i < L.length; i++) { const l = L[i]; if (l === 255) continue; const a = Math.min(nLop, c1[i]), b = Math.min(nLop, c2[i]); (l ? trong : ngoai)[a][b]++; }
    return {trong, ngoai};
  }
  /* ---------------- bản 3.32: lệch đăng ký giữa hai ảnh bằng tương quan pha ---------------- */
  function fft(re, im, inv) {                               // FFT cơ số 2 tại chỗ
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    for (let len = 2; len <= n; len <<= 1) { const a = (inv ? 2 : -2) * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a);
      for (let i = 0; i < n; i += len) { let cr = 1, ci = 0; for (let k = 0; k < len / 2; k++) { const p = i + k, q = p + len / 2, tr = re[q] * cr - im[q] * ci, ti = re[q] * ci + im[q] * cr;
        re[q] = re[p] - tr; im[q] = im[p] - ti; re[p] += tr; im[p] += ti; const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr; } } }
    if (inv) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
  }
  function fft2(re, im, n, inv) {
    const r = new Float64Array(n), c = new Float64Array(n);
    for (let y = 0; y < n; y++) { for (let x = 0; x < n; x++) { r[x] = re[y * n + x]; c[x] = im[y * n + x]; } fft(r, c, inv); for (let x = 0; x < n; x++) { re[y * n + x] = r[x]; im[y * n + x] = c[x]; } }
    for (let x = 0; x < n; x++) { for (let y = 0; y < n; y++) { r[y] = re[y * n + x]; c[y] = im[y * n + x]; } fft(r, c, inv); for (let y = 0; y < n; y++) { re[y * n + x] = r[y]; im[y * n + x] = c[y]; } }
  }
  /* -> {dx, dy (điểm ảnh, dương: ảnh B lệch sang phải, xuống dưới so với A), dinh (độ cao đỉnh 0..1), n (cạnh khung giữa dùng tính)} */
  function lechDK(a, b, w, h, o) {
    let n = 1; const mx = Math.min(w, h, (o && o.toiDa) || 256); while (n * 2 <= mx) n *= 2; if (n < 16) return null;
    const x0 = Math.floor((w - n) / 2), y0 = Math.floor((h - n) / 2), N = n * n;
    const cat = src => { const re = new Float64Array(N); let s = 0, k = 0; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const q = src[(y0 + y) * w + x0 + x]; if (huu(q)) { s += q; k++; } }
      const m = k ? s / k : 0; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const q = src[(y0 + y) * w + x0 + x], hn = (0.5 - 0.5 * Math.cos(2 * Math.PI * x / (n - 1))) * (0.5 - 0.5 * Math.cos(2 * Math.PI * y / (n - 1))); re[y * n + x] = ((huu(q) ? q : m) - m) * hn; }
      return {re, im: new Float64Array(N), k}; };
    const A = cat(a), B = cat(b); if (A.k < N / 2 || B.k < N / 2) return null;
    fft2(A.re, A.im, n, false); fft2(B.re, B.im, n, false);
    const re = new Float64Array(N), im = new Float64Array(N);
    for (let i = 0; i < N; i++) { const pr = B.re[i] * A.re[i] + B.im[i] * A.im[i], pi = B.im[i] * A.re[i] - B.re[i] * A.im[i], m = Math.hypot(pr, pi) || 1e-30; re[i] = pr / m; im[i] = pi / m; }
    fft2(re, im, n, true);
    let k = 0; for (let i = 1; i < N; i++) if (re[i] > re[k]) k = i;
    const px = k % n, py = (k - px) / n, at = (x, y) => re[((y + n) % n) * n + ((x + n) % n)];
    const pb = (m, z, p) => { const d = m - 2 * z + p; return Math.abs(d) > 1e-12 ? 0.5 * (m - p) / d : 0; };
    const ox = pb(at(px - 1, py), at(px, py), at(px + 1, py)), oy = pb(at(px, py - 1), at(px, py), at(px, py + 1));
    return {dx: (px > n / 2 ? px - n : px) + ox, dy: (py > n / 2 ? py - n : py) + oy, dinh: at(px, py), n};
  }
  return {PHEP, PHEP1, huu, mau, phanVi, thongKe, hist, otsu, kittler, motBien, khop, tls, rma, hoiQuy, chuanHoa, cva, jacobi, pca, nguong, phanLop,
    gian, co, mo, dong, mang, hauXuLy, dem, chay, em2, nguongO, hopTK, lee, frost, LOP_LUAT, lopLuat, tuSang, fft, fft2, lechDK, MAU_LOP, MAU_CUNG, mauLop, mauPhanKi, mauDoLon, rgbaBien, rgbaLop};
})();
if (typeof module !== "undefined" && module.exports) module.exports = CDC;
