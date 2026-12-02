/* =============================== BẢN 3.29: LẤY ẢNH RIÊNG, CHẠY RIÊNG; QUẢN LÝ LỚP VÀ KẾT QUẢ «ẢNH → BẢN ĐỒ» =============================== */
/* ① «📷 Lấy ảnh» tách khỏi «▶ Chạy luật màu» (v327_ui.js): có ảnh là dùng được ngay mô hình EdgeTAM (khung, điểm, tự tách nhà theo mặt nạ
     mái nhanh), lấy mẫu màu, số hoá tay; luật màu chạy sau trên đúng ảnh đã lấy, không tải lại.
   ② Khối «Lớp và kết quả»: lớp của kết quả đang làm (khung ảnh, ảnh/bước, đa giác luật màu, nhà mô hình, nhà số hoá tay) bật tắt riêng;
     kết quả được lưu thành bản ghi trong IndexedDB (còn sau khi đóng trang) gồm khung ảnh, nguồn ảnh và bản Wayback, vùng và ranh giới cắt,
     tham số, các bước đã chạy, cấu hình mô hình, thống kê, đối tượng vector (GeoJSON), ảnh thu nhỏ; kết quả đã lưu hiện được trên bản đồ
     cùng lúc, đổi tên, mở lại để sửa (lấy lại đúng ảnh, tham số, nhà rồi chạy lại luật màu: kết quả tái lập được), xuất GeoJSON có siêu dữ
     liệu, xuất gộp, so sánh nhiều kết quả (tỉ lệ, diện tích, số nhà, mật độ; hai kết quả thì có cột chênh lệch) và xuất bảng CSV.
     Lấy ảnh khác khung hoặc khác nguồn thì kết quả đang làm có thay đổi được tự lưu trước. */
const A2BK = {ds: [], dang: null, ban: false, lop: {}, db: null, san: false, chon: {}, hien: Object.assign({}, ls("laymau_hp_a2bk_hien") || {})};
const A2BK_KIEU = {khoi_nha: {color: "#695C54", weight: 1.6, fill: false}, mai_do: {color: "#695C54", weight: 0.8, fillColor: "#E4B6A0", fillOpacity: 0.7},
  mai_xanh: {color: "#695C54", weight: 0.8, fillColor: "#B0C4E6", fillOpacity: 0.7}, nha_mo_hinh: {color: "#3d2f27", weight: 1, fillColor: "#E4B6A0", fillOpacity: 0.75},
  nha_so_hoa_tay: {color: "#c2185b", weight: 1.6, dashArray: "4,3", fill: false}, tan_cay: {color: "#8CBE76", weight: 1, fillColor: "#C4E2B2", fillOpacity: 0.5}};
const A2BK_TEN_LOP = {khoi_nha: "khối nhà", mai_do: "mái đỏ", mai_xanh: "mái xanh", nha_mo_hinh: "nhà mô hình", nha_so_hoa_tay: "nhà số hoá tay", tan_cay: "tán cây"};

