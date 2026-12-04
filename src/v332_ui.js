/* =============================== BẢN 3.32: ĐÁNH GIÁ ĐÁNG TIN CẬY, TỪ – SANG, LẤY MẪU THÔNG MINH =============================== */
/* Theo đề xuất rút từ sách (nghien_cuu_331), nhóm 1:
   ① «Thay đổi cổ điển»: đánh giá độ chính xác bản đồ thay đổi và diện tích hiệu chỉnh theo Olofsson (lấy mẫu phân tầng, giải đoán mù trên
     ảnh trước – sau, ma trận sai số theo diện tích, khoảng tin cậy 95 %); ma trận từ – sang trong mặt nạ thay đổi (lớp theo luật chỉ số trên
     chính hai ảnh, hoặc một phương án lớp phủ hai năm); lọc nhiễu hạt Lee/Frost cho radar; ngưỡng Kittler – Illingworth theo ô và hỗn hợp
     hai Gauss (EM); kiểm tra lệch đăng ký giữa hai ảnh bằng tương quan pha.
   ② «Phân loại»: kiểm định chéo theo khối không gian đặt cạnh kiểm định ngẫu nhiên; bản đồ độ bất định; lấy mẫu chủ động (điểm bất định
     nhất, cách nhau tối thiểu, trộn một phần ngẫu nhiên) thành bộ điểm cần gán. Lõi: dg_core.js (DG), cd_core.js (CDC). */

/* =============================== ① THAY ĐỔI CỔ ĐIỂN =============================== */
CDC_NG.splice(CDC_NG.findIndex(q => q[0] === "ki") + 1, 0, ["kiO", "Kittler – Illingworth theo ô"]);
CDC_NG.splice(CDC_NG.findIndex(q => q[0] === "otsu") + 1, 0, ["em", "hỗn hợp hai Gauss (EM)"]);
Object.assign(CDU.o, Object.assign({loc: "", locR: 2, oCanh: 64, dgDoi: 50, dgOn: 100, dgKc: 2, tsNg: "luat"}, ls("laymau_hp_cdc_v1") || {}));
const _cdcNguongO332 = cdcNguongO;
cdcNguongO = function (o) { return Object.assign(_cdcNguongO332(o), {o: Math.max(16, +o.oCanh || 64)}); };
function cdcCoRadar(ng) { return GS_NG[ng] ? GS_NG[ng].bang.some(cdcLaRadar) : false; }
function cdcDuId(D) { if (!D.__id) D.__id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6); return D.__id; }
function cdcKhoaKQ(R, D) { return R && D ? [cdcDuId(D), R.phep, R.ids.join("+"), R.th.cach, cdcSo(R.th.lo, 5), cdcSo(R.th.hi, 5), CDU.o.mo, CDU.o.dong, CDU.o.minHa, CDU.o.loc, CDU.o.locR, CDU.o.chuanHoa].join("|") : ""; }

/* ---------- lọc nhiễu hạt radar (ảnh đã đọc, theo cách lọc đang chọn) ---------- */
function cdcLocM(D, k) {
  const o = CDU.o, M = D && D.M[k]; if (!M || !o.loc) return M;
  const B = GS_NG[D.ng].bang, rad = B.map((b, q) => (cdcLaRadar(b) ? q : -1)).filter(q => q >= 0); if (!rad.length) return M;
  const key = o.loc + "|" + o.locR; D.__loc = D.__loc || {}; const c = D.__loc[k]; if (c && c.key === key) return c.M;
  const f = o.loc === "frost" ? CDC.frost : CDC.lee, r = Math.max(1, +o.locR || 2), M2 = Object.assign({}, M, {B: M.B.map((a, q) => (rad.includes(q) ? f(a, D.g.w, D.g.h, {r}) : a))});
  D.__loc[k] = {key, M: M2}; return M2;
}
function cdcHTMLThem(o, ng) {
  if (!cdcCoRadar(ng)) return "";
  const op = (v, ds) => ds.map(([k, t]) => `<option value="${esc(k)}"${String(v) === String(k) ? " selected" : ""}>${esc(t)}</option>`).join("");
  return `<span>${esc(T("Lọc nhiễu hạt"))}</span><span><select id="cdcLoc">${op(o.loc, [["", T("không lọc")], ["lee", "Lee"], ["frost", "Frost"]])}</select>
    ${esc(T("cửa sổ"))} <select id="cdcLocR">${op(o.locR, [[1, "3 × 3"], [2, "5 × 5"], [3, "7 × 7"]])}</select> <span class="mu sm">${esc(T("chỉ các băng radar, trên cường độ tuyến tính (ENL 4,4)"))}</span></span>`;
}
function cdcDocOThem(o, v, so) {
  if (cdc$("cdcLoc")) o.loc = v("cdcLoc"); if (cdc$("cdcLocR")) o.locR = so("cdcLocR", o.locR); if (cdc$("cdcOCanh")) o.oCanh = so("cdcOCanh", o.oCanh);
}

/* ---------- phần kết quả thêm: ô theo ngưỡng, lệch đăng ký, từ – sang, đánh giá ---------- */
function cdcKQThem(R, D) {
  const nO = R.th.nO ? `<div class="sm">${esc(T("K–I theo ô {o} × {o} điểm ảnh: {a} ô dùng cho phía giảm, {b} ô cho phía tăng (dưới 3 ô thì dùng ngưỡng toàn cảnh).", {o: R.th.o || CDU.o.oCanh, a: R.th.nO[0], b: R.th.nO[1]}))}</div>` : "";
  const loc = CDU.o.loc && cdcCoRadar(D.ng) ? `<div class="sm">${esc(T("Đã lọc nhiễu hạt {f} {r} × {r} trên các băng radar trước khi tính.", {f: CDU.o.loc === "frost" ? "Frost" : "Lee", r: 2 * (+CDU.o.locR || 2) + 1}))}</div>` : "";
  return `${nO}${loc}<div class="cdc-muc" data-cdcrieng id="cdcLechK">${lechHTML()}</div><div class="cdc-muc" data-cdcrieng id="cdcTsK">${tsHTML()}</div><div class="cdc-muc" data-cdcrieng id="cdcDgK">${dgHTML()}</div>`;
}
function cdcGanThem() { lechGan(); tsGan(); dgGan(); dgVeAnh(); dgLopVe(); }

