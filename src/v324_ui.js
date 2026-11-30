/* =============================== BẢN 3.24: NGUỒN DỮ LIỆU TRỰC TUYẾN CHO MỌI CÔNG CỤ =============================== */
/* Lõi đọc của Giám sát toàn diện (3.21–3.22: Sentinel-2, Landsat, HLS, MODIS 09A1/13Q1/11A2, Sentinel-1 RTC, Sentinel-3 OLCI, Sentinel-5P)
   dùng chung cho mọi công cụ, ở mọi vùng trên Trái Đất:
   ① chuỗi mọi lần quan sát: Hồi quy chỉ số (mỗi ngày chụp một lần quan sát; Sentinel-3, Sentinel-5P: ảnh trung vị từng tháng do
     Sentinel Hub tính), kể cả thẻ «Tại điểm»;
   ② ảnh tổng hợp năm (trung vị) trên lưới bất kỳ: Phát hiện thay đổi, Xu hướng nhiều năm, Phân loại, Chọn vùng (đặc trưng trực tuyến);
   ③ lớp phủ toàn cầu đọc trực tuyến (ESA WorldCover 2020–2021, Esri LULC 10 m 2017–2023) làm phương án cho Lớp phủ, Hồi quy, Thay đổi.
   Đọc theo khúc ba tháng để giới hạn bộ nhớ, nhường luồng, dừng được; lưới lớn hơn 500 điểm ảnh mỗi chiều (hoặc mịn hơn độ phân giải của
   nguồn) đọc trên lưới thô hơn rồi phóng về lưới của công cụ. Ảnh tổng hợp năm = trung vị của các trung vị từng khúc (Sentinel Hub: trung
   vị cả năm do máy chủ tính). */
