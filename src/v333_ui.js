/* =============================== BẢN 3.33: VÙNG ĐỆM QUANH PHẠM VI GIÁM SÁT =============================== */
/* «Giám sát toàn diện»: ô «Vùng đệm (km)» cạnh «Phạm vi». Khi bề rộng lớn hơn 0:
   - khung đọc ảnh mở rộng thêm d km mỗi phía; mặt nạ phân tích là vùng chọn cộng vành đệm (các ô lưới cách vùng chọn không quá d km,
     khoảng cách Euclid chính xác trên lưới phân tích theo phép biến đổi khoảng cách Felzenszwalb – Huttenlocher);
   - mỗi nguồn ảnh cho ba kết quả dùng chung ảnh đã đọc: toàn bộ (vùng chọn và vành đệm), riêng vùng chọn, riêng vành đệm; thẻ chuyển vùng;
   - khung «Vùng chọn và vành đệm xung quanh»: với mặt nước và từng chỉ số, so hướng thay đổi trong vùng chọn với vành đệm (thay đổi chung
     của cả khu vực, chỉ trong vùng chọn, chỉ ở xung quanh, ngược chiều, cùng ổn định), nhịp theo năm (hệ số tương quan), đồ thị hai đường,
     CSV; mục riêng trong Báo cáo tổng hợp;
   - trên bản đồ: ranh vùng chọn (nét liền) và ranh ngoài vùng đệm (nét đứt), xem trước ngay khi đổi phạm vi hoặc bề rộng. */

/* ---------------- lõi: khoảng cách, mặt nạ ---------------- */
function gsEDT(m, w, h) {                               // khoảng cách Euclid (đơn vị ô) từ mỗi ô tới ô gần nhất có m = 1
  const BIG = 1e20, n = Math.max(w, h), f = new Float64Array(n), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1), D = new Float64Array(w * h);
  const mot = len => {
    let k = 0; v[0] = 0; z[0] = -Infinity; z[1] = Infinity;
    for (let q = 1; q < len; q++) {
      let s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      while (s <= z[k]) { k--; s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
      k++; v[k] = q; z[k] = s; z[k + 1] = Infinity;
    }
    k = 0; for (let q = 0; q < len; q++) { while (z[k + 1] < q) k++; const t = q - v[k]; d[q] = t * t + f[v[k]]; }
  };
  for (let x = 0; x < w; x++) { for (let y = 0; y < h; y++) f[y] = m[y * w + x] ? 0 : BIG; mot(h); for (let y = 0; y < h; y++) D[y * w + x] = d[y]; }
  for (let y = 0; y < h; y++) { const o = y * w; for (let x = 0; x < w; x++) f[x] = D[o + x]; mot(w); for (let x = 0; x < w; x++) D[o + x] = Math.sqrt(d[x]); }
  return D;
}
function gsDemMatNa(g, V, vec) {                        // vec: 1 vẽ ranh ngoài, 2 thêm ranh vành đệm (đa giác có lỗ)
  const w = g.w, h = g.h, N = w * h, ra = CORE.rowArea(g); let loi;
  if (V.mp && V.mp.length) loi = CORE.rasterizeRings(CORE.polysToPixRings(g, V.mp), w, h);
  else { loi = new Uint8Array(N); const b = V.bb0 || V.bb;
    for (let j = 0; j < h; j++) { const y = g.y1 - (j + 0.5) * g.res; if (y < b[1] || y > b[3]) continue; for (let i = 0; i < w; i++) { const x = g.x0 + (i + 0.5) * g.res; if (x >= b[0] && x <= b[2]) loi[j * w + i] = 1; } } }
  const c = CORE.m2ll((g.bb[0] + g.bb[2]) / 2, (g.bb[1] + g.bb[3]) / 2), gr = g.res * Math.cos(c[1] * Math.PI / 180), dPx = (+V.dem || 0) * 1000 / gr;
  const D = gsEDT(loi, w, h), vanh = new Uint8Array(N), ca = new Uint8Array(N); let nL = 0, nV = 0, aL = 0, aV = 0;
  for (let i = 0; i < N; i++) { const a = ra[(i / w) | 0]; if (loi[i]) { ca[i] = 1; nL++; aL += a; } else if (D[i] <= dPx + 1e-9) { vanh[i] = ca[i] = 1; nV++; aV += a; } }
  const b0 = V.bb0 || V.bb, p = (x, y) => { const q = CORE.m2ll(x, y); return [+q[0].toFixed(7), +q[1].toFixed(7)]; };
  const mpLoi = V.mp && V.mp.length ? V.mp : [[[p(b0[0], b0[1]), p(b0[2], b0[1]), p(b0[2], b0[3]), p(b0[0], b0[3]), p(b0[0], b0[1])]]];
  return {km: +V.dem || 0, loi, vanh, ca, nLoi: nL, nVanh: nV, haLoi: aL / 1e4, haVanh: aV / 1e4, dPx, gr, mpLoi,
    mpNgoai: vec && nV ? CORE.vectorize(ca, g, 1) : null, mpVanh: vec === 2 && nV ? CORE.vectorize(vanh, g, 1) : null};
}
const _gsVungPV333 = gsVungPV;
gsVungPV = function (o) {                               // khung đọc ảnh mở rộng thêm d km mỗi phía
  const V = _gsVungPV333(o), km = +o.dem || 0; if (!(km > 0) || !V || !V.bb) return V;
  const b = V.bb, lat = CORE.m2ll((b[0] + b[2]) / 2, (b[1] + b[3]) / 2)[1], d = km * 1000 / Math.max(0.2, Math.cos(lat * Math.PI / 180));
  return Object.assign({}, V, {bb: [b[0] - d, b[1] - d, b[2] + d, b[3] + d], bb0: b, dem: km});
};
const _gsMatNa333 = gsMatNa;
gsMatNa = function (g, V) {
  if (!V.dem) return _gsMatNa333(g, V);
  const mn = gsDemMatNa(g, V, 2);
  if (mn.nLoi < 4) return mn.loi;                       // gsChayMot báo «phạm vi quá nhỏ»
  if (mn.nVanh < 4) { V.mn = {chu: T("vùng đệm {k} km hẹp hơn ô lưới phân tích ({r} m): bỏ qua vùng đệm", {k: V.dem, r: Math.round(mn.gr)})}; return mn.loi; }
  V.mn = mn; return mn.ca;
};