/* ---------- lệch đăng ký ---------- */
function lechBang(ng) { const B = GS_NG[ng].bang; return ["B8", "B4", "B3", "VV", "VH"].find(b => B.includes(b)) || B[0]; }
function lechHTML() {
  const D = CDU.du, r = CDU.lech && D && CDU.lech.id === cdcDuId(D) ? CDU.lech : null;
  let kq = "";
  if (r && !r.r) kq = `<span class="mu sm">${esc(T("Khung ảnh quá nhỏ hoặc thiếu số liệu ở giữa khung: không đo được."))}</span>`;
  else if (r) { const m = Math.max(Math.abs(r.r.dx), Math.abs(r.r.dy)), mm = v => (v * D.g.res * D.k).toFixed(1);
    kq = `<span class="sm${m >= 0.5 ? " cdc-canh" : ""}">${esc(T("Băng {b}, khung giữa {n} × {n} điểm ảnh: ảnh sau lệch {x} điểm ảnh theo chiều ngang ({mx} m), {y} theo chiều dọc ({my} m); độ cao đỉnh tương quan {d}.", {b: r.b, n: r.r.n, x: cdcSo(r.r.dx, 2), mx: mm(r.r.dx), y: cdcSo(r.r.dy, 2), my: mm(r.r.dy), d: cdcSo(r.r.dinh, 2)}))}
      ${esc(m < 0.5 ? T("Trong giới hạn nửa điểm ảnh: lệch đăng ký không đáng kể.") : T("Lệch từ nửa điểm ảnh trở lên: ranh giới tương phản (bờ ao, mép đường, mái nhà) sẽ thành dải thay đổi giả; nên đóng – mở hình thái, tăng diện tích tối thiểu, hoặc chọn cặp ảnh khác."))}${r.r.dinh < 0.1 ? " " + esc(T("Đỉnh tương quan thấp: hai ảnh khác nhau nhiều (mây, mùa, thay đổi lớn), kết quả đo kém tin cậy.")) : ""}</span>`; }
  return `<b>${esc(T("Lệch đăng ký giữa hai ảnh"))}</b> <button type="button" id="lechB">${esc(T("Kiểm tra"))}</button> ${kq}`;
}
function lechGan() { const b = cdc$("lechB"); if (b) b.onclick = () => { const D = CDU.du; if (!D || !D.M[0] || !D.M[1]) return; const bd = lechBang(D.ng);
  const a = cdcMang(D.M[0], D.ng, bd, true), c = cdcMang(D.M[1], D.ng, bd, true); CDU.lech = {id: cdcDuId(D), b: bd, r: CDC.lechDK(a, c, D.g.w, D.g.h)};
  const e = cdc$("cdcLechK"); if (e) { e.innerHTML = lechHTML(); lechGan(); } }; }

