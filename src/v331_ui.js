/* =============================== BẢN 3.31: PHÁT HIỆN THAY ĐỔI CỔ ĐIỂN =============================== */
/* Lõi: cd_core.js (CDC). Hai chỗ dùng:
   ① công cụ riêng «Thay đổi cổ điển»: chọn vùng, nguồn ảnh trực tuyến, hai mốc (ảnh tổng hợp năm hoặc cảnh rõ nhất quanh hai ngày), đọc ảnh
     một lần rồi đổi phép, biến, ngưỡng, hậu xử lý tính lại ngay; bản đồ biến thay đổi, mặt nạ, ảnh trước – sau; biểu đồ tần suất có
     ngưỡng; bảng lớp và mảng thay đổi; xuất GeoTIFF (biến, lớp), GeoJSON và CSV các mảng;
   ② Bằng chứng ảnh trước – sau của Hồi quy chỉ số (bản 3.26): thêm hàng «biến thay đổi | mặt nạ thay đổi» cho mỗi phép chọn, tính trên chính
     hai ảnh đã đọc của khung, kèm tỉ lệ điểm ảnh thay đổi trong và ngoài vùng; các tỉ lệ này vào bảng CSV khi xuất nhiều vùng. */
const CDC_TEN = {hieu: "Hiệu ảnh", tiSo: "Tỉ số ảnh", logTiSo: "Log tỉ số", hieuCH: "Hiệu chuẩn hoá", hoiQuy: "Hồi quy ảnh", cva: "Vectơ thay đổi (CVA)", pca: "PCA đa thời gian"};
const CDC_CT = {hieu: "Δ = B − A (sau trừ trước); trên chỉ số là dNDVI, dNBR, dNDWI, dNDBI…", tiSo: "R = B / A; không đổi ≈ 1, gấp đôi = 2 nhưng giảm nửa = 0,5 (bất đối xứng); chỉ dùng cho đại lượng dương",
  logTiSo: "L = ln(B / A); đối xứng, giảm nhiễu nhân của radar (bằng hiệu dB chia 4,343)", hieuCH: "N = (B − A) / (B + A), trong [−1, 1]; chỉ dùng cho đại lượng dương",
  hoiQuy: "e = B − (α + βA), α, β khớp trên điểm ảnh không đổi; tự bù khác biệt bức xạ tuyến tính giữa hai ngày",
  cva: "‖B − A‖ trên nhiều biến; hướng: mã dấu thay đổi của từng biến (tối đa 3 biến đầu), góc khi đúng 2 biến",
  pca: "PCA trên chồng [A, B]; thành phần có hệ số hai ngày ngược dấu là thành phần thay đổi (tự chọn hoặc chọn tay)"};
const CDC_NG = [["ki", "Kittler – Illingworth (sai số nhỏ nhất)"], ["otsu", "Otsu"], ["ks", "trung tâm ± k·σ"], ["pv", "phân vị (ép tỉ lệ)"], ["tay", "tự nhập"]];
const CDC_MAC = {vung: "nhin", ng: "s2", moc: "nam", y1: 2019, y2: 2024, d1: "", d2: "", cua: 30, luoi: 600, phep: "hieu", bien: "NDVI", ds: [], chuanHoa: false, cvaChuan: false,
  pcaChuan: true, pcaChon: "tu", cach: "ki", k: 2, p: 2, ben: true, doiXung: false, tamLT: false, lo: "", hi: "", mo: 0, dong: 1, minHa: 0.05, hien: "lop", op: 0.8, thu: false};
const CDU = {o: Object.assign({}, CDC_MAC, ls("laymau_hp_cdc_v1") || {}), tok: 0, chay: false, du: null, kq: null, lop: null};
function cdcLuu() { ls("laymau_hp_cdc_v1", CDU.o); }
const cdc$ = id => document.getElementById(id);

/* ---------------- biến của một nguồn: băng và chỉ số ---------------- */
function cdcLaRadar(b) { return b === "VV" || b === "VH" || b === "HH" || b === "HV"; }
function cdcBienDS(ng) {                                   // [[id, nhãn]]
  const B = GS_NG[ng] ? GS_NG[ng].bang : [], cs = GS_CS.filter(c => { try { return !!gsCsBien(c.id, ng); } catch (e) { return false; } });
  return B.map(b => [b, T("băng {b}", {b})]).concat(cs.map(c => [c.id, T(c.ten)]));
}
function cdcTenBien(ng, id) { const q = cdcBienDS(ng).find(x => x[0] === id); return q ? (GS_NG[ng].bang.includes(id) ? id : q[1]) : id; }
function cdcBangQuang(ng) { const B = GS_NG[ng].bang; return B.filter(b => !/^(SCL|QA|Fmask|cloud)/i.test(b)); }
function cdcBien1(ng, id) { const D = cdcBienDS(ng).map(x => x[0]); return D.includes(id) ? id : D.includes("NDVI") ? "NDVI" : D[0]; }
function cdcDSN(ng, ds) {                                  // biến cho CVA, PCA: danh sách chọn, hoặc NDVI + NDBI, hoặc mọi băng
  const D = cdcBienDS(ng).map(x => x[0]), c = (ds || []).filter(id => D.includes(id));
  if (c.length >= 2) return c; if (D.includes("NDVI") && D.includes("NDBI")) return ["NDVI", "NDBI"]; return cdcBangQuang(ng);
}
/* một biến trên ảnh M (B theo thứ tự băng của nguồn); radar đổi sang dB khi dB = true; ngoài mặt nạ = NaN */
function cdcMang(M, ng, id, dB, mat) {
  const B = GS_NG[ng].bang, N = M.B[0].length, o = new Float32Array(N).fill(NaN), q = B.indexOf(id);
  if (q >= 0) { const a = M.B[q], r = dB && cdcLaRadar(id); for (let i = 0; i < N; i++) { const x = a[i]; o[i] = r ? (x > 0 ? 10 * Math.log10(x) : NaN) : x; } }
  else { const f = gsCsBien(id, ng); if (f) { const buf = new Array(B.length).fill(NaN);
    for (let i = 0; i < N; i++) { let ok = true; for (const k of f.chi) { const x = M.B[k][i]; if (x !== x) { ok = false; break; } buf[k] = x; } if (!ok) continue; const v = f.f(buf); if (v != null && isFinite(v)) o[i] = v; } } }
  if (mat) for (let i = 0; i < N; i++) if (!mat[i]) o[i] = NaN;
  return o;
}
function cdcTenLop(R, c) {                                 // tên một mã lớp của kết quả
  if (R.kieu === "hai") return T(c === 1 ? "giảm" : "tăng"); if (R.kieu === "mot") return T("thay đổi");
  const ids = R.ids.slice(0, 3), m = c - 1; return ids.map((id, k) => id + ((m >> k) & 1 ? "+" : "−")).join(", ");
}
function cdcRgb(m) { return `rgb(${m[0]},${m[1]},${m[2]})`; }
function cdcSo(x, n) { return x == null || !isFinite(x) ? "−" : Math.abs(x) >= 1000 ? Math.round(x).toLocaleString() : (+x.toFixed(n == null ? 3 : n)).toString(); }
function cdcNguongO(o) { return {cach: o.cach, k: +o.k, p: +o.p, ben: !!o.ben, doiXung: !!o.doiXung, lo: o.lo, hi: o.hi, tamLT: !!o.tamLT}; }
function cdcKhoang(R) {                                    // khoảng hiển thị của biến: nửa khoảng quanh tâm (có dấu) hoặc trần (độ lớn)
  const t = R.tk; if (R.phia === "hai") return {tam: R.th.tam, r: Math.max(Math.abs(t.p02 - R.th.tam), Math.abs(t.p98 - R.th.tam), 1e-9)};
  return {tam: 0, r: Math.max(t.p98, isFinite(R.th.hi) ? R.th.hi * 1.2 : 0, 1e-9)};
}

