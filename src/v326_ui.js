/* =============================== BẢN 3.26: BẰNG CHỨNG ẢNH VỆ TINH TRƯỚC – SAU CHO VÙNG BIẾN ĐỘNG =============================== */
/* Mỗi vùng biến động (Hồi quy chỉ số, bản 3.23) xuất được một tấm hình làm bằng chứng: ảnh vệ tinh trước và sau thay đổi cắt quanh vùng,
   viền vùng, thước tỉ lệ, mũi tên bắc, nhãn ngày, (tuỳ chọn) hàng chỉ số theo thang màu, hàng ảnh nền độ phân giải cao Esri Wayback
   trước – sau, đồ thị chuỗi của vùng có đánh dấu hai ngày chụp, và dòng thông tin (toạ độ, thời điểm, nguồn).
   Mốc ảnh: ① quanh thời điểm biến động: cảnh rõ nhất gần ngày quan sát cuối trước thay đổi và cảnh gần ngày quan sát đầu sau thay đổi
   (từ chuỗi theo ngày của bản 3.23); ② đầu kỳ – cuối kỳ: ảnh tổng hợp (trung vị) hai năm; ③ hai ngày tự chọn (cảnh rõ nhất trong ± n ngày).
   Tổ hợp băng: các tổ hợp sẵn có theo nguồn (màu thật, hồng ngoại màu giả, SWIR, đô thị, đất – nước, radar), tự chọn R, G, B từ mọi băng
   của nguồn, hoặc một chỉ số theo thang màu. Kéo giãn theo phân vị, mặc định chung cho cả hai ảnh để so sánh được độ sáng.
   Cảnh được chọn theo tỉ lệ điểm ảnh không mây bên trong vùng; đọc một băng để chọn ngày rồi mới đọc đủ băng của đúng ngày đó, nên đổi tổ
   hợp băng chỉ vẽ lại, không đọc lại. Xuất PNG/JPEG từng vùng; nhiều vùng (hoặc kèm GeoTIFF) thì gói ZIP có bảng CSV liệt kê. */
const BCA_MAC = {ng: "", to: "that", r: "B4", g: "B3", b: "B2", cs: "", keo: "chung", lo: 2, hi: 98, moc: "tg", cua: 20, d1: "", d2: "", csHang: true, wb: true, doThi: true,
  dem: 60, minM: 300, co: 420, dd: "png", tif: false};
const BCA = {o: Object.assign({}, BCA_MAC, ls("laymau_hp_bca_v1") || {}), chon: new Set(), ids: [], tok: 0, chay: false, cache: new Map(), S: null};
function bcaLuu() { const o = Object.assign({}, BCA.o); delete o.d1; delete o.d2; delete o.ng; ls("laymau_hp_bca_v1", o); }
const BCA_TO = [["that", "Màu thật", ["B4", "B3", "B2"]], ["hong", "Hồng ngoại màu giả (thực vật đỏ)", ["B8", "B4", "B3"]], ["nong", "Nông nghiệp", ["B11", "B8", "B2"]],
  ["swir", "Hồng ngoại sóng ngắn", ["B12", "B8", "B4"]], ["dothi", "Đô thị, đất trống", ["B12", "B11", "B4"]], ["nuoc", "Đất – nước", ["B8", "B11", "B4"]],
  ["radar", "Radar VV – VH – VV/VH", ["VV", "VH", "VV/VH"]], ["vv", "Radar VV (xám)", ["VV", "VV", "VV"]], ["vh", "Radar VH (xám)", ["VH", "VH", "VH"]],
  ["tu", "Tự chọn R, G, B", null], ["cs", "Chỉ số (thang màu)", null]];
const BCA_NGUON = {s2: "Copernicus Sentinel-2 (ESA)", ls: "Landsat (USGS, NASA)", hls: "HLS (NASA)", mod09: "MODIS (NASA)", mod13: "MODIS (NASA)", mod11: "MODIS (NASA)",
  s1: "Copernicus Sentinel-1 (ESA)", s3w: "Copernicus Sentinel-3 (ESA, EUMETSAT)", s3l: "Copernicus Sentinel-3 (ESA, EUMETSAT)", s5p: "Copernicus Sentinel-5P (ESA)"};
const bca$ = id => document.getElementById(id);

/* ---------------- nguồn, tổ hợp băng ---------------- */
function bcaNgMacDinh(K) { const t = (typeof hqTTng === "function" && hqTTng(K.o.nguon)) || hqNg(K.o.nguon); return GS_NG[t] ? t : "s2"; }
function bcaBangNg(ng) { const B = GS_NG[ng].bang.slice(); if (B.includes("VV") && B.includes("VH")) B.push("VV/VH"); return B; }
function bcaToCo(ng) { const B = bcaBangNg(ng), cs = bcaCSCo(ng).length; return BCA_TO.filter(t => (t[2] ? t[2].every(b => B.includes(b)) : t[0] === "tu" || cs > 0)); }
function bcaCSCo(ng) { return GS_CS.filter(c => { try { return !!gsCsBien(c.id, ng); } catch (e) { return false; } }); }
function bcaCSMacDinh(K, ng) { const co = bcaCSCo(ng); return (co.find(c => c.id === (K && K.cs.id)) || co.find(c => c.id === "NDVI") || co[0] || {}).id || ""; }
function bcaKenh(o, ng) {                                 // -> {loai: "rgb", ten: [R, G, B], nhan} | {loai: "cs", c, nhan}
  const B = bcaBangNg(ng);
  if (o.to === "cs") { const c = bcaCSCo(ng).find(x => x.id === o.cs) || bcaCSCo(ng)[0]; if (c) return {loai: "cs", c, nhan: T(c.ten)}; }
  if (o.to === "tu") { const ten = [o.r, o.g, o.b].map(b => (B.includes(b) ? b : B[0])); return {loai: "rgb", ten, nhan: ten.join("-")}; }
  const t = bcaToCo(ng).find(q => q[0] === o.to && q[2]) || bcaToCo(ng).find(q => q[2]);
  if (t) return {loai: "rgb", ten: t[2], nhan: t[2][0] === t[2][1] ? t[2][0] : t[2].join("-")};
  return {loai: "rgb", ten: [B[0], B[0], B[0]], nhan: B[0]};
}
function bcaCong(s, n) { const t = Date.parse(s + "T00:00:00Z") + n * 864e5; return new Date(Math.min(t, Date.now())).toISOString().slice(0, 10); }
function bcaTT(s) { const e = bca$("bcaTT"); if (e) e.textContent = s || ""; }

/* ---------------- khung ảnh và mặt nạ vùng ---------------- */
function bcaLuoi(d, o, ng) {                              // lưới Web Mercator quanh vùng: vùng đệm, cạnh tối thiểu, gần vuông, cỡ điểm ảnh = độ phân giải nguồn
  const k = Math.cos(d.lat * Math.PI / 180), b = d.bbLL, p0 = CORE.to3857(b[0], b[1]), p1 = CORE.to3857(b[2], b[3]), res = GS_NG[ng].res;
  const minM = Math.max(+o.minM || 0, 24 * res) / k, f = 1 + 2 * Math.max(0, +o.dem || 0) / 100;
  let w = Math.max((p1[0] - p0[0]) * f, minM), h = Math.max((p1[1] - p0[1]) * f, minM);
  if (w < 0.75 * h) w = 0.75 * h; if (h < 0.75 * w) h = 0.75 * w;
  const cx = (p0[0] + p1[0]) / 2, cy = (p0[1] + p1[1]) / 2;
  return CORE.gridFor([cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], 500, {x0: 0, y1: 0, res0: res / k});
}
function bcaMat(mp, g) {                                  // tô đa giác (chẵn – lẻ, theo hàng) lên lưới: 1 = tâm điểm ảnh nằm trong vùng
  const m = new Uint8Array(g.w * g.h), canh = [];
  mp.forEach(pg => pg.forEach(r => { for (let k = 0; k < r.length; k++) { const a = r[k], b = r[(k + 1) % r.length]; if (a[0] === b[0] && a[1] === b[1]) continue;
    const p = CORE.llToPix(g, a[0], a[1]), q = CORE.llToPix(g, b[0], b[1]); canh.push([p[0], p[1], q[0], q[1]]); } }));
  for (let j = 0; j < g.h; j++) { const y = j + 0.5, xs = [];
    for (const c of canh) if ((c[1] <= y) !== (c[3] <= y)) xs.push(c[0] + (y - c[1]) * (c[2] - c[0]) / (c[3] - c[1]));
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) { const i0 = Math.max(0, Math.ceil(xs[k] - 0.5)), i1 = Math.min(g.w - 1, Math.floor(xs[k + 1] - 0.5)); for (let i = i0; i <= i1; i++) m[j * g.w + i] = 1; } }
  return m;
}