const TT = {o: Object.assign({t1: 1, t2: 12, may: 50, toiDa: 24}, ls("laymau_hp_tt_v1") || {}), cache: new Map()};
function ttLuu() { ls("laymau_hp_tt_v1", TT.o); }
function ttDS() { return Object.keys(GS_NG); }
function ttNgan(ng) { return GS_NG[ng] ? T(GS_NG[ng].ten).split(" (")[0] : ng; }
function ttSH(ng) { return !!(GS_NG[ng] && GS_NG[ng].loai === "sh"); }
function ttDung() { return Object.assign(new Error("dừng"), {dung: true}); }
function ttBien(id, ng, bang) {                          // chỉ số biên dịch trên danh sách băng con (thứ tự của `bang`)
  if (!bang) return gsCsBien(id, ng);
  GS_NG.__tt = {bang}; try { return gsCsBien(id, "__tt"); } finally { delete GS_NG.__tt; }
}
function ttNuocBang(ng) { const B = GS_NG[ng].bang; return B.includes("B3") && B.includes("B11") ? ["B3", "B11"] : B.includes("VV") ? ["VV"] : B.includes("NDVI") ? ["NDVI"] : []; }
function ttBangCan(ng, ids, nuoc) {                      // các băng cần đọc cho các chỉ số (và cho cờ nước), giữ thứ tự của nguồn
  const B = GS_NG[ng].bang, s = new Set();
  ids.forEach(id => { if (B.includes(id)) { s.add(id); return; } const c = gsCsBien(id, ng); if (c) c.chi.forEach(q => s.add(B[q])); });
  if (nuoc) ttNuocBang(ng).forEach(b => s.add(b));
  return B.filter(b => s.has(b));
}
function ttNuocF(ng, bang) {                             // -> f(v) 1 nước, 0 không, null không biết
  const i = b => bang.indexOf(b);
  if (i("B3") >= 0 && i("B11") >= 0) { const a = i("B3"), b = i("B11"); return v => { const s = v[a] + v[b]; return v[a] === v[a] && v[b] === v[b] && s > 0 ? ((v[a] - v[b]) / s > 0 ? 1 : 0) : null; }; }
  if (i("VV") >= 0) { const a = i("VV"); return v => (v[a] > 0 ? (v[a] < 0.0251 ? 1 : 0) : null); }   // VV < −16 dB
  if (ng === "mod13" && i("NDVI") >= 0) { const a = i("NDVI"); return v => (v[a] === v[a] ? (v[a] < 0 ? 1 : 0) : null); }
  return null;
}
function ttX(ng, g, vung, bang, o) {                     // đối tượng đọc dùng cho lõi Giám sát (gsDocKy)
  const N = g.w * g.h; let nV = N; if (vung) { nV = 0; for (let i = 0; i < N; i++) if (vung[i]) nV++; }
  const p0 = CORE.m2ll(g.bb[0], g.bb[1]), p1 = CORE.m2ll(g.bb[2], g.bb[3]);
  return {o: {may: o.may == null ? 50 : +o.may, toiDa: o.toiDa || 24, cs: [], them: [], gop: ["tv"], cach: "cs", t1: o.t1 || 1, t2: o.t2 || 12},
    ng, bang, g, N, vung, nV, bl: [p0[0], p0[1], p1[0], p1[1]], luoi: {}, loi: 0, tok: null, canBang: bang.map((_, q) => q),
    dung: o.dung || (() => false), tien: o.tien || (() => {}), tt: o.tt || (() => {})};
}
function ttThang(y, t1, t2) { const out = []; if (t1 <= t2) for (let m = t1; m <= t2; m++) out.push([y, m]); else { for (let m = t1; m <= 12; m++) out.push([y - 1, m]); for (let m = 1; m <= t2; m++) out.push([y, m]); } return out; }
function ttKhuc(y, o, nho) {                             // các khúc thời gian của năm y (mùa t1..t2), mỗi khúc `nho` tháng
  const p2 = n => (n < 10 ? "0" : "") + n, cuoi = (yy, m) => new Date(Date.UTC(yy, m, 0)).getUTCDate(), ms = ttThang(y, o.t1 || 1, o.t2 || 12), out = [];
  for (let i = 0; i < ms.length; i += nho) { const a = ms[i], b = ms[Math.min(ms.length - 1, i + nho - 1)];
    out.push({k: `${y}_${i}`, nhan: `${a[0]}-${p2(a[1])}` + (b !== a ? `…${b[0]}-${p2(b[1])}` : ""), dt: `${a[0]}-${p2(a[1])}-01T00:00:00Z/${b[0]}-${p2(b[1])}-${cuoi(b[0], b[1])}T23:59:59Z`,
      x: (a[0] + (a[1] - 1) / 12 + b[0] + b[1] / 12) / 2, soThang: Math.min(nho, ms.length - i), y}); }
  return out.filter(P => Date.parse(P.dt.split("/")[0]) < Date.now());
}
function ttNgayGiua(x) { const y = Math.floor(x), a = Date.UTC(y, 0, 1), b = Date.UTC(y + 1, 0, 1); return new Date(a + (x - y) * (b - a)).toISOString().slice(0, 10); }
/* mọi lần quan sát của các năm -> cb({y, ngay, t, B: [Float32Array N theo `bang`], sh}); trả số cảnh tìm thấy, đọc, dùng được */
async function ttQuanSat(ng, g, vung, bang, nams, o, cb) {
  const sh = ttSH(ng), nThang = ttThang(2000, o.t1 || 1, o.t2 || 12).length, nho = sh ? 1 : Math.min(3, nThang), X = ttX(ng, g, vung, bang, o), st = {tim: 0, doc: 0, dung: 0};
  const ks = []; nams.forEach(y => ttKhuc(y, o, nho).forEach(P => ks.push(P)));
  for (let k = 0; k < ks.length; k++) {
    const P = ks[k]; if (X.dung()) throw ttDung();
    X.o.toiDa = sh ? 1 : Math.max(2, Math.ceil((o.toiDa || 24) * P.soThang / nThang));
    const KQ = await gsDocKy(P, X, k, ks.length); if (X.dung()) throw ttDung();
    st.tim += KQ.st.tim || 0; st.doc += KQ.st.doc || 0; st.dung += KQ.st.dung || 0;
    for (let d = 0; d < KQ.D; d++) {
      const B = KQ.B.map(a => a.subarray(d * X.N, (d + 1) * X.N)), ngay = sh ? ttNgayGiua(P.x) : ((KQ.ngay && KQ.ngay[d]) || ttNgayGiua(P.x));
      await cb({y: P.y, ngay, t: sh ? P.x : HQC.namTP(ngay), B, sh});
    }
  }
  return st;
}
function ttKhoa(ng, y, g, bang, o) { return [ng, y, o.t1, o.t2, o.may, o.toiDa, g.x0, g.y1, g.res, g.w, g.h, bang.join("+")].join("|"); }
/* ảnh tổng hợp năm (trung vị) của các băng `bang` trên lưới g -> {B: [Float32Array], n: Uint16Array số lần quan sát} */
async function ttNam(ng, y, g, bang, o) {
  const key = ttKhoa(ng, y, g, bang, o); if (TT.cache.has(key)) return TT.cache.get(key);
  const N = g.w * g.h, nb = bang.length, sh = ttSH(ng), X = ttX(ng, g, null, bang, o), ks = ttKhuc(y, o, sh ? 12 : 3), nThang = ttThang(2000, o.t1 || 1, o.t2 || 12).length, phan = [];
  for (let k = 0; k < ks.length; k++) {
    const P = ks[k]; if (X.dung()) throw ttDung();
    X.o.toiDa = sh ? 1 : Math.max(2, Math.ceil((o.toiDa || 24) * P.soThang / nThang));
    const KQ = await gsDocKy(P, X, k, ks.length); if (X.dung()) throw ttDung();
    if (!KQ.D) continue;
    const C = Array.from({length: nb}, () => new Float32Array(N).fill(NaN)), n = new Uint16Array(N), tmp = new Float64Array(KQ.D);
    for (let i = 0; i < N; i++) {
      for (let q = 0; q < nb; q++) { let m = 0; for (let d = 0; d < KQ.D; d++) { const v = KQ.B[q][d * N + i]; if (v === v) tmp[m++] = v; } if (m) { C[q][i] = GSC.gop(tmp, m, "tv"); if (!q) n[i] = m; } }
      if ((i & 16383) === 16383) await gsNghi();
    }
    phan.push({C, n});
  }
  const B = Array.from({length: nb}, () => new Float32Array(N).fill(NaN)), n = new Uint16Array(N), tmp = new Float64Array(Math.max(1, phan.length));
  for (let i = 0; i < N; i++) for (let q = 0; q < nb; q++) { let m = 0; for (const p of phan) { const v = p.C[q][i]; if (v === v) tmp[m++] = v; } if (m) B[q][i] = GSC.gop(tmp, m, "tv"); if (!q) for (const p of phan) n[i] += p.n[i]; }
  const R = {B, n}; TT.cache.set(key, R); while (TT.cache.size > 8) TT.cache.delete(TT.cache.keys().next().value);
  return R;
}
function ttLuoiTho(g, ng) {                              // lưới đọc: thô hơn khi lưới lớn hoặc mịn hơn độ phân giải của nguồn (bội số của lưới g, cùng gốc)
  const k = Math.max(1, Math.ceil(Math.max(g.w, g.h) / 500), Math.floor(((GS_NG[ng] || {}).res || g.res) / g.res));
  if (k === 1) return g; const w = Math.ceil(g.w / k), h = Math.ceil(g.h / k), r = g.res * k;
  return {x0: g.x0, y1: g.y1, res: r, w, h, bb: [g.x0, g.y1 - h * r, g.x0 + w * r, g.y1]};
}
function ttPhong(A, gc, g) {                             // mảng trên lưới thô gc -> lưới g (láng giềng gần nhất)
  if (gc === g) return A; const k = Math.round(gc.res / g.res), o = new Float32Array(g.w * g.h);
  for (let j = 0; j < g.h; j++) { const r = Math.min(gc.h - 1, Math.floor(j / k)) * gc.w; for (let i = 0; i < g.w; i++) o[j * g.w + i] = A[r + Math.min(gc.w - 1, Math.floor(i / k))]; }
  return o;
}
async function ttNamLuoi(ng, y, g, bang, o) {            // ảnh tổng hợp năm trên lưới g bất kỳ (đọc ở lưới thô nếu cần)
  const gc = ttLuoiTho(g, ng), R = await ttNam(ng, y, gc, bang, o);
  return {B: R.B.map(a => ttPhong(a, gc, g)), n: gc === g ? R.n : Uint16Array.from(ttPhong(Float32Array.from(R.n), gc, g)), res: gc.res};
}
/* ô cài đặt chung của ảnh trực tuyến (tháng, mây, số cảnh): một bản mỗi nơi dùng, cùng ghi vào TT.o */
function ttCaiDatHTML() {
  const th = v => Array.from({length: 12}, (_, k) => `<option value="${k + 1}"${v === k + 1 ? " selected" : ""}>${k + 1}</option>`).join("");
  return `<div class="tt-cd sm"><b>${esc(T("Ảnh trực tuyến"))}</b>: ${esc(T("tháng"))} <select data-ttcd="t1">${th(TT.o.t1)}</select>–<select data-ttcd="t2">${th(TT.o.t2)}</select> · ` +
    `${esc(T("mây cảnh ≤"))} <input data-ttcd="may" type="number" min="0" max="100" step="5" value="${TT.o.may}" style="width:52px"> % · ${esc(T("tối đa"))} <input data-ttcd="toiDa" type="number" min="3" max="120" value="${TT.o.toiDa}" style="width:52px"> ${esc(T("cảnh/năm"))}</div>`;
}
document.addEventListener("change", e => {
  const x = e.target.closest && e.target.closest("[data-ttcd]"); if (!x) return; const k = x.dataset.ttcd, v = +x.value;
  if (k === "t1" || k === "t2") TT.o[k] = Math.max(1, Math.min(12, v || 1)); else if (k === "may") TT.o.may = Math.max(0, Math.min(100, isFinite(v) ? v : 50)); else TT.o.toiDa = Math.max(3, Math.min(120, v || 24));
  ttLuu(); TT.cache.clear(); document.querySelectorAll(`[data-ttcd="${k}"]`).forEach(y => { if (y !== x) y.value = String(TT.o[k]); });
});

