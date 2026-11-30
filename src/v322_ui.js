/* =============================== BẢN 3.22 =============================== */
/* ① Đo dịch chuyển đường bờ tự động kiểu DSAS sau mỗi lần giám sát có mặt nước: đường bờ từng năm (hoặc từng kỳ), đường cơ sở tự
   động (đường bờ trung bình đã làm trơn), mặt cắt vuông góc cách đều, NSM, SCE, EPR, LRR (khoảng tin cậy 95 %), đoạn nóng, độ cao
   đường bờ theo DEM (mực nước tương đương); lớp bản đồ, biểu đồ, bảng, nhận định, GeoJSON, CSV, mục trong báo cáo.
   ② Ranh giới hành chính chi tiết nhất có thể: mọi cấp OSM chứa điểm nhấp (Nominatim + Overpass) và lớp geoBoundaries ADM0–ADM5 của
   mọi quốc gia.  ③ Khí hậu, thuỷ văn để tìm nguyên nhân: ERA5 (Open-Meteo), lưu lượng sông GloFAS, bức xạ NASA POWER, mực nước biển
   vệ tinh NOAA (TOPEX → Jason → Sentinel-6), trạm khí tượng NOAA; tương quan theo năm với mặt nước, đường bờ, các chỉ số.
   ④ Sentinel-3 OLCI, Sentinel-5P qua Copernicus Data Space (Sentinel Hub) bằng khoá OAuth của người dùng. */

/* ---------------- ① đường bờ: thời điểm ---------------- */
const BO_MAC = Object.assign({buoc: 0, L: 0, tron: 0, minHa: 1, chon: "gan", hien: true}, ls("laymau_hp_bo_v1") || {});
function boLuu() { ls("laymau_hp_bo_v1", BO_MAC); }
function boKy(K) {                                       // -> [{x, nhan, v (tần suất nước 0..1, NaN), n}]
  const N_ = K.nuoc; if (!N_) return []; const N = K.N, bo = new Set(N_.bo || []), dung = k => K.dung[k] && !bo.has(k), out = [];
  const tao = (ks, nhan, x) => { const v = new Float32Array(N).fill(NaN), c = new Uint16Array(N), s = new Uint16Array(N); let co = 0, tong = 0;
    ks.forEach(k => { const m = N_.M[k]; for (let i = 0; i < N; i++) { if (K.vung && !K.vung[i]) continue; const a = m[i]; if (a === 255) continue; c[i]++; if (a === 1) s[i]++; } });
    for (let i = 0; i < N; i++) { if (K.vung && !K.vung[i]) continue; tong++; if (c[i]) { v[i] = s[i] / c[i]; co++; } }
    if (co >= 0.5 * tong) out.push({x, nhan, v, n: ks.length}); };
  if (K.mua) { const theo = {}; K.ky.forEach((p, k) => { if (dung(k)) (theo[p.y] = theo[p.y] || []).push(k); });
    Object.keys(theo).map(Number).sort((a, b) => a - b).forEach(y => tao(theo[y], String(y), y + 0.5)); }
  else K.ky.forEach((p, k) => { if (dung(k)) tao([k], p.nhan, p.x); });
  return out;
}
function boMacDinh(K) {                                  // tham số mặc định theo kích thước điểm ảnh (mét)
  const r = K.res, dep = v => { const b = [10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000]; return b.find(q => q >= v) || Math.round(v); };
  return {buoc: dep(Math.max(3 * r, 50)), L: dep(Math.min(5000, Math.max(300, 40 * r))), tron: dep(Math.max(4 * r, 60))};
}
function boG2LL(K, p) { const g = K.g, ll = CORE.m2ll(g.x0 + p[0] * g.res, g.y1 - p[1] * g.res); return [ll[0], ll[1]]; }
async function boChay(K, o) {                            // -> K.bo
  o = Object.assign({}, BO_MAC, o || {}); const md = boMacDinh(K), r = K.res, ky = boKy(K);
  const buoc = o.buoc || md.buoc, L = o.L || md.L, tron = o.tron || md.tron;
  if (ky.length < 2) return {loi: T("cần ít nhất 2 thời điểm có mặt nước đủ dữ liệu"), ky: ky.length};
  await gsNghi(1);
  const R = DSAS.chay({w: K.g.w, h: K.g.h, ky, buoc: buoc / r, L: L / r, tron: tron / r, minPx: Math.max(4, Math.round((o.minHa || 0) * 1e4 / (r * r))), minDai: Math.max(5, 150 / r), chon: o.chon});
  await gsNghi(1);
  const mc = R.mc.map(m => ({id: m.id, ib: m.ib, p: m.p, a: m.a, b: m.b, nv: m.nv, n: m.n, d: m.d.map(v => v * r), nsm: m.nsm * r, sce: m.sce * r, epr: m.epr * r, lrr: m.lrr * r, lr2: m.lr2, lse: m.lse * r, lci: m.lci * r, dt: m.dt}));
  const tt = DSAS.tomTat(mc, r / 4), nong = DSAS.doanNong(mc, Math.max(r / 2, Math.abs(tt.tv || 0) * 0.5 + 0.5), 3).slice(0, 5);
  const B = {o: {buoc, L, tron, minHa: o.minHa, chon: o.chon}, xs: R.xs, nhan: ky.map(k => k.nhan), nObs: ky.map(k => k.n), bo: R.bo, base: R.base, mc, tt, nong, U: r / 2,
    eprU: R.xs.length > 1 ? Math.SQRT2 * (r / 2) / (R.xs[R.xs.length - 1] - R.xs[0]) : NaN};
  if (K.tinh && K.tinh.dem) {                             // độ cao đường bờ theo DEM: mực nước tương đương (ước tính thô)
    const dem = K.tinh.dem, w = K.g.w, h = K.g.h;
    B.demH = R.bo.map((ls, j) => { const v = []; ls.forEach(pl => pl.forEach(p => { const c = Math.floor(p[0]), rr = Math.floor(p[1]); if (c >= 0 && rr >= 0 && c < w && rr < h) { const z = dem[rr * w + c]; if (z === z) v.push(z); } }));
      return {x: R.xs[j], h: v.length ? GSC.trungVi(v) : NaN, n: v.length}; });
    const ok = B.demH.filter(q => q.h === q.h && q.n >= 10); if (ok.length >= 3) { B.demSen = GSC.sen(ok.map(q => q.x), ok.map(q => q.h)); B.demMk = GSC.mk(ok.map(q => q.h)); }
  }
  return B;
}
GS_HOOK.push(async (K) => { if (!K.nuoc) return; K.bo = await boChay(K); });

/* ---------------- đường bờ: hiển thị ---------------- */
function boMau(v, kh) { if (v !== v) return "#98a2b3"; const t = Math.max(-1, Math.min(1, v / kh)), c = hqMauDoc((t + 1) / 2, 0, 1, GS_MAU.xu); return `rgb(${c[0]},${c[1]},${c[2]})`; }
function boKh(B) { const v = B.mc.map(m => Math.abs(m.lrr)).filter(x => x === x).sort((a, b) => a - b); return Math.max(B.U / 4, v.length ? v[Math.floor(0.95 * (v.length - 1))] : 1); }
function boMauNam(j, n) { const c = hqMauDoc(n > 1 ? j / (n - 1) : 1, 0, 1, GS_MAU.viridis); return `rgb(${c[0]},${c[1]},${c[2]})`; }
function boVeBD() {                                      // lớp bản đồ: đường bờ các thời điểm, đường cơ sở, mặt cắt tô theo LRR
  if (GS.boLop) { map.removeLayer(GS.boLop); GS.boLop = null; }
  const K = GS.kq, B = K && K.bo; if (!B || !B.mc || !BO_MAC.hien) return;
  const rd = L.canvas ? L.canvas({padding: 0.3}) : undefined, lop = L.layerGroup(), ll = p => { const q = boG2LL(K, p); return [q[1], q[0]]; }, kh = boKh(B), n = B.bo.length;
  B.bo.forEach((ls, j) => ls.forEach(pl => L.polyline(pl.map(ll), {renderer: rd, color: boMauNam(j, n), weight: j === 0 || j === n - 1 ? 2.2 : 1, opacity: 0.9, interactive: false, pmIgnore: true}).addTo(lop)));
  B.base.forEach(pl => L.polyline(pl.map(ll), {renderer: rd, color: "#111827", weight: 1.2, dashArray: "6 4", interactive: false, pmIgnore: true}).addTo(lop));
  B.mc.forEach(m => { const ln = L.polyline([ll(m.a), ll(m.b)], {renderer: rd, color: boMau(m.lrr, kh), weight: 2.4, opacity: m.lrr === m.lrr ? 0.95 : 0.35, pmIgnore: true});
    ln.bindPopup(() => boPopup(K, m), {maxWidth: 320}); ln.addTo(lop); });
  GS.boLop = lop.addTo(map);
}
function boPopup(K, m) {
  const B = K.bo, q = boG2LL(K, m.p), so = v => (v === v ? (v > 0 ? "+" : "") + gsSo(v, 2) : "–");
  return `<div class="sm"><b>${esc(T("Mặt cắt #{i}", {i: m.id}))}</b> <span class="mu">${q[1].toFixed(5)}, ${q[0].toFixed(5)}</span><br>` +
    `LRR ${so(m.lrr)} ± ${gsSo(m.lci, 2)} ${T("m/năm")} (R² ${gsSo(m.lr2, 2)}) · EPR ${so(m.epr)} · NSM ${so(m.nsm)} m · SCE ${gsSo(m.sce, 1)} m · ${T("{n} thời điểm", {n: m.n})}</div>` + boSvgMC(B, m);
}
function boSvgMC(B, m) {                                  // khoảng cách theo thời gian của một mặt cắt + đường hồi quy
  const pts = B.xs.map((x, j) => [x, m.d[j]]).filter(p => p[1] === p[1]); if (pts.length < 2) return "";
  const W = 300, H = 120, L0 = 38, R0 = 8, T0 = 8, B0 = 22, xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  let x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); if (!(y1 > y0)) { y0 -= 1; y1 += 1; } const pad = (y1 - y0) * 0.1; y0 -= pad; y1 += pad;
  const X = x => L0 + (x - x0) / Math.max(1e-9, x1 - x0) * (W - L0 - R0), Y = y => T0 + (y1 - y) / (y1 - y0) * (H - T0 - B0);
  let s = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" font-family="sans-serif" font-size="9" style="width:100%;height:auto">`;
  [y0 + pad, (y0 + y1) / 2, y1 - pad].forEach(v => { s += `<line x1="${L0}" x2="${W - R0}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="#eaecf0"/><text x="${L0 - 3}" y="${(Y(v) + 3).toFixed(1)}" text-anchor="end" fill="#667085">${gsSo(v, 0)}</text>`; });
  s += `<text x="${L0}" y="${H - 6}" fill="#667085">${Math.floor(x0)}</text><text x="${W - R0}" y="${H - 6}" text-anchor="end" fill="#667085">${Math.floor(x1)}</text>`;
  if (m.lrr === m.lrr) { const mx = xs.reduce((a, b) => a + b, 0) / xs.length, my = ys.reduce((a, b) => a + b, 0) / ys.length, f = x => my + m.lrr / 1 * (x - mx);
    s += `<line x1="${X(x0).toFixed(1)}" y1="${Y(f(x0)).toFixed(1)}" x2="${X(x1).toFixed(1)}" y2="${Y(f(x1)).toFixed(1)}" stroke="#dc2626" stroke-dasharray="4 3"/>`; }
  pts.forEach(p => { s += `<circle cx="${X(p[0]).toFixed(1)}" cy="${Y(p[1]).toFixed(1)}" r="2.6" fill="#2563eb"/>`; });
  return s + `<text x="4" y="10" fill="#344054">m</text></svg>`;
}
function boSvgDoc(B) {                                    // LRR dọc bờ (theo số hiệu mặt cắt) kèm khoảng tin cậy
  const ok = B.mc.filter(m => m.lrr === m.lrr); if (ok.length < 2) return "";
  const W = 520, H = 170, L0 = 44, R0 = 10, T0 = 10, B0 = 26, n = B.mc.length, kh = boKh(B);
  let y0 = Math.min(0, ...ok.map(m => m.lrr - (m.lci === m.lci ? m.lci : 0))), y1 = Math.max(0, ...ok.map(m => m.lrr + (m.lci === m.lci ? m.lci : 0))); if (!(y1 > y0)) { y0 -= 1; y1 += 1; }
  const X = i => L0 + (i - 1) / Math.max(1, n - 1) * (W - L0 - R0), Y = v => T0 + (y1 - v) / (y1 - y0) * (H - T0 - B0);
  let s = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" data-ten="duong_bo_lrr" font-family="sans-serif" font-size="10">`;
  for (let k = 0; k <= 4; k++) { const v = y0 + (y1 - y0) * k / 4; s += `<line x1="${L0}" x2="${W - R0}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="#eaecf0"/><text x="${L0 - 4}" y="${(Y(v) + 3).toFixed(1)}" text-anchor="end" fill="#667085">${gsSo(v, 1)}</text>`; }
  s += `<line x1="${L0}" x2="${W - R0}" y1="${Y(0).toFixed(1)}" y2="${Y(0).toFixed(1)}" stroke="#667085"/>`;
  ok.forEach(m => { if (m.lci === m.lci) s += `<line x1="${X(m.id).toFixed(1)}" x2="${X(m.id).toFixed(1)}" y1="${Y(m.lrr - m.lci).toFixed(1)}" y2="${Y(m.lrr + m.lci).toFixed(1)}" stroke="#d0d5dd"/>`;
    s += `<circle cx="${X(m.id).toFixed(1)}" cy="${Y(m.lrr).toFixed(1)}" r="2.2" fill="${boMau(m.lrr, kh)}"/>`; });
  s += `<text x="${L0}" y="${H - 8}" fill="#667085">#1</text><text x="${W - R0}" y="${H - 8}" text-anchor="end" fill="#667085">#${n}</text>`;
  s += `<text x="${(L0 + W) / 2}" y="${H - 8}" text-anchor="middle" fill="#344054">${esc(T("mặt cắt dọc bờ"))}</text><text x="12" y="${T0 + 6}" fill="#344054">${esc(T("m/năm"))}</text>`;
  return s + "</svg>";
}
function boSvgDem(B) {                                    // độ cao đường bờ theo DEM qua các thời điểm
  const d = (B.demH || []).filter(q => q.h === q.h && q.n >= 10); if (d.length < 2) return "";
  const W = 520, H = 150, L0 = 46, R0 = 10, T0 = 10, B0 = 24, xs = d.map(q => q.x), ys = d.map(q => q.h);
  let y0 = Math.min(...ys), y1 = Math.max(...ys); if (!(y1 > y0)) { y0 -= 0.5; y1 += 0.5; } const pad = (y1 - y0) * 0.1; y0 -= pad; y1 += pad;
  const x0 = Math.min(...xs), x1 = Math.max(...xs), X = x => L0 + (x - x0) / Math.max(1e-9, x1 - x0) * (W - L0 - R0), Y = v => T0 + (y1 - v) / (y1 - y0) * (H - T0 - B0);
  let s = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" data-ten="duong_bo_do_cao" font-family="sans-serif" font-size="10">`;
  for (let k = 0; k <= 3; k++) { const v = y0 + (y1 - y0) * k / 3; s += `<line x1="${L0}" x2="${W - R0}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="#eaecf0"/><text x="${L0 - 4}" y="${(Y(v) + 3).toFixed(1)}" text-anchor="end" fill="#667085">${gsSo(v, 2)}</text>`; }
  s += `<polyline fill="none" stroke="#0891b2" stroke-width="1.8" points="${d.map(q => X(q.x).toFixed(1) + "," + Y(q.h).toFixed(1)).join(" ")}"/>` + d.map(q => `<circle cx="${X(q.x).toFixed(1)}" cy="${Y(q.h).toFixed(1)}" r="2.6" fill="#0891b2"/>`).join("");
  s += `<text x="${L0}" y="${H - 7}" fill="#667085">${Math.floor(x0)}</text><text x="${W - R0}" y="${H - 7}" text-anchor="end" fill="#667085">${Math.floor(x1)}</text><text x="12" y="${T0 + 6}" fill="#344054">m</text>`;
  return s + "</svg>";
}
function boCanvas(K, toiDa) {                             // ảnh: tần suất nước làm nền, đường bờ đầu/cuối, mặt cắt tô theo LRR (cho báo cáo)
  const B = K.bo; if (!B || !B.mc) return null; const g = K.g, k = Math.max(1, Math.floor((toiDa || 1400) / Math.max(g.w, g.h))), c = document.createElement("canvas");
  c.width = g.w * k; c.height = g.h * k; const x = c.getContext && c.getContext("2d"); if (!x) return null;
  const nen = gsCanvas(K, "nuoc|ts|"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); if (nen) { x.imageSmoothingEnabled = false; x.globalAlpha = 0.55; x.drawImage(nen, 0, 0, c.width, c.height); x.globalAlpha = 1; }
  const n = B.bo.length, kh = boKh(B), ve = (pl, mau, w, gach) => { x.beginPath(); pl.forEach((p, i) => (i ? x.lineTo(p[0] * k, p[1] * k) : x.moveTo(p[0] * k, p[1] * k))); x.strokeStyle = mau; x.lineWidth = w; x.setLineDash && x.setLineDash(gach || []); x.stroke(); };
  B.bo.forEach((ls, j) => ls.forEach(pl => ve(pl, boMauNam(j, n), j === 0 || j === n - 1 ? 2 : 0.8)));
  B.base.forEach(pl => ve(pl, "#111827", 1, [6, 4])); x.setLineDash && x.setLineDash([]);
  B.mc.forEach(m => ve([m.a, m.b], boMau(m.lrr, kh), 2));
  return c;
}