/* ---------------- đọc ảnh ---------------- */
function bcaP(a, b) { return {k: "bca", nhan: a === b ? hqNgay(a) : hqNgay(a) + "–" + hqNgay(b), dt: `${a}T00:00:00Z/${b}T23:59:59Z`, x: HQC.namTP(a), soThang: 1, y: +a.slice(0, 4)}; }
function bcaX(ng, g, bang, tok) { return ttX(ng, g, null, bang, {may: 95, toiDa: 40, dung: () => tok !== BCA.tok, tt: bcaTT, tien: () => {}}); }
function bcaPhu(B, N, d, mat) { let nM = 0, v = 0, vv = 0; for (let i = 0; i < N; i++) { const ok = B.every(a => a[d * N + i] === a[d * N + i]); if (mat[i]) { nM++; if (ok) v++; } if (ok) vv++; } return {fv: nM ? v / nM : vv / N, fa: vv / N}; }
/* cảnh rõ nhất trong cửa sổ [tu, den]: ưu tiên "cuoi" (gần cuối), "dau" (gần đầu) hoặc ngày YYYY-MM-DD gần nhất */
async function bcaDocCua(ng, g, mat, tu, den, uu, tok) {
  const key = ["c", ng, g.x0, g.y1, g.res, g.w, g.h, tu, den, uu].join("|"); if (BCA.cache.has(key)) return BCA.cache.get(key);
  const B0 = GS_NG[ng].bang, N = g.w * g.h, sh = ttSH(ng), b1 = sh ? B0 : [B0.includes("B4") ? "B4" : B0[0]];
  const KQ = await gsDocKy(bcaP(tu, den), bcaX(ng, g, b1, tok), 0, 1); if (tok !== BCA.tok) throw ttDung();
  let M = null;
  if (KQ.D) {
    const ds = []; for (let d = 0; d < KQ.D; d++) ds.push(Object.assign({d, ngay: (KQ.ngay && KQ.ngay[d]) || tu}, bcaPhu(KQ.B, N, d, mat)));
    const tot = Math.max(...ds.map(q => q.fv)), ung = ds.filter(q => q.fv >= Math.min(0.9, tot - 0.02) && q.fv > 0);
    const kc = q => (uu === "cuoi" ? -Date.parse(q.ngay) : uu === "dau" ? Date.parse(q.ngay) : Math.abs(Date.parse(q.ngay) - Date.parse(uu)));
    ung.sort((a, b) => kc(a) - kc(b)); const ch = ung[0];
    if (ch) {
      let B;
      if (sh || b1.length === B0.length) B = KQ.B.map(a => a.slice(ch.d * N, (ch.d + 1) * N));
      else { const K2 = await gsDocKy(bcaP(ch.ngay, ch.ngay), bcaX(ng, g, B0, tok), 0, 1); if (tok !== BCA.tok) throw ttDung();
        const d2 = Math.max(0, (K2.ngay || []).indexOf(ch.ngay)); B = K2.B.map(a => a.slice(d2 * N, (d2 + 1) * N)); }
      M = {loai: sh ? "thang" : "canh", B, ngay: ch.ngay, fv: ch.fv, fa: ch.fa, nCanh: KQ.D, tu, den};
    }
  }
  BCA.cache.set(key, M); while (BCA.cache.size > 24) BCA.cache.delete(BCA.cache.keys().next().value);
  return M;
}
async function bcaDocNam(ng, g, mat, y, K, tok) {          // ảnh tổng hợp (trung vị) của năm y, cùng tháng và ngưỡng mây với hồi quy
  const o = {t1: K.o.t1 || 1, t2: K.o.t2 || 12, may: K.o.may == null ? 60 : K.o.may, toiDa: Math.min(12, K.o.toiDa || 12), dung: () => tok !== BCA.tok, tt: bcaTT};
  const R = await ttNamLuoi(ng, y, g, GS_NG[ng].bang, o); if (tok !== BCA.tok) throw ttDung();
  const N = g.w * g.h, p = bcaPhu(R.B, N, 0, mat); let nMax = 0; for (let i = 0; i < N; i++) if (R.n[i] > nMax) nMax = R.n[i];
  return p.fa > 0 ? {loai: "nam", B: R.B, ngay: String(y), nam: y, fv: p.fv, fa: p.fa, nCanh: nMax, t1: o.t1, t2: o.t2} : null;
}
function bcaMoc(K, ky, d, o) {                            // hai mốc ảnh theo cách đã chọn (tự lùi về đầu – cuối kỳ khi không có chuỗi theo ngày)
  const r = d.tg, W = Math.max(0, Math.min(366, +o.cua || 0));
  if (o.moc === "tu" && /^\d{4}-\d\d-\d\d$/.test(o.d1 || "") && /^\d{4}-\d\d-\d\d$/.test(o.d2 || ""))
    return {cach: "tu", ds: [{vai: "truoc", tu: bcaCong(o.d1, -W), den: bcaCong(o.d1, W), uu: o.d1, moc: o.d1}, {vai: "sau", tu: bcaCong(o.d2, -W), den: bcaCong(o.d2, W), uu: o.d2, moc: o.d2}]};
  if (o.moc === "tg" && r && r.ngTruoc && r.ngSau)
    return {cach: "tg", ds: [{vai: "truoc", tu: bcaCong(r.ngTruoc, -W), den: r.ngTruoc, uu: "cuoi", moc: r.ngTruoc}, {vai: "sau", tu: r.ngSau, den: bcaCong(r.ngSau, W), uu: "dau", moc: r.ngSau}]};
  const a = r && r.kieu === "nam" ? r.a : ky.a, b = r && r.kieu === "nam" ? r.b : ky.b;
  return {cach: "nam", lui: o.moc !== "nam", ds: [{vai: "truoc", nam: a, moc: `${a}-07-01`}, {vai: "sau", nam: b, moc: `${b}-07-01`}]};
}

/* ---------------- dựng ảnh màu ---------------- */
function bcaKenhMang(M, ng, ten) {                        // một kênh hiển thị: băng (radar đổi sang dB) hoặc VV/VH (hiệu dB)
  const B = GS_NG[ng].bang, N = M.B[0].length, o = new Float32Array(N), db = v => (v > 0 ? 10 * Math.log10(v) : NaN);
  if (ten === "VV/VH") { const a = M.B[B.indexOf("VV")], b = M.B[B.indexOf("VH")]; for (let i = 0; i < N; i++) o[i] = db(a[i]) - db(b[i]); return o; }
  const a = M.B[Math.max(0, B.indexOf(ten))], rad = ten === "VV" || ten === "VH"; for (let i = 0; i < N; i++) o[i] = rad ? db(a[i]) : a[i]; return o;
}
function bcaPhanVi(arrs, ps) {                            // phân vị (ps: [lo %, hi %]) trên các giá trị hữu hạn (lấy mẫu tối đa ~120 000)
  let n = 0; arrs.forEach(a => { n += a.length; }); const buoc = Math.max(1, Math.floor(n / 120000)), v = [];
  arrs.forEach(a => { for (let i = 0; i < a.length; i += buoc) { const x = a[i]; if (x === x && isFinite(x)) v.push(x); } });
  if (!v.length) return [0, 1]; v.sort((a, b) => a - b); const q = p => v[Math.min(v.length - 1, Math.max(0, Math.round(p / 100 * (v.length - 1))))];
  let lo = q(ps[0]), hi = q(ps[1]); if (!(hi > lo)) { hi = lo + (Math.abs(lo) || 1) * 1e-3; } return [lo, hi];
}
function bcaKeo(Ms, ng, ke, o) {                          // khoảng kéo giãn từng kênh: chung cho mọi ảnh hoặc riêng từng ảnh
  const ps = [Math.max(0, Math.min(49, +o.lo || 0)), Math.max(51, Math.min(100, +o.hi || 100))];
  const kenh = Ms.map(M => (M ? ke.ten.map(t => bcaKenhMang(M, ng, t)) : null));
  const chung = [0, 1, 2].map(c => bcaPhanVi(kenh.filter(Boolean).map(K => K[c]), ps));
  return Ms.map((M, k) => (!M ? null : {kenh: kenh[k], keo: o.keo === "rieng" ? [0, 1, 2].map(c => bcaPhanVi([kenh[k][c]], ps)) : chung}));
}
function bcaRGBA(kq, N) {                                 // kênh + khoảng kéo giãn -> RGBA (điểm ảnh thiếu số liệu: trong suốt)
  const out = new Uint8ClampedArray(N * 4);
  for (let i = 0; i < N; i++) { let ok = true;
    for (let c = 0; c < 3; c++) { const v = kq.kenh[c][i]; if (v !== v) { ok = false; break; } const [lo, hi] = kq.keo[c]; out[i * 4 + c] = Math.round(255 * (v - lo) / (hi - lo)); }
    out[i * 4 + 3] = ok ? 255 : 0; }
  return out;
}
function bcaCSRGBA(M, ng, c) {                            // chỉ số theo thang màu của thư viện Giám sát (lo..hi cố định để hai ảnh so được)
  const f = gsCsBien(c.id, ng), B = GS_NG[ng].bang, N = M.B[0].length, out = new Uint8ClampedArray(N * 4), lut = gsLut(c.mau || "viridis"), buf = new Array(B.length).fill(NaN), v = new Float32Array(N).fill(NaN);
  if (!f) return {rgba: out, v};
  for (let i = 0; i < N; i++) { let ok = true; for (const q of f.chi) { const x = M.B[q][i]; if (x !== x) { ok = false; break; } buf[q] = x; } if (!ok) continue;
    const x = f.f(buf); if (x == null || !isFinite(x)) continue; v[i] = x; const k = Math.max(0, Math.min(255, Math.round(255 * (x - c.lo) / (c.hi - c.lo))));
    out[i * 4] = lut[k * 3]; out[i * 4 + 1] = lut[k * 3 + 1]; out[i * 4 + 2] = lut[k * 3 + 2]; out[i * 4 + 3] = 255; }
  return {rgba: out, v};
}
function bcaCanvas(rgba, w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); if (x) { const im = x.createImageData(w, h); im.data.set(rgba); x.putImageData(im, 0, 0); } return c; }