/* ---------- từ – sang trong mặt nạ ---------- */
function tsNguonDS(ng) {
  const out = []; const D = cdcBienDS(ng).map(x => x[0]); if (D.includes("NDVI")) out.push(["luat", T("luật chỉ số trên chính hai ảnh (nước, thực vật dày, thưa, xây dựng – đất trống)"), null]);
  (typeof paDS === "function" ? paDS() : []).forEach(p => { if (p && p.nam && p.nam.length >= 2) out.push([p.id, p.ten, p]); });
  return out;
}
function tsHTML() {
  const D = CDU.du, R = CDU.kq; if (!D || !R) return "";
  const o = CDU.o, ds = tsNguonDS(D.ng), op = (v, a) => a.map(([k, t]) => `<option value="${esc(k)}"${String(v) === String(k) ? " selected" : ""}>${esc(t)}</option>`).join("");
  if (!ds.length) return `<b>${esc(T("Từ – sang trong mặt nạ thay đổi"))}</b> <span class="mu sm">${esc(T("Nguồn này không có NDVI và chưa có phương án lớp phủ nhiều năm."))}</span>`;
  const ng = ds.some(q => q[0] === o.tsNg) ? o.tsNg : ds[0][0], pa = (ds.find(q => q[0] === ng) || [])[2], nam = pa ? pa.nam.map(y => [y, String(y)]) : [];
  const y1 = pa && pa.nam.includes(+o.tsY1) ? +o.tsY1 : pa ? pa.nam[0] : "", y2 = pa && pa.nam.includes(+o.tsY2) ? +o.tsY2 : pa ? pa.nam[pa.nam.length - 1] : "";
  const K = CDU.ts && CDU.ts.khoa === cdcKhoaKQ(R, D) + "|" + [ng, y1, y2].join("|") ? CDU.ts : null;
  return `<b>${esc(T("Từ – sang trong mặt nạ thay đổi"))}</b> <span class="mu sm">${esc(T("mặt nạ cho biết chỗ nào đổi, lớp phủ hai ngày cho biết đổi từ gì sang gì"))}</span>
    <div class="row" style="flex-wrap:wrap;gap:4px"><select id="tsNg" style="max-width:300px">${op(ng, ds.map(q => [q[0], q[1]]))}</select>${pa ? `<select id="tsY1">${op(y1, nam)}</select> → <select id="tsY2">${op(y2, nam)}</select>` : ""}
      <button type="button" id="tsB">${esc(T("Tính từ – sang"))}</button><span class="mu sm" id="tsTT"></span></div>${K ? tsBang(K) : ""}`;
}
function tsBang(K) {
  const ha = x => cdcSo(x * K.pxHa, 2), biet = M => { let t = 0, c = 0; for (let i = 1; i < M.length; i++) for (let j = 1; j < M.length; j++) { t += M[i][j]; if (i === j) c += M[i][j]; } return {t, c, d: t - c}; };
  const T1 = biet(K.trong), T0 = biet(K.ngoai), sw = m => `<i class="cdc-sw" style="background:${m}"></i>`;
  const hang = K.lop.map((l, i) => `<tr><th>${sw(l.mau)}${esc(l.ten)}</th>${K.lop.map((_, j) => `<td class="so${i === j ? " ts-cheo" : ""}">${K.trong[i + 1][j + 1] ? ha(K.trong[i + 1][j + 1]) : ""}</td>`).join("")}<td class="so"><b>${ha(K.trong[i + 1].slice(1).reduce((a, b) => a + b, 0))}</b></td></tr>`).join("");
  return `<table class="cdc-tb"><tr><th>${esc(T("từ → sang (ha)"))}</th>${K.lop.map(l => `<th class="so">${sw(l.mau)}${esc(l.ten)}</th>`).join("")}<th class="so">${esc(T("tổng"))}</th></tr>${hang}</table>
    <div class="sm">${esc(T("Trong mặt nạ: {a} ha đổi lớp, {b} ha giữ nguyên lớp (biến đổi trong lớp, như đô thị dày thêm, cây trồng khác vụ).", {a: ha(T1.d), b: ha(T1.c)}))}
      ${esc(T("Ngoài mặt nạ: {c} ha đổi lớp theo lớp phủ hai ngày; nếu chỉ so hai bản đồ lớp phủ (so sánh sau phân loại) thì phần này cũng thành «thay đổi», phần lớn là sai số phân loại hoặc thay đổi dưới ngưỡng.", {c: ha(T0.d)}))}</div>
    <button type="button" id="tsCSV">${esc(T("CSV từ – sang"))}</button>`;
}
async function tsTinh() {
  const D = CDU.du, R = CDU.kq, o = CDU.o; if (!D || !R) return; const tt = cdc$("tsTT");
  o.tsNg = cdc$("tsNg") ? cdc$("tsNg").value : o.tsNg; if (cdc$("tsY1")) { o.tsY1 = +cdc$("tsY1").value; o.tsY2 = +cdc$("tsY2").value; } cdcLuu();
  const ds = tsNguonDS(D.ng), q = ds.find(x => x[0] === o.tsNg) || ds[0]; if (!q) return; let c1, c2, lop;
  try {
    if (q[0] === "luat") {
      const nw = ["MNDWI", "NDWI"].find(id => cdcBienDS(D.ng).some(x => x[0] === id)), M0 = cdcLocM(D, 0), M1 = cdcLocM(D, 1);
      c1 = CDC.lopLuat(cdcMang(M0, D.ng, "NDVI"), nw ? cdcMang(M0, D.ng, nw) : null); c2 = CDC.lopLuat(cdcMang(M1, D.ng, "NDVI"), nw ? cdcMang(M1, D.ng, nw) : null);
      lop = CDC.LOP_LUAT.map(([v, ten, m]) => ({v, ten: T(ten), mau: cdcRgb(m)}));
    } else {
      const pa = q[2], y1 = pa.nam.includes(+o.tsY1) ? +o.tsY1 : pa.nam[0], y2 = pa.nam.includes(+o.tsY2) ? +o.tsY2 : pa.nam[pa.nam.length - 1];
      if (tt) tt.textContent = T("đang đọc lớp phủ…");
      const a = await paDoc(pa, D.g, y1), b = await paDoc(pa, D.g, y2); if (!a || !b) throw new Error(T("không đọc được lớp phủ của hai năm đã chọn"));
      const ma = [...new Set([...a, ...b])].filter(x => x > 0).sort((x, y) => x - y), idx = new Map(ma.map((c, k) => [c, k + 1]));
      c1 = Uint8Array.from(a, x => idx.get(x) || 0); c2 = Uint8Array.from(b, x => idx.get(x) || 0);
      lop = ma.map(c => ({v: c, ten: (pa.lop[c] && pa.lop[c].ten) || String(c), mau: (pa.lop[c] && pa.lop[c].mau) || "#999"}));
    }
    const M = CDC.tuSang(c1, c2, R.L, lop.length), y = cdc$("tsY1") ? [+o.tsY1, +o.tsY2] : ["", ""];
    CDU.ts = Object.assign(M, {khoa: cdcKhoaKQ(R, D) + "|" + [q[0], y[0], y[1]].join("|"), lop, pxHa: R.pxHa, nguon: q[1]});
    const e = cdc$("cdcTsK"); if (e) { e.innerHTML = tsHTML(); tsGan(); }
  } catch (e) { if (tt) tt.textContent = T("lỗi: {e}", {e: e.message || String(e)}); }
}
function tsGan() {
  const b = cdc$("tsB"); if (b) b.onclick = tsTinh;
  ["tsNg", "tsY1", "tsY2"].forEach(id => { const e = cdc$(id); if (e) e.onchange = () => { CDU.o.tsNg = cdc$("tsNg").value; if (cdc$("tsY1")) { CDU.o.tsY1 = +cdc$("tsY1").value; CDU.o.tsY2 = +cdc$("tsY2").value; } cdcLuu(); const k = cdc$("cdcTsK"); if (k) { k.innerHTML = tsHTML(); tsGan(); } }; });
  const c = cdc$("tsCSV"); if (c) c.onclick = () => { const K = CDU.ts; if (!K) return; const rows = [];
    K.lop.forEach((a, i) => K.lop.forEach((b, j) => { const t = K.trong[i + 1][j + 1], n = K.ngoai[i + 1][j + 1]; if (t || n) rows.push({tu: a.ten, sang: b.ten, ha_trong_mat_na: +(t * K.pxHa).toFixed(4), ha_ngoai_mat_na: +(n * K.pxHa).toFixed(4)}); }));
    download(cdcTen("tu_sang") + ".csv", "﻿" + CORE.toCSV(rows, ["tu", "sang", "ha_trong_mat_na", "ha_ngoai_mat_na"]), "text/csv"); };
}