/* =============================== ① CÔNG CỤ RIÊNG =============================== */
function cdcTT(s) { const e = cdc$("cdcTT"); if (e) e.textContent = s || ""; }
function cdcLuoi(o, ng) {
  const V = tgVung(o.vung), c = CORE.m2ll((V.bb[0] + V.bb[2]) / 2, (V.bb[1] + V.bb[3]) / 2), k = Math.cos(c[1] * Math.PI / 180);
  const g = CORE.gridFor(V.bb, Math.max(100, Math.min(1500, +o.luoi || 600)), {x0: 0, y1: 0, res0: GS_NG[ng].res / k});
  return {V, g, k, mat: V.mp ? bcaMat(V.mp, g) : null};
}
async function cdcDocNgay(ng, g, mat, d, cua, tok) {      // cảnh rõ nhất (ít mây nhất trong vùng) gần ngày d, trong d ± cua ngày
  const tu = bcaCong(d, -cua), den = bcaCong(d, cua), N = g.w * g.h, B0 = GS_NG[ng].bang, sh = ttSH(ng), b1 = sh ? B0 : [B0.includes("B4") ? "B4" : B0[0]];
  const X = b => ttX(ng, g, null, b, {may: 95, toiDa: 40, dung: () => tok !== CDU.tok, tt: cdcTT, tien: () => {}}), m1 = mat || new Uint8Array(N).fill(1);
  const KQ = await gsDocKy(bcaP(tu, den), X(b1), 0, 1); if (tok !== CDU.tok) throw ttDung();
  if (!KQ.D) return null;
  const ds = []; for (let k = 0; k < KQ.D; k++) ds.push(Object.assign({d: k, ngay: (KQ.ngay && KQ.ngay[k]) || tu}, bcaPhu(KQ.B, N, k, m1)));
  const tot = Math.max(...ds.map(q => q.fv)), ung = ds.filter(q => q.fv >= Math.min(0.9, tot - 0.02) && q.fv > 0);
  ung.sort((a, b) => Math.abs(Date.parse(a.ngay) - Date.parse(d)) - Math.abs(Date.parse(b.ngay) - Date.parse(d))); const ch = ung[0]; if (!ch) return null;
  let B;
  if (sh || b1.length === B0.length) B = KQ.B.map(a => a.slice(ch.d * N, (ch.d + 1) * N));
  else { const K2 = await gsDocKy(bcaP(ch.ngay, ch.ngay), X(B0), 0, 1); if (tok !== CDU.tok) throw ttDung(); const d2 = Math.max(0, (K2.ngay || []).indexOf(ch.ngay)); B = K2.B.map(a => a.slice(d2 * N, (d2 + 1) * N)); }
  return {loai: sh ? "thang" : "canh", B, ngay: ch.ngay, fv: ch.fv, nCanh: KQ.D};
}
async function cdcDocNam(ng, g, y, tok) {
  const R = await ttNamLuoi(ng, y, g, GS_NG[ng].bang, Object.assign({}, TT.o, {dung: () => tok !== CDU.tok, tt: cdcTT})); if (tok !== CDU.tok) throw ttDung();
  let co = 0; for (let i = 0; i < R.n.length; i++) if (R.n[i]) co++;
  return co ? {loai: "nam", B: R.B, ngay: String(y), nam: y, nCanh: Math.max(...R.n)} : null;
}
function cdcNhanMoc(M) { return !M ? T("không có ảnh phù hợp") : M.loai === "nam" ? T("năm {y}", {y: M.nam}) : M.loai === "thang" ? M.ngay.slice(0, 7) : hqNgay(M.ngay); }
async function cdcLay() {
  cdcDocO(); const o = CDU.o, ng = GS_NG[o.ng] ? o.ng : "s2", tok = ++CDU.tok;
  if (o.moc === "ngay" && !(/^\d{4}-\d\d-\d\d$/.test(o.d1) && /^\d{4}-\d\d-\d\d$/.test(o.d2))) { cdcTT(T("Chọn đủ hai ngày.")); return; }
  CDU.chay = true; cdcNut();
  try {
    const L = cdcLuoi(o, ng), M = [];
    for (let k = 0; k < 2; k++) {
      cdcTT(T("đọc ảnh {v} ({s})…", {v: T(k ? "sau" : "trước"), s: ttNgan(ng)}));
      M.push(o.moc === "ngay" ? await cdcDocNgay(ng, L.g, L.mat, k ? o.d2 : o.d1, Math.max(0, Math.min(366, +o.cua || 0)), tok) : await cdcDocNam(ng, L.g, k ? +o.y2 : +o.y1, tok));
    }
    if (tok !== CDU.tok) return;
    CDU.du = Object.assign(L, {ng, M, moc: o.moc}); CDU.kq = null;
    if (!M[0] || !M[1]) { cdcTT(T("Một mốc không có ảnh phù hợp: nới khoảng ngày, đổi năm hoặc nguồn ảnh.")); cdcVe(); return; }
    cdcTT(T("đã đọc: trước {a}, sau {b}; lưới {w} × {h} điểm ảnh, {r} m", {a: cdcNhanMoc(M[0]), b: cdcNhanMoc(M[1]), w: L.g.w, h: L.g.h, r: Math.round(L.g.res * L.k)}));
    cdcTinh();
  } catch (e) { if (!e.dung) cdcTT(T("lỗi: {e}", {e: e.message || String(e)})); }
  finally { if (tok === CDU.tok) { CDU.chay = false; cdcNut(); } }
}
function cdcTinh() {
  const D = CDU.du; if (!D || !D.M[0] || !D.M[1]) { cdcVe(); return; }
  const o = CDU.o, ng = D.ng, phep = o.phep, nhieu = phep === "cva" || phep === "pca", ids = nhieu ? cdcDSN(ng, o.ds) : [cdcBien1(ng, o.bien)];
  const M0 = typeof cdcLocM === "function" ? cdcLocM(D, 0) : D.M[0], M1 = typeof cdcLocM === "function" ? cdcLocM(D, 1) : D.M[1];   // bản 3.32: ảnh đã lọc nhiễu hạt
  const A = ids.map(id => cdcMang(M0, ng, id, nhieu, D.mat)), B = ids.map(id => cdcMang(M1, ng, id, nhieu, D.mat)), pxHa = (D.g.res * D.k) ** 2 / 1e4;
  try {
    const R = CDC.chay(A, B, {phep, w: D.g.w, h: D.g.h, chuanHoa: o.chuanHoa, cvaChuan: o.cvaChuan, pcaChuan: o.pcaChuan, pcaChon: o.pcaChon, nguong: cdcNguongO(o),
      mo: +o.mo || 0, dong: +o.dong || 0, minPx: Math.ceil((+o.minHa || 0) / pxHa - 1e-9)});
    R.ids = ids; R.pxHa = pxHa; R.ng = ng; CDU.kq = R;
    const nT = R.dem.tong, nan = A[0].reduce((s, x, i) => s + (x === x && B[0][i] === B[0][i] ? 0 : 1), 0) - (D.mat ? D.mat.reduce((s, x) => s + (x ? 0 : 1), 0) : 0);
    CDU.canh = (phep === "tiSo" || phep === "logTiSo" || phep === "hieuCH") && nan > 0.2 * (nT.n + nan) ? T("Nhiều điểm ảnh không tính được: tỉ số và hiệu chuẩn hoá chỉ dùng cho đại lượng dương (băng phản xạ, tán xạ radar), không dùng cho chỉ số có giá trị âm.") : "";
  } catch (e) { CDU.kq = null; cdcTT(T("lỗi: {e}", {e: e.message || String(e)})); }
  cdcVe(); cdcLopVe();
}
/* ---------------- bản đồ ---------------- */
function cdcBounds(g) { const a = CORE.m2ll(g.bb[0], g.bb[1]), b = CORE.m2ll(g.bb[2], g.bb[3]); return [[a[1], a[0]], [b[1], b[0]]]; }
function cdcAnhRGB(M, ng) {                                // màu thật (hoặc băng đầu) kéo giãn phân vị 2–98 %
  const B = GS_NG[ng].bang, t = ["B4", "B3", "B2"].every(b => B.includes(b)) ? ["B4", "B3", "B2"] : B.includes("VV") ? ["VV", "VV", "VV"] : [B[0], B[0], B[0]];
  const kq = bcaKeo([M], ng, {ten: t}, {lo: 2, hi: 98, keo: "chung"})[0]; return bcaRGBA(kq, M.B[0].length);
}
function cdcLopVe() {
  if (CDU.lop) { map.removeLayer(CDU.lop); CDU.lop = null; }
  const D = CDU.du, R = CDU.kq, o = CDU.o, P = cdc$("cdcP"); if (!D || !P || P.hidden || o.hien === "an") return;
  let rgba = null;
  if (o.hien === "truoc" || o.hien === "sau") { const M = D.M[o.hien === "sau" ? 1 : 0]; if (M) rgba = cdcAnhRGB(M, D.ng); }
  else if (R && o.hien === "bien") { const k = cdcKhoang(R); rgba = CDC.rgbaBien(R.v, k.r, R.phia, k.tam); }
  else if (R) { rgba = CDC.rgbaLop(R.L, R.kieu, null); }
  if (!rgba) return;
  if (D.mat) for (let i = 0; i < D.mat.length; i++) if (!D.mat[i]) rgba[i * 4 + 3] = 0;
  const c = bcaCanvas(rgba, D.g.w, D.g.h);
  CDU.lop = L.imageOverlay(c.toDataURL(), cdcBounds(D.g), {opacity: +o.op, interactive: false, pmIgnore: true, zIndex: 462}).addTo(map);
  if (CDU.lop.getElement && CDU.lop.getElement()) CDU.lop.getElement().style.imageRendering = "pixelated";
}
/* ---------------- biểu đồ tần suất có ngưỡng ---------------- */
function cdcHistSVG(R) {
  const t = R.tk, k = cdcKhoang(R), lo = R.phia === "hai" ? k.tam - 1.15 * k.r : Math.min(0, t.min), hi = R.phia === "hai" ? k.tam + 1.15 * k.r : k.r * 1.1, nb = 64, H = CDC.hist(R.v, lo, hi, nb);
  const W = 440, Hh = 120, L0 = 8, mx = Math.max(...H, 1), X = v => L0 + (v - lo) / (hi - lo) * (W - 2 * L0), out = [];
  for (let b = 0; b < nb; b++) { const x0 = lo + b * (hi - lo) / nb, x1 = x0 + (hi - lo) / nb, xm = (x0 + x1) / 2, hb = H[b] / mx * (Hh - 26);
    const c = R.phia === "hai" ? (xm < R.th.lo ? cdcRgb(CDC.MAU_LOP[1]) : xm > R.th.hi ? cdcRgb(CDC.MAU_LOP[2]) : "#98a2b3") : xm > R.th.hi ? "#d92d20" : "#98a2b3";
    out.push(`<rect x="${X(x0).toFixed(1)}" y="${(Hh - 16 - hb).toFixed(1)}" width="${Math.max(0.5, X(x1) - X(x0) - 0.6).toFixed(1)}" height="${hb.toFixed(1)}" fill="${c}"/>`); }
  const vach = (v, mau, nhan) => isFinite(v) && v >= lo && v <= hi ? `<line x1="${X(v).toFixed(1)}" x2="${X(v).toFixed(1)}" y1="4" y2="${Hh - 16}" stroke="${mau}" stroke-width="1.5" stroke-dasharray="4 2"/><text x="${(X(v) + 3).toFixed(1)}" y="12" font-size="10" fill="${mau}">${esc(nhan)}</text>` : "";
  return `<svg viewBox="0 0 ${W} ${Hh}" width="100%" style="max-width:${W}px;display:block" role="img" aria-label="${esc(T("biểu đồ tần suất biến thay đổi"))}">${out.join("")}
    <line x1="${L0}" x2="${W - L0}" y1="${Hh - 16}" y2="${Hh - 16}" stroke="#667085"/>
    ${vach(R.th.lo, cdcRgb(CDC.MAU_LOP[1]), cdcSo(R.th.lo))}${vach(R.th.hi, R.phia === "hai" ? cdcRgb(CDC.MAU_LOP[2]) : "#d92d20", cdcSo(R.th.hi))}${R.phia === "hai" ? vach(R.th.tam, "#475467", "") : ""}
    <text x="${L0}" y="${Hh - 3}" font-size="10" fill="#475467">${esc(cdcSo(lo))}</text><text x="${W - L0}" y="${Hh - 3}" font-size="10" fill="#475467" text-anchor="end">${esc(cdcSo(hi))}</text></svg>`;
}
/* ---------------- bảng điều khiển ---------------- */
function cdcHTML() {
  const o = CDU.o, ng = GS_NG[o.ng] ? o.ng : "s2", op = (v, ds) => ds.map(([k, t]) => `<option value="${esc(k)}"${String(v) === String(k) ? " selected" : ""}>${esc(t)}</option>`).join("");
  const vs = typeof tgVungDS === "function" ? tgVungDS() : [["nhin", T("khung nhìn hiện tại"), "v"]], nh = (gp, ten) => { const q = vs.filter(x => x[2] === gp); return q.length ? `<optgroup label="${esc(ten)}">${op(o.vung, q.map(x => [x[0], x[1]]))}</optgroup>` : ""; };
  const nguon = Object.keys(GS_NG).filter(k => !/^__/.test(k)).map(k => [k, ttNgan(k)]), BD = cdcBienDS(ng), nhieu = o.phep === "cva" || o.phep === "pca", dsN = cdcDSN(ng, o.ds);
  const nam = []; for (let y = (GS_NG[ng].nam0 || 2017), z = new Date().getFullYear(); y <= z; y++) nam.push([y, String(y)]);
  const D = CDU.du, R = CDU.kq;
  return `<div class="vg-dau"><b>${esc(T("Phát hiện thay đổi cổ điển"))}</b><span style="margin-left:auto"></span><button id="cdcThu" type="button" title="${esc(T("thu gọn / mở rộng bảng"))}">${o.thu ? "+" : "–"}</button><button id="cdcDong" type="button" title="${esc(T("đóng"))}">×</button>
      <span class="mu" id="cdcTT"></span></div>
    <div id="cdcBody"${o.thu ? " hidden" : ""}>
      <div class="mu sm">${esc(T("Đại số ảnh hai thời điểm: hiệu, tỉ số, log tỉ số, hiệu chuẩn hoá, hồi quy ảnh, vectơ thay đổi, PCA đa thời gian; ngưỡng tự động; hình thái học và diện tích tối thiểu."))}</div>
      <div class="cdc-o">
        <span>${esc(T("Vùng"))}</span><span><select id="cdcVung">${nh("v", T("vùng"))}${nh("x", T("xã, phường"))}</select> ${esc(T("lưới tối đa"))} <input id="cdcLuoiO" type="number" min="100" max="1500" step="50" value="${o.luoi}" style="width:64px"> ${esc(T("điểm ảnh"))}</span>
        <span>${esc(T("Nguồn ảnh"))}</span><span><select id="cdcNg">${op(ng, nguon)}</select></span>
        <span>${esc(T("Mốc ảnh"))}</span><span><select id="cdcMoc">${op(o.moc, [["nam", T("hai năm (ảnh tổng hợp trung vị)")], ["ngay", T("hai ngày (cảnh rõ nhất gần ngày chọn)")]])}</select>
          <span id="cdcNam"${o.moc === "nam" ? "" : " hidden"}><select id="cdcY1">${op(o.y1, nam)}</select> → <select id="cdcY2">${op(o.y2, nam)}</select></span>
          <span id="cdcNgay"${o.moc === "ngay" ? "" : " hidden"}><input id="cdcD1" type="date" value="${esc(o.d1)}"> → <input id="cdcD2" type="date" value="${esc(o.d2)}"> ± <input id="cdcCua" type="number" min="0" max="366" value="${o.cua}" style="width:52px"> ${esc(T("ngày"))}</span></span>
        <span></span><span>${o.moc === "nam" && typeof ttCaiDatHTML === "function" ? ttCaiDatHTML() : ""}</span>
        <span></span><span><button type="button" id="cdcLayB" class="on">${esc(T("Lấy ảnh"))}</button> <button type="button" id="cdcDung" hidden>${esc(T("Dừng"))}</button>
          <span class="mu sm">${esc(D && D.M[0] && D.M[1] ? T("đã có ảnh: trước {a}, sau {b}", {a: cdcNhanMoc(D.M[0]), b: cdcNhanMoc(D.M[1])}) : T("chưa có ảnh"))}</span></span>
      </div>
      <div class="cdc-o">
        <span>${esc(T("Phép"))}</span><span><select id="cdcPhep">${op(o.phep, CDC.PHEP.map(k => [k, T(CDC_TEN[k])]))}</select></span>
        <span></span><span class="mu sm">${esc(T(CDC_CT[o.phep] || ""))}</span>
        ${nhieu ? `<span>${esc(T("Các biến"))}</span><span><select id="cdcDs" multiple size="4" style="min-width:180px">${BD.map(([k, t]) => `<option value="${esc(k)}"${dsN.includes(k) ? " selected" : ""}>${esc(t)}</option>`).join("")}</select>
          <span class="mu sm">${esc(T("giữ Ctrl để chọn nhiều; radar tính theo dB"))}</span></span>`
          : `<span>${esc(T("Biến"))}</span><span><select id="cdcBien">${op(cdcBien1(ng, o.bien), BD)}</select></span>`}
        <span>${esc(T("Tuỳ chọn"))}</span><span><label><input type="checkbox" id="cdcChuanHoa"${o.chuanHoa ? " checked" : ""}> ${esc(T("chuẩn hoá bức xạ tương đối (ngày sau theo ngày trước)"))}</label>
          ${o.phep === "cva" ? `<label><input type="checkbox" id="cdcCvaChuan"${o.cvaChuan ? " checked" : ""}> ${esc(T("chia mỗi biến cho độ lệch bền của hiệu"))}</label>` : ""}
          ${o.phep === "pca" ? `<label><input type="checkbox" id="cdcPcaChuan"${o.pcaChuan ? " checked" : ""}> ${esc(T("ma trận tương quan"))}</label> ${esc(T("thành phần"))} <select id="cdcPcaChon">${op(o.pcaChon, [["tu", T("tự chọn")]].concat(Array.from({length: 2 * dsN.length}, (_, c) => [c, "PC" + (c + 1)])))}</select>` : ""}</span>
        ${typeof cdcHTMLThem === "function" ? cdcHTMLThem(o, ng) : ""}
        <span>${esc(T("Ngưỡng"))}</span><span><select id="cdcCach">${op(o.cach, CDC_NG.map(([k, t]) => [k, T(t)]))}</select>
          <span${o.cach === "ks" ? "" : " hidden"}>k <input id="cdcK" type="number" min="0.5" max="6" step="0.1" value="${o.k}" style="width:52px"></span>
          <span${o.cach === "kiO" ? "" : " hidden"}>${esc(T("cạnh ô"))} <input id="cdcOCanh" type="number" min="16" max="512" step="16" value="${o.oCanh || 64}" style="width:56px"> ${esc(T("điểm ảnh"))}</span>
          <span${o.cach === "pv" ? "" : " hidden"}>${esc(T("mỗi phía"))} <input id="cdcP" type="number" min="0.1" max="49" step="0.5" value="${o.p}" style="width:52px"> %</span>
          <span${o.cach === "tay" ? "" : " hidden"}>${nhieu && o.phep === "cva" ? "" : `${esc(T("dưới"))} <input id="cdcLo" type="number" step="any" value="${esc(o.lo)}" style="width:70px"> `}${esc(T("trên"))} <input id="cdcHi" type="number" step="any" value="${esc(o.hi)}" style="width:70px"></span>
          <label><input type="checkbox" id="cdcBen"${o.ben ? " checked" : ""}> ${esc(T("thống kê bền (trung vị, MAD)"))}</label>
          ${o.phep !== "cva" && (o.cach === "otsu" || o.cach === "ki") ? `<label><input type="checkbox" id="cdcDoiXung"${o.doiXung ? " checked" : ""}> ${esc(T("đối xứng hai phía"))}</label>` : ""}
          ${o.phep !== "cva" && o.phep !== "pca" && o.cach !== "pv" && o.cach !== "tay" ? `<label title="${esc(T("dùng khi vùng thay đổi có thể chiếm quá nửa phạm vi: khi đó trung vị rơi vào phần đã thay đổi"))}"><input type="checkbox" id="cdcTamLT"${o.tamLT ? " checked" : ""}> ${esc(T(o.phep === "tiSo" ? "tâm = 1 thay cho trung vị" : "tâm = 0 thay cho trung vị"))}</label>` : ""}</span>
        <span>${esc(T("Hậu xử lý"))}</span><span>${esc(T("mở"))} <input id="cdcMo" type="number" min="0" max="5" value="${o.mo}" style="width:44px"> · ${esc(T("đóng"))} <input id="cdcDongR" type="number" min="0" max="5" value="${o.dong}" style="width:44px"> ${esc(T("điểm ảnh"))} · ${esc(T("diện tích tối thiểu"))} <input id="cdcMinHa" type="number" min="0" step="0.01" value="${o.minHa}" style="width:60px"> ha</span>
        <span>${esc(T("Trên bản đồ"))}</span><span><select id="cdcHien">${op(o.hien, [["lop", T("mặt nạ thay đổi")], ["bien", T("biến thay đổi")], ["truoc", T("ảnh trước")], ["sau", T("ảnh sau")], ["an", T("ẩn")]])}</select>
          ${esc(T("độ đục"))} <input id="cdcOp" type="range" min="0.1" max="1" step="0.05" value="${o.op}" style="width:90px;vertical-align:middle"></span>
      </div>
      <div id="cdcKQ">${cdcKQHTML(R, D)}</div>
    </div>`;
}
function cdcKQHTML(R, D) {
  if (!R || !D) return `<div class="mu sm">${esc(T("Bấm «Lấy ảnh» để đọc hai mốc; sau đó đổi phép, biến, ngưỡng thì kết quả tính lại ngay, không đọc lại ảnh."))}</div>`;
  const ha = n => cdcSo(n * R.pxHa, 2), nV = R.dem.tong.n, lop = []; for (let c = 1; c < 255; c++) if (R.dem.tat[c]) lop.push(c);
  const dong = lop.map(c => `<tr><td><i class="cdc-sw" style="background:${cdcRgb(CDC.mauLop(c, R.kieu))}"></i>${esc(cdcTenLop(R, c))}</td><td class="so">${R.dem.tat[c].toLocaleString()}</td><td class="so">${ha(R.dem.tat[c])}</td><td class="so">${cdcSo(100 * R.dem.tat[c] / nV, 2)}</td></tr>`).join("");
  const p = R.phu, th = R.th, the = [];
  the.push(T("Biến: {b}. Ngưỡng ({c}): {t}. Tâm {m}, độ lệch {s}.", {b: R.ids.map(id => cdcTenBien(R.ng, id)).join(", "), c: T((CDC_NG.find(q => q[0] === th.cach) || ["", th.cach])[1]),
    t: R.phia === "hai" ? `< ${cdcSo(th.lo)} ${T("là giảm")}, > ${cdcSo(th.hi)} ${T("là tăng")}` : `> ${cdcSo(th.hi)}`, m: cdcSo(th.tam), s: cdcSo(th.s)}));
  if (p.chuanHoa) the.push(T("Chuẩn hoá bức xạ: {n} điểm ảnh giả bất biến; {he}.", {n: p.chuanHoa.nPIF.toLocaleString(), he: p.chuanHoa.he.map((f, k) => `${cdcTenBien(R.ng, R.ids[k])}: α ${cdcSo(f.alpha, 4)}, β ${cdcSo(f.beta, 3)}`).join("; ")}));
  if (p.hoiQuy) the.push(T("Hồi quy ảnh: sau = {a} + {b} × trước, R² = {r} ({n} điểm ảnh dùng khớp).", {a: cdcSo(p.hoiQuy.alpha, 4), b: cdcSo(p.hoiQuy.beta, 3), r: cdcSo(p.hoiQuy.r2, 3), n: p.hoiQuy.nDung.toLocaleString()}));
  let bangPCA = "";
  if (p.pca) { const q = p.pca;
    bangPCA = `<table class="cdc-tb"><tr><th>PC</th><th class="so">${esc(T("phương sai %"))}</th><th class="so">${esc(T("tương phản"))}</th>${R.ids.map(id => `<th class="so">${esc(cdcTenBien(R.ng, id))} ${esc(T("trước"))}</th>`).join("")}${R.ids.map(id => `<th class="so">${esc(cdcTenBien(R.ng, id))} ${esc(T("sau"))}</th>`).join("")}</tr>
      ${q.W.slice(0, Math.min(q.W.length, 8)).map((w, c) => `<tr${c === q.chon ? ' class="cdc-chon"' : ""}><td>PC${c + 1}${c === q.chon ? " ◀" : ""}</td><td class="so">${cdcSo(100 * q.phan[c], 1)}</td><td class="so">${cdcSo(q.sc[c], 2)}</td>${w.map(x => `<td class="so">${cdcSo(x, 2)}</td>`).join("")}</tr>`).join("")}</table>
      <div class="mu sm">${esc(T("Tương phản = Σ|w trước − w sau| / Σ(|w trước| + |w sau|): gần 1 là thành phần thay đổi (hệ số hai ngày ngược dấu), gần 0 là thành phần ổn định. Dấu được xoay để dương là tăng. {c}", {c: q.chuan ? T("Ma trận tương quan.") : T("Ma trận hiệp phương sai.")}))}</div>`; }
  if (p.cva && R.kieu === "cung") the.push(T("Hướng CVA: mã theo dấu thay đổi của {b} (+ tăng, − giảm).", {b: R.ids.slice(0, 3).map(id => cdcTenBien(R.ng, id)).join(", ")}));
  const ms = R.mang.slice().sort((a, b) => b.n - a.n), D2 = D.g, cen = d => CORE.m2ll(D2.x0 + (d.cx + 0.5) * D2.res, D2.y1 - (d.cy + 0.5) * D2.res);
  const bangM = ms.length ? `<table class="cdc-tb" data-xem="20"><tr><th>#</th><th>${esc(T("lớp"))}</th><th class="so">ha</th><th class="so">${esc(T("trung bình biến"))}</th><th>${esc(T("tâm"))}</th></tr>
      ${ms.slice(0, 300).map(d => { const c = cen(d); return `<tr data-cdcm="${d.id}" style="cursor:pointer"><td>${d.id}</td><td><i class="cdc-sw" style="background:${cdcRgb(CDC.mauLop(d.lop, R.kieu))}"></i>${esc(cdcTenLop(R, d.lop))}</td><td class="so">${ha(d.n)}</td><td class="so">${cdcSo(d.tb)}</td><td>${c[1].toFixed(5)}, ${c[0].toFixed(5)}</td></tr>`; }).join("")}</table>` : "";
  return `${CDU.canh ? `<div class="cdc-canh sm">${esc(CDU.canh)}</div>` : ""}
    ${cdcHistSVG(R)}
    <table class="cdc-tb"><tr><th>${esc(T("lớp"))}</th><th class="so">${esc(T("điểm ảnh"))}</th><th class="so">ha</th><th class="so">%</th></tr>${dong}
      <tr><td>${esc(T("không đổi"))}</td><td class="so">${R.dem.tat[0].toLocaleString()}</td><td class="so">${ha(R.dem.tat[0])}</td><td class="so">${cdcSo(100 * R.dem.tat[0] / Math.max(1, nV), 2)}</td></tr>
      <tr><td><b>${esc(T("Tổng có số liệu"))}</b></td><td class="so">${nV.toLocaleString()}</td><td class="so">${ha(nV)}</td><td class="so">100</td></tr></table>
    <div class="sm">${the.map(s => `<p style="margin:3px 0">${esc(s)}</p>`).join("")}</div>${bangPCA}
    <div class="sm"><b>${esc(T("Mảng thay đổi: {n}", {n: ms.length}))}</b> <span class="mu">${esc(T("(liên thông 8, sau hậu xử lý; bấm một dòng để đến mảng)"))}</span></div>${bangM}
    <div class="row" style="flex-wrap:wrap;gap:4px;margin-top:6px"><button type="button" data-cdcx="tifv">${esc(T("GeoTIFF biến"))}</button><button type="button" data-cdcx="tifl">${esc(T("GeoTIFF lớp"))}</button>
      <button type="button" data-cdcx="geo">${esc(T("GeoJSON mảng"))}</button><button type="button" data-cdcx="csv">${esc(T("CSV mảng"))}</button></div>
    ${typeof cdcKQThem === "function" ? cdcKQThem(R, D) : ""}`;
}
function cdcDocO() {
  const o = CDU.o, v = id => (cdc$(id) ? cdc$(id).value : undefined), so = (id, d) => { const x = parseFloat(v(id)); return isFinite(x) ? x : d; }, ck = (id, d) => (cdc$(id) ? !!cdc$(id).checked : d);
  o.vung = v("cdcVung") || o.vung; o.luoi = so("cdcLuoiO", o.luoi); o.ng = v("cdcNg") || o.ng; o.moc = v("cdcMoc") || o.moc; o.y1 = so("cdcY1", o.y1); o.y2 = so("cdcY2", o.y2);
  o.d1 = v("cdcD1") != null ? v("cdcD1") : o.d1; o.d2 = v("cdcD2") != null ? v("cdcD2") : o.d2; o.cua = so("cdcCua", o.cua); o.phep = v("cdcPhep") || o.phep;
  if (cdc$("cdcBien")) o.bien = v("cdcBien"); if (cdc$("cdcDs")) o.ds = [...cdc$("cdcDs").selectedOptions].map(x => x.value);
  o.chuanHoa = ck("cdcChuanHoa", o.chuanHoa); o.cvaChuan = ck("cdcCvaChuan", o.cvaChuan); o.pcaChuan = ck("cdcPcaChuan", o.pcaChuan); if (cdc$("cdcPcaChon")) o.pcaChon = v("cdcPcaChon");
  o.cach = v("cdcCach") || o.cach; o.k = so("cdcK", o.k); o.p = so("cdcP", o.p); if (cdc$("cdcLo")) o.lo = v("cdcLo"); if (cdc$("cdcHi")) o.hi = v("cdcHi");
  o.ben = ck("cdcBen", o.ben); o.doiXung = ck("cdcDoiXung", o.doiXung); o.tamLT = ck("cdcTamLT", o.tamLT); o.mo = so("cdcMo", o.mo); o.dong = so("cdcDongR", o.dong); o.minHa = Math.max(0, so("cdcMinHa", o.minHa));
  o.hien = v("cdcHien") || o.hien; o.op = so("cdcOp", o.op);
  if (typeof cdcDocOThem === "function") cdcDocOThem(o, v, so, ck);
  cdcLuu();
}
function cdcNut() { const b = cdc$("cdcLayB"), s = cdc$("cdcDung"); if (b) b.disabled = CDU.chay; if (s) s.hidden = !CDU.chay; }
function cdcVe() { const P = cdc$("cdcP"); if (!P || P.hidden) return; const tt = cdc$("cdcTT") ? cdc$("cdcTT").textContent : ""; P.innerHTML = cdcHTML(); cdcGan(); cdcTT(tt); cdcNut(); }
const CDC_DOC = new Set(["cdcVung", "cdcLuoiO", "cdcNg", "cdcMoc", "cdcY1", "cdcY2", "cdcD1", "cdcD2", "cdcCua"]);   // đổi các ô này phải đọc lại ảnh
function cdcGan() {
  const P = cdc$("cdcP"); if (!P) return;
  P.querySelectorAll("select, input").forEach(e => { if (e.closest("[data-ttcd]") || e.hasAttribute("data-ttcd") || e.closest("[data-cdcrieng]")) return;
    e.addEventListener(e.type === "range" ? "input" : "change", () => {
      const id = e.id, cu = Object.assign({}, CDU.o); cdcDocO();
      if (id === "cdcOp") { if (CDU.lop) CDU.lop.setOpacity(+CDU.o.op); return; }
      if (id === "cdcHien") { cdcLopVe(); return; }
      if (CDC_DOC.has(id)) { if (id === "cdcNg" && CDU.o.ng !== cu.ng) { CDU.o.bien = cdcBien1(CDU.o.ng, CDU.o.bien); CDU.o.ds = []; }
        cdcVe(); if (CDU.du) cdcTT(T("Đã đổi vùng, nguồn hoặc mốc: bấm «Lấy ảnh» để đọc lại.")); return; }
      if (id === "cdcPhep" || id === "cdcCach") { if (id === "cdcPhep") CDU.o.pcaChon = "tu"; }
      cdcTinh();
    }); });
  cdc$("cdcLayB").onclick = cdcLay;
  cdc$("cdcDung").onclick = () => { CDU.tok++; CDU.chay = false; cdcNut(); cdcTT(T("đã dừng")); };
  cdc$("cdcDong").onclick = () => cdcMo(false);
  cdc$("cdcThu").onclick = () => { CDU.o.thu = !CDU.o.thu; cdcLuu(); const b = cdc$("cdcBody"); if (b) b.hidden = CDU.o.thu; cdc$("cdcThu").textContent = CDU.o.thu ? "+" : "–"; };
  P.querySelectorAll("[data-cdcm]").forEach(tr => { tr.onclick = () => cdcDenMang(+tr.dataset.cdcm); });
  P.querySelectorAll("[data-cdcx]").forEach(b => { b.onclick = () => cdcXuat(b.dataset.cdcx); });
  if (typeof cdcGanThem === "function") cdcGanThem(P);
}
function cdcDenMang(id) {
  const R = CDU.kq, D = CDU.du; if (!R || !D) return; const d = R.mang.find(q => q.id === id); if (!d) return; const g = D.g;
  const a = CORE.m2ll(g.x0 + d.x0 * g.res, g.y1 - (d.y1 + 1) * g.res), b = CORE.m2ll(g.x0 + (d.x1 + 1) * g.res, g.y1 - d.y0 * g.res);
  map.fitBounds([[a[1], a[0]], [b[1], b[0]]], {maxZoom: 17, padding: [40, 40]});
}
function cdcTen(them) { const R = CDU.kq, D = CDU.du, o = CDU.o; return `thay_doi_${R.phep}_${v28TenTep(R.ids.join("_"))}_${D.ng}_${cdcNhanMoc(D.M[0]).replace(/\//g, "-")}_${cdcNhanMoc(D.M[1]).replace(/\//g, "-")}${them ? "_" + them : ""}_${stamp()}`.replace(/\s+/g, "_"); void o; }
function cdcMangGeo() {                                   // các mảng -> GeoJSON (mỗi mảng vẽ trên khung bao của nó)
  const R = CDU.kq, D = CDU.du, g = D.g, fs = [];
  R.mang.forEach(d => { const bw = d.x1 - d.x0 + 1, bh = d.y1 - d.y0 + 1, m = new Uint8Array(bw * bh);
    for (let y = d.y0; y <= d.y1; y++) for (let x = d.x0; x <= d.x1; x++) if (R.nhan[y * g.w + x] === d.id) m[(y - d.y0) * bw + (x - d.x0)] = 1;
    const gc = {x0: g.x0 + d.x0 * g.res, y1: g.y1 - d.y0 * g.res, res: g.res, w: bw, h: bh, bb: [g.x0 + d.x0 * g.res, g.y1 - (d.y1 + 1) * g.res, g.x0 + (d.x1 + 1) * g.res, g.y1 - d.y0 * g.res]};
    const c = CORE.m2ll(g.x0 + (d.cx + 0.5) * g.res, g.y1 - (d.cy + 0.5) * g.res);
    CORE.vectorize(m, gc, 0.5).forEach(pg => fs.push({type: "Feature", geometry: {type: "Polygon", coordinates: pg},
      properties: {id: d.id, lop: cdcTenLop(R, d.lop), ma: d.lop, dien_tich_ha: +(d.n * R.pxHa).toFixed(4), tb_bien: isFinite(d.tb) ? +d.tb.toFixed(5) : null, tam_vi_do: +c[1].toFixed(6), tam_kinh_do: +c[0].toFixed(6), phep: R.phep, bien: R.ids.join("+")}})); });
  return {type: "FeatureCollection", features: fs};
}
function cdcXuat(k) {
  const R = CDU.kq, D = CDU.du; if (!R || !D) return; const g = D.g;
  if (k === "tifv") { const kh = cdcKhoang(R); v28TifSo(cdcTen("bien"), g, [R.v], R.phia === "hai" ? [[kh.tam - kh.r, "#b2182b", cdcSo(kh.tam - kh.r)], [kh.tam, "#f7f7f7", cdcSo(kh.tam)], [kh.tam + kh.r, "#2166ac", cdcSo(kh.tam + kh.r)]] : [[0, "#ffffcc", "0"], [kh.r, "#800026", cdcSo(kh.r)]]); return; }
  if (k === "tifl") { const lop = []; for (let c = 1; c < 254; c++) if (R.dem.tat[c]) { const m = CDC.mauLop(c, R.kieu); lop.push({ma: c, ten: cdcTenLop(R, c), mau: "#" + m.map(x => x.toString(16).padStart(2, "0")).join("")}); }
    const ma = Uint8Array.from(R.L, x => (x === 255 ? 0 : x)), co = Uint8Array.from(R.L, x => (x === 255 ? 0 : 1)); v28TifLop(cdcTen("lop"), g, ma, co, lop, T("không đổi")); return; }
  if (k === "geo") { download(cdcTen("mang") + ".geojson", JSON.stringify(cdcMangGeo()), "application/geo+json"); return; }
  if (k === "csv") { const rows = cdcMangGeo().features.filter((f, i, a) => a.findIndex(q => q.properties.id === f.properties.id) === i).map(f => f.properties);
    download(cdcTen("mang") + ".csv", "﻿" + CORE.toCSV(rows, ["id", "lop", "ma", "dien_tich_ha", "tb_bien", "tam_vi_do", "tam_kinh_do", "phep", "bien"]), "text/csv"); }
}
function cdcMo(on) {
  const P = cdc$("cdcP"); if (!P) return; P.hidden = on === false ? true : on === true ? false : !P.hidden;
  const b = cdc$("bCDC"); if (b) b.classList.toggle("on", !P.hidden);
  if (P.hidden) { if (CDU.lop) { map.removeLayer(CDU.lop); CDU.lop = null; } return; }
  cdcVe(); cdcLopVe();
}
function cdcNhanNut() { const b = cdc$("bCDC"); if (!b) return; b.querySelector("span").textContent = T("Thay đổi cổ điển");
  b.title = T("Phát hiện thay đổi bằng đại số ảnh hai thời điểm: hiệu, tỉ số, log tỉ số, hồi quy ảnh, vectơ thay đổi, PCA; ngưỡng Otsu, Kittler – Illingworth"); }