/* ---------------- ảnh nền độ phân giải cao Esri Wayback ---------------- */
function bcaWBz(g, co) { return Math.max(12, Math.min(19, Math.round(Math.log2(2 * XB_R * co / (256 * (g.bb[2] - g.bb[0])))))); }
function bcaWBo(g, z) { const n = 1 << z, s = 2 * XB_R / n; return {n, s, tx0: Math.floor((g.bb[0] + XB_R) / s), tx1: Math.floor((g.bb[2] + XB_R) / s), ty0: Math.floor((XB_R - g.bb[3]) / s), ty1: Math.floor((XB_R - g.bb[1]) / s)}; }
async function bcaWBr(rel, c) { try { const t = await timCha(rel, c); return t && t !== "chan" ? t.r : null; } catch (e) { return null; } }
async function bcaWBve(rel, g, z, tok) {                  // ghép ô của bản rel phủ khung g -> canvas cắt đúng khung (vị trí nguyên điểm ảnh, ô chồng 1 px để không lộ đường nối)
  const o = bcaWBo(g, z), px = 256 / o.s, cw = Math.max(1, Math.round((g.bb[2] - g.bb[0]) * px)), ch = Math.max(1, Math.round((g.bb[3] - g.bb[1]) * px));
  const cv = document.createElement("canvas"); cv.width = cw; cv.height = ch; const x = cv.getContext("2d"); let co = 0; const viec = [];
  for (let ty = o.ty0; ty <= o.ty1; ty++) for (let tx = o.tx0; tx <= o.tx1; tx++) viec.push(async () => {
    if (tok !== BCA.tok) return; const c = {z, x: tx, y: ty};
    try { const t = await timCha(rel, c); if (!t || t === "chan") return; const im = await xbAnh(`${WB}/tile/${t.r}/${t.o.z}/${t.o.y}/${t.o.x}`); if (!im) return;
      const p = xbCat(im, t.o); if (!p || !x) return; x.imageSmoothingEnabled = true; x.drawImage(p, Math.floor((-XB_R + tx * o.s - g.bb[0]) * px), Math.floor((g.bb[3] - (XB_R - ty * o.s)) * px), 257, 257); co++; } catch (e) { /* bỏ ô lỗi */ } });
  await xbHang(viec, 6);
  return co ? cv : null;
}
async function bcaWBph(g, tb, ta, co, tok) {              // (cách cũ, đến bản 3.35) bản phát hành gần nhất trước tb và bản đầu tiên có ô ảnh khác sau ta;
                                                         // từ bản 3.36 chỉ dùng khi không đọc được ngày chụp
  if (typeof REL === "undefined" || !REL.length || typeof timCha !== "function") return null;
  const z = bcaWBz(g, co), o = bcaWBo(g, z), cc = {z, x: (o.tx0 + o.tx1) >> 1, y: (o.ty0 + o.ty1) >> 1};
  let iT = -1; REL.forEach((q, k) => { if (q[0] <= tb) iT = k; }); if (iT < 0) iT = 0;
  let iS = REL.findIndex(q => q[0] >= ta); if (iS < 0) iS = REL.length - 1;
  bcaTT(T("Esri Wayback: tìm bản ảnh trước và sau…"));
  const rT = await bcaWBr(REL[iT][1], cc); if (tok !== BCA.tok) throw ttDung(); if (!rT) return null;
  let rS = await bcaWBr(REL[iS][1], cc), moi = rS && rS !== rT;
  if (!moi) {                                             // ảnh ở bản phát hành sau ngày thay đổi vẫn là ảnh cũ: tìm (chia đôi) bản đầu tiên có ảnh khác
    let a = iS, b = REL.length - 1; const rB = await bcaWBr(REL[b][1], cc);
    if (rB && rB !== rT) { while (b - a > 1) { const m = (a + b) >> 1, rm = await bcaWBr(REL[m][1], cc); if (tok !== BCA.tok) throw ttDung(); if (rm && rm !== rT) b = m; else a = m; } iS = b; rS = await bcaWBr(REL[b][1], cc); moi = true; }
    else { iS = REL.length - 1; rS = rB || rT; }
  }
  const tenBan = r => (REL.find(q => String(q[1]) === String(r)) || REL[0])[0];
  bcaTT(T("Esri Wayback: ghép ô ảnh…"));
  const [cT, cS] = await Promise.all([bcaWBve(REL[iT][1], g, z, tok), bcaWBve(REL[iS][1], g, z, tok)]); if (tok !== BCA.tok) throw ttDung();
  return cT || cS ? {truoc: {cv: cT, ban: tenBan(rT)}, sau: {cv: cS, ban: tenBan(rS), moi}, z} : null;
}

/* ---------------- bản 3.36: ảnh Esri Wayback trước – sau theo NGÀY CHỤP ----------------
   Esri hay phát hành lại cùng một lần chụp dưới mã ô mới, nên bản phát hành sau ngày thay đổi (kể cả bản đầu tiên có ô ảnh khác) vẫn có thể
   là ảnh chụp từ trước thay đổi: hai ô «trước» và «sau» khi đó gần như một ảnh, còn nhãn ngày phát hành làm tưởng là ảnh sau thay đổi.
   Từ bản 3.36: đọc ô của mọi bản phát hành từ bản cuối trước ngày tb đến bản mới nhất (tilemap, ô chứa điểm đại diện của vùng), gộp các bản
   liền nhau dùng chung một ô, hỏi ngày chụp của mỗi phiên bản ô ở lớp siêu dữ liệu World_Imagery_Metadata của bản đó (SRC_DATE tại điểm đại
   diện, lớp cùng độ phân giải với mức ô đang ghép, thưa dần nếu trống). TRƯỚC = lần chụp muộn nhất không sau tb (ngày quan sát cuối trước
   thay đổi); SAU = lần chụp sớm nhất không trước ta (ngày quan sát đầu sau thay đổi). Không có thì lấy lần chụp giữa tb và ta (ghi «chưa rõ
   trước hay sau thay đổi»), hoặc để trống ô SAU và ghi «không có ảnh chụp sau thay đổi» kèm ngày chụp mới nhất. Không đọc được siêu dữ
   liệu (mạng, dịch vụ) thì quay về cách cũ bcaWBph và ghi rõ trên hình rằng ngày chụp chưa rõ. */
