/* =============================== BẢN 3.23: VÙNG BIẾN ĐỘNG, THỜI ĐIỂM BIẾN ĐỘNG, MẶT NƯỚC ỔN ĐỊNH (thuần JS, thử được bằng node) =============================== */
/* 1. Vùng biến động: các điểm ảnh liền nhau (8 hướng) cùng chiều biến động gộp thành một vùng; mỗi vùng có diện tích (cả phần mạnh), tâm,
      điểm đại diện (điểm ảnh của vùng gần tâm nhất, luôn nằm trong vùng kể cả vùng hình chữ U), khung bao, hệ số góc trung bình và cực trị.
   2. Thời điểm biến động: chuỗi trung bình của vùng theo từng ngày chụp, so bốn mô hình đều có thành phần mùa (điều hoà bậc 0–2, chọn theo
      BIC): (0) không đổi, (1) xu thế đều suốt kỳ, (2) bậc nhảy tại τ (đột ngột), (3) gãy tại τ rồi đổi dần (bắt đầu suy giảm hay tăng dần).
      τ dò trên mọi khe giữa hai lần quan sát liền nhau (mỗi bên ít nhất vài lần), chọn theo tổng bình phương sai số nhỏ nhất; mô hình chọn
      theo BIC; quan sát ngoại lai (mây, bóng mây sót) loại một lần theo 3.5·MAD rồi khớp lại. Thời điểm báo là khoảng giữa lần quan sát
      cuối trước và lần đầu sau thay đổi: đó là độ chính xác thật mà ảnh cho phép. Cùng ý tưởng với BFAST01 (Verbesselt và nnk., 2010;
      de Jong và nnk., 2013): tách mùa khỏi thay đổi rồi mới tìm điểm gãy.
   3. Mặt nước ổn định: tần suất nước từng năm của mỗi điểm ảnh (SCL = 6 của Sentinel-2, bit 7 của QA_PIXEL Landsat, MNDWI > 0 với ảnh tổng
      hợp năm); nước ở năm đầu và năm cuối của kỳ, và ở ít nhất 75 % số năm có quan sát, là nước ổn định: chỉ số của nó dao động theo chất
      lượng nước, độ đục, tảo, mực nước chứ không phải đổi lớp phủ. Nước -> đất, đất -> nước vẫn là biến động.
   4. Kho chuỗi theo ngày: mỗi ngày chụp một mảng Int16 (chỉ số × hệ số s) trên lưới, gộp khối f × f điểm ảnh khi vùng lớn để vừa bộ nhớ.
      Bản 3.24: s chọn theo độ lớn giá trị của ngày đầu (dư gấp 8): chỉ số −1..1 giữ bước 2,4·10⁻⁴; dB, °C, mg/m³, µmol/m² không bị cắt. */