(function cdcTao() {
  const st = document.createElement("style");
  st.textContent = `#cdcP{width:500px}#cdcP .vg-dau{flex-wrap:wrap;row-gap:2px}#cdcTT{order:9;flex:1 0 100%;font-size:11px}#cdcTT:empty{display:none}
    #cdcP .cdc-o,#dlgBCA .cdc-o{display:grid;grid-template-columns:auto 1fr;gap:4px 8px;align-items:center;margin:6px 0;font-size:12px}#cdcP .cdc-o label{white-space:nowrap}
    #cdcP table.cdc-tb{border-collapse:collapse;margin:4px 0;font-size:11.5px}#cdcP table.cdc-tb td,#cdcP table.cdc-tb th{border-bottom:1px solid #eef0f3;padding:2px 5px}
    #cdcP .so{text-align:right;font-variant-numeric:tabular-nums}#cdcP tr.cdc-chon td{background:#fef6e7}.cdc-sw{display:inline-block;width:11px;height:11px;border-radius:2px;margin-right:4px;vertical-align:-1px;border:1px solid rgba(0,0,0,.25)}
    #cdcP .cdc-canh{background:#fffaeb;border-left:3px solid #f79009;padding:4px 8px;margin:4px 0}#dlgBCA .bca-cd label{white-space:nowrap;margin-right:6px}`;
  document.head.appendChild(st);
  (document.getElementById("map") || document.body).insertAdjacentHTML("beforeend", `<div id="cdcP" class="pn27" hidden data-noi18n></div>`);
  const cd = document.getElementById("bCD");
  if (cd && !document.getElementById("bCDC")) cd.insertAdjacentHTML("afterend", `<button id="bCDC" type="button" data-noi18n><svg class="ic" aria-hidden="true"><use href="#ic-thaydoi"/></svg><span></span></button>`);
  const b = document.getElementById("bCDC"); if (b) { b.onclick = () => cdcMo(); cdcNhanNut(); }
})();

