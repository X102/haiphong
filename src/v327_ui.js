/* =============================== BẢN 3.27: ẢNH VỆ TINH THÀNH BẢN ĐỒ; CỬA SỔ VỪA MÀN HÌNH ĐIỆN THOẠI =============================== */
/* ① Công cụ «Ảnh → bản đồ» (bảng #a2bP) theo quy trình «quy_trinh_anh_ve_tinh_thanh_ban_do.html» (01/12/2026), lõi anh2bd_core.js:
     ảnh nền vệ tinh độ phân giải cao được ghép từ ô bản đồ (ảnh nền đang xem, Esri mới nhất hoặc một bản Esri Wayback) đúng khung
     của vùng chọn, nên có toạ độ, cỡ điểm ảnh, diện tích thật, thước tỉ lệ, và không có nhãn giao diện phải xoá (bước 2 của tài liệu);
     hoặc tải lên một ảnh chụp (không toạ độ: chỉ tỉ lệ %). Chạy các bước 3–12 có nhường luồng, dừng được; xem ảnh từng bước trên bảng
     và phủ lên bản đồ; chỉnh mọi ngưỡng, tham số; lấy mẫu màu tại điểm nhấp (cửa sổ 13 × 13, RGB, HSV, luật nào); số hoá tay nhà (vẽ trên
     bản đồ) và thêm nhà OpenStreetMap làm khung ranh giới (hướng cải thiện thứ nhất của tài liệu); khảo sát màu K-means;
     đa giác vector trên bản đồ; xuất bản đồ PNG có chú giải, thống kê, mũi tên bắc, thước tỉ lệ; GeoJSON; GeoTIFF phân loại; CSV.
   ② Điện thoại (≤ 760 px): mọi bảng nổi và hộp thoại rộng vừa màn hình (bảng 500 – 520 px cũ tràn ra ngoài), ô chọn, ô nhập, bảng số
     liệu không đẩy bề ngang, nhãn dài xuống dòng, cột nhãn của lưới hai cột ≤ 38 %, bảng nổi nằm trên các nút nổi; khi mở một bảng nổi
     tấm dưới tự thu về mức thấp nhất để bảng dùng gần hết chiều cao, đóng hết bảng thì trả lại mức cũ. */
const A2BU = {o: Object.assign({vung: "nhin", nen: "nen", ban: "", z: "auto", cat: true, osm: false, buoc: "11", mo: 0.85, phu: true, vec: false, coGian: true, khung: true, tay: true}, ls("laymau_hp_a2b_v1") || {}),
  ts: ls("laymau_hp_a2b_ts_v1") || {}, nha: [], S: null, anh: null, tok: 0, chay: false, lop: null, vecLop: null, nhaLop: null, mau: false, mauDau: null, km: null, ve: false, cv: {}};
const a2b$ = id => document.getElementById(id);
const A2B_MAU_TG = [[230, 230, 225], [214, 96, 77], [60, 120, 220], [200, 200, 200], [70, 170, 60], [35, 35, 35], [170, 120, 160]];
const A2B_MAU = {duong: "#F0EEEA", do: "#E4B6A0", xanh: "#B0C4E6", sang: "#D8D3CC", cay: "#C4E2B2", vienNha: "#695C54", vienCay: "#8CBE76"};
const A2B_LOP = [["duong", "Đường, sân bãi, đất trống"], ["do", "Nhà mái ngói, tôn đỏ"], ["xanh", "Nhà mái tôn xanh"], ["sang", "Nhà mái bằng, sáng, xám"], ["cay", "Tán cây xanh"]];
const A2B_LOP_TG = ["đường, sân bãi, đất trống", "mái đỏ, nâu", "mái tôn xanh lam", "mái sáng", "cây", "bóng đổ", "mái xám"];
const A2B_BUOC = [["0", "0. Ảnh đầu vào"], ["1", "1. Khảo sát màu (K-means 10 cụm)"], ["3", "3. Làm mờ Gauss"], ["3h", "3. Kênh H"], ["3s", "3. Kênh S"], ["3v", "3. Kênh V"],
  ["4", "4. Phân loại theo luật ngưỡng"], ["5", "5. Siêu điểm ảnh SLIC"], ["6", "6. Bỏ phiếu theo siêu điểm ảnh"], ["7", "7. Gán bóng đổ"], ["7r", "7. Mật độ cây ρ"],
  ["8", "8. Làm sạch hình thái học"], ["9", "9. Khối nhà, lấp lỗ, số hoá tay"], ["10", "10. Đa giác hoá"], ["11", "11. Bản đồ"]];
const A2B_TS = [["", "Làm mờ", [["mo", "cửa sổ Gauss (px)"]]],
  ["xam", "Mái xám", [["s", "S <"], ["v0", "V >"], ["v1", "V <"]]], ["bong", "Bóng đổ", [["v", "V <"]]], ["cay", "Cây", [["h0", "H ≥"], ["h1", "H ≤"], ["s", "S >"], ["v", "V <"]]],
  ["sang", "Mái sáng", [["v", "V >"], ["s", "S <"]]], ["xanh", "Mái xanh lam", [["h0", "H ≥"], ["h1", "H ≤"], ["s", "S >"], ["v", "V >"]]],
  ["do", "Mái đỏ, nâu", [["hLo", "H ≤"], ["hHi", "hoặc H ≥"], ["s", "S >"], ["v", "V >"]]],
  ["slic", "SLIC", [["k", "số siêu điểm ảnh k"], ["m", "hệ số chặt m"], ["sigma", "σ"], ["lap", "số vòng lặp"]]],
  ["phieu", "Bỏ phiếu", [["toi", "p cây + p bóng >"], ["cay", "p cây >"], ["doMax", "p mái đỏ <"], ["mai", "giữ mái khi p >"]]],
  ["bong2", "Gán bóng", [["cs", "cửa sổ (px)"], ["cay", "mật độ cây >"]]],
  ["mai", "Mái", [["dong", "đóng (px)"], ["mo", "mở (px)"], ["dt", "diện tích tối thiểu (px)"]]],
  ["cay2", "Tán cây", [["dong", "đóng (px)"], ["mo", "mở (px)"], ["dt", "diện tích tối thiểu (px)"], ["sigma", "làm trơn σ"]]],
  ["khoi", "Khối nhà", [["dong", "đóng (px)"], ["mo", "mở (px)"], ["dt", "diện tích tối thiểu (px)"], ["lo", "lấp lỗ dưới (px)"], ["loCay", "tỉ lệ cây trong lỗ <"], ["mo2", "mở sau khi lấp (px)"]]],
  ["dg", "Đa giác hoá", [["dtMai", "mái từ (px)"], ["dtKhoi", "khối nhà từ (px)"], ["chuNhat", "độ chữ nhật >"], ["eps", "ε = hệ số × chu vi"], ["eMin", "ε ≥ (px)"], ["eMax", "ε ≤ (px)"]]]];
const A2B_TOI_DA = 4.2e6, A2B_NEN_TU = 2.6e6, A2B_M_CHUAN = 0.28, A2B_N_CHUAN = 2163 * 1328;   // ngưỡng theo điểm ảnh của tài liệu: ảnh 2163 × 1328 cỡ mức 19 (≈ 0,28 m)
const A2B_CH = {toiDa: A2B_TOI_DA, loi: 1400, le: 128, xem: 4.2e6, dai: 4e6};   // 3.28.1: ảnh lớn hơn toiDa chia phần (lõi ≤ loi, lề le điểm ảnh); xem trước thu về ≤ xem; ghép ảnh nền theo dải ≤ dai điểm ảnh
function a2bTran() {                                      // số điểm ảnh tối đa giữ được trong bộ nhớ (lúc cao nhất ≈ 35 byte mỗi điểm ảnh)
  if (A2B_CH.tran) return A2B_CH.tran;
  const nv = navigator, mem = nv.deviceMemory, dd = (typeof isMobile === "function" && isMobile()) || /Android|iPhone|iPad|Mobile/i.test(nv.userAgent || "");
  let t = mem == null ? (dd ? 8e6 : 24e6) : mem >= 8 ? 32e6 : mem >= 4 ? 16e6 : 6e6; if (dd) t = Math.min(t, 12e6); return t;
}
function a2bChiaO(w, h) {                                 // lưới phần: lõi ≤ loi × loi chia đều, mỗi phần = lõi + lề (cắt ở biên ảnh)
  const C = A2B_CH, nx = Math.ceil(w / C.loi), ny = Math.ceil(h / C.loi), cw = Math.ceil(w / nx), ch = Math.ceil(h / ny), ds = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const cx0 = i * cw, cy0 = j * ch, cx1 = Math.min(w, cx0 + cw), cy1 = Math.min(h, cy0 + ch), x0 = Math.max(0, cx0 - C.le), y0 = Math.max(0, cy0 - C.le);
    ds.push({x0, y0, w: Math.min(w, cx1 + C.le) - x0, h: Math.min(h, cy1 + C.le) - y0, cx0, cy0, cx1, cy1}); }
  return ds;
}
function a2bZVua(bb, z) { for (let q = z - 1; q >= 13; q--) { const k = a2bKhung(bb, q); if (k.w * k.h <= a2bTran()) return q; } return 13; }   // mức lớn nhất còn vừa bộ nhớ
function a2bHeSo(I) {                                    // hệ số cỡ: điểm ảnh chuẩn / điểm ảnh thật (chỉ ảnh có toạ độ)
  if (!A2BU.o.coGian || !I || !I.g) return null; const m = I.g.res * Math.cos(I.lat * Math.PI / 180); return Math.max(0.2, Math.min(2, A2B_M_CHUAN / m)); }
function a2bCoGian(ts, f, N) {                           // co các tham số kích thước theo f: cửa sổ × f (lẻ), diện tích × f², SLIC giữ cỡ siêu điểm ảnh
  const o = A2B.tron(ts), le = v => Math.max(1, 2 * Math.round((v * f - 1) / 2) + 1), f2 = f * f;
  o.mo = Math.max(3, le(o.mo)); o.slic.k = Math.max(50, Math.round(N / Math.pow(Math.sqrt(A2B_N_CHUAN / o.slic.k) * f, 2))); o.bong2.cs = le(o.bong2.cs);
  ["dong", "mo"].forEach(k => { o.mai[k] = le(o.mai[k]); o.cay2[k] = le(o.cay2[k]); o.khoi[k] = le(o.khoi[k]); }); o.khoi.mo2 = le(o.khoi.mo2);
  o.mai.dt *= f2; o.cay2.dt *= f2; o.khoi.dt *= f2; o.khoi.lo *= f2; o.dg.dtMai *= f2; o.dg.dtKhoi *= f2;
  o.cay2.sigma *= f; o.dg.eMin *= f; o.dg.eMax *= f; o.kyHieu.buoc *= f; o.kyHieu.co = le(o.kyHieu.co); return o;
}
function a2bLuu() { ls("laymau_hp_a2b_v1", A2BU.o); ls("laymau_hp_a2b_ts_v1", A2BU.ts); }
function a2bTT(s) { const e = a2b$("a2bTT"); if (e) e.textContent = s || ""; }
function a2bTien(f) { const e = a2b$("a2bTien"); if (e) { e.hidden = f == null; e.firstChild.style.width = Math.round(100 * Math.max(0, Math.min(1, f || 0))) + "%"; } }
function a2bNghi() { return new Promise(r => setTimeout(r, 0)); }
function a2bDung(tok) { if (tok !== A2BU.tok) throw Object.assign(new Error("dừng"), {dung: true}); }