/* =============================== ① HỒI QUY CHỈ SỐ =============================== */
["hls", "mod09", "mod13", "mod11", "s1", "s3w", "s3l", "s5p"].forEach(ng => { if (GS_NG[ng] && !HQ_NGUON.some(q => q[0] === "tt:" + ng)) HQ_NGUON.push(["tt:" + ng, "tt:" + ng]); });
function hqTTng(nguon) { return /^tt:/.test(nguon || "") ? nguon.slice(3) : null; }
function hqNhanNguon(v) { const ng = hqTTng(v); if (!ng) return T((HQ_NGUON.find(q => q[0] === v) || [0, v])[1]);
  return ttSH(ng) ? T("{s}: trung vị từng tháng (trực tuyến, cần khoá Copernicus)", {s: ttNgan(ng)}) : T("{s}: mọi cảnh quang đãng (trực tuyến)", {s: ttNgan(ng)}); }
const _hqCanh324 = hqCanh; hqCanh = function (ng) { return hqTTng(ng) ? true : _hqCanh324.apply(this, arguments); };
const _hqRes0324 = hqRes0; hqRes0 = function (ng) { const t = hqTTng(ng); return t ? GS_NG[t].res : _hqRes0324.apply(this, arguments); };
const _hqNamDS324 = hqNamDS; hqNamDS = function (nguon) { const t = hqTTng(nguon); if (!t) return _hqNamDS324.apply(this, arguments);
  const a = []; for (let y = GS_NG[t].nam0, nay = new Date().getFullYear(); y <= nay; y++) a.push(y); return a; };