/* ---------------- đường bờ: lời nhận định ---------------- */
function boNhanDinh(K) {                                  // -> {tieu, html, tc} hoặc null
  const B = K.bo; if (!B) return null;
  if (B.loi) return {tieu: T("Đường bờ: chưa đo được"), html: `<p>${esc(B.loi)}</p>`, tc: "thap"};
  const t = B.tt; if (!t || !t.n) return {tieu: T("Đường bờ: chưa đo được"), html: `<p>${esc(T("Không tìm được đường bờ liên tục cắt qua các mặt cắt (vùng ít mặt nước, hoặc mặt nước nằm sát ranh giới vùng)."))}</p>`, tc: "thap"};
  const so = v => (v > 0 ? "+" : v < 0 ? "−" : "") + gsSo(Math.abs(v), 2), ll = m => { const q = boG2LL(K, m.p); return `${q[1].toFixed(5)}, ${q[0].toFixed(5)}`; };
  const huong = Math.abs(t.tv) < B.eprU || (t.ptTien < 0.3 && t.ptLui < 0.3) ? 0 : t.tv > 0 ? 1 : -1;
  const tieu = huong === 0 ? T("Đường bờ nhìn chung ổn định") : huong > 0 ? T("Đường bờ tiến về phía nước (bồi tụ hoặc nước rút)") : T("Đường bờ lùi về phía đất (xói lở hoặc nước lấn)");
  let h = `<p>${esc(T("Đo theo kiểu DSAS trên {n} mặt cắt cách nhau {b} m, {e} thời điểm ({a}–{z}): tốc độ hồi quy (LRR) trung vị {tv} m/năm; {pt} % mặt cắt bờ tiến về phía nước, {pl} % lùi về phía đất (có ý nghĩa ở mức 95 %); dịch chuyển thực trung bình {nsm} m.",
    {n: t.n, b: B.o.buoc, e: B.xs.length, a: B.nhan[0], z: B.nhan[B.nhan.length - 1], tv: so(t.tv), pt: Math.round(t.ptTien * 100), pl: Math.round(t.ptLui * 100), nsm: so(t.tbNsm)}))}</p>`;
  const cuc = [];
  if (t.maxTien && t.maxTien.lrr > 0) cuc.push(T("tiến mạnh nhất {v} m/năm tại {d} (mặt cắt #{i})", {v: so(t.maxTien.lrr), d: ll(t.maxTien), i: t.maxTien.id}));
  if (t.maxLui && t.maxLui.lrr < 0) cuc.push(T("lùi mạnh nhất {v} m/năm tại {d} (mặt cắt #{i})", {v: so(t.maxLui.lrr), d: ll(t.maxLui), i: t.maxLui.id}));
  if (cuc.length) h += `<p class="mu">${esc(cuc.join("; "))}.</p>`;
  if (B.nong && B.nong.length) h += `<p class="mu">${esc(T("Đoạn thay đổi tập trung"))}: ${B.nong.slice(0, 3).map(d => esc(T("{k} #{a}–#{b}, trung bình {v} m/năm, quanh {p}", {k: d.dau > 0 ? T("bờ tiến") : T("bờ lùi"), a: d.tu, b: d.den, v: so(d.tb), p: ll(d)}))).join("; ")}.</p>`;
  if (B.demSen && B.demSen.b === B.demSen.b) h += `<p class="mu">${esc(T("Độ cao đường bờ đọc trên DEM thay đổi {v} m/năm (p = {p}): nếu mặt đất ven bờ không đổi thì đây là tốc độ mực nước tương đương. DEM GLO-30 sai số vài mét nên chỉ dùng để xem hướng.", {v: so(B.demSen.b), p: gsPchu(B.demMk.p)}))}</p>`;
  h += `<p class="mu">${esc(T("Sai số vị trí đường bờ khoảng ±{u} m (nửa điểm ảnh), tương ứng ±{e} m/năm cho tốc độ điểm đầu – điểm cuối.", {u: gsSo(B.U, 1), e: gsSo(B.eprU, 2)}))}</p>`;
  const tc = B.xs.length >= 5 && t.n >= 10 ? (Math.max(t.ptTien, t.ptLui) >= 0.5 ? "cao" : "vua") : "thap";
  return {tieu, html: h, tc};
}
const _gsDienGiai322 = gsDienGiai;
gsDienGiai = function (K) {                                // thêm thẻ đường bờ ngay sau thẻ mặt nước
  const D = _gsDienGiai322.apply(this, arguments), b = boNhanDinh(K); if (!b || !D.ketLuan) return D;
  const the = gsThe("", b.tieu, b.html, b.tc), i = K.nuoc ? 1 : 0; D.ketLuan.splice(Math.min(i, D.ketLuan.length), 0, the);
  if (K.bo && K.bo.tt && K.bo.tt.n && K.bo.tt.maxLui && K.bo.tt.maxLui.lrr < -K.bo.eprU) D.khuyen.splice(0, 0, T("Đường bờ: kiểm tra các đoạn lùi mạnh bằng ảnh độ phân giải cao, đo thực địa; xuất GeoJSON mặt cắt (thẻ Đường bờ) để đưa vào GIS."));
  if (typeof khNhanDinh === "function") { const kh = khNhanDinh(K); if (kh) D.ketLuan.push(gsThe("", kh.tieu, kh.html, kh.tc)); }
  return D;
};

/* ---------------- đường bờ: thẻ trong bảng Giám sát ---------------- */
(function boTao() {
  const b0 = gs$("gsKQ") && gs$("gsKQ").querySelector('[data-gtab="bang"]'), tab = b0 && b0.parentElement; if (!tab) return;
  tab.querySelector('[data-gtab="bang"]').insertAdjacentHTML("beforebegin", `<button data-gtab="bo"></button>`);
  tab.querySelector('[data-gtab="tinh"]').insertAdjacentHTML("afterend", `<button data-gtab="kh"></button>`);
  gs$("gsKQ").querySelector('[data-gpane="bang"]').insertAdjacentHTML("beforebegin", `<div data-gpane="bo" hidden><div id="gsBoTS" class="vg-o"></div><div id="gsBo"></div></div>`);
  gs$("gsKQ").querySelector('[data-gpane="tinh"]').insertAdjacentHTML("afterend", `<div data-gpane="kh" hidden><div id="gsKH"></div></div>`);
  const x = gs$("gsKQ").querySelector('[data-gpane="xuat"] .row');
  if (x) x.insertAdjacentHTML("beforeend", `<button type="button" id="gsBoGJ"></button><button type="button" id="gsBoCSV"></button>`);
  gs$("gsBoGJ").onclick = () => boXuatGJ(); gs$("gsBoCSV").onclick = () => boXuatCSV();
  gs$("gsP").addEventListener("click", e => {
    const b = e.target.closest("[data-boc]"); if (!b) return;
    if (b.dataset.boc === "chay") boChayLai(); else if (b.dataset.boc === "gj") boXuatGJ(); else if (b.dataset.boc === "csv") boXuatCSV();
  });
  gs$("gsP").addEventListener("change", e => { if (e.target.id === "boHien") { BO_MAC.hien = e.target.checked; boLuu(); boVeBD(); } });
})();
const _gsChu322 = gsChu;
gsChu = function () { _gsChu322.apply(this, arguments); const w = gs$("gsP"); if (!w) return;
  w.querySelectorAll('[data-gtab="bo"]').forEach(x => { x.textContent = T("Đường bờ"); x.classList.toggle("on", GS.tab === "bo"); });
  w.querySelectorAll('[data-gtab="kh"]').forEach(x => { x.textContent = T("Nguyên nhân"); x.classList.toggle("on", GS.tab === "kh"); });
  if (gs$("gsBoGJ")) { gs$("gsBoGJ").textContent = T("GeoJSON đường bờ, mặt cắt"); gs$("gsBoCSV").textContent = T("CSV mặt cắt"); } };
function boVeThe() {
  const K = GS.kq, e = gs$("gsBo"), ts = gs$("gsBoTS"); if (!e) return; const B = K && K.bo;
  if (!K || !K.nuoc) { ts.innerHTML = ""; e.innerHTML = `<p class="mu sm">${esc(T("Chưa có mặt nước: chọn MNDWI, NDWI hoặc VV (radar) rồi chạy giám sát."))}</p>`; return; }
  const md = boMacDinh(K), o = Object.assign({}, BO_MAC, B && B.o ? B.o : {}), v = (k) => o[k] || md[k];
  ts.innerHTML = `<span>${esc(T("Khoảng cách mặt cắt"))}</span><span class="gs-h"><input id="boBuoc" type="number" min="${Math.round(K.res)}" step="10" value="${v("buoc")}"> m</span>` +
    `<span>${esc(T("Chiều dài mỗi phía"))}</span><span class="gs-h"><input id="boL" type="number" min="${Math.round(5 * K.res)}" step="50" value="${v("L")}"> m</span>` +
    `<span>${esc(T("Làm trơn đường cơ sở"))}</span><span class="gs-h"><input id="boTron" type="number" min="0" step="10" value="${v("tron")}"> m</span>` +
    `<span>${esc(T("Bỏ mảng nước, đất nhỏ hơn"))}</span><span class="gs-h"><input id="boMin" type="number" min="0" step="0.5" value="${o.minHa}"> ${esc(T("ha"))}</span>` +
    `<span>${esc(T("Giao cắt dùng"))}</span><span class="gs-h"><select id="boChon"><option value="gan">${esc(T("gần đường cơ sở nhất"))}</option><option value="xa">${esc(T("xa đường cơ sở nhất"))}</option></select>` +
    `<label><input type="checkbox" id="boHien"${BO_MAC.hien ? " checked" : ""}> ${esc(T("hiện trên bản đồ"))}</label><button type="button" data-boc="chay">${esc(T("Tính lại"))}</button></span>`;
  gs$("boChon").value = o.chon || "gan";
  if (!B) { e.innerHTML = `<p class="mu sm">${esc(T("Đang tính…"))}</p>`; return; }
  const nd = boNhanDinh(K); let h = nd ? gsThe("", nd.tieu, nd.html, nd.tc) : "";
  if (B.mc && B.tt && B.tt.n) {
    h += `<p class="mu sm">${esc(T("LRR từng mặt cắt dọc bờ (vạch xám: khoảng tin cậy 95 %); xanh: bờ tiến về phía nước, đỏ: bờ lùi về phía đất. Nhấp một mặt cắt trên bản đồ để xem khoảng cách theo thời gian."))}<button class="gs-luu" type="button" data-svg="duong_bo_lrr">SVG</button></p>` + boSvgDoc(B);
    h += `<div class="leg"><span><i class="ramp" style="background:linear-gradient(90deg,${GS_MAU.xu.join(",")})"></i> ${esc(T("LRR: lùi … tiến (±{k} m/năm)", {k: gsSo(boKh(B), 1)}))}</span>` +
      B.nhan.map((nh, j) => j === 0 || j === B.nhan.length - 1 ? `<span><i style="background:${boMauNam(j, B.nhan.length)}"></i>${esc(T("đường bờ {k}", {k: nh}))}</span>` : "").join("") + `<span><i style="background:#111827"></i>${esc(T("đường cơ sở"))}</span></div>`;
    if (B.demH && boSvgDem(B)) h += `<p class="mu sm" style="margin-top:6px">${esc(T("Độ cao đường bờ theo DEM (trung vị các điểm trên đường bờ mỗi thời điểm)"))}<button class="gs-luu" type="button" data-svg="duong_bo_do_cao">SVG</button></p>` + boSvgDem(B);
    h += boBang(K);
    h += `<div class="row"><button type="button" data-boc="gj">${esc(T("GeoJSON đường bờ, mặt cắt"))}</button><button type="button" data-boc="csv">${esc(T("CSV mặt cắt"))}</button></div>`;
  }
  e.innerHTML = h;
}
function boBang(K) {                                      // bảng: thời điểm, chiều dài đường bờ, vị trí trung bình so với đường cơ sở
  const B = K.bo, r = K.res;
  const dongNam = B.nhan.map((nh, j) => { const len = B.bo[j].reduce((s, pl) => s + DSAS.dai(pl), 0) * r / 1000, d = B.mc.map(m => m.d[j]).filter(v => v === v);
    return `<tr><td>${esc(nh)}</td><td class="so">${B.nObs[j]}</td><td class="so">${gsSo(len, 2)}</td><td class="so">${d.length}</td><td class="so">${d.length ? gsSo(GSC.trungVi(d), 1) : "–"}</td>${B.demH ? `<td class="so">${gsSo(B.demH[j].h, 2)}</td>` : ""}</tr>`; }).join("");
  return `<table><tr><th>${T("Thời điểm")}</th><th class="so">${T("số kỳ gộp")}</th><th class="so">${T("chiều dài bờ (km)")}</th><th class="so">${T("mặt cắt cắt qua")}</th><th class="so">${T("vị trí trung vị (m)")}</th>${B.demH ? `<th class="so">${T("độ cao bờ DEM (m)")}</th>` : ""}</tr>${dongNam}</table>`;
}
async function boChayLai() {
  const K = GS.kq; if (!K || !K.nuoc) return; const so = (id, d) => { const v = +gs$(id).value; return isFinite(v) && v >= 0 ? v : d; };
  const md = boMacDinh(K); Object.assign(BO_MAC, {buoc: so("boBuoc", md.buoc), L: so("boL", md.L), tron: so("boTron", md.tron), minHa: so("boMin", 1), chon: gs$("boChon").value}); boLuu();
  gs$("gsBo").innerHTML = `<p class="mu sm">${esc(T("Đang tính…"))}</p>`; K.bo = await boChay(K, BO_MAC); boVeThe(); boVeBD(); gsVeND();
}
const _gsVeHet322 = gsVeHet;
gsVeHet = async function () { await _gsVeHet322.apply(this, arguments); boVeThe(); boVeBD(); if (typeof khVeThe === "function") khVeThe(); };
const _gsMo322 = gsMo;
gsMo = async function (on) { const r = await _gsMo322.apply(this, arguments); if (gs$("gsP").hidden && GS.boLop) { map.removeLayer(GS.boLop); GS.boLop = null; } return r; };