/* ---------------- khung ảnh, ô bản đồ ---------------- */
function a2bKhung(bb, z) {                                // khung điểm ảnh của mức z (Web Mercator) phủ bb
  const res = 2 * XB_R / (256 * Math.pow(2, z)), e = 1e-6, px0 = Math.floor((bb[0] + XB_R) / res + e), px1 = Math.ceil((bb[2] + XB_R) / res - e), py0 = Math.floor((XB_R - bb[3]) / res + e), py1 = Math.ceil((XB_R - bb[1]) / res - e);   // e: biên khung nhìn ở mức nguyên trùng biên điểm ảnh
  return {z, res, px0, py0, w: Math.max(1, px1 - px0), h: Math.max(1, py1 - py0), x0: -XB_R + px0 * res, y1: XB_R - py0 * res};
}
function a2bZ(bb) { if (A2BU.o.z !== "auto") return +A2BU.o.z; for (let z = 19; z >= 13; z--) { const k = a2bKhung(bb, z); if (k.w * k.h <= A2B_NEN_TU) return z; } return 13; }
function a2bVung() { return tgVung(A2BU.o.vung); }
function a2bCoHien() {
  const e = a2b$("a2bCo"); if (!e) return; if (A2BU.o.nen === "tep") { e.textContent = ""; return; }
  const V = a2bVung(), z = a2bZ(V.bb), k = a2bKhung(V.bb, z), lat = CORE.m2ll((V.bb[0] + V.bb[2]) / 2, (V.bb[1] + V.bb[3]) / 2)[1], m = k.res * Math.cos(lat * Math.PI / 180), N = k.w * k.h, tran = a2bTran();
  e.textContent = T("mức {z}: {w} × {h} điểm ảnh, {m} m/điểm ảnh", {z, w: k.w, h: k.h, m: m.toFixed(2)}) +
    (N > tran ? " · " + T("vượt sức bộ nhớ máy này (tối đa khoảng {t} triệu điểm ảnh): chọn mức {z2} hoặc vùng nhỏ hơn", {t: (tran / 1e6).toFixed(tran < 1e7 ? 1 : 0), z2: a2bZVua(V.bb, z)})
      : N > A2B_CH.toiDa ? " · " + T("sẽ chia thành {n} phần, xử lý lần lượt rồi ghép lại", {n: a2bChiaO(k.w, k.h).length}) : "");
  e.classList.toggle("a2b-qua", N > tran);
}
function a2bLopNen() {                                    // lớp lấy ô ảnh
  const o = A2BU.o;
  if (o.nen === "now") return new WaybackLayer("now", {maxZoom: 21, maxNativeZoom: 19});
  if (o.nen === "wb") { const r = REL.find(q => String(q[1]) === String(o.ban)) || REL[REL.length - 1]; return new WaybackLayer(r[1], {maxZoom: 21, maxNativeZoom: 19}); }
  return typeof base !== "undefined" && base ? base : new WaybackLayer("now", {maxZoom: 21, maxNativeZoom: 19});
}
function a2bTenNen(l) {
  if (l instanceof WaybackLayer) return l._rel === "now" ? T("Esri World Imagery (mới nhất)") : T("Esri World Imagery Wayback, bản {d}", {d: (REL.find(q => String(q[1]) === String(l._rel)) || ["?"])[0]});
  const s = a2b$("selBase"); return s ? s.selectedOptions[0].textContent.trim() : T("ảnh nền");
}
async function a2bLayAnh(tok, kh) {                       // kh: khung cố định khi mở lại kết quả đã lưu {k, nen, mp, cat, ten, vungMa}
  if (!kh && A2BU.o.nen === "tep") { if (!A2BU.tep) throw new Error(T("chưa chọn tệp ảnh")); return A2BU.tep; }
  const V = kh ? {bb: null, mp: kh.mp, ten: kh.ten} : a2bVung(), k = kh ? Object.assign({}, kh.k) : a2bKhung(V.bb, a2bZ(V.bb)), z = k.z, N0 = k.w * k.h, tran = a2bTran();
  if (N0 > tran) throw new Error(T("khung {w} × {h} điểm ảnh ({n} triệu) vượt sức bộ nhớ máy này (tối đa khoảng {t} triệu): chọn mức {z2} hoặc vùng nhỏ hơn", {w: k.w, h: k.h, n: (N0 / 1e6).toFixed(1), t: (tran / 1e6).toFixed(tran < 1e7 ? 1 : 0), z2: V.bb ? a2bZVua(V.bb, z) : Math.max(13, z - 1)}));
  const l = kh ? a2bLopTheo(kh.nen) : a2bLopNen(), rgba = new Uint8ClampedArray(N0 * 4), cat = kh ? !!kh.cat : !!A2BU.o.cat;
  const tx0 = Math.floor(k.px0 / 256), tx1 = Math.floor((k.px0 + k.w - 1) / 256), ty0 = Math.floor(k.py0 / 256), ty1 = Math.floor((k.py0 + k.h - 1) / 256);
  const n = (tx1 - tx0 + 1) * (ty1 - ty0 + 1), hang = N0 <= A2B_CH.toiDa ? ty1 - ty0 + 1 : Math.max(1, Math.floor(A2B_CH.dai / (k.w * 256)));   // ảnh lớn: ghép theo dải
  let xong = 0, co = 0;
  for (let a = ty0; a <= ty1; a += hang) {
    const b = Math.min(ty1, a + hang - 1), y0 = Math.max(k.py0, a * 256), y1 = Math.min(k.py0 + k.h, (b + 1) * 256), cv = document.createElement("canvas"); cv.width = k.w; cv.height = y1 - y0;
    const x = cv.getContext("2d"), viec = [], co0 = co;
    for (let ty = a; ty <= b; ty++) for (let tx = tx0; tx <= tx1; tx++) viec.push(async () => {
      if (tok !== A2BU.tok) return; let im = null; try { im = await xbO(l, {x: tx, y: ty, z}); } catch (e) { im = null; }
      if (im && x) { x.drawImage(im, tx * 256 - k.px0, ty * 256 - y0, 256, 256); co++; }
      xong++; a2bTien(xong / n); a2bTT(T("ghép ô ảnh nền: {i}/{n}", {i: xong, n}));
    });
    await xbHang(viec, 6); a2bDung(tok);
    if (co > co0) { let id; try { id = x.getImageData(0, 0, k.w, y1 - y0); } catch (e) { throw new Error(T("trình duyệt không cho đọc điểm ảnh của ảnh nền này: chọn «Esri mới nhất» hoặc một bản Wayback.")); }
      rgba.set(id.data.length === (y1 - y0) * k.w * 4 ? id.data : id.data.subarray(0, (y1 - y0) * k.w * 4), (y0 - k.py0) * k.w * 4); }
  }
  a2bTien(null);
  if (!co) throw new Error(T("không đọc được ô ảnh nào: ảnh nền này không cho đọc điểm ảnh (Google). Chọn «Esri mới nhất» hoặc một bản Wayback."));
  const g = {x0: k.x0, y1: k.y1, res: k.res, w: k.w, h: k.h, bb: [k.x0, k.y1 - k.h * k.res, k.x0 + k.w * k.res, k.y1]};
  const N = k.w * k.h, vung = new Uint8Array(N); let thieu = 0;
  for (let i = 0; i < N; i++) { vung[i] = rgba[i * 4 + 3] > 0 ? 1 : 0; if (!vung[i]) thieu++; }
  if (cat && V.mp && V.mp.length) {                     // cắt theo ranh giới; toạ độ liên tục: điểm ảnh i phủ [i, i + 1)
    const R = A2B.toDaGiac(V.mp.map(pg => pg.map(r => r.map(q => { const m = CORE.to3857(q[0], q[1]); return [(m[0] - g.x0) / g.res, (g.y1 - m[1]) / g.res]; }))), k.w, k.h);
    for (let i = 0; i < N; i++) vung[i] &= R[i]; }
  const p0 = CORE.m2ll(g.bb[0], g.bb[1]), p1 = CORE.m2ll(g.bb[2], g.bb[3]);
  return {rgba, w: k.w, h: k.h, g, z, vung, thieu, nguon: a2bTenNen(l), ten: V.ten, bbLL: [p0[0], p0[1], p1[0], p1[1]], lat: (p0[1] + p1[1]) / 2,
    k, nen: a2bNenTT(l), vungMa: kh ? kh.vungMa : A2BU.o.vung, cat, mp: cat && V.mp && V.mp.length ? V.mp : null, tLay: new Date().toISOString()};
}
function a2bNenTT(l) {                                    // nguồn ảnh để ghi siêu dữ liệu và lấy lại đúng ảnh khi mở lại kết quả
  if (l instanceof WaybackLayer) return {kieu: l._rel === "now" ? "now" : "wb", ban: l._rel, ten: a2bTenNen(l), ngay: l._rel === "now" ? null : (REL.find(q => String(q[1]) === String(l._rel)) || [null])[0]};
  return {kieu: "nen", ten: a2bTenNen(l)};
}
function a2bLopTheo(nen) { return nen && nen.ban ? new WaybackLayer(nen.ban === "now" ? "now" : nen.ban, {maxZoom: 21, maxNativeZoom: 19}) : a2bLopNen(); }
function a2bDuKien() {                                    // khung và nguồn sẽ lấy theo lựa chọn hiện tại (chưa tải ô ảnh)
  if (A2BU.o.nen === "tep") return {k: null, nen: {kieu: "tep"}};
  const V = a2bVung(), l = a2bLopNen(); return {k: a2bKhung(V.bb, a2bZ(V.bb)), nen: {kieu: l instanceof WaybackLayer ? (l._rel === "now" ? "now" : "wb") : "nen", ban: l instanceof WaybackLayer ? l._rel : undefined}, cat: !!A2BU.o.cat, vungMa: A2BU.o.vung};
}
function a2bAnhKhop() {                                   // ảnh đã lấy còn đúng lựa chọn hiện tại (vùng, mức phóng, nguồn, cắt ranh giới)?
  const I = A2BU.anh; if (!I) return false; if (A2BU.o.nen === "tep") return I === A2BU.tep; if (!I.k) return false;
  let d; try { d = a2bDuKien(); } catch (e) { return false; }
  return ["z", "px0", "py0", "w", "h"].every(f => d.k[f] === I.k[f]) && d.nen.kieu === (I.nen && I.nen.kieu) && String(d.nen.ban) === String(I.nen && I.nen.ban) && d.cat === !!I.cat && d.vungMa === I.vungMa;
}
async function a2bLayVao(tok, kh) {                        // lấy ảnh vào phiên làm việc; kết quả luật màu của ảnh cũ không còn dùng được
  const du = kh ? {k: kh.k, nen: kh.nen} : a2bDuKien();
  if (!kh && A2BU.o.nen === "tep" && !A2BU.tep) throw new Error(T("chưa chọn tệp ảnh"));
  if (du.k && du.k.w * du.k.h > a2bTran()) return a2bLayAnh(tok, kh);   // báo vượt bộ nhớ, giữ nguyên ảnh cũ
  const cung = typeof a2bkTruocLay === "function" ? await a2bkTruocLay(du, !!kh) : false;   // 3.29: tự lưu kết quả đang làm nếu sắp sang ảnh khác
  A2BU.anh = null; A2BU.S = null; A2BU.S0 = null; A2BU.cv = {}; a2bKQ();               // giải phóng ảnh và kết quả cũ trước khi lấy ảnh mới
  a2bTT(T("lấy ảnh nền…")); const I = await a2bLayAnh(tok, kh); a2bDung(tok);
  A2BU.anh = I; if (typeof a2bkSauLay === "function") a2bkSauLay(I, cung, !!kh); a2bAnhTTVe(); return I;
}
async function a2bLay() {                                  // 📷 chỉ lấy ảnh: dùng được mô hình EdgeTAM, lấy mẫu màu, số hoá tay ngay; luật màu chạy sau bằng ▶
  const tok = ++A2BU.tok; A2BU.chay = true; a2bNut();
  try { const I = await a2bLayVao(tok); a2bTT(T("đã lấy ảnh {w} × {h} điểm ảnh: dùng mô hình EdgeTAM ngay, hoặc bấm ▶ để chạy luật màu", {w: I.w, h: I.h})); a2bKQ(); }
  catch (e) { if (e.dung) a2bTT(T("đã dừng")); else { a2bTT(T("lỗi: {e}", {e: e.message || String(e)})); msg(e.message || String(e), "er", 6000); } }
  finally { if (tok === A2BU.tok) { A2BU.chay = false; a2bNut(); a2bTien(null); } }
}
function a2bS0() {                                         // ảnh đã lấy nhưng chưa chạy luật màu: chỉ xem ảnh gốc và khảo sát màu
  const I = A2BU.anh; if (!I) return null;
  if (!A2BU.S0 || A2BU.S0.I !== I) A2BU.S0 = {w: I.w, h: I.h, N: I.w * I.h, g: I.g, vung: I.vung, I, chiAnh: true};
  return A2BU.S0;
}
function a2bAnhTTVe() {
  const e = a2b$("a2bAnhTT"); if (!e) return; const I = A2BU.anh; if (!I) { e.textContent = T("chưa lấy ảnh"); return; }
  let s = T("Ảnh đã lấy: {w} × {h} điểm ảnh", {w: I.w, h: I.h}) + (I.g ? ", " + T("mức") + " " + I.z + ", " + (I.g.res * Math.cos(I.lat * Math.PI / 180)).toFixed(2) + " m/" + T("điểm ảnh") : "") + " · " + I.nguon;
  if (!a2bAnhKhop()) s += " · " + T("lựa chọn hiện tại khác ảnh này: ▶ sẽ lấy ảnh mới trước khi chạy");
  e.textContent = s;
}
async function a2bMaiNhanh(I, tien) {                      // 3.29: mặt nạ mái nhanh (③ làm mờ, HSV; ④ luật ngưỡng) làm gợi ý cho mô hình khi chưa chạy luật màu
  if (I.maiNhanh) return I.maiNhanh;
  const w = I.w, h = I.h, N = w * h, f = a2bHeSo(I), ts = f ? a2bCoGian(A2BU.ts, f, N) : A2B.tron(A2BU.ts), m = new Uint8Array(N);
  const ds = N > A2B_CH.toiDa ? a2bChiaO(w, h) : [{x0: 0, y0: 0, w, h, cx0: 0, cy0: 0, cx1: w, cy1: h}];
  for (let p = 0; p < ds.length; p++) {
    const o = ds[p], tn = o.w * o.h, sub = new Uint8ClampedArray(tn * 4);
    for (let y = 0; y < o.h; y++) sub.set(I.rgba.subarray(((o.y0 + y) * w + o.x0) * 4, ((o.y0 + y) * w + o.x0 + o.w) * 4), y * o.w * 4);
    const hv = A2B.hsv(A2B.moRGB(A2B.rgb3(sub, tn), o.w, o.h, ts.mo), tn), cl = A2B.phanLoai(hv.H, hv.S, hv.V, tn, ts);
    for (let y = o.cy0; y < o.cy1; y++) for (let x = o.cx0; x < o.cx1; x++) { const c = cl[(y - o.y0) * o.w + x - o.x0], i = y * w + x; m[i] = (c === 1 || c === 2 || c === 3 || c === 6) && (!I.vung || I.vung[i]) ? 1 : 0; }
    if (tien) tien((p + 1) / ds.length); await a2bNghi();
  }
  return (I.maiNhanh = m);
}
function a2bTep(f) {                                      // ảnh chụp tải lên (không toạ độ)
  return new Promise((ok, no) => { const u = URL.createObjectURL(f), im = new Image();
    im.onload = () => { let w = im.naturalWidth, h = im.naturalHeight; const k = Math.min(1, Math.sqrt(a2bTran() / (w * h))); w = Math.max(1, Math.round(w * k)); h = Math.max(1, Math.round(h * k));
      const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); x.drawImage(im, 0, 0, w, h); URL.revokeObjectURL(u);
      const id = x.getImageData(0, 0, w, h); ok({rgba: id.data, w, h, g: null, vung: null, nguon: f.name, ten: f.name}); };
    im.onerror = () => no(new Error(T("không đọc được tệp ảnh"))); im.src = u; });
}
/* nhà OpenStreetMap trong khung (FlatGeobuf của bộ dữ liệu, không có thì Overpass khi khung nhỏ) */
async function a2bOSMNha(bbLL) {
  if (typeof osmDef !== "function") return [];
  const def = osmDef("nha"), out = [], them = fs => fs.forEach(f => { const gm = f.geometry; if (!gm) return; (gm.type === "Polygon" ? [gm.coordinates] : gm.type === "MultiPolygon" ? gm.coordinates : []).forEach(pg => out.push(pg)); });
  try {
    if (def.duong_dan && typeof CORE.dataUrl === "function") { const url = CORE.dataUrl(CFG, def.duong_dan);
      for (const o of osmO(bbLL)) them(await osmNapFgb("nha", url, o)); }
    else { if ((bbLL[2] - bbLL[0]) * (bbLL[3] - bbLL[1]) > 0.02) throw new Error(T("khung quá rộng cho Overpass: phóng to thêm")); them(await osmNapOverpass("nha", bbLL)); }
  } catch (e) { msg(T("không tải được nhà OpenStreetMap: {e}", {e: e.message || e}), "wa", 5000); return []; }
  return out;
}
function a2bNhaPx(I) {                                     // nhà số hoá tay và nhà OSM -> toạ độ điểm ảnh của ảnh I
  if (!I.g) return []; const g = I.g, P = q => { const m = CORE.to3857(q[0], q[1]); return [(m[0] - g.x0) / g.res, (g.y1 - m[1]) / g.res]; };
  return A2BU.nha.map(r => [r.map(P)]).concat(A2BU.o.osm && I.osm ? I.osm.map(pg => pg.map(r => r.map(P))) : []);
}