const _hqNguonCo324 = hqNguonCo; hqNguonCo = function (nguon) { return hqTTng(nguon) ? !!GS_NG[hqTTng(nguon)] : _hqNguonCo324.apply(this, arguments); };
const _hqCS324 = hqCS; hqCS = function (id, nguon) { const t = hqTTng(nguon); if (!t) return _hqCS324.apply(this, arguments);
  const c = gsCsBien(id, t); return c ? Object.assign({}, c, {id, ten: c.thuVien ? c.ten : T(c.ten)}) : null; };
function hqCSDS(nguon) {                                 // các chỉ số dùng được với nguồn trực tuyến: của Giám sát trước, rồi thư viện
  const t = hqTTng(nguon), out = [], co = new Set();
  GS_CS.forEach(c => { if (gsCsBien(c.id, t)) { out.push({id: c.id, ten: T(c.ten)}); co.add(c.id); } });
  (typeof csDS === "function" ? csDS() : []).forEach(c => { if (!co.has(c.id) && gsCsBien(c.id, t)) { out.push({id: c.id, ten: c.ten}); co.add(c.id); } });
  return out;
}
const _hqVeCS324 = hqVeCS;
hqVeCS = function () {
  if (!hqTTng(HQ.o.nguon)) return _hqVeCS324.apply(this, arguments);
  const s = hq$("hqCS"), ds = hqCSDS(HQ.o.nguon);
  s.innerHTML = ds.map(c => `<option value="${esc(c.id)}">${esc(c.ten)}</option>`).join("");
  const mac = ["NDVI", "VVDB", "MOD_NDVI", "LSTD", "S3_CHL", "S3_OTCI", "S5P_NO2"].find(id => ds.some(c => c.id === id));
  s.value = ds.some(c => c.id === HQ.o.cs) ? HQ.o.cs : (mac || (ds[0] || {}).id || ""); HQ.o.cs = s.value;
};
const _hqNguonTen324 = hqNguonTen; hqNguonTen = function (K) { return hqTTng(K.o.nguon) ? hqNhanNguon(K.o.nguon) : _hqNguonTen324.apply(this, arguments); };
function hqXTT(X) {                                      // gọi trong hqChay (v319) khi nguồn là nguồn trực tuyến chung
  const ng = hqTTng(X.o.nguon), boN = X.o.boNuoc !== false, bang = ttBangCan(ng, [X.o.cs], boN);
  X.tt = true; X.ttNg = ng; X.bang = bang; X.c = ttBien(X.o.cs, ng, bang); X.cn = null;
  X.nuocF = boN ? ttNuocF(ng, bang) : null; X.coNuoc = !!X.nuocF;
  if (!X.c) throw new Error(T("chỉ số này cần băng mà nguồn ảnh đã chọn không có"));
}
async function hqDocTT(y, X, kNam, soNam) {               // mọi lần quan sát của năm y qua lõi chung -> tổng cộng dồn như hqDocCanh
  const N = X.N, S = HQC.tong(N), W = new Uint16Array(N), c = X.c, buf = new Array(X.bang.length).fill(0), nf = X.nuocF, st = {tim: 0, doc: 0, dung: 0, quan: 0, ds: []};
  hqTT(T("năm {y}: đang tìm ảnh {s}…", {y, s: ttNgan(X.ttNg)}));
  const r = await ttQuanSat(X.ttNg, X.g, X.vung, X.bang, [y], Object.assign({}, X.o, {dung: () => X.tok !== HQ.tok, tien: f => hqTien((kNam + f) / soNam), tt: s => hqTT(T("năm {y}", {y}) + " · " + s)}), async e => {
    const val = new Float32Array(N).fill(NaN); let co = 0;
    for (let i = 0; i < N; i++) {
      if (X.vung && !X.vung[i]) continue; let ok = true;
      for (let q = 0; q < buf.length; q++) buf[q] = e.B[q][i];
      for (const q of c.chi) if (buf[q] !== buf[q]) { ok = false; break; } if (!ok) continue;
      const x = c.f(buf); if (x == null || !isFinite(x)) continue;
      val[i] = x; HQC.them(S, i, e.t - y, x); co++;
      if (nf && nf(buf) === 1 && W[i] < 65535) W[i]++;
    }
    if (co) { st.dung++; st.quan += co; st.ds.push({id: `${X.ttNg}:${e.ngay}`, ngay: e.ngay, ng: X.ttNg, tt: true}); if (X.kho) VBD.khoThem(X.kho, e.ngay, e.t, val); }
    await gsNghi();
  });
  st.tim = r.tim; st.doc = r.doc;
  return nf ? {S, st, W} : {S, st};
}
const _hqDocCanh324 = hqDocCanh;
hqDocCanh = function (y, X, kNam, soNam) { return X.tt ? hqDocTT(y, X, kNam, soNam) : _hqDocCanh324.apply(this, arguments); };
const _hqDiemChay324 = hqDiemChay;
hqDiemChay = async function (ll) {                       // thẻ «Tại điểm» với nguồn trực tuyến chung: đọc lại đúng ô chứa điểm ở độ phân giải của nguồn
  const K = HQ.kq, ng = K && hqTTng(K.o.nguon); if (!ng) return _hqDiemChay324.apply(this, arguments);
  const i = hqDiemPix(K, ll), tt = hq$("hqDiemTT"); hqTab("diem");
  if (i < 0) { tt.textContent = T("điểm nằm ngoài phạm vi kết quả"); return; }
  if (HQ.dau) map.removeLayer(HQ.dau); HQ.dau = L.circleMarker([ll.lat, ll.lng], {radius: 7, color: "#111", weight: 2, fillColor: "#fff", fillOpacity: 0.6, pmIgnore: true, interactive: false}).addTo(map);
  const D = {ll, i, obs: []}, tok = HQ.diemTok = (HQ.diemTok || 0) + 1; HQ.diem = D;
  const r = GS_NG[ng].res, m = CORE.to3857(ll.lng, ll.lat), g1 = {x0: m[0] - r / 2, y1: m[1] + r / 2, res: r, w: 1, h: 1, bb: [m[0] - r / 2, m[1] - r / 2, m[0] + r / 2, m[1] + r / 2]};
  const bang = ttBangCan(ng, [K.cs.id], false), c = ttBien(K.cs.id, ng, bang); if (!c) return;
  tt.textContent = T("đang đọc {s} tại điểm…", {s: ttNgan(ng)});
  try {
    await ttQuanSat(ng, g1, null, bang, K.nam, Object.assign({}, K.o, {dung: () => tok !== HQ.diemTok, tt: s => { if (tok === HQ.diemTok) tt.textContent = s; }}), async e => {
      const buf = bang.map((_, q) => e.B[q][0]); if (c.chi.some(q => buf[q] !== buf[q])) return; const x = c.f(buf); if (x != null && isFinite(x)) D.obs.push({t: e.t, v: x, ngay: e.ngay}); });
  } catch (er) { if (er.dung) return; tt.textContent = T("lỗi: ") + (er.message || er); return; }
  if (tok !== HQ.diemTok) return;
  D.obs.sort((a, b) => a.t - b.t); hqVeDiem();
};
function hqGoiYNguong() {                                // ngưỡng theo phân bố hệ số góc của kỳ đang chọn: 1 và 2 độ lệch chuẩn bền
  const K = HQ.kq, ky = hqKyDang(); if (!K || !ky) { msg(T("tính hồi quy trước rồi mới gợi ý ngưỡng"), "wa", 3000); return; }
  const a = []; for (let i = 0; i < K.N; i += Math.max(1, Math.floor(K.N / 200000))) { const v = ky.R.a[i]; if (v === v && (!K.vung || K.vung[i])) a.push(v); }
  if (a.length < 20) return; a.sort((p, q) => p - q); const md = a[a.length >> 1], d = a.map(v => Math.abs(v - md)).sort((p, q) => p - q);
  let s = 1.4826 * d[d.length >> 1];
  if (!(s > 0)) { const tb = a.reduce((p, q) => p + q, 0) / a.length; s = Math.sqrt(a.reduce((p, q) => p + (q - tb) * (q - tb), 0) / a.length); }   // hơn nửa số điểm ảnh không đổi: MAD = 0, dùng độ lệch chuẩn thường
  if (!(s > 0)) return; const tron = v => +v.toPrecision(2), S = ky.cap ? 1 : 2 / Math.max(2, ky.b - ky.a + 1);
  HQ.o.c1 = tron(s / S); HQ.o.c2 = tron(2 * s / S); HQ.o.ngD = "doi"; hqLuu(); hqHien(); hqPhanCap(K); hqVeHet();
  msg(T("ngưỡng theo phân bố của kỳ {k}: {a} / {b} (1σ / 2σ bền)", {k: hqKyTen(ky), a: HQ.o.c1, b: HQ.o.c2}), "ok", 4000);
}
(function hqTao324() {
  const b = hq$("hqCLA"); if (b && !hq$("hqGoiY")) { b.insertAdjacentHTML("afterend", ` <button id="hqGoiY" type="button"></button>`); hq$("hqGoiY").onclick = hqGoiYNguong; }
  const n = hq$("hqNguon"); if (n) n.addEventListener("change", () => { hqVeCS(); hqHien(); });
})();
const _hqChu324 = hqChu;
hqChu = function () {
  _hqChu324.apply(this, arguments); const s = hq$("hqNguon");
  if (s) [...s.options].forEach(o => { if (hqTTng(o.value)) o.textContent = hqNhanNguon(o.value); });
  const g = hq$("hqGoiY"); if (g) { g.textContent = T("theo phân bố (1σ / 2σ)"); g.title = T("ngưỡng cho chỉ số bất kỳ (dB, °C, mg/m³, µmol/m²…): 1 và 2 độ lệch chuẩn bền của hệ số góc trong kỳ đang chọn"); }
};

