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
  function xuTheDiem(x, cot, m, i0, i1, out) {          // bản 3.21.3: i0, i1, out để tính từng khúc (nhường luồng cho trình duyệt)
    var K = cot.length, N = cot[0].length, b = out ? out.b : new Float32Array(N).fill(NaN), p = out ? out.p : new Float32Array(N).fill(NaN), nn = out ? out.n : new Uint8Array(N);
    var xx = new Float64Array(K), yy = new Float64Array(K), s = new Float64Array(K * (K - 1) / 2);
    for (var i = i0 || 0, ie = i1 == null ? N : i1; i < ie; i++) {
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

  /* bản 3.21.2: xu thế khi chuỗi có mùa (tháng, quý): Mann–Kendall theo mùa (Hirsch, Slack, Smith 1982) và độ dốc Sen theo mùa
     (trung vị độ dốc giữa các cặp cùng mùa), để chu kỳ mùa (thực vật, mặt nước theo mùa) không bị hiểu nhầm thành xu thế */
  function mkMua(y, mua) {
    var nhom = {}, i, j, S = 0, varS = 0, n = 0;
    for (i = 0; i < y.length; i++) if (y[i] === y[i]) (nhom[mua[i]] = nhom[mua[i]] || []).push(y[i]);
    Object.keys(nhom).forEach(function (k) { var v = nhom[k], m = v.length; if (m < 2) return; n += m;
      for (i = 0; i < m - 1; i++) for (j = i + 1; j < m; j++) { var d = v[j] - v[i]; S += d > 0 ? 1 : d < 0 ? -1 : 0; }
      var dem = {}, tie = 0; v.forEach(function (x) { dem[x] = (dem[x] || 0) + 1; }); Object.keys(dem).forEach(function (q) { var t = dem[q]; if (t > 1) tie += t * (t - 1) * (2 * t + 5); });
      varS += (m * (m - 1) * (2 * m + 5) - tie) / 18; });
    if (!(varS > 0)) return {S: S, Z: 0, p: NaN, n: n, varS: varS};
    var Z = S > 0 ? (S - 1) / Math.sqrt(varS) : S < 0 ? (S + 1) / Math.sqrt(varS) : 0;
    return {S: S, Z: Z, p: 2 * chuan(Math.abs(Z)), n: n, varS: varS};
  }
  function senMua(x, y, mua) {
    var nhom = {}, s = [], i, j;
    for (i = 0; i < x.length; i++) if (y[i] === y[i]) (nhom[mua[i]] = nhom[mua[i]] || []).push([x[i], y[i]]);
    Object.keys(nhom).forEach(function (k) { var v = nhom[k]; for (i = 0; i < v.length; i++) for (j = i + 1; j < v.length; j++) if (v[j][0] !== v[i][0]) s.push((v[j][1] - v[i][1]) / (v[j][0] - v[i][0])); });
    var xs = [], ys = []; for (i = 0; i < x.length; i++) if (y[i] === y[i]) { xs.push(x[i]); ys.push(y[i]); }
    if (!s.length) return {b: NaN, a: NaN, n: xs.length};
    s.sort(function (u, v) { return u - v; }); xs.sort(function (u, v) { return u - v; }); ys.sort(function (u, v) { return u - v; });
    var b = phanVi(s, s.length, 0.5); return {b: b, a: phanVi(ys, ys.length, 0.5) - b * phanVi(xs, xs.length, 0.5), n: xs.length};
  }
  function xuTheDiemMua(x, cot, m, mua, i0, i1, out) {  // như xuTheDiem nhưng theo mùa (không hiệu chỉnh trùng hạng cho nhanh)
    var K = cot.length, N = cot[0].length, b = out ? out.b : new Float32Array(N).fill(NaN), p = out ? out.p : new Float32Array(N).fill(NaN), nn = out ? out.n : new Uint8Array(N);
    var ds = {}; for (var k = 0; k < K; k++) (ds[mua[k]] = ds[mua[k]] || []).push(k);
    var mk = Object.keys(ds).map(function (q) { return ds[q]; }).filter(function (a) { return a.length > 1; }), sl = [];
    for (var i = i0 || 0, ie = i1 == null ? N : i1; i < ie; i++) {
      if (m && !m[i]) continue; var S = 0, varS = 0, c = 0, tong = 0; sl.length = 0;
      for (var g = 0; g < mk.length; g++) { var ks = mk[g], v = [], xx = [];
        for (var t = 0; t < ks.length; t++) { var y = cot[ks[t]][i]; if (y === y) { v.push(y); xx.push(x[ks[t]]); } }
        var n = v.length; tong += n; if (n < 2) continue;
        for (var a = 0; a < n - 1; a++) for (var e = a + 1; e < n; e++) { var d = v[e] - v[a]; S += d > 0 ? 1 : d < 0 ? -1 : 0; if (xx[e] !== xx[a]) sl.push(d / (xx[e] - xx[a])); }
        varS += n * (n - 1) * (2 * n + 5) / 18; c++; }
      nn[i] = Math.min(255, tong); if (!sl.length || !(varS > 0)) continue;
      sl.sort(function (u, w) { return u - w; }); b[i] = phanVi(sl, sl.length, 0.5);
      var Z = S > 0 ? (S - 1) / Math.sqrt(varS) : S < 0 ? (S + 1) / Math.sqrt(varS) : 0; p[i] = 2 * chuan(Math.abs(Z));
    }
    return {b: b, p: p, n: nn};
  }
  /* giá trị bất thường trong chuỗi (mây sót, bóng mây, sóng, băng tuyết, ngập tạm thời, kỳ phủ một phần): so với trung vị hai kỳ
     hợp lệ mỗi bên; ngưỡng max(k·σ, tối thiểu), σ = 1.4826·MAD của độ lệch; lặp đến khi ổn định để kỳ bất thường không kéo kỳ bên cạnh */
  function ngoaiLai(y, k, toiThieu) {
    var n = y.length, bo = new Uint8Array(n), lan, i;
    for (lan = 0; lan < 4; lan++) {
      var idx = []; for (i = 0; i < n; i++) if (y[i] === y[i] && !bo[i]) idx.push(i);
      var all = []; for (i = 0; i < n; i++) if (y[i] === y[i]) all.push(i);
      if (idx.length < 7) return bo;
      var res = {}, rs = [];
      all.forEach(function (q) { var j = idx.indexOf(q), ben = [];
        if (j < 0) { var tr = idx.filter(function (z) { return z < q; }).slice(-2), sa = idx.filter(function (z) { return z > q; }).slice(0, 2); ben = tr.concat(sa); }
        else ben = idx.slice(Math.max(0, j - 2), j).concat(idx.slice(j + 1, j + 3));
        if (!ben.length) return; var v = ben.map(function (z) { return y[z]; }).sort(function (a, b) { return a - b; }); res[q] = y[q] - phanVi(v, v.length, 0.5); if (j >= 0) rs.push(res[q]); });
      rs.sort(function (a, b) { return a - b; }); var md = phanVi(rs, rs.length, 0.5), ad = rs.map(function (r) { return Math.abs(r - md); }).sort(function (a, b) { return a - b; });
      var sg = 1.4826 * phanVi(ad, ad.length, 0.5), ng = Math.max((k || 5) * sg, toiThieu || 0), moi = new Uint8Array(n), doi = false;
      for (i = 0; i < n; i++) if (res[i] != null && Math.abs(res[i]) > ng) moi[i] = 1;
      for (i = 0; i < n; i++) if (moi[i] !== bo[i]) doi = true;
      bo = moi; if (!doi) break;
    }
    return bo;
  }
  /* các mảng liền nhau (4 hướng) của mặt nạ: diện tích (ha), tâm (cột, hàng) có trọng số, số điểm ảnh; xếp giảm dần theo diện tích */
  function thanhPhan(mask, w, h, ra) {
    var nhan = new Int32Array(w * h), out = [], st = new Int32Array(w * h);
    for (var i0 = 0; i0 < w * h; i0++) {
      if (!mask[i0] || nhan[i0]) continue; var top = 0, id = out.length + 1, a = 0, cx = 0, cy = 0, n = 0; st[top++] = i0; nhan[i0] = id;
      while (top) { var i = st[--top], x = i % w, yy = (i / w) | 0, s = ra ? ra[yy] / 1e4 : 1; a += s; cx += s * (x + 0.5); cy += s * (yy + 0.5); n++;
        var ke = [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, yy > 0 ? i - w : -1, yy < h - 1 ? i + w : -1];
        for (var q = 0; q < 4; q++) { var j = ke[q]; if (j >= 0 && mask[j] && !nhan[j]) { nhan[j] = id; st[top++] = j; } } }
      out.push({ha: a, cx: cx / a, cy: cy / a, n: n});
    }
    return out.sort(function (p, q) { return q.ha - p.ha; });
  }
  function trungVi(a) { var v = []; for (var i = 0; i < a.length; i++) if (a[i] === a[i]) v.push(a[i]); v.sort(function (x, y) { return x - y; }); return phanVi(v, v.length, 0.5); }
  return {TEN_GOP: TEN_GOP, phanVi: phanVi, gop: gop, thongKe: thongKe, dienTich: dienTich, sen: sen, mk: mk, chuan: chuan, xuTheDiem: xuTheDiem, nuoc: nuoc, namGiua: namGiua, mkMua: mkMua, senMua: senMua, xuTheDiemMua: xuTheDiemMua, ngoaiLai: ngoaiLai, thanhPhan: thanhPhan, trungVi: trungVi};
})();
if (typeof module !== "undefined") module.exports = GSC;