/* ---------------- lưu trữ (IndexedDB; không có thì giữ trong bộ nhớ) ---------------- */
async function a2bkMoDB() {
  if (A2BK.db) return A2BK.db; if (typeof indexedDB === "undefined" || !indexedDB) return null;
  try { A2BK.db = await new Promise((ok, no) => { const r = indexedDB.open("laymau_hp_a2b_kq", 1); r.onupgradeneeded = () => r.result.createObjectStore("kq", {keyPath: "id"}); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); }
  catch (e) { A2BK.db = null; }
  return A2BK.db;
}
async function a2bkGD(che, f) {                            // một giao dịch trên kho «kq»; trả kết quả của yêu cầu cuối
  const db = await a2bkMoDB(); if (!db) return null;
  return new Promise((ok, no) => { const tx = db.transaction("kq", che), rq = f(tx.objectStore("kq")); tx.oncomplete = () => ok(rq ? rq.result : null); tx.onerror = () => no(tx.error); tx.onabort = () => no(tx.error); });
}
async function a2bkNap() {
  try { const ds = await a2bkGD("readonly", st => st.getAll()); if (ds) A2BK.ds = ds; } catch (e) { /* giữ danh sách trong bộ nhớ */ }
  A2BK.ds.sort((a, b) => String(b.tao).localeCompare(String(a.tao))); A2BK.san = true;
  Object.keys(A2BK.hien).forEach(id => { if (A2BK.ds.some(r => r.id === id)) a2bkHien(id, true); else delete A2BK.hien[id]; });
  a2bkVeDS();
}

/* ---------------- bản ghi kết quả ---------------- */
function a2bkCoGi() { return !!(A2BU.anh && (A2BU.S || A2BU.nha.length || (typeof MHU !== "undefined" && MHU.ds.length))); }
function a2bkDem() { const S = A2BU.S; return {khoi: S ? S.dg.khoi.length : 0, maiDo: S ? S.dg.mai[1].length : 0, maiXanh: S ? S.dg.mai[2].length : 0, nhaMH: typeof MHU !== "undefined" ? MHU.ds.length : 0, nhaTay: A2BU.nha.length}; }
function a2bkNgay(iso) { const d = new Date(iso), p = n => String(n).padStart(2, "0"); return isNaN(d) ? "" : `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`; }
function a2bkTenMacDinh(I) {
  const nen = I.nen || {}; return [I.ten || T("khung nhìn"), I.g ? T("mức") + " " + I.z : null, nen.ngay ? "Wayback " + nen.ngay : nen.kieu === "now" ? T("Esri mới nhất") : (nen.ten || I.nguon), a2bkNgay(new Date().toISOString())].filter(Boolean).join(" · ");
}
function a2bkFC(cay) {                                     // đối tượng vector của kết quả đang làm (WGS 84): đa giác luật màu, (tán cây), nhà mô hình, nhà số hoá tay
  const S = A2BU.S, I = A2BU.anh; if (!I || !I.g) return [];
  const fs = S && S.g ? a2bDacTrung(S) : (typeof mhDacTrung === "function" ? mhDacTrung() : []);
  A2BU.nha.forEach((r, i) => { const v = r.concat([r[0]]); fs.push({type: "Feature", geometry: {type: "Polygon", coordinates: [v]}, properties: {lop: "nha_so_hoa_tay", stt: i + 1, dien_tich_m2: +CORE.geodesicArea([[v]]).toFixed(1)}}); });
  if (cay && S && S.g) { try { CORE.vectorize(S.cay, {x0: S.g.x0, y1: S.g.y1, res: S.g.res, w: S.w, h: S.h}, 1).forEach(pg => fs.push({type: "Feature", geometry: {type: "Polygon", coordinates: pg}, properties: {lop: "tan_cay", dien_tich_m2: +CORE.geodesicArea([pg]).toFixed(1)}})); } catch (e) { /* bỏ tán cây */ } }
  return fs;
}
function a2bkAnhNho() {                                    // ảnh thu nhỏ (≤ 1600 điểm ảnh) của bản đồ (đã chạy luật màu) hoặc của ảnh gốc
  try { const c = a2bVeBuoc(A2BU.S ? "11" : "0"); if (!c || !c.width) return null;
    const k = Math.min(1, 1600 / Math.max(c.width, c.height)), o = document.createElement("canvas"); o.width = Math.max(1, Math.round(c.width * k)); o.height = Math.max(1, Math.round(c.height * k));
    const x = o.getContext("2d"); if (!x) return null; x.drawImage(c, 0, 0, o.width, o.height); const u = o.toDataURL("image/jpeg", 0.85); return /^data:image\/\w+;base64,./.test(u) ? u : null; }
  catch (e) { return null; }
}
function a2bkBanGhi(nhe) {                                 // ảnh chụp trạng thái kết quả đang làm (nhe: không kèm đối tượng và ảnh thu nhỏ)
  const I = A2BU.anh, S = A2BU.S; if (!I) return null;
  const k2 = I.g ? Math.pow(I.g.res * Math.cos(I.lat * Math.PI / 180), 2) : null, mh = typeof MHU !== "undefined" ? MHU.ds : [], sao = v => JSON.parse(JSON.stringify(v));
  let nVung = I.w * I.h; if (I.vung) { nVung = 0; for (let i = 0; i < I.vung.length; i++) nVung += I.vung[i]; }
  const r = {phienBan: VERSION, sua: new Date().toISOString(), tLay: I.tLay || null,
    khung: I.g ? {k: Object.assign({}, I.k), bbLL: I.bbLL.slice(), lat: I.lat, z: I.z, w: I.w, h: I.h, co_diem_anh_m: +Math.sqrt(k2).toFixed(4), dien_tich_khung_ha: +(I.w * I.h * k2 / 1e4).toFixed(3), dien_tich_vung_ha: +(nVung * k2 / 1e4).toFixed(3)} : {w: I.w, h: I.h},
    vung: {ma: I.vungMa || null, ten: I.ten || null, cat: !!I.cat, mp: I.mp || null},
    nguon: Object.assign({}, I.nen || {kieu: "tep"}, {ten: I.nguon}),
    thamSo: {ts: sao(S ? S.tsNguoi || {} : A2BU.ts), coGian: S ? !!S.coGian : !!A2BU.o.coGian, f: S && S.f ? +S.f.toFixed(4) : null, slicK: S ? S.ts.slic.k : null},
    buoc: {luat: !!S, phan: S ? S.phan || 1 : 0, moHinh: mh.length, tay: A2BU.nha.length, osm: S ? S.nOSM || 0 : 0, osmBat: !!A2BU.o.osm},
    tk: S ? {n: Array.from(S.tk.n), ti: S.tk.ti.map(v => +v.toFixed(6)), ha: k2 ? S.tk.n.map(v => +(v * k2 / 1e4).toFixed(4)) : null, tongHa: k2 ? +(S.tk.tong * k2 / 1e4).toFixed(4) : null} : null,
    dem: a2bkDem(), nha: {mh: sao(mh), tay: sao(A2BU.nha)},
    moHinh: mh.length ? {ten: "EdgeTAM (Meta, Apache-2.0)", ban_onnx: MH.REV, chay_bang: MHU.kh ? MHU.kh.ep : null, ma_hoa: MHU.kh ? MHU.kh.enc : null, giai_ma: MHU.kh ? MHU.kh.dec : null, iou_toi_thieu: MHU.o.nguong, buoc_luoi_m: MHU.o.buocM} : null,
    msLuat: S ? S.ms : null};
  if (!nhe) { r.fc = {type: "FeatureCollection", features: a2bkFC(false)}; r.anh = a2bkAnhNho(); }
  return r;
}
function a2bkSieuDL(r) {                                   // siêu dữ liệu đi kèm tệp xuất: nguồn gốc, phương pháp, tham số (đủ để tái lập)
  return {cong_cu: "Geoportal lớp phủ Hải Phòng · Ảnh → bản đồ", phien_ban: r.phienBan, ket_qua: {id: r.id || null, ten: r.ten || null, tao: r.tao || null, sua: r.sua},
    he_toa_do: {doi_tuong: "EPSG:4326", anh_xu_ly: "EPSG:3857"}, anh: Object.assign({lay_luc: r.tLay}, r.khung), anh_nen: r.nguon,
    vung: {ma: r.vung.ma, ten: r.vung.ten, cat_theo_ranh_gioi: r.vung.cat},
    phuong_phap: {luat_mau: r.buoc.luat, tham_so_khac_mac_dinh: r.thamSo.ts, co_gian_theo_co_diem_anh: r.thamSo.coGian, he_so_co_gian: r.thamSo.f, slic_k: r.thamSo.slicK, so_phan: r.buoc.phan, thoi_gian_ms: r.msLuat},
    mo_hinh: r.moHinh, so_hoa_tay: r.buoc.tay, nha_osm: r.buoc.osm, thong_ke: r.tk ? {lop: ["duong_san_dat", "mai_do", "mai_xanh", "mai_sang_xam", "cay"], so_diem_anh: r.tk.n, ti_le: r.tk.ti, dien_tich_ha: r.tk.ha, tong_ha: r.tk.tongHa} : null,
    so_luong: r.dem};
}
async function a2bkLuu(moi, tu) {                          // moi: lưu thành bản mới; tu: tự lưu trước khi sang ảnh khác
  if (!a2bkCoGi()) { if (!tu) msg(T("chưa có gì để lưu: lấy ảnh rồi chạy luật màu hoặc thêm nhà"), "wa", 3500); return null; }
  const r = a2bkBanGhi(), cu = !moi && A2BK.dang ? A2BK.ds.find(q => q.id === A2BK.dang) : null;
  r.id = cu ? cu.id : "kq" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); r.tao = cu ? cu.tao : r.sua;
  r.ten = cu ? cu.ten : a2bkTenMacDinh(A2BU.anh) + (tu ? " " + T("(tự lưu)") : "");
  try { await a2bkGD("readwrite", st => st.put(r)); } catch (e) { msg(T("không lưu được vào bộ nhớ trình duyệt: {e}", {e: e.message || e}), "wa", 5000); }
  A2BK.ds = [r].concat(A2BK.ds.filter(q => q.id !== r.id)); A2BK.dang = r.id; A2BK.ban = false;
  if (A2BK.hien[r.id]) a2bkHien(r.id, true);
  a2bkTB(tu ? T("đã tự lưu «{t}» trước khi lấy ảnh khác", {t: r.ten}) : T("đã lưu «{t}»", {t: r.ten})); a2bkVeDS(); return r;
}
function a2bkDoi() { A2BK.ban = true; a2bkCapNhat(); }

