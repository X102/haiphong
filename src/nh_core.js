/* =============================== BẢN 3.34: LÕI NHIỆT VÀ MÔI TRƯỜNG NƯỚC VEN BIỂN (nh_core.js) =============================== */
/* Hàm thuần (không DOM), chạy được trong node để kiểm thử. Đầu vào là các mảng Float32Array trên cùng một lưới (NaN = thiếu số liệu).
   ① Nhiệt độ mặt nước từng cảnh: mặt nạ nước sạch (bỏ dải ven bờ lẫn nhiệt đất do băng nhiệt Landsat gốc 60–120 m, bỏ viền mây),
     nền nhiệt độ bền theo ô có lặp loại trừ dị thường (kiểu thuật toán ngữ cảnh dò điểm cháy), ΔT = SST − nền, độ lệch bền 1,4826·MAD.
   ② Dị thường ấm/lạnh: |ΔT| > max(k·σ, ΔTmin), mảng liên thông 8, gắn với bờ (khoảng cách Euclid tới đất), điểm nguồn, tầm vươn ra
     biển, nhiệt dư Σ ΔT·diện tích, tương phản độ đục trong mảng so với vành quanh mảng.
   ③ Nhiều cảnh: tần suất dị thường ấm/lạnh, ΔT trung bình mùa nóng / mùa lạnh, độ biến động nhiệt độ theo thời gian so với mặt nước chung
     (Mallast và cs. 2014; Jou-Claus và cs. 2021), phân loại: xả ấm thường xuyên, nghi nước ngầm thoát ra (đổi dấu theo mùa hoặc nhiệt độ
     ổn định bất thường, nước trong), lạnh thường xuyên, đổi dấu kèm nước đục (dòng sông, cửa xả đục).
   ④ Front nhiệt: lọc trung vị 3 × 3 theo ngữ cảnh rồi gradient Sobel (°C/km), kiểu Belkin – O'Reilly 2009.
   ⑤ Điểm nóng thống kê Getis – Ord Gi* (cửa sổ vuông, ảnh tích phân) với kiểm soát tỉ lệ phát hiện sai Benjamini – Hochberg.
   ⑥ RPCA có nhiễu (hạng thấp + thưa, theo chiếu xen kẽ AltProj; Candès và cs. 2011 cho PCP gốc) trên chồng ΔT nhiều cảnh có ô thiếu:
     phần hạng thấp là mẫu hình lặp lại (xả thường xuyên, đổi dấu theo mùa), phần thưa là sự kiện nhiệt đột xuất.
   ⑦ Chất lượng nước: độ đục Dogliotti và cs. 2015 (chuyển băng đỏ/NIR), QAA v6 → Kd, độ trong Secchi theo Lee và cs. 2016,
     góc màu (hue) của nước theo van der Woerd & Wernand 2018. */