/* =============================== ② PHÁT HIỆN THAY ĐỔI, XU HƯỚNG =============================== */
const _qhNguon324 = qhNguon;
qhNguon = function (n) {
  n = n || NGUON_CD || "s2"; const ng = /^tt:/.test(n) ? n.slice(3) : null; if (!ng || !GS_NG[ng]) return _qhNguon324.apply(this, ng ? ["s2"] : arguments);
  const Nn = GS_NG[ng], B = Nn.bang.slice(), nam = [], nay = new Date().getFullYear(); for (let y = Nn.nam0; y <= nay; y++) nam.push(y);
  return {id: n, tt: ng, ten: ttNgan(ng), man: {nam, tt: true}, bang: B, tenBang: B.map(b => (b === "VV" || b === "VH" ? b + " (dB)" : b)), nb: B.length, res: Nn.res, nd: 0, pc: null, emb: [],
          quang: ["B3", "B4", "B8", "B11"].every(b => B.includes(b)),
          cs: c => { if (!c) return null; const r = gsCsBien(c.id, ng); return r ? Object.assign({}, c, {f: r.f, chi: r.chi}) : null; }};
};
const _qhCanAnh324 = qhCanAnh; qhCanAnh = function () { return qhNguon().tt ? T("chưa có ảnh trực tuyến") : _qhCanAnh324.apply(this, arguments); };
const _cdDocS2324 = cdDocS2;
cdDocS2 = async function (g, y) {                        // nguồn trực tuyến: ảnh tổng hợp năm mọi băng (radar đổi sang dB)
  const q = qhNguon(); if (!q.tt) return _cdDocS2324.apply(this, arguments);
  cd$("cdTrang").textContent = T("đang đọc ảnh trực tuyến {s} năm {y}…", {s: q.ten, y});
  const R = await ttNamLuoi(q.tt, y, g, q.bang, Object.assign({}, TT.o, {tt: s => { cd$("cdTrang").textContent = `${q.ten} ${y} · ${s}`; }}));
  return R.B.map((a, k) => { if (q.bang[k] !== "VV" && q.bang[k] !== "VH") return a; const o = new Float32Array(a.length); for (let i = 0; i < a.length; i++) o[i] = a[i] > 0 ? 10 * Math.log10(a[i]) : NaN; return o; });
};
const _cdChiSo324 = cdChiSo;
cdChiSo = function (B) { const q = qhNguon(); if (q.tt && !q.quang) { const N = B[0].length, nan = () => new Float32Array(N).fill(NaN); return {NDVI: nan(), MNDWI: nan(), NDBI: nan(), BSI: nan()}; } return _cdChiSo324.apply(this, arguments); };
const _cdTiepCS324 = cdTiepCS;
cdTiepCS = function (B, c) { const q = qhNguon(); if (!q.tt) return _cdTiepCS324.apply(this, arguments);
  const N = B[0].length, o = new Float32Array(N).fill(NaN), buf = new Array(B.length).fill(0), chi = c.chi || (c.f && c.f.chi) || [];
  for (let i = 0; i < N; i++) { let ok = true; for (const b of chi) { buf[b] = B[b][i]; if (buf[b] !== buf[b]) ok = false; } if (!ok) continue; const x = c.f(buf); if (x != null && isFinite(x)) o[i] = x; }
  return o; };
