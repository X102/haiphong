/* =============================== BẢN 3.21: GIÁM SÁT TOÀN DIỆN, HÀNH CHÍNH TẠI ĐIỂM =============================== */
/* ① Đơn vị hành chính tại điểm nhấp: mọi cấp chứa điểm (OpenStreetMap: Nominatim, Overpass), chọn cấp nào nạp ranh giới cấp đó
      làm vùng nghiên cứu (bảng Vùng nghiên cứu, nút bút trên bản đồ).
   ② Giám sát toàn diện một vùng: nguồn Sentinel-2, Landsat 4–9 (kèm nhiệt độ bề mặt), HLS (Landsat + Sentinel-2 hài hoà), MODIS
      (phản xạ 500 m, NDVI/EVI 250 m, nhiệt độ bề mặt 1 km, từ 2000), Sentinel-1 radar; chọn mọi chỉ số (nhóm giám sát có sẵn: thực
      vật, nước và bờ, chất lượng nước, đất và mặn, đô thị, cháy, nhiệt, radar; hoặc bất kỳ chỉ số nào của thư viện); ảnh tổng hợp từng
      kỳ (năm, mùa, quý, tháng) bằng trung vị, trung bình, nhỏ nhất, lớn nhất, phân vị, độ lệch chuẩn; thống kê vùng, chuỗi, xu thế
      Sen + Mann–Kendall (cả vùng và từng điểm ảnh), diện tích theo ngưỡng (mặt nước, thực vật, xây dựng), tần suất và chuyển đổi mặt
      nước (biển lùi, đất mới nổi), chất lượng nước tính trong mặt nước; lớp tham chiếu: JRC Global Surface Water, ESA WorldCover,
      Esri LULC 10 m hằng năm, Copernicus DEM, MODIS vùng cháy; nhận định tự động; kết quả có trong Xuất bản đồ, Xếp tầng, Báo cáo.
   Mọi dữ liệu đọc thẳng từ COG công khai (Earth Search, Microsoft Planetary Computer) trong trình duyệt. */
const gs$ = id => document.getElementById(id);

