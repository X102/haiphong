/* =============================== BẢN 3.27: LÕI «ẢNH VỆ TINH THÀNH BẢN ĐỒ» (thuần JS, chạy được bằng node) =============================== */
/* Chuyển ảnh vệ tinh RGB độ phân giải cao thành bản đồ lớp phủ dạng vector theo quy trình thử nghiệm ngày 01/12/2026
   (tài liệu «quy_trinh_anh_ve_tinh_thanh_ban_do.html»), không dùng học máy có huấn luyện:
   ③ làm mờ Gauss 7 × 7 (σ = 1,4), đổi sang HSV theo thang OpenCV (H 0–179, S, V 0–255);
   ④ phân loại điểm ảnh bằng luật ngưỡng có thứ tự ưu tiên (mái xám < bóng < cây < mái sáng < mái xanh lam < mái đỏ);
   ⑤ siêu điểm ảnh SLIC (Achanta và cs., 2012) trên CIELAB: D = √(dc² + (ds/S)²·m²), k = 9000, m = 12, σ = 1, 10 vòng, gộp mảnh rời;
   ⑥ bỏ phiếu theo siêu điểm ảnh, luật cây trong bóng (p cây + p bóng > 0,55, p cây > 0,22, p mái đỏ < 0,3), luật giữ mái (> 0,5);
   ⑦ bóng → cây nếu mật độ cây trong cửa sổ 31 × 31 > 0,35, còn lại → đường; mái xám gộp vào mái sáng;
   ⑧ hình thái học: mái (đóng 5, mở 7, bỏ < 600 px), cây (đóng 9, mở 5, bỏ < 900 px, làm trơn Gauss σ = 4, ngưỡng 0,5);
   ⑨ khối nhà = hợp các mái (đóng 5, mở 5, bỏ < 900 px), lấp lỗ (< 9000 px, tỉ lệ cây < 0,25, không chạm biên), mở 5, cộng nhà số hoá tay;
   ⑩ đường bao ngoài (dò biên Moore) → hình chữ nhật bao nhỏ nhất (thước cặp xoay) khi độ chữ nhật > 0,84, ngược lại
      Douglas–Peucker với ε = min(max(0,008·P, 2), 4,5) px; ⑪ điểm đặt ký hiệu cây trên lưới so le; ⑫ thống kê diện tích.
   Khảo sát màu: K-means (khởi tạo k-means++) trên CIELAB của ảnh thu nhỏ; lấy mẫu màu trong cửa sổ 13 × 13.
   Mọi phép hình thái học dùng ảnh tích phân nên chạy O(N) bất kể cỡ phần tử cấu trúc; nhãn thành phần liên thông bằng ngăn xếp. */