/* ---------------- đường bờ: xuất ---------------- */
function boGJ(K) {
  const B = K.bo, ll = p => boG2LL(K, p).map(v => +v.toFixed(7)), fs = [];
  B.bo.forEach((ls, j) => { if (ls.length) fs.push({type: "Feature", geometry: {type: "MultiLineString", coordinates: ls.map(pl => pl.map(ll))}, properties: {lop: "duong_bo", thoi_diem: B.nhan[j], nam: +B.xs[j].toFixed(3), so_ky: B.nObs[j], chieu_dai_km: +(ls.reduce((s, pl) => s + DSAS.dai(pl), 0) * K.res / 1000).toFixed(3)}}); });
  B.base.forEach(pl => fs.push({type: "Feature", geometry: {type: "LineString", coordinates: pl.map(ll)}, properties: {lop: "duong_co_so"}}));
  B.mc.forEach(m => { const pr = {lop: "mat_cat", id: m.id, n: m.n, nsm_m: +m.nsm.toFixed(2), sce_m: +m.sce.toFixed(2), epr_m_nam: +m.epr.toFixed(3), lrr_m_nam: +m.lrr.toFixed(3), lr2: +(+m.lr2).toFixed(3), lse: +m.lse.toFixed(3), lci95: +m.lci.toFixed(3)};
    B.nhan.forEach((nh, j) => { pr["d_" + nh] = m.d[j] === m.d[j] ? +m.d[j].toFixed(2) : null; });
    Object.keys(pr).forEach(k => { if (typeof pr[k] === "number" && !isFinite(pr[k])) pr[k] = null; });
    fs.push({type: "Feature", geometry: {type: "LineString", coordinates: [ll(m.a), ll(m.b)]}, properties: pr}); });
  return {type: "FeatureCollection", name: "duong_bo_dsas", features: fs};
}
function boCSVrows(K) {
  const B = K.bo; return B.mc.map(m => { const q = boG2LL(K, m.p), r = {id: m.id, lon: +q[0].toFixed(6), lat: +q[1].toFixed(6), n: m.n, nsm_m: m.nsm, sce_m: m.sce, epr_m_nam: m.epr, lrr_m_nam: m.lrr, lr2: m.lr2, lse: m.lse, lci95: m.lci};
    B.nhan.forEach((nh, j) => { r["d_" + nh] = m.d[j]; }); Object.keys(r).forEach(k => { if (typeof r[k] === "number" && !isFinite(r[k])) r[k] = ""; else if (typeof r[k] === "number") r[k] = +r[k].toFixed(4); }); return r; });
}
function boXuatGJ() { const K = GS.kq; if (!K || !K.bo || !K.bo.mc) { msg(T("chưa có kết quả đường bờ"), "wa", 3000); return; } download(gsTenTep(K, "duong_bo_mat_cat") + ".geojson", JSON.stringify(boGJ(K)), "application/geo+json"); }
function boXuatCSV() { const K = GS.kq; if (!K || !K.bo || !K.bo.mc) { msg(T("chưa có kết quả đường bờ"), "wa", 3000); return; }
  const rows = boCSVrows(K); download(gsTenTep(K, "mat_cat_dsas") + ".csv", CORE.toCSV(rows, Object.keys(rows[0] || {id: 1})), "text/csv"); }

/* ---------------- ① báo cáo: mục đường bờ ---------------- */
async function bcBo(K, ctx, fig, svg, tab) {
  const B = K.bo, nd = boNhanDinh(K); if (!nd) return "";
  let h = `<h3>${esc(T("Dịch chuyển đường bờ (kiểu DSAS)"))}</h3>` + gsThe("", nd.tieu, nd.html, nd.tc);
  if (!B.mc || !B.tt || !B.tt.n) return h;
  h += fig(await bcAnh(ctx, boCanvas(K, 1600), 1600, true), T("Đường bờ {a} và {b} (đậm), các năm giữa (mảnh), đường cơ sở (nét đứt) và {n} mặt cắt tô theo tốc độ LRR: xanh là bờ tiến về phía nước, đỏ là bờ lùi về phía đất; nền là tần suất có nước.",
    {a: B.nhan[0], b: B.nhan[B.nhan.length - 1], n: B.mc.length}));
  h += svg(boSvgDoc(B), T("Tốc độ LRR từng mặt cắt dọc bờ, kèm khoảng tin cậy 95 %."));
  if (boSvgDem(B)) h += svg(boSvgDem(B), T("Độ cao đường bờ đọc trên DEM qua các thời điểm (mực nước tương đương, ước tính thô)."));
  h += tab(T("Đường bờ theo thời điểm."), boBang(K));
  if (B.nong && B.nong.length) h += tab(T("Các đoạn thay đổi tập trung."), `<table><tr><th>${T("Đoạn")}</th><th>${T("Hướng")}</th><th class="so">${T("số mặt cắt")}</th><th class="so">${T("LRR trung bình (m/năm)")}</th><th class="so">${T("cực trị")}</th><th>${T("Vị trí")}</th></tr>` +
    B.nong.map(d => { const q = boG2LL(K, d.p); return `<tr><td>#${d.tu}–#${d.den}</td><td>${esc(d.dau > 0 ? T("bờ tiến") : T("bờ lùi"))}</td><td class="so">${d.n}</td><td class="so">${gsSo(d.tb, 2)}</td><td class="so">${gsSo(d.cuc, 2)}</td><td>${q[1].toFixed(5)}, ${q[0].toFixed(5)}</td></tr>`; }).join("") + "</table>");
  h += `<p class="mu sm">${esc(T("Phương pháp: đường bờ là ranh giới nước – đất của mặt nạ nước từng thời điểm (gộp theo năm với chuỗi tháng, quý; bỏ mảng nhỏ); đường cơ sở là đường bờ trung bình đã làm trơn; mặt cắt vuông góc cách {b} m, dài {l} m mỗi phía; NSM, SCE, EPR, LRR theo định nghĩa của DSAS (USGS).", {b: B.o.buoc, l: B.o.L}))}</p>`;
  return h;
}

/* =============================== ② RANH GIỚI HÀNH CHÍNH CHI TIẾT =============================== */
const HC_OVP = ["https://overpass-api.de/api/interpreter", "https://overpass.private.coffee/api/interpreter", "https://overpass.kumi.systems/api/interpreter"];
async function hcOverpass(lat, lon) {                    // mọi vùng hành chính chứa điểm -> [{osm, cap, ten}]
  const q = `[out:json][timeout:20];is_in(${lat.toFixed(6)},${lon.toFixed(6)})->.a;area.a[boundary=administrative][admin_level];out tags;`;
  const hoi = async u => { const r = await hcFetch(u, {method: "POST", body: "data=" + encodeURIComponent(q), headers: {"Content-Type": "application/x-www-form-urlencoded"}}, 22000);
    if (!r.ok) throw new Error("Overpass " + r.status); const j = await r.json(); if (!j || !Array.isArray(j.elements)) throw new Error("Overpass"); return j.elements; };
  let el; try { el = await Promise.any(HC_OVP.slice(0, 2).map(hoi)); } catch (e) { el = await hoi(HC_OVP[2]); }
  return el.map(a => { const id = +a.id, rel = id >= 3600000000, tg = a.tags || {}; return {osm: [rel ? "relation" : "way", rel ? id - 3600000000 : id - 2400000000], cap: +tg.admin_level || 99,
    ten: tg["name:" + (LANG || "en")] || tg.name || tg["name:en"] || "", kieu: tg.border_type || tg["admin_type"] || "", loai: tg.place || ""}; }).filter(x => x.osm[1] > 0);
}
async function hcNomiCap(lat, lon) {                     // Nominatim: điểm chi tiết nhất rồi danh sách cấp hành chính của nó
  await hcCho(); const r = await hcFetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat.toFixed(6)}&lon=${lon.toFixed(6)}&zoom=18&accept-language=${encodeURIComponent(LANG || "en")}`);
  if (!r.ok) throw new Error("Nominatim " + r.status); const j = await r.json(); if (!j || !j.osm_id) return {ds: [], cc: null};
  await hcCho(); const d = await (await hcFetch(`https://nominatim.openstreetmap.org/details?osmtype=${String(j.osm_type || "W")[0].toUpperCase()}&osmid=${j.osm_id}&addressdetails=1&format=json&accept-language=${encodeURIComponent(LANG || "en")}`)).json();
  const ds = (d.address || []).filter(a => a.osm_type === "R" && (a.class === "boundary" || a.admin_level) && a.osm_id).map(a => ({osm: ["relation", +a.osm_id], cap: +a.admin_level || 99, ten: a.localname || "", kieu: a.type === "administrative" ? "" : a.type || ""}));
  return {ds, cc: (j.address && j.address.country_code) || d.country_code || null};
}
const HC_CAP_TEN = {2: "quốc gia", 3: "vùng, liên bang", 4: "tỉnh, bang, chủ thể", 5: "vùng trong tỉnh", 6: "huyện, quận, phường (sau 2025)", 7: "đô thị, huyện", 8: "xã, phường, thị trấn", 9: "khu, phường trong đô thị", 10: "tiểu khu, thôn", 11: "tổ dân phố, xóm"};
function hcCapTen(x) { return x.cap && x.cap < 99 ? T("cấp {n}", {n: x.cap}) + " · " + T(HC_CAP_TEN[x.cap] || "") : hcKieu(x.kieu); }
async function hcDaGiac(ds) {                            // tải ranh giới (GeoJSON) cho các mục chưa có, theo nhóm độ chi tiết
  const can = ds.filter(x => !x.gj && x.osm), nhom = {};
  can.forEach(x => { const th = x.cap <= 3 ? 0.01 : x.cap === 4 ? 0.002 : 0.0003; (nhom[th] = nhom[th] || []).push(x); });
  for (const th of Object.keys(nhom)) { const g = nhom[th];
    for (let i = 0; i < g.length; i += 40) { const lo = g.slice(i, i + 40); await hcCho();
      const r = await hcFetch(`https://nominatim.openstreetmap.org/lookup?osm_ids=${lo.map(x => x.osm[0][0].toUpperCase() + x.osm[1]).join(",")}&format=jsonv2&polygon_geojson=1&polygon_threshold=${th}&accept-language=${encodeURIComponent(LANG || "en")}`, {}, 30000);
      if (!r.ok) continue; const arr = await r.json();
      (arr || []).forEach(a => { const x = lo.find(q => q.osm[1] === +a.osm_id && q.osm[0][0] === String(a.osm_type)[0]); if (!x || !a.geojson || !/Polygon/.test(a.geojson.type)) return;
        x.gj = a.geojson; x.day = a.display_name || x.day || ""; if (!x.ten) x.ten = a.name || (a.display_name || "").split(",")[0]; if (!x.rank) x.rank = a.place_rank; }); } }
}
hcTim = async function (lat, lon, moi) {                 // bản 3.22: mọi cấp hành chính chứa điểm (OSM), chi tiết nhất có thể
  const ds = [], tok = ++HC.tok, them = arr => { arr.forEach(x => { const id = x.osm[0][0] + x.osm[1], cu = ds.find(q => q.id === id);
      if (cu) { if (!cu.ten && x.ten) cu.ten = x.ten; if (cu.cap === 99 && x.cap < 99) cu.cap = x.cap; return; } ds.push(Object.assign({id, gj: null, day: ""}, x)); });
    ds.sort((a, b) => (a.cap - b.cap) || ((a.rank || 0) - (b.rank || 0))); if (moi && tok === HC.tok) moi(ds.slice()); };
  const pOvp = hcOverpass(lat, lon).then(them).catch(e => { HC.loiOvp = String(e.message || e); });
  let cc = null; try { const n = await hcNomiCap(lat, lon); cc = n.cc; them(n.ds); } catch (e) { HC.loiNomi = String(e.message || e); }
  await pOvp; if (tok !== HC.tok) return ds;
  if (ds.length && !ds.some(x => x.cap === 2)) {                        // thiếu cấp quốc gia (Nominatim không liệt kê): hỏi thêm một lần
    try { await hcCho(); const r = await hcFetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat.toFixed(6)}&lon=${lon.toFixed(6)}&zoom=3&polygon_geojson=1&polygon_threshold=0.01&accept-language=${encodeURIComponent(LANG || "en")}`);
      const j = r.ok ? await r.json() : null; if (j && j.osm_id && j.geojson && /Polygon/.test(j.geojson.type)) them([{osm: [j.osm_type, +j.osm_id], cap: 2, ten: j.name || "", kieu: "country", gj: j.geojson, day: j.display_name || ""}]); } catch (e) { /* bỏ */ }
  }
  if (!ds.length) {                                        // dự phòng: cách cũ (Nominatim theo mức phóng)
    for (const z of HC_ZOOM) { if (tok !== HC.tok) break;
      try { await hcCho(); const r = await hcFetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat.toFixed(6)}&lon=${lon.toFixed(6)}&zoom=${z}&polygon_geojson=1&polygon_threshold=0.0003&accept-language=${encodeURIComponent(LANG || "en")}`);
        if (!r.ok) continue; const j = await r.json(); if (!j || j.error || !j.osm_id || !j.geojson || !/Polygon/.test(j.geojson.type)) continue;
        them([{osm: [j.osm_type, +j.osm_id], cap: 99, rank: j.place_rank, ten: j.name || (j.display_name || "").split(",")[0], kieu: j.addresstype || j.type, gj: j.geojson, day: j.display_name || ""}]); } catch (e) { /* bỏ */ } }
  }
  HC.cc = cc;
  try { await hcDaGiac(ds); } catch (e) { /* ranh giới tải sau khi bấm */ }
  if (moi && tok === HC.tok) moi(ds.slice());
  return ds.filter(x => x.gj);
};
hcVe = function (tt) {                                    // danh sách cấp: số cấp OSM, tên loại, nút xem / lấy làm vùng
  let e = gs$("vnHC"); const P = gs$("vnP"); if (!P) return;
  if (!e) { const hd = gs$("vnHD"); hd.insertAdjacentHTML("afterend", `<div id="vnHC" data-noi18n></div>`); e = gs$("vnHC");
    e.addEventListener("click", ev => { const b = ev.target.closest("[data-hc]"); if (b) hcLay(b.dataset.hc, ev.target.closest("[data-xem]") ? "xem" : "lay"); }); }
  e.hidden = false;
  e.innerHTML = `<div class="mu sm">${esc(tt || "")}</div>` + HC.ds.map(x => `<div class="vn-hc"><b>${esc(x.ten || "?")}</b> <span class="mu">${esc(hcCapTen(x))}</span>` +
    `<span style="margin-left:auto"></span>${x.gj ? "" : `<span class="mu sm">${esc(T("chưa có ranh giới"))}</span>`}<button type="button" data-hc="${esc(x.id)}" data-xem title="${esc(T("hiện ranh giới trên bản đồ"))}"${x.gj ? "" : " disabled"}>👁</button>` +
    `<button type="button" data-hc="${esc(x.id)}" class="on"${x.gj ? "" : " disabled"}>${esc(T("Lấy làm vùng"))}</button></div>`).join("");
};
const _hcNhap322 = hcNhap;
hcNhap = async function (q) { await _hcNhap322.apply(this, arguments); const co = HC.ds.filter(x => x.gj).length;
  if (HC.ds.length) hcVe(T("{n} cấp hành chính chứa điểm (OpenStreetMap, từ quốc gia đến cấp nhỏ nhất có trong dữ liệu): chọn một cấp để lấy ranh giới làm vùng nghiên cứu", {n: co})); };