const WB_MD = "https://metadata.maptiles.arcgis.com/arcgis/rest/services/World_Imagery_Metadata_", WBC_NHO = new Map();
function wbLopMD(z) { return Math.max(0, Math.min(13, 23 - z)); }          // mức ô z -> lớp siêu dữ liệu cùng độ phân giải (z 19 ≈ 0,3 m -> lớp 4)
function wbNgayMD(v) { const s = String(v == null ? "" : v); return /^\d{8}$/.test(s) ? `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}` : null; }
async function wbChup(rel, lon, lat, z) {                 // ngày chụp ảnh của bản rel tại (lon, lat), mức ô z -> {ngay, res, nguon} | null (không có) | undefined (không hỏi được)
  const ten = typeof REL_MD !== "undefined" ? REL_MD[rel] : null; if (!ten || typeof jsonp !== "function") return undefined;
  const L0 = wbLopMD(z);
  for (let L = L0; L <= Math.min(13, L0 + 3); L++) {
    const k = `${rel}|${L}|${lon.toFixed(6)}|${lat.toFixed(6)}`;
    if (!WBC_NHO.has(k)) WBC_NHO.set(k, jsonp(`${WB_MD}${ten}/MapServer/${L}/query?where=1%3D1&geometry=${lon.toFixed(6)},${lat.toFixed(6)}&geometryType=esriGeometryPoint` +
      `&inSR=4326&spatialRel=esriSpatialRelIntersects&outFields=SRC_DATE,SRC_RES,NICE_DESC&returnGeometry=false`).then(j => {
        if (!j || j.error) return undefined;
        const a = j.features && j.features[0] && j.features[0].attributes, n = a && wbNgayMD(a.SRC_DATE);
        return n ? {ngay: n, res: +a.SRC_RES || null, nguon: a.NICE_DESC || ""} : null; }, () => undefined));
    const v = await WBC_NHO.get(k);
    if (v === undefined) { WBC_NHO.delete(k); return undefined; }          // lỗi: không nhớ, lần sau hỏi lại
    if (v) return v;
  }
  return null;
}
async function bcaWB(g, tb, ta, co, tok, pt) {            // bản 3.36: chọn theo ngày chụp (xem chú thích trên)
  if (typeof REL === "undefined" || !REL.length || typeof timCha !== "function") return null;
  const z = bcaWBz(g, co), p = pt && isFinite(pt[0]) && isFinite(pt[1]) ? pt : CORE.m2ll((g.bb[0] + g.bb[2]) / 2, (g.bb[1] + g.bb[3]) / 2);
  const n = 1 << z, s = 2 * XB_R / n, mx = p[0] * XB_R / 180, my = Math.log(Math.tan(Math.PI / 4 + p[1] * Math.PI / 360)) * XB_R / Math.PI;
  const cc = {z, x: Math.floor((mx + XB_R) / s), y: Math.floor((XB_R - my) / s)};             // ô chứa điểm đại diện
  bcaTT(T("Esri Wayback: tìm ngày chụp ảnh trước và sau…"));
  let i0 = -1; REL.forEach((q, k) => { if (q[0] <= tb) i0 = k; }); if (i0 < 0) i0 = 0;
  const ids = new Array(REL.length).fill(null), viec = [];
  for (let i = i0; i < REL.length; i++) viec.push(async () => { if (tok !== BCA.tok) return; try { const t = await timCha(REL[i][1], cc); ids[i] = t && t !== "chan" ? t : null; } catch (e) { ids[i] = null; } });
  await xbHang(viec, 6); if (tok !== BCA.tok) throw ttDung();
  const pb = [];                                          // phiên bản ô: các bản phát hành liền nhau dùng chung một ô
  for (let i = i0; i < REL.length; i++) { const t = ids[i]; if (!t) continue; const q = pb[pb.length - 1];
    if (q && q.r === t.r && q.k === t.k) q.i1 = i; else pb.push({r: t.r, k: t.k, i0: i, i1: i}); }
  if (!pb.length) return null;
  await xbHang(pb.map(q => async () => { if (tok !== BCA.tok) return; q.chup = await wbChup(REL[q.i1][1], p[0], p[1], z - (q.k || 0)); }), 4);
  if (tok !== BCA.tok) throw ttDung();
  const coN = pb.filter(q => q.chup && q.chup.ngay);
  if (!coN.length) { const R = await bcaWBph(g, tb, ta, co, tok); if (R) R.theoChup = false; return R; }
  const chon = (a, f) => a.reduce((m, q) => (!m || f(q.chup.ngay, m.chup.ngay) ? q : m), null);      // phiên bản có ngày chụp lớn nhất / nhỏ nhất
  const qT = chon(coN.filter(q => q.chup.ngay <= tb), (a, b) => a > b), qS = chon(coN.filter(q => q.chup.ngay >= ta), (a, b) => a < b),
        qG = qS ? null : chon(coN.filter(q => q.chup.ngay > tb && q.chup.ngay < ta), (a, b) => a > b), qM = chon(coN, (a, b) => a > b), q2 = qS || qG;
  bcaTT(T("Esri Wayback: ghép ô ảnh…"));
  const [cT, cS] = await Promise.all([qT ? bcaWBve(REL[qT.i0][1], g, z, tok) : null, q2 ? bcaWBve(REL[q2.i0][1], g, z, tok) : null]); if (tok !== BCA.tok) throw ttDung();
  const goi = (q, cv) => (q ? {cv, ban: (REL.find(x => String(x[1]) === String(q.r)) || REL[q.i0])[0], chup: q.chup.ngay, res: q.chup.res, nguon: q.chup.nguon}   // bản phát hành gốc của ô
    : {cv: null, ban: "", chup: null, res: null, nguon: ""});
  const kieu = qS ? "sau" : qG ? "giua" : "khong";
  return {truoc: goi(qT, cT), sau: Object.assign(goi(q2, cS), {moi: kieu === "sau", kieu}), z, theoChup: true, moiNhat: qM.chup.ngay,
    phienBan: pb.map(q => ({ban: REL[q.i0][0] + (q.i1 > q.i0 ? "…" + REL[q.i1][0] : ""), chup: q.chup ? q.chup.ngay : null}))};
}
function bcaNhanWB(S, k) {                                // nhãn ô Esri Wayback
  const w = k ? S.wb.sau : S.wb.truoc, v = T(k ? "SAU" : "TRƯỚC");
  if (!S.wb.theoChup) return [`${v} · Esri Wayback`, T("bản phát hành {d}", {d: w.ban}), k && !w.moi ? T("chưa có ảnh độ phân giải cao mới hơn") : T("ngày chụp chưa rõ (không đọc được siêu dữ liệu)")];
  if (!w.cv) return [`${v} · Esri Wayback`];
  const l2 = T("chụp {d}", {d: hqNgay(w.chup)}) + (w.res ? ` · ${hqSo(w.res, 2)} m` : "");
  return k && w.kieu === "giua" ? [`${T("SAU?")} · Esri Wayback`, l2, T("chụp giữa hai ngày quan sát: chưa rõ trước hay sau thay đổi")] : [`${v} · Esri Wayback`, l2, T("bản phát hành {d}", {d: w.ban})];
}
function bcaTrongWB(S) {                                  // chữ cho ô Esri Wayback không có ảnh
  if (!S.wb || !S.wb.theoChup) return null;
  return [S.wb.truoc.cv ? null : [T("không có ảnh chụp trước thay đổi")],
          S.wb.sau.cv ? null : [T("không có ảnh chụp sau thay đổi"), S.wb.moiNhat ? T("ảnh mới nhất chụp {d}", {d: hqNgay(S.wb.moiNhat)}) : ""]];
}

/* ---------------- chuẩn bị một vùng (đọc ảnh) ---------------- */
async function bcaChuanBi(K, ky, d, o, tok) {
  if (d.tg === undefined) hqVbdTG(K, ky, d);
  const ng = GS_NG[o.ng] ? o.ng : bcaNgMacDinh(K), g = bcaLuoi(d, o, ng), mp = hqVbdPoly(K, d), mat = bcaMat(mp, g), Mo = bcaMoc(K, ky, d, o), Ms = [];
  for (const m of Mo.ds) {
    bcaTT(d.diem ? T("điểm: đọc ảnh {v} ({s})…", {v: T(m.vai === "truoc" ? "trước" : "sau"), s: ttNgan(ng)}) : T("vùng #{k}: đọc ảnh {v} ({s})…", {k: d.id, v: T(m.vai === "truoc" ? "trước" : "sau"), s: ttNgan(ng)}));
    let M = m.nam != null ? await bcaDocNam(ng, g, mat, m.nam, K, tok) : await bcaDocCua(ng, g, mat, m.tu, m.den, m.uu, tok);
    if (!M && m.nam == null && Mo.cach === "tg") M = await bcaDocCua(ng, g, mat, bcaCong(m.moc, -60), bcaCong(m.moc, 60), m.moc, tok);   // cửa sổ hẹp không có cảnh: nới ra ± 60 ngày
    Ms.push(M);
  }
  let wb = null;
  if (o.wb) { const tb = Mo.ds[0].moc, ta = Mo.ds[1].moc;                // bản 3.36: mốc là hai ngày quan sát kề thay đổi (hoặc hai ngày, hai năm đã chọn)
    try { wb = await bcaWB(g, tb, ta, +o.co || 420, tok, [d.lonD, d.latD]); } catch (e) { if (e.dung) throw e; wb = null; } }
  bcaTT("");
  return {K, ky, d, ng, g, mp, mat, Mo, Ms, wb};
}