const NHC = (function () {
  const huu = x => x === x && x !== Infinity && x !== -Infinity;

  /* ---------------- thống kê bền ---------------- */
  function trungViMang(a, n) { const b = a.subarray(0, n); b.sort(); return n ? (n % 2 ? b[(n - 1) >> 1] : 0.5 * (b[n / 2 - 1] + b[n / 2])) : NaN; }
  function ben(v, m) {                                      // -> {tv, s (1,4826·MAD), n} trên ô m (m null: mọi ô hữu hạn)
    const N = v.length, a = new Float64Array(N); let n = 0;
    for (let i = 0; i < N; i++) if ((!m || m[i]) && huu(v[i])) a[n++] = v[i];
    if (!n) return {tv: NaN, s: NaN, n: 0};
    const tv = trungViMang(a, n); for (let i = 0; i < n; i++) a[i] = Math.abs(a[i] - tv);
    return {tv, s: 1.4826 * trungViMang(a, n), n};
  }

  /* ---------------- khoảng cách Euclid (Felzenszwalb – Huttenlocher) ---------------- */
  function edt(m, w, h) {
    const BIG = 1e20, n = Math.max(w, h), f = new Float64Array(n), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1), D = new Float64Array(w * h);
    const mot = len => { let k = 0; v[0] = 0; z[0] = -Infinity; z[1] = Infinity;
      for (let q = 1; q < len; q++) { let s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
        while (s <= z[k]) { k--; s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
        k++; v[k] = q; z[k] = s; z[k + 1] = Infinity; }
      k = 0; for (let q = 0; q < len; q++) { while (z[k + 1] < q) k++; const t = q - v[k]; d[q] = t * t + f[v[k]]; } };
    for (let x = 0; x < w; x++) { for (let y = 0; y < h; y++) f[y] = m[y * w + x] ? 0 : BIG; mot(h); for (let y = 0; y < h; y++) D[y * w + x] = d[y]; }
    for (let y = 0; y < h; y++) { const o = y * w; for (let x = 0; x < w; x++) f[x] = D[o + x]; mot(w); for (let x = 0; x < w; x++) D[o + x] = Math.sqrt(d[x]); }
    return D;
  }

  /* ---------------- mặt nạ nước dùng cho nhiệt độ mặt nước ---------------- */
  /* nuoc: 1 nước, 0 đất (chỉ xét ô có số liệu); hop: ô có số liệu (không mây, trong cảnh); vung: phạm vi (null: cả lưới).
     rBo, rMay: số ô bỏ quanh đất và quanh chỗ thiếu số liệu. -> {m, dBo (khoảng cách tới đất, ô), nNuoc, nDung} */
  function matNaSST(nuoc, hop, w, h, o) {
    o = o || {}; const N = w * h, vung = o.vung || null, rBo = +o.rBo || 0, rMay = +o.rMay || 0, dat = new Uint8Array(N), thieu = new Uint8Array(N);
    let co = false;
    for (let i = 0; i < N; i++) { if (vung && !vung[i]) continue; if (!hop[i]) { thieu[i] = 1; co = true; } else if (!nuoc[i]) dat[i] = 1; }
    const dBo = edt(dat, w, h), dMay = co && rMay > 0 ? edt(thieu, w, h) : null, m = new Uint8Array(N); let nNuoc = 0, nDung = 0;
    for (let i = 0; i < N; i++) { if ((vung && !vung[i]) || !hop[i] || !nuoc[i]) continue; nNuoc++;
      if (dBo[i] > rBo && (!dMay || dMay[i] > rMay)) { m[i] = 1; nDung++; } }
    return {m, dBo, nNuoc, nDung};
  }

  /* ---------------- nền bền theo ô, lặp loại trừ dị thường ---------------- */
  /* o: {o: cạnh ô (ô lưới), lap: số lần lặp (2), k: ngưỡng loại trừ theo σ (2.5), dmin: ngưỡng loại trừ tuyệt đối, minN: số ô tối thiểu mỗi ô nền}
     -> {B (nền), s (σ bền của phần dư trên ô không bị loại), loai (ô bị loại trừ ở lần cuối), nO: số ô nền có số liệu} | null */
  function nen(v, m, w, h, o) {
    o = o || {}; const N = w * h, c = Math.max(4, Math.round(+o.o || 64)), lap = o.lap == null ? 2 : +o.lap, k = +o.k || 2.5, dmin = +o.dmin || 0;
    const nx = Math.ceil(w / c), ny = Math.ceil(h / c), minN = Math.max(6, +o.minN || Math.round(0.08 * c * c)), buf = new Float64Array(c * c);
    const loai = new Uint8Array(N); let B = null, s = NaN, nO = 0;
    for (let it = 0; it <= lap; it++) {
      const T = new Float64Array(nx * ny).fill(NaN); nO = 0;
      for (let ty = 0; ty < ny; ty++) for (let tx = 0; tx < nx; tx++) {
        let n = 0; const y1 = Math.min(h, (ty + 1) * c), x1 = Math.min(w, (tx + 1) * c);
        for (let y = ty * c; y < y1; y++) for (let x = tx * c; x < x1; x++) { const i = y * w + x; if (m[i] && !loai[i] && huu(v[i])) buf[n++] = v[i]; }
        if (n >= minN) { T[ty * nx + tx] = trungViMang(buf, n); nO++; }
      }
      if (!nO) return null;
      // lấp ô nền thiếu bằng trung bình các ô kề đã có (lan dần)
      for (let vong = 0; vong < nx + ny; vong++) { let thieu = 0; const T2 = T.slice();
        for (let ty = 0; ty < ny; ty++) for (let tx = 0; tx < nx; tx++) { const q = ty * nx + tx; if (T[q] === T[q]) continue; let s1 = 0, n1 = 0;
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const a = tx + dx, b = ty + dy; if (a < 0 || b < 0 || a >= nx || b >= ny) continue; const t = T[b * nx + a]; if (t === t) { s1 += t; n1++; } }
          if (n1) T2[q] = s1 / n1; else thieu++; }
        T.set(T2); if (!thieu) break; }
      // nội suy song tuyến giữa tâm các ô nền
      B = new Float32Array(N);
      for (let y = 0; y < h; y++) { let fy = (y + 0.5) / c - 0.5; fy = Math.max(0, Math.min(ny - 1, fy)); const y0 = Math.floor(fy), y1 = Math.min(ny - 1, y0 + 1), wy = fy - y0;
        for (let x = 0; x < w; x++) { let fx = (x + 0.5) / c - 0.5; fx = Math.max(0, Math.min(nx - 1, fx)); const x0 = Math.floor(fx), x1 = Math.min(nx - 1, x0 + 1), wx = fx - x0;
          const a = T[y0 * nx + x0], b = T[y0 * nx + x1], cc = T[y1 * nx + x0], d = T[y1 * nx + x1];
          B[y * w + x] = (a * (1 - wx) + b * wx) * (1 - wy) + (cc * (1 - wx) + d * wx) * wy; } }
      // σ bền của phần dư rồi đánh dấu ô dị thường để loại khỏi nền ở lần sau
      const r = new Float32Array(N).fill(NaN); for (let i = 0; i < N; i++) if (m[i] && huu(v[i])) r[i] = v[i] - B[i];
      const keep = new Uint8Array(N); for (let i = 0; i < N; i++) keep[i] = m[i] && !loai[i] ? 1 : 0;
      s = ben(r, keep).s; if (!(s > 0)) s = 1e-6;
      if (it < lap) { const t = Math.max(k * s, dmin); for (let i = 0; i < N; i++) loai[i] = r[i] === r[i] && Math.abs(r[i]) > t ? 1 : 0; }
    }
    return {B, s, loai, nO};
  }

  /* ---------------- mảng liên thông 8 ---------------- */
  function nhan(cand, w, h) {                               // cand: Int8Array (+1, −1, 0) -> {L: Int32Array, n}; mỗi mảng cùng dấu
    const N = w * h, L = new Int32Array(N), st = new Int32Array(N); let id = 0;
    for (let i0 = 0; i0 < N; i0++) { const s0 = cand[i0]; if (!s0 || L[i0]) continue; id++; let top = 0; st[top++] = i0; L[i0] = id;
      while (top) { const i = st[--top], x = i % w, y = (i / w) | 0;
        for (let dy = -1; dy <= 1; dy++) { const yy = y + dy; if (yy < 0 || yy >= h) continue;
          for (let dx = -1; dx <= 1; dx++) { const xx = x + dx; if (xx < 0 || xx >= w) continue; const j = yy * w + xx; if (!L[j] && cand[j] === s0) { L[j] = id; st[top++] = j; } } } } }
    return {L, n: id};
  }

  /* ---------------- dị thường nhiệt một cảnh ---------------- */
  /* dT: ΔT; m: ô hợp lệ; o: {k, dmin, s, minPx, dBo (Float64Array, ô), boMax (ô, mảng phải tới gần bờ hơn), phu (bản đồ phụ, vd. độ đục), vanh (ô)}
     -> {A: Int8Array (+1 ấm, −1 lạnh trên các mảng giữ lại), L, ds: [{id, dau, n, tong, tb, cuc, cx, cy, gan, xa, nguon, phuTrong, phuVanh}]} */
  function phatHien(dT, m, w, h, o) {
    o = o || {}; const N = w * h, t = Math.max((+o.k || 3) * (+o.s || 0), +o.dmin || 0), cand = new Int8Array(N);
    for (let i = 0; i < N; i++) { if (!m[i]) continue; const x = dT[i]; if (!(x === x)) continue; if (x > t) cand[i] = 1; else if (x < -t) cand[i] = -1; }
    const {L, n} = nhan(cand, w, h), S = new Array(n + 1), dBo = o.dBo || null;
    for (let i = 0; i < N; i++) { const id = L[i]; if (!id) continue; let q = S[id];
      if (!q) q = S[id] = {id, dau: cand[i], n: 0, tong: 0, cuc: 0, sx: 0, sy: 0, gan: Infinity, xa: 0, nguon: i, dNg: Infinity, x0: w, y0: h, x1: 0, y1: 0};
      const x = i % w, y = (i / w) | 0, v = dT[i]; q.n++; q.tong += v; q.sx += x; q.sy += y; if (Math.abs(v) > Math.abs(q.cuc)) q.cuc = v;
      if (x < q.x0) q.x0 = x; if (x > q.x1) q.x1 = x; if (y < q.y0) q.y0 = y; if (y > q.y1) q.y1 = y;
      if (dBo) { const d = dBo[i]; if (d > q.xa) q.xa = d; if (d < q.gan || (d === q.gan && Math.abs(v) > Math.abs(dT[q.nguon]))) { q.gan = d; q.nguon = i; } } }
    const minPx = Math.max(1, +o.minPx || 1), boMax = o.boMax == null ? Infinity : +o.boMax, ds = [], A = new Int8Array(N), giu = new Uint8Array(n + 1);
    for (let id = 1; id <= n; id++) { const q = S[id]; if (!q || q.n < minPx || (dBo && q.gan > boMax)) continue; giu[id] = 1;
      q.tb = q.tong / q.n; q.cx = q.sx / q.n; q.cy = q.sy / q.n; if (!dBo) { q.gan = NaN; q.xa = NaN; } delete q.sx; delete q.sy; delete q.dNg; ds.push(q); }
    for (let i = 0; i < N; i++) if (giu[L[i]]) A[i] = cand[i]; else L[i] = 0;
    if (o.phu) { const P = o.phu, r = Math.max(1, +o.vanh || 3);
      ds.forEach(q => { let st = 0, nt = 0, sv = 0, nv = 0; const xa = Math.max(0, q.x0 - r), xb = Math.min(w - 1, q.x1 + r), ya = Math.max(0, q.y0 - r), yb = Math.min(h - 1, q.y1 + r);
        for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) { const i = y * w + x, p = P[i]; if (!(p === p)) continue;
          if (L[i] === q.id) { st += p; nt++; } else if (!L[i] && m[i] && x >= q.x0 - r && x <= q.x1 + r) { sv += p; nv++; } }
        q.phuTrong = nt ? st / nt : NaN; q.phuVanh = nv ? sv / nv : NaN; }); }
    ds.sort((a, b) => Math.abs(b.tong) - Math.abs(a.tong));
    return {A, L, ds, t};
  }

  /* ---------------- front nhiệt ---------------- */
  function trungVi3(v, m, w, h) {                           // lọc trung vị 3 × 3 theo ngữ cảnh: chỉ dùng ô hợp lệ
    const N = w * h, o = new Float32Array(N).fill(NaN), b = new Float64Array(9);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!m[i] || !huu(v[i])) continue; let n = 0;
      for (let dy = -1; dy <= 1; dy++) { const yy = y + dy; if (yy < 0 || yy >= h) continue; for (let dx = -1; dx <= 1; dx++) { const xx = x + dx; if (xx < 0 || xx >= w) continue; const j = yy * w + xx; if (m[j] && huu(v[j])) b[n++] = v[j]; } }
      o[i] = trungViMang(b, n); }
    return o;
  }
  function front(v, m, w, h, resM) {                        // độ lớn gradient (đơn vị v trên km)
    const N = w * h, f = trungVi3(v, m, w, h), g = new Float32Array(N).fill(NaN), k = 1000 / (8 * (resM || 1));
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (!(f[i] === f[i])) continue;
      const a = f[i - w - 1], b = f[i - w], c = f[i - w + 1], d = f[i - 1], e = f[i + 1], ff = f[i + w - 1], gg = f[i + w], hh = f[i + w + 1];
      if (!(a === a && b === b && c === c && d === d && e === e && ff === ff && gg === gg && hh === hh)) continue;
      const gx = (c + 2 * e + hh) - (a + 2 * d + ff), gy = (ff + 2 * gg + hh) - (a + 2 * b + c); g[i] = Math.hypot(gx, gy) * k; }
    return g;
  }

  /* ---------------- Getis – Ord Gi* và Benjamini – Hochberg ---------------- */
  function phi(z) { const t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989422804014327 * Math.exp(-z * z / 2);
    const p = d * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); return z >= 0 ? 1 - p : p; }
  function gi(v, m, w, h, r) {                              // -> z (Float32Array, NaN ngoài m): cửa sổ vuông (2r+1)², gồm chính ô
    const N = w * h, W1 = w + 1, S = new Float64Array(W1 * (h + 1)), C = new Float64Array(W1 * (h + 1)); let n = 0, s1 = 0, s2 = 0;
    for (let y = 0; y < h; y++) { let rs = 0, rc = 0; for (let x = 0; x < w; x++) { const i = y * w + x, ok = m[i] && huu(v[i]); if (ok) { rs += v[i]; rc++; n++; s1 += v[i]; s2 += v[i] * v[i]; }
      S[(y + 1) * W1 + x + 1] = S[y * W1 + x + 1] + rs; C[(y + 1) * W1 + x + 1] = C[y * W1 + x + 1] + rc; } }
    const z = new Float32Array(N).fill(NaN); if (n < 3) return z;
    const xb = s1 / n, sd = Math.sqrt(Math.max(0, s2 / n - xb * xb)); if (!(sd > 0)) return z;
    for (let y = 0; y < h; y++) { const ya = Math.max(0, y - r), yb = Math.min(h, y + r + 1);
      for (let x = 0; x < w; x++) { const i = y * w + x; if (!(m[i] && huu(v[i]))) continue; const xa = Math.max(0, x - r), xc = Math.min(w, x + r + 1);
        const sw = S[yb * W1 + xc] - S[ya * W1 + xc] - S[yb * W1 + xa] + S[ya * W1 + xa], cw = C[yb * W1 + xc] - C[ya * W1 + xc] - C[yb * W1 + xa] + C[ya * W1 + xa];
        const de = sd * Math.sqrt(Math.max(1e-12, (n * cw - cw * cw) / (n - 1))); z[i] = (sw - xb * cw) / de; } }
    return z;
  }
  function fdr(z, q) {                                      // -> {zc: |z| tới hạn (hai phía), n: số ô có ý nghĩa, nTong}
    q = q || 0.05; const p = []; for (let i = 0; i < z.length; i++) if (z[i] === z[i]) p.push(2 * (1 - phi(Math.abs(z[i]))));
    const n = p.length; if (!n) return {zc: Infinity, n: 0, nTong: 0}; p.sort((a, b) => a - b); let k = -1;
    for (let i = 0; i < n; i++) if (p[i] <= (i + 1) / n * q) k = i;
    if (k < 0) return {zc: Infinity, n: 0, nTong: n};
    const pc = p[k]; let lo = 0, hi = 40; for (let it = 0; it < 60; it++) { const mid = (lo + hi) / 2; if (2 * (1 - phi(mid)) > pc) lo = mid; else hi = mid; }
    return {zc: hi, n: k + 1, nTong: n};
  }

  /* ---------------- RPCA có ô thiếu ---------------- */
  function jacobi(M) {
    const n = M.length, a = M.map(r => r.slice()), V = Array.from({length: n}, (_, i) => Array.from({length: n}, (_, j) => (i === j ? 1 : 0)));
    for (let sw = 0; sw < 100; sw++) {
      let off = 0; for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) off += a[p][q] * a[p][q]; if (off < 1e-24) break;
      for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) { if (Math.abs(a[p][q]) < 1e-300) continue;
        const th = (a[q][q] - a[p][p]) / (2 * a[p][q]), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
        for (let k = 0; k < n; k++) { const akp = a[k][p], akq = a[k][q]; a[k][p] = c * akp - s * akq; a[k][q] = s * akp + c * akq; }
        for (let k = 0; k < n; k++) { const apk = a[p][k], aqk = a[q][k]; a[p][k] = c * apk - s * aqk; a[q][k] = s * apk + c * aqk; }
        for (let k = 0; k < n; k++) { const vkp = V[k][p], vkq = V[k][q]; V[k][p] = c * vkp - s * vkq; V[k][q] = s * vkp + c * vkq; } }
    }
    return {lam: a.map((r, i) => r[i]), V};
  }
  function gram(X, n, T) { const G = Array.from({length: T}, () => new Array(T).fill(0));
    for (let i = 0; i < n; i++) { const o = i * T; for (let a = 0; a < T; a++) { const xa = X[o + a]; if (!xa) continue; for (let b = a; b < T; b++) G[a][b] += xa * X[o + b]; } }
    for (let a = 0; a < T; a++) for (let b = 0; b < a; b++) G[a][b] = G[b][a]; return G; }
  /* Phân tách hạng thấp + thưa có nhiễu theo kiểu chiếu xen kẽ (AltProj, Netrapalli và cs. 2014): D = L + S + E, L hạng r (chiếu lên r
     vectơ kỳ dị phải lớn nhất, ô thiếu lấy theo L), S = phần dư vượt k·σ bền (ngưỡng cứng), E nhiễu. Hợp với ảnh thật có nhiễu dày hơn PCP thuần.
     cols: T mảng Float32Array (N), NaN = thiếu; m: ô đưa vào. o: {r (hạng; mặc định tự chọn theo năng lượng), nl (0,8), rMax (3), k (3), maxIt (30)}
     -> {L, S (mảng T cột, NaN ngoài m; S NaN ở ô thiếu), it, hang, sigma, tau, nangLuong} */
  function rpca(cols, m, o) {
    o = o || {}; const T = cols.length, N = cols[0].length, idx = []; for (let i = 0; i < N; i++) if (!m || m[i]) idx.push(i);
    const n = idx.length; if (!n || T < 3) return null;
    const D = new Float64Array(n * T), Om = new Uint8Array(n * T);
    for (let r = 0; r < n; r++) for (let t = 0; t < T; t++) { const x = cols[t][idx[r]]; if (huu(x)) { D[r * T + t] = x; Om[r * T + t] = 1; } }
    const k = +o.k || 3, maxIt = o.maxIt || 30, rMax = Math.max(1, Math.min(T - 1, o.rMax || 3));
    const L = new Float64Array(n * T), S = new Float64Array(n * T), X = new Float64Array(n * T), R = new Float64Array(n * T); const r = o.r ? Math.min(T - 1, +o.r) : 0; let r0 = 0, it = 0, sigma = NaN, tau = NaN, nl = NaN, cu = -1;
    for (; it < maxIt; it++) {
      for (let q = 0; q < n * T; q++) X[q] = Om[q] ? D[q] - S[q] : L[q];
      const E = jacobi(gram(X, n, T)), ord = E.lam.map((l, q) => q).sort((a, b) => E.lam[b] - E.lam[a]), tong = E.lam.reduce((s, l) => s + Math.max(0, l), 0) || 1;
      // chỉ nhận thành phần có hệ số thời gian trải trên nhiều cảnh (tỉ số tham gia nghịch Σv⁴ < 0,5): thành phần dồn vào một cảnh là sự kiện, để cho S
      const nhan = []; let c = 0;
      for (const q of ord) { if (nhan.length >= (r || rMax)) break; if (!r && c / tong >= (o.nl || 0.8) && nhan.length) break;
        let ipr = 0; for (let a = 0; a < T; a++) ipr += E.V[a][q] ** 4; if (ipr >= 0.5) continue; nhan.push(q); c += Math.max(0, E.lam[q]); }
      if (!nhan.length) nhan.push(ord[0]);
      const hangNay = nhan.length; nl = c / tong;
      const W = Array.from({length: T}, () => new Array(T).fill(0));
      for (const q of nhan) for (let a = 0; a < T; a++) for (let b = 0; b < T; b++) W[a][b] += E.V[a][q] * E.V[b][q];
      for (let i = 0; i < n; i++) { const o2 = i * T; for (let b = 0; b < T; b++) { let s = 0; for (let a = 0; a < T; a++) s += X[o2 + a] * W[a][b]; L[o2 + b] = s; } }
      let nr = 0; for (let q = 0; q < n * T; q++) if (Om[q]) R[nr++] = Math.abs(D[q] - L[q]);
      sigma = 1.4826 * trungViMang(R, nr); tau = k * sigma; let nS = 0;
      for (let q = 0; q < n * T; q++) { if (!Om[q]) { S[q] = 0; continue; } const e = D[q] - L[q]; S[q] = Math.abs(e) > tau ? e : 0; if (S[q]) nS++; }
      if (nS === cu) { it++; r0 = hangNay; break; } cu = nS; r0 = hangNay;
    }
    const Lc = [], Sc = []; for (let t = 0; t < T; t++) { const a = new Float32Array(N).fill(NaN), b = new Float32Array(N).fill(NaN);
      for (let i = 0; i < n; i++) { const q = i * T + t; a[idx[i]] = L[q]; if (Om[q]) b[idx[i]] = S[q]; } Lc.push(a); Sc.push(b); }
    return {L: Lc, S: Sc, it, hang: r0, sigma, tau, nangLuong: nl};
  }

  /* ---------------- tổng hợp nhiều cảnh và phân loại ---------------- */
  /* cs: [{dT, A (Int8Array), nong (mùa nóng?), sst, phu (độ đục chuẩn hoá: tỉ số so với trung vị nước của cảnh)}] -> bản đồ thống kê */
  function tongHop(cs, w, h, o) {
    o = o || {}; const N = w * h, nObs = new Uint16Array(N), nW = new Uint16Array(N), nC = new Uint16Array(N), sN = new Float64Array(N), sL = new Float64Array(N),
      nN = new Uint16Array(N), nL = new Uint16Array(N), s1 = new Float64Array(N), s2 = new Float64Array(N), sT = new Float64Array(N), sP = new Float64Array(N), nP = new Uint16Array(N);
    cs.forEach(c => { for (let i = 0; i < N; i++) { const d = c.dT[i]; if (!(d === d)) continue; nObs[i]++; sT[i] += d; if (c.A[i] > 0) nW[i]++; else if (c.A[i] < 0) nC[i]++;
      if (c.nong) { sN[i] += d; nN[i]++; } else { sL[i] += d; nL[i]++; } const t = c.sst[i]; if (t === t) { s1[i] += t; s2[i] += t * t; }
      if (c.phu) { const p = c.phu[i]; if (p === p) { sP[i] += p; nP[i]++; } } } });
    const nMin = Math.max(2, +o.nMin || 4), fW = new Float32Array(N).fill(NaN), fC = new Float32Array(N).fill(NaN), tbN = new Float32Array(N).fill(NaN), tbL = new Float32Array(N).fill(NaN),
      tb = new Float32Array(N).fill(NaN), sd = new Float32Array(N).fill(NaN), duc = new Float32Array(N).fill(NaN);
    for (let i = 0; i < N; i++) { const k = nObs[i]; if (k < nMin) continue; fW[i] = nW[i] / k; fC[i] = nC[i] / k; tb[i] = sT[i] / k;
      if (nN[i]) tbN[i] = sN[i] / nN[i]; if (nL[i]) tbL[i] = sL[i] / nL[i]; sd[i] = Math.sqrt(Math.max(0, s2[i] / k - (s1[i] / k) ** 2) * k / Math.max(1, k - 1)); if (nP[i]) duc[i] = sP[i] / nP[i]; }
    const sdTV = ben(sd, null).tv, tsBD = new Float32Array(N).fill(NaN); if (sdTV > 0) for (let i = 0; i < N; i++) if (sd[i] === sd[i]) tsBD[i] = sd[i] / sdTV;
    return {nObs, fW, fC, tbN, tbL, tb, sd, tsBD, sdTV, duc, nMin};
  }
  const LOP = [null, {ma: "xa_am", mau: "#d7301f"}, {ma: "ngam", mau: "#1f78b4"}, {ma: "lanh", mau: "#6a3d9a"}, {ma: "duc", mau: "#b8860b"}];
  /* -> Uint8Array: 1 xả ấm thường xuyên, 2 nghi nước ngầm thoát ra, 3 lạnh thường xuyên, 4 đổi dấu theo mùa kèm nước đục; o: {fMin, theta, dmin, sdMax, ducMax, boSGD (ô), dBo} */
  function phanLoai(H, w, h, o) {
    o = o || {}; const N = w * h, fMin = o.fMin == null ? 0.3 : +o.fMin, th = o.theta == null ? 0.5 : +o.theta, dmin = o.dmin == null ? 1 : +o.dmin,
      sdMax = o.sdMax == null ? 0.7 : +o.sdMax, ducMax = o.ducMax == null ? 1.5 : +o.ducMax, boSGD = o.boSGD == null ? Infinity : +o.boSGD, dBo = o.dBo || null, C = new Uint8Array(N);
    for (let i = 0; i < N; i++) { if (!(H.fW[i] === H.fW[i])) continue;
      const fw = H.fW[i], fc = H.fC[i], tn = H.tbN[i], tl = H.tbL[i], coN = tn === tn, coL = tl === tl, duc = H.duc[i] === H.duc[i] && H.duc[i] >= ducMax, gan = !dBo || dBo[i] <= boSGD;
      const doiDau = coN && coL && tn <= -th && tl >= th, onDinh = H.tsBD[i] === H.tsBD[i] && H.tsBD[i] <= sdMax && fw + fc >= fMin;
      if (fw >= fMin && (!coN || tn > 0) && (!coL || tl > 0) && Math.max(coN ? tn : -Infinity, coL ? tl : -Infinity) >= dmin / 2) C[i] = 1;
      else if (gan && !duc && (doiDau || onDinh)) C[i] = 2;
      else if (fc >= fMin && (!coN || tn < 0) && (!coL || tl < 0) && Math.min(coN ? tn : Infinity, coL ? tl : Infinity) <= -dmin / 2) C[i] = 3;
      else if (duc && (doiDau || fw + fc >= fMin)) C[i] = 4; }
    return C;
  }
  /* các điểm nghi (mảng liên thông theo lớp) -> [{id, lop, n, cx, cy, gan, nguon, fW, fC, tbN, tbL, tsBD, duc, nObs}] */
  function diemNghi(C, H, w, h, o) {
    o = o || {}; const N = w * h, cand = new Int8Array(N); for (let i = 0; i < N; i++) cand[i] = C[i];
    const {L, n} = nhan(cand, w, h), S = []; const dBo = o.dBo || null, minPx = Math.max(1, +o.minPx || 1);
    for (let i = 0; i < N; i++) { const id = L[i]; if (!id) continue; let q = S[id]; if (!q) q = S[id] = {id, lop: C[i], n: 0, sx: 0, sy: 0, gan: Infinity, nguon: i, fW: 0, fC: 0, tbN: 0, nTN: 0, tbL: 0, nTL: 0, tsBD: 0, nBD: 0, duc: 0, nD: 0, nObs: 0};
      q.n++; q.sx += i % w; q.sy += (i / w) | 0; q.fW += H.fW[i]; q.fC += H.fC[i]; q.nObs += H.nObs[i];
      if (H.tbN[i] === H.tbN[i]) { q.tbN += H.tbN[i]; q.nTN++; } if (H.tbL[i] === H.tbL[i]) { q.tbL += H.tbL[i]; q.nTL++; }
      if (H.tsBD[i] === H.tsBD[i]) { q.tsBD += H.tsBD[i]; q.nBD++; } if (H.duc[i] === H.duc[i]) { q.duc += H.duc[i]; q.nD++; }
      if (dBo && dBo[i] < q.gan) { q.gan = dBo[i]; q.nguon = i; } }
    const ds = []; S.forEach(q => { if (!q || q.n < minPx) return;
      ds.push({id: q.id, lop: q.lop, n: q.n, cx: q.sx / q.n, cy: q.sy / q.n, gan: dBo ? q.gan : NaN, nguon: q.nguon, fW: q.fW / q.n, fC: q.fC / q.n, tbN: q.nTN ? q.tbN / q.nTN : NaN,
        tbL: q.nTL ? q.tbL / q.nTL : NaN, tsBD: q.nBD ? q.tsBD / q.nBD : NaN, duc: q.nD ? q.duc / q.nD : NaN, nObs: q.nObs / q.n}); });
    ds.sort((a, b) => b.n * Math.max(b.fW, b.fC) - a.n * Math.max(a.fW, a.fC));
    return {ds, L};
  }

  /* ---------------- chất lượng nước ---------------- */
  function dogliotti(red, nir) {                            // phản xạ nước ρw (≈ phản xạ bề mặt) -> độ đục FNU (đỏ khi ρ < 0,05, NIR khi > 0,07, chuyển tiếp tuyến tính)
    if (!(red > 0)) return NaN; const tR = red < 0.1641 ? 228.1 * red / (1 - red / 0.1641) : NaN;
    if (red < 0.05) return tR; const tN = nir > 0 && nir < 0.2112 ? 3078.9 * nir / (1 - nir / 0.2112) : NaN; if (red > 0.07) return tN;
    const wN = (red - 0.05) / 0.02; return tR === tR && tN === tN ? (1 - wN) * tR + wN * tN : tR === tR ? tR : tN;
  }
  const QAA_CAM = {                                         // bước sóng đại diện, hấp thụ và tán xạ ngược của nước tinh khiết theo băng
    L8: {lam: [443, 482, 554, 656], aw: [0.005, 0.011, 0.064, 0.368], bbw: [0.0021, 0.0014, 0.0008, 0.0004]},             // Lee và cs. 2016, bảng 2
    S2: {lam: [443, 492, 560, 665], aw: [0.0071, 0.0150, 0.0619, 0.4290], bbw: [0.0021, 0.0015, 0.0009, 0.0004]}};          // Pope & Fry 1997; Zhang và cs. 2009 (xấp xỉ)
  /* rho: [ρ443, ρ490, ρ560, ρ665] phản xạ bề mặt; cam: "L8" | "S2"; tz: góc thiên đỉnh mặt trời (độ) -> {zsd, kd (4 băng), kdTr, a, bbp, nhanh: "560" | "665"} | null */
  function qaa(rho, cam, tz) {
    const P = QAA_CAM[cam] || QAA_CAM.L8, Rrs = rho.map(x => x / Math.PI); if (!Rrs.every(x => x > 0 && x < 0.1)) return null;
    const g0 = 0.089, g1 = 0.125, rrs = Rrs.map(R => R / (0.52 + 1.7 * R)), u = rrs.map(r => (-g0 + Math.sqrt(g0 * g0 + 4 * g1 * r)) / (2 * g1));
    let i0, a0;
    if (Rrs[3] < 0.0015) { i0 = 2; const chi = Math.log10((rrs[0] + rrs[1]) / (rrs[2] + 5 * rrs[3] / rrs[1] * rrs[3])); a0 = P.aw[2] + Math.pow(10, -1.146 - 1.366 * chi - 0.469 * chi * chi); }
    else { i0 = 3; a0 = P.aw[3] + 0.39 * Math.pow(Rrs[3] / (Rrs[0] + Rrs[1]), 1.14); }
    const bbp0 = u[i0] * a0 / (1 - u[i0]) - P.bbw[i0]; if (!(bbp0 > 0)) return null;
    const eta = 2.0 * (1 - 1.2 * Math.exp(-0.9 * rrs[0] / rrs[2])), bbp = P.lam.map(l => bbp0 * Math.pow(P.lam[i0] / l, eta));
    const a = u.map((uu, k) => (1 - uu) * (P.bbw[k] + bbp[k]) / uu), th = tz == null ? 30 : +tz;
    const kd = a.map((ak, k) => { const bb = P.bbw[k] + bbp[k]; return (1 + 0.005 * th) * ak + (1 - 0.265 * P.bbw[k] / bb) * 4.26 * (1 - 0.52 * Math.exp(-10.8 * ak)) * bb; });
    const kd530 = 0.20 * kd[1] + 0.75 * kd[2], kdTr = Math.min(kd[0], kd[1], kd530, kd[2], kd[3]), rTr = Math.max(...Rrs);
    const zsd = 1 / (2.5 * kdTr) * Math.log(Math.abs(0.14 - rTr) / 0.013);
    return huu(zsd) && zsd > 0 ? {zsd, kd, kdTr, a, bbp, nhanh: i0 === 2 ? "560" : "665"} : null;
  }
  const HUE = {                                             // van der Woerd & Wernand 2018, bảng 1 và 2: trọng số X, Y, Z và đa thức hiệu chỉnh Δ (a⁵ … hằng số)
    MSI10: {X: [8.356, 12.040, 53.696, 32.087, 0.487], Y: [0.993, 23.122, 65.702, 16.830, 0.177], Z: [43.487, 61.055, 1.778, 0.015, 0.000], d: [-164.83, 1139.90, -3006.04, 3677.75, -1979.71, 371.38]},
    OLI: {X: [2.217, 11.053, 6.950, 51.135, 34.457, 0.852], Y: [0.082, 1.320, 21.053, 66.023, 18.034, 0.311], Z: [10.745, 58.038, 34.931, 2.606, 0.016, 0.000], d: [-52.16, 373.81, -981.83, 1134.19, -533.61, 76.72]},
    ETM: {X: [7.8195, 13.104, 53.791, 31.304, 0.6463], Y: [0.807, 24.097, 65.801, 15.883, 0.235], Z: [40.336, 63.845, 2.142, 0.013, 0.000], d: [-84.94, 594.17, -1559.86, 1852.50, -918.11, 151.49]}};
  /* R: phản xạ các băng nhìn thấy theo thứ tự bước sóng (MSI10, ETM: lam, lục, đỏ; OLI: 443, lam, lục, đỏ); R400 = băng đầu, R710 = băng cuối (ngoại suy phẳng) -> góc màu (độ) */
  function hue(R, bo) {
    const P = HUE[bo] || HUE.MSI10; if (!R.every(x => x > 0)) return NaN; const r = [R[0]].concat(R, [R[R.length - 1]]);
    let X = 0, Y = 0, Z = 0; for (let k = 0; k < r.length; k++) { X += P.X[k] * r[k]; Y += P.Y[k] * r[k]; Z += P.Z[k] * r[k]; }
    const s = X + Y + Z; if (!(s > 0)) return NaN; const x = X / s, y = Y / s;
    let al = Math.atan2(y - 1 / 3, x - 1 / 3) * 180 / Math.PI; if (al < 0) al += 360;
    const a = al / 100, d = P.d; return al + (((((d[0] * a + d[1]) * a + d[2]) * a + d[3]) * a + d[4]) * a + d[5]);
  }

  return {huu, ben, edt, matNaSST, nen, nhan, phatHien, trungVi3, front, phi, gi, fdr, jacobi, rpca, tongHop, LOP, phanLoai, diemNghi, dogliotti, QAA_CAM, qaa, HUE, hue};
})();
if (typeof module !== "undefined" && module.exports) module.exports = NHC;