/* ---------------- chạy quy trình ---------------- */
async function a2bChay(tu) {
  const tok = ++A2BU.tok; A2BU.chay = true; a2bNut(); const t0 = Date.now();
  try {
    if (!tu || !A2BU.anh) { await a2bLayVao(tok); tu = 3; }
    const I = A2BU.anh, w = I.w, h = I.h, N = w * h, f = a2bHeSo(I), ts = f ? a2bCoGian(A2BU.ts, f, N) : A2B.tron(A2BU.ts);
    if (!A2BU.S || A2BU.S.I !== I) tu = Math.min(tu, 3);   // kết quả cũ thuộc ảnh khác: chạy lại từ đầu
    let S = tu <= 3 ? {w, h, N, g: I.g, vung: I.vung, I} : A2BU.S; S.ts = ts; S.tsNguoi = JSON.parse(JSON.stringify(A2BU.ts)); S.coGian = !!A2BU.o.coGian;
    const buoc = async (s, f) => { a2bTT(s); await a2bNghi(); a2bDung(tok); f(); };
    if (tu <= 3 && N > A2B_CH.toiDa) { if (A2BU.S && A2BU.S !== S) { A2BU.S = null; A2BU.cv = {}; } await a2bChayPhan(S, I, ts, tok); }   // ảnh lớn: ③–⑧ từng phần
    else if (tu <= 3) {
      await buoc(T("③ làm mờ Gauss, đổi sang HSV…"), () => { S.rgb = A2B.rgb3(I.rgba, N); S.rgbM = A2B.moRGB(S.rgb, w, h, ts.mo); S.hsv = A2B.hsv(S.rgbM, N); });
      await buoc(T("④ phân loại theo luật ngưỡng…"), () => { S.cls = A2B.phanLoai(S.hsv.H, S.hsv.S, S.hsv.V, N, ts); });
      await buoc(T("⑤ SLIC: chuẩn bị…"), () => { S.st = A2B.slicTao(A2B.lab(S.rgb, N), w, h, ts); });
      while (S.st.lap < S.st.lapMax) { a2bTT(T("⑤ SLIC: vòng {i}/{n}…", {i: S.st.lap + 1, n: S.st.lapMax})); a2bTien(S.st.lap / S.st.lapMax); await a2bNghi(); a2bDung(tok); A2B.slicLap(S.st); }
      a2bTien(null);
      await buoc(T("⑤ SLIC: gộp mảnh rời…"), () => { const r = A2B.slicXong(S.st); S.seg = r.seg; S.nSeg = r.n; delete S.st; });
      await buoc(T("⑥ bỏ phiếu theo siêu điểm ảnh…"), () => { S.cl6 = A2B.boPhieu(S.seg, S.nSeg, S.cls, N, ts); });
      await buoc(T("⑦ gán bóng đổ…"), () => { const r = A2B.ganBong(S.cl6, w, h, ts); S.cl7 = r.cl; S.rho = r.rho; S.sangCay = r.sangCay; S.sangDuong = r.sangDuong; });
      await buoc(T("⑧ làm sạch hình thái học…"), () => { const r = A2B.lamSach(S.cl7, w, h, ts); S.mai = r.mai; S.cay = r.cay; });
    }
    if (A2BU.o.osm && I.g && !I.osm) { a2bTT(T("tải nhà OpenStreetMap…")); I.osm = await a2bOSMNha(I.bbLL); a2bDung(tok); }
    await buoc(T("⑨ khối nhà, lấp lỗ, số hoá tay…"), () => { const th = a2bNhaPx(I), r = A2B.khoiNha(S.mai, S.cl7, w, h, ts, th.length ? th : null);
      S.khoi = r.khoi; S.lap = r.lap; S.nLo = r.nLo; S.dtLo = r.dtLo; S.tay = r.tay; S.dtTay = r.dtTay; S.nTay = A2BU.nha.length; S.nOSM = A2BU.o.osm && I.osm ? I.osm.length : 0; });
    await buoc(T("⑩ đa giác hoá ranh giới nhà…"), () => { S.dg = {khoi: A2B.daGiacHoa(S.khoi, w, h, ts.dg.dtKhoi, ts), mai: {1: A2B.daGiacHoa(S.mai[1], w, h, ts.dg.dtMai, ts), 2: A2B.daGiacHoa(S.mai[2], w, h, ts.dg.dtMai, ts)}}; });
    await buoc(T("⑪ vẽ bản đồ…"), () => { S.kyHieu = A2B.kyHieuCay(S.cay, w, h, ts); S.lop = A2B.lopCuoi(S); S.tk = A2B.thongKe(S.lop, N); });
    S.ms = Date.now() - t0; S.f = f; A2BU.S = S; A2BU.cv = {}; a2bTT(T("xong: {w} × {h} điểm ảnh, {s} s", {w, h, s: (S.ms / 1000).toFixed(1)}) + (S.phan > 1 ? " · " + T("{n} phần", {n: S.phan}) : ""));
    a2bKQ(); if (typeof a2bkDoi === "function") a2bkDoi("luat");
  } catch (e) { if (e.dung) a2bTT(T("đã dừng")); else { a2bTT(T("lỗi: {e}", {e: e.message || String(e)})); msg(e.message || String(e), "er", 6000); } }
  finally { if (tok === A2BU.tok) { A2BU.chay = false; a2bNut(); a2bTien(null); } }
}