/* ---------------- lớp geoBoundaries: ranh giới ADM0–ADM5 của mọi quốc gia ---------------- */
const GB = {api: "https://www.geoboundaries.org/api/current/gbOpen/", ds: null, cap: {}, gj: {}, lop: null, iso: ls("laymau_hp_gb_iso") || "", adm: ls("laymau_hp_gb_adm") || ""};   // chưa chọn: cấp chi tiết nhất
const GB_ISO2 = "AD:AND,AE:ARE,AF:AFG,AG:ATG,AL:ALB,AM:ARM,AO:AGO,AR:ARG,AT:AUT,AU:AUS,AZ:AZE,BA:BIH,BB:BRB,BD:BGD,BE:BEL,BF:BFA,BG:BGR,BH:BHR,BI:BDI,BJ:BEN,BN:BRN,BO:BOL,BR:BRA,BS:BHS,BT:BTN,BW:BWA,BY:BLR,BZ:BLZ,CA:CAN,CD:COD,CF:CAF,CG:COG,CH:CHE,CI:CIV,CL:CHL,CM:CMR,CN:CHN,CO:COL,CR:CRI,CU:CUB,CV:CPV,CY:CYP,CZ:CZE,DE:DEU,DJ:DJI,DK:DNK,DM:DMA,DO:DOM,DZ:DZA,EC:ECU,EE:EST,EG:EGY,ER:ERI,ES:ESP,ET:ETH,FI:FIN,FJ:FJI,FM:FSM,FR:FRA,GA:GAB,GB:GBR,GD:GRD,GE:GEO,GH:GHA,GM:GMB,GN:GIN,GQ:GNQ,GR:GRC,GT:GTM,GW:GNB,GY:GUY,HN:HND,HR:HRV,HT:HTI,HU:HUN,ID:IDN,IE:IRL,IL:ISR,IN:IND,IQ:IRQ,IR:IRN,IS:ISL,IT:ITA,JM:JAM,JO:JOR,JP:JPN,KE:KEN,KG:KGZ,KH:KHM,KI:KIR,KM:COM,KN:KNA,KP:PRK,KR:KOR,KW:KWT,KZ:KAZ,LA:LAO,LB:LBN,LC:LCA,LI:LIE,LK:LKA,LR:LBR,LS:LSO,LT:LTU,LU:LUX,LV:LVA,LY:LBY,MA:MAR,MC:MCO,MD:MDA,ME:MNE,MG:MDG,MH:MHL,MK:MKD,ML:MLI,MM:MMR,MN:MNG,MR:MRT,MT:MLT,MU:MUS,MV:MDV,MW:MWI,MX:MEX,MY:MYS,MZ:MOZ,NA:NAM,NE:NER,NG:NGA,NI:NIC,NL:NLD,NO:NOR,NP:NPL,NR:NRU,NZ:NZL,OM:OMN,PA:PAN,PE:PER,PG:PNG,PH:PHL,PK:PAK,PL:POL,PS:PSE,PT:PRT,PW:PLW,PY:PRY,QA:QAT,RO:ROU,RS:SRB,RU:RUS,RW:RWA,SA:SAU,SB:SLB,SC:SYC,SD:SDN,SE:SWE,SG:SGP,SI:SVN,SK:SVK,SL:SLE,SM:SMR,SN:SEN,SO:SOM,SR:SUR,SS:SSD,ST:STP,SV:SLV,SY:SYR,SZ:SWZ,TD:TCD,TG:TGO,TH:THA,TJ:TJK,TL:TLS,TM:TKM,TN:TUN,TO:TON,TR:TUR,TT:TTO,TV:TUV,TW:TWN,TZ:TZA,UA:UKR,UG:UGA,US:USA,UY:URY,UZ:UZB,VA:VAT,VC:VCT,VE:VEN,VN:VNM,VU:VUT,WS:WSM,XK:XKX,YE:YEM,ZA:ZAF,ZM:ZMB,ZW:ZWE";
function gbIso3(cc) { const m = new RegExp("(?:^|,)" + String(cc || "").toUpperCase() + ":([A-Z]{3})").exec(GB_ISO2); return m ? m[1] : null; }
async function gbJson(u) { const r = await hcFetch(u, {}, 60000); if (!r.ok) throw new Error("geoBoundaries " + r.status); return r.json(); }
async function gbQuocGia() { if (!GB.ds) { const a = await gbJson(GB.api + "ALL/ADM0/"); GB.ds = (Array.isArray(a) ? a : [a]).map(x => [x.boundaryISO, x.boundaryName]).sort((p, q) => p[1].localeCompare(q[1])); } return GB.ds; }
async function gbCap(iso) { if (!GB.cap[iso]) { const a = await gbJson(GB.api + iso + "/ALL/"); GB.cap[iso] = (Array.isArray(a) ? a : [a]).map(x => ({adm: x.boundaryType, n: +x.admUnitCount, nam: x.boundaryYearRepresented, u: x.simplifiedGeometryGeoJSON || x.gjDownloadURL, nguon: x.boundarySource || ""})).sort((p, q) => p.adm.localeCompare(q.adm)); } return GB.cap[iso]; }
function gbTT(s) { const e = gs$("gbTT"); if (e) e.textContent = s || ""; }
(function gbTao() {
  const ds = gs$("vnDS"); if (!ds) return;
  ds.insertAdjacentHTML("beforebegin", `<details id="gbW"><summary data-t="gbT"></summary><div class="mu sm" data-t="gbGT"></div>
    <div class="row"><select id="gbIso" style="flex:1;min-width:0"></select><button type="button" id="gbDay" title=""></button></div>
    <div class="row"><select id="gbAdm" style="flex:1;min-width:0"></select><button type="button" id="gbHien" class="on"></button><button type="button" id="gbAn"></button></div>
    <div class="mu sm" id="gbTT"></div></details>`);
  gs$("gbW").addEventListener("toggle", () => { if (gs$("gbW").open) gbMo(); });
  gs$("gbIso").onchange = async () => { GB.iso = gs$("gbIso").value; ls("laymau_hp_gb_iso", GB.iso); await gbVeCap(); };
  gs$("gbAdm").onchange = () => { GB.adm = gs$("gbAdm").value; ls("laymau_hp_gb_adm", GB.adm); };
  gs$("gbHien").onclick = () => gbHien(); gs$("gbAn").onclick = () => { if (GB.lop) { map.removeLayer(GB.lop); GB.lop = null; } gbTT(""); };
  gs$("gbDay").onclick = async () => { const c = map.getCenter(); gbTT(T("đang xác định quốc gia ở giữa bản đồ…"));
    try { await hcCho(); const r = await hcFetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${c.lat.toFixed(5)}&lon=${c.lng.toFixed(5)}&zoom=3`); const j = await r.json(); const iso = gbIso3(j && j.address && j.address.country_code);
      if (iso) { GB.iso = iso; ls("laymau_hp_gb_iso", iso); gs$("gbIso").value = iso; await gbVeCap(); } else gbTT(T("không xác định được quốc gia")); } catch (e) { gbTT(T("lỗi: ") + (e.message || e)); } };
})();
async function gbMo() {
  const s = gs$("gbIso"); if (s.options.length > 1) return; gbTT(T("đang tải danh sách quốc gia…"));
  try { const ds = await gbQuocGia(); s.innerHTML = `<option value="">${esc(T("chọn quốc gia…"))}</option>` + ds.map(([i, n]) => `<option value="${esc(i)}">${esc(n)} (${esc(i)})</option>`).join("");
    if (!GB.iso) { const c = map.getCenter(); GB.iso = c.lat > 8 && c.lat < 24 && c.lng > 102 && c.lng < 110 ? "VNM" : ""; }
    s.value = GB.iso; gbTT(""); if (GB.iso) await gbVeCap(); } catch (e) { gbTT(T("lỗi: ") + (e.message || e)); }
}
function gbVeLai() {                                     // dựng lại các danh sách theo ngôn ngữ đang chọn
  const si = gs$("gbIso"), sa = gs$("gbAdm"); if (!si || !GB.ds) return; gbTT("");
  si.innerHTML = `<option value="">${esc(T("chọn quốc gia…"))}</option>` + GB.ds.map(([i, n]) => `<option value="${esc(i)}">${esc(n)} (${esc(i)})</option>`).join(""); si.value = GB.iso || "";
  const c = GB.cap[GB.iso]; if (c && sa) { sa.innerHTML = c.map(x => `<option value="${esc(x.adm)}">${esc(x.adm)} · ${esc(T("{n} đơn vị", {n: x.n}))} · ${esc(String(x.nam || ""))}</option>`).join(""); sa.value = GB.adm; }
}
async function gbVeCap() {
  const s = gs$("gbAdm"); s.innerHTML = ""; if (!GB.iso) return; gbTT(T("đang tải các cấp…"));
  try { const c = await gbCap(GB.iso); s.innerHTML = c.map(x => `<option value="${esc(x.adm)}">${esc(x.adm)} · ${esc(T("{n} đơn vị", {n: x.n}))} · ${esc(String(x.nam || ""))}</option>`).join("");
    s.value = c.some(x => x.adm === GB.adm) ? GB.adm : c[c.length - 1].adm; GB.adm = s.value;
    gbTT(T("{n} cấp có sẵn; cấp chi tiết nhất: {a}", {n: c.length, a: c[c.length - 1].adm})); } catch (e) { gbTT(T("lỗi: ") + (e.message || e)); }
}
async function gbHien() {
  const c = (GB.cap[GB.iso] || []).find(x => x.adm === GB.adm); if (!c) { gbTT(T("chọn quốc gia và cấp")); return; }
  const k = GB.iso + "/" + GB.adm; gbTT(T("đang tải ranh giới {a} ({n} đơn vị)…", {a: GB.adm, n: c.n}));
  try { if (!GB.gj[k]) GB.gj[k] = await gbJson(c.u);
    if (GB.lop) map.removeLayer(GB.lop); const rd = L.canvas ? L.canvas({padding: 0.2}) : undefined;
    GB.lop = L.geoJSON(GB.gj[k], {renderer: rd, pmIgnore: true, style: {color: "#7c3aed", weight: 1, fillOpacity: 0.02},
      onEachFeature: (f, l) => { const ten = (f.properties && (f.properties.shapeName || f.properties.shapeISO)) || "?"; l.bindTooltip(esc(ten), {sticky: true});
        l.on("click", ev => { L.DomEvent.stopPropagation(ev); gbChon(f, ten); }); }}).addTo(map);
    gbTT(T("{a}: {n} đơn vị. Nhấp một đơn vị trên bản đồ để lấy làm vùng nghiên cứu. Nguồn: geoBoundaries (CC BY 4.0), năm {y}.", {a: GB.adm, n: GB.gj[k].features ? GB.gj[k].features.length : c.n, y: c.nam || "?"}));
  } catch (e) { gbTT(T("lỗi: ") + (e.message || e)); }
}
function gbChon(f, ten) {
  const div = document.createElement("div"); div.className = "sm";
  div.innerHTML = `<b>${esc(ten)}</b> <span class="mu">${esc(GB.iso)} · ${esc(GB.adm)}</span><br><button type="button" class="on">${esc(T("Lấy làm vùng"))}</button>`;
  div.querySelector("button").onclick = () => { try { const g = f.geometry, mp = g.type === "Polygon" ? [g.coordinates] : g.coordinates;
      const v = vnTao(mp, "gb", ten, {nguon: "geoBoundaries", cap_hc: GB.adm, iso: GB.iso}); map.closePopup(); vnDen(v.id); msg(T("đã lấy {t} làm vùng nghiên cứu ({a})", {t: ten, a: vnDT(v.ha)}), "ok", 4000); }
    catch (e) { msg(e.message, "er", 5000); } };
  const b = L.geoJSON(f).getBounds(); L.popup().setLatLng(b.getCenter()).setContent(div).openOn(map);
}
const _vnChu322 = vnChu;
vnChu = function () { _vnChu322.apply(this, arguments); const w = gs$("vnP"); if (!w) return;
  const t = (k, s) => w.querySelectorAll(`[data-t="${k}"]`).forEach(e => { e.textContent = s; });
  t("gbT", T("Ranh giới hành chính mọi quốc gia (geoBoundaries ADM0–ADM5)"));
  t("gbGT", T("Chọn quốc gia và cấp (ADM1: tỉnh, ADM2: huyện, ADM3: xã...; số cấp tuỳ quốc gia), hiện lên bản đồ, nhấp một đơn vị để lấy làm vùng. Muốn cấp mới nhất của OpenStreetMap: dùng «Hành chính tại điểm»."));
  if (gs$("gbDay")) { gs$("gbDay").textContent = T("Quốc gia ở giữa bản đồ"); gs$("gbHien").textContent = T("Hiện"); gs$("gbAn").textContent = T("Ẩn"); gbVeLai(); } };

/* =============================== ③ KHÍ HẬU, THUỶ VĂN VÀ NGUYÊN NHÂN =============================== */
/* Nguồn đọc thẳng từ trình duyệt: ERA5 qua Open-Meteo (mưa, nhiệt độ, bốc thoát hơi tiềm năng ET0, bức xạ, gió; từ 1940), lưu lượng
   sông GloFAS v4 qua Open-Meteo (từ 1984), NASA POWER (bức xạ mặt đất và đỉnh khí quyển; từ 1984), mực nước biển trung bình theo vùng
   biển của NOAA LSA (TOPEX/Poseidon → Jason-1/2/3 → Sentinel-6MF, từ 1992), trạm khí tượng NOAA NCEI (tóm tắt tháng GSOM).
   Tổng hợp theo năm rồi tính tương quan hạng Spearman với diện tích mặt nước, vị trí đường bờ và các chỉ số (cùng năm, trễ 1 năm, và
   theo hiệu số năm để bỏ xu thế chung). Kết quả là gợi ý về nguyên nhân, không phải chứng minh nhân quả. */
const KH_MAC = Object.assign({tu: true}, ls("laymau_hp_kh_v1") || {});
const KH_BIEN = {p: ["Lượng mưa năm", "mm"], t: ["Nhiệt độ trung bình năm", "°C"], et0: ["Bốc thoát hơi tiềm năng (ET0)", "mm"], wb: ["Cân bằng nước khí hậu (mưa − ET0)", "mm"],
  sw: ["Bức xạ mặt đất (ERA5)", "MJ/m²/ngày"], gio: ["Gió lớn nhất ngày, trung bình năm", "km/h"], q: ["Lưu lượng sông trung bình (GloFAS)", "m³/s"], qmax: ["Lưu lượng sông lớn nhất ngày (GloFAS)", "m³/s"],
  swp: ["Bức xạ mặt đất (NASA POWER)", "kWh/m²/ngày"], toa: ["Bức xạ đỉnh khí quyển (NASA POWER)", "kWh/m²/ngày"], sl: ["Mực nước biển vệ tinh (NOAA, TOPEX → Sentinel-6)", "mm"],
  sp: ["Lượng mưa năm tại trạm", "mm"], st: ["Nhiệt độ trung bình năm tại trạm", "°C"]};
const KH_BIEN_SL = [["scs", "Biển Đông", 99, 121, 0, 23.5], ["soj", "Biển Nhật Bản", 127, 142, 33, 52], ["soo", "Biển Okhotsk", 135, 160, 43, 62], ["ans", "Biển Andaman", 91, 99, 5, 16.5],
  ["bob", "Vịnh Bengal", 78, 95, 5, 23], ["prs", "Vịnh Ba Tư", 47, 57, 23, 31], ["ars", "Biển Ả Rập", 50, 78, 0, 26], ["ads", "Biển Adriatic", 12, 20, 40, 46], ["mds", "Địa Trung Hải", -6, 36, 30, 46],
  ["bas", "Biển Baltic", 9, 31, 53, 66], ["nrs", "Biển Bắc", -4, 10, 51, 61], ["crs", "Biển Caribe", -89, -60, 8, 23], ["goa", "Vịnh Mexico", -98, -80, 18, 31], ["int", "Biển Indonesia", 105, 135, -10, 5]];
function khTong(arr, f) { const v = arr.filter(x => x != null && x === x); return v.length ? (f === "tb" ? v.reduce((a, b) => a + b, 0) / v.length : v.reduce((a, b) => a + b, 0)) : NaN; }
function khDiem(K) {                                      // tâm vùng và vài điểm bên trong (ERA5 0.25°)
  const b = K.g.bb, a = CORE.m2ll(b[0], b[1]), c = CORE.m2ll(b[2], b[3]), lo = (a[0] + c[0]) / 2, la = (a[1] + c[1]) / 2, dx = Math.abs(c[0] - a[0]), dy = Math.abs(c[1] - a[1]);
  const ds = [[la, lo]]; if (dx > 0.4 || dy > 0.4) ds.push([la - dy / 4, lo - dx / 4], [la + dy / 4, lo + dx / 4]); return {tam: [la, lo], ds, bb: [a[0], a[1], c[0], c[1]]};
}
async function khJson(u, ms) { const r = await hcFetch(u, {}, ms || 45000); if (!r.ok) throw new Error(new URL(u).host + " " + r.status); return r.json(); }
async function khERA5(D, y0, y1) {
  const ket = new Date(Date.now() - 6 * 864e5).toISOString().slice(0, 10), den = `${y1}-12-31` < ket ? `${y1}-12-31` : ket;
  const u = `https://archive-api.open-meteo.com/v1/archive?latitude=${D.ds.map(p => p[0].toFixed(3)).join(",")}&longitude=${D.ds.map(p => p[1].toFixed(3)).join(",")}&start_date=${y0}-01-01&end_date=${den}` +
    `&daily=precipitation_sum,temperature_2m_mean,et0_fao_evapotranspiration,shortwave_radiation_sum,wind_speed_10m_max&timezone=GMT`;
  let j = await khJson(u, 60000); if (!Array.isArray(j)) j = [j];
  const nam = {}, dem = {};
  j.forEach(o => { const d = o.daily || {}; (d.time || []).forEach((t, i) => { const y = +t.slice(0, 4), q = nam[y] = nam[y] || {p: 0, et0: 0, t: [], sw: [], gio: [], n: 0};
    const pp = d.precipitation_sum[i], e = d.et0_fao_evapotranspiration[i]; if (pp != null) q.p += pp / j.length; if (e != null) q.et0 += e / j.length;
    if (d.temperature_2m_mean[i] != null) q.t.push(d.temperature_2m_mean[i]); if (d.shortwave_radiation_sum[i] != null) q.sw.push(d.shortwave_radiation_sum[i]); if (d.wind_speed_10m_max[i] != null) q.gio.push(d.wind_speed_10m_max[i]);
    dem[y] = (dem[y] || 0) + 1 / j.length; }); });
  const out = {};
  Object.keys(nam).forEach(y => { if (dem[y] < 330) return; const q = nam[y]; out[y] = {p: q.p, et0: q.et0, wb: q.p - q.et0, t: khTong(q.t, "tb"), sw: khTong(q.sw, "tb"), gio: khTong(q.gio, "tb")}; });
  return {nam: out, diem: D.ds, nguon: "ERA5 (ECMWF/C3S) qua Open-Meteo"};
}
async function khGloFAS(D, y0, y1) {                     // điểm sông lớn nhất trong và quanh vùng
  const [x0, yA, x1, yB] = D.bb, ds = []; for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) ds.push([yA + (yB - yA) * (i + 0.5) / 4, x0 + (x1 - x0) * (k + 0.5) / 4]); ds.push(D.tam);
  const yy = Math.min(y1, new Date().getFullYear() - 1);
  let j = await khJson(`https://flood-api.open-meteo.com/v1/flood?latitude=${ds.map(p => p[0].toFixed(3)).join(",")}&longitude=${ds.map(p => p[1].toFixed(3)).join(",")}&daily=river_discharge&start_date=${yy}-01-01&end_date=${yy}-12-31`);
  if (!Array.isArray(j)) j = [j];
  let tot = null; j.forEach((o, i) => { const v = (o.daily && o.daily.river_discharge || []).filter(x => x != null); const tb = v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0; if (!tot || tb > tot.tb) tot = {tb, p: ds[i], lat: o.latitude, lon: o.longitude}; });
  if (!tot || !(tot.tb > 1)) return {nam: {}, loi: T("không có sông lớn trong vùng (GloFAS)")};
  const k = await khJson(`https://flood-api.open-meteo.com/v1/flood?latitude=${tot.p[0].toFixed(3)}&longitude=${tot.p[1].toFixed(3)}&daily=river_discharge&start_date=${Math.max(1984, y0)}-01-01&end_date=${yy}-12-31`, 60000);
  const d = k.daily || {}, nam = {}; (d.time || []).forEach((t, i) => { const v = d.river_discharge[i]; if (v == null) return; const y = +t.slice(0, 4), q = nam[y] = nam[y] || []; q.push(v); });
  const out = {}; Object.keys(nam).forEach(y => { if (nam[y].length >= 330) out[y] = {q: khTong(nam[y], "tb"), qmax: Math.max(...nam[y])}; });
  return {nam: out, diem: [k.latitude || tot.lat, k.longitude || tot.lon], nguon: "GloFAS v4 (Copernicus CEMS) qua Open-Meteo"};
}
async function khPOWER(D, y0, y1) {
  const den = Math.min(y1, new Date().getFullYear() - 1), u = `https://power.larc.nasa.gov/api/temporal/monthly/point?parameters=ALLSKY_SFC_SW_DWN,TOA_SW_DWN&community=RE&longitude=${D.tam[1].toFixed(3)}&latitude=${D.tam[0].toFixed(3)}&format=JSON&start=${Math.max(1984, y0)}&end=${den}`;
  const j = await khJson(u, 60000), P = (j.properties && j.properties.parameter) || {}, out = {};
  Object.keys(P.ALLSKY_SFC_SW_DWN || {}).forEach(k => { if (k.slice(4) !== "13") return; const y = k.slice(0, 4), a = P.ALLSKY_SFC_SW_DWN[k], b = (P.TOA_SW_DWN || {})[k];
    out[y] = {swp: a > -900 ? a : NaN, toa: b > -900 ? b : NaN}; });
  return {nam: out, nguon: "NASA POWER (CERES, MERRA-2)"};
}
function khVungBien(D) { const [lat, lon] = D.tam; return KH_BIEN_SL.find(b => lon >= b[2] && lon <= b[3] && lat >= b[4] && lat <= b[5]) || null; }
async function khMucNuoc(D) {
  const v = khVungBien(D); if (!v) return {nam: {}, loi: T("không có chuỗi mực nước biển vệ tinh của NOAA cho vùng này")};
  const r = await hcFetch(`https://www.star.nesdis.noaa.gov/sod/lsa/SeaLevelRise/slr/slr_sla_${v[0]}_free_ref_90.csv`, {}, 45000); if (!r.ok) throw new Error("NOAA LSA " + r.status);
  const txt = await r.text(), nam = {}; let trend = null;
  txt.split(/\r?\n/).forEach(l => { if (l[0] === "#") { const m = /trend\s*=\s*([-\d.]+)/.exec(l); if (m) trend = +m[1]; return; } const c = l.split(","); const x = +c[0]; if (!(x > 1900)) return;
    let val = NaN; for (let i = c.length - 1; i >= 1; i--) if (c[i] !== "" && isFinite(+c[i])) { val = +c[i]; break; } if (val !== val) return; const y = Math.floor(x); (nam[y] = nam[y] || []).push(val); });
  const out = {}; Object.keys(nam).forEach(y => { if (nam[y].length >= 20) out[y] = {sl: khTong(nam[y], "tb")}; });
  return {nam: out, vung: v[1], ma: v[0], trend, nguon: "NOAA Laboratory for Satellite Altimetry (TOPEX/Poseidon, Jason-1/2/3, Sentinel-6MF)"};
}
async function khTram(D, y0, y1) {
  const [la, lo] = D.tam, d = 1.2, s = await khJson(`https://www.ncei.noaa.gov/access/services/search/v1/data?dataset=global-summary-of-the-month&bbox=${(la + d).toFixed(2)},${(lo - d).toFixed(2)},${(la - d).toFixed(2)},${(lo + d).toFixed(2)}&limit=30`);
  const ds = (s.results || []).map(r => { const st = (r.stations || [])[0] || {}, c = (r.location && r.location.coordinates) || r.centroid || [NaN, NaN];
    const cov = id => (st.dataTypes || []).find(t => t.id === id); return {id: st.id, ten: st.name, lon: c[0], lat: c[1], km: CORE.hav ? CORE.hav(lo, la, c[0], c[1]) / 1000 : Math.hypot((c[0] - lo) * 111 * Math.cos(la * Math.PI / 180), (c[1] - la) * 111), prcp: cov("PRCP"), tavg: cov("TAVG") || cov("TMAX")}; })
    .filter(x => x.id && (x.prcp || x.tavg)).sort((a, b) => a.km - b.km);
  if (!ds.length) return {nam: {}, loi: T("không có trạm khí tượng NOAA trong bán kính khoảng 130 km")};
  for (const st of ds.slice(0, 3)) {
    const j = await khJson(`https://www.ncei.noaa.gov/access/services/data/v1?dataset=global-summary-of-the-month&stations=${encodeURIComponent(st.id)}&startDate=${y0}-01-01&endDate=${y1}-12-31&dataTypes=TAVG,TMAX,TMIN,PRCP&units=metric&format=json`, 45000);
    const nam = {}; (Array.isArray(j) ? j : []).forEach(r => { const y = +String(r.DATE).slice(0, 4), q = nam[y] = nam[y] || {p: [], t: []}; if (r.PRCP != null && r.PRCP !== "") q.p.push(+r.PRCP);
      const t = r.TAVG != null && r.TAVG !== "" ? +r.TAVG : (r.TMAX != null && r.TMIN != null && r.TMAX !== "" && r.TMIN !== "" ? (+r.TMAX + +r.TMIN) / 2 : NaN); if (t === t) q.t.push(t); });
    const out = {}; Object.keys(nam).forEach(y => { const q = nam[y]; out[y] = {sp: q.p.length >= 11 ? khTong(q.p) : NaN, st: q.t.length >= 10 ? khTong(q.t, "tb") : NaN}; });
    if (Object.values(out).some(v => v.sp === v.sp || v.st === v.st)) return {nam: out, tram: st, nguon: "NOAA NCEI Global Summary of the Month (GHCN)"};
  }
  return {nam: {}, loi: T("trạm gần nhất không có số liệu trong khoảng năm này")};
}
async function khTai(K, tok) {                            // tải mọi nguồn (song song, nguồn nào lỗi thì ghi lỗi) -> {nam: {y: {biến}}, nguon: {...}}
  const D = khDiem(K), yK = K.ky.map(p => p.y), yA = Math.min(...yK), yB = Math.max(...yK), y0 = Math.max(1940, Math.min(yA - 5, 1991)), y1 = yB;
  const viec = {era5: () => khERA5(D, y0, y1), glofas: () => khGloFAS(D, y0, y1), power: () => khPOWER(D, y0, y1), bien: () => khMucNuoc(D), tram: () => khTram(D, y0, y1)};
  const ket = {}, nam = {};
  await Promise.all(Object.keys(viec).map(async k => { try { ket[k] = await viec[k](); } catch (e) { ket[k] = {nam: {}, loi: String(e.message || e)}; } }));
  if (tok != null && tok !== GS.tok) throw Object.assign(new Error("dừng"), {dung: true});
  Object.values(ket).forEach(r => Object.keys(r.nam || {}).forEach(y => { nam[y] = Object.assign(nam[y] || {}, r.nam[y]); }));
  return {nam, nguon: ket, D, yA, yB, luc: new Date().toISOString()};
}
function khBetacf(a, b, x) { let qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - qab * x / qap; if (Math.abs(d) < 1e-30) d = 1e-30; d = 1 / d; let h = d;
  for (let m = 1; m <= 200; m++) { const m2 = 2 * m; let aa = m * (b - m) * x / ((qam + m2) * (a + m2)); d = 1 + aa * d; if (Math.abs(d) < 1e-30) d = 1e-30; c = 1 + aa / c; if (Math.abs(c) < 1e-30) c = 1e-30; d = 1 / d; h *= d * c;
    aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2)); d = 1 + aa * d; if (Math.abs(d) < 1e-30) d = 1e-30; c = 1 + aa / c; if (Math.abs(c) < 1e-30) c = 1e-30; d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < 3e-12) break; }
  return h; }