/* ---------------- ba kết quả mỗi nguồn ---------------- */
async function gsDemHook(K, o, tok) {
  const mn = K.pvDem; delete K.pvDem; if (!mn) return;
  if (mn.chu) { K.demChu = mn.chu; return; }
  const km = mn.km, ten0 = K.ten || "";
  K.dem = {km, ten0, haLoi: mn.haLoi, haVanh: mn.haVanh, mpLoi: mn.mpLoi, mpNgoai: mn.mpNgoai, loi: mn.loi, vanh: mn.vanh, gr: mn.gr};
  K.ten = T("{v} + vùng đệm {k} km", {v: ten0, k: km}); K.mp = mn.mpNgoai || K.mp; K.demKieu = "ca";
  const tao = async (kieu, mask, n, ten, mp) => {
    gsTT(kieu === "loi" ? T("đang phân tích riêng vùng chọn…") : T("đang phân tích riêng vành đệm…")); gsDungTok(tok); await gsNghi(1);
    const Q = {o: K.o, g: K.g, N: K.N, nV: n, vung: mask, ng: K.ng, ten, mp, ky: K.ky, cs: K.cs, anh: K.anh, st: K.st, res: K.res, luc: K.luc, loi: K.loi, X0: K.X0, tok: K.tok,
      tinh: K.tinh, tinhLoi: K.tinhLoi, daLocNuoc: true, dem: K.dem, demKieu: kieu};   // ảnh chỉ số trong nước đã lọc ở lần phân tích toàn bộ
    await gsPhanTich(Q);
    for (const f of GS_HOOK) { if (f === gsDemHook) continue; try { await f(Q, o, tok); } catch (e) { if (e.dung) throw e; (Q.hookLoi = Q.hookLoi || []).push(String(e.message || e)); } }
    return Q;
  };
  const Kl = await tao("loi", mn.loi, mn.nLoi, ten0, mn.mpLoi);
  const Kd = await tao("dem", mn.vanh, mn.nVanh, T("vành đệm {k} km quanh {v}", {k: km, v: ten0}), mn.mpVanh || mn.mpNgoai);
  K.bien = Kl.bien = Kd.bien = {ca: K, loi: Kl, dem: Kd};
}
GS_HOOK.push(gsDemHook);
GS_HOOK_XONG.push(async Ks => {
  if (!Ks.some(K => K.bien)) { const c = Ks.find(K => K.demChu); GS.dem = c ? {chu: c.demChu} : null; return; }
  const B = Ks[0].bien;
  Ks.forEach((K, j) => { if (!K.bien) return; ["loi", "dem"].forEach(k => { const Q = K.bien[k]; if (K.kh) Q.kh = K.kh; if (K.khLoi) Q.khLoi = K.khLoi;
    if (j && !Q.tinhTk && B && B[k].tinhTk) { Q.tinhTk = B[k].tinhTk; Q.tinhTu = Ks[0].ng; } }); });
  GS.dem = {xem: "ca", bo: {ca: Ks, loi: Ks.map(K => (K.bien ? K.bien.loi : K)), dem: Ks.map(K => (K.bien ? K.bien.dem : K))}, so: {}, ss: {}};
});
function gsDemXem(v) {                                  // chuyển cả bộ kết quả (mọi nguồn) sang vùng v
  const D = GS.dem; if (!D || !D.bo || !D.bo[v] || D.xem === v) return;
  if (!(D.xem in D.so)) D.so[D.xem] = GS.so;
  D.xem = v; const Ks = D.bo[v];
  Ks.forEach((_, j) => { const ba = ["ca", "loi", "dem"].map(k => D.bo[k][j]), co = ba.find(x => x.kh); if (co) ba.forEach(x => { x.kh = co.kh; delete x.khLoi; }); });
  if (!(v in D.so)) D.so[v] = Ks.length > 1 ? gsSoNguon(Ks) : null;
  GS.kqs = Ks; GS.kq = Ks[Math.max(0, Math.min(GS.iKq || 0, Ks.length - 1))]; GS.so = D.so[v];
  gsVeHet();
}