/* ---------------- 3.28.1: ảnh lớn chia phần ---------------- */
async function a2bChayPhan(S, I, ts, tok) {                 // bước ③–⑧ từng phần (lõi + lề), chép lõi vào ảnh lớn; ⑨–⑪ sau đó chạy trên cả ảnh
  const w = S.w, h = S.h, N = S.N, ds = a2bChiaO(w, h), G = a2bLuoi(S), n2 = G.N, np = ds.length;
  S.cl7 = new Uint8Array(N); S.mai = {1: new Uint8Array(N), 2: new Uint8Array(N), 3: new Uint8Array(N)}; S.cay = new Uint8Array(N);
  S.pv = {rgbM: new Uint8Array(n2 * 3), H: new Uint8Array(n2), S: new Uint8Array(n2), V: new Uint8Array(n2), cls: new Uint8Array(n2), cl6: new Uint8Array(n2), B: new Uint8Array(n2), rho: new Uint8Array(n2)};
  S.nSeg = 0; S.sangCay = 0; S.sangDuong = 0; S.phan = np;
  for (let p = 0; p < np; p++) {
    const o = ds[p], tw = o.w, th = o.h, tn = tw * th, Q = {}, ten = s2 => T("phần {i}/{n}", {i: p + 1, n: np}) + " · " + s2;
    const tsP = Object.assign({}, ts, {slic: Object.assign({}, ts.slic, {k: Math.max(20, Math.round(ts.slic.k * tn / N))})});   // giữ cỡ siêu điểm ảnh như khi chạy cả ảnh
    const buoc = async (s2, f) => { a2bTT(ten(s2)); a2bTien(p / np); await a2bNghi(); a2bDung(tok); f(); };
    await buoc(T("③ làm mờ Gauss, đổi sang HSV…"), () => { const sub = new Uint8ClampedArray(tn * 4);
      for (let y = 0; y < th; y++) sub.set(I.rgba.subarray(((o.y0 + y) * w + o.x0) * 4, ((o.y0 + y) * w + o.x0 + tw) * 4), y * tw * 4);
      Q.rgb = A2B.rgb3(sub, tn); Q.rgbM = A2B.moRGB(Q.rgb, tw, th, tsP.mo); Q.hsv = A2B.hsv(Q.rgbM, tn); });
    await buoc(T("④ phân loại theo luật ngưỡng…"), () => { Q.cls = A2B.phanLoai(Q.hsv.H, Q.hsv.S, Q.hsv.V, tn, tsP); });
    await buoc(T("⑤ SLIC: chuẩn bị…"), () => { Q.st = A2B.slicTao(A2B.lab(Q.rgb, tn), tw, th, tsP); });
    while (Q.st.lap < Q.st.lapMax) { a2bTT(ten(T("⑤ SLIC: vòng {i}/{n}…", {i: Q.st.lap + 1, n: Q.st.lapMax}))); a2bTien((p + 0.2 + 0.5 * Q.st.lap / Q.st.lapMax) / np); await a2bNghi(); a2bDung(tok); A2B.slicLap(Q.st); }
    await buoc(T("⑤ SLIC: gộp mảnh rời…"), () => { const r = A2B.slicXong(Q.st); Q.seg = r.seg; Q.nSeg = r.n; delete Q.st; });
    await buoc(T("⑥ bỏ phiếu theo siêu điểm ảnh…"), () => { Q.cl6 = A2B.boPhieu(Q.seg, Q.nSeg, Q.cls, tn, tsP); });
    await buoc(T("⑦ gán bóng đổ…"), () => { const r = A2B.ganBong(Q.cl6, tw, th, tsP); Q.cl7 = r.cl; Q.rho = r.rho; });
    await buoc(T("⑧ làm sạch hình thái học…"), () => { const r = A2B.lamSach(Q.cl7, tw, th, tsP); Q.mai = r.mai; Q.cay = r.cay; });
    await buoc(T("ghép vào ảnh lớn…"), () => a2bGhepPhan(S, o, Q, G));
  }
  a2bTien(null);
}
function a2bGhepPhan(S, o, Q, G) {                          // chép lõi của phần vào ảnh lớn; ảnh từng bước chép vào lưới xem trước
  const w = S.w, tw = o.w, P = S.pv, da = new Uint8Array(Q.nSeg + 1);
  for (let y = o.cy0; y < o.cy1; y++) { let i = y * w + o.cx0, j = (y - o.y0) * tw + o.cx0 - o.x0;
    for (let x = o.cx0; x < o.cx1; x++, i++, j++) { const c7 = Q.cl7[j]; S.cl7[i] = c7; S.mai[1][i] = Q.mai[1][j]; S.mai[2][i] = Q.mai[2][j]; S.mai[3][i] = Q.mai[3][j]; S.cay[i] = Q.cay[j];
      if (Q.cl6[j] === 5) { if (c7 === 4) S.sangCay++; else if (c7 === 0) S.sangDuong++; }
      if (!da[Q.seg[j]]) { da[Q.seg[j]] = 1; S.nSeg++; } } }
  const X = G.sx, Y = G.sy, j0 = (u, v) => (Y[v] - o.y0) * tw + X[u] - o.x0;
  let u0 = 0, u1 = G.w; while (u0 < G.w && X[u0] < o.cx0) u0++; while (u1 > u0 && X[u1 - 1] >= o.cx1) u1--;
  for (let v = 0; v < G.h; v++) { if (Y[v] < o.cy0 || Y[v] >= o.cy1) continue;
    for (let u = u0; u < u1; u++) { const q = v * G.w + u, j = j0(u, v), sg = Q.seg[j];
      P.rgbM[q * 3] = Q.rgbM[j * 3]; P.rgbM[q * 3 + 1] = Q.rgbM[j * 3 + 1]; P.rgbM[q * 3 + 2] = Q.rgbM[j * 3 + 2]; P.H[q] = Q.hsv.H[j]; P.S[q] = Q.hsv.S[j]; P.V[q] = Q.hsv.V[j];
      P.cls[q] = Q.cls[j]; P.cl6[q] = Q.cl6[j]; P.rho[q] = Math.round(255 * Q.rho[j]);
      P.B[q] = (u + 1 < G.w && X[u + 1] < o.x0 + tw && Q.seg[j0(u + 1, v)] !== sg) || (v + 1 < G.h && Y[v + 1] < o.y0 + o.h && Q.seg[j0(u, v + 1)] !== sg) ? 1 : 0; } }
}
function a2bLuoi(S) {                                      // lưới xem trước: ảnh lớn hơn A2B_CH.xem điểm ảnh thu về (lấy mẫu điểm gần nhất)
  if (S.luoi) return S.luoi; const w = S.w, h = S.h, k = S.N > A2B_CH.xem ? Math.sqrt(A2B_CH.xem / S.N) : 1;
  const w2 = k < 1 ? Math.max(1, Math.round(w * k)) : w, h2 = k < 1 ? Math.max(1, Math.round(h * k)) : h, sx = new Int32Array(w2), sy = new Int32Array(h2);
  for (let u = 0; u < w2; u++) sx[u] = k < 1 ? Math.min(w - 1, Math.floor((u + 0.5) * w / w2)) : u;
  for (let v = 0; v < h2; v++) sy[v] = k < 1 ? Math.min(h - 1, Math.floor((v + 0.5) * h / h2)) : v;
  let idx = null; if (k < 1) { idx = new Int32Array(w2 * h2); for (let v = 0; v < h2; v++) for (let u = 0; u < w2; u++) idx[v * w2 + u] = sy[v] * w + sx[u]; }
  return (S.luoi = {w: w2, h: h2, N: w2 * h2, kx: w2 / w, ky: h2 / h, sx, sy, idx});
}

/* ---------------- ảnh từng bước ---------------- */
function a2bCanvasRGBA(d, w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); if (x) { const im = x.createImageData(w, h); im.data.set(d); x.putImageData(im, 0, 0); } return c; }
function a2bNgoai(S, d) { if (!S.vung) return d; const G = a2bLuoi(S), X = G.idx; for (let q = 0; q < G.N; q++) if (!S.vung[X ? X[q] : q]) { d[q * 4] = (d[q * 4] + 255 * 2) / 3; d[q * 4 + 1] = (d[q * 4 + 1] + 255 * 2) / 3; d[q * 4 + 2] = (d[q * 4 + 2] + 255 * 2) / 3; } return d; }
function a2bTu3(S, src, c, truc) {                          // ảnh màu (c kênh, 3 hoặc 4) -> RGBA trên lưới xem trước; truc: src đã ở lưới xem trước
  const G = a2bLuoi(S), n = G.N, X = truc ? null : G.idx, d = new Uint8ClampedArray(n * 4); c = c || 3;
  for (let q = 0; q < n; q++) { const i = (X ? X[q] : q) * c; d[q * 4] = src[i]; d[q * 4 + 1] = src[i + 1]; d[q * 4 + 2] = src[i + 2]; d[q * 4 + 3] = 255; } return d; }
function a2bAnhGoc(S) { return S.rgb ? a2bTu3(S, S.rgb, 3) : a2bTu3(S, S.I.rgba, 4); }
function a2bBangMau(S, cl, P, truc) { const G = a2bLuoi(S), n = G.N, X = truc ? null : G.idx, d = new Uint8ClampedArray(n * 4);
  for (let q = 0; q < n; q++) { const c = P[cl[X ? X[q] : q]] || [255, 255, 255]; d[q * 4] = c[0]; d[q * 4 + 1] = c[1]; d[q * 4 + 2] = c[2]; d[q * 4 + 3] = 255; } return d; }