function khIbeta(a, b, x) { if (x <= 0) return 0; if (x >= 1) return 1; const bt = Math.exp(XH.lnGamma(a + b) - XH.lnGamma(a) - XH.lnGamma(b) + a * Math.log(x) + b * Math.log(1 - x));
  return x < (a + 1) / (a + b + 2) ? bt * khBetacf(a, b, x) / a : 1 - bt * khBetacf(b, a, 1 - x) / b; }
function khPt(t, df) { return df > 0 ? khIbeta(df / 2, 0.5, df / (df + t * t)) : NaN; }   // p hai phía của phân phối Student
function khSpearman(a, b) {                               // hệ số tương quan hạng, p hai phía (xấp xỉ t, n − 2 bậc tự do)
  const n = a.length; if (n < 4) return {r: NaN, p: NaN, n};
  const hang = v => { const id = v.map((x, i) => [x, i]).sort((p, q) => p[0] - q[0]), r = new Array(n); let i = 0; while (i < n) { let j = i; while (j + 1 < n && id[j + 1][0] === id[i][0]) j++; for (let k = i; k <= j; k++) r[id[k][1]] = (i + j) / 2 + 1; i = j + 1; } return r; };
  const ra = hang(a), rb = hang(b), ma = (n + 1) / 2; let sab = 0, saa = 0, sbb = 0; for (let i = 0; i < n; i++) { const x = ra[i] - ma, y = rb[i] - ma; sab += x * y; saa += x * x; sbb += y * y; }
  const r = saa > 0 && sbb > 0 ? sab / Math.sqrt(saa * sbb) : NaN; if (!(r === r)) return {r, p: NaN, n};
  const t = Math.abs(r) >= 1 ? 1e9 : r * Math.sqrt((n - 2) / (1 - r * r)); return {r, p: Math.abs(r) >= 1 ? 0 : khPt(t, n - 2), n};
}
function khPhanUng(K) {                                   // chuỗi theo năm cần giải thích: mặt nước, vị trí đường bờ, các chỉ số
  const theoNam = (y, ks) => { const o = {}; K.ky.forEach((p, k) => { if (ks && !ks(k)) return; const v = y[k]; if (v === v && v != null) (o[p.y] = o[p.y] || []).push(v); }); const r = {}; Object.keys(o).forEach(n => { r[n] = GSC.trungVi(o[n]); }); return r; };
  const ds = [];
  if (K.nuoc) ds.push({k: "nuoc", ten: T("Diện tích mặt nước"), don: T("ha"), nam: theoNam(K.nuoc.ha)});
  if (K.bo && K.bo.mc && K.bo.tt && K.bo.tt.n) { const o = {}; K.bo.xs.forEach((x, j) => { const d = K.bo.mc.map(m => m.d[j]).filter(v => v === v); if (d.length >= 5) o[Math.floor(x)] = GSC.trungVi(d); });
    if (Object.keys(o).length >= 4) ds.push({k: "bo", ten: T("Vị trí đường bờ (dương: về phía nước)"), don: "m", nam: o}); }
  K.cs.filter(c => !c.an).forEach(c => ds.push({k: c.id, ten: gsTen(c), don: c.don || "", nam: theoNam(K.tk[c.id].y)}));
  return ds;
}
function khPhanTich(K) {                                  // tương quan phản ứng × yếu tố (cùng năm, trễ 1 năm, hiệu số năm) + xu thế các yếu tố
  const KH = K.kh; if (!KH) return null; const nam = KH.nam, bien = Object.keys(KH_BIEN).filter(b => Object.values(nam).some(v => v[b] === v[b] && v[b] != null));
  const xu = {}; bien.forEach(b => { const ys = Object.keys(nam).map(Number).filter(y => y >= KH.yA && y <= KH.yB && nam[y][b] === nam[y][b] && nam[y][b] != null).sort((a, c) => a - c);
    if (ys.length >= 5) xu[b] = {sen: GSC.sen(ys, ys.map(y => nam[y][b])), mk: GSC.mk(ys.map(y => nam[y][b])), tb: khTong(ys.map(y => nam[y][b]), "tb"), n: ys.length};
    const chuan = Object.keys(nam).map(Number).filter(y => y >= 1991 && y <= 2020 && nam[y][b] === nam[y][b] && nam[y][b] != null);
    if (xu[b] && chuan.length >= 20) xu[b].chuan = khTong(chuan.map(y => nam[y][b]), "tb"); });
  const lk = [];
  khPhanUng(K).forEach(R => { const ys = Object.keys(R.nam).map(Number).sort((a, c) => a - c);
    bien.forEach(b => { const tinh = (tre, hieu) => { const a = [], c = [];
        for (let i = hieu ? 1 : 0; i < ys.length; i++) { const y = ys[i], f = nam[y - tre]; if (!f || !(f[b] === f[b]) || f[b] == null) continue;
          if (hieu) { const y0 = ys[i - 1], f0 = nam[y0 - tre]; if (y0 !== y - 1 || !f0 || !(f0[b] === f0[b]) || f0[b] == null) continue; a.push(R.nam[y] - R.nam[y0]); c.push(f[b] - f0[b]); } else { a.push(R.nam[y]); c.push(f[b]); } }
        return khSpearman(a, c); };
      const r0 = tinh(0, false), r1 = tinh(1, false), rd = tinh(0, true), tot = [r0, r1].filter(q => q.r === q.r).sort((p, q) => (p.p || 1) - (q.p || 1))[0];
      if (tot) lk.push({R, b, r0, r1, rd, tot, tre: tot === r1 ? 1 : 0}); }); });
  return {xu, lk, bien};
}
function khNhanDinh(K) {                                  // thẻ «Khí hậu, thuỷ văn và nguyên nhân có thể» -> {tieu, html, tc} hoặc null
  const KH = K.kh; if (!KH || !Object.keys(KH.nam || {}).length) return null; const A = khPhanTich(K); if (!A) return null;
  const so = (v, n) => (v > 0 ? "+" : v < 0 ? "−" : "") + gsSo(Math.abs(v), n), dong = [];
  const ghi = (b, chu) => { const x = A.xu[b]; if (!x) return; const don = KH_BIEN[b][1], p = x.mk.p;
    dong.push(chu(x, don) + (x.chuan != null ? " " + T("(trung bình 1991–2020: {c} {d})", {c: gsSo(x.chuan, 1), d: don}) : "") + "; " + T("xu thế {s} {d}/năm, p = {p}", {s: so(x.sen.b, 2), d: don, p: gsPchu(p)}) + "."); };
  ghi("p", (x, d) => T("Mưa năm trung bình {v} {d} ({a}–{b})", {v: gsSo(x.tb, 0), d, a: KH.yA, b: KH.yB}));
  ghi("t", (x, d) => T("Nhiệt độ trung bình {v} {d}", {v: gsSo(x.tb, 1), d}));
  ghi("wb", (x, d) => T("Cân bằng nước khí hậu (mưa − bốc thoát hơi tiềm năng) {v} {d}", {v: gsSo(x.tb, 0), d}));
  ghi("q", (x, d) => T("Lưu lượng sông lớn nhất gần vùng (GloFAS) trung bình {v} {d}", {v: gsSo(x.tb, 0), d}));
  ghi("sl", (x, d) => T("Mực nước biển vệ tinh ({v}) trung bình {m} {d} so với mốc", {v: T(KH.nguon.bien.vung || ""), m: gsSo(x.tb, 0), d}));
  ghi("swp", (x, d) => T("Bức xạ Mặt Trời tới mặt đất (NASA POWER) {v} {d}", {v: gsSo(x.tb, 2), d}));
  if (KH.nguon.tram && KH.nguon.tram.tram) { const t = KH.nguon.tram.tram; dong.push(T("Trạm khí tượng gần nhất: {n} ({k} km).", {n: t.ten, k: gsSo(t.km, 0)})); ghi("sp", (x, d) => T("Mưa năm tại trạm {v} {d}", {v: gsSo(x.tb, 0), d})); }
  let h = `<ul>${dong.map(s => `<li>${esc(s)}</li>`).join("")}</ul>`;
  const yN = {nuoc: 1, bo: 1}, manh = A.lk.filter(l => l.tot.p < 0.1 && Math.abs(l.tot.r) >= 0.5).sort((p, q) => (yN[q.R.k] || 0) - (yN[p.R.k] || 0) || p.tot.p - q.tot.p), daNoi = new Set();
  const cau = [];
  manh.forEach(l => { if (daNoi.has(l.R.k) || cau.length >= 4) return; daNoi.add(l.R.k);
    cau.push(T("{r} đi cùng nhịp với {b} (ρ = {p}, p = {q}{t}){d}.", {r: l.R.ten, b: gsThuong(T(KH_BIEN[l.b][0])), p: gsSo(l.tot.r, 2), q: gsPchu(l.tot.p), t: l.tre ? ", " + T("trễ 1 năm") : "",
      d: l.rd.r === l.rd.r && l.rd.p < 0.1 && Math.sign(l.rd.r) === Math.sign(l.tot.r) ? "; " + T("vẫn đúng khi xét thay đổi từ năm này sang năm sau, nên không chỉ do hai chuỗi cùng có xu thế") : ""})); });
  if (cau.length) h += `<p><b>${esc(T("Quan hệ đáng chú ý"))}:</b></p><ul>${cau.map(s => `<li>${esc(s)}</li>`).join("")}</ul>`;
  const N_ = K.nuoc, nuocDoi = N_ && N_.mk && N_.mk.p < 0.05, khiDoi = ["p", "wb", "q", "sl"].some(b => A.xu[b] && A.xu[b].mk.p < 0.1);
  if (nuocDoi && !daNoi.has("nuoc") && !khiDoi) h += `<p>${esc(T("Mặt nước có xu thế rõ nhưng mưa, cân bằng nước, lưu lượng sông và mực nước biển không có xu thế tương ứng: nên xem xét tác động của con người (san lấp, đắp đê, nuôi trồng thuỷ sản, khai thác cát, hồ chứa thượng nguồn, lấy nước)."))}</p>`;
  if (K.bo && K.bo.tt && K.bo.tt.n && A.xu.sl && A.xu.sl.sen.b > 0 && K.bo.tt.tv > K.bo.eprU) h += `<p>${esc(T("Mực nước biển đang dâng nhưng đường bờ vẫn tiến ra phía nước: bồi tụ hoặc lấn biển đang mạnh hơn tác động của nước dâng."))}</p>`;
  if (K.bo && K.bo.tt && K.bo.tt.n && A.xu.sl && A.xu.sl.sen.b > 0 && K.bo.tt.tv < -K.bo.eprU) h += `<p>${esc(T("Mực nước biển dâng và đường bờ lùi về phía đất cùng lúc: phù hợp với xói lở do nước dâng, sóng, thiếu bùn cát."))}</p>`;
  const D = KH.D; if (D && D.tam[1] > 46 && D.tam[1] < 55.5 && D.tam[0] > 36.5 && D.tam[0] < 47.5) h += `<p class="mu">${esc(T("Vùng thuộc biển Caspi (biển kín): mực nước phụ thuộc cân bằng nước của cả lưu vực, nhất là dòng chảy sông Volga, chứ không theo mưa tại chỗ; xem độ cao đường bờ theo DEM ở thẻ Đường bờ để ước lượng mực nước."))}</p>`;
  h += `<p class="mu">${esc(T("Đây là tương quan trên {n} năm, chỉ gợi ý nguyên nhân chứ không chứng minh nhân quả; cần đối chiếu với số liệu thực địa và hồ sơ quy hoạch, công trình.", {n: KH.yB - KH.yA + 1}))}</p>`;
  return {tieu: T("Khí hậu, thuỷ văn và nguyên nhân có thể"), html: h, tc: cau.length ? "vua" : "thap"};
}
GS_HOOK_XONG.push(async (Ks, o, tok) => { if (!KH_MAC.tu) return; const kh = await khTai(Ks[0], tok); if (!Object.keys(kh.nam).length) { Ks.forEach(K => { K.khLoi = kh; }); return; } Ks.forEach(K => { K.kh = kh; }); });
function khSvg(K, R, b) {                                 // phản ứng và một yếu tố trên cùng trục năm (chuẩn hoá z)
  const nam = K.kh.nam, ys = Object.keys(R.nam).map(Number).filter(y => nam[y] && nam[y][b] === nam[y][b] && nam[y][b] != null).sort((a, c) => a - c); if (ys.length < 3) return "";
  const z = v => { const m = v.reduce((a, c) => a + c, 0) / v.length, s = Math.sqrt(v.reduce((a, c) => a + (c - m) * (c - m), 0) / Math.max(1, v.length - 1)) || 1; return v.map(x => (x - m) / s); };
  const a = z(ys.map(y => R.nam[y])), c = z(ys.map(y => nam[y][b])), W = 520, H = 160, L0 = 30, R0 = 10, T0 = 10, B0 = 36, lo = Math.min(-2, ...a, ...c), hi = Math.max(2, ...a, ...c);
  const X = i => L0 + i / Math.max(1, ys.length - 1) * (W - L0 - R0), Y = v => T0 + (hi - v) / (hi - lo) * (H - T0 - B0);
  let s = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" data-ten="nguyen_nhan_${esc(R.k)}_${b}" font-family="sans-serif" font-size="10"><line x1="${L0}" x2="${W - R0}" y1="${Y(0)}" y2="${Y(0)}" stroke="#d0d5dd"/>`;
  s += `<polyline fill="none" stroke="#2563eb" stroke-width="2" points="${a.map((v, i) => X(i).toFixed(1) + "," + Y(v).toFixed(1)).join(" ")}"/><polyline fill="none" stroke="#ea580c" stroke-width="1.6" stroke-dasharray="5 3" points="${c.map((v, i) => X(i).toFixed(1) + "," + Y(v).toFixed(1)).join(" ")}"/>`;
  s += `<text x="${L0}" y="${H - 22}" fill="#667085">${ys[0]}</text><text x="${W - R0}" y="${H - 22}" text-anchor="end" fill="#667085">${ys[ys.length - 1]}</text>`;
  s += `<line x1="${L0}" x2="${L0 + 16}" y1="${H - 9}" y2="${H - 9}" stroke="#2563eb" stroke-width="2"/><text x="${L0 + 20}" y="${H - 5}" fill="#344054">${esc(R.ten)}</text>`;
  s += `<line x1="${W / 2 + 10}" x2="${W / 2 + 26}" y1="${H - 9}" y2="${H - 9}" stroke="#ea580c" stroke-width="2" stroke-dasharray="5 3"/><text x="${W / 2 + 30}" y="${H - 5}" fill="#344054">${esc(T(KH_BIEN[b][0]))}</text>`;
  return s + `<text x="4" y="${T0 + 6}" fill="#667085">z</text></svg>`;
}
function khBangLK(K, A) {
  const yN = {nuoc: 0, bo: 1}, ds = A.lk.filter(l => l.R.k === "nuoc" || l.R.k === "bo" || l.tot.p < 0.1).sort((p, q) => ((yN[p.R.k] ?? 9) - (yN[q.R.k] ?? 9)) || p.tot.p - q.tot.p).slice(0, 30);
  if (!ds.length) return "";
  const o = r => (r.r === r.r ? `${gsSo(r.r, 2)} <span class="mu">(${gsPchu(r.p)}, n ${r.n})</span>` : "–");
  return `<table><tr><th>${T("Chuỗi")}</th><th>${T("Yếu tố")}</th><th class="so">${T("ρ cùng năm")}</th><th class="so">${T("ρ trễ 1 năm")}</th><th class="so">${T("ρ theo hiệu số năm")}</th></tr>` +
    ds.map(l => `<tr><td>${esc(l.R.ten)}</td><td>${esc(T(KH_BIEN[l.b][0]))}</td><td class="so">${o(l.r0)}</td><td class="so">${o(l.r1)}</td><td class="so">${o(l.rd)}</td></tr>`).join("") + "</table>";
}
function khBangNam(K) {
  const nam = K.kh.nam, b = Object.keys(KH_BIEN).filter(k => Object.values(nam).some(v => v[k] === v[k] && v[k] != null)), ys = Object.keys(nam).map(Number).filter(y => y >= K.kh.yA - 5).sort((a, c) => a - c);
  return `<table><tr><th>${T("Năm")}</th>${b.map(k => `<th class="so" title="${esc(T(KH_BIEN[k][0]))}">${esc(T(KH_BIEN[k][0]).split(" (")[0])}<br><span class="mu">${esc(KH_BIEN[k][1])}</span></th>`).join("")}</tr>` +
    ys.map(y => `<tr><td>${y}</td>${b.map(k => `<td class="so">${nam[y][k] === nam[y][k] && nam[y][k] != null ? gsSo(nam[y][k], k === "t" || k === "st" ? 1 : k === "swp" || k === "toa" ? 2 : 0) : "–"}</td>`).join("")}</tr>`).join("") + "</table>";
}
function khNguonHTML(KH) {
  const g = KH.nguon || {}, dong = (k, ten) => { const r = g[k]; if (!r) return ""; return `<li><b>${esc(ten)}</b>: ${r.loi ? `<span class="mu">${esc(r.loi)}</span>` : esc(T("{n} năm", {n: Object.keys(r.nam || {}).length})) +
    (r.diem && typeof r.diem[0] === "number" ? ` <span class="mu">(${r.diem[0].toFixed(3)}, ${r.diem[1].toFixed(3)})</span>` : "") + (r.vung ? ` <span class="mu">(${esc(T(r.vung))})</span>` : "") + (r.tram ? ` <span class="mu">(${esc(r.tram.ten)}, ${esc(r.tram.id)}, ${gsSo(r.tram.km, 0)} km)</span>` : "")}</li>`; };
  return `<ul class="sm">${dong("era5", T("ERA5: mưa, nhiệt độ, ET0, bức xạ, gió (Open-Meteo, CC BY 4.0)"))}${dong("glofas", T("Lưu lượng sông GloFAS v4 (Copernicus CEMS, qua Open-Meteo)"))}${dong("power", T("Bức xạ NASA POWER"))}` +
    `${dong("bien", T("Mực nước biển vệ tinh NOAA LSA (TOPEX → Jason → Sentinel-6MF)"))}${dong("tram", T("Trạm khí tượng NOAA NCEI (GSOM)"))}</ul>`;
}
function khVeThe() {
  const e = gs$("gsKH"), K = GS.kq; if (!e) return; if (!K) { e.innerHTML = ""; return; }
  let h = `<div class="row"><label><input type="checkbox" id="khTu"${KH_MAC.tu ? " checked" : ""}> ${esc(T("tự tải sau mỗi lần giám sát"))}</label><button type="button" id="khTai">${esc(T("Tải dữ liệu khí hậu, thuỷ văn"))}</button>${K.kh ? `<button type="button" id="khCSV">CSV</button>` : ""}</div>`;
  if (!K.kh) { h += `<p class="mu sm">${esc(K.khLoi ? T("Không tải được dữ liệu khí hậu, thuỷ văn (mất mạng hoặc máy chủ bận).") : T("Chưa tải dữ liệu khí hậu, thuỷ văn."))}</p>` + (K.khLoi ? khNguonHTML(K.khLoi) : ""); e.innerHTML = h; khGan(); return; }
  const nd = khNhanDinh(K), A = khPhanTich(K); if (nd) h += gsThe("", nd.tieu, nd.html, nd.tc);
  const R0 = khPhanUng(K), tot = A.lk.filter(l => l.R.k === (R0[0] && R0[0].k)).sort((p, q) => p.tot.p - q.tot.p)[0];
  if (tot) h += `<p class="mu sm">${esc(T("{r} và yếu tố có quan hệ chặt nhất ({b}), cùng chuẩn hoá z", {r: tot.R.ten, b: gsThuong(T(KH_BIEN[tot.b][0]))}))}</p>` + khSvg(K, tot.R, tot.b);
  const bl = khBangLK(K, A); if (bl) h += `<details open><summary>${esc(T("Tương quan hạng Spearman (ρ, p, số năm)"))}</summary>${bl}</details>`;
  h += `<details><summary>${esc(T("Số liệu theo năm"))}</summary>${khBangNam(K)}</details><details><summary>${esc(T("Nguồn dữ liệu"))}</summary>${khNguonHTML(K.kh)}</details>`;
  e.innerHTML = h; khGan();
}
function khGan() {
  const t = gs$("khTu"); if (t) t.onchange = () => { KH_MAC.tu = t.checked; ls("laymau_hp_kh_v1", KH_MAC); };
  const b = gs$("khTai"); if (b) b.onclick = async () => { const K = GS.kq; if (!K) return; b.disabled = true; gs$("gsKH").insertAdjacentHTML("beforeend", `<p class="mu sm">${esc(T("Đang tải…"))}</p>`);
    try { const kh = await khTai(K); (GS.kqs && GS.kqs.length ? GS.kqs : [K]).forEach(Q => { if (Object.keys(kh.nam).length) { Q.kh = kh; delete Q.khLoi; } else Q.khLoi = kh; }); } finally { b.disabled = false; }
    khVeThe(); gsVeND(); };
  const c = gs$("khCSV"); if (c) c.onclick = () => { const K = GS.kq, nam = K.kh.nam, b2 = Object.keys(KH_BIEN), rows = Object.keys(nam).sort().map(y => Object.assign({nam: y}, ...b2.map(k => ({[k]: nam[y][k] === nam[y][k] && nam[y][k] != null ? +(+nam[y][k]).toFixed(3) : ""}))));
    download(gsTenTep(K, "khi_hau_thuy_van") + ".csv", CORE.toCSV(rows, ["nam"].concat(b2)), "text/csv"); };
}
async function bcKH(K, svg, tab) {                        // mục báo cáo
  if (!K.kh) return ""; const nd = khNhanDinh(K), A = khPhanTich(K); let h = nd ? gsThe("", nd.tieu, nd.html, nd.tc) : "";
  khPhanUng(K).filter(R => R.k === "nuoc" || R.k === "bo").forEach(R => { const tot = A.lk.filter(l => l.R.k === R.k).sort((p, q) => p.tot.p - q.tot.p)[0];
    if (tot) h += svg(khSvg(K, tot.R, tot.b), T("{r} (xanh) và {b} (cam), chuẩn hoá z theo năm.", {r: tot.R.ten, b: gsThuong(T(KH_BIEN[tot.b][0]))})); });
  const bl = khBangLK(K, A); if (bl) h += tab(T("Tương quan hạng Spearman giữa các chuỗi theo năm và các yếu tố khí hậu, thuỷ văn."), bl);
  h += tab(T("Các yếu tố khí hậu, thuỷ văn theo năm."), khBangNam(K)) + `<p class="mu sm">${esc(T("Nguồn"))}:</p>` + khNguonHTML(K.kh);
  return h;
}