/* ---------- đánh giá độ chính xác (Olofsson) ---------- */
function dgLop(R) { return R.kieu === "hai" ? {lop: [0, 1, 2], ten: [T("không đổi"), T("giảm"), T("tăng")]} : {lop: [0, 1], ten: [T("không đổi"), T("thay đổi")]}; }
function dgGoiY(R, D) {                                   // cỡ mẫu gợi ý (Olofsson 2014, công thức 13) với UA giả định
  const {lop} = dgLop(R), NI = lop.map(c => (c === 0 ? R.dem.tat[0] : R.kieu === "hai" ? R.dem.tat[c] : R.dem.tong.doi)), t = NI.reduce((s, x) => s + x, 0) || 1;
  return DG.coMau(NI.map(x => x / t), lop.map(c => (c ? 0.7 : 0.95)), 0.01);
}
function dgHTML() {
  const D = CDU.du, R = CDU.kq, o = CDU.o; if (!D || !R) return "";
  const G = CDU.dg && CDU.dg.duId === cdcDuId(D) ? CDU.dg : null;
  const dau = `<b>${esc(T("Đánh giá độ chính xác và diện tích (Olofsson)"))}</b> <span class="mu sm">${esc(T("lấy mẫu phân tầng theo lớp bản đồ, giải đoán trên ảnh trước – sau, diện tích hiệu chỉnh kèm khoảng tin cậy 95 %"))}</span>`;
  if (!G) return `${dau}<div class="row" style="flex-wrap:wrap;gap:4px">${esc(T("mỗi lớp thay đổi"))} <input id="dgDoi" type="number" min="5" max="500" value="${o.dgDoi}" style="width:56px">
      ${esc(T("lớp không đổi"))} <input id="dgOn" type="number" min="5" max="2000" value="${o.dgOn}" style="width:60px"> ${esc(T("điểm, cách nhau ≥"))} <input id="dgKc" type="number" min="0" max="50" value="${o.dgKc}" style="width:44px"> ${esc(T("điểm ảnh"))}
      <button type="button" id="dgTaoB">${esc(T("Tạo điểm kiểm tra"))}</button> <label class="sm">${esc(T("hoặc nhập CSV đã gán"))} <input type="file" id="dgNhap" accept=".csv,text/csv" style="max-width:180px"></label></div>
    <div class="mu sm">${esc(T("Gợi ý: với độ chính xác người dùng giả định 0,7 (lớp thay đổi), 0,95 (không đổi) và sai số chuẩn của độ chính xác toàn bộ 0,01 thì cần khoảng {n} điểm; nên có ít nhất 50 điểm mỗi lớp thay đổi.", {n: dgGoiY(R, D)}))}</div>`;
  const nG = G.mau.filter(m => m.tc != null).length, m = G.mau[G.k], cu = G.khoa !== cdcKhoaKQ(R, D);
  const nut = G.lop.map((c, k) => `<button type="button" data-dgtc="${c}">${k}: ${esc(G.ten[k])}</button>`).join("");
  return `${dau}
    ${cu ? `<div class="cdc-canh sm">${esc(T("Bộ điểm này thuộc bản đồ lúc tạo ({m}); bản đồ đang hiện đã khác. Kết quả dưới đây đánh giá bản đồ lúc tạo.", {m: G.moTa}))}</div>` : ""}
    <div class="sm">${esc(T("{n} điểm, đã giải đoán {g}.", {n: G.mau.length, g: nG}))} ${esc(T("Điểm {k} / {n}", {k: G.k + 1, n: G.mau.length}))}: ${m ? `${m.lat.toFixed(6)}, ${m.lon.toFixed(6)}` : ""}
      ${m && m.tc != null ? `· <b>${esc(m.tc < 0 ? T("không rõ") : G.ten[G.lop.indexOf(m.tc)])}</b>` : ""} ${G.hien && m ? `· ${esc(T("lớp bản đồ"))}: ${esc(G.ten[G.lop.indexOf(m.tang)])}` : ""}</div>
    <div class="dg-anh"><figure><canvas id="dgCv0" width="164" height="164"></canvas><figcaption>${esc(T("trước"))} · ${esc(cdcNhanMoc(G.nhan[0]))}</figcaption></figure>
      <figure><canvas id="dgCv1" width="164" height="164"></canvas><figcaption>${esc(T("sau"))} · ${esc(cdcNhanMoc(G.nhan[1]))}</figcaption></figure></div>
    <div class="row" style="flex-wrap:wrap;gap:4px">${nut}<button type="button" data-dgtc="-1">${esc(T("không rõ"))}</button>
      <button type="button" id="dgLui" title="←">◀</button><button type="button" id="dgToi" title="→">▶</button><button type="button" id="dgDen">${esc(T("đến điểm"))}</button>
      <label class="sm"><input type="checkbox" id="dgHien"${G.hien ? " checked" : ""}> ${esc(T("hiện lớp bản đồ"))}</label></div>
    <div class="mu sm">${esc(T("Giải đoán mù: nên để tắt «hiện lớp bản đồ» để khỏi bị lớp bản đồ dẫn dắt. Phím tắt: số thứ tự lớp, ← →. Ô ảnh: 41 × 41 điểm ảnh quanh điểm; có thể bấm «đến điểm» để xem ảnh nền độ phân giải cao."))}</div>
    ${dgKQHTML(G)}
    <div class="row" style="flex-wrap:wrap;gap:4px"><button type="button" id="dgCSV">${esc(T("CSV điểm"))}</button><button type="button" id="dgCSVKQ">${esc(T("CSV kết quả"))}</button>
      <label class="sm">${esc(T("nhập CSV đã gán"))} <input type="file" id="dgNhap" accept=".csv,text/csv" style="max-width:170px"></label><button type="button" id="dgXoa">${esc(T("Xoá bộ điểm"))}</button></div>`;
}
function dgTinhKQ(G) { return DG.olofsson(G.lop, G.NI, G.mau.filter(m => m.tc != null && m.tc >= 0), G.A); }
function dgKQHTML(G) {
  const O = dgTinhKQ(G); if (!O.nMau) return "";
  const p = x => (x == null || !isFinite(x) ? "−" : (100 * x).toFixed(1)), ha = x => (x == null || !isFinite(x) ? "−" : cdcSo(x, 1)), it = O.ni.some(n => n < 2);
  const mt = `<table class="cdc-tb"><tr><th>${esc(T("bản đồ → tham chiếu"))}</th>${G.ten.map(t => `<th class="so">${esc(t)}</th>`).join("")}<th class="so">${esc(T("tổng"))}</th></tr>
    ${O.n.map((r, i) => `<tr><th>${esc(G.ten[i])}</th>${Array.from(r).map((v, j) => `<td class="so${i === j ? " ts-cheo" : ""}">${v}</td>`).join("")}<td class="so">${O.ni[i]}</td></tr>`).join("")}</table>`;
  const kq = `<table class="cdc-tb"><tr><th>${esc(T("lớp"))}</th><th class="so">${esc(T("ha theo bản đồ"))}</th><th class="so">${esc(T("ha ước lượng ± 95 %"))}</th><th class="so">${esc(T("độ chính xác người dùng %"))}</th><th class="so">${esc(T("độ chính xác người sản xuất %"))}</th></tr>
    ${G.lop.map((_, k) => `<tr><td>${esc(G.ten[k])}</td><td class="so">${ha(O.dtBD[k])}</td><td class="so">${ha(O.dt[k])} ± ${ha(O.dtCI[k])}</td><td class="so">${p(O.ua[k])} ± ${p(O.uaCI[k])}</td><td class="so">${p(O.pa[k])} ± ${p(O.paCI[k])}</td></tr>`).join("")}
    <tr><td colspan="3"><b>${esc(T("Độ chính xác toàn bộ"))}</b></td><td class="so" colspan="2"><b>${p(O.oa)} ± ${p(O.oaCI)} %</b></td></tr></table>`;
  return `${mt}${kq}<div class="mu sm">${esc(T("Ước lượng theo tỉ lệ diện tích: p̂ᵢⱼ = Wᵢ·nᵢⱼ / nᵢ., diện tích lớp j = A·Σᵢ p̂ᵢⱼ (Olofsson và cộng sự, 2014). Báo cáo diện tích ước lượng kèm khoảng tin cậy thay cho diện tích đếm điểm ảnh của bản đồ."))}${it ? " " + esc(T("Có lớp chưa đủ 2 điểm đã giải đoán: sai số chuẩn chưa tính được.")) : ""}</div>`;
}
function dgTao() {
  const D = CDU.du, R = CDU.kq, o = CDU.o; if (!D || !R) return;
  o.dgDoi = Math.max(5, +(cdc$("dgDoi") || {}).value || o.dgDoi); o.dgOn = Math.max(5, +(cdc$("dgOn") || {}).value || o.dgOn); o.dgKc = Math.max(0, +(cdc$("dgKc") || {}).value || 0); cdcLuu();
  const {lop, ten} = dgLop(R), g = D.g, N = R.L.length, Ls = new Uint8Array(N);
  for (let i = 0; i < N; i++) { const c = R.L[i]; Ls[i] = c === 255 || (D.mat && !D.mat[i]) ? 255 : R.kieu === "hai" ? c : c ? 1 : 0; }
  const NI = lop.map(c => { let n = 0; for (let i = 0; i < N; i++) if (Ls[i] === c) n++; return n; }), nI = {}; lop.forEach((c, k) => { nI[c] = Math.min(NI[k], c ? o.dgDoi : o.dgOn); });
  const hat = (Date.now() & 0xffffff) || 1, r = DG.rng(hat), mau = DG.layMau(Ls, g.w, g.h, nI, hat, o.dgKc);
  for (let i = mau.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [mau[i], mau[j]] = [mau[j], mau[i]]; }   // xáo thứ tự: giải đoán không theo từng lớp
  const pts = mau.map((q, t) => { const x = q.i % g.w, y = (q.i - x) / g.w, ll = CORE.pixToLL(g, x + 0.5, y + 0.5); return {id: "dg" + String(t + 1).padStart(3, "0"), i: q.i, x, y, lon: ll[0], lat: ll[1], tang: q.tang, tc: null}; });
  const ng = T((CDC_NG.find(q => q[0] === R.th.cach) || ["", R.th.cach])[1]);
  CDU.dg = {duId: cdcDuId(D), khoa: cdcKhoaKQ(R, D), lop, ten, NI, A: NI.reduce((s, x) => s + x, 0) * R.pxHa, mau: pts, k: 0, hien: false, hat, g: D.g,
    nen: [cdcAnhRGB(D.M[0], D.ng), cdcAnhRGB(D.M[1], D.ng)], nhan: [D.M[0], D.M[1]], moTa: `${T(CDC_TEN[R.phep])} · ${R.ids.join(", ")} · ${ng}`};
  dgVe();
}
function dgVe() { const e = cdc$("cdcDgK"); if (e) { e.innerHTML = dgHTML(); dgGan(); dgVeAnh(); dgLopVe(); } }
function dgVeAnh() {
  const G = CDU.dg; if (!G || !cdc$("dgCv0")) return; const m = G.mau[G.k]; if (!m) return; const g = G.g, ban = 20, s = 4;
  [0, 1].forEach(k => { const cv = cdc$("dgCv" + k), x = cv && cv.getContext && cv.getContext("2d"); if (!x) return; const rgba = G.nen[k];
    x.fillStyle = "#e4e7ec"; x.fillRect(0, 0, cv.width, cv.height);
    if (rgba) for (let dy = -ban; dy <= ban; dy++) for (let dx = -ban; dx <= ban; dx++) { const px = m.x + dx, py = m.y + dy; if (px < 0 || py < 0 || px >= g.w || py >= g.h) continue; const i = (py * g.w + px) * 4; if (!rgba[i + 3]) continue;
      x.fillStyle = `rgb(${rgba[i]},${rgba[i + 1]},${rgba[i + 2]})`; x.fillRect((dx + ban) * s, (dy + ban) * s, s, s); }
    const c = ban * s + s / 2; x.strokeStyle = "#fff"; x.lineWidth = 3; x.strokeRect(ban * s - 1, ban * s - 1, s + 2, s + 2); x.strokeStyle = "#e11d48"; x.lineWidth = 1.5; x.strokeRect(ban * s - 1, ban * s - 1, s + 2, s + 2);
    x.beginPath(); x.moveTo(c, c - 18); x.lineTo(c, c - 8); x.moveTo(c, c + 8); x.lineTo(c, c + 18); x.moveTo(c - 18, c); x.lineTo(c - 8, c); x.moveTo(c + 8, c); x.lineTo(c + 18, c); x.stroke(); });
}
function dgLopVe() {
  if (CDU.dgLop) { map.removeLayer(CDU.dgLop); CDU.dgLop = null; } const G = CDU.dg, P = cdc$("cdcP"); if (!G || !P || P.hidden || !CDU.du || G.duId !== cdcDuId(CDU.du)) return;
  CDU.dgLop = L.layerGroup(G.mau.map((m, t) => L.circleMarker([m.lat, m.lon], {radius: t === G.k ? 7 : 4, weight: t === G.k ? 3 : 1, color: t === G.k ? "#e11d48" : "#111", fillColor: m.tc == null ? "#fff" : "#16a34a", fillOpacity: 0.9, pmIgnore: true})
    .on("click", () => { G.k = t; dgVe(); }))).addTo(map);
}
function dgGan2(G, tc) { const m = G.mau[G.k]; if (!m) return; m.tc = tc; const sau = G.mau.findIndex((q, t) => t > G.k && q.tc == null); G.k = sau >= 0 ? sau : Math.min(G.mau.length - 1, G.k + 1); dgVe(); }
function dgCSVDiem(G) { return "﻿" + CORE.toCSV(G.mau.map(m => ({id: m.id, kinh_do: +m.lon.toFixed(7), vi_do: +m.lat.toFixed(7), tang_ban_do: m.tang, ten_tang: G.ten[G.lop.indexOf(m.tang)], tham_chieu: m.tc == null ? "" : m.tc,
  ten_tham_chieu: m.tc == null ? "" : m.tc < 0 ? T("không rõ") : G.ten[G.lop.indexOf(m.tc)]})), ["id", "kinh_do", "vi_do", "tang_ban_do", "ten_tang", "tham_chieu", "ten_tham_chieu"]); }