/* ---------------- vẽ tấm hình bằng chứng ---------------- */
function bcaNhanMoc(S, k) {
  const M = S.Ms[k], v = T(k ? "SAU" : "TRƯỚC");
  if (!M) return [v, T("không có ảnh phù hợp")];
  const l1 = M.loai === "nam" ? `${v} · ${T("năm {y}", {y: M.nam})}` : M.loai === "thang" ? `${v} · ${M.ngay.slice(0, 7)}` : `${v} · ${hqNgay(M.ngay)}`;
  const l2 = M.loai === "nam" ? T("trung vị tháng {a}–{b}, ≤ {n} lần chụp", {a: M.t1, b: M.t2, n: M.nCanh}) : M.fv < 0.98 ? T("vùng không mây {p} %", {p: Math.round(100 * M.fv)}) : "";
  return [l1, l2];
}
function bcaVienVe(x, S, ox, oy, cw, chh, mau) {          // viền vùng + dấu điểm đại diện trong một ô
  const g = S.g, P = (lo, la) => { const p = CORE.llToPix(g, lo, la); return [ox + p[0] / g.w * cw, oy + p[1] / g.h * chh]; };
  x.beginPath(); S.mp.forEach(pg => pg.forEach(r => r.forEach((q, k) => { const p = P(q[0], q[1]); if (k) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); })));
  x.lineJoin = "round"; x.strokeStyle = "rgba(255,255,255,0.95)"; x.lineWidth = 3.4; x.stroke(); x.strokeStyle = mau; x.lineWidth = 1.7; x.stroke();
  const d = P(S.d.lonD, S.d.latD); x.beginPath(); x.moveTo(d[0] - 5, d[1]); x.lineTo(d[0] + 5, d[1]); x.moveTo(d[0], d[1] - 5); x.lineTo(d[0], d[1] + 5); x.strokeStyle = "#fff"; x.lineWidth = 3; x.stroke(); x.strokeStyle = mau; x.lineWidth = 1.4; x.stroke();
}
function bcaNhanO(x, ox, oy, dong) {                      // hộp nhãn ở góc trên trái của ô
  const ds = dong.filter(Boolean); if (!ds.length) return; x.font = "bold 12px sans-serif"; let w = 0; ds.forEach((s, k) => { x.font = (k ? "" : "bold ") + "12px sans-serif"; w = Math.max(w, x.measureText(s).width); });
  x.fillStyle = "rgba(0,0,0,0.62)"; x.fillRect(ox + 4, oy + 4, w + 10, 6 + 15 * ds.length); x.fillStyle = "#fff";
  ds.forEach((s, k) => { x.font = (k ? "" : "bold ") + "12px sans-serif"; x.fillText(s, ox + 9, oy + 17 + 15 * k); });
}
function bcaThuoc(x, S, ox, oy, cw, chh) {                // thước tỉ lệ ở góc dưới trái, mũi tên bắc ở góc trên phải
  const g = S.g, mPx = g.res * Math.cos(S.d.lat * Math.PI / 180) * g.w / cw, t = XH.thuocTiLe(mPx, cw * 0.3), y = oy + chh - 12;
  x.fillStyle = "rgba(255,255,255,0.85)"; x.fillRect(ox + 6, y - 14, t.px + 8, 20); x.fillStyle = "#111"; x.fillRect(ox + 10, y, t.px, 3);
  x.font = "11px sans-serif"; x.fillText(t.nhan, ox + 10, y - 3);
  const ax = ox + cw - 18, ay = oy + 12; x.beginPath(); x.moveTo(ax, ay); x.lineTo(ax + 6, ay + 16); x.lineTo(ax, ay + 12); x.lineTo(ax - 6, ay + 16); x.closePath();
  x.fillStyle = "#fff"; x.strokeStyle = "#111"; x.lineWidth = 1; x.fill(); x.stroke(); x.fillStyle = "#fff"; x.font = "bold 11px sans-serif"; x.fillText("N", ax - 4, ay + 28);
}
function bcaThang(x, ox, oy, w, c) {                      // thanh màu của chỉ số
  const lut = gsLut(c.mau || "viridis"); for (let i = 0; i < w; i++) { const k = Math.round(255 * i / Math.max(1, w - 1)); x.fillStyle = `rgb(${lut[k * 3]},${lut[k * 3 + 1]},${lut[k * 3 + 2]})`; x.fillRect(ox + i, oy, 1, 8); }
  x.fillStyle = "#333"; x.font = "10px sans-serif"; x.fillText(String(c.lo), ox, oy + 19); const s = String(c.hi); x.fillText(s, ox + w - x.measureText(s).width, oy + 19);
}
function bcaDong(x, s, w) { const tu = String(s).split(" "), out = []; let l = ""; tu.forEach(t => { const th = l ? l + " " + t : t; if (x.measureText(th).width > w && l) { out.push(l); l = t; } else l = th; }); if (l) out.push(l); return out; }
function bcaDoThi(x, S, ox, oy, w, h) {                   // chuỗi của vùng, mô hình, khoảng thay đổi, hai ngày ảnh
  const d = S.d, r = d.tg, ch = d.chuoi; if (!ch || !ch.t || ch.t.length < 2) return false;
  const ts = ch.t, vs = ch.v, t0 = ts[0], t1 = ts[ts.length - 1]; let lo = Infinity, hi = -Infinity; vs.forEach(v => { if (v === v) { lo = Math.min(lo, v); hi = Math.max(hi, v); } });
  if (!(hi > lo)) { hi = lo + 1; } const pd = (hi - lo) * 0.08; lo -= pd; hi += pd; const L = ox + 44, R = ox + w - 8, T0 = oy + 16, B = oy + h - 22;
  const X = t => L + (t - t0) / Math.max(1e-9, t1 - t0) * (R - L), Y = v => B - (v - lo) / (hi - lo) * (B - T0);
  x.fillStyle = "#fff"; x.fillRect(ox, oy, w, h); x.strokeStyle = "#d0d5dd"; x.lineWidth = 1; x.strokeRect(L, T0, R - L, B - T0);
  x.fillStyle = "#333"; x.font = "bold 11px sans-serif"; x.fillText(T("Chuỗi trung bình của vùng ({cs})", {cs: S.K.cs.ten}), L, oy + 11); x.font = "10px sans-serif";
  for (let y = Math.ceil(t0); y <= t1; y++) { const px = X(y); x.strokeStyle = "#eef0f3"; x.beginPath(); x.moveTo(px, T0); x.lineTo(px, B); x.stroke(); x.fillStyle = "#555"; x.fillText(String(y), px - 12, B + 13); }
  if (ch.ngay && ch.ngay.length) { x.fillStyle = "#98a2b3"; const a = hqNgay(ch.ngay[0]), b = hqNgay(ch.ngay[ch.ngay.length - 1]); x.fillText(a, L, B + 13); x.fillText(b, R - x.measureText(b).width, B + 13); }   // ngày quan sát đầu và cuối
  [lo + pd, (lo + hi) / 2, hi - pd].forEach(v => { x.fillStyle = "#555"; x.fillText(hqSo(v, 2), ox + 4, Y(v) + 3); });
  if (r && r.tTruoc != null && r.tSau != null && r.kieu !== "nam") { x.fillStyle = "rgba(247,144,9,0.25)"; x.fillRect(X(r.tTruoc), T0, Math.max(2, X(r.tSau) - X(r.tTruoc)), B - T0); }
  x.fillStyle = "#4b5563"; ts.forEach((t, k) => { if (vs[k] === vs[k]) { x.beginPath(); x.arc(X(t), Y(vs[k]), 1.8, 0, 2 * Math.PI); x.fill(); } });
  if (r && r.mh && typeof VBD !== "undefined") { x.strokeStyle = "#111"; x.lineWidth = 1.3; x.beginPath(); for (let k = 0; k <= 200; k++) { const t = t0 + (t1 - t0) * k / 200, v = VBD.giaTri(r.mh, t); if (k) x.lineTo(X(t), Y(v)); else x.moveTo(X(t), Y(v)); } x.stroke(); }
  S.Ms.forEach((M, k) => { if (!M) return; const t = M.loai === "nam" ? M.nam + 0.5 : HQC.namTP(M.ngay); if (t < t0 - 0.5 || t > t1 + 0.5) return; const px = Math.max(L, Math.min(R, X(t)));
    x.strokeStyle = k ? "#14843b" : "#2563eb"; x.lineWidth = 1.5; x.setLineDash([4, 3]); x.beginPath(); x.moveTo(px, T0); x.lineTo(px, B); x.stroke(); x.setLineDash([]);
    x.fillStyle = x.strokeStyle; x.fillText(T(k ? "sau" : "trước"), px + 3, T0 + 11 + 12 * k); });
  if (S.wb && S.wb.theoChup) [S.wb.truoc, S.wb.sau].forEach((q, k) => {     // bản 3.36: ngày chụp ảnh Wayback (tam giác ở đáy)
    if (!q || !q.cv || !q.chup) return; const t = HQC.namTP(q.chup); if (t < t0 - 0.5 || t > t1 + 0.5) return; const px = Math.max(L, Math.min(R, X(t)));
    x.fillStyle = k ? "#14843b" : "#2563eb"; x.beginPath(); x.moveTo(px, B - 9); x.lineTo(px - 5, B); x.lineTo(px + 5, B); x.closePath(); x.fill(); });
  return true;
}
function bcaVe(S, o) {                                    // -> {cv, tep: [{ten, du}] (GeoTIFF nếu cần), hang: thông tin cho CSV}
  const K = S.K, d = S.d, g = S.g, ng = S.ng, ke = bcaKenh(o, ng), co = Math.max(240, Math.min(1200, +o.co || 420)), cw = co, chh = Math.max(120, Math.round(co * g.h / g.w)), pad = 12, W = 2 * cw + 3 * pad;
  const mau = HQV.MAU[d.loai], hang = [], N = g.w * g.h;
  // hàng ảnh vệ tinh theo tổ hợp đã chọn
  if (ke.loai === "rgb") { const kq = bcaKeo(S.Ms, ng, ke, o); hang.push({loai: "anh", o: kq.map(q => (q ? bcaCanvas(bcaRGBA(q, N), g.w, g.h) : null)), mo: `${ttNgan(ng)} · ${ke.nhan}`, rgba: kq.map(q => (q ? bcaRGBA(q, N) : null))}); }
  else { const kq = S.Ms.map(M => (M ? bcaCSRGBA(M, ng, ke.c) : null)); hang.push({loai: "anh", o: kq.map(q => (q ? bcaCanvas(q.rgba, g.w, g.h) : null)), mo: `${ttNgan(ng)} · ${ke.nhan}`, cs: ke.c, rgba: kq.map(q => (q ? q.rgba : null))}); }
  // hàng chỉ số (khi hàng đầu là tổ hợp băng)
  const cId = o.cs || bcaCSMacDinh(K, ng), c = bcaCSCo(ng).find(q => q.id === cId);
  if (o.csHang && ke.loai === "rgb" && c) { const kq = S.Ms.map(M => (M ? bcaCSRGBA(M, ng, c) : null)); hang.push({loai: "anh", o: kq.map(q => (q ? bcaCanvas(q.rgba, g.w, g.h) : null)), mo: T(c.ten), cs: c}); }
  if (S.wb && o.wb) hang.push({loai: "wb", o: [S.wb.truoc.cv, S.wb.sau.cv], mo: "Esri Wayback", trong: bcaTrongWB(S)});
  if (typeof bcaHangThem === "function") bcaHangThem(S, o, hang);          // bản 3.31: hàng phát hiện thay đổi cổ điển
  const coDo = o.doThi && d.chuoi && d.chuoi.t && d.chuoi.t.length > 1, hDo = coDo ? 160 : 0;
  const cvTam = document.createElement("canvas"), xt = cvTam.getContext("2d"); if (xt) xt.font = "11.5px sans-serif";
  const r = d.tg, dongCuoi = [
    T("Tâm: {t}; điểm đại diện: {p}; khung ảnh (T, N, Đ, B): {b}", {t: `${d.lat.toFixed(6)}, ${d.lon.toFixed(6)}`, p: `${d.latD.toFixed(6)}, ${d.lonD.toFixed(6)}`,
      b: (() => { const a = CORE.m2ll(g.bb[0], g.bb[1]), z = CORE.m2ll(g.bb[2], g.bb[3]); return [a[0], a[1], z[0], z[1]].map(v => v.toFixed(5)).join(", "); })()}),
    T("Thời điểm biến động: {s}", {s: hqTGChu(r)}),
    T("Ảnh: {n}, {r} m/điểm ảnh, kéo giãn phân vị {lo}–{hi} % {c}.", {n: ttNgan(ng), r: Math.round(g.res * Math.cos(d.lat * Math.PI / 180)), lo: o.lo, hi: o.hi, c: T(o.keo === "rieng" ? "riêng từng ảnh" : "chung cho trước và sau")}) +
      (S.Mo.lui ? " " + T("Không có chuỗi theo ngày: dùng ảnh tổng hợp đầu và cuối kỳ.") : ""),
    T("Nguồn: {s}{w}. Xuất từ Geoportal lớp phủ Hải Phòng ngày {d}.", {s: BCA_NGUON[ng] || ttNgan(ng), w: S.wb && o.wb ? "; Esri World Imagery Wayback" : "", d: new Date().toISOString().slice(0, 10)})];
  if (S.wb && o.wb) dongCuoi.splice(dongCuoi.length - 1, 0, S.wb.theoChup ? T("Esri Wayback: ảnh chọn theo ngày chụp (siêu dữ liệu Esri tại điểm đại diện), không theo ngày phát hành; ▲ trên đồ thị: ngày chụp.")
    : T("Esri Wayback: không đọc được ngày chụp, ảnh chọn theo ngày phát hành nên có thể là ảnh chụp trước thay đổi."));
  if (typeof bcaDongThem === "function") dongCuoi.splice(2, 0, ...bcaDongThem(S, o));
  const dongs = xt ? [].concat(...dongCuoi.map(s => bcaDong(xt, s, W - 2 * pad))) : dongCuoi;
  const H0 = 52, H = H0 + hang.length * (chh + pad) + (coDo ? hDo + pad : 0) + 14 * dongs.length + pad + 4;
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const x = cv.getContext("2d");
  if (x) {
    x.fillStyle = "#fff"; x.fillRect(0, 0, W, H); x.fillStyle = "#111"; x.font = "bold 16px sans-serif";
    x.fillText(d.diem ? T("Bằng chứng ảnh vệ tinh tại điểm {p} (ô lưới ≈ {m} m, {l})", {p: `${d.lat.toFixed(5)}, ${d.lon.toFixed(5)}`, m: Math.round(K.res || 0), l: T(d.loai === "giam" ? "giảm" : "tăng")})
      : T("Bằng chứng ảnh vệ tinh: vùng #{k} {l}, {a} ha", {k: d.id, l: T(d.loai === "giam" ? "giảm" : "tăng"), a: d.ha.toFixed(2)}), pad, 22);
    x.font = "12px sans-serif"; x.fillStyle = "#475467";
    x.fillText([`${T("Hồi quy chỉ số")} ${K.cs.ten}`, hqKyTen(S.ky), d.xa, r ? hqTGKieu(r) + (r.ngSau ? " " + hqNgay(r.ngSau) : "") : ""].filter(Boolean).join(" · "), pad, 40);
    let y = H0;
    hang.forEach((h, hk) => {
      [0, 1].forEach(k => { const ox = pad + k * (cw + pad), im = h.o[k];
        x.fillStyle = "#e4e7ec"; x.fillRect(ox, y, cw, chh);
        if (im) { x.imageSmoothingEnabled = h.loai === "wb"; x.drawImage(im, 0, 0, im.width, im.height, ox, y, cw, chh); }
        else { x.fillStyle = "#667085"; x.font = "12px sans-serif"; const tr = h.trong && h.trong[k] ? h.trong[k] : [T("không có ảnh phù hợp")];
          tr.forEach((s, j) => { if (s) x.fillText(s, ox + 10, y + chh / 2 + 16 * j); }); }
        bcaVienVe(x, S, ox, y, cw, chh, mau);
        const nh = h.nhan ? h.nhan[k] : h.loai === "wb" ? bcaNhanWB(S, k)
          : hk === 0 ? bcaNhanMoc(S, k).concat([h.mo]) : [`${T(k ? "SAU" : "TRƯỚC")} · ${h.mo}`];
        bcaNhanO(x, ox, y, nh);
        if (k === 0) bcaThuoc(x, S, ox, y, cw, chh);
        if (h.ve) h.ve(x, k, ox, y, cw, chh);
        if (k === 1 && h.cs) { x.fillStyle = "rgba(255,255,255,0.85)"; x.fillRect(ox + cw - 132, y + chh - 32, 126, 28); bcaThang(x, ox + cw - 126, y + chh - 28, 114, h.cs); }
      });
      y += chh + pad;
    });
    if (coDo) { bcaDoThi(x, S, pad, y, W - 2 * pad, hDo); y += hDo + pad; }
    x.fillStyle = "#344054"; x.font = "11.5px sans-serif"; dongs.forEach((s, k) => x.fillText(s, pad, y + 10 + 14 * k));
  }
  const M0 = S.Ms[0], M1 = S.Ms[1], ngayM = M => (!M ? "" : M.loai === "nam" ? String(M.nam) : M.ngay);
  return {cv, hang: {id: d.id, chieu: d.loai, dien_tich_ha: +d.ha.toFixed(4), tam_vi_do: +d.lat.toFixed(7), tam_kinh_do: +d.lon.toFixed(7), nguon: ng, to_hop: ke.nhan,
    cach_chon: S.Mo.cach, truoc: ngayM(M0), sau: ngayM(M1), vung_khong_may_truoc: M0 ? +M0.fv.toFixed(3) : "", vung_khong_may_sau: M1 ? +M1.fv.toFixed(3) : "",
    wayback_truoc: S.wb && o.wb ? S.wb.truoc.ban : "", wayback_sau: S.wb && o.wb ? S.wb.sau.ban : "", wayback_moi: S.wb && o.wb ? (S.wb.sau.moi ? 1 : 0) : "",
    wayback_chup_truoc: S.wb && o.wb && S.wb.theoChup ? S.wb.truoc.chup || "" : "", wayback_chup_sau: S.wb && o.wb && S.wb.theoChup ? S.wb.sau.chup || "" : "",
    wayback_sau_kieu: S.wb && o.wb ? (S.wb.theoChup ? S.wb.sau.kieu : "theo_ngay_phat_hanh") : "", thoi_diem: hqTGChu(r)},
    rgba: hang[0].rgba};
}
const BCA_COT = ["id", "chieu", "dien_tich_ha", "tam_vi_do", "tam_kinh_do", "nguon", "to_hop", "cach_chon", "truoc", "sau", "vung_khong_may_truoc", "vung_khong_may_sau", "wayback_truoc", "wayback_sau", "wayback_moi", "wayback_chup_truoc", "wayback_chup_sau", "wayback_sau_kieu", "thoi_diem"];
async function bcaByte(cv, dd) {                          // canvas -> byte ảnh (toBlob; trình duyệt không có thì toDataURL)
  const type = dd === "jpg" ? "image/jpeg" : "image/png";
  const b = await new Promise(ok => { let xong = false; const t = setTimeout(() => { if (!xong) { xong = true; ok(null); } }, 8000);
    try { if (typeof cv.toBlob !== "function") { xong = true; clearTimeout(t); ok(null); return; } cv.toBlob(bl => { if (xong) return; xong = true; clearTimeout(t); ok(bl); }, type, 0.92); } catch (e) { xong = true; clearTimeout(t); ok(null); } });
  if (b) return new Uint8Array(await (b.arrayBuffer ? b.arrayBuffer() : new Response(b).arrayBuffer()));
  const s = String(cv.toDataURL(type, 0.92) || ""), i = s.indexOf(","), bin = atob(s.slice(i + 1)), u = new Uint8Array(bin.length); for (let k = 0; k < bin.length; k++) u[k] = bin.charCodeAt(k); return u;
}
function bcaTif(rgba, w, h, g) { const N = w * h, B = [0, 1, 2, 3].map(c => { const a = new Uint8Array(N); for (let i = 0; i < N; i++) a[i] = rgba[i * 4 + c]; return a; });
  return XH.tifGhi({w, h, bands: B, rgb: true, res: g.res, x0: g.x0, y1: g.y1, epsg: 3857}); }