/* =============================== ④ SENTINEL-3 OLCI, SENTINEL-5P QUA COPERNICUS DATA SPACE (SENTINEL HUB) =============================== */
/* Process API của Sentinel Hub trên CDSE: mỗi kỳ một yêu cầu cho mỗi nhóm băng, máy chủ lấy trung vị các lần chụp trong kỳ (mosaicking
   ORBIT, bỏ điểm không dữ liệu theo dataMask), trả GeoTIFF FLOAT32 đúng lưới phân tích (EPSG:3857). Khoá OAuth (client id, secret) của
   người dùng tạo ở dashboard Sentinel Hub của CDSE; khoá lưu mã hoá AES bằng khoá gắn với trình duyệt (như khoá AI), hoặc chỉ trong phiên. */
const SH = {tok: null, het: 0, k: null, URL: "https://sh.dataspace.copernicus.eu/api/v1/process", TOKEN: "https://identity.dataspace.copernicus.eu/auth/realms/CDSE/protocol/openid-connect/token", KLS: "laymau_hp_cdse_v1"};
const O3_DU = 1 / 4.4615e-4;
Object.assign(GS_NG, {
  s3w: {ten: "Sentinel-3 OLCI nước: diệp lục, chất lơ lửng (300 m, từ 2016; cần khoá Copernicus)", loai: "sh", sh: "sentinel-3-olci-l2", nam0: 2016, res: 300, bang: ["CHL", "TSM", "KD490", "ADG"],
    nhom: [{bands: ["CHL_NN", "TSM_NN", "KD490_M07", "ADG443_NN"], ra: ["CHL", "TSM", "KD490", "ADG"], log: [1, 1, 1, 1], he: [1, 1, 1, 1]}], quang: true},
  s3l: {ten: "Sentinel-3 OLCI đất: OTCI, FAPAR (300 m, từ 2016; cần khoá Copernicus)", loai: "sh", sh: "sentinel-3-olci-l2", nam0: 2016, res: 300, bang: ["OTCI", "FAPAR"],
    nhom: [{bands: ["OTCI", "GIFAPAR"], ra: ["OTCI", "FAPAR"], log: [0, 0], he: [1, 1]}], quang: true},
  s5p: {ten: "Sentinel-5P khí quyển: NO₂, CO, CH₄, SO₂, O₃, HCHO, sol khí (5,5 km, từ 2018; cần khoá Copernicus)", loai: "sh", sh: "sentinel-5p-l2", nam0: 2018, res: 5500, bang: ["NO2", "CO", "CH4", "SO2", "O3", "HCHO", "AER"],
    nhom: [["NO2", "NO2", 1e6, 75], ["CO", "CO", 1e3, 50], ["CH4", "CH4", 1, 50], ["SO2", "SO2", 1e3, 50], ["O3", "O3", O3_DU, 50], ["HCHO", "HCHO", 1e6, 50], ["AER_AI_354_388", "AER", 1, 50]]
      .map(([b, r, he, qa]) => ({bands: [b], ra: [r], log: [0], he: [he], minQa: qa}))}});