function dgNhap(text) {
  const G = CDU.dg; if (!G) { msg(T("Tạo bộ điểm kiểm tra trước, rồi nhập các nhãn đã gán vào bộ đó."), "wa", 5000); return; }
  const dong = String(text).replace(/^﻿/, "").split(/\r?\n/).filter(s => s.trim()), cot = dong[0].split(",").map(s => s.trim()), iId = cot.indexOf("id"), iTc = cot.indexOf("tham_chieu");
  if (iId < 0 || iTc < 0) { msg(T("Tệp CSV cần cột id và tham_chieu."), "er", 5000); return; }
  let n = 0; dong.slice(1).forEach(s => { const c = s.split(","), m = G.mau.find(q => q.id === (c[iId] || "").trim()); if (!m) return; const v = (c[iTc] || "").trim();
    m.tc = v === "" ? null : G.lop.includes(+v) ? +v : -1; n++; });
  msg(T("đã nhập nhãn cho {n} điểm", {n}), "ok", 4000); dgVe();
}
function dgGan() {
  const G = CDU.dg, b = cdc$("dgTaoB"); if (b) b.onclick = dgTao;
  const f = cdc$("dgNhap"); if (f) f.onchange = () => { const t = f.files && f.files[0]; if (!t) return; const fr = new FileReader(); fr.onload = () => dgNhap(fr.result); fr.readAsText(t); };
  if (!G) return;
  document.querySelectorAll("#cdcDgK [data-dgtc]").forEach(x => { x.onclick = () => dgGan2(G, +x.dataset.dgtc); });
  const on = (id, fn) => { const e = cdc$(id); if (e) e.onclick = fn; };
  on("dgLui", () => { G.k = Math.max(0, G.k - 1); dgVe(); }); on("dgToi", () => { G.k = Math.min(G.mau.length - 1, G.k + 1); dgVe(); });
  on("dgDen", () => { const m = G.mau[G.k]; if (m) map.setView([m.lat, m.lon], Math.max(map.getZoom(), 17)); });
  on("dgCSV", () => download(cdcTen("diem_kiem_tra") + ".csv", dgCSVDiem(G), "text/csv"));
  on("dgCSVKQ", () => { const O = dgTinhKQ(G), rows = G.lop.map((c, k) => ({muc: "lop", lop: G.ten[k], ha_ban_do: +O.dtBD[k].toFixed(3), so_mau: O.ni[k], ha_uoc_luong: +O.dt[k].toFixed(3), ha_ci95: +O.dtCI[k].toFixed(3),
      ua: +O.ua[k].toFixed(4), ua_ci95: +O.uaCI[k].toFixed(4), pa: +O.pa[k].toFixed(4), pa_ci95: +O.paCI[k].toFixed(4)}));
    rows.push({muc: "toan_bo", lop: "", ha_ban_do: +G.A.toFixed(3), so_mau: O.nMau, ua: +O.oa.toFixed(4), ua_ci95: +O.oaCI.toFixed(4)});
    G.lop.forEach((_, i) => rows.push(Object.assign({muc: "ma_tran", lop: G.ten[i]}, Object.fromEntries(G.lop.map((__, j) => ["tc_" + j, O.n[i][j]])))));
    download(cdcTen("danh_gia_olofsson") + ".csv", "﻿" + CORE.toCSV(rows, ["muc", "lop", "ha_ban_do", "so_mau", "ha_uoc_luong", "ha_ci95", "ua", "ua_ci95", "pa", "pa_ci95"].concat(G.lop.map((_, j) => "tc_" + j))), "text/csv"); });
  on("dgXoa", () => { if (!confirm(T("Xoá bộ điểm kiểm tra và các nhãn đã giải đoán?"))) return; CDU.dg = null; dgVe(); });
  const h = cdc$("dgHien"); if (h) h.onchange = () => { G.hien = h.checked; dgVe(); };
}
(function cdc332Tao() {
  const st = document.createElement("style");
  st.textContent = `#cdcP .cdc-muc{border-top:1px solid #e4e7ec;margin-top:8px;padding-top:6px}#cdcP td.ts-cheo{background:#f2f4f7}#cdcP .dg-anh{display:flex;gap:8px;flex-wrap:wrap;margin:4px 0}
    #cdcP .dg-anh figure{margin:0;text-align:center;font-size:11px}#cdcP .dg-anh canvas{display:block;border:1px solid #d0d5dd;image-rendering:pixelated}`;
  document.head.appendChild(st);
  const P = cdc$("cdcP"); if (P) P.addEventListener("keydown", e => {                   // phím tắt giải đoán: số thứ tự lớp, ← →
    const G = CDU.dg; if (!G || !cdc$("dgCv0") || /^(INPUT|SELECT|TEXTAREA)$/.test((e.target || {}).tagName || "")) return;
    if (/^[0-9]$/.test(e.key) && +e.key < G.lop.length) { e.preventDefault(); dgGan2(G, G.lop[+e.key]); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); G.k = Math.max(0, G.k - 1); dgVe(); } else if (e.key === "ArrowRight") { e.preventDefault(); G.k = Math.min(G.mau.length - 1, G.k + 1); dgVe(); } });
})();
const _cdcMo332 = cdcMo;
cdcMo = function (on) { const r = _cdcMo332.apply(this, arguments); const P = cdc$("cdcP"); if (P && P.hidden && CDU.dgLop) { map.removeLayer(CDU.dgLop); CDU.dgLop = null; } return r; };