function a2bHex(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function a2bVeBuoc(k) {
  const S = A2BU.S || a2bS0(); if (!S) return null; if (S.chiAnh && k !== "1") k = "0"; if (A2BU.cv[k]) return A2BU.cv[k];
  const G = a2bLuoi(S), w = G.w, h = G.h, N = G.N, X = G.idx, ix = q => X ? X[q] : q, P = S.pv; let d = null;   // P: ảnh từng bước đã thu về lưới xem trước (ảnh lớn chia phần)
  if (k === "0") d = a2bAnhGoc(S);
  else if (k === "1") { const km = a2bKM(); const Pm = km.cum.reduce((o, c) => { o[c.k] = c.rgb; return o; }, {}), dd = new Uint8ClampedArray(km.w * km.h * 4);
    for (let i = 0; i < km.w * km.h; i++) { const c = Pm[km.nhan[i]]; dd[i * 4] = c[0]; dd[i * 4 + 1] = c[1]; dd[i * 4 + 2] = c[2]; dd[i * 4 + 3] = 255; } return (A2BU.cv[k] = a2bCanvasRGBA(dd, km.w, km.h)); }
  else if (k === "3") d = P ? a2bTu3(S, P.rgbM, 3, true) : a2bTu3(S, S.rgbM, 3);
  else if (k === "3h" || k === "3s" || k === "3v") { const Hs = P || S.hsv, a = k === "3h" ? Hs.H : k === "3s" ? Hs.S : Hs.V, f = k === "3h" ? 255 / 179 : 1; d = new Uint8ClampedArray(N * 4); for (let q = 0; q < N; q++) { const v = a[P ? q : ix(q)] * f; d[q * 4] = d[q * 4 + 1] = d[q * 4 + 2] = v; d[q * 4 + 3] = 255; } }
  else if (k === "4") d = P ? a2bBangMau(S, P.cls, A2B_MAU_TG, true) : a2bBangMau(S, S.cls, A2B_MAU_TG);
  else if (k === "6") d = P ? a2bBangMau(S, P.cl6, A2B_MAU_TG, true) : a2bBangMau(S, S.cl6, A2B_MAU_TG);
  else if (k === "7") d = a2bBangMau(S, S.cl7, A2B_MAU_TG);
  else if (k === "5") { d = a2bAnhGoc(S); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = y * w + x;
      if (P ? P.B[q] : (x < w - 1 && S.seg[ix(q)] !== S.seg[ix(q + 1)]) || (y < h - 1 && S.seg[ix(q)] !== S.seg[ix(q + w)])) { d[q * 4] = 255; d[q * 4 + 1] = 220; d[q * 4 + 2] = 0; } } }
  else if (k === "7r") { const lut = typeof gsLut === "function" ? gsLut("viridis") : null; d = new Uint8ClampedArray(N * 4); for (let q = 0; q < N; q++) { const r = P ? P.rho[q] : Math.round(255 * S.rho[ix(q)]); if (lut) { d[q * 4] = lut[r * 3]; d[q * 4 + 1] = lut[r * 3 + 1]; d[q * 4 + 2] = lut[r * 3 + 2]; } else d[q * 4] = d[q * 4 + 1] = r; d[q * 4 + 3] = 255; } }
  else if (k === "8") { d = new Uint8ClampedArray(N * 4); for (let q = 0; q < N; q++) { const i = ix(q), c = S.mai[1][i] ? A2B_MAU_TG[1] : S.mai[2][i] ? A2B_MAU_TG[2] : S.mai[3][i] ? A2B_MAU_TG[3] : S.cay[i] ? A2B_MAU_TG[4] : A2B_MAU_TG[0]; d[q * 4] = c[0]; d[q * 4 + 1] = c[1]; d[q * 4 + 2] = c[2]; d[q * 4 + 3] = 255; } }
  else if (k === "9") { d = new Uint8ClampedArray(N * 4); for (let q = 0; q < N; q++) { const i = ix(q), c = S.tay && S.tay[i] && !S.mai[1][i] && !S.mai[2][i] && !S.mai[3][i] ? [240, 150, 200] : S.lap[i] ? [240, 200, 60] : S.khoi[i] ? [165, 150, 140] : S.cay[i] ? [205, 230, 195] : [240, 238, 234]; d[q * 4] = c[0]; d[q * 4 + 1] = c[1]; d[q * 4 + 2] = c[2]; d[q * 4 + 3] = 255; } }
  else if (k === "10") { const c = a2bCanvasRGBA(a2bNgoai(S, a2bAnhGoc(S)), w, h), x = c.getContext("2d"), kx = G.kx, ky = G.ky;
    if (x) { const ve = (ds, mau, lw) => ds.forEach(dg => { x.beginPath(); dg.pts.forEach((p, j) => (j ? x.lineTo((p[0] + 0.5) * kx, (p[1] + 0.5) * ky) : x.moveTo((p[0] + 0.5) * kx, (p[1] + 0.5) * ky))); x.closePath(); x.strokeStyle = mau; x.lineWidth = lw; x.stroke();
      x.fillStyle = "#fff"; dg.pts.forEach(p => x.fillRect((p[0] + 0.5) * kx - 1.5, (p[1] + 0.5) * ky - 1.5, 3, 3)); });
      ve(S.dg.khoi, "#ffe600", 2); ve(S.dg.mai[1], "#ff3b30", 1.5); ve(S.dg.mai[2], "#2f80ed", 1.5); }
    return (A2BU.cv[k] = c); }
  else return (A2BU.cv[k] = a2bBanDo(S));
  return (A2BU.cv[k] = a2bCanvasRGBA(a2bNgoai(S, d), w, h));
}
function a2bKM() {                                         // K-means 10 cụm trên ảnh thu nhỏ (≈ 180 000 điểm ảnh)
  const S = A2BU.S || a2bS0(), I = S.I; if (S.km) return S.km; const k = Math.min(1, Math.sqrt(180000 / S.N)), w2 = Math.max(1, Math.round(S.w * k)), h2 = Math.max(1, Math.round(S.h * k));
  const r = A2B.kmeans(A2B.thuNho(I.rgba, S.w, S.h, w2, h2), w2 * h2, 10, 4, 7); return (S.km = {cum: r.cum, nhan: r.nhan, w: w2, h: h2});
}
function a2bBanDo(S) {                                     // bước 11: vẽ ở khung gấp đôi rồi thu về (mượt viền như INTER_AREA); ảnh lớn vẽ trên lưới xem trước
  const G = a2bLuoi(S), w = G.w, h = G.h, n = G.N, X = G.idx, kx = G.kx * 2, ky = G.ky * 2, F = 2, big = document.createElement("canvas"); big.width = w * F; big.height = h * F; const x = big.getContext("2d");
  const out = document.createElement("canvas"); out.width = w; out.height = h; if (!x) return out;
  let cay = S.cay; if (X) { cay = new Uint8Array(n); for (let q = 0; q < n; q++) cay[q] = S.cay[X[q]]; }
  const nen = new Uint8ClampedArray(n * 4), cd = a2bHex(A2B_MAU.duong), cc = a2bHex(A2B_MAU.cay);
  for (let i = 0; i < n; i++) { const c = cay[i] ? cc : cd; nen[i * 4] = c[0]; nen[i * 4 + 1] = c[1]; nen[i * 4 + 2] = c[2]; nen[i * 4 + 3] = 255; }
  x.imageSmoothingEnabled = true; x.drawImage(a2bCanvasRGBA(nen, w, h), 0, 0, w * F, h * F);
  const C = A2B.nhan(cay, w, h, true), dau = {}; for (let i = 0; i < n; i++) { const l = C.L[i]; if (l && dau[l] == null) dau[l] = i; }
  x.strokeStyle = A2B_MAU.vienCay; x.lineWidth = 2; x.lineJoin = "round";
  for (let l = 1; l <= C.n; l++) { const p = A2B.doBien(C.L, l, w, h, dau[l]); if (p.length < 3) continue; x.beginPath(); p.forEach((q, j) => (j ? x.lineTo((q[0] + 0.5) * F, (q[1] + 0.5) * F) : x.moveTo((q[0] + 0.5) * F, (q[1] + 0.5) * F))); x.closePath(); x.stroke(); }
  (S.kyHieu || []).forEach(q => { const qx = q[0] * kx, qy = q[1] * ky; x.beginPath(); x.arc(qx, qy, 7, 0, 2 * Math.PI); x.stroke(); x.beginPath(); x.moveTo(qx, qy + 7); x.lineTo(qx, qy + 12); x.stroke(); });
  const da = (dg, fill, stroke, lw) => { x.beginPath(); dg.pts.forEach((p, j) => (j ? x.lineTo((p[0] + 0.5) * kx, (p[1] + 0.5) * ky) : x.moveTo((p[0] + 0.5) * kx, (p[1] + 0.5) * ky))); x.closePath();
    if (fill) { x.fillStyle = fill; x.fill(); } if (stroke) { x.strokeStyle = stroke; x.lineWidth = lw; x.stroke(); } };
  S.dg.khoi.forEach(dg => da(dg, A2B_MAU.sang, null, 0));
  S.dg.mai[1].forEach(dg => da(dg, A2B_MAU.do, A2B_MAU.vienNha, 2)); S.dg.mai[2].forEach(dg => da(dg, A2B_MAU.xanh, A2B_MAU.vienNha, 2));
  S.dg.khoi.forEach(dg => da(dg, null, A2B_MAU.vienNha, 4));
  if (S.vung) { const ng = new Uint8ClampedArray(n * 4); for (let q = 0; q < n; q++) if (!S.vung[X ? X[q] : q]) { ng[q * 4] = ng[q * 4 + 1] = ng[q * 4 + 2] = 255; ng[q * 4 + 3] = 170; } x.drawImage(a2bCanvasRGBA(ng, w, h), 0, 0, w * F, h * F); }
  const o = out.getContext("2d"); if (o) { o.imageSmoothingEnabled = true; o.imageSmoothingQuality = "high"; o.drawImage(big, 0, 0, w, h); }
  return out;
}