var A2B = (function () {
  "use strict";
  var MAC = {
    mo: 7,
    xam: {s: 30, v0: 35, v1: 125}, bong: {v: 60}, cay: {h0: 35, h1: 85, s: 85, v: 150}, sang: {v: 175, s: 75},
    xanh: {h0: 95, h1: 130, s: 70, v: 60}, "do": {hLo: 20, hHi: 165, s: 80, v: 35},
    slic: {k: 9000, m: 12, sigma: 1, lap: 10},
    phieu: {toi: 0.55, cay: 0.22, doMax: 0.3, mai: 0.5},
    bong2: {cs: 31, cay: 0.35},
    mai: {dong: 5, mo: 7, dt: 600}, cay2: {dong: 9, mo: 5, dt: 900, sigma: 4},
    khoi: {dong: 5, mo: 5, dt: 900, lo: 9000, loCay: 0.25, mo2: 5},
    dg: {dtMai: 500, dtKhoi: 700, chuNhat: 0.84, eps: 0.008, eMin: 2, eMax: 4.5},
    kyHieu: {buoc: 46, co: 17}
  };
  function sao(o) { return JSON.parse(JSON.stringify(o)); }
  function tron(ts) {                                   // tham số người dùng đè lên mặc định (từng nhóm)
    var o = sao(MAC); if (!ts) return o;
    Object.keys(ts).forEach(function (k) { if (o[k] && typeof o[k] === "object" && ts[k] && typeof ts[k] === "object") Object.keys(ts[k]).forEach(function (q) { if (isFinite(+ts[k][q])) o[k][q] = +ts[k][q]; }); else if (isFinite(+ts[k])) o[k] = +ts[k]; });
    return o;
  }

  /* ---------------- làm mờ Gauss, HSV, CIELAB ---------------- */
  var BANG_NHO = {1: [1], 3: [0.25, 0.5, 0.25], 5: [0.0625, 0.25, 0.375, 0.25, 0.0625], 7: [0.03125, 0.109375, 0.21875, 0.28125, 0.21875, 0.109375, 0.03125]};   // nhân cố định của OpenCV khi σ ≤ 0
  function nhanGauss(k, sigma) {
    if (!(sigma > 0) && BANG_NHO[k]) return Float64Array.from(BANG_NHO[k]);
    var s = sigma > 0 ? sigma : 0.3 * ((k - 1) / 2 - 1) + 0.8, r = (k - 1) >> 1, g = new Float64Array(k), t = 0, i;
    for (i = 0; i < k; i++) { g[i] = Math.exp(-((i - r) * (i - r)) / (2 * s * s)); t += g[i]; }
    for (i = 0; i < k; i++) g[i] /= t; return g;
  }
  function phanXa(i, n) { if (n === 1) return 0; while (i < 0 || i >= n) { if (i < 0) i = -i; if (i >= n) i = 2 * n - 2 - i; } return i; }   // BORDER_REFLECT_101
  function moKenh(src, dst, w, h, nc, g) {             // làm mờ tách được trên nc kênh xen kẽ (Float32 trung gian)
    var r = (g.length - 1) >> 1, tmp = new Float32Array(w * h * nc), x, y, c, k, s, row, idx = new Int32Array(Math.max(w, h) + 2 * r);
    for (k = -r; k < w + r; k++) idx[k + r] = phanXa(k, w);
    for (y = 0; y < h; y++) { row = y * w; for (x = 0; x < w; x++) for (c = 0; c < nc; c++) { s = 0; for (k = -r; k <= r; k++) s += g[k + r] * src[(row + idx[x + k + r]) * nc + c]; tmp[(row + x) * nc + c] = s; } }
    for (k = -r; k < h + r; k++) idx[k + r] = phanXa(k, h);
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) for (c = 0; c < nc; c++) { s = 0; for (k = -r; k <= r; k++) s += g[k + r] * tmp[(idx[y + k + r] * w + x) * nc + c]; dst[(y * w + x) * nc + c] = s; }
  }
  function rgb3(rgba, N) { var o = new Uint8Array(N * 3); for (var i = 0; i < N; i++) { o[i * 3] = rgba[i * 4]; o[i * 3 + 1] = rgba[i * 4 + 1]; o[i * 3 + 2] = rgba[i * 4 + 2]; } return o; }
  function moRGB(rgb, w, h, k) { var o = new Uint8Array(w * h * 3), f = new Float32Array(w * h * 3); moKenh(rgb, f, w, h, 3, nhanGauss(k || 7, 0)); for (var i = 0; i < f.length; i++) o[i] = Math.max(0, Math.min(255, Math.round(f[i]))); return o; }
  function hsv(rgb, N) {                                // thang OpenCV 8 bit: H = h°/2 ∈ [0, 180), S = 255·(V − min)/V, V = max
    var H = new Uint8Array(N), S = new Uint8Array(N), V = new Uint8Array(N);
    for (var i = 0; i < N; i++) {
      var r = rgb[i * 3], g = rgb[i * 3 + 1], b = rgb[i * 3 + 2], v = r > g ? (r > b ? r : b) : (g > b ? g : b), m = r < g ? (r < b ? r : b) : (g < b ? g : b), d = v - m, hh = 0;
      V[i] = v; S[i] = v ? Math.round(255 * d / v) : 0;
      if (d) { hh = v === r ? 60 * (g - b) / d : v === g ? 120 + 60 * (b - r) / d : 240 + 60 * (r - g) / d; if (hh < 0) hh += 360; }
      var q = Math.round(hh / 2); H[i] = q >= 180 ? q - 180 : q;
    }
    return {H: H, S: S, V: V};
  }
  var LIN = (function () { var t = new Float64Array(256); for (var i = 0; i < 256; i++) { var c = i / 255; t[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); } return t; })();
  function fLab(t) { return t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116; }
  function lab1(r, g, b) {                              // sRGB 8 bit -> CIELAB (D65, 2°)
    var R = LIN[r], G = LIN[g], B = LIN[b], X = (0.4124564 * R + 0.3575761 * G + 0.1804375 * B) / 0.95047, Y = 0.2126729 * R + 0.7151522 * G + 0.0721750 * B, Z = (0.0193339 * R + 0.1191920 * G + 0.9503041 * B) / 1.08883;
    var fx = fLab(X), fy = fLab(Y), fz = fLab(Z); return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
  }
  function lab(rgb, N) { var o = new Float32Array(N * 3); for (var i = 0; i < N; i++) { var q = lab1(rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]); o[i * 3] = q[0]; o[i * 3 + 1] = q[1]; o[i * 3 + 2] = q[2]; } return o; }

  /* ---------------- ④ luật ngưỡng ---------------- */
  var LOP = ["duong", "do", "xanh", "sang", "cay", "bong", "xam"];    // 0 đường/sân/đất, 1 mái đỏ-nâu, 2 mái xanh lam, 3 mái sáng, 4 cây, 5 bóng, 6 mái xám
  function phanLoai(H, S, V, N, ts) {
    var o = tron(ts), c = new Uint8Array(N), X = o.xam, B = o.bong, C = o.cay, Sg = o.sang, Xa = o.xanh, D = o["do"];
    for (var i = 0; i < N; i++) {
      var h = H[i], s = S[i], v = V[i], k = 0;
      var red = (h <= D.hLo || h >= D.hHi) && s > D.s && v > D.v, veg = h >= C.h0 && h <= C.h1 && s > C.s && v < C.v;
      if (s < X.s && v > X.v0 && v < X.v1) k = 6;
      if (v < B.v && !veg && !red) k = 5;
      if (veg) k = 4;
      if (v > Sg.v && s < Sg.s) k = 3;
      if (h >= Xa.h0 && h <= Xa.h1 && s > Xa.s && v > Xa.v) k = 2;
      if (red) k = 1;
      c[i] = k;
    }
    return c;
  }

  /* ---------------- ⑤ SLIC ---------------- */
  function slicTao(labImg, w, h, ts) {
    var o = tron(ts).slic, N = w * h, L = new Float32Array(N * 3);
    if (o.sigma > 0) { var r = Math.max(1, Math.ceil(3 * o.sigma)); moKenh(labImg, L, w, h, 3, nhanGauss(2 * r + 1, o.sigma)); } else L.set(labImg);
    var S = Math.sqrt(N / Math.max(1, o.k)), nx = Math.max(1, Math.round(w / S)), ny = Math.max(1, Math.round(h / S)), nC = nx * ny;
    var cx = new Float64Array(nC), cy = new Float64Array(nC), c1 = new Float64Array(nC), c2 = new Float64Array(nC), c3 = new Float64Array(nC), j, i, k = 0;
    for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) {
      var x = Math.min(w - 1, Math.floor((i + 0.5) * w / nx)), y = Math.min(h - 1, Math.floor((j + 0.5) * h / ny)), p = (y * w + x) * 3;
      cx[k] = x; cy[k] = y; c1[k] = L[p]; c2[k] = L[p + 1]; c3[k] = L[p + 2]; k++;
    }
    return {w: w, h: h, N: N, L: L, S: Math.max(w / nx, h / ny), m: o.m, nC: nC, cx: cx, cy: cy, c1: c1, c2: c2, c3: c3, lbl: new Int32Array(N).fill(-1), d: new Float32Array(N), lap: 0, lapMax: o.lap};
  }
  function slicLap(st) {                                // một vòng: gán điểm ảnh cho tâm gần nhất trong cửa sổ 2S × 2S, rồi cập nhật tâm
    var w = st.w, h = st.h, L = st.L, d = st.d, lbl = st.lbl, S = st.S, q = (st.m / S) * (st.m / S), R = Math.ceil(S), k, x, y;
    d.fill(Infinity);
    for (k = 0; k < st.nC; k++) {
      var x0 = Math.max(0, Math.floor(st.cx[k] - R)), x1 = Math.min(w - 1, Math.ceil(st.cx[k] + R)), y0 = Math.max(0, Math.floor(st.cy[k] - R)), y1 = Math.min(h - 1, Math.ceil(st.cy[k] + R));
      var a = st.c1[k], b = st.c2[k], c = st.c3[k], kx = st.cx[k], ky = st.cy[k];
      for (y = y0; y <= y1; y++) { var dy = y - ky, dy2 = dy * dy * q, row = y * w;
        for (x = x0; x <= x1; x++) { var i = row + x, p = i * 3, e1 = L[p] - a, e2 = L[p + 1] - b, e3 = L[p + 2] - c, dx = x - kx, D = e1 * e1 + e2 * e2 + e3 * e3 + dx * dx * q + dy2;
          if (D < d[i]) { d[i] = D; lbl[i] = k; } } }
    }
    var n = new Float64Array(st.nC), sx = new Float64Array(st.nC), sy = new Float64Array(st.nC), s1 = new Float64Array(st.nC), s2 = new Float64Array(st.nC), s3 = new Float64Array(st.nC);
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) { var j = y * w + x, l = lbl[j]; if (l < 0) continue; n[l]++; sx[l] += x; sy[l] += y; s1[l] += L[j * 3]; s2[l] += L[j * 3 + 1]; s3[l] += L[j * 3 + 2]; }
    for (k = 0; k < st.nC; k++) if (n[k]) { st.cx[k] = sx[k] / n[k]; st.cy[k] = sy[k] / n[k]; st.c1[k] = s1[k] / n[k]; st.c2[k] = s2[k] / n[k]; st.c3[k] = s3[k] / n[k]; }
    st.lap++;
  }
  function slicXong(st) {                               // mỗi siêu điểm ảnh một vùng liên thông (4 hướng); mảnh < ½ cỡ trung bình gộp vào vùng kề
    var w = st.w, h = st.h, N = st.N, lbl = st.lbl, out = new Int32Array(N).fill(-1), minSz = Math.max(1, Math.floor(0.5 * N / st.nC)), stack = new Int32Array(N), ds = new Int32Array(N), n = 0, i;
    for (i = 0; i < N; i++) if (lbl[i] < 0) lbl[i] = 0;
    for (var s = 0; s < N; s++) {
      if (out[s] >= 0) continue;
      var l = lbl[s], top = 0, cnt = 0, ke = -1; stack[top++] = s; out[s] = n;
      while (top) { var p = stack[--top]; ds[cnt++] = p; var x = p % w, y = (p - x) / w;
        for (var t = 0; t < 4; t++) { var u = t === 0 ? (x > 0 ? p - 1 : -1) : t === 1 ? (x < w - 1 ? p + 1 : -1) : t === 2 ? (y > 0 ? p - w : -1) : (y < h - 1 ? p + w : -1);
          if (u < 0) continue; if (out[u] < 0 && lbl[u] === l) { out[u] = n; stack[top++] = u; } else if (out[u] >= 0 && out[u] !== n) ke = out[u]; } }
      if (cnt < minSz && ke >= 0) { for (var z = 0; z < cnt; z++) out[ds[z]] = ke; } else n++;
    }
    return {seg: out, n: n};
  }
  function slic(labImg, w, h, ts) { var st = slicTao(labImg, w, h, ts); while (st.lap < st.lapMax) slicLap(st); return slicXong(st); }

  /* ---------------- ⑥ bỏ phiếu, ⑦ bóng đổ ---------------- */
  function boPhieu(seg, nSeg, cls, N, ts) {
    var o = tron(ts).phieu, v = new Int32Array(nSeg * 7), tot = new Int32Array(nSeg), lab = new Uint8Array(nSeg), i, s, c;
    for (i = 0; i < N; i++) { v[seg[i] * 7 + cls[i]]++; tot[seg[i]]++; }
    for (s = 0; s < nSeg; s++) {
      var best = 0; for (c = 1; c < 7; c++) if (v[s * 7 + c] > v[s * 7 + best]) best = c;
      var t = Math.max(1, tot[s]), pC = v[s * 7 + 4] / t, pB = v[s * 7 + 5] / t, pD = v[s * 7 + 1] / t, pX = v[s * 7 + 2] / t;
      if (pC + pB > o.toi && pC > o.cay && pD < o.doMax) best = 4;
      if (best !== 1 && best !== 2) { if (pD > o.mai) best = 1; else if (pX > o.mai) best = 2; }
      lab[s] = best;
    }
    var out = new Uint8Array(N); for (i = 0; i < N; i++) out[i] = lab[seg[i]]; return out;
  }
  function tichPhan(m, w, h) { var I = new Int32Array((w + 1) * (h + 1)); for (var y = 0; y < h; y++) { var s = 0; for (var x = 0; x < w; x++) { s += m[y * w + x] ? 1 : 0; I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + s; } } return I; }
  function tong(I, w, x0, y0, x1, y1) { var W = w + 1; return I[(y1 + 1) * W + x1 + 1] - I[y0 * W + x1 + 1] - I[(y1 + 1) * W + x0] + I[y0 * W + x0]; }
  function matDo(m, w, h, k) {                          // tỉ lệ điểm ảnh = 1 trong cửa sổ k × k (cắt ở biên, như cv2.blur với BORDER_REFLECT xấp xỉ)
    var I = tichPhan(m, w, h), r = k >> 1, o = new Float32Array(w * h);
    for (var y = 0; y < h; y++) { var y0 = Math.max(0, y - r), y1 = Math.min(h - 1, y + r); for (var x = 0; x < w; x++) { var x0 = Math.max(0, x - r), x1 = Math.min(w - 1, x + r); o[y * w + x] = tong(I, w, x0, y0, x1, y1) / ((x1 - x0 + 1) * (y1 - y0 + 1)); } }
    return o;
  }
  function ganBong(cl, w, h, ts) {
    var o = tron(ts).bong2, N = w * h, cay = new Uint8Array(N), i, ra = new Uint8Array(cl);
    for (i = 0; i < N; i++) cay[i] = cl[i] === 4 ? 1 : 0;
    var rho = matDo(cay, w, h, o.cs), nC = 0, nD = 0;
    for (i = 0; i < N; i++) { if (ra[i] === 5) { if (rho[i] > o.cay) { ra[i] = 4; nC++; } else { ra[i] = 0; nD++; } } else if (ra[i] === 6) ra[i] = 3; }
    return {cl: ra, rho: rho, sangCay: nC, sangDuong: nD};
  }

  /* ---------------- ⑧ hình thái học, thành phần liên thông ---------------- */
  function dien(m, w, h, k) { if (k <= 1) return new Uint8Array(m); var I = tichPhan(m, w, h), r = k >> 1, o = new Uint8Array(w * h);
    for (var y = 0; y < h; y++) { var y0 = Math.max(0, y - r), y1 = Math.min(h - 1, y + r); for (var x = 0; x < w; x++) o[y * w + x] = tong(I, w, Math.max(0, x - r), y0, Math.min(w - 1, x + r), y1) > 0 ? 1 : 0; } return o; }
  function co(m, w, h, k) { if (k <= 1) return new Uint8Array(m); var I = tichPhan(m, w, h), r = k >> 1, o = new Uint8Array(w * h);   // ngoài biên coi như 1 (như OpenCV)
    for (var y = 0; y < h; y++) { var y0 = Math.max(0, y - r), y1 = Math.min(h - 1, y + r); for (var x = 0; x < w; x++) { var x0 = Math.max(0, x - r), x1 = Math.min(w - 1, x + r); o[y * w + x] = tong(I, w, x0, y0, x1, y1) === (x1 - x0 + 1) * (y1 - y0 + 1) ? 1 : 0; } } return o; }
  function dong(m, w, h, k) { return co(dien(m, w, h, k), w, h, k); }
  function moHT(m, w, h, k) { return dien(co(m, w, h, k), w, h, k); }
  function nhan(m, w, h, tam) {                         // thành phần liên thông (tam: 8 hướng) -> {L (0 = nền, 1..n), n, dt[1..n]}
    var N = w * h, L = new Int32Array(N), st = new Int32Array(N), dt = [0], n = 0;
    for (var s = 0; s < N; s++) {
      if (!m[s] || L[s]) continue; n++; var top = 0, c = 0; st[top++] = s; L[s] = n;
      while (top) { var p = st[--top]; c++; var x = p % w, y = (p - x) / w;
        for (var dy = -1; dy <= 1; dy++) { var yy = y + dy; if (yy < 0 || yy >= h) continue;
          for (var dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; if (!tam && dx && dy) continue; var xx = x + dx; if (xx < 0 || xx >= w) continue; var u = yy * w + xx; if (m[u] && !L[u]) { L[u] = n; st[top++] = u; } } } }
      dt.push(c);
    }
    return {L: L, n: n, dt: dt};
  }
  function locDT(m, w, h, minA) { var C = nhan(m, w, h, true), o = new Uint8Array(w * h); for (var i = 0; i < o.length; i++) if (C.L[i] && C.dt[C.L[i]] >= minA) o[i] = 1; return o; }
  function sach(m, w, h, kMo, minA, kDong) { var a = m; if (kDong) a = dong(a, w, h, kDong); if (kMo) a = moHT(a, w, h, kMo); return locDT(a, w, h, minA); }
  function lamTron(m, w, h, sigma) { var r = Math.max(1, Math.round(4 * sigma)), f = new Float32Array(w * h), o = new Uint8Array(w * h), i; for (i = 0; i < f.length; i++) f[i] = m[i] ? 1 : 0;
    var g = new Float32Array(w * h); moKenh(f, g, w, h, 1, nhanGauss(2 * r + 1, sigma)); for (i = 0; i < o.length; i++) o[i] = g[i] > 0.5 ? 1 : 0; return o; }
  function lamSach(cl, w, h, ts) {
    var o = tron(ts), N = w * h, mai = {}, c;
    [1, 2, 3].forEach(function (k) { var m = new Uint8Array(N); for (var i = 0; i < N; i++) m[i] = cl[i] === k ? 1 : 0; mai[k] = sach(m, w, h, o.mai.mo, o.mai.dt, o.mai.dong); });
    var cay = new Uint8Array(N); for (c = 0; c < N; c++) cay[c] = cl[c] === 4 ? 1 : 0;
    cay = lamTron(sach(cay, w, h, o.cay2.mo, o.cay2.dt, o.cay2.dong), w, h, o.cay2.sigma);
    return {mai: mai, cay: cay};
  }

  /* ---------------- ⑨ khối nhà, lấp lỗ, số hoá tay ---------------- */
  function toDaGiac(vongs, w, h, m) {                   // tô các đa giác (toạ độ điểm ảnh, mỗi đa giác một mảng vòng) vào mặt nạ m (chẵn – lẻ trong từng đa giác)
    m = m || new Uint8Array(w * h);
    vongs.forEach(function (pg) {
      var canh = []; pg.forEach(function (r) { for (var k = 0; k < r.length; k++) { var a = r[k], b = r[(k + 1) % r.length]; if (a[0] !== b[0] || a[1] !== b[1]) canh.push([a[0], a[1], b[0], b[1]]); } });
      var yMin = Infinity, yMax = -Infinity; canh.forEach(function (c) { yMin = Math.min(yMin, c[1], c[3]); yMax = Math.max(yMax, c[1], c[3]); });
      for (var j = Math.max(0, Math.floor(yMin)); j <= Math.min(h - 1, Math.ceil(yMax)); j++) { var y = j + 0.5, xs = [];
        canh.forEach(function (c) { if ((c[1] <= y) !== (c[3] <= y)) xs.push(c[0] + (y - c[1]) * (c[2] - c[0]) / (c[3] - c[1])); }); xs.sort(function (a, b) { return a - b; });
        for (var k = 0; k + 1 < xs.length; k += 2) { var i0 = Math.max(0, Math.ceil(xs[k] - 0.5)), i1 = Math.min(w - 1, Math.floor(xs[k + 1] - 0.5)); for (var i = i0; i <= i1; i++) m[j * w + i] = 1; } }
    });
    return m;
  }
  function khoiNha(mai, cl, w, h, ts, them) {
    var o = tron(ts).khoi, N = w * h, u = new Uint8Array(N), i;
    for (i = 0; i < N; i++) u[i] = mai[1][i] || mai[2][i] || mai[3][i] ? 1 : 0;
    u = sach(u, w, h, o.mo, o.dt, o.dong);
    var nen = new Uint8Array(N); for (i = 0; i < N; i++) nen[i] = u[i] ? 0 : 1;
    var C = nhan(nen, w, h, false), n = C.n, cham = new Uint8Array(n + 1), cay = new Int32Array(n + 1), x, y;
    for (x = 0; x < w; x++) { cham[C.L[x]] = 1; cham[C.L[(h - 1) * w + x]] = 1; }
    for (y = 0; y < h; y++) { cham[C.L[y * w]] = 1; cham[C.L[y * w + w - 1]] = 1; }
    for (i = 0; i < N; i++) if (C.L[i] && cl[i] === 4) cay[C.L[i]]++;
    var lap = new Uint8Array(N), nLo = 0, dtLo = 0, chon = new Uint8Array(n + 1);
    for (var k = 1; k <= n; k++) if (!cham[k] && C.dt[k] < o.lo && cay[k] / C.dt[k] < o.loCay) { chon[k] = 1; nLo++; dtLo += C.dt[k]; }
    for (i = 0; i < N; i++) if (chon[C.L[i]]) { u[i] = 1; lap[i] = 1; }
    u = moHT(u, w, h, o.mo2);
    var tay = them ? toDaGiac(them, w, h) : null, dtTay = 0;
    if (tay) for (i = 0; i < N; i++) if (tay[i]) { if (!u[i]) dtTay++; u[i] = 1; }
    return {khoi: u, lap: lap, nLo: nLo, dtLo: dtLo, tay: tay, dtTay: dtTay};
  }

  /* ---------------- ⑩ đường bao và đa giác hoá ---------------- */
  var DX = [1, 1, 0, -1, -1, -1, 0, 1], DY = [0, 1, 1, 1, 0, -1, -1, -1];   // 8 hướng theo chiều kim đồng hồ (trục y hướng xuống)
  function doBien(L, id, w, h, s) {                     // dò biên Moore bao ngoài thành phần id, bắt đầu ở điểm ảnh đầu tiên theo thứ tự quét s
    var pts = [], x0 = s % w, y0 = (s - x0) / w, cx = x0, cy = y0, dir = 4, an = function (x, y) { return x >= 0 && y >= 0 && x < w && y < h && L[y * w + x] === id; };
    pts.push([x0, y0]); var buoc = 0, max = 4 * w * h + 8;
    for (;;) {
      var tim = -1; for (var t = 0; t < 8; t++) { var d = (dir + 1 + t) % 8; if (an(cx + DX[d], cy + DY[d])) { tim = d; break; } }   // quét theo chiều kim đồng hồ từ hướng sau hướng quay lui
      if (tim < 0) break;                                // điểm ảnh lẻ
      cx += DX[tim]; cy += DY[tim]; dir = (tim + 4) % 8;
      if (cx === x0 && cy === y0) { if (pts.length > 1) { var t2 = -1; for (var u = 0; u < 8; u++) { var e = (dir + 1 + u) % 8; if (an(cx + DX[e], cy + DY[e])) { t2 = e; break; } }
        if (t2 < 0 || (cx + DX[t2] === pts[1][0] && cy + DY[t2] === pts[1][1])) break; } }
      pts.push([cx, cy]); if (++buoc > max) break;
    }
    return pts;
  }
  function dtVong(p) { var a = 0; for (var i = 0, n = p.length; i < n; i++) { var q = p[i], r = p[(i + 1) % n]; a += q[0] * r[1] - r[0] * q[1]; } return Math.abs(a) / 2; }
  function chuVi(p) { var s = 0; for (var i = 0, n = p.length; i < n; i++) { var q = p[i], r = p[(i + 1) % n]; s += Math.hypot(r[0] - q[0], r[1] - q[1]); } return s; }
  function bao(p) {                                     // bao lồi (chuỗi đơn điệu)
    var a = p.slice().sort(function (u, v) { return u[0] - v[0] || u[1] - v[1]; }), cr = function (o, u, v) { return (u[0] - o[0]) * (v[1] - o[1]) - (u[1] - o[1]) * (v[0] - o[0]); }, lo = [], hi = [], i;
    for (i = 0; i < a.length; i++) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], a[i]) <= 0) lo.pop(); lo.push(a[i]); }
    for (i = a.length - 1; i >= 0; i--) { while (hi.length >= 2 && cr(hi[hi.length - 2], hi[hi.length - 1], a[i]) <= 0) hi.pop(); hi.push(a[i]); }
    lo.pop(); hi.pop(); return lo.concat(hi);
  }
  function hcnNhoNhat(p) {                              // hình chữ nhật bao có diện tích nhỏ nhất (một cạnh trùng một cạnh của bao lồi)
    var hl = bao(p); if (hl.length < 3) return {pts: hl, dt: 0};
    var tot = null;
    for (var i = 0; i < hl.length; i++) {
      var a = hl[i], b = hl[(i + 1) % hl.length], ex = b[0] - a[0], ey = b[1] - a[1], l = Math.hypot(ex, ey); if (!l) continue; ex /= l; ey /= l;
      var u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
      for (var k = 0; k < hl.length; k++) { var dx = hl[k][0] - a[0], dy = hl[k][1] - a[1], u = dx * ex + dy * ey, v = -dx * ey + dy * ex; if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v; }
      var dt = (u1 - u0) * (v1 - v0);
      if (!tot || dt < tot.dt) tot = {dt: dt, a: a, ex: ex, ey: ey, u0: u0, u1: u1, v0: v0, v1: v1};
    }
    var P = function (u, v) { return [tot.a[0] + u * tot.ex - v * tot.ey, tot.a[1] + u * tot.ey + v * tot.ex]; };
    return {pts: [P(tot.u0, tot.v0), P(tot.u1, tot.v0), P(tot.u1, tot.v1), P(tot.u0, tot.v1)], dt: tot.dt};
  }
  function dpMo(p, eps) {                               // Douglas–Peucker trên đường hở
    if (p.length < 3) return p.slice(); var keep = new Uint8Array(p.length), st = [[0, p.length - 1]]; keep[0] = keep[p.length - 1] = 1;
    while (st.length) { var s = st.pop(), a = p[s[0]], b = p[s[1]], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), dm = -1, im = -1;
      for (var i = s[0] + 1; i < s[1]; i++) { var d = L ? Math.abs(dy * p[i][0] - dx * p[i][1] + b[0] * a[1] - b[1] * a[0]) / L : Math.hypot(p[i][0] - a[0], p[i][1] - a[1]); if (d > dm) { dm = d; im = i; } }
      if (dm > eps && im > 0) { keep[im] = 1; st.push([s[0], im], [im, s[1]]); } }
    return p.filter(function (_, i) { return keep[i]; });
  }
  function dpKin(p, eps) {                              // đường khép kín: tách tại điểm xa điểm đầu nhất
    if (p.length < 4) return p.slice(); var im = 0, dm = -1;
    for (var i = 1; i < p.length; i++) { var d = Math.hypot(p[i][0] - p[0][0], p[i][1] - p[0][1]); if (d > dm) { dm = d; im = i; } }
    var a = dpMo(p.slice(0, im + 1), eps), b = dpMo(p.slice(im).concat([p[0]]), eps);
    return a.slice(0, -1).concat(b.slice(0, -1));
  }
  function daGiacHoa(m, w, h, minA, ts) {
    var o = tron(ts).dg, C = nhan(m, w, h, true), dau = new Int32Array(C.n + 1).fill(-1), out = [];
    for (var i = 0; i < w * h; i++) { var l = C.L[i]; if (l && dau[l] < 0) dau[l] = i; }
    for (var k = 1; k <= C.n; k++) {
      var p = doBien(C.L, k, w, h, dau[k]), A = dtVong(p); if (A < minA) continue;
      var R = hcnNhoNhat(p), r = R.dt ? A / R.dt : 0, P = chuVi(p), q, kieu;
      if (r > o.chuNhat) { q = R.pts; kieu = "hcn"; } else { var eps = Math.min(Math.max(o.eps * P, o.eMin), o.eMax); q = dpKin(p, eps); kieu = "dp"; }
      out.push({pts: q, goc: p.length, kieu: kieu, dt: A, chuNhat: r, px: C.dt[k], id: k});
    }
    return out;
  }
  function kyHieuCay(cay, w, h, ts) {                   // tâm ký hiệu cây: lưới so le trong tán đã co
    var o = tron(ts).kyHieu, m = co(cay, w, h, o.co), out = [], b = o.buoc;
    for (var j = 0, y = b / 2; y < h; y += b * Math.sqrt(3) / 2, j++) for (var x = (j % 2 ? b : b / 2); x < w; x += b) { var xi = Math.round(x), yi = Math.round(y); if (xi < w && yi < h && m[yi * w + xi]) out.push([xi, yi]); }
    return out;
  }

  /* ---------------- khảo sát màu, lấy mẫu màu ---------------- */
  function thuNho(rgba, w, h, w2, h2) {                 // thu nhỏ theo trung bình vùng -> Uint8 RGB w2 × h2
    var o = new Uint8Array(w2 * h2 * 3);
    for (var y = 0; y < h2; y++) { var ya = Math.floor(y * h / h2), yb = Math.max(ya + 1, Math.floor((y + 1) * h / h2));
      for (var x = 0; x < w2; x++) { var xa = Math.floor(x * w / w2), xb = Math.max(xa + 1, Math.floor((x + 1) * w / w2)), s0 = 0, s1 = 0, s2 = 0, n = 0;
        for (var yy = ya; yy < yb; yy++) for (var xx = xa; xx < xb; xx++) { var p = (yy * w + xx) * 4; s0 += rgba[p]; s1 += rgba[p + 1]; s2 += rgba[p + 2]; n++; }
        o[(y * w2 + x) * 3] = Math.round(s0 / n); o[(y * w2 + x) * 3 + 1] = Math.round(s1 / n); o[(y * w2 + x) * 3 + 2] = Math.round(s2 / n); } }
    return o;
  }
  function ngauNhien(seed) { var s = seed >>> 0 || 1; return function () { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 1e9) / 1e9; }; }
  function kmeans(rgb, N, K, lan, seed) {               // K-means trên CIELAB (k-means++), giữ lời giải có J nhỏ nhất
    var X = lab(rgb, N), rnd = ngauNhien(seed || 7), tot = null;
    for (var r = 0; r < (lan || 4); r++) {
      var C = new Float64Array(K * 3), d2 = new Float64Array(N).fill(Infinity), i, k, j, f = Math.floor(rnd() * N);
      C[0] = X[f * 3]; C[1] = X[f * 3 + 1]; C[2] = X[f * 3 + 2];
      for (k = 1; k < K; k++) { var s = 0; for (i = 0; i < N; i++) { var e0 = X[i * 3] - C[(k - 1) * 3], e1 = X[i * 3 + 1] - C[(k - 1) * 3 + 1], e2 = X[i * 3 + 2] - C[(k - 1) * 3 + 2], d = e0 * e0 + e1 * e1 + e2 * e2; if (d < d2[i]) d2[i] = d; s += d2[i]; }
        var t = rnd() * s; for (i = 0; i < N && (t -= d2[i]) > 0; i++); i = Math.min(N - 1, i); C[k * 3] = X[i * 3]; C[k * 3 + 1] = X[i * 3 + 1]; C[k * 3 + 2] = X[i * 3 + 2]; }
      var a = new Int32Array(N), J = 0;
      for (var it = 0; it < 40; it++) {
        J = 0; var doi = 0;
        for (i = 0; i < N; i++) { var b = 0, db = Infinity; for (k = 0; k < K; k++) { var u0 = X[i * 3] - C[k * 3], u1 = X[i * 3 + 1] - C[k * 3 + 1], u2 = X[i * 3 + 2] - C[k * 3 + 2], dd = u0 * u0 + u1 * u1 + u2 * u2; if (dd < db) { db = dd; b = k; } } if (a[i] !== b) doi++; a[i] = b; J += db; }
        var S = new Float64Array(K * 3), n = new Float64Array(K);
        for (i = 0; i < N; i++) { k = a[i]; n[k]++; for (j = 0; j < 3; j++) S[k * 3 + j] += X[i * 3 + j]; }
        for (k = 0; k < K; k++) if (n[k]) for (j = 0; j < 3; j++) C[k * 3 + j] = S[k * 3 + j] / n[k];
        if (!doi && it) break;
      }
      if (!tot || J < tot.J) tot = {J: J, a: a.slice(), C: C.slice()};
    }
    var cnt = new Float64Array(K), sr = new Float64Array(K * 3);
    for (var q = 0; q < N; q++) { var c = tot.a[q]; cnt[c]++; for (var z = 0; z < 3; z++) sr[c * 3 + z] += rgb[q * 3 + z]; }
    var cum = []; for (var kk = 0; kk < K; kk++) cum.push({k: kk, ti: cnt[kk] / N, rgb: cnt[kk] ? [0, 1, 2].map(function (z) { return Math.round(sr[kk * 3 + z] / cnt[kk]); }) : [0, 0, 0], lab: [tot.C[kk * 3], tot.C[kk * 3 + 1], tot.C[kk * 3 + 2]]});
    cum.sort(function (u, v) { return v.ti - u.ti; });
    return {cum: cum, nhan: tot.a, J: tot.J};
  }
  function mauTai(rgb, w, h, x, y, r) {                 // trung bình RGB trong cửa sổ (2r + 1)² và HSV của màu trung bình
    r = r == null ? 6 : r; var s = [0, 0, 0], n = 0;
    for (var yy = Math.max(0, y - r); yy <= Math.min(h - 1, y + r); yy++) for (var xx = Math.max(0, x - r); xx <= Math.min(w - 1, x + r); xx++) { var p = (yy * w + xx) * 3; s[0] += rgb[p]; s[1] += rgb[p + 1]; s[2] += rgb[p + 2]; n++; }
    var m = s.map(function (v) { return Math.round(v / Math.max(1, n)); }), q = hsv(Uint8Array.from(m), 1);
    return {rgb: m, h: q.H[0], s: q.S[0], v: q.V[0], lop: phanLoai(q.H, q.S, q.V, 1)[0]};
  }

  /* ---------------- toàn bộ quy trình (đồng bộ) ---------------- */
  function lopCuoi(S) {                                  // 0 đường/sân/đất, 1 mái đỏ, 2 mái xanh, 3 mái bằng/sáng/xám, 4 cây; 255 ngoài vùng
    var N = S.N, o = new Uint8Array(N);
    for (var i = 0; i < N; i++) { var k = 0; if (S.cay[i]) k = 4; if (S.khoi[i]) k = 3; if (S.mai[1][i]) k = 1; else if (S.mai[2][i]) k = 2; if (S.vung && !S.vung[i]) k = 255; o[i] = k; }
    return o;
  }
  function thongKe(lop, N) { var n = [0, 0, 0, 0, 0], t = 0; for (var i = 0; i < N; i++) { var k = lop[i]; if (k < 5) { n[k]++; t++; } } return {n: n, tong: t, ti: n.map(function (v) { return t ? v / t : 0; })}; }
  function chayHet(rgba, w, h, ts, o) {                  // o: {them: đa giác số hoá tay (toạ độ điểm ảnh), vung: Uint8 mặt nạ trong vùng}
    o = o || {}; var N = w * h, S = {w: w, h: h, N: N, ts: tron(ts), vung: o.vung || null}, t0 = Date.now();
    S.rgb = rgb3(rgba, N); S.rgbM = moRGB(S.rgb, w, h, S.ts.mo); S.hsv = hsv(S.rgbM, N);
    S.cls = phanLoai(S.hsv.H, S.hsv.S, S.hsv.V, N, S.ts);
    var sl = slic(lab(S.rgb, N), w, h, S.ts); S.seg = sl.seg; S.nSeg = sl.n;
    S.cl6 = boPhieu(S.seg, S.nSeg, S.cls, N, S.ts);
    var gb = ganBong(S.cl6, w, h, S.ts); S.cl7 = gb.cl; S.rho = gb.rho; S.sangCay = gb.sangCay; S.sangDuong = gb.sangDuong;
    var ls = lamSach(S.cl7, w, h, S.ts); S.mai = ls.mai; S.cay = ls.cay;
    var kn = khoiNha(S.mai, S.cl7, w, h, S.ts, o.them); S.khoi = kn.khoi; S.lap = kn.lap; S.nLo = kn.nLo; S.dtLo = kn.dtLo; S.tay = kn.tay; S.dtTay = kn.dtTay;
    S.dg = {mai: {}, khoi: daGiacHoa(S.khoi, w, h, S.ts.dg.dtKhoi, S.ts)};
    [1, 2].forEach(function (k) { S.dg.mai[k] = daGiacHoa(S.mai[k], w, h, S.ts.dg.dtMai, S.ts); });
    S.kyHieu = kyHieuCay(S.cay, w, h, S.ts);
    S.lop = lopCuoi(S); S.tk = thongKe(S.lop, N); S.ms = Date.now() - t0;
    return S;
  }
  return {MAC: MAC, tron: tron, LOP: LOP, nhanGauss: nhanGauss, moRGB: moRGB, rgb3: rgb3, hsv: hsv, lab: lab, lab1: lab1, phanLoai: phanLoai, slicTao: slicTao, slicLap: slicLap, slicXong: slicXong, slic: slic,
    boPhieu: boPhieu, ganBong: ganBong, matDo: matDo, dien: dien, co: co, dong: dong, moHT: moHT, nhan: nhan, locDT: locDT, sach: sach, lamTron: lamTron, lamSach: lamSach, toDaGiac: toDaGiac, khoiNha: khoiNha,
    doBien: doBien, dtVong: dtVong, chuVi: chuVi, bao: bao, hcnNhoNhat: hcnNhoNhat, dpMo: dpMo, dpKin: dpKin, daGiacHoa: daGiacHoa, kyHieuCay: kyHieuCay, thuNho: thuNho, kmeans: kmeans, mauTai: mauTai,
    lopCuoi: lopCuoi, thongKe: thongKe, chayHet: chayHet};
})();
if (typeof module !== "undefined") module.exports = {A2B: A2B};