/* ---------------- móc vào việc lấy ảnh (v327 a2bLayVao) ---------------- */
async function a2bkTruocLay(du, moLai) {                   // trả true nếu ảnh sắp lấy cùng khung, cùng nguồn với ảnh đang làm (giữ phiên)
  const I = A2BU.anh, cung = !!(I && du.k && I.k && ["z", "px0", "py0", "w", "h"].every(f => I.k[f] === du.k[f]) && I.nen && du.nen && I.nen.kieu === du.nen.kieu && String(I.nen.ban) === String(du.nen.ban));
  if (!moLai && cung) return true;
  if (A2BK.ban && a2bkCoGi()) await a2bkLuu(false, true);
  return false;
}
function a2bkSauLay(I, cung, moLai) {
  if (!moLai && !cung) {                                   // phiên mới: giữ lại nhà nằm trong khung ảnh mới, còn lại đã nằm trong kết quả vừa lưu
    A2BK.dang = null; A2BK.ban = false;
    const trong = r => { if (!I.g) return false; let x = 0, y = 0; r.forEach(q => { x += q[0]; y += q[1]; }); x /= r.length; y /= r.length; return x >= I.bbLL[0] && x <= I.bbLL[2] && y >= I.bbLL[1] && y <= I.bbLL[3]; };
    A2BU.nha = A2BU.nha.filter(trong); a2bVeNhaLop();
    if (typeof MHU !== "undefined") { MHU.ds = MHU.ds.filter(n => trong(n.ring)); if (typeof mhVeLop === "function") { mhVeLop(); mhVeTT(); } }
  }
  if (typeof MHU !== "undefined") MHU.emb = null;
  a2bkVeDS();
}
function a2bkLamMoi() {                                    // kết quả mới trên cùng ảnh: tự lưu kết quả cũ (nếu có thay đổi), xoá nhà và luật màu
  if (A2BU.chay) return; (A2BK.ban && a2bkCoGi() ? a2bkLuu(false, true) : Promise.resolve()).then(() => {
    A2BK.dang = null; A2BK.ban = false; A2BU.nha = []; A2BU.S = null; A2BU.cv = {}; if (typeof MHU !== "undefined") { MHU.ds = []; mhVeLop(); mhVeTT(); }
    a2bVeNhaLop(); a2bKQ(); a2bkVeDS(); a2bkTB(T("bắt đầu kết quả mới trên ảnh đang có")); });
}