/* ---------------- kết quả: xem trước, lớp phủ, đa giác, bảng ---------------- */
function a2bLL(g, px, py) { const ll = CORE.m2ll(g.x0 + (px + 0.5) * g.res, g.y1 - (py + 0.5) * g.res); return [+ll[0].toFixed(7), +ll[1].toFixed(7)]; }
function a2bBounds(g) { const a = CORE.m2ll(g.bb[0], g.bb[1]), b = CORE.m2ll(g.bb[2], g.bb[3]); return [[a[1], a[0]], [b[1], b[0]]]; }
function a2bPx2(S) { return S.g ? Math.pow(S.g.res * Math.cos(S.I.lat * Math.PI / 180), 2) : null; }
function a2bPhu() {
  if (A2BU.lop) { map.removeLayer(A2BU.lop); A2BU.lop = null; }
  const S = A2BU.S || a2bS0(); if (!S || !S.g || !A2BU.o.phu || a2b$("a2bP").hidden) return;
  const c = a2bVeBuoc(A2BU.o.buoc === "1" ? "0" : A2BU.o.buoc); let u = ""; try { u = c.toDataURL("image/png"); } catch (e) { return; }
  A2BU.lop = L.imageOverlay(u, a2bBounds(S.g), {opacity: +A2BU.o.mo, interactive: false, pmIgnore: true}).addTo(map);
}
function a2bDacTrung(S) {                                  // các đa giác (lon, lat) kèm thuộc tính
  const g = S.g, k2 = a2bPx2(S), fs = [], f = (dg, lop) => { const r = dg.pts.map(p => a2bLL(g, p[0], p[1])); r.push(r[0]);
    fs.push({type: "Feature", geometry: {type: "Polygon", coordinates: [r]}, properties: {lop, kieu: dg.kieu === "hcn" ? "hinh_chu_nhat" : "douglas_peucker", so_dinh: dg.pts.length, so_dinh_goc: dg.goc, do_chu_nhat: +dg.chuNhat.toFixed(3), dien_tich_m2: k2 ? +(dg.dt * k2).toFixed(1) : null}}); };
  S.dg.khoi.forEach(d => f(d, "khoi_nha")); S.dg.mai[1].forEach(d => f(d, "mai_do")); S.dg.mai[2].forEach(d => f(d, "mai_xanh"));
  return fs;
}
function a2bVec() {
  if (A2BU.vecLop) { map.removeLayer(A2BU.vecLop); A2BU.vecLop = null; }
  const S = A2BU.S; if (!S || !S.g || !A2BU.o.vec || a2b$("a2bP").hidden) return;
  const st = {khoi_nha: {color: A2B_MAU.vienNha, weight: 2.5, fill: false}, mai_do: {color: A2B_MAU.vienNha, weight: 1, fillColor: A2B_MAU.do, fillOpacity: 0.85}, mai_xanh: {color: A2B_MAU.vienNha, weight: 1, fillColor: A2B_MAU.xanh, fillOpacity: 0.85}};
  A2BU.vecLop = L.geoJSON({type: "FeatureCollection", features: a2bDacTrung(S)}, {pmIgnore: true, style: f => st[f.properties.lop],
    onEachFeature: (f, l) => l.bindTooltip(`${T({khoi_nha: "khối nhà", mai_do: "mái đỏ", mai_xanh: "mái xanh"}[f.properties.lop])} · ${f.properties.dien_tich_m2 != null ? f.properties.dien_tich_m2 + " m²" : ""} · ${f.properties.so_dinh} ${T("đỉnh")}`, {sticky: true})}).addTo(map);
}
function a2bVeNhaLop() {
  if (A2BU.nhaLop) { map.removeLayer(A2BU.nhaLop); A2BU.nhaLop = null; }
  if (!A2BU.nha.length || a2b$("a2bP").hidden || A2BU.o.tay === false) { a2bSoNha(); return; }
  A2BU.nhaLop = L.layerGroup(A2BU.nha.map(r => L.polygon(r.map(q => [q[1], q[0]]), {color: "#c2185b", weight: 2, dashArray: "5,4", fill: false, pmIgnore: true}))).addTo(map); a2bSoNha();
}
function a2bSoNha() { const e = a2b$("a2bSoNha"); if (e) e.textContent = A2BU.nha.length ? T("{n} nhà số hoá tay", {n: A2BU.nha.length}) : ""; }
function a2bXemTruoc() {
  const S = A2BU.S || a2bS0(), cv = a2b$("a2bCv"); if (!S || !cv) return; const k = S.chiAnh && A2BU.o.buoc !== "1" ? "0" : A2BU.o.buoc, c = a2bVeBuoc(k);
  cv.width = c.width; cv.height = c.height; const x = cv.getContext("2d"); if (x) { x.imageSmoothingEnabled = k === "11" || k === "0" || k === "3" || k === "10"; x.drawImage(c, 0, 0); }
  const g = a2b$("a2bGiai"); if (!g) return;
  if (k === "1") { const km = a2bKM(); g.innerHTML = `<div class="a2b-mau">${km.cum.map(c2 => `<div><i style="background:rgb(${c2.rgb.join(",")})"></i>${(100 * c2.ti).toFixed(1)} %<br><span class="mu">(${c2.rgb.join(", ")})</span></div>`).join("")}</div>`; }
  else if (["4", "6", "7"].includes(k)) g.innerHTML = `<div class="leg">${A2B_LOP_TG.map((t, i) => `<span><i style="background:rgb(${A2B_MAU_TG[i].join(",")})"></i>${i} – ${esc(T(t))}</span>`).join("")}</div>`;
  else if (k === "9") g.innerHTML = `<div class="leg"><span><i style="background:rgb(165,150,140)"></i>${esc(T("khối nhà nhận tự động"))}</span><span><i style="background:rgb(240,200,60)"></i>${esc(T("lỗ được lấp"))}</span><span><i style="background:rgb(240,150,200)"></i>${esc(T("thêm do số hoá tay, nhà OSM"))}</span></div>`;
  else if (k === "11" || k === "10" || k === "8") g.innerHTML = a2bChuGiai(S);
  else g.innerHTML = "";
}
function a2bChuGiai(S) {
  const k2 = a2bPx2(S), tk = S.tk, M = [A2B_MAU.duong, A2B_MAU.do, A2B_MAU.xanh, A2B_MAU.sang, A2B_MAU.cay];
  return `<table class="a2b-tk"><tr><th></th><th>${esc(T("lớp"))}</th><th class="so">%</th>${k2 ? `<th class="so">${esc(T("ha"))}</th>` : ""}</tr>` +
    [1, 2, 3, 4, 0].map(i => `<tr><td><i class="a2b-sw" style="background:${M[i]}"></i></td><td>${esc(T(A2B_LOP[i][1]))}</td><td class="so">${(100 * tk.ti[i]).toFixed(1)}</td>${k2 ? `<td class="so">${(tk.n[i] * k2 / 1e4).toFixed(2)}</td>` : ""}</tr>`).join("") + "</table>";
}
function a2bKQ() {
  const S = A2BU.S, I = A2BU.anh, e = a2b$("a2bKQ"); if (!e) return; a2bAnhTTVe(); a2bKhungVe();
  if (!S && !I) { e.hidden = true; a2bPhu(); a2bVec(); if (typeof a2bkCapNhat === "function") a2bkCapNhat(); return; } e.hidden = false;
  const bs = a2b$("a2bBuoc"); if (bs) [...bs.options].forEach(op => { op.disabled = !S && op.value !== "0" && op.value !== "1"; });
  const coNha = A2BU.nha.length || (typeof MHU !== "undefined" && MHU.ds.length);
  if (!S) { a2b$("a2bTom").innerHTML = esc(T("Ảnh: {n}, {w} × {h} điểm ảnh{m}. Chưa chạy luật màu: dùng được ngay mô hình EdgeTAM, lấy mẫu màu, số hoá tay; bấm ▶ để chạy luật màu.", {n: I.nguon, w: I.w, h: I.h, m: I.g ? ", " + (I.g.res * Math.cos(I.lat * Math.PI / 180)).toFixed(2) + " m/" + T("điểm ảnh") : ""}));
    ["a2bXPng", "a2bXTif", "a2bXCsv"].forEach(id => { const b = a2b$(id); if (b) b.disabled = true; }); const gb = a2b$("a2bXGeo"); if (gb) gb.disabled = !I.g || !coNha;
    const vb = a2b$("a2bVec"); if (vb) vb.disabled = true; a2bXemTruoc(); a2bPhu(); a2bVec(); if (typeof a2bkCapNhat === "function") a2bkCapNhat(); return; }
  ["a2bXPng", "a2bXCsv", "a2bVec"].forEach(id => { const b = a2b$(id); if (b) b.disabled = false; });
  const nHcn = S.dg.khoi.concat(S.dg.mai[1], S.dg.mai[2]).filter(d => d.kieu === "hcn").length, nDg = S.dg.khoi.length + S.dg.mai[1].length + S.dg.mai[2].length;
  const goc = S.dg.khoi.concat(S.dg.mai[1], S.dg.mai[2]).reduce((s, d) => s + d.goc, 0), sau = S.dg.khoi.concat(S.dg.mai[1], S.dg.mai[2]).reduce((s, d) => s + d.pts.length, 0);
  a2b$("a2bTom").innerHTML = esc(T("Ảnh: {n}, {w} × {h} điểm ảnh{m}. {s} siêu điểm ảnh; bóng → cây {a} %, → đường {b} %; {lo} lỗ được lấp ({dl} điểm ảnh); {t} nhà số hoá tay, {o} nhà OSM (thêm {dt} điểm ảnh); {dg} đa giác ({hc} hình chữ nhật), {g} → {sa} đỉnh.", {
    n: S.I.nguon, w: S.w, h: S.h, m: S.g ? ", " + (Math.sqrt(a2bPx2(S))).toFixed(2) + " m/" + T("điểm ảnh") : "", s: S.nSeg, a: (100 * S.sangCay / S.N).toFixed(1), b: (100 * S.sangDuong / S.N).toFixed(1),
    lo: S.nLo, dl: S.dtLo, t: S.nTay || 0, o: S.nOSM || 0, dt: S.dtTay, dg: nDg, hc: nHcn, g: goc, sa: sau}) + (S.f ? " " + T("Tham số kích thước nhân {f} theo cỡ điểm ảnh (SLIC k = {k}).", {f: S.f.toFixed(2), k: S.ts.slic.k}) : "") +
    (S.phan > 1 ? " " + T("Ảnh lớn: chia {n} phần, xử lý lần lượt rồi ghép; ảnh xem trước và bản đồ PNG thu về {a} × {b} điểm ảnh, GeoTIFF và GeoJSON giữ đủ độ phân giải.", {n: S.phan, a: a2bLuoi(S).w, b: a2bLuoi(S).h}) : ""));
  ["a2bXGeo", "a2bXTif", "a2bVec"].forEach(id => { const b = a2b$(id); if (b) b.disabled = !S.g; });
  a2bXemTruoc(); a2bPhu(); a2bVec(); if (typeof a2bkCapNhat === "function") a2bkCapNhat();
}
function a2bKhungVe() {                                    // khung của ảnh đang làm trên bản đồ
  if (A2BU.khungLop) { map.removeLayer(A2BU.khungLop); A2BU.khungLop = null; }
  const I = A2BU.anh, P = a2b$("a2bP"); if (!I || !I.g || A2BU.o.khung === false || !P || P.hidden) return;
  A2BU.khungLop = L.rectangle(a2bBounds(I.g), {color: "#0b63ce", weight: 1.5, dashArray: "6,4", fill: false, interactive: false, pmIgnore: true}).addTo(map);
}

/* ---------------- xuất ---------------- */
function a2bTenTep(them) { return `anh_thanh_ban_do_${(typeof tenTep313 === "function" ? tenTep313((A2BU.anh && A2BU.anh.ten) || "vung") : "vung")}${them ? "_" + them : ""}_${stamp()}`; }
function a2bKhungXuat(S) {                                 // bản đồ có tiêu đề, chú giải, thống kê, mũi tên bắc, thước tỉ lệ
  const m = a2bVeBuoc("11"), pad = 18, W = Math.max(m.width + 2 * pad, 640), k2 = a2bPx2(S), lh = 22, H0 = 58, Hl = 30 + 5 * lh + 54;
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H0 + m.height + Hl + 2 * pad; const x = cv.getContext("2d"); if (!x) return cv;
  x.fillStyle = "#fff"; x.fillRect(0, 0, cv.width, cv.height); x.fillStyle = "#111"; x.font = "bold 18px sans-serif"; x.fillText(T("Bản đồ lớp phủ từ ảnh vệ tinh"), pad, 28);
  x.font = "12.5px sans-serif"; x.fillStyle = "#475467"; x.fillText([S.I.ten, S.I.nguon, new Date().toISOString().slice(0, 10)].filter(Boolean).join(" · "), pad, 48);
  const mx = pad, my = H0; x.drawImage(m, mx, my); x.strokeStyle = "#333"; x.lineWidth = 1; x.strokeRect(mx + 0.5, my + 0.5, m.width - 1, m.height - 1);
  const ax = mx + m.width - 26, ay = my + 14; x.beginPath(); x.moveTo(ax, ay); x.lineTo(ax + 8, ay + 22); x.lineTo(ax, ay + 16); x.lineTo(ax - 8, ay + 22); x.closePath(); x.fillStyle = "#111"; x.fill();
  x.font = "bold 13px sans-serif"; x.fillText("N", ax - 5, ay + 38);
  if (k2) { const t = XH.thuocTiLe(Math.sqrt(k2) * S.w / m.width, Math.min(220, m.width * 0.3)), y = my + m.height - 16; x.fillStyle = "rgba(255,255,255,0.85)"; x.fillRect(mx + 8, y - 16, t.px + 12, 24); x.fillStyle = "#111"; x.fillRect(mx + 14, y, t.px, 4); x.font = "11px sans-serif"; x.fillText(t.nhan, mx + 14, y - 4); }
  let y = my + m.height + 26; x.font = "bold 13px sans-serif"; x.fillStyle = "#111"; x.fillText(T("Chú giải"), pad, y); y += 8;
  const M = [A2B_MAU.duong, A2B_MAU.do, A2B_MAU.xanh, A2B_MAU.sang, A2B_MAU.cay];
  [1, 2, 3, 4, 0].forEach(i => { y += lh; x.fillStyle = M[i]; x.fillRect(pad, y - 13, 26, 16); x.strokeStyle = i === 4 ? A2B_MAU.vienCay : A2B_MAU.vienNha; x.lineWidth = i === 0 ? 0.5 : 1.5; x.strokeRect(pad + 0.5, y - 12.5, 25, 15);
    x.fillStyle = "#111"; x.font = "12.5px sans-serif"; x.fillText(T(A2B_LOP[i][1]), pad + 36, y); x.textAlign = "right";
    x.fillText(`${(100 * S.tk.ti[i]).toFixed(1)} %` + (k2 ? `  ·  ${(S.tk.n[i] * k2 / 1e4).toFixed(2)} ${T("ha")}` : ""), Math.min(W - pad, pad + 470), y); x.textAlign = "left"; });
  y += 26; x.font = "11px sans-serif"; x.fillStyle = "#475467";
  x.fillText(T("Phân loại theo luật màu HSV, siêu điểm ảnh SLIC, hình thái học và đa giác hoá; không dùng học máy có huấn luyện. Tỉ lệ tính trên số điểm ảnh trong vùng."), pad, y);
  x.fillText(T("Ảnh nền: {n}. Xuất từ Geoportal lớp phủ Hải Phòng.", {n: S.I.nguon}), pad, y + 15);
  return cv;
}
async function a2bXuatPNG() { const S = A2BU.S; if (!S) return; const cv = a2bKhungXuat(S); download(a2bTenTep("ban_do") + ".png", new Blob([await bcaByte(cv, "png")]), "image/png"); }
function a2bXuatGeo() {
  const S = A2BU.S; if (!S || !S.g) return; const fs = a2bDacTrung(S), g = {x0: S.g.x0, y1: S.g.y1, res: S.g.res, w: S.w, h: S.h};
  try { CORE.vectorize(S.cay, g, 1).forEach(pg => fs.push({type: "Feature", geometry: {type: "Polygon", coordinates: pg}, properties: {lop: "tan_cay", dien_tich_m2: +CORE.geodesicArea([pg]).toFixed(1)}})); } catch (e) { /* bỏ tán cây */ }
  download(a2bTenTep("da_giac") + ".geojson", JSON.stringify({type: "FeatureCollection", features: fs}), "application/geo+json");
}
function a2bXuatTif() {
  const S = A2BU.S; if (!S || !S.g) return; const mau = [a2bHex(A2B_MAU.duong), a2bHex(A2B_MAU.do), a2bHex(A2B_MAU.xanh), a2bHex(A2B_MAU.sang), a2bHex(A2B_MAU.cay)];
  download(a2bTenTep("phan_loai") + ".tif", XH.tifGhi({w: S.w, h: S.h, bands: [S.lop], mau, res: S.g.res, x0: S.g.x0, y1: S.g.y1, epsg: 3857, nodata: 255}), "image/tiff");
}
function a2bXuatCSV() {
  const S = A2BU.S; if (!S) return; const k2 = a2bPx2(S);
  download(a2bTenTep("thong_ke") + ".csv", "﻿" + CORE.toCSV([0, 1, 2, 3, 4].map(i => ({ma: i, lop: A2B_LOP[i][0], ten: T(A2B_LOP[i][1]), so_diem_anh: S.tk.n[i], ti_le_pct: +(100 * S.tk.ti[i]).toFixed(3), dien_tich_ha: k2 ? +(S.tk.n[i] * k2 / 1e4).toFixed(4) : ""})), ["ma", "lop", "ten", "so_diem_anh", "ti_le_pct", "dien_tich_ha"]), "text/csv");
}