/* ---------------- hộp thoại ---------------- */
function bcaVungDS() { const K = HQ.kq, ky = hqKyDang(); if (!K || !ky) return []; if (BCA.diemD) return [BCA.diemD]; const V = hqVbdDS(K, ky); return BCA.ids.map(id => V.ds.find(d => d.id === id)).filter(Boolean); }
function bcaHopHTML() {
  const o = BCA.o, K = HQ.kq, ng = GS_NG[o.ng] ? o.ng : bcaNgMacDinh(K), B = bcaBangNg(ng), op = (v, ds) => ds.map(([k, t]) => `<option value="${esc(k)}"${String(v) === String(k) ? " selected" : ""}>${esc(t)}</option>`).join("");
  const nguon = Object.keys(GS_NG).filter(k => !/^__/.test(k)).map(k => [k, ttNgan(k)]), to = bcaToCo(ng).map(t => [t[0], T(t[1])]), cs = bcaCSCo(ng).map(c => [c.id, T(c.ten)]);
  const ds = bcaVungDS(), coTG = K && K.canh;
  return `<h3 style="margin:0 0 4px">${esc(T("Bằng chứng ảnh vệ tinh trước – sau"))}</h3>
    <div class="sm mu">${esc(T("{n} vùng: {ds}", {n: ds.length, ds: ds.slice(0, 12).map(d => d.diem ? T("điểm") : "#" + d.id).join(", ") + (ds.length > 12 ? "…" : "")}))}</div>
    <div class="bca-o">
      <span>${esc(T("Nguồn ảnh"))}</span><span><select id="bcaNg">${op(ng, nguon)}</select></span>
      <span>${esc(T("Tổ hợp băng"))}</span><span><select id="bcaTo">${op(o.to, to)}</select>
        <span id="bcaRGB"${o.to === "tu" ? "" : " hidden"}> R <select id="bcaR">${op(o.r, B.map(b => [b, b]))}</select> G <select id="bcaG">${op(o.g, B.map(b => [b, b]))}</select> B <select id="bcaB">${op(o.b, B.map(b => [b, b]))}</select></span></span>
      <span>${esc(T("Chỉ số"))}</span><span><select id="bcaCS">${op(o.cs || bcaCSMacDinh(K, ng), cs)}</select> <label><input type="checkbox" id="bcaCsHang"${o.csHang ? " checked" : ""}> ${esc(T("thêm hàng chỉ số"))}</label></span>
      <span>${esc(T("Kéo giãn"))}</span><span><select id="bcaKeo">${op(o.keo, [["chung", T("chung cho trước và sau")], ["rieng", T("riêng từng ảnh")]])}</select>
        ${esc(T("phân vị"))} <input id="bcaLo" type="number" min="0" max="49" step="0.5" value="${o.lo}" style="width:52px">–<input id="bcaHi" type="number" min="51" max="100" step="0.5" value="${o.hi}" style="width:52px"> %</span>
      <span>${esc(T("Mốc ảnh"))}</span><span><select id="bcaMoc">${op(o.moc, [["tg", T("quanh thời điểm biến động (cảnh ngay trước – ngay sau)")], ["nam", T("đầu kỳ – cuối kỳ (ảnh tổng hợp năm)")], ["tu", T("hai ngày tự chọn")]])}</select>
        <span id="bcaTu"${o.moc === "tu" ? "" : " hidden"}><input id="bcaD1" type="date" value="${esc(o.d1)}"> → <input id="bcaD2" type="date" value="${esc(o.d2)}"></span>
        ${esc(T("tìm cảnh trong ±"))} <input id="bcaCua" type="number" min="0" max="366" value="${o.cua}" style="width:52px"> ${esc(T("ngày quanh mốc"))}</span>
      <span></span><span class="mu sm">${esc(coTG ? T("Quanh thời điểm biến động: cảnh rõ nhất (ít mây nhất bên trong vùng) gần ngày quan sát cuối trước thay đổi và gần ngày quan sát đầu sau thay đổi.") : T("Kết quả hồi quy này không có chuỗi theo ngày: «quanh thời điểm» sẽ dùng ảnh tổng hợp đầu và cuối kỳ."))}</span>
      <span>${esc(T("Thêm"))}</span><span><label><input type="checkbox" id="bcaWB"${o.wb ? " checked" : ""}> ${esc(T("ảnh nền độ phân giải cao Esri Wayback trước – sau"))}</label> <label><input type="checkbox" id="bcaDoThi"${o.doThi ? " checked" : ""}> ${esc(T("đồ thị chuỗi của vùng"))}</label></span>
      <span>${esc(T("Khung"))}</span><span>${esc(T("vùng đệm"))} <input id="bcaDem" type="number" min="0" max="500" step="10" value="${o.dem}" style="width:56px"> % · ${esc(T("cạnh tối thiểu"))} <input id="bcaMinM" type="number" min="50" step="50" value="${o.minM}" style="width:64px"> m · ${esc(T("cỡ mỗi ô"))} <input id="bcaCo" type="number" min="240" max="1200" step="20" value="${o.co}" style="width:64px"> px</span>
      <span>${esc(T("Tệp"))}</span><span><select id="bcaDd">${op(o.dd, [["png", "PNG"], ["jpg", "JPEG"]])}</select> <label><input type="checkbox" id="bcaTif"${o.tif ? " checked" : ""}> ${esc(T("kèm GeoTIFF từng ảnh (ZIP)"))}</label></span>
    </div>
    <div class="row"><span class="sm">${esc(T("Xem trước"))}</span><select id="bcaXem">${op(BCA.xem || (ds[0] && ds[0].id), ds.map(d => [d.id, hqVbdTen(d)]))}</select>
      <button type="button" id="bcaXemB">${esc(T("Xem trước"))}</button><button type="button" id="bcaXuat" class="on">${esc(T("Xuất {n} vùng", {n: ds.length}))}</button>
      <button type="button" id="bcaDung" hidden>${esc(T("Dừng"))}</button><button type="button" id="bcaDong">${esc(T("Đóng"))}</button></div>
    <div id="bcaTT" class="sm mu"></div>
    <div id="bcaKhung"><canvas id="bcaCv" width="10" height="10"></canvas></div>`;
}
function bcaDocO() {                                      // đọc các ô của hộp thoại vào BCA.o
  const o = BCA.o, v = id => (bca$(id) ? bca$(id).value : undefined), so = (id, d) => { const x = parseFloat(v(id)); return isFinite(x) ? x : d; }, ck = id => !!(bca$(id) && bca$(id).checked);
  o.ng = v("bcaNg") || o.ng; o.to = v("bcaTo") || o.to; o.r = v("bcaR") || o.r; o.g = v("bcaG") || o.g; o.b = v("bcaB") || o.b; o.cs = v("bcaCS") || o.cs;
  o.csHang = ck("bcaCsHang"); o.keo = v("bcaKeo") || "chung"; o.lo = so("bcaLo", 2); o.hi = so("bcaHi", 98); o.moc = v("bcaMoc") || "tg"; o.d1 = v("bcaD1") || ""; o.d2 = v("bcaD2") || "";
  o.cua = so("bcaCua", 20); o.wb = ck("bcaWB"); o.doThi = ck("bcaDoThi"); o.dem = so("bcaDem", 60); o.minM = so("bcaMinM", 300); o.co = so("bcaCo", 420); o.dd = v("bcaDd") || "png"; o.tif = ck("bcaTif");
  bcaLuu();
}
function bcaVeXem() {                                     // vẽ lại xem trước từ ảnh đã đọc (đổi tổ hợp, kéo giãn, hàng chỉ số, đồ thị: không đọc lại)
  const S = BCA.S, cv = bca$("bcaCv"); if (!S || !cv) return null;
  const R = bcaVe(S, BCA.o); cv.width = R.cv.width; cv.height = R.cv.height; const x = cv.getContext("2d"); if (x) x.drawImage(R.cv, 0, 0); BCA.R = R; return R;
}
function bcaKhoaS(o) { return [o.ng, o.moc, o.d1, o.d2, o.cua, o.wb, o.dem, o.minM, o.wb ? o.co : 0].join("|"); }
async function bcaXemTruoc() {
  bcaDocO(); const K = HQ.kq, ky = hqKyDang(), id = +(bca$("bcaXem") || {}).value, d = bcaVungDS().find(q => q.id === id); if (!K || !ky || !d) return;
  BCA.xem = id; const tok = ++BCA.tok; BCA.chay = true; bcaNut();
  try { const S = await bcaChuanBi(K, ky, d, BCA.o, tok); if (tok !== BCA.tok) return; S.khoa = bcaKhoaS(BCA.o); BCA.S = S; bcaVeXem();
    bcaTT(S.Ms.some(M => !M) ? T("Một mốc không có ảnh phù hợp: nới «tìm cảnh trong ±», đổi mốc ảnh hoặc nguồn ảnh.") : ""); }
  catch (e) { if (!e.dung) bcaTT(T("lỗi: {e}", {e: e.message || String(e)})); }
  finally { if (tok === BCA.tok) { BCA.chay = false; bcaNut(); } }
}
async function bcaXuat() {
  bcaDocO(); const K = HQ.kq, ky = hqKyDang(), ds = bcaVungDS(); if (!K || !ky || !ds.length) return;
  const tok = ++BCA.tok, o = Object.assign({}, BCA.o), tep = [], hang = []; BCA.chay = true; bcaNut();
  try {
    for (let k = 0; k < ds.length; k++) { const d = ds[k];
      let S = BCA.S && BCA.S.d === d && BCA.S.khoa === bcaKhoaS(o) ? BCA.S : null;
      if (!S) { S = await bcaChuanBi(K, ky, d, o, tok); S.khoa = bcaKhoaS(o); }
      if (tok !== BCA.tok) return;
      bcaTT(d.diem ? T("điểm: dựng hình…") : T("vùng #{k}: dựng hình ({i}/{n})…", {k: d.id, i: k + 1, n: ds.length}));
      const R = bcaVe(S, o), ten = d.diem ? `diem_${d.lat.toFixed(5)}_${d.lon.toFixed(5)}_${ky.k}` : `vung${d.id}_${d.loai}_${ky.k}`;
      tep.push({ten: `${ten}_bang_chung.${o.dd === "jpg" ? "jpg" : "png"}`, du: await bcaByte(R.cv, o.dd)}); hang.push(R.hang);
      if (o.tif) { S.Ms.forEach((M, i) => { if (M && R.rgba && R.rgba[i]) tep.push({ten: `${ten}_${i ? "sau" : "truoc"}_${(M.loai === "nam" ? M.nam : M.ngay)}.tif`, du: bcaTif(R.rgba[i], S.g.w, S.g.h, S.g)}); });
        if (S.wb && o.wb) [S.wb.truoc, S.wb.sau].forEach((q, i) => { if (!q.cv) return; const x = q.cv.getContext && q.cv.getContext("2d"); let im = null; try { im = x && x.getImageData(0, 0, q.cv.width, q.cv.height); } catch (e) { im = null; }
          if (im && im.data) { const gw = {res: (S.g.bb[2] - S.g.bb[0]) / q.cv.width, x0: S.g.bb[0], y1: S.g.bb[3]}; tep.push({ten: `${ten}_wayback_${i ? "sau" : "truoc"}_${q.chup ? "chup_" + q.chup : q.ban}.tif`, du: bcaTif(im.data, q.cv.width, q.cv.height, gw)}); } }); }
      await new Promise(r => setTimeout(r, 0));
    }
    const goc = hqTenTep(K, ky.k + "_bang_chung");
    if (tep.length === 1) download(`${goc}_${ds[0].diem ? `diem_${ds[0].lat.toFixed(5)}_${ds[0].lon.toFixed(5)}` : "vung" + ds[0].id}.${o.dd === "jpg" ? "jpg" : "png"}`, new Blob([tep[0].du]), o.dd === "jpg" ? "image/jpeg" : "image/png");
    else { tep.push({ten: "bang_chung.csv", du: CORE.toCSV(hang, BCA_COT)}); bcaTT(T("đóng gói ZIP…")); download(goc + ".zip", await XH.zipAsync(tep), "application/zip"); }
    if (ds[0].diem) { bcaTT(T("đã xuất bằng chứng ảnh tại điểm")); msg(T("đã xuất bằng chứng ảnh tại điểm"), "ok", 3500); }
    else { bcaTT(T("đã xuất {n} vùng", {n: ds.length})); msg(T("đã xuất bằng chứng ảnh của {n} vùng", {n: ds.length}), "ok", 3500); }
  } catch (e) { if (!e.dung) { bcaTT(T("lỗi: {e}", {e: e.message || String(e)})); msg(e.message || String(e), "er", 5000); } }
  finally { if (tok === BCA.tok) { BCA.chay = false; bcaNut(); } }
}
function bcaNut() { const c = BCA.chay; ["bcaXemB", "bcaXuat"].forEach(id => { const b = bca$(id); if (b) b.disabled = c; }); const s = bca$("bcaDung"); if (s) s.hidden = !c; }
function bcaGan() {
  const D = bca$("dlgBCA"); if (!D) return;
  D.querySelectorAll("select, input").forEach(e => e.addEventListener("change", () => {
    const id = e.id, cu = BCA.o.ng; bcaDocO();
    if (id === "bcaNg") { if (BCA.o.ng !== cu) { const B = bcaBangNg(BCA.o.ng); if (!bcaToCo(BCA.o.ng).some(t => t[0] === BCA.o.to)) BCA.o.to = (bcaToCo(BCA.o.ng).find(t => t[2]) || ["tu"])[0];
      if (!B.includes(BCA.o.r)) { BCA.o.r = B[0]; BCA.o.g = B[Math.min(1, B.length - 1)]; BCA.o.b = B[Math.min(2, B.length - 1)]; } BCA.o.cs = bcaCSMacDinh(HQ.kq, BCA.o.ng); } bcaHopVe(); return; }
    if (id === "bcaTo" || id === "bcaMoc") { bcaHopVe(); return; }
    if (BCA.S && BCA.S.khoa === bcaKhoaS(BCA.o)) bcaVeXem();            // chỉ đổi cách hiển thị: vẽ lại ngay
    else if (BCA.S) bcaTT(T("Đã đổi cách đọc ảnh: bấm «Xem trước» để đọc lại."));
  }));
  bca$("bcaXemB").onclick = bcaXemTruoc; bca$("bcaXuat").onclick = bcaXuat; bca$("bcaDong").onclick = () => { BCA.tok++; BCA.chay = false; D.close(); };
  bca$("bcaDung").onclick = () => { BCA.tok++; BCA.chay = false; bcaNut(); bcaTT(T("đã dừng")); };
  bcaNut();
}
function bcaHopVe() {
  const D = bca$("dlgBCA"); if (!D) return; const tt = bca$("bcaTT") ? bca$("bcaTT").textContent : ""; D.innerHTML = bcaHopHTML(); bcaGan(); if (tt) bcaTT(tt);
  if (BCA.S && BCA.S.khoa === bcaKhoaS(BCA.o)) bcaVeXem(); else if (BCA.S) bcaTT(T("Đã đổi cách đọc ảnh: bấm «Xem trước» để đọc lại."));
}
function bcaMo(ids, diem) {                               // bản 3.36.1: diem = vùng giả một ô lưới tại điểm (thẻ «Tại điểm»)
  const K = HQ.kq, ky = hqKyDang(); if (!K || !ky) return; const V = hqVbdDS(K, ky);
  BCA.diemD = diem || null;
  BCA.ids = diem ? [diem.id] : (ids && ids.length ? ids : HQV.chon ? [HQV.chon] : []).filter(id => V.ds.some(d => d.id === id));
  if (!BCA.ids.length) { msg(T("Chọn ít nhất một vùng (ô tích ở đầu dòng, hoặc bấm vào một dòng)."), "wa", 4000); return; }
  if (!GS_NG[BCA.o.ng]) BCA.o.ng = bcaNgMacDinh(K);
  if (!bcaToCo(BCA.o.ng).some(t => t[0] === BCA.o.to)) BCA.o.to = (bcaToCo(BCA.o.ng).find(t => t[2]) || ["tu"])[0];
  if (!BCA.o.cs || !bcaCSCo(BCA.o.ng).some(c => c.id === BCA.o.cs)) BCA.o.cs = bcaCSMacDinh(K, BCA.o.ng);
  BCA.xem = BCA.ids[0]; BCA.S = null;
  let D = bca$("dlgBCA"); if (!D) { D = document.createElement("dialog"); D.id = "dlgBCA"; D.setAttribute("data-noi18n", ""); document.body.appendChild(D); }
  D.innerHTML = bcaHopHTML(); bcaGan(); if (!D.open) (D.showModal ? D.showModal() : D.show());
  bcaXemTruoc();
}
(function bcaTao() {
  const st = document.createElement("style");
  st.textContent = `#dlgBCA{max-width:1000px;width:calc(100% - 24px)}#dlgBCA .bca-o{display:grid;grid-template-columns:auto 1fr;gap:5px 10px;align-items:center;margin:6px 0;font-size:12.5px}
    #dlgBCA .bca-o label{white-space:nowrap}#bcaKhung{max-height:62vh;overflow:auto;border:1px solid #e4e7ec;border-radius:6px;margin-top:6px;background:#f9fafb}#bcaCv{max-width:100%;display:block}
    #hqP table.hq-vbd td.hq-bc,#hqP table.hq-vbd th.hq-bc{padding:0 2px;text-align:center}`;
  document.head.appendChild(st);
})();