GS_NHOM.push(["khi", "Khí quyển (Sentinel-5P)"]); GS_NHOM_TEN.khi = "Khí quyển";
GS_CS.push(
  {id: "S3_CHL", nhom: "clnuoc", ten: "Diệp lục a OLCI (mg/m³)", dac: "CHL", mau: "chl", lo: 0, hi: 30, don: "mg/m³"},
  {id: "S3_TSM", nhom: "clnuoc", ten: "Chất lơ lửng OLCI (g/m³)", dac: "TSM", mau: "duc", lo: 0, hi: 100, don: "g/m³"},
  {id: "S3_KD490", nhom: "clnuoc", ten: "Hệ số suy giảm ánh sáng Kd490 OLCI (1/m)", dac: "KD490", mau: "duc", lo: 0, hi: 3, don: "1/m"},
  {id: "S3_ADG", nhom: "clnuoc", ten: "Hấp thụ chất hữu cơ hoà tan a443 OLCI (1/m)", dac: "ADG", mau: "chl", lo: 0, hi: 2, don: "1/m"},
  {id: "S3_OTCI", nhom: "tv", ten: "OTCI diệp lục cây (OLCI)", dac: "OTCI", mau: "ndvi", lo: 0, hi: 4},
  {id: "S3_FAPAR", nhom: "tv", ten: "FAPAR phần bức xạ cây hấp thụ (OLCI)", dac: "FAPAR", mau: "ndvi", lo: 0, hi: 1},
  {id: "S5P_NO2", nhom: "khi", ten: "NO₂ (µmol/m², Sentinel-5P)", dac: "NO2", mau: "nhiet", lo: 0, hi: 150, don: "µmol/m²"},
  {id: "S5P_CO", nhom: "khi", ten: "CO (mmol/m², Sentinel-5P)", dac: "CO", mau: "nhiet", lo: 20, hi: 50, don: "mmol/m²"},
  {id: "S5P_CH4", nhom: "khi", ten: "CH₄ (ppb, Sentinel-5P)", dac: "CH4", mau: "nhiet", lo: 1800, hi: 2000, don: "ppb"},
  {id: "S5P_SO2", nhom: "khi", ten: "SO₂ (mmol/m², Sentinel-5P)", dac: "SO2", mau: "nhiet", lo: 0, hi: 1, don: "mmol/m²"},
  {id: "S5P_O3", nhom: "khi", ten: "O₃ tổng cột (DU, Sentinel-5P)", dac: "O3", mau: "nhiet", lo: 230, hi: 330, don: "DU"},
  {id: "S5P_HCHO", nhom: "khi", ten: "HCHO (µmol/m², Sentinel-5P)", dac: "HCHO", mau: "nhiet", lo: 0, hi: 300, don: "µmol/m²"},
  {id: "S5P_AER", nhom: "khi", ten: "Chỉ số sol khí UV (Sentinel-5P)", dac: "AER", mau: "nhiet", lo: -1, hi: 3});
Object.assign(GS_Y, {S3_CHL: ["diệp lục trong nước (tảo)", "nhiều tảo hơn (dấu hiệu phú dưỡng)", "ít tảo hơn"], S3_TSM: ["chất lơ lửng (phù sa, bùn) trong nước", "nước đục hơn, nhiều phù sa hơn", "nước trong hơn, ít phù sa hơn"],
  S3_KD490: ["độ suy giảm ánh sáng trong nước", "nước đục hơn", "nước trong hơn"], S3_ADG: ["chất hữu cơ hoà tan trong nước", "nhiều chất hữu cơ hơn", "ít chất hữu cơ hơn"],
  S3_OTCI: ["diệp lục của cây (OLCI)", "thực vật khoẻ hơn", "thực vật kém khoẻ hơn"], S3_FAPAR: ["phần bức xạ cây hấp thụ", "thực vật dày, khoẻ hơn", "thực vật thưa, kém hơn"],
  S5P_NO2: ["ô nhiễm NO₂ (giao thông, công nghiệp, nhiệt điện)", "ô nhiễm NO₂ tăng", "ô nhiễm NO₂ giảm"], S5P_CO: ["khí CO (cháy, đốt nhiên liệu)", "CO tăng", "CO giảm"],
  S5P_CH4: ["khí mê-tan (lúa nước, chăn nuôi, rác, khai thác)", "mê-tan tăng", "mê-tan giảm"], S5P_SO2: ["khí SO₂ (đốt than, công nghiệp, núi lửa)", "SO₂ tăng", "SO₂ giảm"],
  S5P_O3: ["ôzôn tổng cột", "ôzôn tăng", "ôzôn giảm"], S5P_HCHO: ["formaldehyt (cháy, phát thải hữu cơ)", "HCHO tăng", "HCHO giảm"], S5P_AER: ["bụi, khói, sol khí hấp thụ", "nhiều bụi, khói hơn", "ít bụi, khói hơn"]});