/* ---------------- lấy mẫu màu, số hoá tay ---------------- */
function a2bMauTai(ll) {
  const S = A2BU.S || a2bS0(); if (!S || !S.g) return null; const m = CORE.to3857(ll.lng, ll.lat), px = Math.floor((m[0] - S.g.x0) / S.g.res), py = Math.floor((S.g.y1 - m[1]) / S.g.res);
  if (px < 0 || py < 0 || px >= S.w || py >= S.h) return null; let r;
  if (S.rgb) r = A2B.mauTai(S.rgb, S.w, S.h, px, py, 6);
  else { const R = 6, x0 = Math.max(0, px - R), y0 = Math.max(0, py - R), cw = Math.min(S.w - 1, px + R) - x0 + 1, chh = Math.min(S.h - 1, py + R) - y0 + 1, rgb = new Uint8Array(cw * chh * 3);   // ảnh lớn: lấy cửa sổ từ ảnh gốc
    for (let y = 0; y < chh; y++) for (let x = 0; x < cw; x++) { const a = ((y + y0) * S.w + x + x0) * 4, b = (y * cw + x) * 3; rgb[b] = S.I.rgba[a]; rgb[b + 1] = S.I.rgba[a + 1]; rgb[b + 2] = S.I.rgba[a + 2]; }
    r = A2B.mauTai(rgb, cw, chh, px - x0, py - y0, R); }
  r.x = px; r.y = py; return r;
}
function a2bVeNha() {
  if (!map.pm) { msg(T("trình duyệt chưa có công cụ vẽ"), "wa", 3000); return; }
  if (!A2BU.anh || !A2BU.anh.g) { msg(T("bấm «📷 Lấy ảnh» (ảnh nền có toạ độ) trước, rồi số hoá nhà trên bản đồ"), "wa", 4000); return; }
  A2BU.ve = true; map.pm.enableDraw("Polygon", {snappable: false, templineStyle: {color: "#c2185b"}, hintlineStyle: {color: "#c2185b", dashArray: [5, 5]}, pathOptions: {color: "#c2185b"}});
  msg(T("nhấp các góc nhà trên bản đồ, nhấp lại điểm đầu để khép"), "ok", 4000);
}
map.on("pm:create", e => {
  if (!A2BU.ve) return; A2BU.ve = false; try { map.pm.disableDraw(); } catch (x) { /* chưa bật */ }
  const r = e.layer.getLatLngs()[0].map(p => [p.lng, p.lat]); map.removeLayer(e.layer); if (r.length < 3) return;
  A2BU.nha.push(r); a2bVeNhaLop(); if (A2BU.S) a2bChay(9); else a2bKQ(); if (typeof a2bkDoi === "function") a2bkDoi("tay");
});
map.on("click", e => {
  if (!A2BU.mau || a2b$("a2bP").hidden) return; const r = a2bMauTai(e.latlng), o = a2b$("a2bMauKQ"); if (!o) return;
  if (!r) { o.textContent = T("điểm nằm ngoài ảnh"); return; }
  if (A2BU.mauDau) map.removeLayer(A2BU.mauDau); A2BU.mauDau = L.circleMarker(e.latlng, {radius: 5, color: "#ff1744", weight: 2, fill: false, pmIgnore: true}).addTo(map);
  o.innerHTML = `<i class="a2b-sw" style="background:rgb(${r.rgb.join(",")})"></i> x ${r.x}, y ${r.y} · RGB ${r.rgb.join(", ")} · HSV ${r.h}, ${r.s}, ${r.v} → ${esc(T(A2B_LOP_TG[r.lop]))}`;
});

