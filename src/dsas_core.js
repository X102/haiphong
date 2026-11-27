/* =============================== BẢN 3.22: LÕI ĐO DỊCH CHUYỂN ĐƯỜNG BỜ KIỂU DSAS (hàm thuần, kiểm thử bằng node) =============================== */
/* Theo cách của DSAS (Digital Shoreline Analysis System, USGS; Himmelstoss et al., 2021): đường bờ từng thời điểm, một đường cơ sở,
   các mặt cắt vuông góc với đường cơ sở cách đều nhau; trên mỗi mặt cắt đo khoảng cách từ đường cơ sở tới từng đường bờ rồi tính
   NSM (dịch chuyển thực, cuối − đầu), SCE (biên độ dao động lớn nhất), EPR (tốc độ điểm đầu – điểm cuối), LRR (tốc độ hồi quy tuyến
   tính, kèm R², sai số chuẩn, khoảng tin cậy 95 %).
   Mọi toạ độ ở đây là toạ độ lưới: tâm điểm ảnh (c, r) nằm ở (c + 0.5, r + 0.5); khoảng cách tính bằng điểm ảnh (nhân với kích thước
   điểm ảnh mặt đất để ra mét). Dấu: dương = đường bờ tiến về phía nước (bồi tụ, nước rút), âm = lùi về phía đất (xói lở, nước lấn). */