/* ---------------- mở lại, đổi tên, xoá, hiện trên bản đồ ---------------- */
async function a2bkMo(id) {
  const r = A2BK.ds.find(q => q.id === id); if (!r || A2BU.chay) return;
  if (!r.khung.k) { msg(T("kết quả từ ảnh tải lên không lấy lại được ảnh; vẫn xem và xuất được"), "wa", 4500); return; }
  if (A2BK.ban && a2bkCoGi() && A2BK.dang !== id) await a2bkLuu(false, true);
  const tok = ++A2BU.tok; A2BU.chay = true; a2bNut();
  try {
    A2BU.ts = JSON.parse(JSON.stringify(r.thamSo.ts || {})); A2BU.o.coGian = !!r.thamSo.coGian; A2BU.o.osm = !!r.buoc.osmBat; a2bLuu();
    await a2bLayVao(tok, {k: r.khung.k, nen: r.nguon, mp: r.vung.mp, cat: r.vung.cat, ten: r.vung.ten, vungMa: r.vung.ma});
    A2BU.nha = JSON.parse(JSON.stringify(r.nha.tay || [])); if (typeof MHU !== "undefined") MHU.ds = JSON.parse(JSON.stringify(r.nha.mh || []));
    A2BK.dang = id;
  } catch (e) { A2BU.chay = false; a2bNut(); if (!e.dung) { a2bTT(T("lỗi: {e}", {e: e.message || String(e)})); msg(e.message || String(e), "er", 6000); } return; }
  A2BU.chay = false; a2bNut(); a2bVe(); a2bVeNhaLop(); if (typeof mhVeLop === "function") { mhVeLop(); mhVeTT(); }
  if (r.buoc.luat) await a2bChay(3); else a2bKQ();
  A2BK.dang = id; A2BK.ban = false; a2bkVeDS(); a2bkCapNhat();
  try { map.fitBounds([[r.khung.bbLL[1], r.khung.bbLL[0]], [r.khung.bbLL[3], r.khung.bbLL[2]]]); } catch (e) { /* bản đồ chưa sẵn */ }
  a2bkTB(T("đã mở lại «{t}»: lấy lại đúng khung ảnh, nguồn, tham số và các nhà đã lưu", {t: r.ten}));
}
async function a2bkDoiTen(id) {
  const r = A2BK.ds.find(q => q.id === id); if (!r) return; const t = prompt(T("Tên kết quả"), r.ten); if (!t || !t.trim() || t.trim() === r.ten) return;
  r.ten = t.trim(); try { await a2bkGD("readwrite", st => st.put(r)); } catch (e) { /* giữ trong bộ nhớ */ } if (A2BK.hien[id]) a2bkHien(id, true); a2bkVeDS();
}
async function a2bkXoa(id) {
  const r = A2BK.ds.find(q => q.id === id); if (!r || !confirm(T("Xoá kết quả «{t}»? Không hoàn tác được.", {t: r.ten}))) return;
  try { await a2bkGD("readwrite", st => st.delete(id)); } catch (e) { /* chỉ có trong bộ nhớ */ }
  A2BK.ds = A2BK.ds.filter(q => q.id !== id); a2bkHien(id, false); delete A2BK.chon[id]; if (A2BK.dang === id) A2BK.dang = null; a2bkVeDS(); a2bkTB(T("đã xoá «{t}»", {t: r.ten}));
}
function a2bkBien(r) { return r.khung.bbLL ? [[r.khung.bbLL[1], r.khung.bbLL[0]], [r.khung.bbLL[3], r.khung.bbLL[2]]] : null; }
function a2bkHien(id, on) {                                // kết quả đã lưu trên bản đồ: ảnh thu nhỏ, khung, đối tượng vector (độc lập với bảng)
  if (A2BK.lop[id]) { map.removeLayer(A2BK.lop[id]); delete A2BK.lop[id]; }
  if (on) A2BK.hien[id] = 1; else delete A2BK.hien[id]; ls("laymau_hp_a2bk_hien", A2BK.hien);
  const r = A2BK.ds.find(q => q.id === id), b = r && a2bkBien(r); if (!on || !b) return;
  const g = L.layerGroup(); if (r.anh) L.imageOverlay(r.anh, b, {opacity: 0.8, interactive: false, pmIgnore: true}).addTo(g);
  L.rectangle(b, {color: "#7a5af8", weight: 1.5, dashArray: "6,4", fill: false, interactive: false, pmIgnore: true}).addTo(g);
  const maiMau = {do: "#E4B6A0", xanh: "#B0C4E6", sang: "#D8D3CC"};
  if (r.fc && r.fc.features.length) L.geoJSON(r.fc, {pmIgnore: true, style: f => Object.assign({}, A2BK_KIEU[f.properties.lop] || {color: "#333", weight: 1}, f.properties.lop === "nha_mo_hinh" ? {fillColor: maiMau[f.properties.mai] || maiMau.sang} : {}),
    onEachFeature: (f, l) => l.bindTooltip(`${esc(r.ten)} · ${esc(T(A2BK_TEN_LOP[f.properties.lop] || f.properties.lop))}${f.properties.dien_tich_m2 != null ? " · " + f.properties.dien_tich_m2 + " m²" : ""}`, {sticky: true})}).addTo(g);
  g.addTo(map); A2BK.lop[id] = g;
}