/* ---------------- so sánh vùng chọn – vành đệm ---------------- */
function gsDemLoai(a, b) {                              // chung | cuc_bo | xung_quanh | nguoc | on_dinh | thieu
  if (a.muc === "thieu" || b.muc === "thieu") return "thieu";
  const x = a.huong, y = b.huong;
  return !x && !y ? "on_dinh" : x && x === y ? "chung" : x && !y ? "cuc_bo" : !x && y ? "xung_quanh" : "nguoc";
}
const GS_DEM_THU = {chung: 0, cuc_bo: 1, xung_quanh: 2, nguoc: 3, on_dinh: 4, thieu: 5};
function gsDemSo(Kl, Kd) {
  const muc = [], pct = (o, ha) => { const r = {}; Object.keys(o).forEach(y => { r[y] = ha > 0 ? o[y] / ha * 100 : NaN; }); return r; };
  if (Kl.nuoc && Kd.nuoc && (Kl.nuoc.tv > 0 || Kd.nuoc.tv > 0)) { const a = gsSoMot(Kl, null), b = gsSoMot(Kd, null); a.namP = pct(a.nam, Kl.haVung); b.namP = pct(b.nam, Kd.haVung); muc.push({key: "nuoc", ha: true, a, b}); }
  Kl.cs.filter(c => !c.an).forEach(c => { if (!Kl.tk[c.id] || !Kd.tk[c.id]) return; const a = gsSoMot(Kl, c), b = gsSoMot(Kd, c); a.namP = a.nam; b.namP = b.nam; muc.push({key: c.id, c, a, b}); });
  const hang = {cao: 2, vua: 1, thap: 0}, phang = d => { if (d.muc === "thieu" && d.sen === 0 && d.nD >= 3) { d.muc = "on_dinh"; d.huong = 0; } };   // chuỗi phẳng hẳn: Mann–Kendall không xác định nhưng là ổn định
  muc.forEach((m, i) => { phang(m.a); phang(m.b); m.i = i; m.loai = gsDemLoai(m.a, m.b);
    const ys = Object.keys(m.a.namP).filter(y => m.b.namP[y] != null && m.a.namP[y] === m.a.namP[y] && m.b.namP[y] === m.b.namP[y]);
    m.nChung = ys.length; m.r = ys.length >= 4 ? gsPearson(ys.map(y => m.a.namP[y]), ys.map(y => m.b.namP[y])) : NaN;
    m.tc = (hang[m.a.tc] || 0) <= (hang[m.b.tc] || 0) ? m.a.tc : m.b.tc; });
  muc.sort((p, q) => (p.key === "nuoc" ? -1 : q.key === "nuoc" ? 1 : GS_DEM_THU[p.loai] - GS_DEM_THU[q.loai] || p.i - q.i));
  return {km: Kl.dem.km, haLoi: Kl.haVung, haVanh: Kd.haVung, ten0: Kl.dem.ten0, ng: Kl.ng, res: Kl.res, muc};
}
function gsDemDem(so) {
  const d = k => so.muc.filter(m => m.loai === k).length;
  return so.muc.length ? T("{a} chung · {b} chỉ vùng chọn · {c} chỉ xung quanh", {a: d("chung"), b: d("cuc_bo"), c: d("xung_quanh")}) + (d("nguoc") ? " · " + T("{n} ngược chiều", {n: d("nguoc")}) : "") : T("không có mục để so sánh");
}
function gsDemTomChu(so) {
  const d = k => so.muc.filter(m => m.loai === k).length;
  return T("Vùng chọn ({a}) so với vành đệm {k} km xung quanh ({b}): {c} mục thay đổi chung cả khu vực, {d} mục chỉ trong vùng chọn, {e} mục chỉ ở xung quanh, {f} mục ngược chiều, {g} mục cùng ổn định.",
    {a: vnDT(so.haLoi), k: so.km, b: vnDT(so.haVanh), c: d("chung"), d: d("cuc_bo"), e: d("xung_quanh"), f: d("nguoc"), g: d("on_dinh")}) + (d("thieu") ? " " + T("{n} mục thiếu dữ liệu.", {n: d("thieu")}) : "");
}
function gsDemTen(m) { return m.key === "nuoc" ? T("Diện tích mặt nước") : gsTen(m.c); }
function gsDemChu(m, so) {                              // -> {tieu, noi (html)}
  const ten = gsDemTen(m), t = gsThuong(ten), k = h => (h > 0 ? T("tăng") : T("giảm")), a = m.a, b = m.b, km = so.km;
  let tieu, p;
  if (m.loai === "chung") { tieu = "◎ " + T("{t}: {k} cả trong vùng chọn và vành đệm", {t: ten, k: k(a.huong)});
    p = T("Vùng chọn và vành đệm {r} km xung quanh cùng cho thấy {t} {k}. Thay đổi diễn ra trên diện rộng, không riêng vùng nghiên cứu: nguyên nhân thường là yếu tố chung của cả khu vực (thời tiết, thuỷ văn, mực nước, chính sách hay xu thế phát triển chung).", {r: km, t, k: k(a.huong)}); }
  else if (m.loai === "cuc_bo") { tieu = "● " + T("{t}: {k} trong vùng chọn, vành đệm ổn định", {t: ten, k: k(a.huong)});
    p = T("{t} {k} trong vùng chọn nhưng không thay đổi rõ ở vành đệm {r} km xung quanh. Thay đổi mang tính cục bộ, gắn với chính vùng nghiên cứu (sử dụng đất, công trình, quản lý tại chỗ), ít có khả năng do thời tiết chung.", {t: ten, k: k(a.huong), r: km}); }
  else if (m.loai === "xung_quanh") { tieu = "◌ " + T("{t}: {k} ở vành đệm, vùng chọn ổn định", {t: ten, k: k(b.huong)});
    p = T("Vành đệm {r} km xung quanh cho thấy {t} {k}, còn trong vùng chọn chưa thay đổi rõ. Biến động đang diễn ra ở xung quanh: nên theo dõi khả năng lan vào vùng nghiên cứu, hoặc xem vùng nghiên cứu có được quản lý, bảo vệ khác với xung quanh không.", {r: km, t, k: k(b.huong)}); }
  else if (m.loai === "nguoc") { tieu = "⇄ " + T("{t}: vùng chọn {a}, vành đệm {b}", {t: ten, a: k(a.huong), b: k(b.huong)});
    p = T("Hai khu vực biến động ngược chiều. Có thể có sự chuyển dịch giữa vùng nghiên cứu và xung quanh (ví dụ mặt nước, đất xây dựng hay đất canh tác chuyển từ nơi này sang nơi kia); xem bản đồ xu thế để xác định vị trí cụ thể."); }
  else if (m.loai === "on_dinh") { tieu = "✔ " + T("{t}: ổn định cả trong vùng chọn và vành đệm", {t: ten}); p = T("Không khu vực nào thay đổi đáng kể trong thời kỳ này."); }
  else { tieu = "… " + T("{t}: thiếu dữ liệu để so sánh", {t: ten}); p = T("Một trong hai khu vực không đủ kỳ có dữ liệu để tính xu thế."); }
  let noi = `<p>${esc(p)}</p>`;
  if (m.r === m.r) noi += `<p class="mu">${esc(m.r >= 0.7 ? T("Diễn biến theo năm của vùng chọn và vành đệm cùng nhịp (r = {r}, {n} năm chung): dao động giữa các năm chủ yếu do yếu tố chung của khu vực.", {r: m.r.toFixed(2), n: m.nChung})
    : m.r >= 0.4 ? T("Diễn biến theo năm của hai khu vực khá cùng nhịp (r = {r}, {n} năm chung).", {r: m.r.toFixed(2), n: m.nChung})
    : T("Diễn biến theo năm của hai khu vực không cùng nhịp (r = {r}, {n} năm chung): mỗi khu vực chịu tác động riêng.", {r: m.r.toFixed(2), n: m.nChung}))}</p>`;
  if (m.ha) { if (a.cuoi === a.cuoi && b.cuoi === b.cuoi && so.haLoi > 0 && so.haVanh > 0) noi += `<p class="mu">${esc(T("Tỉ lệ mặt nước cuối kỳ: vùng chọn {a} %, vành đệm {b} %.", {a: (a.cuoi / so.haLoi * 100).toFixed(1), b: (b.cuoi / so.haVanh * 100).toFixed(1)}))}</p>`; }
  else if (a.cuoi === a.cuoi && b.cuoi === b.cuoi) { const don = a.don ? " " + a.don : ""; noi += `<p class="mu">${esc(T("Cuối kỳ, trung vị vùng chọn {a}, vành đệm {b}.", {a: gsSo(a.cuoi) + don, b: gsSo(b.cuoi) + don}))}</p>`; }
  return {tieu, noi};
}
function gsDemBang(m, so) {
  const pt = (v, ha) => (m.ha && v === v && ha > 0 ? ` (${(v / ha * 100).toFixed(1)} %)` : "");
  const dong = (nhan, mau, ha, d) => `<tr><td><i style="display:inline-block;width:10px;height:3px;background:${mau};vertical-align:3px;margin-right:4px"></i>${esc(nhan)}</td><td class="so">${esc(vnDT(ha))}</td>` +
    `<td class="so">${esc(gsSoGT(m, d, d.dau) + pt(d.dau, ha))} <span class="mu">${esc(d.kDau)}</span></td><td class="so">${esc(gsSoGT(m, d, d.cuoi) + pt(d.cuoi, ha))} <span class="mu">${esc(d.kCuoi)}</span></td>` +
    `<td class="so">${d.sen === d.sen ? (d.sen > 0 ? "+" : d.sen < 0 ? "−" : "") + esc(gsSoGT(m, d, Math.abs(d.sen))) : "–"}</td><td class="so">${esc(gsPchu(d.p))}</td><td>${esc(gsSoKQ(d))}</td></tr>`;
  return `<table><tr><th>${T("Khu vực")}</th><th class="so">${T("Diện tích")}</th><th class="so">${T("Đầu")}</th><th class="so">${T("Cuối")}</th><th class="so">${T("Mỗi năm")}</th><th class="so">p</th><th>${T("Đánh giá")}</th></tr>` +
    dong(T("Vùng chọn"), GS_DEM_MAU[0], so.haLoi, m.a) + dong(T("Vành đệm {k} km", {k: so.km}), GS_DEM_MAU[1], so.haVanh, m.b) + "</table>";
}
const GS_DEM_MAU = ["#7c3aed", "#ea580c"];
function gsDemSvg(m, so) {                              // trung vị theo năm: vùng chọn và vành đệm (mặt nước: % diện tích từng khu vực)
  const ds = [{ten: T("Vùng chọn"), nam: m.a.namP}, {ten: T("Vành đệm {k} km", {k: so.km}), nam: m.b.namP}];
  const ys = [...new Set(ds.flatMap(d => Object.keys(d.nam).map(Number)))].sort((a, b) => a - b); if (ys.length < 2) return "";
  const W = 520, H = 178, L = 50, Rr = 12, Tp = 10, B = 44, v = ds.flatMap(d => Object.values(d.nam)).filter(x => x === x); if (!v.length) return "";
  let lo = Math.min(...v), hi = Math.max(...v); if (!(hi > lo)) { lo -= Math.abs(lo) * 0.1 || 1; hi += Math.abs(hi) * 0.1 || 1; } const pad = (hi - lo) * 0.08; lo -= pad; hi += pad;
  const X = y => L + (y - ys[0]) / Math.max(1, ys[ys.length - 1] - ys[0]) * (W - L - Rr), Y = x => Tp + (hi - x) / (hi - lo) * (H - Tp - B);
  let s = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" data-ten="vung_dem_${esc(m.key)}" font-family="sans-serif" font-size="10">`;
  for (let k = 0; k <= 4; k++) { const x = lo + (hi - lo) * k / 4, yy = Y(x); s += `<line x1="${L}" x2="${W - Rr}" y1="${yy.toFixed(1)}" y2="${yy.toFixed(1)}" stroke="#eaecf0"/><text x="${L - 4}" y="${(yy + 3).toFixed(1)}" text-anchor="end" fill="#667085">${esc(gsSo(x))}</text>`; }
  const buoc = Math.max(1, Math.ceil(ys.length / 10));
  ys.forEach((y, i) => { if (i % buoc === 0 || i === ys.length - 1) s += `<text x="${X(y).toFixed(1)}" y="${H - B + 13}" text-anchor="middle" fill="#667085">${y}</text>`; });
  const nhanY = m.ha ? T("% diện tích") : gsDemTen(m), cy = (Tp + (H - Tp - B) / 2).toFixed(0);
  s += `<text x="12" y="${cy}" transform="rotate(-90 12 ${cy})" text-anchor="middle" fill="#344054">${esc(nhanY)}</text>`;
  let lx = L;
  ds.forEach((d, i) => { const mau = GS_DEM_MAU[i]; let duong = "", truoc = false;
    ys.forEach(y => { const val = d.nam[y]; if (val == null || val !== val) { truoc = false; return; } duong += `${truoc ? "L" : "M"}${X(y).toFixed(1)},${Y(val).toFixed(1)}`; truoc = true; s += `<circle cx="${X(y).toFixed(1)}" cy="${Y(val).toFixed(1)}" r="2.6" fill="${mau}"/>`; });
    if (duong) s += `<path d="${duong}" fill="none" stroke="${mau}" stroke-width="1.8"${i ? ' stroke-dasharray="5 3"' : ""}/>`;
    s += `<line x1="${lx}" x2="${lx + 16}" y1="${H - 12}" y2="${H - 12}" stroke="${mau}" stroke-width="2.5"/><text x="${lx + 20}" y="${H - 8.5}" fill="#344054">${esc(d.ten)}</text>`;
    lx += 30 + d.ten.length * 5.4; });
  return s + "</svg>";
}
function gsDemHTML(so, baoCao, svgFn) {
  svgFn = svgFn || (x => x);
  let h = `<p class="gs-tom">${esc(so.muc.length ? gsDemTomChu(so) : T("Không có chỉ số chung để so sánh hai khu vực."))}</p>`;
  so.muc.forEach(m => { const c = gsDemChu(m, so), g = gsDemSvg(m, so);
    h += gsThe("", c.tieu, c.noi + gsDemBang(m, so) + (g ? svgFn(g, T("{t}: trung vị theo năm trong vùng chọn và ở vành đệm.", {t: gsDemTen(m)})) : ""), m.tc); });
  h += `<p class="mu sm">${esc(T("Vành đệm là dải rộng {k} km bao quanh vùng chọn, tính theo khoảng cách trên lưới phân tích (ô {r} m). So sánh chủ yếu hướng và nhịp thay đổi; mặt nước so theo tỉ lệ diện tích vì hai khu vực rộng hẹp khác nhau.", {k: so.km, r: Math.round(so.res)}))}</p>`;
  return h;
}
function gsDemI() { const D = GS.dem; return D && D.bo ? Math.max(0, Math.min(GS.iKq || 0, D.bo.ca.length - 1)) : 0; }
function gsDemSoI(i) { const D = GS.dem, K0 = D.bo.ca[i]; if (!K0 || !K0.bien) return null; return D.ss[i] || (D.ss[i] = gsDemSo(K0.bien.loi, K0.bien.dem)); }
function gsVeDem() {
  const w = gs$("gsDemW"); if (!w) return; const D = GS.dem, sm = gs$("gsDemSoW").querySelector("summary");
  w.hidden = !D; if (!D) return;
  sm.textContent = T("Vùng chọn và vành đệm xung quanh");
  if (!D.bo) { gs$("gsDemTab").innerHTML = ""; gs$("gsDemSo").innerHTML = `<p class="mu sm">${esc(D.chu || "")}</p>`; return; }
  const i = gsDemI(), K0 = D.bo.ca[i];
  if (!K0.bien) { gs$("gsDemTab").innerHTML = ""; gs$("gsDemSo").innerHTML = `<p class="mu sm">${esc(K0.demChu || T("nguồn này không có vành đệm"))}</p>`; return; }
  const km = K0.dem.km, nh = [["ca", T("Toàn bộ: vùng chọn + đệm {k} km", {k: km}), K0.haVung], ["loi", T("Vùng chọn"), K0.bien.loi.haVung], ["dem", T("Vành đệm {k} km", {k: km}), K0.bien.dem.haVung]];
  gs$("gsDemTab").innerHTML = nh.map(([v, t, ha]) => `<button type="button" data-gdem="${v}" class="${D.xem === v ? "on" : ""}">${esc(t)} <span class="mu">${esc(vnDT(ha))}</span></button>`).join("");
  const so = gsDemSoI(i);
  gs$("gsDemSo").innerHTML = gsDemHTML(so, false) + `<div class="row"><button type="button" id="gsDemCSV">${esc(T("CSV vùng chọn – vành đệm"))}</button></div>`;
  sm.textContent += ` (${gsDemDem(so)})`;
}
function gsDemCSV() {
  const D = GS.dem; if (!D || !D.bo) return; const i = gsDemI(), K0 = D.bo.ca[i]; if (!K0 || !K0.bien) return; const so = gsDemSoI(i), rows = [];
  [["vung_chon", K0.bien.loi], ["vanh_dem", K0.bien.dem]].forEach(([kv, K]) => { const r0 = rows.length; gsCSVK(K, rows); for (let j = r0; j < rows.length; j++) rows[j] = Object.assign({khu_vuc: kv}, rows[j]); });
  so.muc.forEach(m => [["vung_chon", m.a], ["vanh_dem", m.b]].forEach(([kv, d]) => rows.push({khu_vuc: kv, bang: "vung_dem", chi_so: m.key, ten: gsDemTen(m), sen_moi_nam: d.sen, mk_p: d.p, danh_gia: d.muc,
    so_sanh_vung: m.loai, r_theo_nam: m.r === m.r ? +m.r.toFixed(3) : ""})));
  const cot = ["khu_vuc"].concat(GS_CSV_COT.filter(k => k !== "nguon" && k !== "thong_nhat"), ["so_sanh_vung"]);
  download(gsTenTep(K0.bien.loi, "vung_dem_" + so.km + "km") + ".csv", CORE.toCSV(rows, [...new Set(cot)]), "text/csv");
}
function bcGsThem(K, svg) {                             // mục trong Báo cáo tổng hợp
  const D = GS.dem; if (!D || !D.bo) return null; const j = D.bo[D.xem].indexOf(K), i = j >= 0 ? j : gsDemI(), so = gsDemSoI(i); if (!so) return null;
  return {t: T("Vùng chọn và vành đệm xung quanh"), h: gsDemHTML(so, true, (s, cap) => svg(s, cap))};
}