const _xhDocCS324 = xhDocCS;
xhDocCS = async function (g, y, c) {                     // xu hướng nhiều năm: chỉ số của ảnh tổng hợp năm trực tuyến
  const q = qhNguon(); if (!q.tt) return _xhDocCS324.apply(this, arguments);
  const chi = c.chi || (c.f && c.f.chi) || [], ten = chi.map(k => q.bang[k]), N = g.w * g.h, o = new Float32Array(N).fill(NaN); if (!ten.length) return o;
  const R = await ttNamLuoi(q.tt, y, g, ten, Object.assign({}, TT.o, {tt: s => { cd$("cdTrang").textContent = `${q.ten} ${y} · ${s}`; }})), buf = new Array(q.nb).fill(0);
  for (let i = 0; i < N; i++) { let ok = true; chi.forEach((b, k) => { buf[b] = R.B[k][i]; if (buf[b] !== buf[b]) ok = false; }); if (!ok) continue; const x = c.f(buf); if (x != null && isFinite(x)) o[i] = x; }
  return o;
};
const _cdNguonUI324 = cdNguonUI;
cdNguonUI = function () {                                // ô nguồn ảnh luôn hiện: bộ dữ liệu (nếu có) + mọi nguồn trực tuyến
  _cdNguonUI324.apply(this, arguments); const w = cd$("cdNguonW"), s = cd$("cdNguonAnh"); if (!w || !s) return;
  w.hidden = false;
  const tt = ttDS().map(ng => `<option value="tt:${ng}">${esc(T("{s} (trực tuyến, từ {y})", {s: ttNgan(ng), y: GS_NG[ng].nam0}))}</option>`).join("");
  s.innerHTML = (s.innerHTML.trim() ? `<optgroup label="${esc(T("Bộ dữ liệu sẵn có"))}">${s.innerHTML}</optgroup>` : "") + `<optgroup label="${esc(T("Trực tuyến, mọi vùng"))}">${tt}</optgroup>`;
  if (![...s.options].some(o => o.value === NGUON_CD)) NGUON_CD = s.options.length ? s.options[0].value : "tt:s2";
  s.value = NGUON_CD;
  let cd = cd$("cdTTcd"); if (!cd) { w.insertAdjacentHTML("afterend", `<div id="cdTTcd"></div>`); cd = cd$("cdTTcd"); }
  cd.innerHTML = /^tt:/.test(NGUON_CD) ? ttCaiDatHTML() : "";
  const q = qhNguon(), lb = document.querySelector('#cdP [data-cd="s2"]');
  if (q.tt && lb && lb.parentElement) { const t = [...lb.parentElement.childNodes].find(x => x.nodeType === 3); if (t) t.textContent = " " + T("{s}: các băng", {s: q.ten}); }
};
const _cdMo324 = cdMo; cdMo = async function (on) { const r = await _cdMo324.apply(this, arguments); if (!cd$("cdP").hidden) cdNguonUI(); return r; };