/* ---------------- danh sách, trạng thái ---------------- */
function a2bkMoTa(r) {
  const p = []; if (r.khung.z) p.push(T("mức") + " " + r.khung.z + ", " + r.khung.co_diem_anh_m.toFixed(2) + " m");
  p.push(r.nguon.ngay ? "Wayback " + r.nguon.ngay : r.nguon.ten); p.push(r.khung.w + " × " + r.khung.h);
  if (r.buoc.luat) p.push(T("{n} khối nhà", {n: r.dem.khoi})); if (r.dem.nhaMH) p.push(T("{n} nhà mô hình", {n: r.dem.nhaMH})); if (r.dem.nhaTay) p.push(T("{n} nhà số hoá tay", {n: r.dem.nhaTay}));
  p.push(a2bkNgay(r.sua)); return p.join(" · ");
}
function a2bkVeDS() {
  const e = a2b$("a2bkDS"); if (!e) return; const n = a2b$("a2bkN"); if (n) n.textContent = A2BK.ds.length;
  if (!A2BK.ds.length) e.innerHTML = `<div class="sm mu">${esc(T("chưa có kết quả nào: lấy ảnh, chạy luật màu hoặc dùng mô hình, rồi bấm 💾 Lưu kết quả"))}</div>`;
  else e.innerHTML = A2BK.ds.map(r => `<div class="a2bk-h${r.id === A2BK.dang ? " dang" : ""}" data-id="${esc(r.id)}">
      <input type="checkbox" class="a2bk-c" title="${esc(T("chọn để so sánh, xuất gộp"))}"${A2BK.chon[r.id] ? " checked" : ""}><input type="checkbox" class="a2bk-v" title="${esc(T("hiện trên bản đồ"))}"${A2BK.hien[r.id] ? " checked" : ""}>
      ${r.anh ? `<img src="${r.anh}" alt="">` : `<i class="a2bk-0"></i>`}
      <div class="a2bk-t"><b title="${esc(r.ten)}">${esc(r.ten)}</b>${r.id === A2BK.dang ? `<span class="a2bk-dang">${esc(T(A2BK.ban ? "đang mở, có thay đổi chưa lưu" : "đang mở"))}</span>` : ""}<div class="sm mu">${esc(a2bkMoTa(r))}</div></div>
      <span class="a2bk-n"><button type="button" data-a="den" title="${esc(T("đến khung ảnh"))}">🔍</button><button type="button" data-a="mo" title="${esc(T("mở lại để sửa: lấy lại ảnh, tham số, nhà; chạy lại luật màu"))}"${r.khung.k ? "" : " disabled"}>✎</button><button type="button" data-a="ten" title="${esc(T("đổi tên"))}">Aa</button><button type="button" data-a="xuat" title="${esc(T("xuất GeoJSON kèm siêu dữ liệu"))}">⬇</button><button type="button" data-a="xoa" title="${esc(T("xoá"))}">🗑</button></span></div>`).join("");
  const tc = a2b$("a2bkTatCa"); if (tc) tc.checked = A2BK.ds.length > 0 && A2BK.ds.every(r => A2BK.chon[r.id]);
  a2bkCapNhat();
}
function a2bkTB(s) { const e = a2b$("a2bkTB"); if (e) e.textContent = s || ""; }
function a2bkCapNhat() {
  const S = A2BU.S, mh = typeof MHU !== "undefined" ? MHU.ds.length : 0, dat = (id, t) => { const e = a2b$(id); if (e) e.textContent = t; };
  dat("a2bVecSo", S ? T("{n} đa giác", {n: S.dg.khoi.length + S.dg.mai[1].length + S.dg.mai[2].length}) : A2BU.anh ? T("chưa chạy") : "");
  dat("a2bMHSo", mh ? String(mh) : ""); dat("a2bTaySo", A2BU.nha.length ? String(A2BU.nha.length) : "");
  const co = a2bkCoGi(), lb = a2b$("a2bkLuuB"); if (lb) { lb.disabled = !co; lb.textContent = "💾 " + (A2BK.dang ? T("Lưu thay đổi") : T("Lưu kết quả")); }
  const mb = a2b$("a2bkMoiB"); if (mb) mb.disabled = !co || !A2BK.dang;
  const nc = A2BK.ds.filter(r => A2BK.chon[r.id]).length; ["a2bkGopB", "a2bkCsvB"].forEach(id => { const b = a2b$(id); if (b) b.disabled = !nc; }); const ss = a2b$("a2bkSSB"); if (ss) ss.disabled = nc < 2;
  const r = A2BK.dang && A2BK.ds.find(q => q.id === A2BK.dang);
  dat("a2bkTT", r ? (A2BK.ban ? T("đang mở «{t}», có thay đổi chưa lưu", {t: r.ten}) : T("đang mở «{t}»", {t: r.ten})) : A2BK.ban && co ? T("kết quả đang làm chưa lưu") : "");
}
function a2bkDaChon() { return A2BK.ds.filter(r => A2BK.chon[r.id]).sort((a, b) => String(a.tao).localeCompare(String(b.tao))); }