var DSAS = (function () {
  // ---------- ① làm sạch mặt nạ nước: bỏ mảng nước nhỏ (ao, ruộng ngập) và lấp lỗ đất nhỏ trong nước (thuyền, bãi nhỏ)
  function locMang(m, w, h, minPx) {                     // m: Uint8Array 1 nước, 0 đất, khác: không có dữ liệu -> bản sao đã lọc
    var o = new Uint8Array(m), seen = new Uint8Array(w * h), q = new Int32Array(w * h);
    for (var lap = 0; lap < 2; lap++) {                    // lần 0: mảng nước nhỏ -> đất; lần 1: lỗ đất nhỏ -> nước
      var giaTri = lap === 0 ? 1 : 0, doi = lap === 0 ? 0 : 1; seen.fill(0);
      for (var s = 0; s < w * h; s++) {
        if (seen[s] || o[s] !== giaTri) continue;
        var dau = 0, cuoi = 0, cham = false; q[cuoi++] = s; seen[s] = 1;
        while (dau < cuoi) { var i = q[dau++], x = i % w, y = (i / w) | 0;
          if (x === 0 || y === 0 || x === w - 1 || y === h - 1) cham = true;
          var lc = [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1];
          for (var k = 0; k < 4; k++) { var j = lc[k]; if (j < 0) continue; if (o[j] !== 0 && o[j] !== 1) cham = true; if (!seen[j] && o[j] === giaTri) { seen[j] = 1; q[cuoi++] = j; } } }
        if (cuoi < minPx && !(lap === 1 && cham)) for (var t = 0; t < cuoi; t++) o[q[t]] = doi;   // lỗ đất chạm biên/không dữ liệu thì giữ (có thể là đất liền bị cắt)
      }
    }
    return o;
  }
  // ---------- ② đường đồng mức (marching squares) trên trường giá trị tại tâm điểm ảnh; NaN: không vẽ qua
  function duongDong(v, w, h, muc) {
    var seg = [];
    function noi(a, b, va, vb, ax, ay, bx, by) { var t = (muc - va) / (vb - va); return [ax + (bx - ax) * t, ay + (by - ay) * t]; }
    for (var r = 0; r < h - 1; r++) for (var c = 0; c < w - 1; c++) {
      var i = r * w + c, a = v[i], b = v[i + 1], d = v[i + w + 1], e = v[i + w];   // a: trên trái, b: trên phải, d: dưới phải, e: dưới trái
      if (a !== a || b !== b || d !== d || e !== e) continue;
      var k = (a >= muc ? 8 : 0) | (b >= muc ? 4 : 0) | (d >= muc ? 2 : 0) | (e >= muc ? 1 : 0); if (k === 0 || k === 15) continue;
      var x0 = c + 0.5, y0 = r + 0.5, x1 = x0 + 1, y1 = y0 + 1;
      var T = function () { return noi(0, 0, a, b, x0, y0, x1, y0); }, R = function () { return noi(0, 0, b, d, x1, y0, x1, y1); },
          B = function () { return noi(0, 0, e, d, x0, y1, x1, y1); }, L = function () { return noi(0, 0, a, e, x0, y0, x0, y1); };
      switch (k) {
        case 1: case 14: seg.push([L(), B()]); break;
        case 2: case 13: seg.push([B(), R()]); break;
        case 3: case 12: seg.push([L(), R()]); break;
        case 4: case 11: seg.push([T(), R()]); break;
        case 6: case 9: seg.push([T(), B()]); break;
        case 7: case 8: seg.push([L(), T()]); break;
        case 5: case 10: { var tb = (a + b + d + e) / 4, giua = tb >= muc;                 // điểm yên ngựa: theo giá trị trung tâm
          if ((k === 5) === giua) { seg.push([L(), T()]); seg.push([B(), R()]); } else { seg.push([L(), B()]); seg.push([T(), R()]); } break; }
      }
    }
    return noiDoan(seg);
  }
  function noiDoan(seg) {                                 // nối các đoạn có chung đầu mút thành đường gấp khúc
    var key = function (p) { return Math.round(p[0] * 1e4) + "," + Math.round(p[1] * 1e4); }, dau = new Map(), dung = new Uint8Array(seg.length), out = [];
    for (var i = 0; i < seg.length; i++) for (var e = 0; e < 2; e++) { var kk = key(seg[i][e]), a = dau.get(kk); if (a) a.push(i * 2 + e); else dau.set(kk, [i * 2 + e]); }
    function ke(p, bo) { var a = dau.get(key(p)) || []; for (var j = 0; j < a.length; j++) { var s = a[j] >> 1; if (!dung[s] && s !== bo) return a[j]; } return -1; }
    for (var s = 0; s < seg.length; s++) {
      if (dung[s]) continue; dung[s] = 1; var pl = [seg[s][0], seg[s][1]];
      for (var huong = 0; huong < 2; huong++) {
        while (true) { var cuoi = huong === 0 ? pl[pl.length - 1] : pl[0], n = ke(cuoi, -1); if (n < 0) break; var sn = n >> 1, en = n & 1; dung[sn] = 1; var p = seg[sn][1 - en];
          if (huong === 0) pl.push(p); else pl.unshift(p); }
      }
      out.push(pl);
    }
    return out;
  }
  function dai(pl) { var s = 0; for (var i = 1; i < pl.length; i++) s += Math.hypot(pl[i][0] - pl[i - 1][0], pl[i][1] - pl[i - 1][1]); return s; }
  function kin(pl) { return pl.length > 3 && Math.hypot(pl[0][0] - pl[pl.length - 1][0], pl[0][1] - pl[pl.length - 1][1]) < 1e-6; }
  // ---------- ③ làm trơn trường giá trị (trung bình trượt hộp, bỏ NaN), làm trơn đường gấp khúc
  function lamMin(v, w, h, r) {
    if (!(r >= 1)) return Float32Array.from(v); var tmp = new Float32Array(w * h), out = new Float32Array(w * h);
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) { var s = 0, n = 0; for (var k = Math.max(0, x - r); k <= Math.min(w - 1, x + r); k++) { var a = v[y * w + k]; if (a === a) { s += a; n++; } } tmp[y * w + x] = n ? s / n : NaN; }
    for (var y2 = 0; y2 < h; y2++) for (var x2 = 0; x2 < w; x2++) { var s2 = 0, n2 = 0; for (var k2 = Math.max(0, y2 - r); k2 <= Math.min(h - 1, y2 + r); k2++) { var b = tmp[k2 * w + x2]; if (b === b) { s2 += b; n2++; } } out[y2 * w + x2] = v[y2 * w + x2] === v[y2 * w + x2] && n2 ? s2 / n2 : NaN; }
    return out;
  }
  function tronDuong(pl, k) {                             // trung bình trượt cửa sổ 2k + 1 điểm (đường kín: vòng quanh)
    if (k < 1 || pl.length < 3) return pl.slice(); var n = pl.length, kn = kin(pl), out = [];
    for (var i = 0; i < n; i++) { var sx = 0, sy = 0, m = 0;
      for (var j = -k; j <= k; j++) { var t = i + j; if (kn) t = ((t % (n - 1)) + (n - 1)) % (n - 1); else if (t < 0 || t >= n) continue; sx += pl[t][0]; sy += pl[t][1]; m++; }
      out.push([sx / m, sy / m]); }
    if (!kn) { out[0] = pl[0].slice(); out[n - 1] = pl[n - 1].slice(); } else out[n - 1] = out[0].slice();
    return out;
  }
  function lamThua(pl, buoc) {                            // lấy mẫu đều theo chiều dài -> [{p, t (tiếp tuyến đơn vị), s}]
    var out = [], L = dai(pl); if (L < buoc) return out; var acc = [0];
    for (var i = 1; i < pl.length; i++) acc.push(acc[i - 1] + Math.hypot(pl[i][0] - pl[i - 1][0], pl[i][1] - pl[i - 1][1]));
    var j = 1, du = (L % buoc) / 2;
    for (var s = du; s <= L; s += buoc) {
      while (j < pl.length - 1 && acc[j] < s) j++;
      var a = pl[j - 1], b = pl[j], dd = acc[j] - acc[j - 1], f = dd > 0 ? (s - acc[j - 1]) / dd : 0, p = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
      var s0 = Math.max(0, s - buoc / 2), s1 = Math.min(L, s + buoc / 2), p0 = viTri(pl, acc, s0), p1 = viTri(pl, acc, s1), tx = p1[0] - p0[0], ty = p1[1] - p0[1], tl = Math.hypot(tx, ty) || 1;
      out.push({p: p, t: [tx / tl, ty / tl], s: s});
    }
    return out;
  }
  function viTri(pl, acc, s) { var j = 1; while (j < pl.length - 1 && acc[j] < s) j++; var a = pl[j - 1], b = pl[j], dd = acc[j] - acc[j - 1], f = dd > 0 ? (s - acc[j - 1]) / dd : 0; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; }
  function lay(v, w, h, x, y) { var c = Math.floor(x), r = Math.floor(y); if (c < 0 || r < 0 || c >= w || r >= h) return NaN; return v[r * w + c]; }
  // ---------- ④ mặt cắt vuông góc với đường cơ sở, hướng dương về phía nước
  function matCat(base, buoc, L, f, w, h) {               // base: [đường gấp khúc]; f: tần suất nước (0..1) để định hướng
    var ds = [];
    base.forEach(function (pl, ib) {
      lamThua(pl, buoc).forEach(function (q) {
        var n = [-q.t[1], q.t[0]], d = 3, a = 0, b = 0, ca = 0, cb = 0;
        for (var k = 1; k <= 3; k++) { var va = lay(f, w, h, q.p[0] + n[0] * d * k, q.p[1] + n[1] * d * k), vb = lay(f, w, h, q.p[0] - n[0] * d * k, q.p[1] - n[1] * d * k);
          if (va === va) { a += va; ca++; } if (vb === vb) { b += vb; cb++; } }
        if (ca && cb && a / ca < b / cb) n = [-n[0], -n[1]];
        ds.push({id: ds.length + 1, ib: ib, s: q.s, p: q.p, nv: n, a: [q.p[0] - n[0] * L, q.p[1] - n[1] * L], b: [q.p[0] + n[0] * L, q.p[1] + n[1] * L], L: L});
      });
    });
    return ds;
  }
  // ---------- ⑤ chỉ mục đoạn thẳng theo ô để tìm giao cắt nhanh
  function chiMuc(lines, o) {
    o = o || 16; var M = new Map();
    lines.forEach(function (pl) { for (var i = 1; i < pl.length; i++) { var a = pl[i - 1], b = pl[i], x0 = Math.floor(Math.min(a[0], b[0]) / o), x1 = Math.floor(Math.max(a[0], b[0]) / o), y0 = Math.floor(Math.min(a[1], b[1]) / o), y1 = Math.floor(Math.max(a[1], b[1]) / o);
      for (var x = x0; x <= x1; x++) for (var y = y0; y <= y1; y++) { var k = x + "," + y, arr = M.get(k); if (!arr) M.set(k, arr = []); arr.push([a[0], a[1], b[0], b[1]]); } } });
    return {o: o, M: M};
  }
  function giao(mc, I, chon) {                            // -> khoảng cách có dấu (điểm ảnh) từ đường cơ sở tới đường bờ, hoặc NaN
    var o = I.o, ax = mc.a[0], ay = mc.a[1], bx = mc.b[0], by = mc.b[1], dx = bx - ax, dy = by - ay, tot = null, xet = new Set();
    var x0 = Math.floor(Math.min(ax, bx) / o), x1 = Math.floor(Math.max(ax, bx) / o), y0 = Math.floor(Math.min(ay, by) / o), y1 = Math.floor(Math.max(ay, by) / o);
    for (var x = x0; x <= x1; x++) for (var y = y0; y <= y1; y++) { var arr = I.M.get(x + "," + y); if (!arr) continue;
      for (var i = 0; i < arr.length; i++) { var s = arr[i]; if (xet.has(s)) continue; xet.add(s);
        var ex = s[2] - s[0], ey = s[3] - s[1], den = dx * ey - dy * ex; if (Math.abs(den) < 1e-12) continue;
        var t = ((s[0] - ax) * ey - (s[1] - ay) * ex) / den, u = ((s[0] - ax) * dy - (s[1] - ay) * dx) / den; if (t < 0 || t > 1 || u < 0 || u > 1) continue;
        var d = (t - 0.5) * 2 * mc.L;                       // từ -L (phía đất) tới +L (phía nước)
        if (tot === null || (chon === "xa" ? Math.abs(d) > Math.abs(tot) : Math.abs(d) < Math.abs(tot))) tot = d; } }
    return tot === null ? NaN : tot;
  }
  // ---------- ⑥ thống kê một mặt cắt
  var T95 = [12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228, 2.201, 2.179, 2.160, 2.145, 2.131, 2.120, 2.110, 2.101, 2.093, 2.086, 2.080, 2.074, 2.069, 2.064, 2.060, 2.056, 2.052, 2.048, 2.045, 2.042];
  function tKy(df) { if (df < 1) return NaN; if (df <= 30) return T95[df - 1]; var z = 1.959964; return z + (z * z * z + z) / (4 * df) + (5 * Math.pow(z, 5) + 16 * z * z * z + 3 * z) / (96 * df * df); }   // khai triển Cornish–Fisher
  function thongKe(xs, d) {                               // xs: năm thập phân của các thời điểm; d: khoảng cách (cùng đơn vị) hoặc NaN
    var x = [], y = []; for (var i = 0; i < xs.length; i++) if (d[i] === d[i]) { x.push(xs[i]); y.push(d[i]); }
    var n = x.length, r = {n: n, nsm: NaN, sce: NaN, epr: NaN, lrr: NaN, lr2: NaN, lse: NaN, lci: NaN, dt: NaN};
    if (n < 2) return r;
    var mn = Infinity, mx = -Infinity; for (var j = 0; j < n; j++) { if (y[j] < mn) mn = y[j]; if (y[j] > mx) mx = y[j]; }
    r.sce = mx - mn; r.nsm = y[n - 1] - y[0]; r.dt = x[n - 1] - x[0]; r.epr = r.dt > 0 ? r.nsm / r.dt : NaN;
    var mx_ = 0, my = 0; for (var k = 0; k < n; k++) { mx_ += x[k]; my += y[k]; } mx_ /= n; my /= n;
    var sxx = 0, sxy = 0, syy = 0; for (var q = 0; q < n; q++) { var a = x[q] - mx_, b = y[q] - my; sxx += a * a; sxy += a * b; syy += b * b; }
    if (sxx > 0) { r.lrr = sxy / sxx; var sse = 0, b0 = my - r.lrr * mx_; for (var z = 0; z < n; z++) { var e = y[z] - (b0 + r.lrr * x[z]); sse += e * e; }
      r.lr2 = syy > 0 ? 1 - sse / syy : 1; if (n > 2) { r.lse = Math.sqrt(sse / (n - 2) / sxx); r.lci = tKy(n - 2) * r.lse; } }
    return r;
  }
  // ---------- ⑦ chạy trọn: thời điểm -> đường bờ -> đường cơ sở -> mặt cắt -> khoảng cách -> thống kê
  // o: {w, h, ky: [{x, v (Float32Array tần suất nước 0..1, NaN: không dữ liệu)}], buoc, L, tron (điểm ảnh làm trơn đường cơ sở), minPx, chon ("gan" | "xa"), minDai (điểm ảnh)}
  function duongBo(v, w, h, minPx, minDai) {             // một thời điểm -> các đường bờ (đã bỏ mảng nhỏ, đường ngắn)
    var m = new Uint8Array(w * h); for (var i = 0; i < w * h; i++) m[i] = v[i] !== v[i] ? 255 : v[i] >= 0.5 ? 1 : 0;
    var s = locMang(m, w, h, minPx || 0), f = new Float32Array(w * h); for (var j = 0; j < w * h; j++) f[j] = s[j] === 255 ? NaN : s[j];
    return duongDong(f, w, h, 0.5).filter(function (pl) { return dai(pl) >= (minDai || 0); });
  }
  function duongCoSo(ky, w, h, o) {                        // tần suất nước trung bình qua các thời điểm, làm trơn, đường 0.5, làm trơn đường
    var f = new Float32Array(w * h).fill(NaN), n = new Uint16Array(w * h);
    ky.forEach(function (k) { for (var i = 0; i < w * h; i++) { var a = k.v[i]; if (a !== a) continue; f[i] = (f[i] === f[i] ? f[i] : 0) + (a >= 0.5 ? 1 : 0); n[i]++; } });
    for (var i = 0; i < w * h; i++) if (n[i]) f[i] /= n[i];
    var m = new Uint8Array(w * h); for (var j = 0; j < w * h; j++) m[j] = f[j] !== f[j] ? 255 : f[j] >= 0.5 ? 1 : 0;
    var s = locMang(m, w, h, o.minPx || 0); for (var q = 0; q < w * h; q++) if (s[q] !== m[q] && s[q] !== 255) f[q] = s[q];
    var fm = lamMin(f, w, h, Math.max(1, Math.round((o.tron || 6) / 2))), ls = duongDong(fm, w, h, 0.5).map(function (pl) { return tronDuong(pl, Math.max(1, Math.round(o.tron || 6))); });
    var maxL = 0; ls.forEach(function (pl) { maxL = Math.max(maxL, dai(pl)); });
    return {f: f, base: ls.filter(function (pl) { return dai(pl) >= Math.max(o.minDai || 0, 0.1 * maxL); })};
  }
  function chay(o) {
    var w = o.w, h = o.h, ky = o.ky, xs = ky.map(function (k) { return k.x; });
    var bo = ky.map(function (k) { return duongBo(k.v, w, h, o.minPx, o.minDai); });
    var CS = duongCoSo(ky, w, h, o), mc = matCat(CS.base, o.buoc, o.L, CS.f, w, h), I = bo.map(function (ls) { return chiMuc(ls); });
    mc.forEach(function (m) { m.d = I.map(function (ix) { return giao(m, ix, o.chon); }); Object.assign(m, thongKe(xs, m.d)); });
    return {bo: bo, base: CS.base, f: CS.f, mc: mc, xs: xs};
  }
  function tomTat(mc, nguong) {                           // các mặt cắt có đủ số liệu -> thống kê chung (đơn vị như đầu vào)
    var ok = mc.filter(function (m) { return m.lrr === m.lrr; }), v = ok.map(function (m) { return m.lrr; }).sort(function (a, b) { return a - b; });
    if (!v.length) return {n: 0, nTong: mc.length};
    var tv = v.length % 2 ? v[(v.length - 1) / 2] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2, tb = v.reduce(function (s, a) { return s + a; }, 0) / v.length;
    var co = function (m) { return m.lci === m.lci ? Math.abs(m.lrr) > m.lci : Math.abs(m.lrr) > (nguong || 0); };
    var tien = ok.filter(function (m) { return m.lrr > 0 && co(m); }), lui = ok.filter(function (m) { return m.lrr < 0 && co(m); });
    var nsm = ok.map(function (m) { return m.nsm; }), tbNsm = nsm.reduce(function (s, a) { return s + a; }, 0) / nsm.length;
    var maxT = ok.reduce(function (a, m) { return !a || m.lrr > a.lrr ? m : a; }, null), maxL = ok.reduce(function (a, m) { return !a || m.lrr < a.lrr ? m : a; }, null);
    return {n: ok.length, nTong: mc.length, tv: tv, tb: tb, min: v[0], max: v[v.length - 1], nTien: tien.length, nLui: lui.length, nOn: ok.length - tien.length - lui.length,
      tbNsm: tbNsm, maxTien: maxT, maxLui: maxL, ptTien: tien.length / ok.length, ptLui: lui.length / ok.length};
  }
  function doanNong(mc, nguong, toiThieu) {               // các đoạn liên tiếp (cùng đường cơ sở) có |LRR| vượt ngưỡng, cùng dấu
    var out = [], cur = null;
    mc.forEach(function (m) { var dau = m.lrr === m.lrr && Math.abs(m.lrr) >= nguong ? Math.sign(m.lrr) : 0;
      if (dau && cur && cur.dau === dau && cur.ib === m.ib && m.id === cur.cuoi + 1) { cur.ds.push(m); cur.cuoi = m.id; }
      else { if (cur && cur.ds.length >= (toiThieu || 2)) out.push(cur); cur = dau ? {dau: dau, ib: m.ib, ds: [m], cuoi: m.id} : null; } });
    if (cur && cur.ds.length >= (toiThieu || 2)) out.push(cur);
    return out.map(function (d) { var v = d.ds.map(function (m) { return m.lrr; }); return {dau: d.dau, n: d.ds.length, tu: d.ds[0].id, den: d.ds[d.ds.length - 1].id,
      tb: v.reduce(function (s, a) { return s + a; }, 0) / v.length, cuc: d.dau > 0 ? Math.max.apply(null, v) : Math.min.apply(null, v), p: d.ds[Math.floor(d.ds.length / 2)].p}; })
      .sort(function (a, b) { return Math.abs(b.tb) * b.n - Math.abs(a.tb) * a.n; });
  }
  return {locMang: locMang, duongDong: duongDong, noiDoan: noiDoan, dai: dai, lamMin: lamMin, tronDuong: tronDuong, lamThua: lamThua, matCat: matCat, chiMuc: chiMuc, giao: giao,
          thongKe: thongKe, tKy: tKy, duongBo: duongBo, duongCoSo: duongCoSo, chay: chay, tomTat: tomTat, doanNong: doanNong};
})();
if (typeof module !== "undefined") module.exports = DSAS;