/* =============================== ② PHÂN LOẠI: KIỂM ĐỊNH CHÉO THEO KHỐI, ĐỘ BẤT ĐỊNH, LẤY MẪU CHỦ ĐỘNG =============================== */
const PLCV = Object.assign({k: 5, B: 2, n: 50, nn: 20, kc: 200}, ls("laymau_hp_plcv_v1") || {});
function plcvLuu() { ls("laymau_hp_plcv_v1", PLCV); }
function plDuDoan(K) {                                      // hàm dự đoán dùng đúng phương pháp của lần chạy
  const cos = K.pp.startsWith("cos"), mau = /_mau$/.test(K.pp);
  return (tr, te) => { const refs = mau ? tr.map(i => ({v: K.V[i], k: K.lab[i]})) : plThamChieu(tr.map(i => K.V[i]), tr.map(i => K.lab[i]), K.K, K.pp, PL_MAX_REF);
    return te.map(i => plXep(K.V[i], refs, K.K, cos, K.sMau, mau ? K.kv : 1).k); };
}
function plCVChay() {
  const K = PL.kq; if (!K || !K.V) return;
  PLCV.k = Math.max(2, Math.min(10, +(pl$("plCvK") || {}).value || 5)); PLCV.B = Math.max(0.1, +(pl$("plCvB") || {}).value || 2); plcvLuu();
  const xy = K.mau.map(m => CORE.to3857(m.p.lon, m.p.lat)), lat = K.mau.reduce((s, m) => s + m.p.lat, 0) / K.mau.length, Bm = PLCV.B * 1000 / Math.cos(lat * Math.PI / 180);
  const blk = DG.khoi(xy, Bm), du = plDuDoan(K), rN = DG.kiemDinh(K.lab, K.K, DG.chiaNgauNhien(K.lab, PLCV.k, 7), du), rB = DG.kiemDinh(K.lab, K.K, DG.chiaKhoi(blk, PLCV.k, 7), du);
  K.cv = {k: PLCV.k, B: PLCV.B, nKhoi: new Set(blk).size, rN, rB}; plCVVe();
}
function plCVHTML(K) {
  const dau = `<h4 style="margin:10px 0 4px">${esc(T("Kiểm định chéo theo khối không gian"))}</h4>`;
  if (!K.V) return `${dau}<p class="mu sm">${esc(T("Chưa hỗ trợ cho kết quả phân loại theo khối (phạm vi lớn); hãy chạy trên phạm vi nhỏ hơn."))}</p>`;
  const op = (v, ds) => ds.map(x => `<option value="${x}"${+v === x ? " selected" : ""}>${x}</option>`).join("");
  let kq = "";
  if (K.cv) { const a = K.cv.rN.cs, b = K.cv.rB.cs, p = x => (x == null || !isFinite(x) ? "−" : (100 * x).toFixed(1)), d = 100 * (a.oa - b.oa);
    kq = `<table><tr><th></th><th>${esc(T("ngẫu nhiên"))}</th><th>${esc(T("theo khối {b} km", {b: K.cv.B}))}</th></tr>
      <tr><td>${esc(T("độ chính xác toàn bộ %"))}</td><td>${p(a.oa)}</td><td>${p(b.oa)}</td></tr><tr><td>kappa</td><td>${cdcSo(a.kappa, 2)}</td><td>${cdcSo(b.kappa, 2)}</td></tr>
      <tr><td>${esc(T("F1 vĩ mô %"))}</td><td>${p(a.macroF1)}</td><td>${p(b.macroF1)}</td></tr>
      ${K.lop.map((l, k) => `<tr><td><i class="sw" style="background:${l.mau}"></i> F1 ${esc(l.ten)}</td><td>${p(a.F[k])}</td><td>${p(b.F[k])}</td></tr>`).join("")}</table>
      <p class="sm">${esc(T("{k} gập; {n} khối chứa mẫu. Chênh lệch độ chính xác toàn bộ: {d} điểm %.", {k: K.cv.k, n: K.cv.nKhoi, d: d.toFixed(1)}))} ${esc(d > 5 ? T("Kiểm định ngẫu nhiên lạc quan đáng kể vì các mẫu gần nhau giống nhau (tự tương quan không gian); con số theo khối gần với độ chính xác khi dùng bản đồ ở nơi chưa có mẫu.") : T("Hai cách cho kết quả gần nhau: tự tương quan không gian giữa các mẫu ảnh hưởng ít."))}</p>`; }
  return `${dau}<div class="row" style="flex-wrap:wrap;gap:4px">${esc(T("số gập"))} <select id="plCvK">${op(PLCV.k, [3, 5, 10])}</select> ${esc(T("cạnh khối"))} <select id="plCvB">${op(PLCV.B, [0.5, 1, 2, 5, 10])}</select> km
      <button type="button" id="plCvChay">${esc(T("Chạy kiểm định"))}</button></div>
    <p class="mu sm">${esc(T("Cả khối vào cùng một gập, nên mẫu kiểm tra không có mẫu huấn luyện ngay sát bên. Cạnh khối nên lớn hơn khoảng cách mà ở đó các điểm ảnh còn giống nhau (vài trăm mét đến vài km)."))}</p>${kq}`;
}
function plCVVe() {
  const K = PL.kq, e = pl$("plKDBang"); if (!K || !e) return; let d = e.querySelector("#plCV"); if (!d) { e.insertAdjacentHTML("beforeend", `<div id="plCV"></div>`); d = e.querySelector("#plCV"); }
  d.innerHTML = plCVHTML(K); const b = d.querySelector("#plCvChay"); if (b) b.onclick = plCVChay;
}
function plBatDinh(K) {                                     // u = 1 − chênh độ giống hai lớp đầu / phân vị 95 % của chênh; chỗ xa mọi mẫu: u = 1
  if (K.__u) return K.__u; if (!K.mg) return null; const N = K.cls.length, u = new Float32Array(N).fill(NaN), mm = [];
  for (let i = 0; i < N; i += Math.max(1, Math.floor(N / 200000))) if (K.cls[i] && isFinite(K.mg[i])) mm.push(K.mg[i]);
  mm.sort((a, b) => a - b); const m95 = Math.max(1e-6, mm.length ? mm[Math.floor(0.95 * (mm.length - 1))] : 1);
  for (let i = 0; i < N; i++) if (K.cls[i]) u[i] = K.xa && K.xa[i] ? 1 : 1 - Math.min(1, Math.max(0, K.mg[i]) / m95);
  return (K.__u = u);
}
const _plCanvas332 = plCanvas;
plCanvas = function (K, mode) {
  if (mode !== "bd") return _plCanvas332.apply(this, arguments);
  const u = plBatDinh(K); if (!u) return _plCanvas332.call(this, K, "lop");
  const g = K.g, c = document.createElement("canvas"); c.width = g.w; c.height = g.h; const ctx = c.getContext && c.getContext("2d"); if (!ctx) return null;
  const img = ctx.createImageData(g.w, g.h), d = img.data;
  for (let i = 0; i < g.w * g.h; i++) { const t = u[i]; if (!(t === t)) continue; const m = CDC.mauDoLon(t); d[i * 4] = m[0]; d[i * 4 + 1] = m[1]; d[i * 4 + 2] = m[2]; d[i * 4 + 3] = Math.round(70 + 170 * t); }
  ctx.putImageData(img, 0, 0); c._mode = "bd"; return c;
};
const _plVe332 = plVe;
plVe = function () {
  const r = _plVe332.apply(this, arguments);
  if (pl$("plXem").value === "bd" && PL.kq) pl$("plLeg").innerHTML = `<div class="leg"><span><i style="background:${cdcRgb(CDC.mauDoLon(0.05))}"></i>${esc(T("chắc chắn"))}</span><span><i style="background:${cdcRgb(CDC.mauDoLon(0.6))}"></i>${esc(T("phân vân giữa hai lớp"))}</span><span><i style="background:${cdcRgb(CDC.mauDoLon(1))}"></i>${esc(T("rất bất định hoặc xa mọi mẫu"))}</span></div>`;
  return r;
};
function plXemThem() {
  const s = pl$("plXem"); if (!s) return; let o = s.querySelector('option[value="bd"]');
  if (!o) { o = document.createElement("option"); o.value = "bd"; o.setAttribute("data-noi18n", ""); const tat = s.querySelector('option[value="tat"]'); s.insertBefore(o, tat || null); }
  o.textContent = T("độ bất định (để lấy mẫu tiếp)"); o.disabled = !(PL.kq && PL.kq.mg);
}
function plCDHTML(K) {
  if (!K.mg) return "";
  return `<div class="cb27" id="plCD"><b>${esc(T("Lấy mẫu chủ động"))}</b>
    <div class="sm">${esc(T("Chọn các điểm ảnh mà bản đồ phân vân nhất giữa hai lớp hoặc xa mọi mẫu, cách nhau tối thiểu, trộn thêm một phần điểm ngẫu nhiên để không chỉ lấy mẫu ở chỗ khó; tạo thành bộ điểm cần gán năm {y}.", {y: K.y}))}</div>
    <div class="row" style="flex-wrap:wrap;gap:4px">${esc(T("số điểm"))} <input id="plCdN" type="number" min="5" max="1000" value="${PLCV.n}" style="width:60px"> ${esc(T("ngẫu nhiên"))} <input id="plCdNN" type="number" min="0" max="100" value="${PLCV.nn}" style="width:50px"> %
      ${esc(T("cách nhau ≥"))} <input id="plCdKc" type="number" min="0" step="50" value="${PLCV.kc}" style="width:64px"> m <button type="button" id="plCdB">${esc(T("Tạo bộ điểm cần gán"))}</button></div></div>`;
}
function plCDTao() {
  const K = PL.kq; if (!K || !K.mg) return;
  PLCV.n = Math.max(5, +pl$("plCdN").value || 50); PLCV.nn = Math.max(0, Math.min(100, +pl$("plCdNN").value || 0)); PLCV.kc = Math.max(0, +pl$("plCdKc").value || 0); plcvLuu();
  const g = K.g, lat = CORE.m2ll((g.bb[0] + g.bb[2]) / 2, (g.bb[1] + g.bb[3]) / 2)[1], kcPx = PLCV.kc / (g.res * Math.cos(lat * Math.PI / 180));
  const chon = DG.chonBatDinh(plBatDinh(K), g.w, g.h, PLCV.n, PLCV.nn / 100, kcPx, (Date.now() & 0xffff) || 1);
  if (!chon.length) { msg(T("không chọn được điểm nào"), "wa", 4000); return; }
  const pts = chon.map(q => { const x = q.i % g.w, y = (q.i - x) / g.w, ll = CORE.pixToLL(g, x + 0.5, y + 0.5); return {lon: ll[0], lat: ll[1], tang: q.loai === "bd" ? 1 : 2}; });
  const nBD = chon.filter(q => q.loai === "bd").length;
  taoBoTuDiem(T("cần gán {y} (lấy mẫu chủ động)", {y: K.y}), [K.y], pts, {cach: "hoc_chu_dong", tham_so: {so_diem: pts.length, bat_dinh: nBD, ngau_nhien: pts.length - nBD, cach_nhau_m: PLCV.kc, phuong_phap: K.pp, tang: "1 = bất định, 2 = ngẫu nhiên"}});
}
function plCDVe() {
  const K = PL.kq, e = pl$("plCB"); if (!K || !e) return; const cu = e.querySelector("#plCD"); if (cu) cu.remove();
  e.insertAdjacentHTML("afterbegin", plCDHTML(K)); const b = e.querySelector("#plCdB"); if (b) b.onclick = plCDTao;
}
const _plVeKQ332 = plVeKQ;
plVeKQ = function () { const r = _plVeKQ332.apply(this, arguments); if (PL.kq) { plCVVe(); plCDVe(); plXemThem(); } return r; };
const _setLang332 = setLang;
setLang = function (l) { _setLang332(l); plXemThem(); if (PL.kq && pl$("plKQ") && !pl$("plKQ").hidden) { plCVVe(); plCDVe(); } };
