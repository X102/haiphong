/* =============================== BẢN 3.21: LÕI GIÁM SÁT TOÀN DIỆN (hàm thuần, kiểm thử bằng node) =============================== */
/* Phép tổng hợp theo kỳ (trung vị, trung bình, nhỏ nhất, lớn nhất, phân vị, độ lệch chuẩn, số lần quan sát), thống kê vùng có trọng
   số diện tích, xu thế Sen (Theil–Sen) và kiểm định Mann–Kendall (có hiệu chỉnh trùng hạng), xu thế từng điểm ảnh qua các kỳ, tần suất
   và chuyển đổi mặt nước, diện tích theo ngưỡng. Phân vị nội suy tuyến tính như numpy.percentile (mặc định). */
var GSC = (function () {
  var TEN_GOP = {tv: "trung vị", tb: "trung bình", min: "nhỏ nhất", max: "lớn nhất", p10: "phân vị 10", p25: "phân vị 25", p75: "phân vị 75", p90: "phân vị 90", std: "độ lệch chuẩn", n: "số lần quan sát"};
  function phanVi(a, n, q) {                            // a[0..n) đã sắp tăng dần
    if (!n) return NaN; if (n === 1) return a[0];
    var h = (n - 1) * q, lo = Math.floor(h), hi = Math.min(n - 1, lo + 1); return a[lo] + (a[hi] - a[lo]) * (h - lo);
  }
  function gop(buf, n, kieu) {                          // buf[0..n): giá trị hữu hạn của một điểm ảnh trong kỳ -> một giá trị
    if (kieu === "n") return n;
    if (!n) return NaN;
    var i, s = 0;
    if (kieu === "tb" || kieu === "std") { for (i = 0; i < n; i++) s += buf[i]; var m = s / n; if (kieu === "tb") return m;
      if (n < 2) return NaN; var v = 0; for (i = 0; i < n; i++) v += (buf[i] - m) * (buf[i] - m); return Math.sqrt(v / (n - 1)); }
    if (kieu === "min") { var a = Infinity; for (i = 0; i < n; i++) if (buf[i] < a) a = buf[i]; return a; }
    if (kieu === "max") { var b = -Infinity; for (i = 0; i < n; i++) if (buf[i] > b) b = buf[i]; return b; }
    var c = Array.prototype.slice.call(buf, 0, n).sort(function (x, y) { return x - y; });
    if (kieu === "tv") return phanVi(c, n, 0.5);
    var q = {p10: 0.1, p25: 0.25, p75: 0.75, p90: 0.9}[kieu]; return q != null ? phanVi(c, n, q) : NaN;
  }
  /* thống kê trong vùng: v (Float32Array, NaN = trống), m (mặt nạ vùng hoặc null), ra (diện tích điểm ảnh m² theo hàng), w (bề rộng) */
  function thongKe(v, m, ra, w) {
    var n = v.length, sw = 0, sv = 0, svv = 0, k = 0, ds = [], i;
    for (i = 0; i < n; i++) { if (m && !m[i]) continue; var x = v[i]; if (x !== x) continue;
      var a = ra ? ra[(i / w) | 0] : 1; sw += a; sv += a * x; svv += a * x * x; k++; ds.push(x); }
    if (!k) return {n: 0, ha: 0, tb: NaN, tv: NaN, p10: NaN, p90: NaN, std: NaN, min: NaN, max: NaN};
    ds.sort(function (x, y) { return x - y; });
    var tb = sv / sw, va = Math.max(0, svv / sw - tb * tb);
    return {n: k, ha: sw / 1e4, tb: tb, tv: phanVi(ds, k, 0.5), p10: phanVi(ds, k, 0.1), p90: phanVi(ds, k, 0.9), std: Math.sqrt(va), min: ds[0], max: ds[k - 1]};
  }
  function dienTich(v, m, ra, w, nguong, dau) {          // ha có giá trị > ngưỡng (dau ">") hoặc < ngưỡng ("<")
    var s = 0, n = v.length; for (var i = 0; i < n; i++) { if (m && !m[i]) continue; var x = v[i]; if (x !== x) continue;
      if (dau === "<" ? x < nguong : x > nguong) s += ra ? ra[(i / w) | 0] : 1; }
    return s / 1e4;
  }
  /* Theil–Sen: trung vị độ dốc mọi cặp; chặn = trung vị(y) − b·trung vị(x). Bỏ điểm không hữu hạn. */
  function sen(x, y) {
    var p = [], i, j, n = x.length; for (i = 0; i < n; i++) if (y[i] === y[i]) p.push([x[i], y[i]]);
    if (p.length < 2) return {b: NaN, a: NaN, n: p.length};
    var s = []; for (i = 0; i < p.length; i++) for (j = i + 1; j < p.length; j++) if (p[j][0] !== p[i][0]) s.push((p[j][1] - p[i][1]) / (p[j][0] - p[i][0]));
    s.sort(function (u, v) { return u - v; }); var b = phanVi(s, s.length, 0.5);
    var xs = p.map(function (q) { return q[0]; }).sort(function (u, v) { return u - v; }), ys = p.map(function (q) { return q[1]; }).sort(function (u, v) { return u - v; });
    return {b: b, a: phanVi(ys, ys.length, 0.5) - b * phanVi(xs, xs.length, 0.5), n: p.length};   // chặn như scipy.stats.theilslopes
  }
  function chuan(z) {                                   // P(Z > z) cho Z chuẩn tắc (Abramowitz–Stegun 7.1.26, sai số < 1.5e-7)
    var t = 1 / (1 + 0.3275911 * Math.abs(z) / Math.SQRT2), e = Math.exp(-z * z / 2);
    var erfc = t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429)))) * e;
    return z >= 0 ? erfc / 2 : 1 - erfc / 2;
  }
  /* Mann–Kendall hai phía, xấp xỉ chuẩn có hiệu chỉnh liên tục và trùng hạng */
  function mk(y) {
    var v = []; for (var i = 0; i < y.length; i++) if (y[i] === y[i]) v.push(y[i]);
    var n = v.length; if (n < 3) return {S: 0, Z: 0, p: NaN, tau: NaN, n: n};
    var S = 0, j; for (i = 0; i < n - 1; i++) for (j = i + 1; j < n; j++) { var d = v[j] - v[i]; S += d > 0 ? 1 : d < 0 ? -1 : 0; }
    var dem = {}; v.forEach(function (x) { dem[x] = (dem[x] || 0) + 1; });
    var tie = 0; Object.keys(dem).forEach(function (k) { var t = dem[k]; if (t > 1) tie += t * (t - 1) * (2 * t + 5); });
    var varS = (n * (n - 1) * (2 * n + 5) - tie) / 18;
    var Z = varS > 0 ? (S > 0 ? (S - 1) / Math.sqrt(varS) : S < 0 ? (S + 1) / Math.sqrt(varS) : 0) : 0;
    return {S: S, Z: Z, p: varS > 0 ? 2 * chuan(Math.abs(Z)) : NaN, tau: S / (n * (n - 1) / 2), n: n, varS: varS};
  }
  /* xu thế từng điểm ảnh qua các kỳ: x (năm giữa kỳ), cot[k] Float32Array(N). -> {b: Sen/năm, p: Mann–Kendall, n} */
  function xuTheDiem(x, cot, m) {
    var K = cot.length, N = cot[0].length, b = new Float32Array(N).fill(NaN), p = new Float32Array(N).fill(NaN), nn = new Uint8Array(N);
    var xx = new Float64Array(K), yy = new Float64Array(K), s = new Float64Array(K * (K - 1) / 2);
    for (var i = 0; i < N; i++) {
      if (m && !m[i]) continue; var n = 0, k;
      for (k = 0; k < K; k++) { var v = cot[k][i]; if (v === v) { xx[n] = x[k]; yy[n] = v; n++; } }
      nn[i] = n; if (n < 3) continue;
      var c = 0, S = 0, j; for (k = 0; k < n - 1; k++) for (j = k + 1; j < n; j++) { var d = yy[j] - yy[k]; if (xx[j] !== xx[k]) s[c++] = d / (xx[j] - xx[k]); S += d > 0 ? 1 : d < 0 ? -1 : 0; }
      var sl = Array.prototype.slice.call(s, 0, c).sort(function (u, w) { return u - w; }); b[i] = phanVi(sl, c, 0.5);
      var varS = n * (n - 1) * (2 * n + 5) / 18, Z = S > 0 ? (S - 1) / Math.sqrt(varS) : S < 0 ? (S + 1) / Math.sqrt(varS) : 0;
      p[i] = 2 * chuan(Math.abs(Z));
    }
    return {b: b, p: p, n: nn};
  }
  /* mặt nước: mask[k] Uint8Array (1 nước, 0 đất, 255 không có dữ liệu). -> tần suất (0..1), chuyển đổi đầu–cuối */
  function nuoc(mask, m) {
    var K = mask.length, N = mask[0].length, ts = new Float32Array(N).fill(NaN), cd = new Uint8Array(N), k;
    for (var i = 0; i < N; i++) {
      if (m && !m[i]) continue; var co = 0, w = 0, dau = 255, cuoi = 255;
      for (k = 0; k < K; k++) { var v = mask[k][i]; if (v === 255) continue; co++; if (v) w++; if (dau === 255) dau = v; cuoi = v; }
      if (!co) continue; ts[i] = w / co;
      cd[i] = dau === 1 && cuoi === 1 ? 1 : dau === 1 && cuoi === 0 ? 2 : dau === 0 && cuoi === 1 ? 3 : dau === 0 && cuoi === 0 ? 4 : 0;   // 1 nước giữ, 2 nước → đất, 3 đất → nước, 4 đất giữ
    }
    return {ts: ts, cd: cd};
  }
  function namGiua(a, b) { return (a + b) / 2; }
  return {TEN_GOP: TEN_GOP, phanVi: phanVi, gop: gop, thongKe: thongKe, dienTich: dienTich, sen: sen, mk: mk, chuan: chuan, xuTheDiem: xuTheDiem, nuoc: nuoc, namGiua: namGiua};
})();
if (typeof module !== "undefined") module.exports = GSC;