/* ---------------- ① đơn vị hành chính tại điểm ---------------- */
const HC = {tNomi: 0, ds: [], diem: null, lop: null, tok: 0};
async function hcCho() { const c = 1100 - (Date.now() - HC.tNomi); if (c > 0) await new Promise(r => setTimeout(r, c)); HC.tNomi = Date.now(); }
async function hcFetch(u, o, ms) {                     // fetch có hạn giờ
  const ac = typeof AbortController !== "undefined" ? new AbortController() : null, t = setTimeout(() => ac && ac.abort(), ms || 15000);
  try { return await fetch(u, Object.assign({}, o || {}, ac ? {signal: ac.signal} : {})); } finally { clearTimeout(t); }
}
const HC_ZOOM = [3, 5, 8, 10, 12, 14, 16];                // Nominatim: quốc gia, tỉnh/bang, huyện/quận, thành phố, thị trấn, phường/xã, khu
async function hcTim(lat, lon, moi) {                  // -> [{id, ten, cap, kieu, rank, gj}] từ cao xuống thấp (gọi moi(ds) mỗi khi có thêm)
  const ds = [], tok = ++HC.tok, them = x => { if (!ds.some(q => q.id === x.id)) { ds.push(x); ds.sort((a, b) => (a.rank || 0) - (b.rank || 0)); if (moi) moi(ds.slice()); } };
  for (const z of HC_ZOOM) {
    if (tok !== HC.tok) break;
    try {
      await hcCho();
      const r = await hcFetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat.toFixed(6)}&lon=${lon.toFixed(6)}&zoom=${z}&polygon_geojson=1&polygon_threshold=0.0003&accept-language=${encodeURIComponent(LANG || "en")}`);
      if (!r.ok) continue; const j = await r.json(); if (!j || j.error || !j.osm_id) continue;
      if (!j.geojson || !/Polygon/.test(j.geojson.type)) continue;
      them({id: (j.osm_type || "r")[0] + j.osm_id, osm: [j.osm_type, j.osm_id], ten: j.name || (j.display_name || "").split(",")[0], kieu: j.addresstype || j.type, rank: j.place_rank, gj: j.geojson,
            day: j.display_name || ""});
    } catch (e) { /* bỏ cấp lỗi */ }
  }
  return ds;
}
function hcKieu(k) { return T({country: "quốc gia", state: "tỉnh, bang", region: "vùng", province: "tỉnh", county: "huyện, quận", municipality: "đô thị", city: "thành phố",
  town: "thị trấn", village: "làng, xã", suburb: "phường, khu", city_district: "quận", district: "quận, huyện", borough: "khu", quarter: "khu phố", neighbourhood: "tiểu khu", hamlet: "thôn, ấp"}[k] || k || ""); }
async function hcNhap(q) {                             // nhấp bản đồ ở chế độ "hành chính tại điểm"
  const lat = q.lat, lon = q.lng; HC.diem = [lon, lat]; HC.ds = [];
  if (!HC.lop) { HC.lop = L.layerGroup().addTo(map); }
  HC.lop.clearLayers(); L.circleMarker([lat, lon], {radius: 6, color: "#7c3aed", weight: 2, fillColor: "#fff", fillOpacity: 1, interactive: false, pmIgnore: true}).addTo(HC.lop);
  vnMo(true); hcVe(T("đang tìm các cấp hành chính tại {la}, {lo}…", {la: lat.toFixed(5), lo: lon.toFixed(5)}));
  const ds = await hcTim(lat, lon, d => { HC.ds = d; hcVe(T("đang tìm…")); });
  HC.ds = ds; hcVe(ds.length ? T("{n} cấp hành chính chứa điểm (OpenStreetMap): chọn một cấp để lấy ranh giới làm vùng nghiên cứu", {n: ds.length}) : T("không tìm được đơn vị hành chính nào tại điểm (ngoài biển hoặc không có mạng)"));
}
function hcVe(tt) {
  let e = gs$("vnHC"); const P = gs$("vnP"); if (!P) return;
  if (!e) { const hd = gs$("vnHD"); hd.insertAdjacentHTML("afterend", `<div id="vnHC" data-noi18n></div>`); e = gs$("vnHC");
    e.addEventListener("click", ev => { const b = ev.target.closest("[data-hc]"); if (b) hcLay(b.dataset.hc, ev.target.closest("[data-xem]") ? "xem" : "lay"); }); }
  e.hidden = false;
  e.innerHTML = `<div class="mu sm">${esc(tt || "")}</div>` + HC.ds.map(x => `<div class="vn-hc"><b>${esc(x.ten)}</b> <span class="mu">${esc(hcKieu(x.kieu))}</span>` +
    `<span style="margin-left:auto"></span><button type="button" data-hc="${esc(x.id)}" data-xem title="${esc(T("hiện ranh giới trên bản đồ"))}">👁</button>` +
    `<button type="button" data-hc="${esc(x.id)}" class="on">${esc(T("Lấy làm vùng"))}</button></div>`).join("");
}
function hcLay(id, cach) {
  const x = HC.ds.find(q => q.id === id); if (!x) return;
  const mp = vgMP(x.gj);
  if (cach === "xem") { if (!HC.lop) HC.lop = L.layerGroup().addTo(map); HC.lop.eachLayer(l => { if (l.feature) HC.lop.removeLayer(l); });
    L.geoJSON(x.gj, {style: {color: "#7c3aed", weight: 2, dashArray: "5 4", fillOpacity: 0.04}, interactive: false, pmIgnore: true}).addTo(HC.lop);
    const b = vnBL(mp); map.fitBounds([[b[1], b[0]], [b[3], b[2]]], {padding: [20, 20]}); return; }
  try { const g = vnTao(mp, "hc", x.ten, {osm: x.osm.join("/"), cap_hc: x.kieu, dia_danh: x.day});
    if (HC.lop) HC.lop.clearLayers(); const e = gs$("vnHC"); if (e) e.hidden = true; vnDen(g.id);
    msg(T("đã lấy {t} làm vùng nghiên cứu ({a})", {t: x.ten, a: vnDT(g.ha)}), "ok", 4000); }
  catch (e) { msg(e.message, "er", 5000); }
}
(function hcGan() {                                    // kiểu "hành chính tại điểm" trong bảng Vùng nghiên cứu và nút bút trên bản đồ
  VN_IC.hc = '<svg viewBox="0 0 24 24"><path d="M12 21s-6-5.5-6-10a6 6 0 1 1 12 0c0 4.5-6 10-6 10z"/><path d="M9 10.5l2 2 4-4"/></svg>';
  VN_NUT.hc = "Hành chính tại điểm"; VN_HINH.hc = "đơn vị hành chính";
  VN_HD.hc = "nhấp một điểm trên bản đồ: trang liệt kê mọi cấp hành chính chứa điểm (quốc gia, tỉnh, huyện, xã…), chọn một cấp để lấy ranh giới. Esc: huỷ.";
  const cc = gs$("vnCC"); if (cc && !cc.querySelector('[data-ve="hc"]')) { cc.querySelector("#vnNhapB").insertAdjacentHTML("beforebegin", `<button type="button" data-ve="hc">${VN_IC.hc}<span data-t="h_hc"></span></button>`);
    cc.querySelector('[data-ve="hc"]').onclick = () => vnLam("hc"); }
  const bay = gs$("vnBay"); if (bay && !bay.querySelector('[data-bay="hc"]')) { bay.querySelector('[data-bay="tep"]').insertAdjacentHTML("beforebegin", `<button type="button" data-bay="hc">${VN_IC.hc}</button>`);
    bay.querySelector('[data-bay="hc"]').onclick = () => vnLam("hc"); }
  const st = document.createElement("style"); st.textContent = "#vnHC{margin:4px 0;border:1px solid #ddd6fe;border-radius:6px;padding:4px 6px;background:#fbfaff}#vnHC[hidden]{display:none}.vn-hc{display:flex;gap:6px;align-items:center;padding:2px 0;border-bottom:1px solid #f2f4f7}.vn-hc:last-child{border-bottom:0}.vn-hc button{padding:1px 6px}";
  document.head.appendChild(st);
})();
const _vnNhap321 = vnNhap;
vnNhap = function (q) { if (VN.mode === "hc") { vnHuyVe(true); hcNhap(q); return; } return _vnNhap321.apply(this, arguments); };
const _vnChu321 = vnChu;
vnChu = function () { _vnChu321.apply(this, arguments); const w = gs$("vnP"); if (!w) return;
  w.querySelectorAll('[data-t="h_hc"]').forEach(e => { e.textContent = T(VN_NUT.hc); });
  const t = T("Chọn đơn vị hành chính chứa một điểm nhấp trên bản đồ (mọi cấp, dữ liệu OpenStreetMap)");
  document.querySelectorAll('[data-ve="hc"],[data-bay="hc"]').forEach(b => { b.title = t; }); };

/* ---------------- ② giám sát: nguồn ảnh ---------------- */
const GS_PC = "https://planetarycomputer.microsoft.com/api";
const GS_VE = {};                                        // vé SAS theo tài khoản/thùng chứa của Planetary Computer
async function gsSas(href) {                           // một vé cho mỗi tài khoản/thùng chứa, kể cả khi nhiều tệp xin cùng lúc
  const m = /^https:\/\/([^.]+)\.blob\.core\.windows\.net\/([^/]+)\//.exec(href); if (!m) return href;
  const k = m[1] + "/" + m[2]; let v = GS_VE[k];
  if (!v || (v.het && v.het - Date.now() < 10 * 60e3)) {
    v = GS_VE[k] = {p: fetch(`${GS_PC}/sas/v1/token/${k}`).then(r => { if (!r.ok) throw new Error("SAS " + r.status); return r.json(); })};
    v.p.then(j => { v.token = j.token; v.het = Date.parse(j["msft:expiry"]) || Date.now() + 30 * 60e3; }, () => { if (GS_VE[k] === v) delete GS_VE[k]; }); }
  const j = await v.p; return href + (href.includes("?") ? "&" : "?") + j.token;
}
const GS_SIN = "+proj=sinu +lon_0=0 +x_0=0 +y_0=0 +a=6371007.181 +b=6371007.181 +units=m +no_defs";   // proj4js bỏ qua +R của sinu (dùng ellipsoid WGS 84, lệch ~19 km): ghi a = b
/* bang: tên băng trong lõi (tên S2 cho băng quang học để dùng chung công thức chỉ số); tai: tài sản STAC -> băng; mask: băng mặt nạ */
const GS_NG = {
  s2: {ten: "Sentinel-2 L2A (10 m, từ 2017)", loai: "s2oc", ng: "s2", nam0: 2017, res: 10, bang: ["B2", "B3", "B4", "B5", "B6", "B7", "B8", "B8A", "B11", "B12"], quang: true},
  ls: {ten: "Landsat 4–9 C2 L2 (30 m, từ 1984; có nhiệt độ bề mặt)", loai: "s2oc", ng: "ls", nam0: 1984, res: 30, bang: ["B2", "B3", "B4", "B8", "B11", "B12", "ST"], quang: true},
  hls: {ten: "HLS v2: Landsat + Sentinel-2 hài hoà (30 m, từ 2013)", loai: "pc", nam0: 2013, res: 30, bang: ["B2", "B3", "B4", "B8", "B11", "B12"], quang: true, may: true,
        coll: {"hls2-s30": {B02: "B2", B03: "B3", B04: "B4", B08: "B8", B11: "B11", B12: "B12", Fmask: "MASK"}, "hls2-l30": {B02: "B2", B03: "B3", B04: "B4", B05: "B8", B06: "B11", B07: "B12", Fmask: "MASK"}},
        doi: dn => (dn > -100 && dn !== -9999 ? dn * 1e-4 : NaN), ok: v => v !== 255 && (v & 15) === 0},
  mod09: {ten: "MODIS phản xạ 8 ngày MOD09A1/MYD09A1 (500 m, từ 2000)", loai: "pc", nam0: 2000, res: 463, bang: ["B2", "B3", "B4", "B8", "B11", "B12"], quang: true,
          coll: {"modis-09A1-061": {sur_refl_b03: "B2", sur_refl_b04: "B3", sur_refl_b01: "B4", sur_refl_b02: "B8", sur_refl_b06: "B11", sur_refl_b07: "B12", sur_refl_state_500m: "MASK"}},
          doi: dn => (dn > -100 && dn !== -28672 ? dn * 1e-4 : NaN), ok: v => (((v & 3) === 0) || ((v & 3) === 3)) && !(v & 4) && !(v & 1024), sin: true},
  mod13: {ten: "MODIS NDVI, EVI 16 ngày MOD13Q1 (250 m, từ 2000)", loai: "pc", nam0: 2000, res: 232, bang: ["NDVI", "EVI"],
          coll: {"modis-13Q1-061": {"250m_16_days_NDVI": "NDVI", "250m_16_days_EVI": "EVI", "250m_16_days_pixel_reliability": "MASK"}},
          doi: dn => (dn > -2001 && dn !== -3000 ? dn * 1e-4 : NaN), ok: v => v === 0 || v === 1, sin: true},
  mod11: {ten: "MODIS nhiệt độ bề mặt 8 ngày MOD11A2 (1 km, từ 2000)", loai: "pc", nam0: 2000, res: 927, bang: ["LSTD", "LSTN"],
          coll: {"modis-11A2-061": {LST_Day_1km: "LSTD", LST_Night_1km: "LSTN", QC_Day: "MASK"}},
          doi: dn => (dn > 0 ? dn * 0.02 - 273.15 : NaN), ok: v => (v & 3) < 2, sin: true},
  s1: {ten: "Sentinel-1 RTC radar VV, VH (10 m, từ 2015)", loai: "s2oc", ng: "s1", nam0: 2015, res: 10, bang: ["VV", "VH"]}};
try { S2OC.NGUON.ls.tai.lwir11 = "ST"; S2OC.NGUON.ls.tai.lwir = "ST"; } catch (e) { /* lõi S2 trực tuyến chưa có */ }
/* chỉ số giám sát có sẵn: bt (công thức theo tên băng S2) hoặc dac (tính riêng từ băng của nguồn); nguong: ngưỡng tính diện tích */
const GS_NHOM = [["tv", "Thực vật"], ["nuoc", "Nước và bờ"], ["clnuoc", "Chất lượng nước (trong mặt nước)"], ["dat", "Đất, độ mặn, khô hạn"], ["dt", "Đô thị, xây dựng"],
                 ["chay", "Cháy"], ["nhiet", "Nhiệt độ bề mặt"], ["radar", "Radar"]];
const GS_CS = [
  {id: "NDVI", nhom: "tv", ten: "NDVI", bt: "(B8 - B4) / (B8 + B4)", mau: "ndvi", lo: -0.2, hi: 0.9, nguong: [0.3, ">", "thực vật (NDVI > 0.3)"]},
  {id: "EVI", nhom: "tv", ten: "EVI", bt: "2.5 * (B8 - B4) / (B8 + 6 * B4 - 7.5 * B2 + 1)", mau: "ndvi", lo: -0.2, hi: 0.8},
  {id: "SAVI", nhom: "tv", ten: "SAVI", bt: "1.5 * (B8 - B4) / (B8 + B4 + 0.5)", mau: "ndvi", lo: -0.2, hi: 0.8},
  {id: "NDRE", nhom: "tv", ten: "NDRE (S2)", bt: "(B8 - B5) / (B8 + B5)", mau: "ndvi", lo: -0.1, hi: 0.6},
  {id: "NDMI", nhom: "tv", ten: "NDMI độ ẩm thực vật", bt: "(B8 - B11) / (B8 + B11)", mau: "burd", lo: -0.5, hi: 0.6},
  {id: "MOD_NDVI", nhom: "tv", ten: "NDVI MODIS (sản phẩm)", dac: "NDVI", mau: "ndvi", lo: -0.2, hi: 0.9, nguong: [0.3, ">", "thực vật (NDVI > 0.3)"]},
  {id: "MOD_EVI", nhom: "tv", ten: "EVI MODIS (sản phẩm)", dac: "EVI", mau: "ndvi", lo: -0.2, hi: 0.8},
  {id: "MNDWI", nhom: "nuoc", ten: "MNDWI", bt: "(B3 - B11) / (B3 + B11)", mau: "burd", lo: -0.6, hi: 0.6, nguong: [0, ">", "mặt nước (MNDWI > 0)"], nuoc: 1},
  {id: "NDWI", nhom: "nuoc", ten: "NDWI (McFeeters)", bt: "(B3 - B8) / (B3 + B8)", mau: "burd", lo: -0.6, hi: 0.6, nguong: [0, ">", "mặt nước (NDWI > 0)"], nuoc: 2},
  {id: "AWEISH", nhom: "nuoc", ten: "AWEIsh", bt: "B2 + 2.5 * B3 - 1.5 * (B8 + B11) - 0.25 * B12", mau: "burd", lo: -0.6, hi: 0.4, nguong: [0, ">", "mặt nước (AWEIsh > 0)"]},
  {id: "WRI", nhom: "nuoc", ten: "WRI", bt: "(B3 + B4) / (B8 + B11)", mau: "burd", lo: 0, hi: 2.5},
  {id: "NDTI", nhom: "clnuoc", ten: "NDTI độ đục", bt: "(B4 - B3) / (B4 + B3)", mau: "duc", lo: -0.4, hi: 0.3, trongNuoc: true},
  {id: "TURB", nhom: "clnuoc", ten: "Độ đục Nechad (FNU, ước tính)", bt: "228.1 * B4 / (1 - B4 / 0.1641)", mau: "duc", lo: 0, hi: 80, trongNuoc: true},
  {id: "NDCI", nhom: "clnuoc", ten: "NDCI diệp lục (S2)", bt: "(B5 - B4) / (B5 + B4)", mau: "chl", lo: -0.2, hi: 0.4, trongNuoc: true},
  {id: "CHL2B", nhom: "clnuoc", ten: "Tỉ số B5/B4 (diệp lục, S2)", bt: "B5 / B4", mau: "chl", lo: 0.6, hi: 2, trongNuoc: true},
  {id: "CDOM", nhom: "clnuoc", ten: "Tỉ số B3/B4 (chất hữu cơ hoà tan)", bt: "B3 / B4", mau: "chl", lo: 0.6, hi: 2.5, trongNuoc: true},
  {id: "BSI", nhom: "dat", ten: "BSI đất trống", bt: "((B11 + B4) - (B8 + B2)) / ((B11 + B4) + (B8 + B2))", mau: "rdbu", lo: -0.4, hi: 0.4},
  {id: "SI", nhom: "dat", ten: "SI độ mặn √(B2·B4)", bt: "sqrt(B2 * B4)", mau: "mat", lo: 0, hi: 0.3},
  {id: "NDSIM", nhom: "dat", ten: "NDSI độ mặn (B4 − B8)/(B4 + B8)", bt: "(B4 - B8) / (B4 + B8)", mau: "mat", lo: -0.6, hi: 0.4},
  {id: "NDBI", nhom: "dt", ten: "NDBI", bt: "(B11 - B8) / (B11 + B8)", mau: "rdbu", lo: -0.5, hi: 0.5, nguong: [0, ">", "xây dựng, đất trống (NDBI > 0)"]},
  {id: "UI", nhom: "dt", ten: "UI đô thị", bt: "(B12 - B8) / (B12 + B8)", mau: "rdbu", lo: -0.6, hi: 0.4},
  {id: "IBI", nhom: "dt", ten: "IBI", bt: "(2 * B11 / (B11 + B8) - (B8 / (B8 + B4) + B3 / (B3 + B11))) / (2 * B11 / (B11 + B8) + (B8 / (B8 + B4) + B3 / (B3 + B11)))", mau: "rdbu", lo: -0.4, hi: 0.3},
  {id: "NBR", nhom: "chay", ten: "NBR", bt: "(B8 - B12) / (B8 + B12)", mau: "ndvi", lo: -0.4, hi: 0.8},
  {id: "NBR2", nhom: "chay", ten: "NBR2", bt: "(B11 - B12) / (B11 + B12)", mau: "ndvi", lo: -0.2, hi: 0.4},
  {id: "LST", nhom: "nhiet", ten: "Nhiệt độ bề mặt Landsat (°C)", dac: "ST", mau: "nhiet", don: "°C"},
  {id: "LSTD", nhom: "nhiet", ten: "Nhiệt độ bề mặt ban ngày MODIS (°C)", dac: "LSTD", mau: "nhiet", don: "°C"},
  {id: "LSTN", nhom: "nhiet", ten: "Nhiệt độ bề mặt ban đêm MODIS (°C)", dac: "LSTN", mau: "nhiet", don: "°C"},
  {id: "VVDB", nhom: "radar", ten: "VV (dB)", dac: "VVDB", mau: "xam", lo: -25, hi: 0, nguong: [-16, "<", "mặt nước radar (VV < −16 dB)"], nuoc: 3, don: "dB"},
  {id: "VHDB", nhom: "radar", ten: "VH (dB)", dac: "VHDB", mau: "xam", lo: -30, hi: -5, don: "dB"},
  {id: "RVI", nhom: "radar", ten: "RVI = 4·VH/(VV + VH)", dac: "RVI", mau: "ndvi", lo: 0, hi: 1},
  {id: "VHVV", nhom: "radar", ten: "VH − VV (dB)", dac: "VHVV", mau: "rdbu", lo: -15, hi: -3, don: "dB"}];
const GS_MAU = {ndvi: ["#7f3b08", "#d8b365", "#f6f3c0", "#8cc63f", "#1a7a33"], burd: ["#b2182b", "#ef8a62", "#fddbc7", "#f7f7f7", "#d1e5f0", "#67a9cf", "#2166ac"],
  rdbu: ["#2166ac", "#67a9cf", "#d1e5f0", "#f7f7f7", "#fddbc7", "#ef8a62", "#b2182b"], nhiet: ["#313695", "#4575b4", "#74add1", "#fee090", "#f46d43", "#d73027", "#a50026"],
  duc: ["#08306b", "#2171b5", "#9ecae1", "#fdd49e", "#d7301f", "#7f0000"], chl: ["#08519c", "#3182bd", "#9ecae1", "#c7e9c0", "#41ab5d", "#006d2c"],
  mat: ["#f7fcf5", "#e5f5e0", "#fee391", "#fe9929", "#cc4c02", "#662506"], xam: ["#000000", "#ffffff"], viridis: ["#440154", "#3b528b", "#21918c", "#5ec962", "#fde725"],
  xu: ["#b2182b", "#ef8a62", "#f7f7f7", "#67a9cf", "#2166ac"], tsn: ["#ffffff", "#c6dbef", "#6baed6", "#2171b5", "#08306b"], cao: ["#0b6e4f", "#73b06f", "#f2e394", "#c99b5b", "#8c5a3c", "#ffffff"]};
const GS_GOP = [["tv", "trung vị"], ["tb", "trung bình"], ["min", "nhỏ nhất"], ["max", "lớn nhất"], ["p10", "phân vị 10"], ["p90", "phân vị 90"], ["std", "độ lệch chuẩn"], ["n", "số lần quan sát"]];
const GS_TINH = [["jrc", "JRC Global Surface Water (1984–2020): tần suất, chuyển đổi mặt nước"], ["wc", "ESA WorldCover 10 m (2020, 2021)"], ["io", "Esri LULC 10 m hằng năm (2017–2023)"],
                 ["dem", "Copernicus DEM GLO-30: độ cao"], ["chay", "MODIS MCD64A1: vùng cháy theo năm"]];
const GS_MAC = {vung: "nhin", nguon: "s2", A: 2018, B: 2025, buoc: "nam", t1: 1, t2: 12, may: 50, toiDa: 24, luoi: 250, gop: ["tv"], cach: "cs", phu: 70,
                cs: ["NDVI", "MNDWI", "NDBI", "NDTI"], them: [], tinh: ["jrc", "io"], op: 0.85};
var GS_MB_TOI_DA = 1500, GS_MB_NANG = 600;
const GS_HOOK = [], GS_HOOK_XONG = [];                   // bản 3.22: việc chạy thêm sau phân tích mỗi nguồn (đường bờ...), sau mọi nguồn (khí hậu...)             // bản 3.21.3: giới hạn, ngưỡng cảnh báo bộ nhớ kết quả (mọi nguồn)
var GS = {o: Object.assign({}, GS_MAC, ls("laymau_hp_gs_v1") || {}), kqs: [], iKq: 0, kq: null, tok: 0, chay: false, hien: null, tab: "nd", xem: null};
function gsLuu() { ls("laymau_hp_gs_v1", GS.o); }
function gsTen(c) { return c.thuVien ? c.ten : T(c.ten); }               // tên chỉ số theo ngôn ngữ đang chọn (chỉ số thư viện giữ tên gốc)
function gsCsDinh(id) {                                 // định nghĩa chỉ số: có sẵn của trang giám sát, hoặc của thư viện
  const p = GS_CS.find(c => c.id === id); if (p) return p;
  const d = typeof csDinh === "function" ? csDinh(id) : null; if (!d || !d.bt) return null;
  const g = typeof CS_GOC !== "undefined" && CS_GOC[id] ? CS_GOC[id] : {};
  return {id, ten: d.ten || id, bt: d.bt, mau: g.mau || "viridis", lo: g.lo, hi: g.hi, thuVien: true};
}
function gsCsBien(id, ng) {                             // chỉ số biên dịch theo băng của nguồn -> {id, ten, f(v), chi, ...} hoặc null
  const d = gsCsDinh(id), N = GS_NG[ng]; if (!d || !N) return null; const B = N.bang, i = b => B.indexOf(b);
  if (d.dac) {
    const k = d.dac, j = i(k === "VVDB" || k === "RVI" || k === "VHVV" ? "VV" : k === "VHDB" ? "VH" : k);
    if (j < 0) return null; const jh = i("VH");
    const f = k === "VVDB" ? v => (v[j] > 0 ? 10 * Math.log10(v[j]) : null) : k === "VHDB" ? v => (v[j] > 0 ? 10 * Math.log10(v[j]) : null)
      : k === "RVI" ? v => (v[j] > 0 && v[jh] > 0 ? 4 * v[jh] / (v[j] + v[jh]) : null) : k === "VHVV" ? v => (v[j] > 0 && v[jh] > 0 ? 10 * Math.log10(v[jh] / v[j]) : null) : v => v[j];
    return Object.assign({}, d, {f, chi: k === "RVI" || k === "VHVV" ? [j, jh] : [j]});
  }
  try { const f = CORE.bieuThuc(d.bt, B, typeof CHISO_IDB !== "undefined" && CHISO_IDB ? CHISO_IDB.hang : {}); if (!f || !f.chi || !f.chi.length) return null;
    return Object.assign({}, d, {f, chi: f.chi.slice()}); } catch (e) { return null; }
}
function gsKyDS(o) {                                    // các kỳ: [{k, nhan, dt (STAC datetime), x (năm thập phân giữa kỳ), a, b}]
  const out = [], p2 = n => (n < 10 ? "0" : "") + n, cuoiThang = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
  for (let y = o.A; y <= o.B; y++) {
    if (o.buoc === "nam") { const dt = S2OC.cuaSo(y, [o.t1, o.t2]), y0 = o.t1 > o.t2 ? y - 1 : y, x = (y0 + (o.t1 - 1) / 12 + y + o.t2 / 12) / 2;
      out.push({k: String(y), nhan: String(y), dt, x, y}); }
    else if (o.buoc === "quy") for (let q = 1; q <= 4; q++) { const m1 = 3 * q - 2, m2 = 3 * q;
      out.push({k: `${y}Q${q}`, nhan: `${y}·Q${q}`, dt: `${y}-${p2(m1)}-01T00:00:00Z/${y}-${p2(m2)}-${cuoiThang(y, m2)}T23:59:59Z`, x: y + (m1 - 1 + 1.5) / 12, y}); }
    else for (let m = o.t1 <= o.t2 ? o.t1 : 1; m <= (o.t1 <= o.t2 ? o.t2 : 12); m++)
      out.push({k: `${y}-${p2(m)}`, nhan: `${y}-${p2(m)}`, dt: `${y}-${p2(m)}-01T00:00:00Z/${y}-${p2(m)}-${cuoiThang(y, m)}T23:59:59Z`, x: y + (m - 0.5) / 12, y});
  }
  const nay = new Date(); return out.filter(q => Date.parse(q.dt.split("/")[0]) < nay.getTime());
}

/* ---------------- tìm cảnh ---------------- */
async function gsTimPC(colls, bbox, dt, may, toiDa) {   // STAC Planetary Computer, có lật trang
  let body = {collections: colls, bbox, limit: 250}, out = [], url = `${GS_PC}/stac/v1/search`;
  if (dt) body.datetime = dt; if (may != null) body.query = {"eo:cloud_cover": {lte: +may}};
  for (let trang = 0; trang < 6 && url; trang++) {
    const r = await hcFetch(url, {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify(body)}, 30000); if (!r.ok) throw new Error("STAC " + r.status);
    const j = await r.json(); out = out.concat(j.features || []);
    const nx = (j.links || []).find(l => l.rel === "next"); if (!nx || out.length >= (toiDa || 1500)) break;
    url = nx.href; body = nx.body ? Object.assign({}, body, nx.body) : body; if (nx.method === "GET") { body = null; }
    if (!body) { const r2 = await hcFetch(url, {}, 30000); if (!r2.ok) break; const j2 = await r2.json(); out = out.concat(j2.features || []); break; }
  }
  return out;
}
function gsCanhPC(it, ng) {                            // bản ghi cảnh của nguồn Planetary Computer (cùng dạng S2OC.thuGon)
  const N = GS_NG[ng], map_ = N.coll[it.collection] || Object.values(N.coll)[0], p = it.properties || {}, f = {};
  Object.keys(map_).forEach(k => { const a = it.assets[k]; if (a && a.href) f[map_[k]] = a.href; });
  const wkt = String(p["proj:wkt2"] || ""), epsg = p["proj:epsg"] || (/sinusoidal/i.test(wkt) || N.sin ? "sinu" : 0);
  const ngay = String(p.datetime || p.start_datetime || "").slice(0, 10);
  return {id: it.id, ngay, may: p["eo:cloud_cover"] != null ? +p["eo:cloud_cover"] : null, epsg, f, dir: "", s: 1, o: 0, ng, pc: true, nen: p.platform || "", coll: it.collection};
}
async function gsTim(ng, bbox, dt, may) {
  const N = GS_NG[ng];
  if (N.loai === "s2oc") return S2OC.tim({nguon: N.ng, bbox, datetime: dt, may: N.quang ? may : null, gioi_han: 200});
  const its = await gsTimPC(Object.keys(N.coll), bbox, dt, N.may ? may : null);
  const gap = {};                                       // cùng ngày cùng ô: giữ một bản
  its.map(it => gsCanhPC(it, ng)).filter(s => s.f.MASK && s.epsg).forEach(s => { const k = s.ngay + "|" + s.id.replace(/\.\d{13}$/, "").split(".").slice(2, 3).join("") + "|" + s.coll + "|" + (s.nen || "");
    if (!gap[k] || (s.may || 0) < (gap[k].may || 0)) gap[k] = s; });
  return Object.values(gap).sort((a, b) => (a.may || 0) - (b.may || 0) || (a.ngay < b.ngay ? -1 : 1));
}
async function gsUrl(sc, b) { if (!sc.pc) return S2OC.url(sc, b); const h = sc.f[b]; return h ? gsSas(h) : null; }

/* ---------------- toạ độ cảnh trên lưới phân tích ---------------- */
function gsProj(epsg) { return epsg === "sinu" ? GS_SIN : epsg === 4326 ? "EPSG:4326" : epsg === 3857 ? "EPSG:3857" : S2OC.projUTM(epsg); }
function gsLuoi(epsg, g, X) {                           // -> {X, Y, px} toạ độ tâm điểm ảnh trong hệ của cảnh
  const k = String(epsg); if (X.luoi[k]) return X.luoi[k];
  if (typeof epsg === "number" && epsg > 32600 && epsg < 32800) return (X.luoi[k] = S2OC.luoiAnh(epsg, g.bb, g.w, g.h));
  const N = g.w * g.h, XX = new Float64Array(N), YY = new Float64Array(N), d = gsProj(epsg), tf = epsg === 4326 ? null : proj4("EPSG:4326", d);
  for (let j = 0; j < g.h; j++) for (let i = 0; i < g.w; i++) { const ll = CORE.m2ll(g.x0 + (i + 0.5) * g.res, g.y1 - (j + 0.5) * g.res), q = tf ? tf.forward(ll) : ll, k2 = j * g.w + i; XX[k2] = q[0]; YY[k2] = q[1]; }
  const i0 = Math.floor(g.h / 2) * g.w + Math.floor(g.w / 2), i1 = Math.min(N - 1, i0 + 1);
  return (X.luoi[k] = {X: XX, Y: YY, px: Math.max(1e-9, Math.hypot(XX[i1] - XX[i0], YY[i1] - YY[i0]))});
}
async function gsTrong(u, G) {                          // điểm ảnh nằm trong khung ảnh của tệp (đọc ngoài khung trả 0, dễ nhầm với giá trị 0 thật)
  const t = await S2OC.tiff(u), b = t._bb, n = G.X.length, m = new Uint8Array(n);
  for (let i = 0; i < n; i++) m[i] = G.X[i] >= b[0] && G.X[i] < b[2] && G.Y[i] > b[1] && G.Y[i] <= b[3] ? 1 : 0;
  return m;
}

/* ---------------- đọc một kỳ ---------------- */
function gsDung(X) { if (X.dung ? X.dung() : X.tok !== GS.tok) throw Object.assign(new Error("dừng"), {dung: true}); }   // bản 3.24: công cụ khác dùng lõi đọc này thì tự cấp X.dung
async function gsMotCanh(sc, X, d, KQ) {                // ghi giá trị các băng của một cảnh vào ô ngày d (chỉ điểm ảnh còn trống của ngày) -> số điểm ảnh
  const N = X.N, ng = X.ng, Nn = GS_NG[ng], nb = X.bang.length, G = gsLuoi(sc.epsg, X.g, X);
  const uM = await gsUrl(sc, Nn.loai === "s2oc" ? "SCL" : "MASK"); if (!uM) return 0;
  if (Nn.loai === "s2oc") await S2OC.chuanBi([sc]);
  const trong = sc.pc ? await vgThuLai(() => gsTrong(uM, G), uM) : null;
  const msk = await vgThuLai(() => S2OC.layMau(uM, G, [0]), uM); gsDung(X);
  const B0 = KQ.B[0], off = d * N; let can = 0;
  const okM = i => (trong && !trong[i] ? false : Nn.loai === "s2oc" ? S2OC.quang(Nn.ng, msk[i]) : Nn.ok(msk[i]));
  for (let i = 0; i < N; i++) if ((!X.vung || X.vung[i]) && B0[off + i] !== B0[off + i] && okM(i)) can++;
  if (can < Math.max(1, 5e-4 * X.nV)) return 0;
  const them = Nn.loai === "s2oc" ? S2OC.canThem(sc).filter(b => !X.bang.includes(b)) : [], all = X.bang.concat(them);
  const urls = await Promise.all(all.map(b => gsUrl(sc, b)));
  const vs = await Promise.all(urls.map(u => (u ? vgThuLai(() => S2OC.layMau(u, G, [0]), u) : Promise.resolve(null)))); gsDung(X);
  const iB2 = all.indexOf("B2"), lsB = ng === "ls" && iB2 >= 0 && vs[iB2], s = sc.s, o = sc.o; let co = 0;
  for (let i = 0; i < N; i++) {
    if ((X.vung && !X.vung[i]) || B0[off + i] === B0[off + i] || !okM(i)) continue;
    if (lsB) { const dn = vs[iB2][i]; if (dn > 0 && (dn * s + o) * 10000 > S2OC.SANG) continue; }
    let duoc = false;
    for (let q = 0; q < nb; q++) {
      const v = vs[q]; if (!v) continue; const dn = v[i], b = all[q]; let x = NaN;
      if (Nn.loai === "s2oc") { if (ng === "s1") x = dn > 0 ? dn : NaN; else if (b === "ST") x = dn > 0 ? dn * 0.00341802 + 149 - 273.15 : NaN; else x = dn > 0 ? dn * s + o : NaN; }
      else x = Nn.doi(dn);
      if (x === x) { KQ.B[q][off + i] = x; duoc = true; }
    }
    if (duoc) co++; else KQ.B[0][off + i] = NaN;
  }
  return co;
}
async function gsDocKy(P, X, iKy, soKy) {
  const o = X.o, ds0 = await vgThuLai(() => gsTim(X.ng, X.bl, P.dt, o.may), "STAC"); gsDung(X);
  const ds = hqChonDeu(ds0, o.toiDa), nhom = new Map(); ds.forEach(sc => { const a = nhom.get(sc.ngay) || []; a.push(sc); nhom.set(sc.ngay, a); });
  const ngays = [...nhom.keys()].sort(), D = ngays.length, nb = X.bang.length;
  const KQ = {B: Array.from({length: nb}, () => new Float32Array(Math.max(1, D) * X.N).fill(NaN)), D, st: {tim: ds0.length, doc: ds.length, dung: 0, ds: []}};
  let xong = 0;
  await hqHang(ngays.map((n, d) => [n, d]), 3, async ([ngay, d]) => {
    gsDung(X); let co = 0;
    for (const sc of nhom.get(ngay)) { try { const k = await gsMotCanh(sc, X, d, KQ); if (k) { co += k; KQ.st.ds.push(sc); } } catch (e) { if (e.dung) throw e; X.loi++; if (!X.loiMau) X.loiMau = String(e && e.message || e); } }
    if (co) KQ.st.dung++;
    xong++; (X.tien || gsTien)((iKy + xong / Math.max(1, D)) / soKy); (X.tt || gsTT)(T("kỳ {k}: cảnh {i}/{n}", {k: P.nhan, i: xong, n: D}));
  });
  KQ.st.ds.sort((a, b) => (a.ngay < b.ngay ? -1 : 1)); KQ.ngay = ngays;
  return KQ;
}
/* bản 3.21.3: các vòng lặp lớn chạy từng khúc và nhường luồng (≤ 30 ms mỗi lần) để trình duyệt không «không phản hồi» */
const GS_NGHI = {t: 0, n: 0};
function gsGio() { return typeof performance !== "undefined" && performance.now ? performance.now() : Date.now(); }
async function gsNghi(ep) { const t = gsGio(); if (ep || t - GS_NGHI.t > 30) { GS_NGHI.n++; await new Promise(r => setTimeout(r, 0)); GS_NGHI.t = gsGio(); } }
async function gsTongHop(KQ, X, cs) {                   // ảnh tổng hợp của kỳ cho mọi chỉ số × phép -> {cid: {gop: Float32Array}}
  const N = X.N, D = KQ.D, nb = X.bang.length, buf = new Array(nb).fill(0), tmp = new Float64Array(Math.max(1, D)), out = {}, gops = X.o.gop;
  cs.forEach(c => { out[c.id] = {}; gops.forEach(g => { out[c.id][g] = new Float32Array(N).fill(NaN); }); });
  if (!D) return out;
  const theoBang = X.o.cach === "bang", bTmp = theoBang ? Array.from({length: nb}, () => new Float64Array(D)) : null, khuc = Math.max(256, Math.floor(4e5 / Math.max(1, D * cs.length)));
  for (let i0 = 0; i0 < N; i0 += khuc) {
    for (let i = i0, ie = Math.min(N, i0 + khuc); i < ie; i++) {
      if (X.vung && !X.vung[i]) continue;
      if (theoBang) {                                   // gộp từng băng, rồi tính chỉ số từ băng đã gộp
        const nB = new Array(nb).fill(0);
        for (let d = 0; d < D; d++) for (let q = 0; q < nb; q++) { const v = KQ.B[q][d * N + i]; if (v === v) bTmp[q][nB[q]++] = v; }
        gops.forEach(g => { const gb = g === "n" ? "tv" : g; for (let q = 0; q < nb; q++) buf[q] = nB[q] ? GSC.gop(bTmp[q], nB[q], gb) : NaN;
          cs.forEach(c => { if (c.chi.some(q => buf[q] !== buf[q])) return; const x = g === "n" ? Math.min(...c.chi.map(q => nB[q])) : c.f(buf); if (x != null && isFinite(x)) out[c.id][g][i] = x; }); });
      } else cs.forEach(c => {                          // mỗi lần quan sát -> chỉ số -> gộp
        let n = 0;
        for (let d = 0; d < D; d++) { let ok = true; for (const q of c.chi) { const v = KQ.B[q][d * N + i]; if (v !== v) { ok = false; break; } buf[q] = v; } if (!ok) continue;
          const x = c.f(buf); if (x != null && isFinite(x)) tmp[n++] = x; }
        if (n) gops.forEach(g => { out[c.id][g][i] = GSC.gop(tmp, n, g); });
      });
    }
    await gsNghi(); if (X.tok != null) gsDung(X);
  }
  return out;
}
function gsDungTok(tok) { if (tok != null && tok !== GS.tok) throw Object.assign(new Error("dừng"), {dung: true}); }
async function gsXuTheAsync(xx, cot, m, mua, tok) {    // xu thế từng điểm ảnh, từng khúc
  const N = cot[0].length, K = cot.length, out = {b: new Float32Array(N).fill(NaN), p: new Float32Array(N).fill(NaN), n: new Uint8Array(N)};
  const khuc = Math.max(64, Math.floor(3e6 / Math.max(1, mua ? K * K / 6 : K * K)));
  for (let i = 0; i < N; i += khuc) { if (mua) GSC.xuTheDiemMua(xx, cot, m, mua, i, Math.min(N, i + khuc), out); else GSC.xuTheDiem(xx, cot, m, i, Math.min(N, i + khuc), out);
    await gsNghi(); gsDungTok(tok); }
  return out;
}
async function gsTVdiemAsync(A, ks, N, m, tok) {        // trung vị từng điểm ảnh qua các kỳ ks, từng khúc
  const out = new Float32Array(N).fill(NaN), v = new Float64Array(Math.max(1, ks.length)), khuc = Math.max(512, Math.floor(1e6 / Math.max(1, ks.length)));
  for (let i0 = 0; i0 < N; i0 += khuc) { for (let i = i0, ie = Math.min(N, i0 + khuc); i < ie; i++) { if (m && !m[i]) continue; let n = 0; for (const k of ks) { const x = A[k][i]; if (x === x) v[n++] = x; } if (n) out[i] = GSC.gop(v, n, "tv"); }
    await gsNghi(); gsDungTok(tok); }
  return out;
}

/* ---------------- lớp tham chiếu tĩnh ---------------- */
async function gsDocTinh(its, tai, X, doi, epsgCua) {   // các tệp (ô) phủ phạm vi -> một mảng Float32 (ô đầu có dữ liệu thắng)
  const N = X.N, out = new Float32Array(N).fill(NaN);
  for (const it of its) {
    const a = it.assets && it.assets[tai]; if (!a || !a.href) continue;
    const epsg = epsgCua ? epsgCua(it) : (it.properties["proj:epsg"] || 4326), G = gsLuoi(epsg, X.g, X), u = await gsSas(a.href);
    const tr = await vgThuLai(() => gsTrong(u, G), u), v = await vgThuLai(() => S2OC.layMau(u, G, [0]), u); gsDung(X);
    for (let i = 0; i < N; i++) { if (!tr[i] || out[i] === out[i] || (X.vung && !X.vung[i])) continue; const x = doi(v[i]); if (x === x) out[i] = x; }
  }
  return out;
}
async function gsTinh(X, ma) {                          // -> {jrc: {occ, tr}, wc: {2020, 2021}, io: {nam: arr}, dem, chay: {nam: Uint8}}
  const R = {}, bb = X.bl, okC = v => (v > 0 && v < 250 ? v : NaN);
  if (ma.includes("jrc")) { gsTT(T("đang đọc JRC Global Surface Water…")); const its = await gsTimPC(["jrc-gsw"], bb);
    R.jrc = {occ: await gsDocTinh(its, "occurrence", X, v => (v >= 0 && v <= 100 && v !== 255 ? v : NaN)), tr: await gsDocTinh(its, "transitions", X, v => (v > 0 && v <= 10 ? v : NaN))}; }
  if (ma.includes("wc")) { gsTT(T("đang đọc ESA WorldCover…")); const its = await gsTimPC(["esa-worldcover"], bb); R.wc = {};
    for (const y of [2020, 2021]) { const s = its.filter(it => String(it.id).includes("_" + y + "_")); if (s.length) R.wc[y] = await gsDocTinh(s, "map", X, okC); } }
  if (ma.includes("io")) { gsTT(T("đang đọc Esri LULC 10 m…")); const its = await gsTimPC(["io-lulc-annual-v02"], bb, null, null, 400); R.io = {};
    const ys = [...new Set(its.map(it => +String(it.id).split("-").pop()))].filter(y => y > 2000).sort();
    for (const y of ys) { R.io[y] = await gsDocTinh(its.filter(it => String(it.id).endsWith("-" + y)), "data", X, okC); } }
  if (ma.includes("dem")) { gsTT(T("đang đọc Copernicus DEM…")); const its = await gsTimPC(["cop-dem-glo-30"], bb); R.dem = await gsDocTinh(its, "data", X, v => (v > -1000 && v < 9000 ? v : NaN)); }
  if (ma.includes("chay")) { R.chay = {}; const A = Math.max(2001, X.o.A), B = X.o.B;
    for (let y = A; y <= B; y++) { gsTT(T("đang đọc vùng cháy MODIS năm {y}…", {y})); const its = await gsTimPC(["modis-64A1-061"], bb, `${y}-01-01T00:00:00Z/${y}-12-31T23:59:59Z`);
      if (!its.length) continue; const m = new Uint8Array(X.N);
      for (const it of its) { const a = await gsDocTinh([it], "Burn_Date", X, v => (v > 0 && v <= 366 ? 1 : NaN), () => "sinu"); for (let i = 0; i < X.N; i++) if (a[i] === 1) m[i] = 1; }
      R.chay[y] = m; } }
  return R;
}

/* ---------------- chạy ---------------- */
function gsTT(s) { const e = gs$("gsTT"); if (e) e.textContent = (GS.chay && GS.tienTo ? GS.tienTo : "") + (s || ""); }
function gsTien(f) { const e = gs$("gsTien"); if (f != null && GS.tienPhan) f = (GS.tienPhan.j + f) / GS.tienPhan.n; if (e) { e.hidden = f == null; e.firstChild.style.width = Math.round(100 * Math.max(0, Math.min(1, f || 0))) + "%"; } }
function gsCsChon(o) { return [...new Set((o.cs || []).concat(o.them || []))]; }
function gsDsNg(o) {                                    // bản 3.22.1: nguồn đã lưu mà trang chưa (hoặc không còn) có thì dùng Sentinel-2, không làm hỏng trang
  const n0 = GS_NG[o.nguon] ? o.nguon : "s2"; return [n0].concat((o.dsNg || []).filter(n => n !== n0 && GS_NG[n])); }
function gsTenNg(ng) { return T(GS_NG[ng].ten).split(" (")[0]; }
function gsVungPV(o) { return tgVung(o.vung); }      // bản 3.33: phạm vi phân tích (bản 3.33 mở rộng thêm vùng đệm)
function gsMatNa(g, V) { return V.mp && V.mp.length ? CORE.rasterizeRings(CORE.polysToPixRings(g, V.mp), g.w, g.h) : null; }
function gsUoc(o, ng) {                                 // ước lượng số kỳ, lưới, bộ nhớ (một kỳ khi đọc; toàn bộ kết quả)
  ng = ng || o.nguon; const N0 = GS_NG[ng]; let V = null; try { V = gsVungPV(o); } catch (e) { return null; } if (!V || !V.bb) return null;
  const lat = CORE.m2ll((V.bb[0] + V.bb[2]) / 2, (V.bb[1] + V.bb[3]) / 2)[1], cl = Math.max(0.2, Math.cos(lat * Math.PI / 180));
  const res0 = (N0.loai === "sh" ? Math.min(N0.res, Math.max(20, Math.max(V.bb[2] - V.bb[0], V.bb[3] - V.bb[1]) * cl / 24)) : N0.res) / cl;   // bản 3.22: Sentinel Hub nội suy lên lưới ≥ 24 ô cho vùng nhỏ
  const g = CORE.gridFor(V.bb, o.luoi, {x0: 0, y1: 0, res0}), ky = gsKyDS(Object.assign({}, o, {A: Math.max(o.A, N0.nam0 || o.A)})), nb = N0.bang.length;
  const nC = gsCsChon(o).filter(id => gsCsBien(id, ng)).length + 1;
  return {g, V, ky, mb: Math.round(nb * o.toiDa * g.w * g.h * 4 / 1e6), mbKq: Math.round(nC * (o.gop || ["tv"]).length * ky.length * g.w * g.h * 4 / 1e6), res: g.res * Math.cos(lat * Math.PI / 180), lat, nC};
}
async function gsChay() {                               // bản 3.21.3: một hoặc nhiều nguồn ảnh, chạy lần lượt
  if (GS.chay) { GS.tok++; GS.chay = false; GS.tienTo = ""; GS.tienPhan = null; gsNutChay(); gsTien(null); gsTT(T("đã dừng")); return; }
  gsDoc(); const o = JSON.parse(JSON.stringify(GS.o)), tok = ++GS.tok; GS.chay = true; gsNutChay();
  try {
    if (!(o.A <= o.B)) throw new Error(T("năm đầu phải nhỏ hơn hoặc bằng năm cuối"));
    const dsNg = gsDsNg(o).filter(ng => (GS_NG[ng].nam0 || 0) <= o.B); if (!dsNg.length) throw new Error(T("không có nguồn nào có ảnh trong khoảng năm đã chọn"));
    const tongMB = dsNg.reduce((s, ng) => { const U = gsUoc(o, ng); return s + (U ? U.mbKq : 0); }, 0);
    if (tongMB > GS_MB_TOI_DA) throw new Error(T("kết quả cần khoảng {m} MB bộ nhớ: giảm số chỉ số, số nguồn, độ chi tiết lưới, hoặc dùng kỳ quý hay năm", {m: Math.round(tongMB)}));
    const Ks = [], hong = [];
    for (let j = 0; j < dsNg.length; j++) {
      const ng = dsNg[j], o2 = Object.assign({}, o, {nguon: ng, A: Math.max(o.A, GS_NG[ng].nam0 || o.A), tinh: j ? [] : o.tinh});
      GS.tienTo = dsNg.length > 1 ? `${T("Nguồn {i}/{n}", {i: j + 1, n: dsNg.length})} · ${gsTenNg(ng)}: ` : ""; GS.tienPhan = dsNg.length > 1 ? {j, n: dsNg.length} : null;
      try { Ks.push(await gsChayMot(o2, tok)); }
      catch (e) { if (e.dung || dsNg.length === 1) throw e; hong.push(`${gsTenNg(ng)}: ${e.message || e}`); }
    }
    if (!Ks.length) throw new Error(hong.join("; "));
    GS.tienTo = ""; GS.tienPhan = null;
    Ks.slice(1).forEach(K2 => { if (!K2.tinhTk && Ks[0].tinhTk) { K2.tinhTk = Ks[0].tinhTk; K2.tinhTu = Ks[0].ng; } });   // thống kê tham chiếu (ha) dùng chung
    for (const f of GS_HOOK_XONG) { try { await f(Ks, o, tok); } catch (e) { if (e.dung) throw e; (Ks[0].hookLoi = Ks[0].hookLoi || []).push(String(e.message || e)); } }
    GS.kqs = Ks; GS.iKq = 0; GS.kq = Ks[0]; GS.xem = null; GS.hong = hong; GS.so = Ks.length > 1 ? gsSoNguon(Ks) : null;
    gs$("gsKQ").hidden = false; gsTT(T("đang vẽ kết quả…")); await gsVeHet();
    const K = Ks[0], X = K.X0 || {};
    gsTT(T("xong: {k} kỳ, {c} chỉ số, {n} cảnh dùng được", {k: K.ky.length, c: K.cs.filter(c => !c.an).length, n: K.st.reduce((s, q) => s + q.dung, 0)}) + (X.loi ? " · " + T("{e} cảnh lỗi đọc (bỏ qua)", {e: X.loi}) + ": " + String(X.loiMau || "").slice(0, 160) : "") +
      (Ks.length > 1 ? " · " + T("{n} nguồn: {d}", {n: Ks.length, d: Ks.map(q => gsTenNg(q.ng)).join(", ")}) : "") + (hong.length ? " · " + T("không chạy được: {d}", {d: hong.join("; ")}) : ""));
  } catch (e) { if (tok === GS.tok && !e.dung) { GS.tienTo = ""; GS.tienPhan = null; gsTT(T("lỗi: ") + (typeof vgLoiDoc === "function" ? vgLoiDoc(e) : (e.message || e))); } }
  finally { if (tok === GS.tok) { GS.chay = false; GS.tienTo = ""; GS.tienPhan = null; gsNutChay(); gsTien(null); } }
}
async function gsChayMot(o, tok) {                       // một nguồn -> K
  const U = gsUoc(o); if (!U) throw new Error(T("chưa có phạm vi"));
  if (U.mb > 1500) throw new Error(T("cần khoảng {m} MB bộ nhớ cho một kỳ: giảm lưới hoặc số cảnh tối đa mỗi kỳ", {m: U.mb}));
  const ng = o.nguon, N0 = GS_NG[ng], cs = gsCsChon(o).map(id => gsCsBien(id, ng)).filter(Boolean);
  const coNuoc = ["MNDWI", "NDWI", "VVDB"].map(id => gsCsBien(id, ng)).find(Boolean);
  if (coNuoc && !cs.some(c => c.id === coNuoc.id)) cs.push(Object.assign({}, coNuoc, {an: true}));           // chỉ số nước để tách mặt nước (không hiện nếu không chọn)
  if (!cs.filter(c => !c.an).length) throw new Error(T("chưa chọn chỉ số nào dùng được với nguồn ảnh này"));
  const g = U.g, N = g.w * g.h, V = U.V, vung = gsMatNa(g, V);
  let nV = N; if (vung) { nV = 0; for (let i = 0; i < N; i++) if (vung[i]) nV++; } if (nV < 4) throw new Error(T("phạm vi quá nhỏ"));
  const p0 = CORE.m2ll(g.bb[0], g.bb[1]), p1 = CORE.m2ll(g.bb[2], g.bb[3]), ky = U.ky; if (!ky.length) throw new Error(T("không có kỳ nào trong khoảng thời gian"));
  if (ky.length < 2) gsTT(T("chỉ có một kỳ: không tính được xu thế"));
  const bang = N0.bang.slice(); const X = {o, g, N, nV, vung, ng, bang, tok, luoi: {}, bl: [p0[0], p0[1], p1[0], p1[1]], loi: 0};
  const K = {o, g, N, nV, vung, ng, ten: V.ten, mp: V.mp || null, pvDem: V.mn || null, ky: [], cs: cs.map(c => ({id: c.id, ten: c.ten, nhom: c.nhom, mau: c.mau, lo: c.lo, hi: c.hi, nguong: c.nguong, nuoc: c.nuoc, trongNuoc: c.trongNuoc, don: c.don, an: c.an, thuVien: c.thuVien})),
             anh: {}, st: [], res: U.res, luc: new Date().toISOString(), loi: 0, tok};
  cs.forEach(c => { K.anh[c.id] = {}; o.gop.forEach(gp => { K.anh[c.id][gp] = []; }); });
  gsTien(0);
  for (let k = 0; k < ky.length; k++) {
    gsDung(X); const P = ky[k]; gsTT(T("kỳ {k}: đang tìm cảnh…", {k: P.nhan}));
    const KQ = await gsDocKy(P, X, k, ky.length); gsDung(X);
    const TH = await gsTongHop(KQ, X, cs);
    cs.forEach(c => o.gop.forEach(gp => { K.anh[c.id][gp].push(TH[c.id][gp]); }));
    K.ky.push(P); K.st.push(Object.assign({}, KQ.st, {ds: KQ.st.ds.map(s => ({id: s.id, ngay: s.ngay, may: s.may}))}));
    KQ.B = null; await gsNghi(1);
  }
  gsDung(X); if (o.tinh && o.tinh.length) { try { K.tinh = await gsTinh(X, o.tinh); } catch (e) { if (e.dung) throw e; K.tinhLoi = String(e.message || e); } }
  K.loi = X.loi; K.X0 = {loi: X.loi, loiMau: X.loiMau}; gsTT(T("đang phân tích…")); await gsPhanTich(K);
  for (const f of GS_HOOK) { try { await f(K, o, tok); } catch (e) { if (e.dung) throw e; (K.hookLoi = K.hookLoi || []).push(String(e.message || e)); } }
  return K;
}

/* ---------------- phân tích ---------------- */
function gsGop0(K) { return K.o.gop.includes("tv") ? "tv" : K.o.gop.find(g => g !== "n" && g !== "std") || K.o.gop[0]; }
function gsNuocMask(K, k) {                             // mặt nạ nước của kỳ k: 1 nước, 0 đất, 255 không có dữ liệu
  const c = K.cs.find(q => q.nuoc), N = K.N, m = new Uint8Array(N).fill(255); if (!c) return null;
  const v = K.anh[c.id][gsGop0(K)][k], [t, dau] = c.nguong;
  for (let i = 0; i < N; i++) { if (K.vung && !K.vung[i]) continue; const x = v[i]; if (x !== x) continue; m[i] = (dau === "<" ? x < t : x > t) ? 1 : 0; }
  return m;
}
/* bản 3.21.2: chất lượng dữ liệu từng kỳ và cách so sánh
   - độ phủ: phần diện tích vùng có ảnh quang đãng trong kỳ; kỳ phủ dưới ngưỡng (mặc định 70 %) không dùng cho chuỗi, xu thế, so sánh
     (trước đây kỳ không có ảnh cho diện tích 0 ha, nên «0 ha → 1,63 km²» là sai);
   - diện tích theo ngưỡng hiệu chỉnh theo độ phủ (phần có nước trong phần có dữ liệu × diện tích vùng);
   - kỳ bất thường (mây sót, bóng mây, sóng, băng tuyết, ngập tạm thời) phát hiện bằng trung vị trượt, loại khỏi xu thế;
   - chuỗi tháng, quý: Mann–Kendall và Sen theo mùa (so cùng tháng giữa các năm);
   - so sánh đầu–cuối: năm đầu và năm cuối đủ dữ liệu, chỉ các tháng có ở cả hai năm (chuỗi có mùa), hoặc kỳ hợp lệ đầu và cuối (chuỗi năm);
   - chuyển đổi nước–đất theo tần suất có nước trong nhóm đầu, nhóm cuối (≥ 50 % số lần quan sát), không theo một tháng lẻ;
   - chỉ số đất, thực vật, xây dựng tính thêm trên phần đất ổn định (ít khi có nước), để biến động đường bờ không làm sai xu thế. */
function gsMuaCua(K) { return K.o.buoc === "thang" ? K.ky.map(p => +String(p.k).slice(5, 7)) : K.o.buoc === "quy" ? K.ky.map(p => +String(p.k).slice(-1)) : null; }
function gsNhomDauCuoi(K) {
  const dung = K.ky.map((_, k) => k).filter(k => K.dung[k]); if (!dung.length) return {dau: null, cuoi: null};
  const don = k => ({nhan: K.ky[k].nhan, ks: [k], nam: K.ky[k].y});
  if (!K.mua || dung.length < 4) return {dau: don(dung[0]), cuoi: don(dung[dung.length - 1])};
  const theoNam = {}; dung.forEach(k => { (theoNam[K.ky[k].y] = theoNam[K.ky[k].y] || []).push(k); });
  const can = K.o.buoc === "thang" ? 3 : 2, ys = Object.keys(theoNam).map(Number).sort((a, b) => a - b).filter(y => theoNam[y].length >= can);
  if (ys.length < 2) return {dau: don(dung[0]), cuoi: don(dung[dung.length - 1])};
  let a = theoNam[ys[0]], b = theoNam[ys[ys.length - 1]];
  const ma = new Set(a.map(k => K.mua[k])), mb = new Set(b.map(k => K.mua[k])), chung = [...ma].filter(s => mb.has(s));
  if (chung.length >= can) { a = a.filter(k => chung.includes(K.mua[k])); b = b.filter(k => chung.includes(K.mua[k])); }
  return {dau: {nhan: String(ys[0]), ks: a, nam: ys[0]}, cuoi: {nhan: String(ys[ys.length - 1]), ks: b, nam: ys[ys.length - 1]}, chung: chung.length >= can ? chung : null};
}
function gsLam(K, yTho, toiThieu) {                     // -> {c: chuỗi chỉ gồm kỳ dùng được, y: bỏ thêm kỳ bất thường, bo: [k]}
  const c = yTho.map((v, k) => (K.dung[k] && v === v ? v : NaN)), y = c.slice(), bo = [];
  if (K.mua || c.filter(v => v === v).length >= 12) { const f = GSC.ngoaiLai(c, 5, toiThieu || 0); for (let k = 0; k < c.length; k++) if (f[k]) { y[k] = NaN; bo.push(k); } }
  return {c, y, bo};
}
function gsXuThe(K, y) { const xs = K.ky.map(p => p.x); return K.mua ? {sen: GSC.senMua(xs, y, K.mua), mk: GSC.mkMua(y, K.mua)} : {sen: GSC.sen(xs, y), mk: GSC.mk(y)}; }
function gsTVks(y, ks) { return ks && ks.length ? GSC.trungVi(ks.map(k => y[k])) : NaN; }
function gsTVdiem(A, ks, N, m) {                        // trung vị từng điểm ảnh qua các kỳ ks
  const out = new Float32Array(N).fill(NaN), v = new Float64Array(ks.length);
  for (let i = 0; i < N; i++) { if (m && !m[i]) continue; let n = 0; for (const k of ks) { const x = A[k][i]; if (x === x) v[n++] = x; } if (n) out[i] = GSC.gop(v, n, "tv"); }
  return out;
}
function gsTheoNam(K, y) {                              // chuỗi có mùa -> [{y, tv, min, max, n}] theo năm
  const ys = [...new Set(K.ky.map(p => p.y))].sort((a, b) => a - b);
  return ys.map(yy => { const v = K.ky.map((p, k) => (p.y === yy ? y[k] : NaN)).filter(x => x === x); v.sort((a, b) => a - b);
    return {y: yy, tv: v.length ? GSC.phanVi(v, v.length, 0.5) : NaN, min: v.length ? v[0] : NaN, max: v.length ? v[v.length - 1] : NaN, n: v.length}; });
}
function gsKhiHau(K, y) {                               // trung vị theo mùa (tháng, quý) qua các năm
  if (!K.mua) return null; const ms = [...new Set(K.mua)].sort((a, b) => a - b);
  return ms.map(s => ({s, tv: GSC.trungVi(K.ky.map((_, k) => (K.mua[k] === s ? y[k] : NaN))), n: K.ky.filter((_, k) => K.mua[k] === s && y[k] === y[k]).length}));
}
function gsNong(K, mask, n) {                           // các mảng thay đổi lớn nhất -> [{ha, lat, lon}]
  const g = K.g, ra = CORE.rowArea(g), nho = Math.max(0.5, 0.005 * K.haVung);
  return GSC.thanhPhan(mask, g.w, g.h, ra).filter(p => p.ha >= nho).slice(0, n || 3).map(p => { const ll = CORE.m2ll(g.x0 + p.cx * g.res, g.y1 - p.cy * g.res); return {ha: p.ha, lat: ll[1], lon: ll[0]}; });
}
async function gsMapA(arr, f, tok) { const r = []; for (let k = 0; k < arr.length; k++) { r.push(f(arr[k], k)); await gsNghi(); gsDungTok(tok); } return r; }
async function gsPhanTich(K) {                        // bản 3.21.3: bất đồng bộ, nhường luồng giữa các bước nặng
  const tok = K.tok;
  const g0 = gsGop0(K), ra = CORE.rowArea(K.g), w = K.g.w, N = K.N, xs = K.ky.map(p => p.x), nK = K.ky.length;
  K.mua = gsMuaCua(K); K.g0 = g0;
  let tong = 0; for (let i = 0; i < N; i++) if (!K.vung || K.vung[i]) tong += ra[(i / w) | 0]; K.haVung = tong / 1e4;
  // 1. độ phủ dữ liệu từng kỳ
  const mang = K.cs.map(c => K.anh[c.id][g0]);
  K.phu = await gsMapA(K.ky, (_, k) => { let s = 0; for (let i = 0; i < N; i++) { if (K.vung && !K.vung[i]) continue; for (const A of mang) { const x = A[k][i]; if (x === x) { s += ra[(i / w) | 0]; break; } } } return s / tong; }, tok);
  const phuMin = (K.o.phu != null ? +K.o.phu : 70) / 100; K.phuMin = phuMin;
  K.dung = K.ky.map((_, k) => K.phu[k] >= phuMin && K.phu[k] > 0);
  const nc = gsNhomDauCuoi(K); K.dau = nc.dau; K.cuoi = nc.cuoi; K.chungMua = nc.chung || null;
  // 2. mặt nước
  K.nuoc = null; K.datOD = null; K.datODha = 0;
  const nuocC = K.cs.find(q => q.nuoc);
  if (nuocC) {
    const M = await gsMapA(K.ky, (_, k) => gsNuocMask(K, k), tok);
    if (!K.daLocNuoc) for (const c of K.cs.filter(q => q.trongNuoc)) for (const gp of K.o.gop) await gsMapA(K.anh[c.id][gp], (a, k) => { const m = M[k]; for (let i = 0; i < N; i++) if (m[i] !== 1) a[i] = NaN; }, tok);
    const Md = M.filter((_, k) => K.dung[k]), ts = Md.length ? GSC.nuoc(Md, K.vung).ts : new Float32Array(N).fill(NaN);
    const tanSuat = ks => { const f = new Float32Array(N).fill(NaN); if (!ks) return f; for (let i = 0; i < N; i++) { if (K.vung && !K.vung[i]) continue; let c = 0, n = 0; for (const k of ks) { const v = M[k][i]; if (v === 255) continue; c++; if (v) n++; } if (c) f[i] = n / c; } return f; };
    const fd = tanSuat(K.dau && K.dau.ks), fc = tanSuat(K.cuoi && K.cuoi.ks), cd = new Uint8Array(N);
    for (let i = 0; i < N; i++) { if (fd[i] !== fd[i] || fc[i] !== fc[i]) continue; const a = fd[i] >= 0.5, b = fc[i] >= 0.5; cd[i] = a && b ? 1 : a ? 2 : b ? 3 : 4; }
    await gsNghi(); const haTho = await gsMapA(M, m => { let s = 0; for (let i = 0; i < N; i++) if (m[i] === 1) s += ra[(i / w) | 0]; return s / 1e4; }, tok);
    const haCo = await gsMapA(M, m => { let s = 0; for (let i = 0; i < N; i++) if (m[i] !== 255 && (!K.vung || K.vung[i])) s += ra[(i / w) | 0]; return s / 1e4; }, tok);
    const haC = haTho.map((v, k) => (haCo[k] > 0 ? v * K.haVung / haCo[k] : NaN)), md0 = GSC.trungVi(haC.filter((_, k) => K.dung[k]));
    const L = gsLam(K, haC, Math.max(0.5, 0.03 * (md0 || 0))), xt = gsXuThe(K, L.y);
    const h = [0, 0, 0, 0, 0]; for (let i = 0; i < N; i++) if (cd[i]) h[cd[i]] += ra[(i / w) | 0] / 1e4;
    K.nuoc = {M, cs: nuocC.id, ts, cd, cdHa: h, haTho, haCo, haC: L.c, ha: L.y, bo: L.bo, sen: xt.sen, mk: xt.mk, tv: GSC.trungVi(L.y),
      dauHa: gsTVks(L.y, K.dau && K.dau.ks), cuoiHa: gsTVks(L.y, K.cuoi && K.cuoi.ks), nam: K.mua ? gsTheoNam(K, L.y) : null, khiHau: gsKhiHau(K, L.y)};
    const dod = new Uint8Array(N); let s = 0; for (let i = 0; i < N; i++) if ((!K.vung || K.vung[i]) && ts[i] === ts[i] && ts[i] <= 0.1) { dod[i] = 1; s += ra[(i / w) | 0]; }
    K.datOD = dod; K.datODha = s / 1e4;
    K.nong = {nuocDat: gsNong(K, Uint8Array.from(cd, v => (v === 2 ? 1 : 0))), datNuoc: gsNong(K, Uint8Array.from(cd, v => (v === 3 ? 1 : 0)))};
  }
  // 3. từng chỉ số
  K.tk = {};
  const ksD = K.ky.map((_, k) => k).filter(k => K.dung[k]);
  for (const c of K.cs) {
    const A = K.anh[c.id][g0], dat = !!(K.datOD && K.datODha >= 0.1 * K.haVung && K.datODha < 0.98 * K.haVung && !c.trongNuoc && c.nhom !== "nuoc" && c.nhom !== "clnuoc" && !c.nuoc && !c.an);
    const mP = dat ? K.datOD : K.vung, st = await gsMapA(A, a => GSC.thongKe(a, K.vung, ra, w), tok), stP = dat ? await gsMapA(A, a => GSC.thongKe(a, mP, ra, w), tok) : st;
    const L = gsLam(K, stP.map(s => s.tb), 0), xt = gsXuThe(K, L.y);
    const R = {st, stP, dat, yC: L.c, y: L.y, bo: L.bo, sen: xt.sen, mk: xt.mk, dau: gsTVks(L.y, K.dau && K.dau.ks), cuoi: gsTVks(L.y, K.cuoi && K.cuoi.ks)};
    if (K.mua) { R.nam = gsTheoNam(K, L.y); R.khiHau = gsKhiHau(K, L.y); }
    if (c.nguong) {
      const haTho = await gsMapA(A, a => GSC.dienTich(a, K.vung, ra, w, c.nguong[0], c.nguong[1]), tok), haC = haTho.map((v, k) => (st[k].ha > 0 ? v * K.haVung / st[k].ha : NaN));
      const md0 = GSC.trungVi(haC.filter((_, k) => K.dung[k])), L2 = gsLam(K, haC, Math.max(0.5, 0.03 * (md0 || 0))), x2 = gsXuThe(K, L2.y);
      Object.assign(R, {haTho, haC: L2.c, ha: L2.y, haBo: L2.bo, haSen: x2.sen, haMk: x2.mk, haDau: gsTVks(L2.y, K.dau && K.dau.ks), haCuoi: gsTVks(L2.y, K.cuoi && K.cuoi.ks), haNam: K.mua ? gsTheoNam(K, L2.y) : null});
    }
    const ksX = ksD.filter(k => !L.bo.includes(k));
    if (ksX.length >= 3) { const cot = ksX.map(k => A[k]), xx = ksX.map(k => xs[k]);
      R.xu = await gsXuTheAsync(xx, cot, K.vung, K.mua ? ksX.map(k => K.mua[k]) : null, tok);
      const h = [0, 0, 0]; for (let i = 0; i < N; i++) { if (mP && !mP[i]) continue; const b = R.xu.b[i], p = R.xu.p[i]; if (b !== b) continue;
        const a = ra[(i / w) | 0] / 1e4; if (p < 0.05) h[b > 0 ? 2 : 1] += a; else h[0] += a; } R.xuHa = h; }
    if (K.dau && K.cuoi && K.dau.ks[0] !== K.cuoi.ks[0]) { const a0 = await gsTVdiemAsync(A, K.dau.ks, N, K.vung, tok), a1 = await gsTVdiemAsync(A, K.cuoi.ks, N, K.vung, tok);
      R.hieu = new Float32Array(N).fill(NaN); for (let i = 0; i < N; i++) if (a0[i] === a0[i] && a1[i] === a1[i]) R.hieu[i] = a1[i] - a0[i]; }
    const all = []; ksD.forEach(k => { const a = A[k]; for (let i = 0; i < a.length; i += Math.max(1, Math.floor(a.length / 4000))) if (a[i] === a[i]) all.push(a[i]); });
    all.sort((p, q) => p - q); R.kh = c.lo != null && c.hi != null ? [c.lo, c.hi] : all.length ? [GSC.phanVi(all, all.length, 0.02), GSC.phanVi(all, all.length, 0.98)] : [0, 1];
    if (!(R.kh[1] > R.kh[0])) R.kh = [R.kh[0] - 1e-3, R.kh[0] + 1e-3];
    R.bien = all.length ? GSC.phanVi(all, all.length, 0.9) - GSC.phanVi(all, all.length, 0.1) : NaN;
    K.tk[c.id] = R; await gsNghi(); gsDungTok(tok);
  }
  if (K.tinh) { const T_ = K.tinh, dem = (v, f) => { const h = {}; for (let i = 0; i < K.N; i++) { if (K.vung && !K.vung[i]) continue; const x = v[i]; if (x !== x) continue; const k = f ? f(x) : x; h[k] = (h[k] || 0) + ra[(i / w) | 0] / 1e4; } return h; };
    K.tinhTk = {};
    if (T_.jrc) { K.tinhTk.jrcTr = dem(T_.jrc.tr); K.tinhTk.jrcOcc = GSC.thongKe(T_.jrc.occ, K.vung, ra, w); K.tinhTk.jrcThuong = GSC.dienTich(T_.jrc.occ, K.vung, ra, w, 50, ">"); }
    if (T_.wc) { K.tinhTk.wc = {}; Object.keys(T_.wc).forEach(y => { K.tinhTk.wc[y] = dem(T_.wc[y]); }); }
    if (T_.io) { K.tinhTk.io = {}; Object.keys(T_.io).forEach(y => { K.tinhTk.io[y] = dem(T_.io[y]); });
      const ys = Object.keys(T_.io).sort(); if (ys.length > 1) { const a = T_.io[ys[0]], b = T_.io[ys[ys.length - 1]], M = {};
        for (let i = 0; i < K.N; i++) { if (K.vung && !K.vung[i]) continue; if (a[i] !== a[i] || b[i] !== b[i]) continue; const k = a[i] + ">" + b[i]; M[k] = (M[k] || 0) + ra[(i / w) | 0] / 1e4; }
        K.tinhTk.ioMT = {a: ys[0], b: ys[ys.length - 1], M}; } }
    if (T_.dem) { K.tinhTk.dem = GSC.thongKe(T_.dem, K.vung, ra, w); }
    if (T_.chay) { K.tinhTk.chay = {}; Object.keys(T_.chay).forEach(y => { let s = 0; const m = T_.chay[y]; for (let i = 0; i < K.N; i++) if (m[i] && (!K.vung || K.vung[i])) s += ra[(i / w) | 0] / 1e4; K.tinhTk.chay[y] = s; }); } }
}
const GS_JRC = [null, ["#0000ff", "nước thường xuyên"], ["#22b14c", "nước thường xuyên mới"], ["#d1102d", "mất nước thường xuyên"], ["#99d9ea", "nước theo mùa"], ["#b5e61d", "nước theo mùa mới"],
  ["#e6a1aa", "mất nước theo mùa"], ["#ff7f27", "theo mùa thành thường xuyên"], ["#ffc90e", "thường xuyên thành theo mùa"], ["#7f7f7f", "thường xuyên chốc lát"], ["#c3c3c3", "theo mùa chốc lát"]];
const GS_WC = {10: ["#006400", "cây gỗ"], 20: ["#ffbb22", "cây bụi"], 30: ["#ffff4c", "đồng cỏ"], 40: ["#f096ff", "đất trồng trọt"], 50: ["#fa0000", "xây dựng"], 60: ["#b4b4b4", "đất trống, thưa thực vật"],
  70: ["#f0f0f0", "băng tuyết"], 80: ["#0064c8", "mặt nước thường xuyên"], 90: ["#0096a0", "đất ngập nước có cỏ"], 95: ["#00cf75", "rừng ngập mặn"], 100: ["#fae6a0", "rêu, địa y"]};
const GS_IO = {1: ["#419bdf", "mặt nước"], 2: ["#397d49", "cây gỗ"], 4: ["#7a87c6", "thực vật ngập nước"], 5: ["#e49635", "cây trồng"], 7: ["#c4281b", "xây dựng"], 8: ["#a59b8f", "đất trống"],
  9: ["#a8ebff", "băng tuyết"], 10: ["#616161", "mây"], 11: ["#e3e2c3", "đồng cỏ, cây bụi"]};
const GS_CD = [null, ["#1f78b4", "nước cả đầu và cuối"], ["#e31a1c", "nước → đất (biển lùi, đất mới nổi)"], ["#00c5ff", "đất → nước (ngập mới)"], ["#f0f0f0", "đất cả đầu và cuối"]];

/* ---------------- tô màu ---------------- */
const GS_LUT = {};
function gsLut(ten) { if (GS_LUT[ten]) return GS_LUT[ten]; const p = GS_MAU[ten] || GS_MAU.viridis, o = new Uint8Array(256 * 3);
  for (let i = 0; i < 256; i++) { const c = hqMauDoc(i / 255, 0, 1, p); o[i * 3] = c[0]; o[i * 3 + 1] = c[1]; o[i * 3 + 2] = c[2]; } return (GS_LUT[ten] = o); }
function gsLop(K, md) {                                 // md -> {loai, ...} mô tả lớp cần vẽ
  const [a, b, c] = String(md || "").split("|");
  if (a === "nuoc") return {loai: b === "cd" ? "nuoc_cd" : "nuoc_ts"};
  if (a === "tinh") return {loai: "tinh", k: b, y: c};
  return {loai: b === "xu" || b === "xup" || b === "hieu" ? b : "ky", cs: a, gop: b, ky: +c || 0};
}
function gsCanvas(K, md) {
  const L0 = gsLop(K, md), g = K.g, N = K.N, c = document.createElement("canvas"); c.width = g.w; c.height = g.h; const ctx = c.getContext && c.getContext("2d"); if (!ctx) return null;
  const img = ctx.createImageData(g.w, g.h), d = img.data, dat = (i, r, gg, b) => { d[i * 4] = r; d[i * 4 + 1] = gg; d[i * 4 + 2] = b; d[i * 4 + 3] = 255; };
  const loaiMau = (v, ds) => { for (let i = 0; i < N; i++) { const x = v[i]; if (x !== x || (K.vung && !K.vung[i])) continue; const m = ds[x]; if (!m) continue; const q = v28Rgb(m[0]); dat(i, q[0], q[1], q[2]); } };
  const lien = (v, lo, hi, ten) => { const lut = gsLut(ten); for (let i = 0; i < N; i++) { const x = v[i]; if (x !== x || (K.vung && !K.vung[i])) continue;
    const t = Math.max(0, Math.min(255, Math.round((x - lo) / (hi - lo) * 255))); dat(i, lut[t * 3], lut[t * 3 + 1], lut[t * 3 + 2]); } };
  if (L0.loai === "nuoc_ts" && K.nuoc) lien(K.nuoc.ts, 0, 1, "tsn");
  else if (L0.loai === "nuoc_cd" && K.nuoc) { const v = Float32Array.from(K.nuoc.cd, x => x || NaN); loaiMau(v, GS_CD); }
  else if (L0.loai === "tinh" && K.tinh) { const T_ = K.tinh;
    if (L0.k === "jrcocc" && T_.jrc) lien(T_.jrc.occ, 0, 100, "tsn"); else if (L0.k === "jrctr" && T_.jrc) loaiMau(T_.jrc.tr, GS_JRC);
    else if (L0.k === "wc" && T_.wc && T_.wc[L0.y]) loaiMau(T_.wc[L0.y], GS_WC); else if (L0.k === "io" && T_.io && T_.io[L0.y]) loaiMau(T_.io[L0.y], GS_IO);
    else if (L0.k === "dem" && T_.dem) { const s = K.tinhTk.dem; lien(T_dem(T_.dem), s.p10 - (s.p90 - s.p10) * 0.1, s.p90 + (s.p90 - s.p10) * 0.1, "cao"); }
    else if (L0.k === "chay" && T_.chay && T_.chay[L0.y]) { const m = T_.chay[L0.y]; for (let i = 0; i < N; i++) if (m[i]) dat(i, 214, 39, 40); } }
  else { const R = K.tk[L0.cs], A = K.anh[L0.cs]; if (!R || !A) return c; const cdef = K.cs.find(q => q.id === L0.cs);
    if (L0.loai === "ky") { const v = (A[L0.gop] || A[gsGop0(K)])[L0.ky]; if (!v) return c;
      if (L0.gop === "n") { let mx = 1; for (let i = 0; i < N; i++) if (v[i] > mx) mx = v[i]; lien(v, 0, mx, "xam"); }
      else if (L0.gop === "std") { let mx = 0; for (let i = 0; i < N; i++) if (v[i] > mx) mx = v[i]; lien(v, 0, mx || 1, "viridis"); }
      else lien(v, R.kh[0], R.kh[1], cdef.mau || "viridis"); }
    else if (L0.loai === "hieu" && R.hieu) { const s = (R.kh[1] - R.kh[0]) / 2; lien(R.hieu, -s, s, "xu"); }
    else if ((L0.loai === "xu" || L0.loai === "xup") && R.xu) { const nk = Math.max(1, (K.ky[K.ky.length - 1].x - K.ky[0].x)), s = (R.kh[1] - R.kh[0]) / nk / 2, v = R.xu.b;
      if (L0.loai === "xu") lien(v, -s, s, "xu");
      else for (let i = 0; i < N; i++) { const b = v[i], p = R.xu.p[i]; if (b !== b || (K.vung && !K.vung[i])) continue; const q = p < 0.05 ? (b > 0 ? [33, 102, 172] : [178, 24, 43]) : [235, 235, 235]; dat(i, q[0], q[1], q[2]); } } }
  ctx.putImageData(img, 0, 0); return c;
}
function T_dem(a) { return a; }
function gsMuc(K, md) {                                 // chú giải [{mau | ramp, ten}]
  const L0 = gsLop(K, md), r = (mau, lo, hi, ten) => Object.assign(xbRamp("", GS_MAU[mau] || GS_MAU.viridis, lo, hi), {ten: `${ten}: ${lo} .. ${hi}`});
  const loai = (ds, ma) => ma.filter(k => ds[k]).map(k => ({mau: ds[k][0], ten: T(ds[k][1]), kieu: "o"}));
  if (L0.loai === "nuoc_ts") return [r("tsn", "0", "1", T("tần suất có nước"))];
  if (L0.loai === "nuoc_cd") return loai(GS_CD, [1, 2, 3, 4]);
  if (L0.loai === "tinh") {
    if (L0.k === "jrcocc") return [r("tsn", "0", "100", T("tần suất nước JRC (%)"))];
    if (L0.k === "jrctr") return loai(GS_JRC, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    if (L0.k === "wc") return loai(GS_WC, Object.keys(GS_WC).map(Number));
    if (L0.k === "io") return loai(GS_IO, Object.keys(GS_IO).map(Number));
    if (L0.k === "dem") { const s = K.tinhTk.dem; return [r("cao", (s.p10 - (s.p90 - s.p10) * 0.1).toFixed(0), (s.p90 + (s.p90 - s.p10) * 0.1).toFixed(0), T("độ cao (m)"))]; }
    if (L0.k === "chay") return [{mau: "#d62728", ten: T("vùng cháy năm {y}", {y: L0.y}), kieu: "o"}];
    return []; }
  const R = K.tk[L0.cs], c = K.cs.find(q => q.id === L0.cs); if (!R || !c) return [];
  if (L0.loai === "ky") { if (L0.gop === "n") return [r("xam", "0", "max", T("số lần quan sát"))];
    return [r(L0.gop === "std" ? "viridis" : c.mau || "viridis", gsSo(R.kh[0]), gsSo(R.kh[1]), `${gsTen(c)}${c.don ? " (" + c.don + ")" : ""}`)]; }
  if (L0.loai === "hieu") { const s = (R.kh[1] - R.kh[0]) / 2; return [r("xu", gsSo(-s), "+" + gsSo(s), T("hiệu {c} kỳ cuối − kỳ đầu", {c: gsTen(c)}))]; }
  if (L0.loai === "xu") { const nk = Math.max(1, K.ky[K.ky.length - 1].x - K.ky[0].x), s = (R.kh[1] - R.kh[0]) / nk / 2; return [r("xu", gsSo(-s), "+" + gsSo(s), T("xu thế Sen {c}/năm", {c: gsTen(c)}))]; }
  return [{mau: "#b2182b", ten: T("giảm có ý nghĩa (p < 0.05)"), kieu: "o"}, {mau: "#ebebeb", ten: T("không rõ xu thế"), kieu: "o"}, {mau: "#2166ac", ten: T("tăng có ý nghĩa (p < 0.05)"), kieu: "o"}];
}
function gsSo(v, n) { if (v == null || v !== v) return "–"; const a = Math.abs(v); return (+v.toFixed(n != null ? n : a >= 100 ? 1 : a >= 1 ? 2 : a >= 0.01 ? 3 : 4)).toString(); }
function gsMdDS(K) {                                    // các lựa chọn hiển thị (giá trị md, nhãn, nhóm)
  const out = [], gn = g => T((GS_GOP.find(q => q[0] === g) || [g, g])[1]);
  K.cs.filter(c => !c.an).forEach(c => {
    K.o.gop.forEach(gp => K.ky.forEach((p, k) => out.push([`${c.id}|${gp}|${k}`, `${gsTen(c)} · ${gn(gp)} · ${p.nhan}`, c.id])));
    if (K.tk[c.id].hieu) out.push([`${c.id}|hieu|`, `${gsTen(c)} · ${T("hiệu kỳ cuối − kỳ đầu")}`, c.id]);
    if (K.tk[c.id].xu) { out.push([`${c.id}|xu|`, `${gsTen(c)} · ${T("xu thế Sen")}`, c.id]); out.push([`${c.id}|xup|`, `${gsTen(c)} · ${T("xu thế có ý nghĩa (Mann–Kendall)")}`, c.id]); }
  });
  if (K.nuoc) { out.push(["nuoc|ts|", T("tần suất có nước qua các kỳ"), "nuoc"]); out.push(["nuoc|cd|", T("chuyển đổi nước – đất (kỳ đầu → kỳ cuối)"), "nuoc"]); }
  const T_ = K.tinh || {};
  if (T_.jrc) { out.push(["tinh|jrcocc|", T("JRC: tần suất nước 1984–2020"), "tinh"]); out.push(["tinh|jrctr|", T("JRC: chuyển đổi mặt nước 1984–2020"), "tinh"]); }
  if (T_.wc) Object.keys(T_.wc).forEach(y => out.push([`tinh|wc|${y}`, `ESA WorldCover ${y}`, "tinh"]));
  if (T_.io) Object.keys(T_.io).forEach(y => out.push([`tinh|io|${y}`, `Esri LULC ${y}`, "tinh"]));
  if (T_.dem) out.push(["tinh|dem|", T("Copernicus DEM: độ cao"), "tinh"]);
  if (T_.chay) Object.keys(T_.chay).forEach(y => out.push([`tinh|chay|${y}`, T("MODIS: vùng cháy năm {y}", {y}), "tinh"]));
  return out;
}
function gsDem(K, md) {                                 // đếm diện tích theo mục chú giải (cho Xuất bản đồ, bảng ghép)
  const L0 = gsLop(K, md), T_ = K.tinh || {};
  const theo = (v, ma) => (E, mp) => xbDem(K.g, i => { const x = v[i]; if (x !== x) return undefined; const k = ma.indexOf(x); return k >= 0 ? k : undefined; }, ma.length, E, mp);
  if (L0.loai === "nuoc_cd" && K.nuoc) return theo(Float32Array.from(K.nuoc.cd, x => x || NaN), [1, 2, 3, 4]);
  if (L0.loai === "xup" && K.tk[L0.cs] && K.tk[L0.cs].xu) { const R = K.tk[L0.cs].xu; return (E, mp) => xbDem(K.g, i => { const b = R.b[i]; if (b !== b) return undefined; return R.p[i] < 0.05 ? (b > 0 ? 2 : 0) : 1; }, 3, E, mp); }
  if (L0.loai === "tinh") {
    if (L0.k === "jrctr" && T_.jrc) return theo(T_.jrc.tr, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    if (L0.k === "wc" && T_.wc && T_.wc[L0.y]) return theo(T_.wc[L0.y], Object.keys(GS_WC).map(Number));
    if (L0.k === "io" && T_.io && T_.io[L0.y]) return theo(T_.io[L0.y], Object.keys(GS_IO).map(Number));
    if (L0.k === "chay" && T_.chay && T_.chay[L0.y]) { const m = T_.chay[L0.y]; return (E, mp) => xbDem(K.g, i => (m[i] ? 0 : undefined), 1, E, mp); } }
  return null;
}

/* ---------------- nhận định ---------------- */
function gsKyTen(K) { return K.o.buoc === "nam" ? (K.o.t1 === 1 && K.o.t2 === 12 ? T("năm") : T("năm (tháng {a}–{b})", {a: K.o.t1, b: K.o.t2})) : K.o.buoc === "quy" ? T("quý") : T("tháng"); }
function gsPchu(p) { return p === p ? (p < 0.001 ? "< 0.001" : p.toFixed(3)) : "–"; }
function gsXuChu(sen, mk, don, so) {                    // "xu thế −0.004/năm, p = 0.03: giảm có ý nghĩa" (chữ thường, chưa thoát HTML)
  if (!(sen && sen.b === sen.b)) return T("không đủ kỳ để tính xu thế");
  const p = mk && mk.p === mk.p ? mk.p : NaN, ket = p < 0.05 ? (sen.b > 0 ? T("tăng có ý nghĩa") : sen.b < 0 ? T("giảm có ý nghĩa") : T("không rõ xu thế")) : p < 0.1 ? (sen.b > 0 ? T("có dấu hiệu tăng") : T("có dấu hiệu giảm")) : T("không rõ xu thế");
  return T("xu thế Sen {b}{d}/năm, Mann–Kendall p = {p}: {k}", {b: (sen.b > 0 ? "+" : "") + gsSo(sen.b, so), d: don ? " " + don : "", p: gsPchu(p), k: ket});
}
function gsDSky(K, ks, n) { const t = ks.map(k => K.ky[k].nhan); return t.length > (n || 12) ? t.slice(0, n || 12).join(", ") + ` … (${t.length})` : t.join(", "); }
function gsNhanDinh(K) {                                // phần kỹ thuật: số liệu từng chỉ số (mọi chữ đã thoát HTML)
  const ky = K.ky, g0 = gsGop0(K), gn = T((GS_GOP.find(q => q[0] === g0) || [g0, g0])[1]), out = [], P = s => `<p>${esc(s)}</p>`;
  const nC = K.st.reduce((s, q) => s + q.dung, 0), nT = K.st.reduce((s, q) => s + q.tim, 0), loai = ky.map((_, k) => k).filter(k => !K.dung[k]);
  const dau = K.dau ? K.dau.nhan : "–", cuoi = K.cuoi ? K.cuoi.nhan : "–";
  out.push({h: T("Tổng quan"), html: P(T("Phạm vi {v} ({ha}); nguồn {ng}; {n} kỳ ({kt}) từ {a} đến {b}; ảnh tổng hợp {g} trên lưới {r} m; {c} ngày chụp dùng được (trong {t} cảnh tìm thấy).",
    {v: K.ten || "", ha: vnDT(K.haVung), ng: T(GS_NG[K.ng].ten), n: ky.length, kt: gsKyTen(K), a: ky[0].nhan, b: ky[ky.length - 1].nhan, g: gn, r: K.res.toFixed(0), c: nC, t: nT})) +
    (loai.length ? `<p class="mu sm">${esc(T("Kỳ không dùng (ảnh quang đãng phủ dưới {p} % vùng): {k}.", {p: Math.round(K.phuMin * 100), k: gsDSky(K, loai, 16)}))}</p>` : "") +
    `<p class="mu sm">${esc(T("So sánh đầu – cuối: {a} với {b}{m}.", {a: dau, b: cuoi, m: K.chungMua ? " (" + T("cùng các tháng") + " " + K.chungMua.join(", ") + ")" : ""}))}</p>`});
  if (K.nuoc && K.nuoc.tv > 0) { const n = K.nuoc, c = K.cs.find(q => q.id === n.cs);
    out.push({h: T("Mặt nước và đường bờ"), html: P(T("Diện tích mặt nước ({c}): {a} ({ka}) → {b} ({kb}), thay đổi {d} ({p} %); {x}.",
      {c: T(c.nguong[2]), a: vnDT(n.dauHa), ka: dau, b: vnDT(n.cuoiHa), kb: cuoi, d: (n.cuoiHa - n.dauHa >= 0 ? "+" : "−") + vnDT(Math.abs(n.cuoiHa - n.dauHa)), p: n.dauHa > 0 ? ((n.cuoiHa - n.dauHa) / n.dauHa * 100).toFixed(1) : "–",
       x: gsXuChu({b: n.sen.b / 100}, n.mk, "km²")})) +
      P(T("{a} → {b}: {wl} chuyển từ nước sang đất (biển lùi, bãi bồi, đất mới nổi), {lw} chuyển từ đất sang nước (ngập mới); nước giữ nguyên {ww}.", {a: dau, b: cuoi, wl: vnDT(n.cdHa[2]), lw: vnDT(n.cdHa[3]), ww: vnDT(n.cdHa[1])})) +
      (n.bo.length ? `<p class="mu sm">${esc(T("Kỳ bất thường đã loại khỏi diện tích nước: {k}.", {k: gsDSky(K, n.bo)}))}</p>` : "")}); }
  const xep = [];
  K.cs.filter(c => !c.an).forEach(c => { const R = K.tk[c.id];
    let h = `<b>${esc(gsTen(c))}</b>: ` + esc(T("trung vị vùng {a} ({ka}) → {b} ({kb}); {x}.", {a: gsSo(R.dau), ka: dau, b: gsSo(R.cuoi), kb: cuoi, x: gsXuChu(R.sen, R.mk, c.don)}));
    if (R.ha) h += " " + esc(T("Diện tích {t}: {a} → {b}; {x}.", {t: T(c.nguong[2]), a: vnDT(R.haDau), b: vnDT(R.haCuoi), x: gsXuChu({b: R.haSen.b / 100}, R.haMk, "km²")}));
    if (R.xuHa) { const tg = R.xuHa[0] + R.xuHa[1] + R.xuHa[2]; h += " " + esc(T("Theo từng điểm ảnh: {g} % diện tích giảm có ý nghĩa, {t} % tăng có ý nghĩa (Mann–Kendall p < 0.05).", {g: (100 * R.xuHa[1] / Math.max(tg, 1e-9)).toFixed(1), t: (100 * R.xuHa[2] / Math.max(tg, 1e-9)).toFixed(1)})); }
    if (R.dat) h += ` <span class="mu">${esc(T("(tính trên phần đất ổn định, không gồm dải bờ thay đổi)"))}</span>`;
    if (c.trongNuoc) h += ` <span class="mu">${esc(T("(chỉ tính trên điểm ảnh là nước của từng kỳ)"))}</span>`;
    out.push({h: "", html: `<p>${h}</p>`, nhom: c.nhom}); if (R.mk && R.mk.Z === R.mk.Z) xep.push([Math.abs(R.mk.Z), c, R]); });
  xep.sort((p, q) => q[0] - p[0]);
  const ro = xep.filter(q => q[2].mk.p < 0.05);
  if (ro.length) out.splice(1, 0, {h: T("Biến động nổi bật"), html: `<p>${esc(T("Các chỉ số có xu thế rõ nhất (Mann–Kendall, theo trung vị vùng):"))}</p><ul>` +
    ro.slice(0, 8).map(([, c, R]) => `<li>${esc(gsTen(c))}: ${esc(R.sen.b > 0 ? T("tăng") : T("giảm"))} ${gsSo(Math.abs(R.sen.b))}${c.don ? " " + esc(c.don) : ""}/${esc(T("năm"))} (p ${esc(R.mk.p < 0.001 ? "< 0.001" : "= " + R.mk.p.toFixed(3))})</li>`).join("") + "</ul>"});
  if (K.tinhTk) { const t = K.tinhTk, ds = [];
    if (t.jrcTr) { const s = t.jrcTr, mk = k => s[k] || 0; ds.push(T("JRC 1984–2020: nước thường xuyên {a}, mất nước thường xuyên {b}, nước thường xuyên mới {c}, nước theo mùa {d}; nước có mặt trên 50 % thời gian: {e}.",
      {a: vnDT(mk(1)), b: vnDT(mk(3)), c: vnDT(mk(2)), d: vnDT(mk(4)), e: vnDT(t.jrcThuong)})); }
    if (t.ioMT) { const tong = {}; Object.entries(t.ioMT.M).forEach(([k, v]) => { const [p, q] = k.split(">"); if (p !== q) { tong[p] = (tong[p] || 0) - v; tong[q] = (tong[q] || 0) + v; } });
      const xs = Object.entries(tong).filter(([k]) => GS_IO[k]).sort((p, q) => q[1] - p[1]);
      if (xs.length) ds.push(T("Esri LULC {a} → {b}: tăng nhiều nhất {t1} (+{v1}), giảm nhiều nhất {t2} (−{v2}).", {a: t.ioMT.a, b: t.ioMT.b, t1: T(GS_IO[xs[0][0]][1]), v1: vnDT(xs[0][1]), t2: T(GS_IO[xs[xs.length - 1][0]][1]), v2: vnDT(Math.abs(xs[xs.length - 1][1]))})); }
    if (t.dem && t.dem.n) ds.push(T("Độ cao (Copernicus DEM, EGM2008): trung vị {a} m, từ {b} đến {c} m.", {a: gsSo(t.dem.tv, 1), b: gsSo(t.dem.min, 1), c: gsSo(t.dem.max, 1)}));
    if (t.chay) { const ys = Object.keys(t.chay), v = ys.map(y => t.chay[y]), tg = v.reduce((s, x) => s + x, 0); if (ys.length) { const mx = ys[v.indexOf(Math.max(...v))];
      ds.push(T("Vùng cháy MODIS {a}–{b}: cộng {t}; nhiều nhất năm {y} ({m}).", {a: ys[0], b: ys[ys.length - 1], t: vnDT(tg), y: mx, m: vnDT(Math.max(...v))})); } }
    if (K.tinhLoi) ds.push(T("Một số lớp tham chiếu không đọc được: {e}", {e: K.tinhLoi}));
    if (ds.length) out.push({h: T("Đối chiếu với các bộ dữ liệu toàn cầu"), html: ds.map(P).join("")}); }
  out.push({h: "", html: `<p class="mu sm">${esc(K.mua ? T("Xu thế: độ dốc Sen và kiểm định Mann–Kendall theo mùa (so cùng tháng/quý giữa các năm, nên chu kỳ mùa không bị tính là xu thế), trên trung vị vùng của các kỳ dùng được, đã bỏ kỳ bất thường. Diện tích hiệu chỉnh theo độ phủ dữ liệu của từng kỳ.")
    : T("Xu thế: độ dốc Theil–Sen theo năm của trung vị vùng; ý nghĩa: kiểm định Mann–Kendall hai phía (p < 0.05 có ý nghĩa, p < 0.1 có dấu hiệu), chỉ trên các kỳ dùng được. Diện tích hiệu chỉnh theo độ phủ dữ liệu của từng kỳ."))}</p>`});
  return out;
}

/* ---------------- diễn giải cho người đọc: kết luận, độ tin cậy, khuyến nghị, cách đọc ---------------- */
const GS_Y = {                                          // [đo gì, khi tăng nghĩa là, khi giảm nghĩa là]
  NDVI: ["độ xanh, mật độ thực vật", "thực vật xanh tốt hơn hoặc mở rộng", "thực vật suy giảm hoặc bị mất"], EVI: ["độ xanh của thực vật (ít bão hoà ở chỗ cây dày)", "thực vật xanh tốt hơn", "thực vật suy giảm"],
  SAVI: ["độ xanh, đã giảm ảnh hưởng của đất nền", "thực vật xanh tốt hơn", "thực vật suy giảm"], NDRE: ["sức khoẻ của lá (diệp lục)", "thực vật khoẻ hơn", "thực vật kém khoẻ hơn"],
  NDMI: ["độ ẩm trong lá, thân cây", "ẩm hơn", "khô hơn (khô hạn, thực vật héo)"], MOD_NDVI: ["độ xanh (MODIS)", "thực vật xanh tốt hơn", "thực vật suy giảm"], MOD_EVI: ["độ xanh (MODIS)", "thực vật xanh tốt hơn", "thực vật suy giảm"],
  MNDWI: ["mặt nước (dương là nước)", "nhiều nước hơn", "ít nước hơn"], NDWI: ["mặt nước (dương là nước)", "nhiều nước hơn", "ít nước hơn"], AWEISH: ["mặt nước, tách bóng tối", "nhiều nước hơn", "ít nước hơn"], WRI: ["tỉ lệ nước", "nhiều nước hơn", "ít nước hơn"],
  NDTI: ["độ đục của nước (phù sa, bùn)", "nước đục hơn", "nước trong hơn"], TURB: ["độ đục của nước (ước tính, FNU)", "nước đục hơn", "nước trong hơn"],
  NDCI: ["diệp lục trong nước (tảo)", "nhiều tảo hơn (dấu hiệu phú dưỡng)", "ít tảo hơn"], CHL2B: ["diệp lục trong nước (tảo)", "nhiều tảo hơn", "ít tảo hơn"], CDOM: ["chất hữu cơ hoà tan trong nước", "nhiều chất hữu cơ hơn", "ít chất hữu cơ hơn"],
  BSI: ["đất trống", "đất trống mở rộng", "đất trống thu hẹp"], SI: ["độ mặn bề mặt (tham khảo)", "bề mặt sáng, mặn hơn", "bớt mặn"], NDSIM: ["độ mặn bề mặt (tham khảo)", "mặn hơn", "bớt mặn"],
  NDBI: ["xây dựng, đất trống", "nhiều bề mặt xây dựng, đất trống hơn", "ít bề mặt xây dựng, đất trống hơn"], UI: ["đô thị", "đô thị mở rộng", "đô thị thu hẹp"], IBI: ["xây dựng", "xây dựng tăng", "xây dựng giảm"],
  NBR: ["dấu vết cháy, độ phủ thực vật", "thực vật phục hồi", "có thể do cháy hoặc mất thực vật"], NBR2: ["độ ẩm sau cháy", "phục hồi sau cháy", "khô hoặc cháy"],
  LST: ["nhiệt độ bề mặt", "nóng lên", "mát đi"], LSTD: ["nhiệt độ bề mặt ban ngày", "nóng lên", "mát đi"], LSTN: ["nhiệt độ bề mặt ban đêm", "nóng lên", "mát đi"],
  VVDB: ["tán xạ radar (độ nhám, độ ẩm, công trình)", "bề mặt nhám, ẩm hơn hoặc nhiều công trình hơn", "bề mặt nhẵn hơn (nước, đất trống)"], VHDB: ["tán xạ radar khối (thực vật)", "thực vật dày hơn", "thực vật thưa hơn"],
  RVI: ["thực vật theo radar", "thực vật dày hơn", "thực vật thưa hơn"], VHVV: ["cấu trúc thực vật theo radar", "thực vật dày hơn", "thực vật thưa hơn"]};
const GS_NHOM_TEN = {tv: "Thực vật", nuoc: "Nước", clnuoc: "Chất lượng nước", dat: "Đất, độ mặn", dt: "Xây dựng, đất trống", chay: "Cháy", nhiet: "Nhiệt độ bề mặt", radar: "Radar", khac: "Chỉ số khác"};
function gsY(c) { const y = GS_Y[c.id]; return y ? y.map(x => T(x)) : [T("chỉ số {c}", {c: gsTen(c)}), T("tăng"), T("giảm")]; }
function gsMucDo(K, R) {                                // -> {muc: ro | dau_hieu | on_dinh | thieu, huong, tl (thay đổi so với biên độ thường gặp)}
  const p = R.mk && R.mk.p, b = R.sen && R.sen.b; if (!(p === p) || !(b === b)) return {muc: "thieu", huong: 0, tl: 0};
  const span = K.ky.length > 1 ? Math.max(1, (K.cuoi && K.dau ? K.cuoi.nam - K.dau.nam : 0) || K.ky[K.ky.length - 1].x - K.ky[0].x) : 1, tl = Math.abs(b * span) / Math.max(1e-9, R.bien || (R.kh[1] - R.kh[0]));
  const muc = p < 0.05 && tl >= 0.05 ? "ro" : p < 0.1 && tl >= 0.02 ? "dau_hieu" : "on_dinh"; return {muc, huong: b > 0 ? 1 : b < 0 ? -1 : 0, tl};   // có ý nghĩa thống kê nhưng thay đổi rất nhỏ (< 2 % biên độ) coi là ổn định
}
function gsTinCayDL(K) {                                // độ tin cậy dữ liệu: cao | vua | thap
  const nD = K.dung.filter(Boolean).length, tl = nD / Math.max(1, K.ky.length);
  return {nD, tl, muc: nD < 5 ? "thap" : tl >= 0.8 ? "cao" : tl >= 0.5 ? "vua" : "thap"};
}
const GS_TC = {cao: "cao", vua: "vừa", thap: "thấp"};
function gsThe(muc, tieu, noi, tc) { return `<div class="gs-kl tc-${tc || "vua"}"><div class="gs-kl-t">${esc(tieu)}${tc ? ` <span class="gs-tc tc-${tc}">${esc(T("độ tin cậy"))}: ${esc(T(GS_TC[tc]))}</span>` : ""}</div>${noi}</div>`; }
function gsLL(p) { return `${p.lat.toFixed(5)}, ${p.lon.toFixed(5)}`; }
function gsThangTen(K, ss) { return ss.map(s => (K.o.buoc === "quy" ? "Q" + s : T("tháng {m}", {m: s}))).join(", "); }
function gsThuong(s) { return s ? s.charAt(0).toLocaleLowerCase() + s.slice(1) : s; }
function gsMuaChung(K) {                               // "cùng 11 tháng, trừ tháng 2" hoặc "cùng các tháng 5, 6, 7"
  const ds = [...new Set(K.mua)].sort((a, b) => a - b), c = K.chungMua || [], thieu = ds.filter(s => !c.includes(s));
  return thieu.length && thieu.length < c.length ? T("cùng {n} {k}, trừ {t}", {n: c.length, k: K.o.buoc === "quy" ? T("quý") : T("tháng"), t: gsThangTen(K, thieu)}) : T("cùng các") + " " + gsThangTen(K, c);
}
function gsDienGiai(K) {                                // -> {tom: [chữ], ketLuan: [html], tinCay: html, khuyen: [chữ], cachDoc: html}
  const DL = gsTinCayDL(K), loai = K.ky.map((_, k) => k).filter(k => !K.dung[k]), dau = K.dau, cuoi = K.cuoi, kl = [], kn = [], tom = [], onDinh = [];
  const ten = K.o.buoc === "thang" ? T("tháng") : K.o.buoc === "quy" ? T("quý") : T("năm"), g0 = gsGop0(K);
  // độ tin cậy dữ liệu
  let tc = `<p>${esc(T("Dùng được {a}/{n} {k}: mỗi {k} cần ảnh quang đãng phủ ít nhất {p} % vùng.", {a: DL.nD, n: K.ky.length, k: ten, p: Math.round(K.phuMin * 100)}))}` +
    (loai.length ? " " + esc(T("Bị loại vì thiếu ảnh hoặc mây: {k}.", {k: gsDSky(K, loai, 10)})) : "") + "</p>";
  const boN = K.nuoc ? K.nuoc.bo : []; if (boN.length) tc += `<p>${esc(T("Kỳ có số liệu bất thường, đã loại khỏi xu thế (thường do mây sót, bóng mây, sóng, băng tuyết hoặc ngập tạm thời): {k}.", {k: gsDSky(K, boN, 10)}))}</p>`;
  if (K.mua) tc += `<p>${esc(T("Số liệu theo {k} có chu kỳ mùa: xu thế được tính bằng cách so cùng {k} giữa các năm, nên mùa mưa, mùa khô hay mùa sinh trưởng không bị hiểu nhầm thành xu thế.", {k: ten}))}</p>`;
  if (g0 === "tb") tc += `<p>${esc(T("Ảnh tổng hợp đang dùng phép trung bình: dễ lẫn mây sót và bóng mây. Nên chọn trung vị cho lần chạy sau."))}</p>`;
  if (dau && cuoi) tc += `<p>${esc(T("So sánh đầu – cuối dùng {a} và {b}{m}, không dùng một tháng lẻ.", {a: dau.nhan, b: cuoi.nhan, m: K.chungMua ? " (" + gsMuaChung(K) + ")" : ""}))}</p>`;
  const tinCay = gsThe("", T("Độ tin cậy của dữ liệu"), tc, DL.muc);
  if (DL.nD < 3) return {ketLuan: [gsThe("", T("Chưa đủ dữ liệu để kết luận"), `<p>${esc(T("Quá ít kỳ có ảnh quang đãng. Hãy mở rộng khoảng thời gian, chọn kỳ năm hoặc quý, tăng ngưỡng mây cảnh, hoặc dùng Sentinel-1 radar (không bị mây)."))}</p>`, "thap")], tinCay, khuyen: [], cachDoc: gsCachDoc(K)};
  // mặt nước
  const N_ = K.nuoc; let nuocDoi = 0;
  if (N_ && N_.tv > 0) {
    const d = N_.cuoiHa - N_.dauHa, pt = N_.dauHa > 0 ? d / N_.dauHa * 100 : 0, p = N_.mk.p, sen = N_.sen.b, tyLe = N_.tv / K.haVung * 100;
    const muc = p < 0.05 && Math.abs(pt) >= 5 ? "ro" : (p < 0.1 && Math.abs(pt) >= 3) || Math.abs(pt) >= 10 ? "dau_hieu" : "on_dinh";
    nuocDoi = muc === "on_dinh" ? 0 : d < 0 ? -1 : 1;
    let tieu = muc === "on_dinh" ? T("Mặt nước ổn định") : d < 0 ? (muc === "ro" ? T("Mặt nước thu hẹp rõ rệt") : T("Mặt nước có dấu hiệu thu hẹp")) : (muc === "ro" ? T("Mặt nước mở rộng rõ rệt") : T("Mặt nước có dấu hiệu mở rộng"));
    let h = `<p>${esc(T("Mặt nước chiếm khoảng {a} ({t} % vùng). Từ {ka} đến {kb}: {x} → {y}, {d} ({p} %), trung bình {s}/năm.", {a: vnDT(N_.tv), t: tyLe.toFixed(0), ka: dau.nhan, kb: cuoi.nhan,
      x: vnDT(N_.dauHa), y: vnDT(N_.cuoiHa), d: (d >= 0 ? "+" : "−") + vnDT(Math.abs(d)), p: (pt >= 0 ? "+" : "−") + Math.abs(pt).toFixed(0), s: (sen >= 0 ? "+" : "−") + vnDT(Math.abs(sen))}))}</p>`;
    tom.push(muc === "on_dinh" ? T("mặt nước ổn định") : T("mặt nước {k} {p} % ({a} → {b})", {k: d < 0 ? T("thu hẹp") : T("mở rộng"), p: Math.abs(pt).toFixed(0), a: vnDT(N_.dauHa), b: vnDT(N_.cuoiHa)}));
    if (N_.cdHa[2] + N_.cdHa[3] > 0) h += `<p>${esc(T("Giữa {ka} và {kb}: {wl} từ nước thành đất, {lw} từ đất thành nước.", {ka: dau.nhan, kb: cuoi.nhan, wl: vnDT(N_.cdHa[2]), lw: vnDT(N_.cdHa[3])}))} ` +
      esc(N_.cdHa[2] > 2 * N_.cdHa[3] ? T("Nghĩa là đường bờ lùi về phía mặt nước, xuất hiện đất mới (bãi bồi, cát, bùn). Nguyên nhân thường gặp: mực nước hạ, bồi tụ, lấn biển hoặc san lấp.")
        : N_.cdHa[3] > 2 * N_.cdHa[2] ? T("Nghĩa là nước lấn vào đất: ngập mới, xói lở bờ, đào ao hồ hoặc mực nước dâng.") : T("Nước và đất đổi chỗ cho nhau ở cả hai phía: dao động bờ, bãi triều hoặc ao nuôi.")) + "</p>";
    if (N_.nam && N_.nam.length > 2) h += `<p class="mu">${esc(T("Theo năm (trung vị các {k} dùng được)", {k: ten}))}: ${N_.nam.filter(q => q.n).map(q => `${q.y}: ${vnDT(q.tv)}`).map(esc).join(" · ")}</p>`;
    const t = K.tinhTk && K.tinhTk.jrcTr ? K.tinhTk.jrcTr[1] || 0 : null;
    if (t != null && t > 0) { const lech = (N_.dauHa - t) / t * 100;
      h += `<p class="mu">${esc(Math.abs(lech) <= 15 ? T("Đối chiếu: JRC (1984–2020) ghi nhận nước thường xuyên {a}, gần mức đầu kỳ ({b}), nên số liệu đáng tin; thay đổi diễn ra chủ yếu sau năm 2020.", {a: vnDT(t), b: vnDT(N_.dauHa)})
        : T("Đối chiếu: JRC (1984–2020) ghi nhận nước thường xuyên {a}, khác mức đầu kỳ ({b}) {p} %: có thể do ngưỡng nước của chỉ số, nước nông đục, hoặc mặt nước đã thay đổi trước {y}.", {a: vnDT(t), b: vnDT(N_.dauHa), p: lech.toFixed(0), y: dau.nhan}))}</p>`; }
    const nong = (N_.cdHa[2] >= N_.cdHa[3] ? K.nong.nuocDat : K.nong.datNuoc).slice(0, 3);
    if (nong.length && muc !== "on_dinh") { h += `<p class="mu">${esc(T("Nơi thay đổi nhiều nhất"))}: ${nong.map(q => esc(`${gsLL(q)} (${vnDT(q.ha)})`)).join("; ")}</p>`;
      kn.push(T("Kiểm tra bằng ảnh độ phân giải cao hoặc thực địa tại các điểm: {d}.", {d: nong.map(gsLL).join("; ")})); }
    if (muc !== "on_dinh") kn.push(T("Đo tốc độ dịch chuyển đường bờ: xuất GeoJSON mặt nước từng kỳ (thẻ Xuất) và đo theo các mặt cắt vuông góc với bờ (kiểu DSAS); đối chiếu mực nước ở trạm đo hoặc đo cao vệ tinh."));
    kl.push(gsThe("", tieu, h, muc === "ro" && DL.muc !== "thap" ? (p < 0.01 ? "cao" : "vua") : muc === "on_dinh" ? DL.muc : "thap"));
  }
  // các nhóm chỉ số khác
  const nhoms = ["tv", "dt", "dat", "nhiet", "chay", "radar", "clnuoc", "khac"].concat(N_ ? [] : ["nuoc"]);
  nhoms.forEach(nh => {
    const cs = K.cs.filter(c => !c.an && (c.nhom === nh || (nh === "khac" && !c.nhom))); if (!cs.length) return;
    const ds = cs.map(c => ({c, R: K.tk[c.id], m: gsMucDo(K, K.tk[c.id])})), ro = ds.filter(q => q.m.muc === "ro"), dh = ds.filter(q => q.m.muc === "dau_hieu");
    const nTen = T(GS_NHOM_TEN[nh] || nh), dat = ds.some(q => q.R.dat);
    if (!ro.length && !dh.length) {                       // cả vùng ổn định, nhưng có thể có thay đổi cục bộ (một khu mất rừng, một khu mới xây...)
      const cb = ds.filter(q => q.R.xuHa).map(q => { const h = q.R.xuHa, tg = h[0] + h[1] + h[2], huong = h[1] >= h[2] ? -1 : 1, ha = Math.max(h[1], h[2]); return {q, huong, ha, tl: tg ? ha / tg : 0}; })
        .filter(x => x.ha >= Math.max(1, 0.03 * K.haVung)).sort((a, b) => b.ha - a.ha)[0];
      if (cb) { const q = cb.q, y = gsY(q.c), m = new Uint8Array(K.N), mP = q.R.dat ? K.datOD : K.vung; for (let i = 0; i < K.N; i++) if ((!mP || mP[i]) && q.R.xu.p[i] < 0.05 && Math.sign(q.R.xu.b[i]) === cb.huong) m[i] = 1;
        const nong = gsNong(K, m, 3);
        let h = `<p>${esc(T("Nhìn chung cả vùng không đổi, nhưng {c} {k} rõ trên {a} ({p} % diện tích xét): {y}.", {c: gsTen(q.c), k: cb.huong > 0 ? T("tăng") : T("giảm"), a: vnDT(cb.ha), p: (cb.tl * 100).toFixed(0), y: y[cb.huong > 0 ? 1 : 2]}))}</p>`;
        if (nong.length) { h += `<p class="mu">${esc(T("Nơi thay đổi rõ nhất"))}: ${nong.map(z => esc(`${gsLL(z)} (${vnDT(z.ha)})`)).join("; ")}</p>`; kn.push(T("{n}: kiểm tra tại {d} (ảnh nền độ phân giải cao, dải ảnh theo năm, thực địa).", {n: nTen, d: nong.map(gsLL).join("; ")})); }
        kl.push(gsThe("", T("{n}: thay đổi cục bộ", {n: nTen}), h, DL.muc === "thap" ? "thap" : "vua")); tom.push(T("{n}: {k} cục bộ trên {a}", {n: gsThuong(nTen), k: cb.huong > 0 ? T("tăng") : T("giảm"), a: vnDT(cb.ha)})); return; }
      onDinh.push(nTen); kl.push(gsThe("", T("{n}: không có thay đổi rõ", {n: nTen}), `<p>${esc(cs.length > 1 ? T("Các chỉ số {d} không có xu thế đáng kể trong cả thời kỳ.", {d: cs.map(gsTen).join(", ")}) : T("Chỉ số {d} không có xu thế đáng kể trong cả thời kỳ.", {d: gsTen(cs[0])}))}</p>`, DL.muc)); return; }
    const chinh = (ro.length ? ro : dh).sort((a, b) => b.m.tl - a.m.tl)[0], huong = chinh.m.huong, y = gsY(chinh.c);
    let h = `<p><b>${esc(y[huong > 0 ? 1 : 2])}</b>${dat ? ` <span class="mu">${esc(T("(trên phần đất ổn định, không tính dải bờ thay đổi)"))}</span>` : ""}${nh === "clnuoc" ? ` <span class="mu">${esc(T("(chỉ trong mặt nước)"))}</span>` : ""}.</p><ul>`;
    ro.concat(dh).forEach(q => { const R = q.R, chu = q.m.muc === "ro" ? (q.m.huong > 0 ? T("tăng rõ") : T("giảm rõ")) : (q.m.huong > 0 ? T("có dấu hiệu tăng") : T("có dấu hiệu giảm"));
      h += `<li>${esc(T("{c} ({y}) {k}: {a} ({ka}) → {b} ({kb}), mỗi năm {s}.", {c: gsTen(q.c), y: gsY(q.c)[0], k: chu, a: gsSo(R.dau), ka: dau.nhan, b: gsSo(R.cuoi), kb: cuoi.nhan, s: (R.sen.b > 0 ? "+" : "") + gsSo(R.sen.b) + (q.c.don ? " " + q.c.don : "")}))}</li>`; });
    h += "</ul>";
    const kh = chinh.R.khiHau; if (kh && kh.length >= 4 && nh === "tv") { const v = kh.filter(q => q.tv === q.tv).sort((a, b) => b.tv - a.tv); if (v.length >= 3) h += `<p class="mu">${esc(T("Mùa xanh nhất: {m} (trung vị {a}); thấp nhất: {n} ({b}).", {m: gsThangTen(K, v.slice(0, 2).map(q => q.s)), a: gsSo(v[0].tv), n: gsThangTen(K, [v[v.length - 1].s]), b: gsSo(v[v.length - 1].tv)}))}</p>`; }
    if (nuocDoi && !dat && nh !== "clnuoc") h += `<p class="mu">${esc(T("Lưu ý: một phần thay đổi có thể chỉ do mặt nước thu hẹp hoặc mở rộng (chỗ trước là nước nay là đất, hoặc ngược lại)."))}</p>`;
    const xu = chinh.R.xu; if (xu && ro.length) { const m = new Uint8Array(K.N), mP = chinh.R.dat ? K.datOD : K.vung; for (let i = 0; i < K.N; i++) if ((!mP || mP[i]) && xu.p[i] < 0.05 && Math.sign(xu.b[i]) === huong) m[i] = 1;
      const nong = gsNong(K, m, 3); if (nong.length) { h += `<p class="mu">${esc(T("Nơi thay đổi rõ nhất"))}: ${nong.map(q => esc(`${gsLL(q)} (${vnDT(q.ha)})`)).join("; ")}</p>`;
        kn.push(T("{n}: kiểm tra tại {d} (ảnh nền độ phân giải cao, dải ảnh theo năm, thực địa).", {n: nTen, d: nong.map(gsLL).join("; ")})); } }
    if (nh === "clnuoc") h += `<p class="mu">${esc(T("Chỉ số chất lượng nước từ ảnh chỉ là ước tính tương đối; cần mẫu nước để có giá trị tuyệt đối."))}</p>`;
    const tcG = ro.length ? (DL.muc === "cao" && chinh.R.mk.p < 0.01 ? "cao" : DL.muc === "thap" ? "thap" : "vua") : "thap";
    const kChu = chinh.m.muc === "ro" ? (huong > 0 ? T("tăng rõ") : T("giảm rõ")) : (huong > 0 ? T("có dấu hiệu tăng") : T("có dấu hiệu giảm"));
    kl.push(gsThe("", `${nTen}: ${kChu}`, h, tcG)); tom.push(T("{n}: {k} ({y})", {n: gsThuong(nTen), k: kChu, y: y[huong > 0 ? 1 : 2]}));
  });
  // tham chiếu Esri: dao động mạnh giữa các năm
  if (K.tinhTk && K.tinhTk.io) { const io = K.tinhTk.io, ys = Object.keys(io).sort(), dao = Object.keys(GS_IO).filter(k => ys.slice(1).some((y, i) => { const a = io[ys[i]][k] || 0, b = io[y][k] || 0; return Math.max(a, b) > 0.03 * K.haVung && Math.abs(b - a) > 0.5 * Math.max(a, b); }));
    if (dao.length) kl.push(gsThe("", T("Về bản đồ Esri LULC"), `<p>${esc(T("Các lớp {d} thay đổi hơn một nửa giữa hai năm liền nhau: đây là dao động của phân loại tự động hằng năm, không nhất thiết là thay đổi thật. Chỉ dùng Esri LULC để tham khảo.", {d: dao.map(k => T(GS_IO[k][1])).join(", ")}))}</p>`, "vua")); }
  if (loai.length / K.ky.length > 0.25) kn.push(T("Nhiều kỳ bị loại vì mây: dùng kỳ quý hoặc năm, hoặc thêm Sentinel-1 (radar, không bị mây) để theo dõi mặt nước mùa mây."));
  if (g0 === "tb") kn.push(T("Chạy lại với phép tổng hợp trung vị để giảm ảnh hưởng của mây sót."));
  kn.push(T("Kết quả từ ảnh vệ tinh là chỉ báo: trước khi dùng cho quyết định hành chính, pháp lý cần kiểm chứng bằng ảnh độ phân giải cao, số liệu đo đạc hoặc khảo sát thực địa."));
  if (onDinh.length) tom.push(T("ổn định: {d}", {d: onDinh.map(gsThuong).join(", ")}));
  return {tom, tinCayMuc: DL.muc, ketLuan: kl, tinCay, khuyen: kn, cachDoc: gsCachDoc(K)};
}
function gsCachDoc(K) {
  const cs = K.cs.filter(c => !c.an);
  return `<ul class="sm"><li>${esc(T("Xu thế mỗi năm (độ dốc Sen): tốc độ thay đổi trung bình, ít bị kéo lệch bởi vài giá trị bất thường."))}</li>` +
    `<li>${esc(T("p (kiểm định Mann–Kendall): khả năng xu thế chỉ là ngẫu nhiên. p < 0.05: xu thế rõ, tin được; 0.05–0.1: có dấu hiệu; lớn hơn: chưa đủ cơ sở."))}</li>` +
    `<li>${esc(T("Độ tin cậy: cao khi đủ dữ liệu và xu thế rất rõ (p < 0.01); vừa khi rõ nhưng dữ liệu còn thiếu; thấp khi chỉ có dấu hiệu hoặc dữ liệu ít."))}</li>` +
    `<li>${esc(T("Trung vị vùng: giá trị ở giữa của mọi điểm ảnh trong vùng, ít bị ảnh hưởng bởi vài điểm bất thường."))}</li>` +
    cs.map(c => `<li><b>${esc(gsTen(c))}</b>: ${esc(gsY(c)[0])}</li>`).join("") + "</ul>";
}
function gsDienGiaiHTML(K, coCach) {
  const D = gsDienGiai(K);
  return (D.tom && D.tom.length ? `<p class="gs-tom"><b>${esc(T("Tóm lại"))}:</b> ${esc(D.tom.join("; "))}. ${esc(T("Độ tin cậy dữ liệu: {m}.", {m: T(GS_TC[D.tinCayMuc])}))}</p>` : "") +
    `<h3 class="gs-h3">${esc(T("Kết luận chính"))}</h3>` + D.ketLuan.join("") + D.tinCay +
    (D.khuyen.length ? `<h3 class="gs-h3">${esc(T("Khuyến nghị"))}</h3><ol class="gs-kn">${D.khuyen.map(s => `<li>${esc(s)}</li>`).join("")}</ol>` : "") +
    (coCach ? `<h3 class="gs-h3">${esc(T("Cách đọc"))}</h3>${D.cachDoc}` : `<details><summary>${esc(T("Cách đọc"))}</summary>${D.cachDoc}</details>`);
}

/* ---------------- biểu đồ ---------------- */
function gsSvgChuoi(K, cid, kieu) {                     // chuỗi trung vị vùng (dải p10–p90) hoặc diện tích theo ngưỡng; kỳ không dùng: bỏ trống; kỳ bất thường: vòng đỏ rỗng; đường Sen
  const R = K.tk[cid], c = K.cs.find(q => q.id === cid), xs = K.ky.map(p => p.x); if (!R) return "";
  const ha = kieu === "ha", ys = ha ? R.ha.map(v => v / 100) : R.y, yc = ha ? R.haC.map(v => v / 100) : R.yC, bo = ha ? R.haBo || [] : R.bo || [];
  const st = R.stP || R.st || [], lo_ = ha ? null : st.map((s, k) => (ys[k] === ys[k] ? s.p10 : NaN)), hi_ = ha ? null : st.map((s, k) => (ys[k] === ys[k] ? s.p90 : NaN));
  const W = 460, H = 190, mL = 46, mR = 10, mT = 18, mB = 26, fin = ys.concat(lo_ || [], hi_ || [], bo.map(k => yc[k])).filter(v => v === v);
  if (!fin.length) return ""; let y0 = Math.min(...fin), y1 = Math.max(...fin); if (y1 - y0 < 1e-9) { y0 -= 1; y1 += 1; } const pad = (y1 - y0) * 0.08; y0 -= pad; y1 += pad;
  const x0 = Math.min(...xs), x1 = Math.max(...xs) + (xs.length < 2 ? 1 : 0), X = v => mL + (v - x0) / (x1 - x0 || 1) * (W - mL - mR), Y = v => H - mB - (v - y0) / (y1 - y0) * (H - mT - mB);
  const ten = `${ha ? "dien_tich_" : "chuoi_"}${cid}`;
  let s = `<svg data-ten="${ten}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" font-family="sans-serif" font-size="9">`;
  for (let k = 0; k <= 4; k++) { const v = y0 + (y1 - y0) * k / 4; s += `<line x1="${mL}" x2="${W - mR}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="#eaecf0"/><text x="${mL - 4}" y="${(Y(v) + 3).toFixed(1)}" text-anchor="end" fill="#667085">${gsSo(v)}</text>`; }
  const doan = arr => { const out = []; let cur = []; arr.forEach(q => { if (q[1] === q[1]) cur.push(q); else if (cur.length) { out.push(cur); cur = []; } }); if (cur.length) out.push(cur); return out; };
  if (lo_) doan(xs.map((x, k) => [x, lo_[k], hi_[k]])).forEach(d => { if (d.length < 2) return; const pts = d.map(q => [q[0], q[2]]).concat(d.map(q => [q[0], q[1]]).reverse());
    s += `<polygon points="${pts.map(q => X(q[0]).toFixed(1) + "," + Y(q[1]).toFixed(1)).join(" ")}" fill="#c7d2fe" opacity="0.55"/>`; });
  const pl = xs.map((x, k) => [x, ys[k]]);
  doan(pl).forEach(d => { s += `<polyline points="${d.map(q => X(q[0]).toFixed(1) + "," + Y(q[1]).toFixed(1)).join(" ")}" fill="none" stroke="#3730a3" stroke-width="1.3"/>`; });
  s += pl.filter(q => q[1] === q[1]).map(q => `<circle cx="${X(q[0]).toFixed(1)}" cy="${Y(q[1]).toFixed(1)}" r="2.1" fill="#3730a3"><title>${gsSo(q[1])}</title></circle>`).join("");
  s += bo.filter(k => yc[k] === yc[k]).map(k => `<circle cx="${X(xs[k]).toFixed(1)}" cy="${Y(yc[k]).toFixed(1)}" r="3" fill="none" stroke="#dc2626" stroke-width="1.3"><title>${esc(K.ky[k].nhan)}: ${gsSo(yc[k])} (${esc(T("bất thường, không tính"))})</title></circle>`).join("");
  const nam = ha ? R.haNam : R.nam; if (nam && nam.length > 1) { const pn = nam.filter(q => q.n).map(q => [q.y + 0.5, ha ? q.tv / 100 : q.tv]);
    s += `<polyline points="${pn.map(q => X(q[0]).toFixed(1) + "," + Y(q[1]).toFixed(1)).join(" ")}" fill="none" stroke="#f59e0b" stroke-width="2"/>` + pn.map(q => `<rect x="${(X(q[0]) - 2.5).toFixed(1)}" y="${(Y(q[1]) - 2.5).toFixed(1)}" width="5" height="5" fill="#f59e0b"><title>${q[0] - 0.5}: ${gsSo(q[1])}</title></rect>`).join(""); }
  const sn = ha ? R.haSen : R.sen, mk = ha ? R.haMk : R.mk;
  if (sn && sn.b === sn.b) { const f = x => (ha ? sn.a / 100 + sn.b / 100 * x : sn.a + sn.b * x);
    s += `<line x1="${X(x0).toFixed(1)}" x2="${X(xs[xs.length - 1]).toFixed(1)}" y1="${Y(f(x0)).toFixed(1)}" y2="${Y(f(xs[xs.length - 1])).toFixed(1)}" stroke="${mk.p < 0.05 ? "#dc2626" : "#98a2b3"}" stroke-dasharray="5 3" stroke-width="1.3"/>`; }
  const nh = K.ky.length > 14 ? Math.ceil(K.ky.length / 10) : 1;
  K.ky.forEach((p, k) => { if (k % nh) return; s += `<text x="${X(p.x).toFixed(1)}" y="${H - 8}" text-anchor="middle" fill="#344054">${esc(p.nhan.replace(/^20/, "'"))}</text>`; });
  s += `<text x="${mL}" y="11" fill="#344054" font-size="10">${esc(ha ? T("{t}, km²", {t: T(c.nguong[2])}) : `${gsTen(c)}${c.don ? " (" + c.don + ")" : ""} · ${T("trung vị vùng, dải p10–p90")}`)}${nam && nam.length > 1 ? ` · <tspan fill="#b45309">${esc(T("vàng: trung vị năm"))}</tspan>` : ""}</text></svg>`;
  return s;
}
function gsSvgNuoc(K) {
  if (!K.nuoc) return ""; const n = K.nuoc, R = {ha: n.ha, haC: n.haC, haBo: n.bo, haSen: n.sen, haMk: n.mk, haNam: n.nam, st: [], kh: [0, 1]}, c = K.cs.find(q => q.id === n.cs);
  const K2 = Object.assign({}, K, {tk: Object.assign({}, K.tk, {__nuoc: R}), cs: K.cs.concat([Object.assign({}, c, {id: "__nuoc"})])});
  return gsSvgChuoi(K2, "__nuoc", "ha").replace('data-ten="dien_tich___nuoc"', 'data-ten="dien_tich_mat_nuoc"');
}

const GS_CSS_KL = ".gs-kl{border-left:4px solid #98a2b3;background:#f8fafc;border-radius:6px;padding:6px 10px;margin:6px 0}.gs-kl p{margin:3px 0}.gs-kl ul{margin:3px 0 3px 18px;padding:0}.gs-kl-t{font-weight:700;margin-bottom:2px}" +
  ".gs-kl.tc-cao{border-color:#16a34a}.gs-kl.tc-vua{border-color:#f59e0b}.gs-kl.tc-thap{border-color:#dc2626}.gs-tc{font-weight:400;font-size:11px;border-radius:9px;padding:0 6px;margin-left:6px;color:#fff}" +
  ".gs-tc.tc-cao{background:#16a34a}.gs-tc.tc-vua{background:#d97706}.gs-tc.tc-thap{background:#dc2626}.gs-h3{margin:10px 0 4px}.gs-kn{margin:4px 0 4px 18px;padding:0}.gs-kn li{margin:2px 0}.gs-tom{background:#eef4ff;border:1px solid #c7d7fe;border-radius:6px;padding:7px 10px;margin:6px 0;font-size:1.03em}";
/* ---------------- bảng điều khiển ---------------- */
(function gsTao() {
  const st = document.createElement("style");
  st.textContent = `#gsP{width:520px}#gsP .gs-h{display:flex;gap:4px;align-items:center;flex-wrap:wrap}#gsP input[type=number]{width:62px}
    #gsP .vg-dau{flex-wrap:wrap;row-gap:2px}#gsTT{order:9;flex:1 0 100%;font-size:11px;line-height:1.35}#gsTT:empty{display:none}
    #gsTien{order:10;flex:1 0 100%;height:3px;background:#dfe5ec;border-radius:2px;overflow:hidden;margin:1px 0 0}#gsTien i{display:block;height:100%;width:0;background:#7c3aed;transition:width .2s}
    #gsP .gs-chip{display:inline-flex;align-items:center;gap:3px;border:1px solid var(--ln);border-radius:12px;padding:1px 7px;margin:2px 3px 2px 0;font-size:11.5px;white-space:nowrap}
    #gsP .gs-chip input{min-height:0;margin:0}#gsP .gs-chip.tat{color:#98a2b3;border-style:dashed}#gsP .gs-nhom{margin:3px 0}#gsP .gs-nhom b{font-weight:600;font-size:11.5px;margin-right:4px}
    #gsP .gs-nhom button{font-size:11px;padding:0 5px;margin-left:2px}#gsP .vg-tab button.on{background:var(--ac);color:#fff}#gsP table{border-collapse:collapse;font-size:11.5px;margin:4px 0}
    #gsP td,#gsP th{border:1px solid #eaecf0;padding:2px 5px}#gsP td.so,#gsP th.so{text-align:right;font-variant-numeric:tabular-nums}#gsP svg{width:100%;height:auto;border:1px solid #eaecf0;border-radius:6px;background:#fbfcfd;margin:3px 0}
    #gsP .leg{display:flex;flex-wrap:wrap;gap:3px 10px;font-size:11px;margin:3px 0}#gsP .leg i{display:inline-block;width:12px;height:12px;border-radius:3px;vertical-align:-2px;margin-right:3px;border:1px solid rgba(0,0,0,.2)}
    #gsP .leg i.ramp{width:110px;height:10px}#gsP .gs-luu{float:right;font-size:11px;padding:0 6px}#gsGhep canvas{max-width:100%;border:1px solid #eaecf0;border-radius:6px}
    #gsP input[type=checkbox]{min-height:0;margin:0 3px 0 0;vertical-align:middle}#gsP .gs-uoc{font-size:11px;color:var(--mu)}${GS_CSS_KL}#gsP tr.gs-loai td{color:#98a2b3}#gsP tr.gs-bt td{color:#b42318}#gsP details{margin:6px 0}#gsP details>summary{cursor:pointer;font-weight:600}`;
  document.head.appendChild(st);
  (gs$("map") || document.body).insertAdjacentHTML("beforeend", `<div id="gsP" class="pn27" hidden data-noi18n>
  <div class="vg-dau"><b data-t="tieu"></b><span style="margin-left:auto"></span><button id="gsThu" type="button">–</button><button id="gsDong" type="button">×</button>
    <span class="mu" id="gsTT"></span><div id="gsTien" hidden><i></i></div></div>
  <div id="gsBody">
    <div class="mu sm" data-t="gt"></div>
    <div class="vg-o">
      <span data-t="vung"></span><select id="gsVung"></select>
      <span data-t="nguon"></span><select id="gsNguon"></select>
      <span data-t="nam"></span><span class="gs-h"><select id="gsA"></select> – <select id="gsB"></select></span>
      <span data-t="buoc"></span><span class="gs-h"><select id="gsBuoc"></select><span data-t="thang"></span><select id="gsT1"></select> – <select id="gsT2"></select></span>
      <span data-t="may"></span><span class="gs-h"><input id="gsMay" type="number" min="0" max="100" step="5"> % <span data-t="toida"></span><input id="gsToiDa" type="number" min="3" max="120" step="1"> <span data-t="phu"></span><input id="gsPhu" type="number" min="10" max="100" step="5"> %</span>
      <span data-t="luoi"></span><span class="gs-h"><select id="gsLuoi"></select><select id="gsCach"></select></span>
    </div>
    <div class="sm"><b data-t="gopT"></b> <span id="gsGop"></span></div>
    <div class="sm" style="margin-top:4px"><b data-t="csT"></b> <span class="gs-uoc" data-t="csGT"></span></div>
    <div id="gsCS"></div>
    <div class="row"><select id="gsThuVien" style="flex:1;min-width:0"></select><button type="button" id="gsThem"></button></div>
    <div id="gsThemDS"></div>
    <details id="gsTinhW"><summary data-t="tinhT"></summary><div id="gsTinh"></div></details>
    <div class="row"><button id="gsChay" type="button" class="on"></button><span class="gs-uoc" id="gsUoc"></span></div>
    <div id="gsKQ" hidden>
      <div class="vg-tab"><button data-gtab="nd"></button><button data-gtab="chuoi"></button><button data-gtab="bd"></button><button data-gtab="bang"></button><button data-gtab="tinh"></button><button data-gtab="xuat"></button></div>
      <div data-gpane="nd"><div id="gsND"></div></div>
      <div data-gpane="chuoi" hidden><div id="gsChuoi"></div></div>
      <div data-gpane="bd" hidden>
        <div class="vg-o"><span data-t="xemLop"></span><select id="gsXemCS"></select><span data-t="xemCach"></span><span class="gs-h"><select id="gsXemMd" style="max-width:300px"></select><input id="gsOp" type="range" min="0.1" max="1" step="0.05" style="width:70px"></span></div>
        <div id="gsLeg"></div>
        <div class="row"><button type="button" id="gsGhepB"></button><button type="button" id="gsXBB"></button></div><div id="gsGhep"></div></div>
      <div data-gpane="bang" hidden><div id="gsBang"></div></div>
      <div data-gpane="tinh" hidden><div id="gsTinhKQ"></div></div>
      <div data-gpane="xuat" hidden><div class="row"><button type="button" id="gsCSV">CSV</button><button type="button" id="gsTifB"></button><button type="button" id="gsGeoN"></button><button type="button" id="gsBCB" class="on"></button></div>
        <div class="mu sm" data-t="xuatGT"></div></div>
    </div>
  </div>
</div>`);
  const P = gs$("gsP"); if (window.L && L.DomEvent) { L.DomEvent.disableClickPropagation(P); L.DomEvent.disableScrollPropagation(P); }
  { const dau = P.querySelector(".vg-dau"); let s = null;
    dau.addEventListener("mousedown", e => { if (e.target.closest("button")) return; s = {x: e.clientX, y: e.clientY, l: P.offsetLeft, t: P.offsetTop}; e.preventDefault(); });
    document.addEventListener("mousemove", e => { if (!s) return; P.style.left = Math.max(0, s.l + e.clientX - s.x) + "px"; P.style.top = Math.max(0, s.t + e.clientY - s.y) + "px"; });
    document.addEventListener("mouseup", () => { s = null; }); }
  gs$("gsDong").onclick = () => gsMo(false);
  gs$("gsThu").onclick = () => { const b = gs$("gsBody"); b.hidden = !b.hidden; gs$("gsThu").textContent = b.hidden ? "+" : "–"; };
  gs$("gsChay").onclick = gsChay;
  ["gsVung", "gsNguon", "gsA", "gsB", "gsBuoc", "gsT1", "gsT2", "gsMay", "gsToiDa", "gsPhu", "gsLuoi", "gsCach"].forEach(id => gs$(id).addEventListener("change", () => { gsDoc(); if (id === "gsNguon") { gsVeNam(); gsVeCS(); } gsHien(); }));
  P.addEventListener("change", e => { if (e.target.closest("#gsGop,#gsCS,#gsTinh")) { gsDoc(); gsHien(); } });
  P.addEventListener("click", e => {
    const nb = e.target.closest("[data-nhomchon]"); if (nb) { const ng = nb.dataset.nhomchon, on = nb.dataset.on === "1";
      gs$("gsCS").querySelectorAll(`[data-nhom="${ng}"] input:not(:disabled)`).forEach(i => { i.checked = on; }); gsDoc(); gsHien(); return; }
    const x = e.target.closest("[data-bo]"); if (x) { GS.o.them = GS.o.them.filter(q => q !== x.dataset.bo); gsLuu(); gsVeCS(); gsHien(); return; }
    const t = e.target.closest("[data-gtab]"); if (t) { gsTab(t.dataset.gtab); return; }
    const sv = e.target.closest("[data-svg]"); if (sv) { const s = P.querySelector(`svg[data-ten="${sv.dataset.svg}"]`); if (s) download(`giam_sat_${sv.dataset.svg}_${stamp()}.svg`, s.outerHTML, "image/svg+xml"); }
  });
  gs$("gsThem").onclick = () => { const v = gs$("gsThuVien").value; if (v && !GS.o.them.includes(v) && !GS.o.cs.includes(v)) { GS.o.them.push(v); gsLuu(); gsVeCS(); gsHien(); } };
  gs$("gsXemCS").onchange = () => { gsVeMd(); gsVe(); };
  gs$("gsXemMd").onchange = () => { GS.xem = gs$("gsXemMd").value; gsVe(); };
  gs$("gsOp").oninput = () => { GS.o.op = +gs$("gsOp").value; gsLuu(); if (GS.hien) GS.hien.setOpacity(GS.o.op); };
  gs$("gsGhepB").onclick = gsGhepXem; gs$("gsXBB").onclick = () => { if (!GS.kq) return; xbMo("gs"); };
  gs$("gsCSV").onclick = gsCSV; gs$("gsTifB").onclick = gsTif; gs$("gsGeoN").onclick = gsGeoNuoc;
  gs$("gsBCB").onclick = () => { if (typeof bcTqMo === "function") bcTqMo(); };
  if ($("bGS")) $("bGS").onclick = () => gsMo();
  if ($("bBCT")) $("bBCT").onclick = () => bcTqMo();
  // bản 3.22.1: lỗi ở đây không được làm dừng phần còn lại của trang. Trước đây nguồn đã lưu là Sentinel-3/5P (khai báo ở bản 3.22, nạp sau)
  // làm gsVeNam lỗi khi mở trang, mọi chức năng từ bản 3.21.1 trở đi không chạy.
  try { gsChu(); } catch (e) { console.warn("gsChu lúc mở trang:", e); }
})();
function gsChu() {
  const w = gs$("gsP"); if (!w) return; const t = (k, s) => w.querySelectorAll(`[data-t="${k}"]`).forEach(e => { e.textContent = s; });
  t("tieu", "⠿ " + T("Giám sát toàn diện"));
  t("gt", T("Chọn vùng, nguồn ảnh vệ tinh, các chỉ số: trang dựng ảnh tổng hợp từng kỳ, chuỗi theo thời gian, xu thế, diện tích mặt nước, thực vật, xây dựng, chất lượng nước, đối chiếu bộ dữ liệu toàn cầu và rút ra nhận định."));
  t("vung", T("Phạm vi")); t("nguon", T("Nguồn ảnh")); t("nam", T("Năm")); t("buoc", T("Kỳ")); t("thang", T("tháng")); t("may", T("Mây cảnh ≤")); t("toida", T("tối đa cảnh/kỳ")); t("phu", T("phủ tối thiểu mỗi kỳ"));
  t("luoi", T("Lưới")); t("gopT", T("Phép tổng hợp từng kỳ:")); t("csT", T("Chỉ số")); t("csGT", T("(mờ: nguồn ảnh này không có băng cần cho chỉ số)")); t("tinhT", T("Lớp tham chiếu toàn cầu (đọc một lần)"));
  t("xemLop", T("Chỉ số")); t("xemCach", T("Bản đồ"));
  t("xuatGT", T("CSV: thống kê mọi chỉ số theo kỳ, diện tích theo ngưỡng, xu thế, mặt nước, tham chiếu. GeoTIFF: mỗi kỳ một băng của chỉ số đang xem. GeoJSON: ranh giới mặt nước từng kỳ (đo đường bờ, như DSAS)."));
  const tab = {nd: "Nhận định", chuoi: "Chuỗi", bd: "Bản đồ", bang: "Bảng", tinh: "Tham chiếu", xuat: "Xuất"};
  w.querySelectorAll("[data-gtab]").forEach(x => { x.textContent = T(tab[x.dataset.gtab]); x.classList.toggle("on", x.dataset.gtab === GS.tab); });
  const op = (id, ds, v) => { const e = gs$(id); e.innerHTML = ds.map(([x, s]) => `<option value="${esc(String(x))}">${esc(s)}</option>`).join(""); if (v != null) e.value = String(v); };
  op("gsNguon", Object.entries(GS_NG).map(([k, n]) => [k, T(n.ten)]), GS.o.nguon);
  op("gsBuoc", [["nam", T("năm (hoặc mùa: chọn tháng)")], ["quy", T("quý")], ["thang", T("tháng")]], GS.o.buoc);
  op("gsT1", Array.from({length: 12}, (_, k) => [k + 1, String(k + 1)]), GS.o.t1); op("gsT2", Array.from({length: 12}, (_, k) => [k + 1, String(k + 1)]), GS.o.t2);
  op("gsLuoi", [["150", T("thô (≤ 150 × 150)")], ["250", T("vừa (≤ 250 × 250)")], ["400", T("chi tiết (≤ 400 × 400, chậm)")]], GS.o.luoi);
  op("gsCach", [["cs", T("tính chỉ số từng lần chụp rồi tổng hợp")], ["bang", T("tổng hợp từng băng rồi tính chỉ số")]], GS.o.cach);
  gs$("gsMay").value = GS.o.may; gs$("gsToiDa").value = GS.o.toiDa; gs$("gsPhu").value = GS.o.phu != null ? GS.o.phu : 70; gs$("gsOp").value = GS.o.op;
  gs$("gsGop").innerHTML = GS_GOP.map(([k, s]) => `<label class="gs-chip"><input type="checkbox" value="${k}"${GS.o.gop.includes(k) ? " checked" : ""}>${esc(T(s))}</label>`).join("");
  gs$("gsTinh").innerHTML = GS_TINH.map(([k, s]) => `<label class="gs-chip" style="white-space:normal"><input type="checkbox" value="${k}"${GS.o.tinh.includes(k) ? " checked" : ""}>${esc(T(s))}</label>`).join("");
  gs$("gsThem").textContent = "+ " + T("Thêm từ thư viện"); gs$("gsGhepB").textContent = T("Ghép các kỳ (xem trước)"); gs$("gsXBB").textContent = T("Xuất bản đồ…");
  gs$("gsTifB").textContent = "GeoTIFF"; gs$("gsGeoN").textContent = T("GeoJSON mặt nước"); gs$("gsBCB").textContent = T("Báo cáo tổng hợp…");
  gs$("gsThu").title = T("thu gọn / mở rộng bảng"); gs$("gsDong").title = T("đóng");
  gsNutChay(); gsVeNam(); gsVeCS();
}
function gsNutChay() { const b = gs$("gsChay"); if (b) b.textContent = GS.chay ? "■ " + T("Dừng") : "▶ " + T("Chạy giám sát"); }
function gsVeNam() {
  const N = GS_NG[GS.o.nguon] || GS_NG.s2, ny = new Date().getFullYear(), op = Array.from({length: ny - N.nam0 + 1}, (_, k) => `<option>${N.nam0 + k}</option>`).join("");
  gs$("gsA").innerHTML = gs$("gsB").innerHTML = op;
  GS.o.A = Math.max(N.nam0, Math.min(ny, GS.o.A)); GS.o.B = Math.max(GS.o.A, Math.min(ny, GS.o.B)); gs$("gsA").value = GS.o.A; gs$("gsB").value = GS.o.B;
}
function gsVeCS() {
  const ng = GS.o.nguon, chon = new Set(GS.o.cs);
  gs$("gsCS").innerHTML = GS_NHOM.map(([nh, ten]) => { const ds = GS_CS.filter(c => c.nhom === nh); if (!ds.length) return "";
    return `<div class="gs-nhom" data-nhom="${nh}"><b>${esc(T(ten))}</b>` + ds.map(c => { const ok = !!gsCsBien(c.id, ng);
      return `<label class="gs-chip${ok ? "" : " tat"}"><input type="checkbox" value="${c.id}"${chon.has(c.id) && ok ? " checked" : ""}${ok ? "" : " disabled"}>${esc(T(c.ten))}</label>`; }).join("") +
      `<button type="button" data-nhomchon="${nh}" data-on="1">${esc(T("chọn nhóm"))}</button><button type="button" data-nhomchon="${nh}" data-on="0">${esc(T("bỏ"))}</button></div>`; }).join("");
  const lib = []; if (typeof CS_GOC !== "undefined") Object.keys(CS_GOC).forEach(k => lib.push([k, k]));
  if (typeof CHISO_IDB !== "undefined" && CHISO_IDB) CHISO_IDB.ds.forEach(x => lib.push([`idb:${x.so}`, `${x.ten} · ${x.ten_day || ""}`]));
  ((ST.chiso && ST.chiso.tu) || []).forEach(u => lib.push([u.id, `${u.ten} (${T("tự nhập")})`]));
  gs$("gsThuVien").innerHTML = `<option value="">${esc(T("chỉ số khác trong thư viện ({n} chỉ số)…", {n: lib.length}))}</option>` + lib.filter(([id]) => gsCsBien(id, ng)).map(([id, t]) => `<option value="${esc(id)}">${esc(t)}</option>`).join("");
  gs$("gsThemDS").innerHTML = GS.o.them.map(id => { const d = gsCsDinh(id), ok = !!gsCsBien(id, ng); return d ? `<span class="gs-chip${ok ? "" : " tat"}">${esc(d.ten)} <button type="button" data-bo="${esc(id)}" style="padding:0 3px;min-height:0">×</button></span>` : ""; }).join("");
}
function gsVeVung() {
  const s = gs$("gsVung"), ds = tgVungDS(), nh = (gg, ten) => { const q = ds.filter(x => x[2] === gg); return q.length ? `<optgroup label="${esc(ten)}">` + q.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join("") + "</optgroup>" : ""; };
  s.innerHTML = nh("v", T("Vùng")) + nh("x", T("Xã, phường"));
  s.value = ds.some(q => q[0] === GS.o.vung) ? GS.o.vung : "nhin"; GS.o.vung = s.value;
}
function gsDoc() {
  const o = GS.o, v = id => gs$(id).value, so = (id, d) => { const x = +gs$(id).value; return isFinite(x) ? x : d; };
  o.vung = v("gsVung") || "nhin"; o.nguon = v("gsNguon") || "s2"; o.A = so("gsA", o.A); o.B = so("gsB", o.B); o.buoc = v("gsBuoc"); o.t1 = so("gsT1", 1); o.t2 = so("gsT2", 12);
  o.may = Math.max(0, Math.min(100, so("gsMay", 50))); o.toiDa = Math.max(3, Math.min(120, so("gsToiDa", 24))); o.phu = Math.max(10, Math.min(100, so("gsPhu", 70))); o.luoi = so("gsLuoi", 250); o.cach = v("gsCach");
  const g = [...gs$("gsGop").querySelectorAll("input:checked")].map(i => i.value); o.gop = g.length ? g : ["tv"];
  o.cs = [...gs$("gsCS").querySelectorAll("input:checked")].map(i => i.value); o.tinh = [...gs$("gsTinh").querySelectorAll("input:checked")].map(i => i.value);
  gsLuu();
}
function gsHien() {
  const U = gsUoc(GS.o), e = gs$("gsUoc"); if (!e) return; if (!U) { e.textContent = ""; return; }
  const nc = gsCsChon(GS.o).filter(id => gsCsBien(id, GS.o.nguon)).length;
  e.textContent = T("{k} kỳ × tối đa {s} cảnh; {c} chỉ số; lưới {w} × {h}, {r} m; bộ nhớ một kỳ ~{m} MB", {k: U.ky.length, s: GS.o.toiDa, c: nc, w: U.g.w, h: U.g.h, r: U.res.toFixed(0), m: U.mb});
  const t2 = GS.o.buoc === "quy"; gs$("gsT1").disabled = gs$("gsT2").disabled = t2;
}
async function gsMo(on) {
  const P = gs$("gsP"); P.hidden = on === false ? true : (on === true ? false : !P.hidden);
  const b = $("bGS"); if (b) b.classList.toggle("on", !P.hidden);
  if (P.hidden) return;
  if (typeof VG !== "undefined" && !VG.xa && MAN && MAN.ranh_gioi_xa && typeof vgTaiXaHF === "function") { try { await vgTaiXaHF(); } catch (e) { /* không có */ } }
  gsChu(); gsVeVung(); gsHien(); if (GS.kq) gsVeHet();
}
function gsTab(t) {
  GS.tab = t; document.querySelectorAll("#gsP [data-gtab]").forEach(b => b.classList.toggle("on", b.dataset.gtab === t));
  document.querySelectorAll("#gsP [data-gpane]").forEach(p => { p.hidden = p.dataset.gpane !== t; });
}

/* ---------------- hiện kết quả ---------------- */
async function gsVeHet() {                              // bản 3.21.3: phần chữ vẽ ngay, bản đồ vẽ sau một lần nhường luồng
  const K = GS.kq; if (!K) return; if (typeof gsVeNg === "function") gsVeNg(); gsVeND(); gsVeChuoi(); gsVeBang(); gsVeTinhKQ(); gsTab(GS.tab);
  await gsNghi(1); if (GS.kq === K) gsVeXemCS();
}
function gsVeND() { const K = GS.kq; gs$("gsND").innerHTML = gsDienGiaiHTML(K, false) + `<details><summary>${esc(T("Số liệu chi tiết từng chỉ số"))}</summary>` +
  gsNhanDinh(K).map(q => (q.h ? `<p style="margin:6px 0 2px"><b>${esc(q.h)}</b></p>` : "") + q.html).join("") + "</details>"; }
function gsVeChuoi() {
  const K = GS.kq, luu = ten => `<button class="gs-luu" type="button" data-svg="${ten}">SVG</button>`; let h = "";
  if (K.nuoc) h += `<p class="mu sm">${T("Diện tích mặt nước theo kỳ; đường đứt: xu thế Sen (đỏ: có ý nghĩa)")}${luu("dien_tich_mat_nuoc")}</p>` + gsSvgNuoc(K);
  K.cs.filter(c => !c.an).forEach(c => { h += `<p class="mu sm" style="margin-top:6px">${esc(gsTen(c))}${luu("chuoi_" + c.id)}</p>` + gsSvgChuoi(K, c.id, "tb");
    if (K.tk[c.id].ha && c.id !== (K.nuoc && K.nuoc.cs)) h += luu("dien_tich_" + c.id) + gsSvgChuoi(K, c.id, "ha"); });
  gs$("gsChuoi").innerHTML = h;
}
function gsVeXemCS() {
  const K = GS.kq, s = gs$("gsXemCS"), ds = K.cs.filter(c => !c.an).map(c => [c.id, gsTen(c)]).concat(K.nuoc ? [["nuoc", T("Mặt nước")]] : [], K.tinh ? [["tinh", T("Lớp tham chiếu")]] : []);
  const cu = GS.xem ? GS.xem.split("|")[0] : null;
  s.innerHTML = ds.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join(""); s.value = ds.some(q => q[0] === cu) ? cu : (ds[0] || [""])[0];
  gsVeMd(); gsVe();
}
function gsVeMd() {
  const K = GS.kq, c = gs$("gsXemCS").value, ds = gsMdDS(K).filter(q => q[2] === c), s = gs$("gsXemMd");
  s.innerHTML = ds.map(([v, t]) => `<option value="${esc(v)}">${esc(t.replace(/^[^·]+ · /, c === "nuoc" || c === "tinh" ? "" : ""))}</option>`).join("");
  const def = ds.find(q => q[0] === GS.xem) || ds.find(q => q[0] === `${c}|${gsGop0(K)}|${K.ky.length - 1}`) || ds.filter(q => /\|\d+$/.test(q[0])).slice(-1)[0] || ds[0]; if (def) s.value = def[0]; GS.xem = s.value;
}
function gsVe() {
  const K = GS.kq; if (GS.hien) { map.removeLayer(GS.hien); GS.hien = null; } const leg = gs$("gsLeg"); if (!K || !GS.xem) { leg.innerHTML = ""; return; }
  const c = gsCanvas(K, GS.xem); if (!c) return; const g = K.g, A0 = CORE.m2ll(g.bb[0], g.bb[1]), B0 = CORE.m2ll(g.bb[2], g.bb[3]);
  GS.hien = L.imageOverlay(c.toDataURL(), [[A0[1], A0[0]], [B0[1], B0[0]]], {opacity: GS.o.op, interactive: false, pmIgnore: true, zIndex: 461}).addTo(map);
  const el = GS.hien.getElement && GS.hien.getElement(); if (el) el.style.imageRendering = "pixelated";
  const muc = gsMuc(K, GS.xem), dem = gsDem(K, GS.xem); let ha = null;
  if (dem) { try { const E = {x0: g.bb[0], y0: g.bb[1], x1: g.bb[2], y1: g.bb[3]}; ha = dem(E, null).ha; } catch (e) { ha = null; } }
  leg.innerHTML = `<div class="leg">` + muc.map((m, j) => m.ramp ? `<span><i class="ramp" style="background:linear-gradient(90deg,${m.ramp.join(",")})"></i> ${esc(m.ten)}</span>`
    : `<span><i style="background:${m.mau}"></i>${esc(m.ten)}${ha && ha[j] > 0 ? ` <span class="mu">${vnDT(ha[j])}</span>` : ""}</span>`).join("") + "</div>";
}
function gsVeBang() {
  const K = GS.kq, g0 = gsGop0(K); let h = `<p class="mu sm">${esc(T("Thống kê trong phạm vi theo kỳ (ảnh tổng hợp {g}); TB có trọng số diện tích. Dòng xám: kỳ không dùng (phủ dưới {p} %); dòng đỏ: kỳ bất thường, không tính xu thế.", {g: T((GS_GOP.find(q => q[0] === g0) || [g0, g0])[1]), p: Math.round(K.phuMin * 100)}))}</p>`;
  K.cs.filter(c => !c.an).forEach(c => { const R = K.tk[c.id];
    h += `<p style="margin:6px 0 2px"><b>${esc(gsTen(c))}</b>${c.don ? " (" + esc(c.don) + ")" : ""}${R.dat ? ` <span class="mu">${esc(T("(xu thế tính trên phần đất ổn định)"))}</span>` : ""}</p><table><tr><th>${T("Kỳ")}</th><th class="so">${T("phủ")}</th><th class="so">${T("TB")}</th><th class="so">${T("trung vị")}</th><th class="so">p10</th><th class="so">p90</th><th class="so">${T("độ lệch chuẩn")}</th>` +
      (R.ha ? `<th class="so">${esc(T(c.nguong[2]))}</th>` : "") + "</tr>" +
      K.ky.map((p, k) => { const s = R.st[k], cl = !K.dung[k] ? "gs-loai" : R.bo.includes(k) || (R.haBo || []).includes(k) ? "gs-bt" : "";
        return `<tr class="${cl}"><td>${esc(p.nhan)}</td><td class="so">${Math.round(K.phu[k] * 100)} %</td><td class="so">${gsSo(s.tb)}</td><td class="so">${gsSo(s.tv)}</td><td class="so">${gsSo(s.p10)}</td><td class="so">${gsSo(s.p90)}</td><td class="so">${gsSo(s.std)}</td>` +
        (R.ha ? `<td class="so">${R.haC[k] === R.haC[k] ? vnDT(R.haC[k]) : "–"}</td>` : "") + "</tr>"; }).join("") +
      `<tr><td colspan="${R.ha ? 8 : 7}" class="mu">${esc(gsXuChu(R.sen, R.mk, c.don))}</td></tr></table>`; });
  h += `<p style="margin:6px 0 2px"><b>${T("Ảnh dùng theo kỳ")}</b></p><table><tr><th>${T("Kỳ")}</th><th class="so">${T("cảnh tìm thấy")}</th><th class="so">${T("đã đọc")}</th><th class="so">${T("ngày chụp dùng được")}</th><th class="so">${T("phủ")}</th></tr>` +
    K.ky.map((p, k) => `<tr class="${K.dung[k] ? "" : "gs-loai"}"><td>${esc(p.nhan)}</td><td class="so">${K.st[k].tim}</td><td class="so">${K.st[k].doc}</td><td class="so">${K.st[k].dung}</td><td class="so">${Math.round(K.phu[k] * 100)} %</td></tr>`).join("") + "</table>";
  gs$("gsBang").innerHTML = h;
}
function gsVeTinhKQ() {
  const K = GS.kq, t = K.tinhTk; if (!t) { gs$("gsTinhKQ").innerHTML = `<p class="mu sm">${T("Chưa chọn lớp tham chiếu nào (mục Lớp tham chiếu toàn cầu).")}</p>`; return; }
  const bang = (ten, ds, M) => `<p style="margin:6px 0 2px"><b>${esc(ten)}</b></p><table><tr><th>${T("Lớp")}</th><th class="so">${T("diện tích")}</th></tr>` +
    Object.keys(ds).filter(k => M[k] && ds[k] > 0).sort((a, b) => ds[b] - ds[a]).map(k => `<tr><td><i style="display:inline-block;width:10px;height:10px;background:${M[k][0]};margin-right:4px"></i>${esc(T(M[k][1]))}</td><td class="so">${vnDT(ds[k])}</td></tr>`).join("") + "</table>";
  let h = "";
  if (t.jrcTr) h += bang(T("JRC: chuyển đổi mặt nước 1984–2020"), t.jrcTr, GS_JRC) + `<p class="mu sm">${T("Tần suất nước trung bình {a} %; có nước trên 50 % thời gian: {b}.", {a: gsSo(t.jrcOcc.tb, 1), b: vnDT(t.jrcThuong)})}</p>`;
  if (t.wc) Object.keys(t.wc).forEach(y => { h += bang(`ESA WorldCover ${y}`, t.wc[y], GS_WC); });
  if (t.io) { const ys = Object.keys(t.io).sort(), ks = Object.keys(GS_IO).filter(k => ys.some(y => t.io[y][k] > 0));
    h += `<p style="margin:6px 0 2px"><b>${T("Esri LULC 10 m theo năm")}</b></p><table><tr><th>${T("Lớp")}</th>` + ys.map(y => `<th class="so">${y}</th>`).join("") + "</tr>" +
      ks.map(k => `<tr><td><i style="display:inline-block;width:10px;height:10px;background:${GS_IO[k][0]};margin-right:4px"></i>${esc(T(GS_IO[k][1]))}</td>` + ys.map(y => `<td class="so">${vnDT(t.io[y][k] || 0)}</td>`).join("") + "</tr>").join("") + "</table>"; }
  if (t.ioMT) { const ks = [...new Set(Object.keys(t.ioMT.M).flatMap(k => k.split(">")))].filter(k => GS_IO[k]).sort((a, b) => a - b);
    h += `<p style="margin:6px 0 2px"><b>${T("Ma trận chuyển đổi Esri LULC {a} → {b}", {a: t.ioMT.a, b: t.ioMT.b})}</b></p><table><tr><th>${t.ioMT.a} \\ ${t.ioMT.b}</th>` + ks.map(k => `<th class="so">${esc(T(GS_IO[k][1]))}</th>`).join("") + "</tr>" +
      ks.map(a => `<tr><td>${esc(T(GS_IO[a][1]))}</td>` + ks.map(b => { const v = t.ioMT.M[a + ">" + b] || 0; return `<td class="so"${a === b ? ' style="background:#f2f4f7"' : ""}>${v > 0 ? vnDT(v) : ""}</td>`; }).join("") + "</tr>").join("") + "</table>"; }
  if (t.dem) h += `<p style="margin:6px 0 2px"><b>${T("Độ cao (Copernicus DEM GLO-30, EGM2008)")}</b></p><p class="sm">${T("trung vị {a} m; p10 {b} m; p90 {c} m; thấp nhất {d} m; cao nhất {e} m", {a: gsSo(t.dem.tv, 1), b: gsSo(t.dem.p10, 1), c: gsSo(t.dem.p90, 1), d: gsSo(t.dem.min, 1), e: gsSo(t.dem.max, 1)})}</p>`;
  if (t.chay) h += `<p style="margin:6px 0 2px"><b>${T("Vùng cháy MODIS MCD64A1 theo năm")}</b></p><table><tr><th>${T("Năm")}</th><th class="so">${T("diện tích")}</th></tr>` + Object.keys(t.chay).map(y => `<tr><td>${y}</td><td class="so">${vnDT(t.chay[y])}</td></tr>`).join("") + "</table>";
  if (K.tinhLoi) h += `<p class="mu sm">${esc(K.tinhLoi)}</p>`;
  gs$("gsTinhKQ").innerHTML = h;
}
function gsCanvasV(K, cid, v) {                        // một mảng giá trị của chỉ số -> canvas (cùng thang màu với bản đồ theo kỳ)
  const R = K.tk[cid], c = K.cs.find(q => q.id === cid), g = K.g, cv = document.createElement("canvas"); cv.width = g.w; cv.height = g.h; const ctx = cv.getContext && cv.getContext("2d"); if (!ctx || !R) return null;
  const img = ctx.createImageData(g.w, g.h), d = img.data, lut = gsLut(c.mau || "viridis"), lo = R.kh[0], hi = R.kh[1];
  for (let i = 0; i < K.N; i++) { const x = v[i]; if (x !== x || (K.vung && !K.vung[i])) continue; const t = Math.max(0, Math.min(255, Math.round((x - lo) / (hi - lo) * 255))); d[i * 4] = lut[t * 3]; d[i * 4 + 1] = lut[t * 3 + 1]; d[i * 4 + 2] = lut[t * 3 + 2]; d[i * 4 + 3] = 255; }
  ctx.putImageData(img, 0, 0); return cv;
}
function gsAnhNhom(K, cid, gp, kieu) {                  // ảnh trung vị theo năm ("nam") hoặc theo tháng/quý qua các năm ("mua") từ các kỳ dùng được -> [{nhan, v}]
  const A = K.anh[cid][gp] || K.anh[cid][gsGop0(K)], R = K.tk[cid], ok = k => K.dung[k] && !(R && R.bo && R.bo.includes(k)), nh = {};
  K.ky.forEach((p, k) => { if (!ok(k)) return; const key = kieu === "mua" ? K.mua[k] : p.y; (nh[key] = nh[key] || []).push(k); });
  return Object.keys(nh).map(Number).sort((a, b) => a - b).map(key => ({nhan: kieu === "mua" ? gsThangTen(K, [key]) : String(key), v: gsTVdiem(A, nh[key], K.N, K.vung), n: nh[key].length}));
}
async function gsAnhNhomA(K, cid, gp, kieu) {           // như gsAnhNhom, tính từng khúc (báo cáo lớn)
  const A = K.anh[cid][gp] || K.anh[cid][gsGop0(K)], R = K.tk[cid], ok = k => K.dung[k] && !(R && R.bo && R.bo.includes(k)), nh = {}, out = [];
  K.ky.forEach((p, k) => { if (!ok(k)) return; const key = kieu === "mua" ? K.mua[k] : p.y; (nh[key] = nh[key] || []).push(k); });
  for (const key of Object.keys(nh).map(Number).sort((a, b) => a - b)) out.push({nhan: kieu === "mua" ? gsThangTen(K, [key]) : String(key), v: await gsTVdiemAsync(A, nh[key], K.N, K.vung), n: nh[key].length});
  return out;
}
function gsGhepCanvas(K, cid, gp, o) {                  // ảnh ghép các kỳ (hoặc o.mang: [{nhan, v}]) của một chỉ số: nhãn, chú giải, thước
  o = o || {}; const ds = o.mang || K.ky.map((p, k) => ({nhan: p.nhan, md: `${cid}|${gp}|${k}`})), n = ds.length;
  const cot = o.cot || Math.min(n, n > 9 ? 5 : n > 4 ? 4 : n), hang = Math.ceil(n / cot), g = K.g, ar = g.w / g.h;
  const tw = o.tw || 180, th = Math.round(tw / ar), lh = 16, pad = 6, legH = 34, W = cot * (tw + pad) + pad, H = hang * (th + lh + pad) + pad + legH;
  const c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext && c.getContext("2d"); if (!x) return null;
  x.fillStyle = "#fff"; x.fillRect(0, 0, W, H); x.font = "11px sans-serif"; x.textAlign = "center"; x.fillStyle = "#1d2939";
  for (let k = 0; k < n; k++) { const cc = k % cot, r = (k / cot) | 0, X0 = pad + cc * (tw + pad), Y0 = pad + r * (th + lh + pad);
    x.fillStyle = "#1d2939"; x.fillText(ds[k].nhan, X0 + tw / 2, Y0 + 11); const cv = ds[k].v ? gsCanvasV(K, cid, ds[k].v) : gsCanvas(K, ds[k].md); if (cv) { x.imageSmoothingEnabled = false; x.drawImage(cv, X0, Y0 + lh, tw, th); }
    x.strokeStyle = "#98a2b3"; x.strokeRect(X0 + 0.5, Y0 + lh + 0.5, tw - 1, th - 1); }
  const m = gsMuc(K, `${cid}|${gp}|0`)[0]; if (m && m.ramp) { const Y = H - legH + 6, L0 = pad, Wl = Math.min(260, W - 2 * pad);
    for (let j = 0; j < Wl; j++) { const c = hqMauDoc(j / Math.max(1, Wl - 1), 0, 1, m.ramp); x.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`; x.fillRect(L0 + j, Y, 1.5, 10); } x.strokeStyle = "#667085"; x.strokeRect(L0 + 0.5, Y + 0.5, Wl - 1, 9);
    x.fillStyle = "#1d2939"; x.textAlign = "left"; x.fillText(m.ten, L0, Y + 24); }
  const km = g.w * K.res / 1000, nice = [0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500].find(v => v >= km / 4) || km / 4, wpx = nice / km * tw;   // thước tỉ lệ (theo ô)
  x.fillStyle = "#1d2939"; x.fillRect(W - pad - wpx, H - legH + 10, wpx, 3); x.textAlign = "right"; x.fillText(`${nice} km`, W - pad, H - legH + 28);
  return c;
}
function gsGhepXem() {
  const K = GS.kq; if (!K) return; const md = gs$("gsXemMd").value, L0 = gsLop(K, md); const e = gs$("gsGhep");
  if (L0.loai !== "ky") { e.innerHTML = `<p class="mu sm">${T("Chọn một chỉ số và một kỳ (bản đồ theo kỳ) để ghép các kỳ.")}</p>`; return; }
  const c = gsGhepCanvas(K, L0.cs, L0.gop, {tw: 150}); e.innerHTML = ""; if (c) e.appendChild(c);
}

/* ---------------- xuất ---------------- */
function gsTenTep(K, them) { return ("giam_sat_" + [K.ten || "", K.ng, K.ky[0].k, K.ky[K.ky.length - 1].k, them || "", stamp()].map(tenTep313).filter(Boolean).join("_")).slice(0, 150); }
function gsCSV() {                                      // bản 3.21.3: mọi nguồn trong một tệp, cột nguon
  const K0 = GS.kq; if (!K0) return; const Ks = GS.kqs && GS.kqs.length > 1 ? [K0].concat(GS.kqs.filter(q => q !== K0)) : [K0], rows = [];
  Ks.forEach(K => { const r0 = rows.length; gsCSVK(K, rows); for (let i = r0; i < rows.length; i++) rows[i] = Object.assign({nguon: K.ng}, rows[i]); });
  if (GS.so && Ks.length > 1) GS.so.muc.forEach(m => m.ds.forEach(d => rows.push({nguon: d.ng, bang: "doi_chieu", chi_so: m.key, ten: gsSoTen(m), sen_moi_nam: d.sen, mk_p: d.p, danh_gia: d.muc, thong_nhat: m.dong, r_theo_nam: m.r === m.r ? +m.r.toFixed(3) : ""})));
  download(gsTenTep(K0, Ks.length > 1 ? "nhieu_nguon" : "") + ".csv", CORE.toCSV(rows, Ks.length > 1 ? GS_CSV_COT : GS_CSV_COT.filter(k => k !== "nguon" && k !== "danh_gia" && k !== "thong_nhat" && k !== "r_theo_nam")), "text/csv");   // một nguồn: giữ cột như bản trước
}
function gsCSVK(K, rows) {
  const g0 = gsGop0(K);
  K.cs.filter(c => !c.an).forEach(c => { const R = K.tk[c.id];
    K.ky.forEach((p, k) => { const s = R.st[k]; rows.push({bang: "chi_so", chi_so: c.id, ten: gsTen(c), ky: p.k, nam_giua: +p.x.toFixed(3), phep: g0, phu_du_lieu: +K.phu[k].toFixed(3), dung: K.dung[k] ? 1 : 0, bat_thuong: R.bo.includes(k) ? 1 : 0,
      tb: s.tb, trung_vi: s.tv, p10: s.p10, p90: s.p90, do_lech: s.std, ha_co_du_lieu: +s.ha.toFixed(3), tv_dat_on_dinh: R.dat ? R.stP[k].tv : "",
      nguong: c.nguong ? c.nguong[2] : "", ha_nguong: R.ha && R.haC[k] === R.haC[k] ? +R.haC[k].toFixed(3) : ""}); });
    rows.push({bang: "xu_the", chi_so: c.id, ten: gsTen(c), sen_moi_nam: R.sen.b, mk_p: R.mk.p, mk_tau: R.mk.tau, sen_ha_moi_nam: R.haSen ? R.haSen.b : "", mk_p_ha: R.haMk ? R.haMk.p : "",
      ha_giam_y_nghia: R.xuHa ? +R.xuHa[1].toFixed(3) : "", ha_tang_y_nghia: R.xuHa ? +R.xuHa[2].toFixed(3) : ""}); });
  if (K.nuoc) { K.ky.forEach((p, k) => rows.push({bang: "mat_nuoc", ky: p.k, nam_giua: +p.x.toFixed(3), phu_du_lieu: +K.phu[k].toFixed(3), dung: K.dung[k] ? 1 : 0, bat_thuong: K.nuoc.bo.includes(k) ? 1 : 0,
      ha_nuoc: K.nuoc.haC[k] === K.nuoc.haC[k] ? +K.nuoc.haC[k].toFixed(3) : "", ha_nuoc_tho: +K.nuoc.haTho[k].toFixed(3)}));
    rows.push({bang: "chuyen_nuoc", ha_nuoc_giu: +K.nuoc.cdHa[1].toFixed(3), ha_nuoc_thanh_dat: +K.nuoc.cdHa[2].toFixed(3), ha_dat_thanh_nuoc: +K.nuoc.cdHa[3].toFixed(3), sen_ha_moi_nam: K.nuoc.sen.b, mk_p: K.nuoc.mk.p}); }
  if (K.tinhTk && !K.tinhTu) { const t = K.tinhTk;
    if (t.jrcTr) Object.keys(t.jrcTr).forEach(k => rows.push({bang: "jrc_chuyen_doi", lop: k, ten_lop: GS_JRC[k] ? T(GS_JRC[k][1]) : k, ha: +t.jrcTr[k].toFixed(3)}));
    if (t.wc) Object.keys(t.wc).forEach(y => Object.keys(t.wc[y]).forEach(k => rows.push({bang: "worldcover", ky: y, lop: k, ten_lop: GS_WC[k] ? T(GS_WC[k][1]) : k, ha: +t.wc[y][k].toFixed(3)})));
    if (t.io) Object.keys(t.io).forEach(y => Object.keys(t.io[y]).forEach(k => rows.push({bang: "esri_lulc", ky: y, lop: k, ten_lop: GS_IO[k] ? T(GS_IO[k][1]) : k, ha: +t.io[y][k].toFixed(3)})));
    if (t.chay) Object.keys(t.chay).forEach(y => rows.push({bang: "vung_chay", ky: y, ha: +t.chay[y].toFixed(3)})); }
  K.ky.forEach((p, k) => rows.push({bang: "anh", ky: p.k, canh_tim_thay: K.st[k].tim, canh_doc: K.st[k].doc, ngay_dung: K.st[k].dung, ngay: K.st[k].ds.map(s => s.ngay).join(" ")}));
}
const GS_CSV_COT = ["nguon", "bang", "chi_so", "ten", "ky", "nam_giua", "phep", "phu_du_lieu", "dung", "bat_thuong", "tb", "trung_vi", "p10", "p90", "do_lech", "ha_co_du_lieu", "tv_dat_on_dinh", "nguong", "ha_nguong", "sen_moi_nam", "mk_p", "mk_tau",
    "sen_ha_moi_nam", "mk_p_ha", "ha_giam_y_nghia", "ha_tang_y_nghia", "ha_nuoc", "ha_nuoc_tho", "ha_nuoc_giu", "ha_nuoc_thanh_dat", "ha_dat_thanh_nuoc", "lop", "ten_lop", "ha", "canh_tim_thay", "canh_doc", "ngay_dung", "ngay", "danh_gia", "thong_nhat", "r_theo_nam"];
function gsTif() {
  const K = GS.kq; if (!K) return; const md = GS.xem || "", L0 = gsLop(K, md);
  if (L0.loai === "ky") { const A = K.anh[L0.cs][L0.gop]; v28TifSo(gsTenTep(K, `${L0.cs}_${L0.gop}_moi_ky`), K.g, A.map(a => Float32Array.from(a)), null); return; }
  if ((L0.loai === "xu" || L0.loai === "xup") && K.tk[L0.cs].xu) { const R = K.tk[L0.cs].xu; v28TifSo(gsTenTep(K, `${L0.cs}_xu_the_sen_p`), K.g, [R.b, R.p], null); return; }
  if (L0.loai === "hieu") { v28TifSo(gsTenTep(K, `${L0.cs}_hieu`), K.g, [K.tk[L0.cs].hieu], null); return; }
  if (L0.loai === "nuoc_ts") { v28TifSo(gsTenTep(K, "tan_suat_nuoc"), K.g, [K.nuoc.ts], null); return; }
  if (L0.loai === "nuoc_cd") { v28TifLop(gsTenTep(K, "chuyen_nuoc"), K.g, K.nuoc.cd, null, [1, 2, 3, 4].map(k => ({ma: k, ten: T(GS_CD[k][1]), mau: GS_CD[k][0]}))); return; }
  if (L0.loai === "tinh" && K.tinh) { const T_ = K.tinh, lop = (v, M) => { const ma = new Uint8Array(K.N); for (let i = 0; i < K.N; i++) if (v[i] === v[i] && M[v[i]]) ma[i] = v[i];
      v28TifLop(gsTenTep(K, L0.k + (L0.y || "")), K.g, ma, null, Object.keys(M).filter(k => M[k]).map(k => ({ma: +k, ten: T(M[k][1]), mau: M[k][0]}))); };
    if (L0.k === "jrctr") lop(T_.jrc.tr, GS_JRC); else if (L0.k === "wc") lop(T_.wc[L0.y], GS_WC); else if (L0.k === "io") lop(T_.io[L0.y], GS_IO);
    else if (L0.k === "jrcocc") v28TifSo(gsTenTep(K, "jrc_tan_suat"), K.g, [T_.jrc.occ], null); else if (L0.k === "dem") v28TifSo(gsTenTep(K, "dem"), K.g, [T_.dem], null);
    else if (L0.k === "chay") v28TifSo(gsTenTep(K, "chay_" + L0.y), K.g, [Float32Array.from(T_.chay[L0.y], v => (v ? 1 : NaN))], null); }
}
function gsGeoNuoc() {                                  // ranh giới mặt nước từng kỳ (đa giác) để đo biến động đường bờ
  const K = GS.kq; if (!K || !K.nuoc) { msg(T("chưa có mặt nước: chọn MNDWI, NDWI hoặc VV (radar)"), "wa", 3500); return; } const fs = [];
  K.nuoc.M.forEach((m, k) => { const b = new Uint8Array(K.N); for (let i = 0; i < K.N; i++) if (m[i] === 1) b[i] = 1;
    CORE.vectorize(b, K.g, 1).forEach(pg => fs.push({type: "Feature", geometry: {type: "Polygon", coordinates: pg}, properties: {ky: K.ky[k].k, nam_giua: +K.ky[k].x.toFixed(3), dien_tich_ha: +(CORE.geodesicArea([pg]) / 1e4).toFixed(4)}})); });
  download(gsTenTep(K, "mat_nuoc") + ".geojson", JSON.stringify({type: "FeatureCollection", features: fs}), "application/geo+json");
}

/* ---------------- nối vào phần còn lại ---------------- */
const _xbDS321 = xbDS;
function gsXbMuc(K, k, hien) {                          // một kết quả giám sát -> mục trong Xuất bản đồ, Xếp tầng, Báo cáo
  const md = gsMdDS(K).map(q => [q[0], q[1]]); if (!md.length) return null;
  const c0 = K.cs.find(c => !c.an), d0 = c0 && `${c0.id}|${gsGop0(K)}|${K.ky.length - 1}`;
  const m0 = hien && GS.xem && md.some(q => q[0] === GS.xem) ? GS.xem : d0 && md.some(q => q[0] === d0) ? d0 : md.filter(q => /\|\d+$/.test(q[0])).slice(-1).concat(md)[0][0];
  return {k, nhom: "ket_qua", ten: T("Giám sát {ng} {a}–{b}", {ng: T(GS_NG[K.ng].ten).split(" (")[0], a: K.ky[0].nhan, b: K.ky[K.ky.length - 1].nhan}), md, md0: m0,
    man: () => !!(hien && GS.kq === K && GS.hien && map.hasLayer(GS.hien)), op0: () => GS.o.op, bb: K.g.bb,
    ve: s => ({anh: gsCanvas(K, s.md || m0), bb: K.g.bb}),
    cg: s => { const m = s.md || m0, lab = (md.find(q => q[0] === m) || [m, m])[1], gr = {k, tieuDe: lab, muc: gsMuc(K, m)}, dem = gsDem(K, m); if (dem) gr.dem = dem; return gr; },
    kyMd: s => { const m = String(s.md || m0), p = m.split("|"); if (p[0] === "tinh") return md.filter(q => q[0].startsWith(`tinh|${p[1]}|`) && q[0].split("|")[2]);
      if (!/^\d+$/.test(p[2] || "")) return []; return md.filter(q => q[0].startsWith(`${p[0]}|${p[1]}|`) && /^\d+$/.test(q[0].split("|")[2])); }};
}
xbDS = function () {                                    // kết quả giám sát trong Xuất bản đồ, Xếp tầng, Báo cáo; bản 3.21.3: mỗi nguồn một mục (gs: nguồn đang xem; gs_<nguồn>: các nguồn khác)
  const ds = _xbDS321.apply(this, arguments), K = GS.kq; if (!K || !K.ky.length) return ds;
  const m = gsXbMuc(K, "gs", true); if (m) ds.push(m);
  (GS.kqs || []).filter(q => q !== K && q.ky.length).forEach(q => { const m2 = gsXbMuc(q, "gs_" + q.ng, false); if (m2) ds.push(m2); });
  return ds;
};
document.addEventListener("vgop31", () => { if (!gs$("gsP").hidden) gsVeVung(); });
document.addEventListener("xa27", () => { if (!gs$("gsP").hidden) gsVeVung(); });
const _setLang321 = setLang;
setLang = function (l) { _setLang321(l); gsChu(); if (!gs$("gsP").hidden) { gsVeVung(); gsHien(); } if (GS.kq) gsVeHet(); if (gs$("dlgBCT")) bcTqChu(); if (gs$("vnHC") && !gs$("vnHC").hidden) hcVe(""); };

/* ---------------- Xuất bản đồ: xuất hàng loạt theo kỳ, chế độ của lớp kết quả (Hồi quy, Giám sát...) ---------------- */
function xbKyMdMac(d, s) {                              // md cùng tiền tố (trước "|" cuối) với lựa chọn hiện tại
  const m = String(s.md || d.md0 || ""), i = m.lastIndexOf("|"); if (i < 0) return [];
  const tien = m.slice(0, i + 1); return d.md.filter(q => String(q[0]).startsWith(tien) && String(q[0]).slice(tien.length) !== "");
}
function xbNhanKy(t) { const p = String(t).split(" · "); return p[p.length - 1]; }
const _xbLoatND321 = xbLoatND;
xbLoatND = function () {
  const L = _xbLoatND321.apply(this, arguments); if (L) return L;
  if (!XB.lop || !XB.nd || XB.nd === "man") return null;
  const d = xbDS().find(q => q.k === XB.nd), s = XB.lop.find(q => q.k === XB.nd); if (!d || !s || !Array.isArray(d.md)) return null;
  const ds = d.kyMd ? d.kyMd(s) : xbKyMdMac(d, s); if (!ds || ds.length < 2) return null;
  return {d, s, nam: ds.map((_, i) => i + 1), doiS: y => ({md: ds[y - 1][0]}), nhan: y => xbNhanKy(ds[y - 1][1])};
};
const _xbLoatVe321 = xbLoatVe;
xbLoatVe = function () { _xbLoatVe321.apply(this, arguments); const L = xbLoatND(), w = xb$("xbLoatW"); if (!w || !L) return;
  const t = w.querySelector('[data-t="nn"]'); if (t) t.textContent = L.doiS ? T("Nhiều kỳ") : T("Nhiều năm");
  const s = xb$("xbLoat"); if (s && L.doiS) [...s.options].forEach(o => { o.textContent = {mot: T("một kỳ (chọn ở danh sách lớp)"), tep: T("từng kỳ một tệp (gói ZIP kèm bảng diện tích)"), ghep: T("ghép các kỳ trong một ảnh (chung chú giải)")}[o.value] || o.textContent; }); };

/* ---------------- Vùng nghiên cứu: thêm "Giám sát" vào các nút Dùng vùng này cho ---------------- */
const _vnVeCT321 = vnVeCT;
vnVeCT = async function () { const r = _vnVeCT321.apply(this, arguments); const e = gs$("vnDung");
  if (e && !e.querySelector('[data-dung="gs"]')) { e.insertAdjacentHTML("afterbegin", `<button type="button" data-dung="gs" class="on">${esc(T("Giám sát toàn diện"))}</button>`); }
  return r; };
const _vnDatPV321 = vnDatPV;
vnDatPV = function (id) { const da = _vnDatPV321.apply(this, arguments); if (ST.vgop && ST.vgop[id]) { GS.o.vung = "gop:" + id; gsLuu(); da.push("gs"); try { if (!gs$("gsP").hidden) { gsVeVung(); gsHien(); } } catch (e) { /* bảng chưa có */ } } return da; };
const _vnDung321 = vnDung;
vnDung = async function (cong) { if (cong !== "gs") return _vnDung321.apply(this, arguments); const g = vnG(); if (!g) return; GS.o.vung = "gop:" + g.id; gsLuu(); await gsMo(true); };

/* =============================== BÁO CÁO TỔNG HỢP =============================== */
/* Một báo cáo thống nhất cho mọi kết quả đang có trong phiên: vùng nghiên cứu, giám sát toàn diện (mặt nước, từng chỉ số: ảnh ghép các kỳ,
   chuỗi, bảng, xu thế), đối chiếu dữ liệu toàn cầu, hồi quy chỉ số, phân loại, phát hiện thay đổi, thống kê lớp phủ; dữ liệu và phương
   pháp; phụ lục. Tuỳ chọn mục, bản đồ in kèm khung, lưới toạ độ, chú giải cho từng chỉ số × kỳ, GeoTIFF, CSV trong một gói ZIP. */
var BCT = Object.assign({tieu: "", tacGia: "", muc: {tq: true, gs: true, tinh: true, hq: true, khac: true, pl: true}, anhIn: false, dpi: 150, tif: true, csv: true}, ls("laymau_hp_bct_v1") || {});
function bcTqLuu() { ls("laymau_hp_bct_v1", BCT); }
async function bcXbAnh(k, md, o) {                      // một bản đồ in qua Xuất bản đồ (không đổi lựa chọn đang có của hộp thoại)
  const luu = {lop: XB.lop, nd: XB.nd, pham: XB.pham, bo: XB.bo};
  try {
    XB.lop = null; XB.bo = {}; xbDatND(k); const s = XB.lop.find(q => q.k === k); if (!s) return null; if (md) s.md = md; s.on = true;
    const by = {}; xbDS().forEach(d => { by[d.k] = d; });
    XB.lop.forEach(q => { if (by[q.k] && (by[q.k].nhom === "nen" || by[q.k].nhom === "du_lieu")) q.on = !!(o.nen && by[q.k].nhom === "nen" && q.k === "base"); });
    XB.pham = "kq";
    const oo = Object.assign({}, XB_MAC, {w: 17, h: o.h || 12, dpi: o.dpi || 150, chu: 7.5, cgv: "phai", cgSo: o.cgSo || "khong", luoi: "dms", tieuDe: o.tieuDe || "", phuDe: o.phuDe || "", pham: "kq", cat: false, dd: o.dd || "png"});
    oo.nguon = xbNguonMac(oo);
    return await xbVe(oo);
  } finally { Object.assign(XB, luu); }
}
function bcTqMo() {
  let d = gs$("dlgBCT");
  if (!d) {
    document.body.insertAdjacentHTML("beforeend", `<dialog id="dlgBCT" data-noi18n><h3 data-t="tieu" style="margin:0 0 6px"></h3><div class="mu sm" data-t="gt"></div>
      <div class="vg-o"><span data-t="td"></span><input id="bctTieu" type="text"><span data-t="tg"></span><input id="bctTG" type="text"></div>
      <div id="bctMuc" style="margin:6px 0"></div>
      <div class="row"><span data-t="ct"></span><select id="bctCT"></select></div>
      <div class="row"><label><input type="checkbox" id="bctIn"> <span data-t="in"></span></label><select id="bctDpi"><option value="150">150 dpi</option><option value="300">300 dpi</option></select></div>
      <div class="row"><label><input type="checkbox" id="bctTif"> GeoTIFF</label><label><input type="checkbox" id="bctCSV"> CSV</label></div>
      <div class="row"><label><input type="checkbox" id="bctTach"> <span data-t="tach"></span></label></div>
      <div class="mu sm" id="bctUoc"></div>
      <div class="mu sm" id="bctTT"></div><div id="bctTien" hidden><i></i></div>
      <div class="row" style="justify-content:flex-end"><button type="button" id="bctDung" hidden></button><button type="button" id="bctHTML" class="on"></button><button type="button" id="bctZIP"></button><button type="button" id="bctDong"></button></div></dialog>`);
    d = gs$("dlgBCT");
    const st = document.createElement("style"); st.textContent = "#dlgBCT{max-width:560px;width:calc(100% - 32px)}#dlgBCT input[type=text]{width:100%;box-sizing:border-box}#dlgBCT input[type=checkbox]{min-height:0;margin:0 4px 0 0;vertical-align:middle}#bctMuc label{display:block;margin:2px 0}#bctMuc .mu{margin-left:22px;font-size:11px}#bctTien{height:4px;background:#dfe5ec;border-radius:2px;overflow:hidden;margin:4px 0}#bctTien i{display:block;height:100%;width:0;background:#7c3aed;transition:width .2s}";
    document.head.appendChild(st);
    gs$("bctDong").onclick = () => d.close();
    gs$("bctHTML").onclick = () => bcTqChay(false); gs$("bctZIP").onclick = () => bcTqChay(true);
    gs$("bctDung").onclick = () => { if (BCX.chay) { BCX.tok++; BCX.chay = false; bcTqNut(); bcTien(null); bcTqTT(T("đã dừng tạo báo cáo")); } };
    d.addEventListener("change", bcTqDoc);
  }
  bcTqChu(); bcTqNut(); if (!d.open) (d.showModal ? d.showModal() : d.show());
}
function bcTqCo() { return {gs: !!GS.kq, hq: typeof HQ !== "undefined" && !!HQ.kq, pl: typeof PL !== "undefined" && !!PL.kq, cd: typeof CD !== "undefined" && !!CD.kq, tk: typeof TK !== "undefined" && !!(TK && TK.kq)}; }
function bcTqChu() {
  const d = gs$("dlgBCT"); if (!d) return; const t = (k, s) => d.querySelectorAll(`[data-t="${k}"]`).forEach(e => { e.textContent = s; });
  t("tieu", T("Báo cáo tổng hợp")); t("gt", T("Gom mọi kết quả đang có thành một báo cáo HTML tự chứa (in ra PDF được): bản đồ, biểu đồ, bảng số liệu, nhận định; gói ZIP kèm bản đồ in, GeoTIFF, CSV."));
  t("td", T("Tiêu đề")); t("tg", T("Tác giả, đơn vị")); t("ct", T("Phần chi tiết từng chỉ số:"));
  gs$("bctCT").innerHTML = [["ro", T("chỉ chỉ số có thay đổi (gọn)")], ["tat", T("mọi chỉ số")]].map(([v, x]) => `<option value="${v}">${esc(x)}</option>`).join(""); gs$("bctCT").value = BCT.chiTiet || "ro"; t("in", T("Kèm bản đồ in (khung, lưới toạ độ, chú giải) cho từng chỉ số × kỳ trong gói ZIP (chậm)"));
  const co = bcTqCo(), K = GS.kq;
  const mT = K ? T("Báo cáo giám sát {v}", {v: K.ten || ""}) : T("Báo cáo kết quả phân tích"), mG = (typeof GT_MAC === "object" && GT_MAC.tac_gia) ? (GT_MAC.tac_gia[LANG] || GT_MAC.tac_gia.vi || "") : "";
  gs$("bctTieu").value = BCT.tieu || mT; gs$("bctTieu").dataset.mac = mT; gs$("bctTG").value = BCT.tacGia || mG; gs$("bctTG").dataset.mac = mG;   // chưa sửa: theo ngôn ngữ, kết quả đang có
  const muc = [["tq", T("Vùng nghiên cứu: vị trí, diện tích, bản đồ tổng quan"), true], ["gs", T("Giám sát toàn diện: mặt nước, từng chỉ số (ảnh ghép các kỳ, chuỗi, bảng, xu thế)"), co.gs],
    ["tinh", T("Đối chiếu bộ dữ liệu toàn cầu (JRC, WorldCover, Esri LULC, DEM, vùng cháy)"), co.gs && !!(K && K.tinhTk)], ["hq", T("Hồi quy chỉ số theo ảnh đa thời gian: bản đồ mọi kỳ, bảng, biểu đồ"), co.hq],
    ["khac", T("Phân loại, phát hiện thay đổi, thống kê lớp phủ (nếu có)"), co.pl || co.cd || co.tk], ["pl", T("Dữ liệu, phương pháp và phụ lục (ảnh dùng, thông số, giấy phép dữ liệu)"), true]];
  gs$("bctMuc").innerHTML = muc.map(([k, s, ok]) => `<label${ok ? "" : ' class="mu"'}><input type="checkbox" data-muc="${k}"${BCT.muc[k] !== false && ok ? " checked" : ""}${ok ? "" : " disabled"}> ${esc(s)}</label>`).join("") +
    (K ? `<div class="mu">${esc(T("Chỉ số đưa vào báo cáo:"))} ` + K.cs.filter(c => !c.an).map(c => `<label style="display:inline-block;margin-right:8px"><input type="checkbox" data-bccs="${esc(c.id)}"${(BCT.boCs || []).includes(c.id) ? "" : " checked"}> ${esc(gsTen(c))}</label>`).join("") + "</div>" : "");
  gs$("bctIn").checked = !!BCT.anhIn; gs$("bctDpi").value = String(BCT.dpi || 150); gs$("bctTif").checked = BCT.tif !== false; gs$("bctCSV").checked = BCT.csv !== false;
  gs$("bctHTML").textContent = T("Tạo báo cáo HTML"); gs$("bctZIP").textContent = T("Tạo gói ZIP (báo cáo + bản đồ + số liệu)"); gs$("bctDong").textContent = T("Đóng");
  gs$("bctDung").textContent = "■ " + T("Dừng"); t("tach", T("Trong gói ZIP, ảnh tách thành tệp riêng (thư mục hinh/): HTML nhẹ, mở nhanh")); gs$("bctTach").checked = BCT.tachAnh !== false; bcUocHien();
}
function bcTqDoc() {
  const ti = gs$("bctTieu"), tg = gs$("bctTG"); BCT.tieu = ti.value.trim() === (ti.dataset.mac || "").trim() ? "" : ti.value.trim(); BCT.tacGia = tg.value.trim() === (tg.dataset.mac || "").trim() ? "" : tg.value.trim(); BCT.anhIn = gs$("bctIn").checked; BCT.dpi = +gs$("bctDpi").value || 150;
  BCT.tif = gs$("bctTif").checked; BCT.csv = gs$("bctCSV").checked; BCT.chiTiet = gs$("bctCT").value || "ro"; BCT.tachAnh = gs$("bctTach").checked;
  gs$("bctMuc").querySelectorAll("[data-muc]").forEach(i => { if (!i.disabled) BCT.muc[i.dataset.muc] = i.checked; });
  BCT.boCs = [...gs$("bctMuc").querySelectorAll("[data-bccs]")].filter(i => !i.checked).map(i => i.dataset.bccs); bcTqLuu(); bcUocHien();
}
function bcTqTT(s) { const e = gs$("bctTT"); if (e) e.textContent = s || ""; }
/* bản 3.21.3: báo cáo lớn không làm đơ trình duyệt
   - ảnh mã hoá bằng canvas.toBlob (bất đồng bộ), giữ dạng Blob nén; HTML lắp từ các phần (không nối một chuỗi khổng lồ);
   - gói ZIP: ảnh tách thành tệp riêng trong hinh/ (HTML nhẹ, mở nhanh) hoặc nhúng; ZIP dựng bằng XH.zipAsync (CRC từng khúc, Blob ghép);
   - mọi bước dài nhường luồng; nút Dừng huỷ giữa chừng; thanh tiến độ; ước tính dung lượng trước khi tạo. */
var BCX = {tok: 0, chay: false};
function bcDung(tok) { if (tok !== BCX.tok) throw Object.assign(new Error("dừng"), {dung: true}); }
function bcMB(b) { return b >= 1e9 ? (b / 1e9).toFixed(2) + " GB" : b >= 1e6 ? (b / 1e6).toFixed(1) + " MB" : Math.max(1, Math.round(b / 1e3)) + " kB"; }
function bcTien(f) { const e = gs$("bctTien"); if (e) { e.hidden = f == null; e.firstChild.style.width = Math.round(100 * Math.max(0, Math.min(1, f || 0))) + "%"; } }
function bcTqNut() { const c = BCX.chay; ["bctHTML", "bctZIP"].forEach(id => { const b = gs$(id); if (b) b.disabled = c; }); const d = gs$("bctDung"); if (d) d.hidden = !c; }
async function bcBlob(c, kieu, q) {                      // canvas -> Blob, không chặn luồng chính khi trình duyệt hỗ trợ toBlob
  if (c.toBlob && !BCX.khongBlob) { try { const b = await new Promise((ok, no) => { const hg = setTimeout(() => { BCX.khongBlob = true; no(new Error("toBlob: hết giờ")); }, 10000);   // trình duyệt không gọi lại: từ đó dùng toDataURL
      try { c.toBlob(x => { clearTimeout(hg); x ? ok(x) : no(new Error("toBlob")); }, kieu, q); } catch (e) { clearTimeout(hg); no(e); } }); if (b && b.size) return b; } catch (e) { /* dùng toDataURL */ } }
  const u = c.toDataURL(kieu, q), s = atob(u.slice(u.indexOf(",") + 1)), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return new Blob([a], {type: kieu});
}
function bcDataURL(b) { return new Promise((ok, no) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.onerror = () => no(fr.error); fr.readAsDataURL(b); }); }
async function bcAnh(ctx, c, max, jpg) {                 // canvas -> chỗ giữ ảnh trong HTML ("\u0000IMGn\u0000"); ảnh lưu dạng Blob
  try { if (!c) return ""; bcDung(ctx.tok); let cv = c; if (max && c.width > max) { cv = document.createElement("canvas"); cv.width = max; cv.height = Math.round(c.height * max / c.width); cv.getContext("2d").drawImage(c, 0, 0, cv.width, cv.height); }
    const kieu = jpg ? "image/jpeg" : "image/png", b = await bcBlob(cv, kieu, 0.85); ctx.anh.push({b, duoi: jpg ? "jpg" : "png"}); ctx.byte += b.size; await gsNghi(); return `\u0000IMG${ctx.anh.length - 1}\u0000`; }
  catch (e) { if (e && e.dung) throw e; return ""; }
}
async function bcGhep(ctx, html, tach) {                 // HTML có chỗ giữ ảnh -> {parts (cho Blob), tep: ảnh tách riêng, byte}
  const d = html.split(/\u0000IMG(\d+)\u0000/), parts = [], tep = []; let byte = 0;
  for (let i = 0; i < d.length; i++) {
    if (i % 2 === 0) { parts.push(d[i]); byte += d[i].length; continue; }
    const k = +d[i], a = ctx.anh[k]; if (!a) continue;
    if (tach) { const ten = `hinh/hinh_${String(k + 1).padStart(3, "0")}.${a.duoi}`; parts.push(ten); tep.push({ten, du: a.b}); byte += ten.length; }
    else { const u = await bcDataURL(a.b); parts.push(u); byte += u.length; }
    bcDung(ctx.tok); await gsNghi();
  }
  return {parts, tep, byte};
}
async function bcTepThem(tep, ten, du) {                 // tệp lớn: tính CRC từng khúc rồi chuyển thành Blob (trình duyệt tự đưa ra đĩa khi cần)
  if (du instanceof Uint8Array && du.length > (1 << 20)) { const crc = await XH.crcAsync(du); tep.push({ten, du: new Blob([du]), crc}); } else tep.push({ten, du});
  await gsNghi();
}
function bcBangTH(K, csDS) {                             // bảng tổng hợp mọi chỉ số bằng lời
  const MUC = {ro: "thay đổi rõ", dau_hieu: "có dấu hiệu", on_dinh: "ổn định", thieu: "thiếu dữ liệu"};
  return `<table><tr><th>${T("Chỉ số")}</th><th>${T("Đo gì")}</th><th>${T("Đầu")}</th><th>${T("Cuối")}</th><th>${T("Mỗi năm")}</th><th>p</th><th>${T("Đánh giá")}</th><th>${T("Ý nghĩa")}</th></tr>` +
    csDS.map(c => { const R = K.tk[c.id], m = gsMucDo(K, R), y = gsY(c); return `<tr><td>${esc(gsTen(c))}</td><td>${esc(y[0])}</td><td class="so">${gsSo(R.dau)}</td><td class="so">${gsSo(R.cuoi)}</td>` +
      `<td class="so">${R.sen.b === R.sen.b ? (R.sen.b > 0 ? "+" : "") + gsSo(R.sen.b) : "–"}</td><td class="so">${esc(gsPchu(R.mk.p))}</td><td>${esc(T(MUC[m.muc]))}</td><td>${m.muc === "ro" || m.muc === "dau_hieu" ? esc(y[m.huong > 0 ? 1 : 2]) : ""}</td></tr>`; }).join("") + "</table>";
}
function bcUoc() {                                       // ước tính dung lượng báo cáo HTML (ảnh nhúng) và gói ZIP, theo byte
  const K = GS.kq; if (!K) return null; const Ks = [K].concat((GS.kqs || []).filter(q => q !== K)), boCs = BCT.boCs || [];
  const csK = Kx => Kx.cs.filter(c => !c.an && !boCs.includes(c.id)), px = K.g.w * K.g.h, nhieu = K.ky.length > 16;
  const anhCS = Math.min(2000 * 1400, Math.max(1, K.ky.length) * 220 * 220 * K.g.h / Math.max(1, K.g.w)) * 0.35 * (nhieu && K.mua ? 2 : 1) + Math.min(1400 * 1400, px) * 0.6;
  let anh = 0.3e6 + csK(K).length * anhCS + (K.nuoc ? 2 * Math.min(1400 * 1400, px) * 0.4 : 0);
  let tif = 0; if (BCT.tif) Ks.forEach(Kx => { const n = Kx.g.w * Kx.g.h; csK(Kx).forEach(c => { tif += n * 4 * (Kx.ky.length + (Kx.tk[c.id].xu ? 2 : 0)); }); if (Kx.nuoc) tif += n * 4; });
  const nIn = BCT.anhIn ? csK(K).length * K.ky.length + csK(K).filter(c => K.tk[c.id].xu).length + (K.nuoc ? 2 : 0) : 0, mIn = (BCT.dpi >= 300 ? 3.2e6 : 0.9e6) * nIn;
  return {html: anh * 1.37 + 0.4e6 * Ks.length, zip: anh + 0.4e6 * Ks.length + tif + mIn, nIn};
}
function bcUocHien() {                                   // dòng ước tính trong hộp thoại, cảnh báo khi lớn
  const e = gs$("bctUoc"); if (!e) return; const U = bcUoc(); if (!U) { e.textContent = ""; return; }
  let t = T("Ước tính: báo cáo HTML ~{a}; gói ZIP ~{b}.", {a: bcMB(U.html), b: bcMB(U.zip)});
  if (U.html > 60e6) t += " " + T("Báo cáo HTML lớn: nên dùng gói ZIP (ảnh tách thành tệp riêng, HTML mở nhanh).");
  if (U.zip > 1.5e9) t += " " + T("Gói rất lớn: bỏ bớt bản đồ in hoặc GeoTIFF, giảm dpi hoặc số chỉ số.");
  e.textContent = t; e.style.color = U.html > 60e6 || U.zip > 1.5e9 ? "#b54708" : "";
}
function bcTqAnh(c, max, jpg) { try { if (!c) return ""; let cv = c; if (max && c.width > max) { cv = document.createElement("canvas"); cv.width = max; cv.height = Math.round(c.height * max / c.width); cv.getContext("2d").drawImage(c, 0, 0, cv.width, cv.height); }
  return jpg ? cv.toDataURL("image/jpeg", 0.85) : cv.toDataURL("image/png"); } catch (e) { return ""; } }   // bản 3.21.2: ảnh liên tục lưu JPEG (báo cáo nhẹ hơn nhiều lần)
async function bcTqChay(zip) {                          // bản 3.21.3: bất đồng bộ (ảnh mã hoá bằng toBlob, nhường luồng, Blob từng phần, ZIP từng khúc), dừng được
  if (!gs$("dlgBCT")) bcTqMo(); if (BCX.chay) return null; bcTqDoc();
  const tok = ++BCX.tok, ctx = {tok, anh: [], byte: 0}, tep = [], co = bcTqCo(), K = GS.kq, Kp = (GS.kqs || []).filter(q => q !== K), nguonDL = new Set(), hinh = {n: 0}, bang = {n: 0};
  const tachAnh = !!zip && BCT.tachAnh !== false; BCX.chay = true; bcTqNut(); bcTien(0);
  const H = s => `<h2 id="m${++hinh.muc || (hinh.muc = 1)}">${esc(s)}</h2>`, fig = (src, cap, cls) => src ? `<figure><img class="${cls || "bd2"}" src="${src}" alt=""><figcaption>${esc(T("Hình {n}.", {n: ++hinh.n}))} ${esc(cap)}</figcaption></figure>` : "";
  const tab = (cap, html) => `<div class="tbl"><div class="cap">${esc(T("Bảng {n}.", {n: ++bang.n}))} ${esc(cap)}</div>${html}</div>`;
  const svg = (s, cap) => s ? `<figure>${s}<figcaption>${esc(T("Hình {n}.", {n: ++hinh.n}))} ${esc(cap)}</figcaption></figure>` : "";
  const muc = [], toc = [], them = (ten, html) => { if (!html) return; muc.push({ten, html}); };
  try {
    bcTqTT(T("đang dựng báo cáo…")); await gsNghi(1);
    // tóm tắt
    let tom = [];
    if (K) { tom.push(`<p class="mu">${esc(T("Vùng {v} ({ha}), ảnh {ng}, {a}–{b} theo {k}.", {v: K.ten || "", ha: vnDT(K.haVung), ng: T(GS_NG[K.ng].ten), a: K.ky[0].nhan, b: K.ky[K.ky.length - 1].nhan, k: gsKyTen(K)}))}</p>` + gsDienGiaiHTML(K, true)); }
    if (co.hq && BCT.muc.hq) { try { hqTom(); tom.push(`<p><b>${esc(T("Hồi quy chỉ số"))}:</b></p>` + gs$("hqTom").innerHTML); } catch (e) { /* bỏ */ } }
    if (K && GS.so && Kp.length) tom.unshift(gsSoTom(GS.so));
    if (tom.length) them(T("Kết luận và khuyến nghị"), tom.join(""));
    if (K && GS.so && Kp.length && BCT.muc.gs) them(T("Đối chiếu các nguồn ảnh"), gsSoHTML(GS.so, true, (s, cap) => svg(s, cap)));
    if (K && BCT.muc.gs && typeof bcGsThem === "function") { try { const r = bcGsThem(K, svg, tab); if (r) them(r.t, r.h); } catch (e) { console.warn(e); } }   // bản 3.33: vùng chọn và vành đệm
    bcDung(tok); bcTien(0.08);
    // vùng nghiên cứu
    if (BCT.muc.tq) { let h = "";
      const V = K ? {ten: K.ten, mp: K.mp, g: K.g} : null, g = vnG();
      if (K) { const a = CORE.m2ll(K.g.bb[0], K.g.bb[1]), b = CORE.m2ll(K.g.bb[2], K.g.bb[3]);
        h += tab(T("Vùng nghiên cứu"), `<table><tr><th>${T("Tên")}</th><td>${esc(K.ten || "")}</td></tr><tr><th>${T("Diện tích")}</th><td>${vnDT(K.haVung)}</td></tr>` +
          `<tr><th>${T("Khung (vĩ độ, kinh độ)")}</th><td>${a[1].toFixed(5)}, ${a[0].toFixed(5)} .. ${b[1].toFixed(5)}, ${b[0].toFixed(5)}</td></tr>` +
          (g && g.dia_danh ? `<tr><th>${T("Địa danh")}</th><td>${esc(g.dia_danh)}</td></tr>` : "") + `</table>`); }
      if (K) { bcTqTT(T("đang vẽ bản đồ tổng quan…")); try { const md = gsMdDS(K).find(q => /\|\d+$/.test(q[0])); const R = await bcXbAnh("gs", md ? md[0] : null, {nen: true, dpi: 130, tieuDe: K.ten || "", phuDe: md ? md[1] : ""});
        if (R) h += fig(await bcAnh(ctx, R.c, 1600, true), T("Bản đồ tổng quan vùng nghiên cứu trên ảnh nền.")); } catch (e) { /* ảnh nền không cho tải chéo */ } }
      them(T("Vùng nghiên cứu"), h); }
    // giám sát
    if (K && BCT.muc.gs) { const csDS = K.cs.filter(c => !c.an && !(BCT.boCs || []).includes(c.id)), g0 = gsGop0(K), gT = T((GS_GOP.find(q => q[0] === g0) || [g0, g0])[1]), nhieu = K.ky.length > 16;
      let h = "";
      // bảng tổng hợp mọi chỉ số bằng lời
      h += `<h3>${esc(T("Tổng hợp các chỉ số"))}</h3>` + tab(T("Mỗi chỉ số đo gì và thay đổi thế nào ({a} → {b}).", {a: K.dau ? K.dau.nhan : "–", b: K.cuoi ? K.cuoi.nhan : "–"}), bcBangTH(K, csDS)) +
        `<p class="mu sm">${esc(T("Đầu, cuối: trung vị vùng; chỉ số đất, thực vật, xây dựng tính trên phần đất ổn định khi vùng có mặt nước thay đổi."))}</p>`;
      if (K.nuoc) { h += `<h3>${esc(T("Mặt nước và đường bờ"))}</h3>` + svg(gsSvgNuoc(K), T("Diện tích mặt nước theo kỳ (đã hiệu chỉnh theo độ phủ dữ liệu); vòng đỏ: kỳ bất thường không tính; vàng: trung vị năm; đường đứt: xu thế."));
        h += fig(await bcAnh(ctx, gsCanvas(K, "nuoc|cd|"), 1400), T("Chuyển đổi nước – đất giữa {a} và {b}: đỏ nước thành đất, xanh lơ đất thành nước, xanh đậm nước giữ nguyên.", {a: K.dau ? K.dau.nhan : "", b: K.cuoi ? K.cuoi.nhan : ""}), "bd");
        h += fig(await bcAnh(ctx, gsCanvas(K, "nuoc|ts|"), 1400), T("Tần suất có nước qua các kỳ (trắng: chưa từng có nước, xanh đậm: luôn có nước)."), "bd");
        if (K.bo && typeof bcBo === "function") { bcTqTT(T("đang dựng phần đường bờ…")); h += await bcBo(K, ctx, fig, svg, tab); } }
      const chiTiet = BCT.chiTiet === "tat" ? csDS : csDS.filter(c => { const m = gsMucDo(K, K.tk[c.id]).muc; return m === "ro" || m === "dau_hieu"; });
      if (chiTiet.length < csDS.length) h += `<p class="mu">${esc(T("Phần chi tiết dưới đây chỉ gồm các chỉ số có thay đổi ({n}/{t}); các chỉ số ổn định xem ở bảng tổng hợp.", {n: chiTiet.length, t: csDS.length}))}</p>`;
      let iCT = 0; for (const c of chiTiet) { bcDung(tok); bcTien(0.1 + 0.45 * iCT++ / Math.max(1, chiTiet.length)); bcTqTT(T("đang dựng phần {c}…", {c: gsTen(c)})); const R = K.tk[c.id];
        h += `<h3>${esc(gsTen(c))}</h3><p class="mu">${esc(gsY(c)[0])}. ${esc(gsXuChu(R.sen, R.mk, c.don))}${R.dat ? " " + esc(T("(trên phần đất ổn định)")) : ""}</p>`;
        if (nhieu && K.mua) { h += fig(await bcAnh(ctx, gsGhepCanvas(K, c.id, g0, {tw: 220, mang: await gsAnhNhomA(K, c.id, g0, "nam")}), 2000, true), T("{c}: ảnh trung vị từng năm (từ các {k} dùng được).", {c: gsTen(c), k: gsKyTen(K)}));
          h += fig(await bcAnh(ctx, gsGhepCanvas(K, c.id, g0, {tw: 160, cot: 6, mang: await gsAnhNhomA(K, c.id, g0, "mua")}), 2000, true), T("{c}: trung vị theo {k} qua các năm (biến động mùa).", {c: gsTen(c), k: gsKyTen(K)})); }
        else h += fig(await bcAnh(ctx, gsGhepCanvas(K, c.id, g0, {tw: 220}), 2000, true), T("{c}: ảnh tổng hợp {g} từng kỳ, {a}–{b}.", {c: gsTen(c), g: gT, a: K.ky[0].nhan, b: K.ky[K.ky.length - 1].nhan}));
        h += svg(gsSvgChuoi(K, c.id, "tb"), T("{c}: trung vị vùng theo kỳ, dải p10–p90; vòng đỏ: kỳ bất thường; vàng: trung vị năm; đường đứt: xu thế.", {c: gsTen(c)}));
        if (R.ha) h += svg(gsSvgChuoi(K, c.id, "ha"), T("Diện tích {t} theo kỳ (hiệu chỉnh theo độ phủ).", {t: T(c.nguong[2])}));
        if (R.xu) h += fig(await bcAnh(ctx, gsCanvas(K, `${c.id}|xup|`), 1400), T("{c}: điểm ảnh có xu thế tăng (xanh) hoặc giảm (đỏ) có ý nghĩa (Mann–Kendall p < 0.05).", {c: gsTen(c)}), "bd");
        if (nhieu && R.nam) h += tab(T("{c}: thống kê theo năm (trung vị các {k} dùng được).", {c: gsTen(c), k: gsKyTen(K)}), `<table><tr><th>${T("Năm")}</th><th>${T("số kỳ dùng được")}</th><th>${T("trung vị")}</th><th>${T("thấp nhất")}</th><th>${T("cao nhất")}</th>${R.haNam ? `<th>${esc(T(c.nguong[2]))}</th>` : ""}</tr>` +
          R.nam.map((q, i) => `<tr><td>${q.y}</td><td class="so">${q.n}</td><td class="so">${gsSo(q.tv)}</td><td class="so">${gsSo(q.min)}</td><td class="so">${gsSo(q.max)}</td>${R.haNam ? `<td class="so">${R.haNam[i].tv === R.haNam[i].tv ? vnDT(R.haNam[i].tv) : "–"}</td>` : ""}</tr>`).join("") + "</table>");
        else h += tab(T("{c}: thống kê trong vùng theo kỳ.", {c: gsTen(c)}), `<table><tr><th>${T("Kỳ")}</th><th>${T("phủ")}</th><th>${T("TB")}</th><th>${T("trung vị")}</th><th>p10</th><th>p90</th>${R.ha ? `<th>${esc(T(c.nguong[2]))}</th>` : ""}</tr>` +
          K.ky.map((p, k) => `<tr${K.dung[k] ? "" : ' class="mu"'}><td>${esc(p.nhan)}</td><td class="so">${Math.round(K.phu[k] * 100)} %</td><td class="so">${gsSo(R.st[k].tb)}</td><td class="so">${gsSo(R.st[k].tv)}</td><td class="so">${gsSo(R.st[k].p10)}</td><td class="so">${gsSo(R.st[k].p90)}</td>${R.ha ? `<td class="so">${R.haC[k] === R.haC[k] ? vnDT(R.haC[k]) : "–"}</td>` : ""}</tr>`).join("") + "</table>"); }
      h += `<details><summary>${esc(T("Số liệu kỹ thuật"))}</summary>` + gsNhanDinh(K).map(q => (q.h ? `<h4>${esc(q.h)}</h4>` : "") + q.html).join("") + "</details>";
      them(Kp.length ? T("Kết quả giám sát: {ng}", {ng: gsTenNg(K.ng)}) : T("Kết quả giám sát"), h);
      nguonDL.add(K.ng);
      for (const K2 of Kp) { bcDung(tok); bcTqTT(T("đang dựng phần {c}…", {c: gsTenNg(K2.ng)})); await gsNghi(1);   // nguồn phụ: gọn (kết luận, bảng tổng hợp, mặt nước)
        const cs2 = K2.cs.filter(c => !c.an && !(BCT.boCs || []).includes(c.id)); let h2 = gsDienGiaiHTML(K2, false);
        h2 += `<h3>${esc(T("Tổng hợp các chỉ số"))}</h3>` + tab(T("{ng}: mỗi chỉ số thay đổi thế nào ({a} → {b}).", {ng: gsTenNg(K2.ng), a: K2.dau ? K2.dau.nhan : "–", b: K2.cuoi ? K2.cuoi.nhan : "–"}), bcBangTH(K2, cs2));
        if (K2.nuoc) h2 += svg(gsSvgNuoc(K2), T("{ng}: diện tích mặt nước theo kỳ.", {ng: gsTenNg(K2.ng)}));
        for (const c of cs2.filter(c => { const m = gsMucDo(K2, K2.tk[c.id]).muc; return m === "ro" || m === "dau_hieu"; })) h2 += svg(gsSvgChuoi(K2, c.id, "tb"), T("{ng}, {c}: trung vị vùng theo kỳ.", {ng: gsTenNg(K2.ng), c: gsTen(c)}));
        them(T("Kết quả giám sát: {ng}", {ng: gsTenNg(K2.ng)}), h2); nguonDL.add(K2.ng); }
      bcTien(0.58); }
    if (K && K.kh && BCT.muc.gs && typeof bcKH === "function") { bcTqTT(T("đang dựng phần khí hậu, thuỷ văn…")); them(T("Khí hậu, thuỷ văn và nguyên nhân có thể"), await bcKH(K, svg, tab)); }
    if (typeof BC_THEM !== "undefined") for (const f of BC_THEM) { try { bcDung(tok); const r = await f({svg, tab, fig, anh: c => bcAnh(ctx, c, 1400)}); if (r && r.h) them(r.t, r.h); } catch (e) { if (e && e.dung) throw e; console.warn(e); } }   // bản 3.34: mục của công cụ khác
    if (K && K.tinhTk && BCT.muc.tinh) { gsVeTinhKQ(); let h = gs$("gsTinhKQ").innerHTML;
      if (K.tinh && K.tinh.jrc) h += fig(await bcAnh(ctx, gsCanvas(K, "tinh|jrctr|"), 1400), T("JRC Global Surface Water: chuyển đổi mặt nước 1984–2020."), "bd");
      if (K.tinh && K.tinh.io) { const ys = Object.keys(K.tinh.io).sort(); if (ys.length) { h += fig(await bcAnh(ctx, gsCanvas(K, `tinh|io|${ys[0]}`), 900), `Esri LULC ${ys[0]}`, "bd"); if (ys.length > 1) h += fig(await bcAnh(ctx, gsCanvas(K, `tinh|io|${ys[ys.length - 1]}`), 900), `Esri LULC ${ys[ys.length - 1]}`, "bd"); } }
      them(T("Đối chiếu bộ dữ liệu toàn cầu"), h); }
    // hồi quy
    if (co.hq && BCT.muc.hq) { bcTqTT(T("đang dựng phần hồi quy…")); try { hqTom(); hqBang(); hqBieuDo(); } catch (e) { /* bỏ */ }
      const HK = HQ.kq; let h = `<div>${bcSach(gs$("hqTom"))}</div>`;
      const cap = HK.ky.filter(q => q.cap), n = cap.length; if (n) { const cot = Math.min(n, 4), tw = 220, th = Math.round(tw * HK.g.h / HK.g.w), c = document.createElement("canvas"); c.width = cot * (tw + 8) + 8; c.height = Math.ceil(n / cot) * (th + 24) + 30;
        const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.font = "12px sans-serif"; x.textAlign = "center"; x.fillStyle = "#1d2939";
        cap.forEach((ky, k) => { const X0 = 8 + (k % cot) * (tw + 8), Y0 = 4 + ((k / cot) | 0) * (th + 24); x.fillText(`${ky.a}–${ky.b}`, X0 + tw / 2, Y0 + 13); const cv = hqCanvas(HK, ky, "lop"); if (cv) { x.imageSmoothingEnabled = false; x.drawImage(cv, X0, Y0 + 18, tw, th); } x.strokeStyle = "#98a2b3"; x.strokeRect(X0 + 0.5, Y0 + 18.5, tw - 1, th - 1); });
        let lx = 8; [1, 2, 3, 4, 5].forEach(k2 => { x.fillStyle = HQ_MAU[k2]; x.fillRect(lx, c.height - 18, 12, 12); x.fillStyle = "#1d2939"; x.textAlign = "left"; const t2 = T(HQ_TEN[k2]); x.fillText(t2, lx + 16, c.height - 8); lx += 26 + x.measureText(t2).width; });
        h += fig(await bcAnh(ctx, c, 2000), T("Cấp biến động {c} theo từng cặp năm liền kề (hồi quy bước năm).", {c: HK.cs.ten})); }
      h += `<div>${bcSach(gs$("hqBang"))}</div><div>${bcSach(gs$("hqBD"))}</div>`;
      them(T("Hồi quy chỉ số theo ảnh đa thời gian"), h); nguonDL.add(HK.ng === "ls" ? "ls" : "s2"); }
    // phân loại, thay đổi, lớp phủ: lấy phần của báo cáo HTML từng bảng
    if (BCT.muc.khac) { const lay = async f => { let cap = null; const cu = bcTai; bcTai = (ten, td, ts, phan) => { cap = {td, ts, phan}; }; try { await f(); } catch (e) { cap = null; } finally { bcTai = cu; } return cap; };
      for (const [ok, f] of [[co.pl, typeof bcPhanLoai === "function" ? bcPhanLoai : null], [co.cd, typeof bcThayDoi === "function" ? bcThayDoi : null], [co.tk, typeof bcThongKe === "function" ? bcThongKe : null]]) {
        if (!ok || !f) continue; const c = await lay(f); if (!c) continue;
        them(c.td, (c.ts && c.ts.length ? tab(T("Thông số"), "<table>" + c.ts.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${v}</td></tr>`).join("") + "</table>") : "") + c.phan.filter(q => q && q.html).map(q => `<h3>${esc(q.h)}</h3>${q.html}`).join("")); } }
    // dữ liệu, phương pháp, phụ lục
    if (BCT.muc.pl) { let h = "";
      if (K) { h += `<h3>${esc(T("Dữ liệu"))}</h3>` + [K].concat(Kp).map(Kx => `<p>${esc(T(GS_NG[Kx.ng].ten))}; ${T("kỳ: {k}; tháng {a}–{b}; mây cảnh ≤ {m} %; tối đa {t} cảnh mỗi kỳ (chia đều theo tháng); lưới {r} m (EPSG:3857, diện tích tính theo vĩ độ).", {k: gsKyTen(Kx), a: Kx.o.t1, b: Kx.o.t2, m: Kx.o.may, t: Kx.o.toiDa, r: Kx.res.toFixed(0)})}${Kx.ky.length ? ` (${esc(Kx.ky[0].nhan)}–${esc(Kx.ky[Kx.ky.length - 1].nhan)})` : ""}</p>`).join("");
        h += `<h3>${esc(T("Phương pháp"))}</h3><p>${esc(T("Che mây theo băng chất lượng của từng nguồn (SCL Sentinel-2, QA_PIXEL Landsat, Fmask HLS, trạng thái MODIS, độ tin cậy MOD13Q1, QC MOD11A2). Mỗi kỳ: {c}; phép tổng hợp: {g}. Chỉ số chất lượng nước chỉ tính trên điểm ảnh là nước của kỳ đó. Xu thế: độ dốc Theil–Sen, ý nghĩa: Mann–Kendall hai phía, cho trung bình vùng và cho từng điểm ảnh.",
          {c: T(K.o.cach === "bang" ? "tổng hợp từng băng rồi tính chỉ số" : "tính chỉ số từng lần chụp rồi tổng hợp"), g: K.o.gop.map(g => T((GS_GOP.find(q => q[0] === g) || [g, g])[1])).join(", ")}))}</p>`;
        h += tab(T("Các chỉ số dùng trong báo cáo."), `<table><tr><th>${T("Chỉ số")}</th><th>${T("Công thức (tên băng Sentinel-2)")}</th><th>${T("Ngưỡng")}</th></tr>` +
          K.cs.filter(c => !c.an).map(c => { const d = gsCsDinh(c.id) || {}; return `<tr><td>${esc(gsTen(c))}</td><td><code>${esc(d.bt || d.dac || "")}</code></td><td>${c.nguong ? esc(T(c.nguong[2])) : ""}</td></tr>`; }).join("") + "</table>");
        h += tab(T("Ảnh dùng theo kỳ."), `<table><tr><th>${T("Kỳ")}</th><th>${T("cảnh tìm thấy")}</th><th>${T("ngày chụp dùng được")}</th><th>${T("ngày")}</th></tr>` +
          K.ky.map((p, k) => `<tr><td>${esc(p.nhan)}</td><td>${K.st[k].tim}</td><td>${K.st[k].dung}</td><td class="sm">${esc(K.st[k].ds.map(s => s.ngay).filter((v, i, a) => a.indexOf(v) === i).join(", "))}</td></tr>`).join("") + "</table>"); }
      const lic = [["s2", "Copernicus Sentinel-2 L2A (ESA), qua Element 84 Earth Search; giấy phép dữ liệu Copernicus"], ["ls", "USGS Landsat Collection 2 Level-2, qua Microsoft Planetary Computer; phạm vi công cộng"],
        ["hls", "NASA HLS v2.0 (LP DAAC), qua Microsoft Planetary Computer"], ["mod09", "NASA MODIS MOD09A1/MYD09A1 v6.1 (LP DAAC), qua Microsoft Planetary Computer"], ["mod13", "NASA MODIS MOD13Q1 v6.1 (LP DAAC), qua Microsoft Planetary Computer"],
        ["mod11", "NASA MODIS MOD11A2 v6.1 (LP DAAC), qua Microsoft Planetary Computer"], ["s1", "Copernicus Sentinel-1 RTC, qua Microsoft Planetary Computer"],
        ["s3w", "Copernicus Sentinel-3 OLCI L2 (ESA/EUMETSAT), xử lý bởi Sentinel Hub trên Copernicus Data Space Ecosystem"], ["s3l", "Copernicus Sentinel-3 OLCI L2 (ESA/EUMETSAT), xử lý bởi Sentinel Hub trên Copernicus Data Space Ecosystem"], ["s5p", "Copernicus Sentinel-5P TROPOMI L2 (ESA), xử lý bởi Sentinel Hub trên Copernicus Data Space Ecosystem"]];
      h += `<h3>${esc(T("Nguồn dữ liệu và giấy phép"))}</h3><ul>` + lic.filter(([k]) => nguonDL.has(k)).map(([, s]) => `<li>${esc(T(s))}</li>`).join("") +
        (K && K.tinh ? (K.tinh.jrc ? `<li>${esc(T("JRC Global Surface Water v1.3 (Pekel et al., 2016)"))}</li>` : "") + (K.tinh.wc ? "<li>ESA WorldCover 10 m 2020 v100, 2021 v200 (CC BY 4.0)</li>" : "") +
          (K.tinh.io ? `<li>${esc(T("Esri, Impact Observatory: Annual LULC 10 m v02 (CC BY 4.0)"))}</li>` : "") + (K.tinh.dem ? "<li>Copernicus DEM GLO-30 (ESA)</li>" : "") + (K.tinh.chay ? "<li>NASA MODIS MCD64A1 v6.1</li>" : "") : "") +
        `<li>${esc(T("Ranh giới hành chính, địa danh: © OpenStreetMap contributors (ODbL)"))}</li></ul>`;
      them(T("Dữ liệu, phương pháp và phụ lục"), h); }
    if (!muc.length) throw new Error(T("chưa có kết quả nào để đưa vào báo cáo"));
    bcDung(tok); bcTien(0.6); bcTqTT(T("đang ghép báo cáo…"));
    const tieu = BCT.tieu || gs$("bctTieu").dataset.mac || T("Báo cáo tổng hợp"), goc = ("bao_cao_" + [tieu || "tong_hop", stamp()].map(tenTep313).filter(Boolean).join("_")).slice(0, 150);
    const G = await bcGhep(ctx, bcTqHTML(tieu, BCT.tacGia || gs$("bctTG").dataset.mac || "", muc, hinh, bang), tachAnh);
    const kq = {get html() { return G.parts.join(""); }};
    if (!zip) { v28Tai(goc + ".html", new Blob(G.parts, {type: "text/html"}), "text/html");
      bcTqTT(T("đã tạo {f}.html: {m} mục, {h} hình, {b} bảng", {f: goc, m: muc.length, h: hinh.n, b: bang.n}) + " · " + bcMB(G.byte)); bcTien(1); return kq; }
    tep.push({ten: goc + ".html", du: new Blob(G.parts, {type: "text/html"})}); G.tep.forEach(f => tep.push(f));
    const KsT = [K].concat(Kp).filter(Boolean), thuMuc = Kx => (KsT.length > 1 ? tenTep313(Kx.ng) + "/" : "");
    if (K && BCT.csv) { const cu = download; let csv = null; download = (ten, du) => { csv = {ten, du}; }; try { gsCSV(); } finally { download = cu; } if (csv) tep.push({ten: "so_lieu/" + csv.ten, du: csv.du}); }
    for (const Kx of KsT) if (Kx.bo && Kx.bo.mc && typeof boGJ === "function") { tep.push({ten: `duong_bo/${thuMuc(Kx)}duong_bo_mat_cat.geojson`, du: JSON.stringify(boGJ(Kx))});
      const rr = boCSVrows(Kx); if (rr.length) tep.push({ten: `duong_bo/${thuMuc(Kx)}mat_cat_dsas.csv`, du: CORE.toCSV(rr, Object.keys(rr[0]))}); }
    if (K && BCT.tif) { bcTqTT(T("đang ghi GeoTIFF…"));
      const tif = async (ten, Kx, bands) => { bcDung(tok); await bcTepThem(tep, ten, new Uint8Array(XH.tifGhi({w: Kx.g.w, h: Kx.g.h, bands, x0: Kx.g.x0, y1: Kx.g.y1, res: Kx.g.res, epsg: 3857, nodata: NaN}))); };
      for (const Kx of KsT) { for (const c of Kx.cs.filter(c => !c.an)) { await tif(`geotiff/${thuMuc(Kx)}${tenTep313(c.id)}_${gsGop0(Kx)}_moi_ky.tif`, Kx, Kx.anh[c.id][gsGop0(Kx)]);
          const R = Kx.tk[c.id]; if (R.xu) await tif(`geotiff/${thuMuc(Kx)}${tenTep313(c.id)}_xu_the_sen_p.tif`, Kx, [R.xu.b, R.xu.p]); }
        if (Kx.nuoc) await tif(`geotiff/${thuMuc(Kx)}tan_suat_nuoc.tif`, Kx, [Kx.nuoc.ts]); } }
    bcTien(0.68);
    if (K && BCT.anhIn) { const ds = gsMdDS(K).filter(q => /\|\d+$/.test(q[0]) && !(BCT.boCs || []).includes(q[2]) && q[0].split("|")[1] === gsGop0(K)).concat(gsMdDS(K).filter(q => /\|(xup|cd|ts)\|/.test(q[0])));
      let i = 0, loiIn = 0; for (const [md, lab] of ds) { bcDung(tok); bcTien(0.68 + 0.22 * i / Math.max(1, ds.length)); bcTqTT(T("bản đồ in {i}/{n}: {t}", {i: ++i, n: ds.length, t: lab}));
        try { const R = await bcXbAnh("gs", md, {dpi: BCT.dpi, tieuDe: lab, cgSo: gsDem(K, md) ? "ha_pct" : "khong", dd: "png"}); if (R) { const f = await xbTep(R, Object.assign({}, XB_MAC, {dd: "png", dpi: BCT.dpi, wf: true}), "ban_do/" + tenTep313(lab).slice(0, 120), false); for (const x of f) await bcTepThem(tep, x.ten, x.du); } }
        catch (e) { if (e && e.dung) throw e; loiIn++; BCT.loiIn = String(e && e.message || e); } await gsNghi(1); } if (loiIn) tep.push({ten: "ban_do/_loi.txt", du: `${loiIn}: ${BCT.loiIn}`}); }
    bcTien(0.9); bcTqTT(T("đang đóng gói ZIP…"));
    const du = await XH.zipAsync(tep, {dung: () => tok !== BCX.tok, tien: (i, n, b) => { bcTien(0.9 + 0.1 * i / n); bcTqTT(T("đang đóng gói ZIP: {i}/{n} tệp, {m}", {i, n, m: bcMB(b)})); }});
    v28Tai(goc + ".zip", du, "application/zip"); bcTien(1);
    bcTqTT(T("đã tạo {f}.zip: báo cáo và {n} tệp", {f: goc, n: tep.length - 1}) + " · " + bcMB(du.size)); return Object.assign(kq, {tep: tep.map(f => f.ten)});
  } catch (e) { if (e && e.dung) bcTqTT(T("đã dừng tạo báo cáo")); else bcTqTT(T("lỗi: ") + (e.message || e)); return null; }
  finally { if (tok === BCX.tok) { BCX.chay = false; bcTqNut(); bcTien(null); } }
}
function bcTqHTML(tieu, tacGia, muc, hinh, bang) {
  const css = `body{font:14px/1.55 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:#1d2939;max-width:1100px;margin:24px auto;padding:0 18px;background:#fff}
h1{font-size:24px;margin:0 0 4px}h2{font-size:18px;margin:28px 0 8px;border-bottom:2px solid #e4e7ec;padding-bottom:4px}h3{font-size:15px;margin:18px 0 6px}
.mu,.mu *{color:#667085}.sm{font-size:12px}table{border-collapse:collapse;margin:6px 0 4px;font-size:12.5px}td,th{border:1px solid #e4e7ec;padding:3px 7px;text-align:left;vertical-align:top}th{background:#f8fafc}
figure{margin:10px 0 14px}figcaption,.cap{font-size:12.5px;color:#344054;margin:4px 0}.cap{font-weight:600}.tbl{margin:10px 0 14px}img.bd{max-width:100%;border:1px solid #d0d5dd;image-rendering:pixelated;background:#fff}
img.bd2{max-width:100%;border:1px solid #d0d5dd;background:#fff}svg{max-width:100%;height:auto;border:1px solid #e4e7ec;border-radius:6px;background:#fbfcfd}.toc{background:#f8fafc;border:1px solid #e4e7ec;border-radius:8px;padding:8px 14px}
.toc ol{margin:4px 0;padding-left:20px}.leg{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:12px}i.sw,.leg i,.hq-sw{display:inline-block;width:12px;height:12px;border-radius:2px;vertical-align:-2px;margin-right:4px;border:1px solid rgba(0,0,0,.25)}
td.so,th.so{text-align:right}code{font-size:11.5px}${GS_CSS_KL}details{margin:10px 0}details>summary{cursor:pointer;font-weight:600}h4{font-size:13.5px;margin:12px 0 4px}.chan{margin-top:28px;border-top:1px solid #e4e7ec;padding-top:8px}@media print{body{margin:0}h2{break-before:page;break-after:avoid}figure,table,svg{break-inside:avoid}.toc{break-after:page}}`;
  return `<!doctype html><html lang="${LANG}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(tieu)}</title><style>${css}</style></head><body>` +
    `<h1>${esc(tieu)}</h1><div class="mu sm">${tacGia ? esc(tacGia) + " · " : ""}${esc(T("Geoportal lớp phủ Hải Phòng"))} v${VERSION} · ${esc(new Date().toLocaleString(LANG === "vi" ? "vi-VN" : LANG))}</div>` +
    `<div class="toc"><b>${esc(T("Mục lục"))}</b><ol>${muc.map((m, i) => `<li><a href="#s${i + 1}">${esc(m.ten)}</a></li>`).join("")}</ol><div class="mu sm">${esc(T("{h} hình, {b} bảng", {h: hinh.n, b: bang.n}))}</div></div>` +
    muc.map((m, i) => `<h2 id="s${i + 1}">${i + 1}. ${esc(m.ten)}</h2>${m.html}`).join("") +
    `<div class="chan mu sm">${esc(T("Số liệu do trang tính từ ảnh vệ tinh đọc trực tiếp lúc tạo báo cáo; diện tích và xu thế phụ thuộc số ảnh quang đãng của từng kỳ. Nhận định là tự động, cần kiểm tra bằng ảnh độ phân giải cao và khảo sát thực địa."))}</div></body></html>`;
}