/* =============================== ③ ĐẶC TRƯNG TRỰC TUYẾN: PHÂN LOẠI, CHỌN VÙNG =============================== */
const TT_DT = {s2: ["NDVI", "MNDWI", "NDBI", "BSI"], ls: ["NDVI", "MNDWI", "NDBI", "LST"], hls: ["NDVI", "MNDWI", "NDBI", "BSI"], mod09: ["NDVI", "MNDWI", "NDBI"],
  mod13: ["MOD_NDVI", "MOD_EVI"], mod11: ["LSTD", "LSTN"], s1: ["VVDB", "VHDB", "RVI", "VHVV"], s3w: ["S3_CHL", "S3_TSM", "S3_KD490", "S3_ADG"], s3l: ["S3_OTCI", "S3_FAPAR"],
  s5p: ["S5P_NO2", "S5P_CO", "S5P_CH4", "S5P_SO2", "S5P_O3", "S5P_HCHO", "S5P_AER"]};
const TT_NHOM = {s2: "Trực tuyến: Sentinel-2", ls: "Trực tuyến: Landsat", hls: "Trực tuyến: HLS", mod09: "Trực tuyến: MODIS phản xạ", mod13: "Trực tuyến: MODIS NDVI, EVI",
  mod11: "Trực tuyến: MODIS nhiệt độ bề mặt", s1: "Trực tuyến: Sentinel-1 radar", s3w: "Trực tuyến: Sentinel-3 OLCI nước", s3l: "Trực tuyến: Sentinel-3 OLCI đất", s5p: "Trực tuyến: Sentinel-5P khí quyển"};
ttDS().forEach(ng => { if (TT_NHOM[ng] && !VG_NHOM.some(q => q[0] === "tt_" + ng)) VG_NHOM.push(["tt_" + ng, TT_NHOM[ng]]); });
function ttDTMuc(ng) {                                    // các đặc trưng trực tuyến của một nguồn: băng (trừ radar: dùng dB) + chỉ số chính
  const B = GS_NG[ng].bang, out = [];
  if (ng !== "s1" && !ttSH(ng) && ng !== "mod13" && ng !== "mod11") B.forEach(b => out.push({nhom: "tt_" + ng, id: `tt:${ng}:${b}`, ten: b}));
  (TT_DT[ng] || []).forEach(id => { const c = gsCsBien(id, ng); if (c) out.push({nhom: "tt_" + ng, id: `tt:${ng}:cs:${id}`, ten: T(c.ten)}); });
  return out;
}
const _vgNguonDT324 = vgNguonDT;
vgNguonDT = function () { const out = _vgNguonDT324.apply(this, arguments); ttDS().forEach(ng => { if (TT_NHOM[ng]) ttDTMuc(ng).forEach(d => out.push(d)); }); return out; };
const _vgCoNam324 = vgCoNam;
vgCoNam = function (id, y) { if (!/^tt:/.test(id)) return _vgCoNam324.apply(this, arguments); const ng = id.split(":")[1]; return !!GS_NG[ng] && y >= GS_NG[ng].nam0 && y <= new Date().getFullYear(); };
function ttBao(s) { ["plTT", "vgTrangTT"].forEach(id => { const e = document.getElementById(id); if (e && !e.closest("[hidden]")) e.textContent = s; }); if (typeof vgTrang === "function" && typeof VG !== "undefined" && VG.mode) { try { vgTrang(s); } catch (e) { /* không cần */ } } }
const _vgDoc324 = vgDoc;
vgDoc = async function (g, y, ids, sc, o) {              // đặc trưng trực tuyến ghép sau các đặc trưng của bộ dữ liệu
  const tt = ids.filter(id => /^tt:/.test(id)); if (!tt.length) return _vgDoc324.apply(this, arguments);
  const D = await _vgDoc324.call(this, g, y, ids.filter(id => !/^tt:/.test(id)), sc, o); sc = D.sc || sc || {};
  const N = g.w * g.h, theoNg = {};
  tt.forEach(id => { const p = id.split(":"), ng = p[1]; (theoNg[ng] = theoNg[ng] || []).push(p[2] === "cs" ? p[3] : p[2]); });
  const u8 = (v, lo, hi) => { const a = new Uint8Array(N), d = hi - lo || 1; for (let i = 0; i < N; i++) { const x = v[i]; a[i] = x == null || !isFinite(x) ? 0 : 1 + Math.round(254 * Math.max(0, Math.min(1, (x - lo) / d))); } return {data: a, n: 1}; };
  const pv = (v, key) => { let r = sc[key]; if (!r) { const st = Math.max(1, Math.floor(N / 200000)), a = []; for (let i = 0; i < N; i += st) if (isFinite(v[i])) a.push(v[i]);
    r = [CORE.phanVi(a, 0.02), CORE.phanVi(a, 0.98)]; if (r[0] == null || !(r[1] > r[0])) r = [r[0] || 0, (r[0] || 0) + 1]; sc[key] = r; } return r; };
  const R = {};
  for (const ng of Object.keys(theoNg)) {
    if (!GS_NG[ng]) throw new Error(T("không có nguồn {s}", {s: ng}));
    const bang = ttBangCan(ng, theoNg[ng], false); ttBao(T("đang đọc ảnh trực tuyến {s} năm {y}…", {s: ttNgan(ng), y}));
    R[ng] = {bang, K: await ttNamLuoi(ng, y, g, bang, Object.assign({}, TT.o, {tt: s => ttBao(`${ttNgan(ng)} ${y} · ${s}`)}))};
  }
  for (const id of tt) {
    const p = id.split(":"), ng = p[1], {bang, K} = R[ng];
    if (p[2] === "cs") { const c = ttBien(p[3], ng, bang), v = new Float32Array(N).fill(NaN), buf = new Array(bang.length).fill(0);
      if (c) for (let i = 0; i < N; i++) { let ok = true; for (const q of c.chi) { buf[q] = K.B[q][i]; if (buf[q] !== buf[q]) ok = false; } if (!ok) continue; const x = c.f(buf); if (x != null && isFinite(x)) v[i] = x; }
      const d = gsCsDinh(p[3]) || {}, r = d.lo != null && d.hi != null ? [d.lo, d.hi] : pv(v, id); D.lst.push(u8(v, r[0], r[1])); }
    else { const v = K.B[bang.indexOf(p[2])], r = /^B\d/.test(p[2]) ? [0, 0.4] : pv(v, id); D.lst.push(u8(v, r[0], r[1])); }
  }
  return D;
};
(function ttCaiDatDT() {                                 // ô cài đặt ảnh trực tuyến ở danh sách đặc trưng của Chọn vùng và Phân loại
  ["vgDT", "plDT"].forEach(id => { const b = document.getElementById(id); if (b && !b.previousElementSibling?.classList?.contains("tt-cdw")) b.insertAdjacentHTML("beforebegin", `<div class="tt-cdw"></div>`); });
  const ve = () => document.querySelectorAll(".tt-cdw").forEach(e => { e.innerHTML = ttCaiDatHTML(); });
  ve(); document.addEventListener("ttVe", ve);
})();