async function shKhoa() {                                 // -> {id, bm} hoặc null
  if (SH.k) return SH.k;
  try { const s = sessionStorage.getItem(SH.KLS); if (s) return (SH.k = JSON.parse(s)); } catch (e) { /* bỏ */ }
  const r = ls(SH.KLS); if (!r || !r.ct) return null;
  try { const key = typeof aiKhoaTB === "function" ? await aiKhoaTB(false) : null; if (!key) return null;
    const pt = await crypto.subtle.decrypt({name: "AES-GCM", iv: aiUnB64(r.iv)}, key, aiUnB64(r.ct)); return (SH.k = JSON.parse(aiDec.decode(pt))); } catch (e) { return null; }
}
async function shLuuKhoa(k, cach) {
  SH.k = k; SH.tok = null; ls(SH.KLS, null); try { sessionStorage.removeItem(SH.KLS); } catch (e) { /* bỏ */ }
  if (!k) return;
  if (cach === "phien" || typeof aiCoMaHoa !== "function" || !aiCoMaHoa()) { try { sessionStorage.setItem(SH.KLS, JSON.stringify(k)); } catch (e) { /* bỏ */ } return; }
  const key = await aiKhoaTB(true), iv = crypto.getRandomValues(new Uint8Array(12)), ct = await crypto.subtle.encrypt({name: "AES-GCM", iv}, key, aiEnc.encode(JSON.stringify(k)));
  ls(SH.KLS, {v: 1, iv: aiB64(iv), ct: aiB64(ct)});
}
async function shToken() {
  if (SH.tok && SH.het > Date.now() + 60000) return SH.tok;
  const k = await shKhoa(); if (!k || !k.id || !k.bm) throw new Error(T("chưa có khoá Copernicus Data Space: bấm «Khoá Copernicus» trong bảng Giám sát"));
  let r; try { r = await hcFetch(SH.TOKEN, {method: "POST", headers: {"Content-Type": "application/x-www-form-urlencoded"}, body: `grant_type=client_credentials&client_id=${encodeURIComponent(k.id)}&client_secret=${encodeURIComponent(k.bm)}`}, 30000); }
  catch (e) { throw new Error(shLoiCors()); }   // máy chủ không gửi Access-Control-Allow-Origin: client chưa bật tuỳ chọn ứng dụng một trang (SPA) cho miền này
  let j = {}; try { j = await r.json(); } catch (e) { /* bỏ */ }
  if (!r.ok || !j.access_token) throw new Error(T("Copernicus từ chối khoá: {e}", {e: j.error_description || j.error || r.status}));
  SH.tok = j.access_token; SH.het = Date.now() + (+j.expires_in || 600) * 1000; return SH.tok;
}
function shMien() { return location.origin && location.origin !== "null" ? location.origin : T("tệp mở từ máy (cần «Allow all domains»)"); }
function shLoiCors() { return T("Copernicus chặn trình duyệt xin mã truy cập (CORS): OAuth client phải được tạo với tuỳ chọn «Single-page application (SPA)» và cho phép miền {o} (hoặc «Allow all domains»). Client tạo theo kiểu thường chỉ dùng được từ máy chủ. Hãy tạo client mới theo bước 2 trong hộp Khoá Copernicus rồi nhập lại.", {o: shMien()}); }
function shScript(g) {                                    // evalscript: trung vị các lần chụp trong kỳ cho từng băng, kèm số lần có dữ liệu
  return `//VERSION=3
function setup(){return {input:[{bands:${JSON.stringify(g.bands.concat(["dataMask"]))}}],output:{bands:${g.bands.length + 1},sampleType:"FLOAT32"},mosaicking:"ORBIT"};}
function med(v){v.sort(function(a,b){return a-b});var m=v.length>>1;return v.length%2?v[m]:(v[m-1]+v[m])/2;}
function evaluatePixel(s){var B=${JSON.stringify(g.bands)},L=${JSON.stringify(g.log)},K=${JSON.stringify(g.he)},o=[],nm=0;
for(var k=0;k<B.length;k++){var v=[];for(var i=0;i<s.length;i++){if(s[i].dataMask!==1)continue;var x=s[i][B[k]];if(x!==null&&x===x&&isFinite(x))v.push(x);}
if(v.length>nm)nm=v.length;if(!v.length){o.push(NaN);continue;}var m=med(v);if(L[k])m=Math.pow(10,m);o.push(m*K[k]);}
o.push(nm);return o;}`;
}
async function shYeuCau(Nn, g, G, P, o) {                // -> {ra: [Float32Array], n: Float32Array}
  const [a, b] = P.dt.split("/"), bb = [G.x0, G.y1 - G.h * G.res, G.x0 + G.w * G.res, G.y1];
  const body = {input: {bounds: {bbox: bb, properties: {crs: "http://www.opengis.net/def/crs/EPSG/0/3857"}},
      data: [{type: Nn.sh, dataFilter: Object.assign({timeRange: {from: a, to: b}}, Nn.sh === "sentinel-3-olci-l2" && o.may != null ? {maxCloudCoverage: +o.may} : {}),
        processing: Object.assign({upsampling: "BILINEAR"}, g.minQa ? {minQa: g.minQa} : {})}]},
    output: {width: G.w, height: G.h, responses: [{identifier: "default", format: {type: "image/tiff"}}]}, evalscript: shScript(g)};
  let r;
  for (let lan = 0; lan < 3; lan++) {
    const tok = await shToken();
    r = await hcFetch(SH.URL, {method: "POST", headers: {"Content-Type": "application/json", "Authorization": "Bearer " + tok, "Accept": "image/tiff"}, body: JSON.stringify(body)}, 90000);
    if (r.status === 401) { SH.tok = null; continue; } if (r.status === 429) { await new Promise(z => setTimeout(z, 2000 * (lan + 1))); continue; } break;
  }
  if (!r.ok) { let m = ""; try { const j = await r.json(); m = (j.error && (j.error.message || j.error.reason)) || ""; } catch (e) { /* bỏ */ } throw new Error(`Sentinel Hub ${r.status}${m ? ": " + m : ""}`); }
  const tif = await GeoTIFF.fromArrayBuffer(await r.arrayBuffer()), im = await tif.getImage(), ras = await im.readRasters();
  if (im.getWidth() !== G.w || im.getHeight() !== G.h) throw new Error(T("Sentinel Hub trả ảnh sai kích thước"));
  return {ra: g.ra.map((_, k) => Float32Array.from(ras[k])), n: Float32Array.from(ras[g.ra.length])};
}
const _gsDocKy322 = gsDocKy;
gsDocKy = async function (P, X, iKy, soKy) {               // nguồn Sentinel Hub: một ảnh trung vị mỗi kỳ do máy chủ tính
  const Nn = GS_NG[X.ng]; if (!Nn || Nn.loai !== "sh") return _gsDocKy322.apply(this, arguments);
  const N = X.N, nb = X.bang.length, KQ = {B: Array.from({length: nb}, () => new Float32Array(N).fill(NaN)), D: 1, st: {tim: 0, doc: 0, dung: 0, ds: []}};
  const can = new Set(X.canBang || []); if (!X.canBang) gsCsChon(X.o).concat(["MNDWI"]).forEach(id => { const c = gsCsBien(id, X.ng); if (c) c.chi.forEach(q => can.add(q)); });   // bản 3.24: X.canBang khi công cụ khác dùng
  let nMax = 0, co = 0;
  for (const g of Nn.nhom) { if (!g.ra.some(r => can.has(X.bang.indexOf(r)))) continue; gsDung(X);
    (X.tt || gsTT)(T("kỳ {k}: Sentinel Hub {b}…", {k: P.nhan, b: g.bands.join(", ")}));
    const R = await shYeuCau(Nn, g, X.g, P, X.o); gsDung(X);
    g.ra.forEach((r, k) => { const q = X.bang.indexOf(r), a = R.ra[k]; for (let i = 0; i < N; i++) if ((!X.vung || X.vung[i]) && a[i] === a[i]) { KQ.B[q][i] = a[i]; co++; } });
    for (let i = 0; i < N; i++) if (R.n[i] > nMax) nMax = R.n[i]; await gsNghi(); }
  KQ.st = {tim: nMax, doc: nMax, dung: co ? 1 : 0, ds: co ? [{id: `${X.ng}:${P.k}`, ngay: P.nhan, may: null}] : []};
  (X.tien || gsTien)((iKy + 1) / soKy); return KQ;
};
/* hộp khoá Copernicus */
(function shTao() {
  const r = gs$("gsNgThem"); if (!r) return;
  r.insertAdjacentHTML("afterend", `<span></span><span><button type="button" id="shKhoaB"></button> <span class="gs-uoc" id="shTT"></span></span>`);
  document.body.insertAdjacentHTML("beforeend", `<dialog id="dlgSH" data-noi18n><h3 data-t="tieu" style="margin:0 0 6px"></h3><div class="sm" data-t="gt"></div>
    <ol class="sm" id="shHD"></ol>
    <div class="vg-o"><span>client_id</span><input id="shId" type="text" autocomplete="off" spellcheck="false"><span>client_secret</span><input id="shBm" type="password" autocomplete="off"></div>
    <div class="row"><label><input type="radio" name="shLuu" value="may" checked> <span data-t="may"></span></label><label><input type="radio" name="shLuu" value="phien"> <span data-t="phien"></span></label></div>
    <div class="mu sm" id="shKQ"></div>
    <div class="row" style="justify-content:flex-end"><button type="button" id="shThu"></button><button type="button" id="shXoa"></button><button type="button" id="shLuuB" class="on"></button><button type="button" id="shDong"></button></div></dialog>`);
  const st = document.createElement("style"); st.textContent = "#dlgSH{max-width:520px;width:calc(100% - 32px)}#dlgSH input[type=text],#dlgSH input[type=password]{width:100%;box-sizing:border-box}#dlgSH ol{margin:4px 0 6px 18px;padding:0}"; document.head.appendChild(st);
  const d = gs$("dlgSH"), kq = s => { gs$("shKQ").textContent = s || ""; };
  gs$("shKhoaB").onclick = async () => { shChu(); const k = await shKhoa(); gs$("shId").value = k ? k.id : ""; gs$("shBm").value = ""; gs$("shBm").placeholder = k ? T("đã lưu (để trống để giữ)") : ""; kq(""); d.showModal ? d.showModal() : d.show(); };
  gs$("shDong").onclick = () => d.close();
  gs$("shLuuB").onclick = async () => { const cu = await shKhoa(), id = gs$("shId").value.trim(), bm = gs$("shBm").value.trim() || (cu && cu.id === id ? cu.bm : "");
    if (!id || !bm) { kq(T("nhập đủ client_id và client_secret")); return; }
    await shLuuKhoa({id, bm}, d.querySelector('input[name="shLuu"]:checked').value); kq(T("đã lưu khoá")); shTrangThai(); };
  gs$("shXoa").onclick = async () => { await shLuuKhoa(null); gs$("shId").value = ""; gs$("shBm").value = ""; kq(T("đã xoá khoá khỏi trình duyệt này")); shTrangThai(); };
  gs$("shThu").onclick = async () => { kq(T("đang kiểm tra…")); try { const id = gs$("shId").value.trim(), bm = gs$("shBm").value.trim(); if (id && bm) { SH.k = {id, bm}; SH.tok = null; }
      await shToken(); kq(T("khoá hợp lệ: Copernicus cấp mã truy cập (hết hạn sau {m} phút)", {m: Math.round((SH.het - Date.now()) / 60000)})); } catch (e) { kq(T("lỗi: ") + (e.message || e)); } };
  shTrangThai();
})();
function shChu() {
  const d = gs$("dlgSH"); if (!d) return; const t = (k, s) => d.querySelectorAll(`[data-t="${k}"]`).forEach(e => { e.textContent = s; });
  t("tieu", T("Khoá Copernicus Data Space (Sentinel-3, Sentinel-5P)")); t("gt", T("Sentinel-3 OLCI và Sentinel-5P được đọc qua Sentinel Hub của Copernicus Data Space Ecosystem. Tài khoản miễn phí có hạn mức khoảng 10 000 đơn vị xử lý và 10 000 yêu cầu mỗi tháng; mỗi kỳ, mỗi nhóm chỉ số là một yêu cầu."));
  gs$("shHD").innerHTML = [esc(T("Đăng ký tài khoản miễn phí tại dataspace.copernicus.eu.")),
    esc(T("Mở dashboard Sentinel Hub (shapps.dataspace.copernicus.eu/dashboard), mục User settings → OAuth clients → Create: đặt tên, chọn thời hạn.")),
    `<b>${esc(T("Bắt buộc: tích «Single-page application (SPA)», rồi chọn «Allow all domains» hoặc thêm miền {o}; tích xác nhận rủi ro, bấm Create.", {o: shMien()}))}</b> ${esc(T("Client không bật SPA sẽ bị trình duyệt chặn (lỗi Failed to fetch, CORS)."))}`,
    esc(T("Chép client_id và client_secret (secret chỉ hiện một lần) vào hai ô dưới đây, bấm Kiểm tra rồi Lưu."))].map(s => `<li>${s}</li>`).join("");
  t("may", T("lưu mã hoá trên trình duyệt này")); t("phien", T("chỉ đến khi đóng thẻ"));
  gs$("shThu").textContent = T("Kiểm tra"); gs$("shXoa").textContent = T("Xoá khoá"); gs$("shLuuB").textContent = T("Lưu"); gs$("shDong").textContent = T("Đóng");
}
async function shTrangThai() { const b = gs$("shKhoaB"), e = gs$("shTT"); if (!b) return; b.textContent = "🔑 " + T("Khoá Copernicus"); const k = await shKhoa();
  e.textContent = k ? T("đã có khoá: dùng được Sentinel-3, Sentinel-5P") : T("cần cho Sentinel-3, Sentinel-5P"); }
const _gsChu322b = gsChu;
gsChu = function () { _gsChu322b.apply(this, arguments); shTrangThai(); if (gs$("dlgSH") && gs$("dlgSH").open) shChu(); };
/* bản 3.22.1: sau khi đã khai báo đủ nguồn (Sentinel-3, Sentinel-5P): nguồn đã lưu không còn thì về Sentinel-2, rồi vẽ lại hộp Giám sát
   (lúc mở trang hộp được vẽ khi chưa có các nguồn này) */
(function gsDongBo3221() {
  if (!GS_NG[GS.o.nguon]) GS.o.nguon = "s2";
  GS.o.dsNg = (GS.o.dsNg || []).filter(n => n !== GS.o.nguon && GS_NG[n]);
  try { if (gs$("gsP")) gsChu(); } catch (e) { console.warn("gsChu sau 3.22:", e); }
})();