/* ---------------- bản đồ: ranh vùng chọn, ranh ngoài vùng đệm ---------------- */
function gsDemVe() {
  if (GS.demLop) { map.removeLayer(GS.demLop); GS.demLop = null; }
  const P = gs$("gsP"); if (!P || P.hidden || typeof L === "undefined") return;
  const X = +GS.o.dem > 0 ? (GS.demXT && GS.demXT.mpNgoai ? GS.demXT : null) : (GS.kq && GS.kq.dem ? GS.kq.dem : null); if (!X || !X.mpNgoai) return;
  if (typeof vnPane === "function") vnPane("gsDem", 466);
  const ll = mp => mp.map(pg => pg.map(r => r.map(q => [q[1], q[0]]))), o = {pane: map.getPane("gsDem") ? "gsDem" : "overlayPane", interactive: false, pmIgnore: true, fill: false, color: "#7c3aed"};
  GS.demLop = L.layerGroup([L.polygon(ll(X.mpNgoai), Object.assign({}, o, {weight: 2, dashArray: "7 5"})), L.polygon(ll(X.mpLoi), Object.assign({}, o, {weight: 2.4}))]).addTo(map);
}

/* ---------------- giao diện ---------------- */
(function gs333Tao() {
  const sel = gs$("gsVung"); if (!sel) return;
  sel.insertAdjacentHTML("afterend", `<span data-t="demT"></span><span class="gs-h"><input id="gsDem" type="number" min="0" max="200" step="0.5"> km <span class="mu sm" data-t="demGT"></span></span>`);
  const kq = gs$("gsKQ"); if (kq) kq.insertAdjacentHTML("afterbegin", `<div id="gsDemW" hidden><div class="vg-tab" id="gsDemTab"></div>
    <details id="gsDemSoW" open><summary></summary><div id="gsDemSo"></div></details></div>`);
  const st = document.createElement("style");
  st.textContent = "#gsDemTab button .mu{font-size:10.5px}#gsDemTab button.on .mu{color:#e9d5ff}#gsDemSo table{font-size:11px}#gsDemSoW{margin:4px 0 8px}#gsDemSoW>summary{font-weight:600}";
  document.head.appendChild(st);
  gs$("gsDem").addEventListener("change", () => { gsDoc(); gsHien(); });
  gs$("gsP").addEventListener("click", e => { const b = e.target.closest("[data-gdem]"); if (b) { gsDemXem(b.dataset.gdem); return; } if (e.target.id === "gsDemCSV") gsDemCSV(); });
  if (GS.o.dem == null) GS.o.dem = 0;
})();
const _gsChu333 = gsChu;
gsChu = function () {
  _gsChu333.apply(this, arguments); const w = gs$("gsP"); if (!w || !gs$("gsDem")) return;
  w.querySelectorAll('[data-t="demT"]').forEach(x => { x.textContent = T("Vùng đệm"); x.title = T("mở rộng phạm vi ra xung quanh vùng đã chọn để giám sát cả khu vực lân cận; kết quả có thêm phần riêng vùng chọn, riêng vành đệm và so sánh hai phần"); });
  w.querySelectorAll('[data-t="demGT"]').forEach(x => { x.textContent = T("(0: chỉ vùng chọn)"); });
  gs$("gsDem").value = +GS.o.dem || 0;
};
const _gsDoc333 = gsDoc;
gsDoc = function () {
  _gsDoc333.apply(this, arguments); const e = gs$("gsDem");
  if (e) { const v = +e.value; GS.o.dem = isFinite(v) ? Math.max(0, Math.min(200, v)) : 0; }
  gsLuu();
};
const _gsHien333 = gsHien;
gsHien = function () {
  _gsHien333.apply(this, arguments);
  const o = GS.o, km = +o.dem || 0, e = gs$("gsUoc");
  if (km > 0) { const U = gsUoc(o);
    if (U && U.V && U.V.dem) { const key = JSON.stringify([o.vung, km, U.g.x0, U.g.y1, U.g.res, U.g.w, U.g.h, U.V.bb0.map(Math.round)]);
      if (GS.demXTk !== key) { try { GS.demXT = gsDemMatNa(U.g, U.V, 1); } catch (er) { GS.demXT = null; } GS.demXTk = key; }
      const X = GS.demXT; if (e && e.textContent && X) e.textContent += " · " + (X.nVanh >= 4 ? T("vùng đệm {k} km: vùng chọn {a}, vành đệm {b}; phân tích thêm riêng từng phần", {k: km, a: vnDT(X.haLoi), b: vnDT(X.haVanh)})
        : T("vùng đệm {k} km hẹp hơn ô lưới phân tích ({r} m): bỏ qua vùng đệm", {k: km, r: Math.round(X.gr)})); }
  } else { GS.demXT = null; GS.demXTk = null; }
  gsDemVe();
};
const _gsVeHet333 = gsVeHet;
gsVeHet = async function () { gsVeDem(); const r = await _gsVeHet333.apply(this, arguments); gsDemVe(); return r; };
const _gsMo333 = gsMo;
gsMo = async function (on) { const r = await _gsMo333.apply(this, arguments); gsDemVe(); return r; };