/* ---------------- nối vào bảng «Vùng biến động» ---------------- */
function bcaDem() { const b = document.querySelector('#hqVbd [data-vbdbc]'); if (b) b.textContent = "🖼 " + (BCA.chon.size ? T("Bằng chứng ảnh ({n} vùng chọn)", {n: BCA.chon.size}) : T("Bằng chứng ảnh")); }
const _hqVbdVe326 = hqVbdVe;
hqVbdVe = function () {
  const r = _hqVbdVe326.apply(this, arguments), e = hq$("hqVbd"); if (!e) return r;
  const K = HQ.kq, ky = hqKyDang(); if (K && ky) { const co = new Set(hqVbdDS(K, ky).ds.map(d => d.id)); [...BCA.chon].forEach(id => { if (!co.has(id)) BCA.chon.delete(id); }); }
  const moc = e.querySelector("[data-vbdge]") || e.querySelector('[data-vbd="geo"]');
  if (moc && !e.querySelector("[data-vbdbc]")) moc.parentElement.insertAdjacentHTML("beforeend", `<button type="button" data-vbdbc title="${esc(T("ảnh vệ tinh trước – sau thay đổi cho các vùng đã tích (hoặc vùng đang chọn), chỉnh được tổ hợp băng"))}"></button>`);
  const hd = e.querySelector("table.hq-vbd tr:first-child"); if (hd && !hd.querySelector(".hq-bc")) hd.insertAdjacentHTML("afterbegin", `<th class="hq-bc"><input type="checkbox" id="hqBcAll" title="${esc(T("chọn mọi vùng đang hiện"))}"></th>`);
  e.querySelectorAll("table.hq-vbd tr[data-vid]").forEach(tr => { if (!tr.querySelector("[data-bc]")) { const id = +tr.dataset.vid;
    tr.insertAdjacentHTML("afterbegin", `<td class="hq-bc"><input type="checkbox" data-bc="${id}"${BCA.chon.has(id) ? " checked" : ""}></td>`); } });
  e.querySelectorAll("[data-bc]").forEach(c => { c.onclick = ev => ev.stopPropagation(); c.onchange = () => { const id = +c.dataset.bc; if (c.checked) BCA.chon.add(id); else BCA.chon.delete(id); bcaDem(); }; });
  const all = e.querySelector("#hqBcAll"); if (all) { const ds = [...e.querySelectorAll("[data-bc]")]; all.checked = ds.length > 0 && ds.every(c => c.checked);
    all.onchange = () => { ds.forEach(c => { c.checked = all.checked; const id = +c.dataset.bc; if (all.checked) BCA.chon.add(id); else BCA.chon.delete(id); }); bcaDem(); }; }
  const b = e.querySelector("[data-vbdbc]"); if (b) b.onclick = () => bcaMo([...BCA.chon].sort((a, z) => a - z));
  bcaDem();
  return r;
};
const _hqVbdCT326 = hqVbdCT;
hqVbdCT = function (id) {
  const r = _hqVbdCT326.apply(this, arguments), e = hq$("hqVbdCT"); if (!e) return r;
  const hang = e.querySelector("[data-vct]") && e.querySelector("[data-vct]").parentElement;
  if (hang && !hang.querySelector("[data-vctbc]")) { hang.insertAdjacentHTML("beforeend", `<button type="button" data-vctbc>🖼 ${esc(T("Bằng chứng ảnh"))}</button>`); hang.querySelector("[data-vctbc]").onclick = () => bcaMo([id]); }
  return r;
};