var VBD = (function () {
  "use strict";
  var KHONG = -32768;

  /* ---------- 1. vùng liền ---------- */
  function nhan(mask, w, h) {                            // -> {lab: Int32Array (0 = không thuộc vùng nào), n}
    var N = w * h, lab = new Int32Array(N), st = new Int32Array(N), n = 0;
    for (var i0 = 0; i0 < N; i0++) {
      if (!mask[i0] || lab[i0]) continue;
      n++; var sp = 0; st[sp++] = i0; lab[i0] = n;
      while (sp) {
        var i = st[--sp], x = i % w, y = (i - x) / w;
        for (var dy = -1; dy <= 1; dy++) { var yy = y + dy; if (yy < 0 || yy >= h) continue;
          for (var dx = -1; dx <= 1; dx++) { var xx = x + dx; if (xx < 0 || xx >= w || (!dx && !dy)) continue;
            var j = yy * w + xx; if (mask[j] && !lab[j]) { lab[j] = n; st[sp++] = j; } } }
      }
    }
    return {lab: lab, n: n};
  }
  /* thống kê vùng. o: {dtHang: diện tích (m²) một điểm ảnh theo hàng, a: hệ số góc, r2, manh: Uint8 (1 = điểm ảnh cấp mạnh), minDt: m²}
     -> {ds: [{nhan, n, dt, dtManh, x, y, dai, bb, aTB, aCuc, r2TB}] (lọc theo minDt, xếp diện tích giảm dần), px, off}:
     px[off[k] .. off[k + 1]) là các điểm ảnh của ds[k]; x, y: tâm theo diện tích (toạ độ điểm ảnh); dai: chỉ số điểm ảnh đại diện;
     bb: [x0, y0, x1, y1) theo điểm ảnh. */
  function vung(L, w, h, o) {
    o = o || {};
    var n = L.n, lab = L.lab, N = w * h, cnt = new Int32Array(n + 1), dt = new Float64Array(n + 1), dtM = new Float64Array(n + 1);
    var sx = new Float64Array(n + 1), sy = new Float64Array(n + 1), sa = new Float64Array(n + 1), na = new Int32Array(n + 1), cuc = new Float64Array(n + 1);
    var sr = new Float64Array(n + 1), nr = new Int32Array(n + 1), bx0 = new Int32Array(n + 1).fill(w), by0 = new Int32Array(n + 1).fill(h), bx1 = new Int32Array(n + 1).fill(-1), by1 = new Int32Array(n + 1).fill(-1);
    var i, k, x, y;
    for (i = 0; i < N; i++) {
      k = lab[i]; if (!k) continue; x = i % w; y = (i - x) / w;
      var A = o.dtHang ? o.dtHang[y] : 1;
      cnt[k]++; dt[k] += A; if (o.manh && o.manh[i]) dtM[k] += A; sx[k] += A * (x + 0.5); sy[k] += A * (y + 0.5);
      if (o.a) { var a = o.a[i]; if (a === a) { sa[k] += a; na[k]++; if (Math.abs(a) > Math.abs(cuc[k])) cuc[k] = a; } }
      if (o.r2) { var r = o.r2[i]; if (r === r) { sr[k] += r; nr[k]++; } }
      if (x < bx0[k]) bx0[k] = x; if (x > bx1[k]) bx1[k] = x; if (y < by0[k]) by0[k] = y; if (y > by1[k]) by1[k] = y;
    }
    var giu = [], minDt = o.minDt || 0;
    for (k = 1; k <= n; k++) if (cnt[k] && dt[k] >= minDt) giu.push(k);
    giu.sort(function (p, q) { return dt[q] - dt[p] || p - q; });
    var hang = new Int32Array(n + 1).fill(-1); giu.forEach(function (kk, r) { hang[kk] = r; });
    var m = giu.length, off = new Int32Array(m + 1);
    for (var r0 = 0; r0 < m; r0++) off[r0 + 1] = off[r0] + cnt[giu[r0]];
    var px = new Int32Array(off[m]), pos = off.slice(0, m), best = new Float64Array(m).fill(Infinity), dai = new Int32Array(m).fill(-1);
    for (i = 0; i < N; i++) {
      k = lab[i]; if (!k) continue; var rr = hang[k]; if (rr < 0) continue;
      px[pos[rr]++] = i; x = i % w; y = (i - x) / w;
      var cx = sx[k] / (dt[k] || 1), cy = sy[k] / (dt[k] || 1), d = (x + 0.5 - cx) * (x + 0.5 - cx) + (y + 0.5 - cy) * (y + 0.5 - cy);
      if (d < best[rr]) { best[rr] = d; dai[rr] = i; }
    }
    var ds = giu.map(function (kk, r) {
      return {nhan: kk, n: cnt[kk], dt: dt[kk], dtManh: dtM[kk], x: sx[kk] / (dt[kk] || 1), y: sy[kk] / (dt[kk] || 1), dai: dai[r],
              bb: [bx0[kk], by0[kk], bx1[kk] + 1, by1[kk] + 1], aTB: na[kk] ? sa[kk] / na[kk] : NaN, aCuc: na[kk] ? cuc[kk] : NaN, r2TB: nr[kk] ? sr[kk] / nr[kk] : NaN};
    });
    return {ds: ds, px: px, off: off};
  }

  /* ---------- 3. mặt nước ổn định ----------
     wfs: tần suất nước của từng năm trong kỳ (Uint8Array 0..100 %, 255 = năm đó không có quan sát), thr (%), tyLe: tỉ lệ năm là nước tối
     thiểu (mặc định 0.75) -> Uint8Array: 1 nước ổn định, 2 nước -> đất, 3 đất -> nước, 0 còn lại */
  function nuocKy(wfs, N, thr, tyLe) {
    var out = new Uint8Array(N), K = wfs.length, tl = tyLe == null ? 0.75 : tyLe;
    for (var i = 0; i < N; i++) {
      var dau = -1, cuoi = -1, co = 0, nuoc = 0;
      for (var k = 0; k < K; k++) { var v = wfs[k] ? wfs[k][i] : 255; if (v === 255) continue; co++; var nu = v >= thr ? 1 : 0; if (dau < 0) dau = nu; cuoi = nu; nuoc += nu; }
      if (co < 2) continue;
      if (dau === 1 && cuoi === 1 && nuoc >= tl * co) out[i] = 1;
      else if (dau === 1 && cuoi === 0) out[i] = 2;
      else if (dau === 0 && cuoi === 1) out[i] = 3;
    }
    return out;
  }

  /* ---------- 4. kho chuỗi theo ngày ---------- */
  function khoF(w, h, soNgay, bytes) {                   // cỡ khối nhỏ nhất để kho vừa `bytes`
    var f = 1; while (f < 64 && Math.ceil(w / f) * Math.ceil(h / f) * Math.max(1, soNgay) * 2 > bytes) f++; return f;
  }
  function kho(w, h, f) { f = Math.max(1, f | 0); return {w: w, h: h, f: f, wb: Math.ceil(w / f), hb: Math.ceil(h / f), ngay: [], s: null}; }
  function q16(v, s) { var z = Math.round(v * s); return z > 32767 ? 32767 : z < -32767 ? -32767 : z; }
  function khoThem(K, ngay, t, val) {                    // val: Float32Array trên lưới, NaN = không có -> số khối có số liệu
    var w = K.w, h = K.h, f = K.f, wb = K.wb, nb = wb * K.hb, a = new Int16Array(nb).fill(KHONG), co = 0, i, v;
    if (K.s == null) { var mx = 0; for (i = 0; i < val.length; i++) { v = val[i]; if (v === v && Math.abs(v) > mx) mx = Math.abs(v); } if (mx > 0) K.s = 32767 / (8 * Math.max(1, mx)); else return 0; }
    var s = K.s;
    if (f === 1) { for (i = 0; i < nb; i++) { v = val[i]; if (v === v) { a[i] = q16(v, s); co++; } } }
    else {
      var sm = new Float64Array(nb), c = new Uint16Array(nb);
      for (var y = 0; y < h; y++) { var by = ((y / f) | 0) * wb; for (var x = 0; x < w; x++) { v = val[y * w + x]; if (v === v) { var b = by + ((x / f) | 0); sm[b] += v; c[b]++; } } }
      for (i = 0; i < nb; i++) if (c[i]) { a[i] = q16(sm[i] / c[i], s); co++; }
    }
    if (co) K.ngay.push({ngay: ngay, t: t, a: a});
    return co;
  }
  function khoXep(K) { K.ngay.sort(function (p, q) { return p.t - q.t; }); return K; }
  function khoMB(K) { return K.ngay.length * K.wb * K.hb * 2 / 1048576; }
  /* chuỗi trung bình của một nhóm điểm ảnh px trên lưới -> {t, v, ngay, phu}; o.chon(e): lọc ngày; o.phuMin: tỉ lệ điểm ảnh của nhóm có số
     liệu tối thiểu để giữ ngày đó (mặc định 0.3) */
  function chuoi(K, px, o) {
    o = o || {};
    var f = K.f, w = K.w, wb = K.wb, wt = new Map(), k;
    for (k = 0; k < px.length; k++) { var i = px[k], x = i % w, y = (i - x) / w, b = ((y / f) | 0) * wb + ((x / f) | 0); wt.set(b, (wt.get(b) || 0) + 1); }
    var bs = Int32Array.from(wt.keys()), ws = Float64Array.from(wt.values()), W = px.length, pm = o.phuMin == null ? 0.3 : o.phuMin, out = {t: [], v: [], ngay: [], phu: []};
    for (var d = 0; d < K.ngay.length; d++) {
      var e = K.ngay[d]; if (o.chon && !o.chon(e)) continue;
      var s = 0, sw = 0;
      for (k = 0; k < bs.length; k++) { var z = e.a[bs[k]]; if (z !== KHONG) { s += ws[k] * z; sw += ws[k]; } }
      if (sw > 0 && sw >= pm * W) { out.t.push(e.t); out.v.push(s / sw / K.s); out.ngay.push(e.ngay); out.phu.push(sw / W); }
    }
    return out;
  }

  /* ---------- 2. thời điểm biến động ---------- */
  function giai(A, b, k) {                               // hệ k × k (Gauss, chọn trụ) -> nghiệm hoặc null
    var M = [], i, j, c;
    for (i = 0; i < k; i++) { M.push(Array.prototype.slice.call(A, i * k, i * k + k)); M[i].push(b[i]); }
    for (c = 0; c < k; c++) {
      var p = c; for (i = c + 1; i < k; i++) if (Math.abs(M[i][c]) > Math.abs(M[p][c])) p = i;
      if (!(Math.abs(M[p][c]) > 1e-12)) return null;
      var tmp = M[c]; M[c] = M[p]; M[p] = tmp;
      for (i = c + 1; i < k; i++) { var f = M[i][c] / M[c][c]; if (!f) continue; for (j = c; j <= k; j++) M[i][j] -= f * M[c][j]; }
    }
    var x = new Array(k);
    for (i = k - 1; i >= 0; i--) { var s = M[i][k]; for (j = i + 1; j < k; j++) s -= M[i][j] * x[j]; x[i] = s / M[i][i]; }
    return x;
  }
  function cot(t, mh, out) {                             // các cột thiết kế của mô hình tại thời điểm t
    var k = 0, K = mh.K; out[k++] = 1;
    for (var hh = 1; hh <= K; hh++) { var g = 2 * Math.PI * hh * t; out[k++] = Math.cos(g); out[k++] = Math.sin(g); }
    if (mh.model === 1) out[k++] = t - mh.t0;
    else if (mh.model === 2) out[k++] = t >= mh.tau ? 1 : 0;
    else if (mh.model === 3) out[k++] = Math.max(0, t - mh.tau);
    return k;
  }
  function soCot(mh) { return 1 + 2 * mh.K + (mh.model ? 1 : 0); }
  function khop(ts, ys, mh) {                            // bình phương nhỏ nhất -> {beta, sse} hoặc null
    var k = soCot(mh), n = ts.length; if (n <= k) return null;
    var A = new Float64Array(k * k), b = new Float64Array(k), r = new Float64Array(k), i, p, q;
    for (i = 0; i < n; i++) { cot(ts[i], mh, r); var y = ys[i];
      for (p = 0; p < k; p++) { b[p] += r[p] * y; for (q = p; q < k; q++) A[p * k + q] += r[p] * r[q]; } }
    for (p = 0; p < k; p++) for (q = 0; q < p; q++) A[p * k + q] = A[q * k + p];
    var beta = giai(A, b, k); if (!beta) return null;
    var sse = 0; for (i = 0; i < n; i++) { cot(ts[i], mh, r); var e = ys[i]; for (p = 0; p < k; p++) e -= beta[p] * r[p]; sse += e * e; }
    return {beta: beta, sse: sse};
  }
  function bic(sse, n, p) { return n * Math.log(Math.max(sse, 1e-12) / n) + p * Math.log(n); }
  function giaTri(mh, t) {                               // giá trị mô hình đã khớp tại t
    var r = new Float64Array(soCot(mh)), k = cot(t, mh, r), s = 0; for (var p = 0; p < k; p++) s += mh.beta[p] * r[p]; return s;
  }
  function trungVi(a) { var b = Array.from(a).sort(function (p, q) { return p - q; }), m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; }
  /* ts (năm thập phân), ys -> {kieu: "it" | "khong" | "deu" | "dot_ngot" | "dan", n, nLoai, K, j (thứ tự trong chuỗi gốc của lần quan sát đầu sau
     thay đổi), iTruoc, iSau (thứ tự gốc hai lần quan sát kẹp thời điểm thay đổi), tTruoc, tSau, muc (mức thay đổi của chỉ số, có dấu), doc
     (/năm, với "dan", "deu"), dBIC (so với không đổi), tinCay: "cao" | "kha" | "thap" | "", mh (để vẽ: giaTri(mh, t)), giu (thứ tự gốc dùng)} */
  function timGay(ts0, ys0, o) {
    o = o || {};
    var goc = [], i;
    for (i = 0; i < ts0.length; i++) if (isFinite(ts0[i]) && isFinite(ys0[i])) goc.push(i);
    goc.sort(function (p, q) { return ts0[p] - ts0[q]; });
    if (goc.length < 8) return {kieu: "it", n: goc.length};
    var KMAX = o.mua == null ? 2 : o.mua;
    function chay(id) {
      var t = id.map(function (q) { return ts0[q]; }), y = id.map(function (q) { return ys0[q]; }), n = t.length, t0 = t[0], span = t[n - 1] - t0;
      var K = 0, bB = Infinity;
      for (var kk = 0; kk <= KMAX; kk++) {
        if (kk > 0 && (span < 0.6 || n < 6 * kk + 8)) break;
        var f1 = khop(t, y, {K: kk, model: 1, t0: t0}); if (!f1) continue;
        var B1 = bic(f1.sse, n, 2 + 2 * kk); if (B1 < bB - 1e-9) { bB = B1; K = kk; }
      }
      var p0 = 1 + 2 * K, M = [];
      var m0 = khop(t, y, {K: K, model: 0}); if (!m0) return null;
      M.push({model: 0, K: K, beta: m0.beta, sse: m0.sse, B: bic(m0.sse, n, p0)});
      var m1 = khop(t, y, {K: K, model: 1, t0: t0}); if (m1) M.push({model: 1, K: K, t0: t0, beta: m1.beta, sse: m1.sse, B: bic(m1.sse, n, p0 + 1)});
      var minSeg = Math.max(o.minDoan || 3, Math.ceil(0.08 * n)), js = [];
      for (var j = minSeg; j <= n - minSeg; j++) if (t[j] - t[j - 1] > 1e-6) js.push(j);
      [2, 3].forEach(function (md) {
        var buoc = Math.max(1, Math.ceil(js.length / 120)), tot = null, thu = function (j) {
          var tau = (t[j - 1] + t[j]) / 2, f = khop(t, y, {K: K, model: md, tau: tau}); if (f && (!tot || f.sse < tot.sse)) tot = {j: j, tau: tau, beta: f.beta, sse: f.sse};
        };
        for (var q = 0; q < js.length; q += buoc) thu(js[q]);
        if (tot && buoc > 1) { var c = js.indexOf(tot.j); for (var q2 = Math.max(0, c - buoc); q2 <= Math.min(js.length - 1, c + buoc); q2++) thu(js[q2]); }
        if (tot) M.push({model: md, K: K, tau: tot.tau, j: tot.j, beta: tot.beta, sse: tot.sse, B: bic(tot.sse, n, p0 + 2)});
      });
      M.sort(function (p, q) { return p.B - q.B; });
      return {t: t, y: y, n: n, t0: t0, M: M, m0: M.find(function (m) { return m.model === 0; })};
    }
    var R = chay(goc); if (!R) return {kieu: "it", n: goc.length};
    var nLoai = 0;
    {                                                     // loại ngoại lai một lần theo mô hình tốt nhất
      var best = R.M[0], res = R.t.map(function (tt, q) { return R.y[q] - giaTri(best, tt); }), md = trungVi(res), sig = 1.4826 * trungVi(res.map(function (e) { return Math.abs(e - md); }));
      if (sig > 1e-9) {
        var giu = goc.filter(function (q, k) { return Math.abs(res[k] - md) <= 3.5 * sig; });
        if (giu.length < goc.length && goc.length - giu.length <= 0.2 * goc.length && giu.length >= 8) { var R2 = chay(giu); if (R2) { nLoai = goc.length - giu.length; goc = giu; R = R2; } }
      }
    }
    var B = R.M[0], dB = R.m0.B - B.B, n = R.n, kq = {n: n, nLoai: nLoai, K: B.K, dBIC: dB, giu: goc.slice(), mh: {model: B.model, K: B.K, t0: B.t0, tau: B.tau, beta: B.beta}};
    var kc = B.beta.length - 1;
    if (B.model === 0 || dB < 2) { kq.kieu = "khong"; kq.tinCay = ""; kq.muc = 0; return kq; }
    kq.tinCay = dB >= 10 ? "cao" : dB >= 6 ? "kha" : "thap";
    if (B.model === 1) { kq.kieu = "deu"; kq.doc = B.beta[kc]; kq.muc = kq.doc * (R.t[n - 1] - R.t[0]); return kq; }
    kq.j = goc[B.j]; kq.iTruoc = goc[B.j - 1]; kq.iSau = goc[B.j]; kq.tTruoc = R.t[B.j - 1]; kq.tSau = R.t[B.j];
    if (B.model === 2) { kq.kieu = "dot_ngot"; kq.muc = B.beta[kc]; }
    else { kq.kieu = "dan"; kq.doc = B.beta[kc]; kq.muc = kq.doc * (R.t[n - 1] - B.tau); }
    var tr = 0, nt = 0, sa = 0, ns = 0; for (i = 0; i < n; i++) { if (i < B.j) { tr += R.y[i]; nt++; } else { sa += R.y[i]; ns++; } }
    kq.truoc = nt ? tr / nt : NaN; kq.sau = ns ? sa / ns : NaN;
    return kq;
  }
  /* mức thay đổi theo năm của chuỗi năm (ảnh tổng hợp): cặp năm liền nhau có hiệu lớn nhất -> {iTruoc, iSau, muc} */
  function buocNam(ts, ys) {
    var tot = null; for (var i = 1; i < ts.length; i++) { if (!isFinite(ys[i]) || !isFinite(ys[i - 1])) continue; var d = ys[i] - ys[i - 1]; if (!tot || Math.abs(d) > Math.abs(tot.muc)) tot = {iTruoc: i - 1, iSau: i, muc: d}; }
    return tot;
  }
  return {nhan: nhan, vung: vung, nuocKy: nuocKy, khoF: khoF, kho: kho, khoThem: khoThem, khoXep: khoXep, khoMB: khoMB, chuoi: chuoi, KHONG: KHONG,
          giai: giai, khop: khop, bic: bic, giaTri: giaTri, timGay: timGay, buocNam: buocNam};
})();
if (typeof module !== "undefined" && module.exports) module.exports = VBD;