/* ---------------- bảng điều khiển ---------------- */
function a2bHTML() {
  const o = A2BU.o, op = (v, ds) => ds.map(([k, t]) => `<option value="${esc(k)}"${String(v) === String(k) ? " selected" : ""}>${esc(t)}</option>`).join("");
  const vs = typeof tgVungDS === "function" ? tgVungDS() : [["nhin", T("khung nhìn hiện tại"), "v"]], nh = (gp, ten) => { const q = vs.filter(x => x[2] === gp); return q.length ? `<optgroup label="${esc(ten)}">${op(o.vung, q.map(x => [x[0], x[1]]))}</optgroup>` : ""; };
  const ts = A2B.tron(A2BU.ts);
  const tsHTML = A2B_TS.map(([gp, ten, ks]) => `<div class="a2b-ts"><b>${esc(T(ten))}</b>${ks.map(([k, nh2]) => `<label>${esc(T(nh2))} <input type="number" step="any" data-ts="${gp}.${k}" value="${gp ? ts[gp][k] : ts[k]}"></label>`).join("")}</div>`).join("");
  return `<div class="vg-dau"><b>${esc(T("Ảnh vệ tinh thành bản đồ"))}</b><span style="margin-left:auto"></span><button id="a2bThu" type="button" title="${esc(T("thu gọn / mở rộng bảng"))}">–</button><button id="a2bDong" type="button" title="${esc(T("đóng"))}">×</button>
      <span class="mu" id="a2bTT"></span><div id="a2bTien" hidden><i></i></div></div>
    <div id="a2bBody">
      <div class="mu sm">${esc(T("Chuyển ảnh vệ tinh độ phân giải cao thành bản đồ lớp phủ dạng vector bằng xử lý ảnh cổ điển, không học máy: luật màu HSV, siêu điểm ảnh SLIC, hình thái học, đa giác hoá nhà (hình chữ nhật bao nhỏ nhất hoặc Douglas–Peucker)."))}</div>
      <div class="vg-o">
        <span>${esc(T("Vùng ảnh"))}</span><select id="a2bVung">${nh("v", T("Vùng"))}${nh("x", T("Xã, phường"))}</select>
        <span>${esc(T("Ảnh nền"))}</span><select id="a2bNen">${op(o.nen, [["nen", T("ảnh nền đang xem")], ["now", T("Esri mới nhất")], ["wb", T("Esri Wayback (chọn bản)")], ["tep", T("tải ảnh chụp lên (không toạ độ)")]])}</select>
        <span${o.nen === "wb" ? "" : " hidden"} data-a2b="wb">${esc(T("Bản Wayback"))}</span><select id="a2bBan"${o.nen === "wb" ? "" : " hidden"} data-a2b="wb">${op(o.ban || (REL[REL.length - 1] || [0, ""])[1], REL.slice().reverse().map(q => [q[1], q[0]]))}</select>
        <span${o.nen === "tep" ? "" : " hidden"} data-a2b="tep">${esc(T("Tệp ảnh"))}</span><span${o.nen === "tep" ? "" : " hidden"} data-a2b="tep"><input type="file" id="a2bTep" accept="image/*"></span>
        <span data-a2b="z">${esc(T("Mức phóng"))}</span><span data-a2b="z"><select id="a2bZ">${op(o.z, [["auto", T("tự chọn (≤ 2,6 triệu điểm ảnh)")], ["16", "16"], ["17", "17"], ["18", "18"], ["19", "19"]])}</select> <span id="a2bCo" class="mu sm"></span></span>
        <span data-a2b="z"></span><label data-a2b="z"><input type="checkbox" id="a2bCat"${o.cat ? " checked" : ""}> ${esc(T("chỉ tính trong ranh giới vùng"))}</label>
        <span data-a2b="z"></span><label data-a2b="z" title="${esc(T("ngưỡng của quy trình gốc tính theo điểm ảnh của ảnh cỡ 0,28 m; ảnh thô hơn thì cửa sổ co theo tỉ lệ, diện tích theo bình phương tỉ lệ"))}"><input type="checkbox" id="a2bCoGian"${o.coGian ? " checked" : ""}> ${esc(T("co kích thước tham số theo cỡ điểm ảnh (chuẩn 0,28 m, mức 19)"))}</label>
        <span>${esc(T("Nhà"))}</span><span><label><input type="checkbox" id="a2bOSM"${o.osm ? " checked" : ""}> ${esc(T("thêm nhà OpenStreetMap"))}</label>
          <button type="button" id="a2bVeNhaB" title="${esc(T("vẽ đa giác nhà trên bản đồ; thêm vào khối nhà"))}">✏ ${esc(T("số hoá nhà"))}</button><button type="button" id="a2bXoaNha" title="${esc(T("xoá các nhà số hoá tay"))}">×</button> <span id="a2bSoNha" class="mu sm"></span></span>
      </div>
      <div class="row"><button type="button" id="a2bLayB" title="${esc(T("chỉ lấy ảnh nền đúng khung: dùng mô hình EdgeTAM, lấy mẫu màu, số hoá tay ngay, chưa cần chạy luật màu"))}">📷 ${esc(T("Lấy ảnh"))}</button><button type="button" id="a2bChayB" class="on" title="${esc(T("chạy luật màu trên ảnh đã lấy (lấy ảnh trước nếu chưa có hoặc lựa chọn đã đổi)"))}">▶ ${esc(T("Chạy luật màu"))}</button><button type="button" id="a2bDungB" hidden>${esc(T("Dừng"))}</button></div>
      <div class="sm mu" id="a2bAnhTT"></div>
      ${typeof a2bLopHTML === "function" ? a2bLopHTML() : ""}
      <details id="a2bTSW"><summary>${esc(T("Tham số (luật ngưỡng, SLIC, hình thái học, đa giác hoá)"))}</summary><div class="a2b-tsw">${tsHTML}</div>
        <div class="row"><button type="button" id="a2bMacB">${esc(T("về tham số mặc định"))}</button><span class="mu sm">${esc(T("H, S, V theo thang OpenCV (H 0–179, S và V 0–255); cỡ tính theo điểm ảnh."))}</span></div></details>
      <div id="a2bKQ" hidden>
        <div class="sm" id="a2bTom"></div>
        <div id="a2bKhungXem"><canvas id="a2bCv" width="10" height="10"></canvas></div>
        <div id="a2bGiai" class="sm"></div>
        <div class="row"><label><input type="checkbox" id="a2bMau"> 🎯 ${esc(T("lấy mẫu màu (nhấp trên bản đồ)"))}</label></div><div id="a2bMauKQ" class="sm mu"></div>
        <div class="row"><button type="button" id="a2bXPng">${esc(T("Bản đồ PNG"))}</button><button type="button" id="a2bXGeo">GeoJSON</button><button type="button" id="a2bXTif">GeoTIFF</button><button type="button" id="a2bXCsv">CSV</button></div>
      </div>
    </div>`;
}
function a2bNut() { const c = A2BU.chay; ["a2bLayB", "a2bChayB"].forEach(id => { const b = a2b$(id); if (b) b.disabled = c; }); const s = a2b$("a2bDungB"); if (s) s.hidden = !c; }
function a2bGan() {
  const P = a2b$("a2bP"), o = A2BU.o;
  a2b$("a2bDong").onclick = () => a2bMo(false);
  a2b$("a2bThu").onclick = () => { const b = a2b$("a2bBody"); b.hidden = !b.hidden; a2b$("a2bThu").textContent = b.hidden ? "+" : "–"; };
  const doi = (id, k, f) => { const e = a2b$(id); if (e) e.onchange = () => { o[k] = e.type === "checkbox" ? e.checked : e.value; a2bLuu(); if (f) f(); }; };
  doi("a2bVung", "vung", () => { a2bCoHien(); a2bAnhTTVe(); });
  doi("a2bNen", "nen", () => { a2bAnhTTVe(); P.querySelectorAll("[data-a2b]").forEach(e => { const k = e.dataset.a2b; e.hidden = k === "wb" ? o.nen !== "wb" : k === "tep" ? o.nen !== "tep" : o.nen === "tep"; }); a2bCoHien(); });
  doi("a2bBan", "ban", a2bAnhTTVe); doi("a2bZ", "z", () => { a2bCoHien(); a2bAnhTTVe(); }); doi("a2bCat", "cat", a2bAnhTTVe);
  doi("a2bOSM", "osm", () => { if (A2BU.S) a2bChay(9); }); doi("a2bCoGian", "coGian");
  doi("a2bBuoc", "buoc", () => { a2bXemTruoc(); a2bPhu(); }); doi("a2bPhu", "phu", a2bPhu); doi("a2bVec", "vec", a2bVec);
  a2b$("a2bMo").oninput = () => { o.mo = +a2b$("a2bMo").value; if (A2BU.lop) A2BU.lop.setOpacity(o.mo); a2bLuu(); };
  a2b$("a2bTep").onchange = async () => { const f = a2b$("a2bTep").files[0]; if (!f) return; try { A2BU.tep = await a2bTep(f); a2bAnhTTVe(); a2bTT(T("đã nạp ảnh {w} × {h}", {w: A2BU.tep.w, h: A2BU.tep.h})); } catch (e) { msg(e.message, "er", 4000); } };
  a2b$("a2bLayB").onclick = () => { if (!A2BU.chay) a2bLay(); };
  a2b$("a2bChayB").onclick = () => { if (!A2BU.chay) a2bChay(a2bAnhKhop() ? 3 : 0); };
  a2b$("a2bDungB").onclick = () => { A2BU.tok++; A2BU.chay = false; a2bNut(); a2bTT(T("đã dừng")); };
  a2b$("a2bVeNhaB").onclick = a2bVeNha;
  a2b$("a2bXoaNha").onclick = () => { if (!A2BU.nha.length) return; A2BU.nha = []; a2bVeNhaLop(); if (A2BU.S) a2bChay(9); else a2bKQ(); if (typeof a2bkDoi === "function") a2bkDoi("tay"); };
  a2b$("a2bMacB").onclick = () => { A2BU.ts = {}; a2bLuu(); const ts = A2B.tron({}); P.querySelectorAll("[data-ts]").forEach(e => { const [gp, k] = e.dataset.ts.split("."); e.value = gp ? ts[gp][k] : ts[k]; }); };
  P.querySelectorAll("[data-ts]").forEach(e => { e.onchange = () => { const [gp, k] = e.dataset.ts.split("."), v = parseFloat(e.value); if (!isFinite(v)) return; if (gp) { A2BU.ts[gp] = A2BU.ts[gp] || {}; A2BU.ts[gp][k] = v; } else A2BU.ts[k] = v; a2bLuu(); }; });
  a2b$("a2bMau").onchange = () => { A2BU.mau = a2b$("a2bMau").checked; if (!A2BU.mau && A2BU.mauDau) { map.removeLayer(A2BU.mauDau); A2BU.mauDau = null; } };
  a2b$("a2bXPng").onclick = a2bXuatPNG; a2b$("a2bXGeo").onclick = a2bXuatGeo; a2b$("a2bXTif").onclick = a2bXuatTif; a2b$("a2bXCsv").onclick = a2bXuatCSV;
  if (window.L && L.DomEvent) { L.DomEvent.disableClickPropagation(P); L.DomEvent.disableScrollPropagation(P); }
  a2bNut(); a2bCoHien(); a2bSoNha();
}
function a2bVe() { const P = a2b$("a2bP"); if (!P) return; P.innerHTML = a2bHTML(); a2bGan(); a2bKQ(); }
function a2bMo(on) {
  const P = a2b$("a2bP"); P.hidden = on === false ? true : on === true ? false : !P.hidden;
  const b = a2b$("bA2B"); if (b) b.classList.toggle("on", !P.hidden);
  if (P.hidden) { [A2BU.lop, A2BU.vecLop, A2BU.nhaLop, A2BU.mauDau, A2BU.khungLop].forEach(l => { if (l) map.removeLayer(l); }); A2BU.lop = A2BU.vecLop = A2BU.nhaLop = A2BU.mauDau = A2BU.khungLop = null; A2BU.mau = false; return; }
  a2bVe(); a2bVeNhaLop();
}
(function a2bTao() {
  const st = document.createElement("style");
  st.textContent = `#a2bP{width:520px}#a2bP .vg-dau{flex-wrap:wrap;row-gap:2px}#a2bTT{order:9;flex:1 0 100%;font-size:11px}#a2bTT:empty{display:none}
    #a2bTien{order:10;flex:1 0 100%;height:3px;background:#dfe5ec;border-radius:2px;overflow:hidden}#a2bTien i{display:block;height:100%;width:0;background:#0b63ce;transition:width .2s}
    #a2bKhungXem{max-height:46vh;overflow:auto;border:1px solid #e4e7ec;border-radius:6px;margin:4px 0;background:#f9fafb}#a2bCv{max-width:100%;display:block;image-rendering:auto}
    #a2bP .a2b-tsw{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px;margin:6px 0}#a2bP .a2b-ts{border:1px solid #eef0f3;border-radius:6px;padding:4px 6px;font-size:11.5px}
    #a2bP .a2b-ts b{display:block;margin-bottom:2px}#a2bP .a2b-ts label{display:flex;justify-content:space-between;gap:4px;margin:1px 0}#a2bP .a2b-ts input{width:62px}
    #a2bP .a2b-mau{display:flex;flex-wrap:wrap;gap:6px;font-size:11px}#a2bP .a2b-mau div{width:64px;text-align:center}#a2bP .a2b-mau i{display:block;height:26px;border-radius:4px;border:1px solid #bbb}
    #a2bP .leg{display:flex;flex-wrap:wrap;gap:3px 10px;font-size:11px;margin:3px 0}#a2bP .leg i,#a2bP .a2b-sw{display:inline-block;width:12px;height:12px;border-radius:3px;vertical-align:-2px;margin-right:3px;border:1px solid rgba(0,0,0,.25)}
    #a2bP table.a2b-tk td.so,#a2bP table.a2b-tk th.so{text-align:right;font-variant-numeric:tabular-nums}#a2bCo.a2b-qua{color:#b42318}`;
  document.head.appendChild(st);
  (document.getElementById("map") || document.body).insertAdjacentHTML("beforeend", `<div id="a2bP" class="pn27" hidden data-noi18n></div>`);
  const gs = document.getElementById("bGS");
  if (gs && !document.getElementById("bA2B")) gs.insertAdjacentHTML("afterend", `<button id="bA2B" type="button" data-noi18n><svg class="ic" aria-hidden="true"><use href="#ic-in"/></svg><span></span></button>`);
  const b = document.getElementById("bA2B"); if (b) { b.onclick = () => a2bMo(); b.querySelector("span").textContent = T("Ảnh → bản đồ"); b.title = T("Chuyển ảnh vệ tinh độ phân giải cao thành bản đồ lớp phủ dạng vector (luật màu, siêu điểm ảnh, hình thái học, đa giác hoá nhà)"); }
  map.on("moveend", () => { if (!a2b$("a2bP").hidden && A2BU.o.vung === "nhin") { a2bCoHien(); a2bAnhTTVe(); } });
})();

/* =============================== ② CỬA SỔ VỪA MÀN HÌNH ĐIỆN THOẠI =============================== */
const PN_DT = ".pn27,#cdP,#s2oP,#xgP,#osmP,#ngP,#plP,#tkP";
(function pnDienThoai() {
  const P = ":is(.pn27,#cdP,#s2oP,#xgP,#osmP,#ngP,#plP,#tkP)", st = document.createElement("style");
  st.textContent = `@media (max-width: 760px){
  ${P}{left:4px!important;right:4px!important;top:4px!important;width:auto!important;max-width:none!important;max-height:calc(100% - 128px)!important;box-sizing:border-box;overflow:auto;z-index:1150!important}
  ${P} select,${P} input:not([type=checkbox]):not([type=radio]):not([type=range]),${P} textarea,dialog select,dialog input:not([type=checkbox]):not([type=radio]):not([type=range]),dialog textarea{max-width:100%;min-width:0;box-sizing:border-box}
  ${P} select,dialog select{max-width:min(100%,calc(100vw - 36px))!important}
  ${P} table,dialog table{display:block;max-width:100%;overflow-x:auto}
  ${P} .vg-o,dialog .vg-o{grid-template-columns:minmax(64px,38%) minmax(0,1fr)!important}
  ${P} img,${P} svg,${P} canvas,dialog img,dialog svg,dialog canvas{max-width:100%}
  ${P} label,dialog label{white-space:normal!important}
  ${P} .row,dialog .row{flex-wrap:wrap}
  ${P} *,dialog *{min-width:0}
  dialog{width:calc(100vw - 10px)!important;max-width:calc(100vw - 10px)!important;max-height:calc(100dvh - 16px);padding:8px;box-sizing:border-box;overflow:auto}
  #a2bP .a2b-tsw{grid-template-columns:1fr 1fr}
}`;
  document.head.appendChild(st);
  const PN = {cu: null}, mobi = () => (typeof isMobile === "function" ? isMobile() : window.innerWidth <= 760);
  const coBang = () => [...document.querySelectorAll(PN_DT)].some(e => !e.hidden && e.id !== "luoiP" && getComputedStyle(e).display !== "none");
  const xet = () => {                                     // mở bảng nổi: tấm dưới về mức thấp nhất; đóng hết: trả mức cũ
    if (!mobi() || typeof sheet !== "function") return; const co = coBang();
    if (co && PN.cu == null) { PN.cu = document.body.dataset.sheet || "mid"; if (PN.cu !== "min") sheet("min"); }
    else if (!co && PN.cu != null) { const c = PN.cu; PN.cu = null; if (document.body.dataset.sheet === "min" && c !== "min") sheet(c); }
  };
  const mo = new MutationObserver(xet);
  const gan = () => document.querySelectorAll(PN_DT).forEach(e => { if (!e.__pnDT) { e.__pnDT = 1; mo.observe(e, {attributes: true, attributeFilter: ["hidden", "style", "class"]}); } });
  gan(); setTimeout(gan, 1500);                            // bảng tạo muộn
  window.pnDTXet = xet; window.pnDTTT = PN;
})();
const _setLang327 = setLang;
setLang = function (l) { _setLang327(l); const b = document.getElementById("bA2B"); if (b) { b.querySelector("span").textContent = T("Ảnh → bản đồ"); b.title = T("Chuyển ảnh vệ tinh độ phân giải cao thành bản đồ lớp phủ dạng vector (luật màu, siêu điểm ảnh, hình thái học, đa giác hoá nhà)"); }
  if (a2b$("a2bP") && !a2b$("a2bP").hidden) a2bVe(); };