/* =============================== ④ LỚP PHỦ TOÀN CẦU TRỰC TUYẾN =============================== */
const TT_WC_CHUNG = {10: 2, 20: 4, 30: 4, 40: 3, 50: 6, 60: 7, 70: 7, 80: 1, 90: 5, 95: 2, 100: 4};
const TT_IO_CHUNG = {1: 1, 2: 2, 4: 5, 5: 3, 7: 6, 8: 7, 9: 7, 11: 4};
function ttLop(bang, chung) { const out = {}; Object.keys(bang).forEach(k => { const c = chung[k] || 0; out[+k] = {ten: bang[k][1], mau: bang[k][0], chung: c, n3: typeof CHUNG_N3 !== "undefined" && c ? CHUNG_N3[c] || 0 : 0}; }); return out; }
const TT_PA = [{id: "tt:wc", coll: "esa-worldcover", tai: "map", nam: [2020, 2021], ten: "ESA WorldCover 10 m (trực tuyến, mọi vùng)", lop: () => ttLop(GS_WC, TT_WC_CHUNG), loc: (it, y) => String(it.id).includes("_" + y + "_")},
               {id: "tt:io", coll: "io-lulc-annual-v02", tai: "data", nam: [2017, 2018, 2019, 2020, 2021, 2022, 2023], ten: "Esri LULC 10 m hằng năm (trực tuyến, mọi vùng)", lop: () => ttLop(GS_IO, TT_IO_CHUNG), loc: (it, y) => String(it.id).endsWith("-" + y)}];
const _paDS324 = paDS;
paDS = function () { const ds = _paDS324.apply(this, arguments);
  return ds.concat(TT_PA.map(p => ({id: p.id, nguon: "tt", ten: T(p.ten), nam: p.nam.slice(), lop: p.lop(), tt: p}))); };
const _paDoc324 = paDoc;
paDoc = async function (pa, g, y) {
  if (!pa || !pa.tt) return _paDoc324.apply(this, arguments);
  const P = pa.tt; if (!P.nam.includes(y)) return null;
  const key = ["pa", P.id, y, g.x0, g.y1, g.res, g.w, g.h].join("|"); if (TT.cache.has(key)) return TT.cache.get(key);
  const gc = ttLuoiTho(g, "s2"), p0 = CORE.m2ll(gc.bb[0], gc.bb[1]), p1 = CORE.m2ll(gc.bb[2], gc.bb[3]);
  const its = (await gsTimPC([P.coll], [p0[0], p0[1], p1[0], p1[1]], null, null, 400)).filter(it => P.loc(it, y)); if (!its.length) return null;
  const X = {N: gc.w * gc.h, g: gc, vung: null, luoi: {}, dung: () => false};
  const a = await gsDocTinh(its, P.tai, X, v => (v > 0 && v < 250 ? v : NaN)), out = new Uint8Array(g.w * g.h), b = ttPhong(a, gc, g);
  for (let i = 0; i < out.length; i++) out[i] = b[i] === b[i] ? b[i] : 0;
  TT.cache.set(key, out); while (TT.cache.size > 8) TT.cache.delete(TT.cache.keys().next().value);
  return out;
};
const _setLang324 = setLang;
setLang = function (l) { _setLang324(l); document.dispatchEvent(new Event("ttVe")); if (typeof cd$ === "function" && cd$("cdP") && !cd$("cdP").hidden) cdNguonUI(); };