/* ---------------- xuất, so sánh ---------------- */
function a2bkTenTep(t) { return typeof tenTep313 === "function" ? tenTep313(t) : String(t).replace(/[^\w.-]+/g, "_"); }
function a2bkXuat(id) {
  const r = A2BK.ds.find(q => q.id === id); if (!r) return;
  download(`anh_thanh_ban_do_${a2bkTenTep(r.ten)}_${stamp()}.geojson`, JSON.stringify({type: "FeatureCollection", name: r.ten, metadata: a2bkSieuDL(r), features: (r.fc || {features: []}).features}), "application/geo+json");
}
function a2bkXuatGop() {
  const ds = a2bkDaChon(); if (!ds.length) return; const fs = [];
  ds.forEach(r => ((r.fc || {}).features || []).forEach(f => fs.push(Object.assign({}, f, {properties: Object.assign({ket_qua: r.ten, ket_qua_id: r.id}, f.properties)}))));
  download(`anh_thanh_ban_do_gop_${ds.length}_ket_qua_${stamp()}.geojson`, JSON.stringify({type: "FeatureCollection", name: T("gộp {n} kết quả", {n: ds.length}), metadata: {cong_cu: "Geoportal lớp phủ Hải Phòng · Ảnh → bản đồ", phien_ban: VERSION, ket_qua: ds.map(a2bkSieuDL)}, features: fs}), "application/geo+json");
}
const A2BK_LOP5 = [[1, "mái đỏ"], [2, "mái xanh"], [3, "mái sáng, xám"], [4, "cây"], [0, "đường, sân, đất trống"]];
function a2bkBang(ds) {                                    // bảng chỉ số: mỗi hàng [nhãn, giá trị từng kết quả..., (chênh lệch khi có 2 kết quả)]
  const ts = r => { const o = []; const di = (v, p) => { if (v && typeof v === "object") Object.keys(v).forEach(k => di(v[k], p ? p + "." + k : k)); else o.push(p + " = " + v); }; di(r.thamSo.ts, ""); return o.join("; ") || T("mặc định"); };
  const dt = r => r.tk && r.tk.tongHa != null ? r.tk.tongHa : r.khung.dien_tich_vung_ha;
  const tb = r => r.nha.mh.length ? r.nha.mh.reduce((s, n) => s + n.dt, 0) / r.nha.mh.length : null;
  const H = [[T("thời điểm lưu"), r => a2bkNgay(r.sua), 0], [T("vùng"), r => r.vung.ten || T("khung nhìn"), 0], [T("ảnh nền"), r => r.nguon.ngay ? "Wayback " + r.nguon.ngay : r.nguon.ten, 0],
    [T("mức phóng"), r => r.khung.z, 1], [T("cỡ điểm ảnh (m)"), r => r.khung.co_diem_anh_m, 1], [T("khung (điểm ảnh)"), r => r.khung.w + " × " + r.khung.h, 0], [T("diện tích tính (ha)"), dt, 1]];
  A2BK_LOP5.forEach(([i, t]) => { H.push([T(t) + " (%)", r => r.tk ? 100 * r.tk.ti[i] : null, 1]); H.push([T(t) + " (ha)", r => r.tk && r.tk.ha ? r.tk.ha[i] : null, 1]); });
  H.push([T("tỉ lệ mái nhà (%)"), r => r.tk ? 100 * (r.tk.ti[1] + r.tk.ti[2] + r.tk.ti[3]) : null, 1], [T("khối nhà (luật màu)"), r => r.buoc.luat ? r.dem.khoi : null, 1], [T("mái đỏ"), r => r.buoc.luat ? r.dem.maiDo : null, 1], [T("mái xanh"), r => r.buoc.luat ? r.dem.maiXanh : null, 1],
    [T("nhà mô hình"), r => r.dem.nhaMH, 1], [T("diện tích nhà mô hình trung bình (m²)"), tb, 1], [T("mật độ nhà mô hình (nhà/ha)"), r => dt(r) ? r.dem.nhaMH / dt(r) : null, 1], [T("nhà số hoá tay"), r => r.dem.nhaTay, 1],
    [T("tham số khác mặc định"), ts, 0], [T("co tham số theo cỡ điểm ảnh"), r => r.thamSo.coGian ? T("có") : T("không"), 0], [T("phiên bản geoportal"), r => r.phienBan, 0]);
  const hai = ds.length === 2;
  return {cot: ds.map(r => r.ten).concat(hai ? [T("chênh lệch (sau − trước)")] : []), hang: H.map(([t, f, so]) => { const v = ds.map(r => { const x = f(r); return x == null || (typeof x === "number" && !isFinite(x)) ? null : x; });
    return {t, so, v: v.concat(hai ? [so && v[0] != null && v[1] != null ? v[1] - v[0] : null] : [])}; })};
}
function a2bkSo(x) { return typeof x === "number" ? (Number.isInteger(x) ? String(x) : (Math.abs(x) >= 100 ? x.toFixed(1) : x.toFixed(2))) : x == null ? "" : String(x); }
function a2bkSoSanh() {
  const ds = a2bkDaChon(); if (ds.length < 2) { msg(T("chọn ít nhất hai kết quả để so sánh"), "wa", 3000); return; }
  let d = document.getElementById("a2bkDlg"); if (!d) { d = document.createElement("dialog"); d.id = "a2bkDlg"; d.setAttribute("data-noi18n", ""); document.body.appendChild(d); }
  const B = a2bkBang(ds);
  d.innerHTML = `<div class="vg-dau"><b>${esc(T("So sánh kết quả «Ảnh → bản đồ»"))}</b><span style="margin-left:auto"></span><button type="button" id="a2bkDlgDong">×</button></div>
    <div class="a2bk-bang"><table><tr><th>${esc(T("chỉ tiêu"))}</th>${B.cot.map(c => `<th>${esc(c)}</th>`).join("")}</tr>
      ${B.hang.map(h => `<tr><td>${esc(h.t)}</td>${h.v.map(v => `<td class="${h.so ? "so" : ""}">${esc(a2bkSo(v))}</td>`).join("")}</tr>`).join("")}</table></div>
    <div class="sm mu">${esc(T("Tỉ lệ và diện tích tính trên các điểm ảnh trong vùng của từng ảnh. So sánh trực tiếp số lượng và diện tích chỉ có nghĩa khi cùng vùng; khác vùng thì so tỉ lệ và mật độ. Ảnh khác mức phóng làm thay đổi cỡ đối tượng nhỏ nhất nhận được."))}</div>
    <div class="row"><button type="button" id="a2bkDlgCsv">⬇ CSV</button></div>`;
  d.querySelector("#a2bkDlgDong").onclick = () => d.close(); d.querySelector("#a2bkDlgCsv").onclick = a2bkXuatCSV;
  if (d.showModal) d.showModal(); else d.open = true;
}
function a2bkXuatCSV() {
  const ds = a2bkDaChon(); if (!ds.length) return; const B = a2bkBang(ds), q = v => { const s = typeof v === "number" ? a2bkSo(v) : v == null ? "" : String(v); return /[",;\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const csv = [[T("chỉ tiêu")].concat(B.cot).map(q).join(",")].concat(B.hang.map(h => [h.t].concat(h.v).map(q).join(","))).join("\r\n");
  download(`anh_thanh_ban_do_so_sanh_${ds.length}_ket_qua_${stamp()}.csv`, "﻿" + csv, "text/csv");
}
a2bXuatGeo = function () {                                 // GeoJSON của kết quả đang làm: cả khi chưa chạy luật màu (chỉ nhà), kèm siêu dữ liệu
  const I = A2BU.anh; if (!I || !I.g) return; const r = a2bkBanGhi(true), cu = A2BK.dang && A2BK.ds.find(q => q.id === A2BK.dang);
  r.id = cu ? cu.id : null; r.ten = cu ? cu.ten : a2bkTenMacDinh(I); r.tao = cu ? cu.tao : null;
  download(a2bTenTep("da_giac") + ".geojson", JSON.stringify({type: "FeatureCollection", name: r.ten, metadata: a2bkSieuDL(r), features: a2bkFC(true)}), "application/geo+json");
};

/* ---------------- khối «Lớp và kết quả» trong bảng ---------------- */
function a2bLopHTML() {
  const o = A2BU.o, hien = typeof MHU !== "undefined" ? MHU.o.hien : true, op = (v, ds) => ds.map(([k, t]) => `<option value="${esc(k)}"${String(v) === String(k) ? " selected" : ""}>${esc(t)}</option>`).join("");
  return `<details id="a2bLopW" open><summary>🗂 ${esc(T("Lớp và kết quả"))}</summary>
    <div class="a2bk-tieu">${esc(T("Lớp của kết quả đang làm"))}</div>
    <div class="a2bk-lop">
      <label><input type="checkbox" id="a2bKhungL"${o.khung !== false ? " checked" : ""}> ${esc(T("khung ảnh"))}</label><span></span>
      <label><input type="checkbox" id="a2bPhu"${o.phu ? " checked" : ""}> ${esc(T("ảnh / bước"))}</label><span><select id="a2bBuoc">${op(o.buoc, A2B_BUOC.map(([k, t]) => [k, T(t)]))}</select> <input type="range" id="a2bMo" min="0.2" max="1" step="0.05" value="${o.mo}" title="${esc(T("độ đục"))}" style="width:70px"></span>
      <label><input type="checkbox" id="a2bVec"${o.vec ? " checked" : ""}> ${esc(T("đa giác luật màu"))}</label><span class="mu sm" id="a2bVecSo"></span>
      <label><input type="checkbox" id="mhHien"${hien ? " checked" : ""}> ${esc(T("nhà mô hình"))}</label><span class="mu sm" id="a2bMHSo"></span>
      <label><input type="checkbox" id="a2bTayL"${o.tay !== false ? " checked" : ""}> ${esc(T("nhà số hoá tay"))}</label><span class="mu sm" id="a2bTaySo"></span>
    </div>
    <div class="row"><button type="button" id="a2bkLuuB">💾 ${esc(T("Lưu kết quả"))}</button><button type="button" id="a2bkMoiB" title="${esc(T("lưu kết quả đang mở thành một bản ghi mới, giữ nguyên bản cũ"))}">${esc(T("Lưu thành bản mới"))}</button><button type="button" id="a2bkLamMoiB" title="${esc(T("bắt đầu kết quả mới trên ảnh đang có (kết quả cũ có thay đổi sẽ được tự lưu)"))}">＋ ${esc(T("Kết quả mới"))}</button></div>
    <div class="sm" id="a2bkTT"></div><div class="sm mu" id="a2bkTB"></div>
    <div class="a2bk-tieu">${esc(T("Kết quả đã lưu"))} (<span id="a2bkN">0</span>)</div>
    <div id="a2bkDS"></div>
    <div class="row"><label class="sm"><input type="checkbox" id="a2bkTatCa"> ${esc(T("chọn tất cả"))}</label><button type="button" id="a2bkSSB">⚖ ${esc(T("So sánh"))}</button><button type="button" id="a2bkGopB">⬇ ${esc(T("GeoJSON gộp"))}</button><button type="button" id="a2bkCsvB">⬇ ${esc(T("Bảng CSV"))}</button></div>
  </details>`;
}
const _a2bGan329 = a2bGan;
a2bGan = function () { _a2bGan329();
  const o = A2BU.o, ds = a2b$("a2bkDS");
  a2b$("a2bKhungL").onchange = () => { o.khung = a2b$("a2bKhungL").checked; a2bLuu(); a2bKhungVe(); };
  a2b$("a2bTayL").onchange = () => { o.tay = a2b$("a2bTayL").checked; a2bLuu(); a2bVeNhaLop(); };
  a2b$("a2bkLuuB").onclick = () => a2bkLuu(false); a2b$("a2bkMoiB").onclick = () => a2bkLuu(true); a2b$("a2bkLamMoiB").onclick = a2bkLamMoi;
  a2b$("a2bkTatCa").onchange = () => { const v = a2b$("a2bkTatCa").checked; A2BK.chon = {}; if (v) A2BK.ds.forEach(r => { A2BK.chon[r.id] = 1; }); a2bkVeDS(); };
  a2b$("a2bkSSB").onclick = a2bkSoSanh; a2b$("a2bkGopB").onclick = a2bkXuatGop; a2b$("a2bkCsvB").onclick = a2bkXuatCSV;
  ds.onchange = ev => { const h = ev.target.closest(".a2bk-h"); if (!h) return; const id = h.dataset.id;
    if (ev.target.classList.contains("a2bk-c")) { if (ev.target.checked) A2BK.chon[id] = 1; else delete A2BK.chon[id]; a2bkCapNhat(); const tc = a2b$("a2bkTatCa"); if (tc) tc.checked = A2BK.ds.every(r => A2BK.chon[r.id]); }
    else if (ev.target.classList.contains("a2bk-v")) a2bkHien(id, ev.target.checked); };
  ds.onclick = ev => { const b = ev.target.closest("button[data-a]"), h = ev.target.closest(".a2bk-h"); if (!b || !h) return; const id = h.dataset.id, r = A2BK.ds.find(q => q.id === id); if (!r) return;
    if (b.dataset.a === "den") { const bb = a2bkBien(r); if (bb) map.fitBounds(bb); } else if (b.dataset.a === "mo") a2bkMo(id); else if (b.dataset.a === "ten") a2bkDoiTen(id);
    else if (b.dataset.a === "xuat") a2bkXuat(id); else if (b.dataset.a === "xoa") a2bkXoa(id); };
  if (window.L && L.DomEvent) L.DomEvent.disableClickPropagation(ds);
  a2bkVeDS(); a2bAnhTTVe(); if (!A2BK.san) a2bkNap();
};
(function a2bkTao() {
  const st = document.createElement("style");
  st.textContent = `#a2bLopW{margin:6px 0;border:1px solid #e4e7ec;border-radius:6px;padding:4px 6px}#a2bLopW>summary{font-weight:600;cursor:pointer}
    #a2bP .a2bk-tieu{font-weight:600;font-size:12px;margin:6px 0 2px}#a2bP .a2bk-lop{display:grid;grid-template-columns:auto 1fr;gap:2px 8px;align-items:center;font-size:12px}
    #a2bP .a2bk-lop label{display:flex;align-items:center;gap:4px;white-space:nowrap!important;min-width:max-content}
    #a2bkDS{max-height:240px;overflow:auto;border-top:1px solid #f0f2f5}#a2bP .a2bk-h{display:flex;align-items:center;gap:4px;padding:3px 2px;border-bottom:1px solid #f0f2f5;font-size:12px}
    #a2bP .a2bk-h.dang{background:#f4f3ff}#a2bP .a2bk-h img,#a2bP .a2bk-0{width:40px;height:30px;object-fit:cover;border-radius:3px;border:1px solid #ddd;flex:none;background:#f2f4f7;display:block}
    #a2bP .a2bk-t{flex:1;min-width:0}#a2bP .a2bk-t b{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#a2bP .a2bk-dang{color:#5925dc;font-size:11px}
    #a2bP .a2bk-n{display:flex;gap:1px;flex:none}#a2bP .a2bk-n button{padding:1px 4px}
    #a2bkDlg .a2bk-bang{max-height:70vh;overflow:auto;margin:6px 0}#a2bkDlg table{border-collapse:collapse;font-size:12px}#a2bkDlg td,#a2bkDlg th{border:1px solid #e4e7ec;padding:2px 6px;vertical-align:top}
    #a2bkDlg th{background:#f9fafb;max-width:220px}#a2bkDlg td.so{text-align:right;font-variant-numeric:tabular-nums}
    @media (max-width: 760px){#a2bP .a2bk-n button{padding:3px 6px}#a2bP .a2bk-h{flex-wrap:wrap}#a2bP .a2bk-t{flex-basis:calc(100% - 110px)}}`;
  document.head.appendChild(st);
  setTimeout(() => { if (!A2BK.san) a2bkNap(); }, 0);       // hiện lại các kết quả đã bật trên bản đồ ở lần mở trang trước
})();