/* =============================== ② HÀNG THAY ĐỔI CỔ ĐIỂN TRONG BẰNG CHỨNG ẢNH =============================== */
Object.assign(BCA_MAC, {cdHang: true, cdPhep: ["hieu"], cdBien: "", cdNguong: "ki"});
["cdHang", "cdPhep", "cdBien", "cdNguong"].forEach(k => { if (BCA.o[k] === undefined) BCA.o[k] = Array.isArray(BCA_MAC[k]) ? BCA_MAC[k].slice() : BCA_MAC[k]; });
CDC.PHEP.forEach(p => BCA_COT.push(`cd_${p}_trong_vung_pt`, `cd_${p}_ngoai_vung_pt`)); BCA_COT.push("cd_bien", "cd_nguong");
function bcaCdBien(S, o) { const D = cdcBienDS(S.ng).map(x => x[0]); return D.includes(o.cdBien) ? o.cdBien : cdcBien1(S.ng, bcaCSMacDinh(S.K, S.ng)); }
function bcaCdTinh(S, o, phep) {                         // kết quả một phép trên hai ảnh của khung (nhớ theo phép, biến, ngưỡng)
  if (!S.Ms[0] || !S.Ms[1]) return null;
  const id = bcaCdBien(S, o), key = [phep, id, o.cdNguong].join("|"); S.__cd = S.__cd || new Map(); if (S.__cd.has(key)) return S.__cd.get(key);
  const nhieu = phep === "cva" || phep === "pca", ids = nhieu ? cdcBangQuang(S.ng) : [id];
  const A = ids.map(b => cdcMang(S.Ms[0], S.ng, b, nhieu)), B = ids.map(b => cdcMang(S.Ms[1], S.ng, b, nhieu));
  let R = null; try { R = CDC.chay(A, B, {phep, w: S.g.w, h: S.g.h, cvaHuong: false, nguong: {cach: o.cdNguong || "ki", k: 2, p: 5, ben: true, tamLT: true}, mo: 0, dong: 1, minPx: 4, mat: S.mat}); R.ids = ids; R.ng = S.ng; } catch (e) { R = null; }
  S.__cd.set(key, R); return R;
}
function bcaHangThem(S, o, hang) {
  S.__cdHang = []; if (!o.cdHang) return;
  const nen = hang[0] && hang[0].rgba ? hang[0].rgba[1] || hang[0].rgba[0] : null, g = S.g;
  CDC.PHEP.filter(p => (o.cdPhep || []).includes(p)).forEach(phep => {
    const R = bcaCdTinh(S, o, phep), ten = T(CDC_TEN[phep]);
    if (!R) { hang.push({loai: "cd", o: [null, null], nhan: [[`Δ ${ten}`, T("không đủ hai ảnh")], [T("Mặt nạ thay đổi"), ""]]}); return; }
    const kh = cdcKhoang(R), cv0 = bcaCanvas(CDC.rgbaBien(R.v, kh.r, R.phia, kh.tam), g.w, g.h), cv1 = bcaCanvas(CDC.rgbaLop(R.L, R.kieu, nen), g.w, g.h);
    const tt = R.dem.tongTrong, tn = R.dem.tongNgoai, pt = x => (x == null || !isFinite(x) ? "−" : (100 * x).toFixed(1));
    const bien = R.ids.length > 3 ? T("{n} băng", {n: R.ids.length}) : R.ids.map(id => cdcTenBien(S.ng, id)).join(", ");
    const ngTen = T((CDC_NG.find(q => q[0] === R.th.cach) || ["", R.th.cach])[1]);
    S.__cdHang.push({phep, trong: tt && tt.ti, ngoai: tn && tn.ti, bien, ng: R.th.cach});
    hang.push({loai: "cd", o: [cv0, cv1], R,
      nhan: [[`Δ ${ten}`, bien], [T("Mặt nạ thay đổi · {c}", {c: ngTen}), T("trong vùng {a} % · ngoài vùng {b} %", {a: pt(tt && tt.ti), b: pt(tn && tn.ti)})]],
      ve: (x, k, ox, oy, cw, chh) => {                     // chú giải nhỏ ở góc dưới phải: thang của biến, hoặc màu lớp
        x.fillStyle = "rgba(255,255,255,0.88)"; x.font = "10px sans-serif";
        if (k === 0) { const w = 114; x.fillRect(ox + cw - 132, oy + chh - 32, 126, 28);
          for (let i = 0; i < w; i++) { const t = i / (w - 1), c = R.phia === "hai" ? CDC.mauPhanKi(2 * t - 1) : CDC.mauDoLon(t); x.fillStyle = cdcRgb(c); x.fillRect(ox + cw - 126 + i, oy + chh - 28, 1, 8); }
          x.fillStyle = "#333"; const a = R.phia === "hai" ? cdcSo(kh.tam - kh.r) : "0", b = cdcSo(R.phia === "hai" ? kh.tam + kh.r : kh.r); x.fillText(a, ox + cw - 126, oy + chh - 9); x.fillText(b, ox + cw - 12 - x.measureText(b).width, oy + chh - 9); }
        else { const ds = R.kieu === "hai" ? [[1, T("giảm")], [2, T("tăng")]] : [[1, T("thay đổi")]], w = 14 + Math.max(...ds.map(d => x.measureText(d[1]).width + 22)) * ds.length;
          x.fillRect(ox + cw - w - 6, oy + chh - 24, w, 20); let px = ox + cw - w;
          ds.forEach(([c, t]) => { x.fillStyle = cdcRgb(CDC.mauLop(c, R.kieu)); x.fillRect(px, oy + chh - 19, 10, 10); x.fillStyle = "#222"; x.fillText(t, px + 13, oy + chh - 10); px += x.measureText(t).width + 22; }); }
      }});
  });
}
function bcaDongThem(S, o) {
  if (!o.cdHang || !(o.cdPhep || []).length || !S.__cdHang || !S.__cdHang.length) return [];
  const c = S.__cdHang[0]; return [T("Thay đổi cổ điển: {p} trên {b}; tâm (không đổi) = 0, tỉ số: 1; ngưỡng {n} tính trên cả khung ảnh; đóng hình thái 1 điểm ảnh, bỏ mảng dưới 4 điểm ảnh; tỉ lệ thay đổi tính trên điểm ảnh có số liệu.",
    {p: S.__cdHang.map(q => T(CDC_TEN[q.phep])).join(", "), b: c.bien, n: T((CDC_NG.find(q => q[0] === c.ng) || ["", c.ng])[1])})];
}
const _bcaVe331 = bcaVe;
bcaVe = function (S, o) {
  const R = _bcaVe331.apply(this, arguments);
  (S.__cdHang || []).forEach(c => { R.hang[`cd_${c.phep}_trong_vung_pt`] = c.trong == null || !isFinite(c.trong) ? "" : +(100 * c.trong).toFixed(2); R.hang[`cd_${c.phep}_ngoai_vung_pt`] = c.ngoai == null || !isFinite(c.ngoai) ? "" : +(100 * c.ngoai).toFixed(2); });
  if (S.__cdHang && S.__cdHang.length) { R.hang.cd_bien = S.__cdHang[0].bien; R.hang.cd_nguong = S.__cdHang[0].ng; }
  return R;
};
function bcaCdHTML() {
  const o = BCA.o, K = HQ.kq, ng = GS_NG[o.ng] ? o.ng : bcaNgMacDinh(K), BD = cdcBienDS(ng), id = BD.some(x => x[0] === o.cdBien) ? o.cdBien : cdcBien1(ng, bcaCSMacDinh(K, ng));
  const op = (v, ds) => ds.map(([k, t]) => `<option value="${esc(k)}"${String(v) === String(k) ? " selected" : ""}>${esc(t)}</option>`).join("");
  return `<span>${esc(T("Thay đổi cổ điển"))}</span><span class="bca-cd"><label><input type="checkbox" id="bcaCdHang"${o.cdHang ? " checked" : ""}> ${esc(T("thêm hàng biến thay đổi và mặt nạ"))}</label><br>
      ${CDC.PHEP.map(p => `<label><input type="checkbox" data-bcacd="${p}"${(o.cdPhep || []).includes(p) ? " checked" : ""}> ${esc(T(CDC_TEN[p]))}</label>`).join(" ")}<br>
      ${esc(T("biến (phép một biến)"))} <select id="bcaCdBien">${op(id, BD)}</select> ${esc(T("ngưỡng"))} <select id="bcaCdNg">${op(o.cdNguong, CDC_NG.filter(q => q[0] !== "tay").map(([k, t]) => [k, T(t)]))}</select>
      <span class="mu sm">${esc(T("CVA, PCA dùng mọi băng của nguồn"))}</span></span>`;
}
const _bcaHopHTML331 = bcaHopHTML;
bcaHopHTML = function () {
  const s = _bcaHopHTML331.apply(this, arguments), moc = `<span>${esc(T("Khung"))}</span>`, i = s.indexOf(moc);
  return i < 0 ? s : s.slice(0, i) + bcaCdHTML() + s.slice(i);
};
const _bcaDocO331 = bcaDocO;
bcaDocO = function () {
  const D = bca$("dlgBCA"), o = BCA.o;
  if (D && bca$("bcaCdHang")) { o.cdHang = bca$("bcaCdHang").checked; o.cdPhep = [...D.querySelectorAll("[data-bcacd]")].filter(c => c.checked).map(c => c.dataset.bcacd);
    o.cdBien = bca$("bcaCdBien") ? bca$("bcaCdBien").value : o.cdBien; o.cdNguong = bca$("bcaCdNg") ? bca$("bcaCdNg").value : o.cdNguong; }
  return _bcaDocO331.apply(this, arguments);
};
const _setLang331 = setLang;
setLang = function (l) { _setLang331(l); cdcNhanNut(); if (cdc$("cdcP") && !cdc$("cdcP").hidden) cdcVe(); };
