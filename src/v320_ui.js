/* =============================== BẢN 3.20: VÙNG NGHIÊN CỨU VẼ NGAY TRÊN BẢN ĐỒ =============================== */
/* Nghiên cứu một vùng bất kỳ trên Trái Đất mà không phải tìm tên xã, tỉnh hay chỉ dùng khung nhìn:
   ① vẽ ngay trên bản đồ: chữ nhật, đa giác, vòng tròn, nét tự do; lấy khung nhìn; nhập GeoJSON, KML, KMZ, Shapefile (ZIP hoặc .shp),
      dán WKT, GeoJSON, toạ độ; sửa đỉnh (Geoman), đổi bán kính vòng tròn, đổi tên, màu, xoá; xuất GeoJSON, KML;
   ② vùng lưu cùng chỗ với vùng gộp xã (ST.vgop, kieu "ve") nên là phạm vi ở mọi công cụ: Chọn vùng, Phân loại, Lớp phủ, Thay đổi,
      Hồi quy chỉ số, S2 trực tuyến, Tạo bộ điểm, Xuất bản đồ, Xếp tầng; một nút đặt vùng làm phạm vi ở mọi công cụ cùng lúc,
      và vẽ xong là tự đặt (tắt được);
   ③ cho biết vùng nằm trong hay ngoài bộ dữ liệu sẵn có và công cụ nào chạy bằng nguồn trực tuyến (Sentinel-2, Landsat, Sentinel-1).
   Khi đang vẽ, một lớp trong suốt phủ bản đồ nhận chuột, bút, ngón tay (bấm không lọt xuống tra cứu điểm hay thêm điểm); kéo để dời
   bản đồ (đa giác), lăn chuột để phóng. */
const vn$ = id => document.getElementById(id);
const VN_MAU = "#7c3aed";
const VN_HINH = {hcn: "chữ nhật", dg: "đa giác", tron: "vòng tròn", tudo: "tự do", khung: "khung nhìn", tep: "nhập tệp", chu: "toạ độ"};
const VN_NUT = {hcn: "Chữ nhật", dg: "Đa giác", tron: "Vòng tròn", tudo: "Tự do", khung: "Khung nhìn", tep: "Nhập tệp…"};
const VN_IC = {
  but: '<svg viewBox="0 0 24 24"><path d="M4 20l4-1 10-10-3-3L5 16z"/><path d="M13.5 7.5l3 3"/><path d="M3 21h7" stroke-dasharray="2 2"/></svg>',
  hcn: '<svg viewBox="0 0 24 24"><rect x="4" y="6" width="16" height="12" rx="1"/></svg>',
  dg: '<svg viewBox="0 0 24 24"><path d="M5 9l6-5 8 4-2 10-10 1z"/><circle cx="5" cy="9" r="1.4" fill="currentColor"/><circle cx="11" cy="4" r="1.4" fill="currentColor"/><circle cx="19" cy="8" r="1.4" fill="currentColor"/><circle cx="17" cy="18" r="1.4" fill="currentColor"/><circle cx="7" cy="19" r="1.4" fill="currentColor"/></svg>',
  tron: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M12 12h8"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/></svg>',
  tudo: '<svg viewBox="0 0 24 24"><path d="M6 15c-2-4 1-9 6-9s8 3 7 7-5 3-6 6-5 2-7-4z"/></svg>',
  khung: '<svg viewBox="0 0 24 24"><path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4"/></svg>',
  tep: '<svg viewBox="0 0 24 24"><path d="M4 7h6l2 2h8v10H4z"/><path d="M12 17v-6m-3 3l3-3 3 3"/></svg>',
  chu: '<svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h10M4 17h13"/></svg>',
  bang: '<svg viewBox="0 0 24 24"><path d="M5 6h14M5 12h14M5 18h14"/><circle cx="3" cy="6" r=".6" fill="currentColor"/></svg>'};
var VN = {o: Object.assign({tuDat: true, hien: true, tach: false, datTen: true}, ls("laymau_hp_vn_v1") || {}),
          mode: null, pts: [], neo: null, xem: null, lop: null, sua: null, id: null, phu: {}, vgNap: false};
function vnLuuO() { ls("laymau_hp_vn_v1", VN.o); }
function vnDS() { return Object.values(ST.vgop || {}).filter(g => g.kieu === "ve").sort((a, b) => String(a.tao_luc || "").localeCompare(String(b.tao_luc || ""))); }
function vnNhan(g) { return g && g.kieu === "ve" ? T("vùng nghiên cứu: {t}", {t: g.ten}) : T("vùng gộp: {t}", {t: g ? g.ten : ""}); }
function vnG() { return VN.id && ST.vgop && ST.vgop[VN.id] && ST.vgop[VN.id].kieu === "ve" ? ST.vgop[VN.id] : null; }

/* ---------------- hình học ---------------- */
function vnBL(mp) {
  const b = [Infinity, Infinity, -Infinity, -Infinity];
  mp.forEach(pg => pg.forEach(r => r.forEach(q => { b[0] = Math.min(b[0], q[0]); b[1] = Math.min(b[1], q[1]); b[2] = Math.max(b[2], q[0]); b[3] = Math.max(b[3], q[1]); })));
  return b;
}
function vnDtCo(r) { let s = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += (r[j][0] - r[i][0]) * (r[j][1] + r[i][1]); return s / 2; }   // > 0: ngược chiều kim đồng hồ
function vnDong(r) {                                    // bỏ đỉnh trùng liền nhau, khép vòng
  const o = [];
  r.forEach(q => { const x = +q[0], y = +q[1]; if (!isFinite(x) || !isFinite(y)) return; const p = o[o.length - 1]; if (!p || Math.abs(p[0] - x) > 1e-11 || Math.abs(p[1] - y) > 1e-11) o.push([x, y]); });
  if (o.length > 1 && o[0][0] === o[o.length - 1][0] && o[0][1] === o[o.length - 1][1]) o.pop();
  if (o.length) o.push(o[0].slice());
  return o;
}
function vnSach(mp) {                                   // khép vòng, hợp các phần, gỡ chỗ tự cắt (polygon-clipping)
  mp = (mp || []).map(pg => pg.map(vnDong).filter(r => r.length >= 4 && Math.abs(vnDtCo(r)) > 1e-14)).filter(pg => pg.length);
  if (!mp.length) return [];
  try { if (typeof polygonClipping !== "undefined") { const u = polygonClipping.union(mp); if (u && u.length) return u; } } catch (e) { /* giữ nguyên các phần */ }
  return mp.map(pg => pg.map((r, k) => ((vnDtCo(r) > 0) === (k === 0) ? r : r.slice().reverse())));
}
const VN_E2 = 1 / 298.257223563 * (2 - 1 / 298.257223563), VN_E = Math.sqrt(VN_E2);
function vnQ(s) { return (1 - VN_E2) * (s / (1 - VN_E2 * s * s) - Math.log((1 - VN_E * s) / (1 + VN_E * s)) / (2 * VN_E)); }
function vnHa(mp) {                                     // ha trên ellipsoid WGS 84: phép chiếu trụ đẳng diện tích (x = aλ, y = aq/2), cạnh thẳng trong phép chiếu (như QGIS, geopandas với CEA)
  const d = Math.PI / 180; let tot = 0;
  mp.forEach(pg => pg.forEach((r, k) => {
    let s = 0; for (let i = 0; i < r.length - 1; i++) s += r[i][0] * d * vnQ(Math.sin(r[i + 1][1] * d)) - r[i + 1][0] * d * vnQ(Math.sin(r[i][1] * d));
    s = Math.abs(s) * 6378137 * 6378137 / 4; tot += k ? -s : s; }));
  return tot / 1e4;
}
const VN_A = 6378137, VN_F = 1 / 298.257223563, VN_B = VN_A * (1 - VN_F);
function vnAB(c2) { const u = c2 * (VN_A * VN_A - VN_B * VN_B) / (VN_B * VN_B);
  return [1 + u / 16384 * (4096 + u * (-768 + u * (320 - 175 * u))), u / 1024 * (256 + u * (-128 + u * (74 - 47 * u)))]; }
function vnDS2(B, sS, cS, c2m) { return B * sS * (c2m + B / 4 * (cS * (-1 + 2 * c2m * c2m) - B / 6 * c2m * (-3 + 4 * sS * sS) * (-3 + 4 * c2m * c2m))); }
function vnKC(p, q) {                                   // khoảng cách (m) trên ellipsoid WGS 84, công thức Vincenty; p, q: [lon, lat]
  const d = Math.PI / 180, L = (q[0] - p[0]) * d, U1 = Math.atan((1 - VN_F) * Math.tan(p[1] * d)), U2 = Math.atan((1 - VN_F) * Math.tan(q[1] * d));
  const s1 = Math.sin(U1), c1 = Math.cos(U1), s2 = Math.sin(U2), c2 = Math.cos(U2);
  let lam = L, sS, cS, sig, ca2, c2m;
  for (let k = 0; k < 200; k++) {
    const sl = Math.sin(lam), cl = Math.cos(lam);
    sS = Math.sqrt((c2 * sl) ** 2 + (c1 * s2 - s1 * c2 * cl) ** 2); if (sS === 0) return 0;
    cS = s1 * s2 + c1 * c2 * cl; sig = Math.atan2(sS, cS);
    const sa = c1 * c2 * sl / sS; ca2 = 1 - sa * sa; c2m = ca2 ? cS - 2 * s1 * s2 / ca2 : 0;
    const C = VN_F / 16 * ca2 * (4 + VN_F * (4 - 3 * ca2)), lp = lam;
    lam = L + (1 - C) * VN_F * sa * (sig + C * sS * (c2m + C * cS * (-1 + 2 * c2m * c2m)));
    if (Math.abs(lam - lp) < 1e-12) { const [A, B] = vnAB(ca2); return VN_B * A * (sig - vnDS2(B, sS, cS, c2m)); }
  }
  return map.distance([p[1], p[0]], [q[1], q[0]]);       // gần đối cực: không hội tụ
}
function vnDich(p, az, s) {                             // điểm cách p [lon, lat] một đoạn s (m) theo phương vị az (rad): Vincenty thuận
  const d = Math.PI / 180, U1 = Math.atan((1 - VN_F) * Math.tan(p[1] * d)), s1 = Math.sin(U1), c1 = Math.cos(U1);
  const sg1 = Math.atan2(Math.tan(U1), Math.cos(az)), sa = c1 * Math.sin(az), ca2 = 1 - sa * sa, [A, B] = vnAB(ca2);
  let sig = s / (VN_B * A), sS, cS, c2m;
  for (let k = 0; k < 100; k++) {
    c2m = Math.cos(2 * sg1 + sig); sS = Math.sin(sig); cS = Math.cos(sig);
    const sp = sig; sig = s / (VN_B * A) + vnDS2(B, sS, cS, c2m); if (Math.abs(sig - sp) < 1e-12) break;
  }
  c2m = Math.cos(2 * sg1 + sig); sS = Math.sin(sig); cS = Math.cos(sig);
  const t = s1 * sS - c1 * cS * Math.cos(az), la = Math.atan2(s1 * cS + c1 * sS * Math.cos(az), (1 - VN_F) * Math.sqrt(sa * sa + t * t));
  const lam = Math.atan2(sS * Math.sin(az), c1 * cS - s1 * sS * Math.cos(az)), C = VN_F / 16 * ca2 * (4 + VN_F * (4 - 3 * ca2));
  const L = lam - (1 - C) * VN_F * sa * (sig + C * sS * (c2m + C * cS * (-1 + 2 * c2m * c2m)));
  return [p[0] + L / d, la / d];
}
function vnChuVi(mp) { let s = 0; mp.forEach(pg => pg.forEach(r => { for (let i = 1; i < r.length; i++) s += vnKC(r[i - 1], r[i]); })); return s; }
function vnTron(tam, r, n) {                            // vòng tròn trên ellipsoid: tâm [lon, lat], bán kính r (m) -> vòng (lon, lat), ngược chiều kim đồng hồ;
  n = n || 128; const k = Math.sqrt((2 * Math.PI / n) / Math.sin(2 * Math.PI / n)), o = [];   // đỉnh đặt xa hơn r một chút (k) để đa giác có đúng diện tích πr²
  for (let i = 0; i < n; i++) o.push(vnDich(tam, -2 * Math.PI * i / n, r * k));
  o.push(o[0].slice()); return o;
}
function vnHop(b) { return [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]], [b[0], b[1]]]; }
function vnDT(ha) { return ha >= 100 ? `${(ha / 100).toLocaleString(LANG, {maximumFractionDigits: ha >= 1e5 ? 0 : 2})} km²` : `${ha.toLocaleString(LANG, {maximumFractionDigits: 1})} ${T("ha")}`; }
function vnDai(m) { return m >= 1000 ? `${(m / 1000).toLocaleString(LANG, {maximumFractionDigits: m >= 1e5 ? 0 : 2})} km` : `${Math.round(m)} m`; }
function vnDP(pts, tol) {                               // Douglas–Peucker trên toạ độ điểm ảnh màn hình
  if (pts.length < 3) return pts.slice();
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1; const st = [[0, pts.length - 1]];
  while (st.length) {
    const [a, b] = st.pop(), A = pts[a], B = pts[b], dx = B[0] - A[0], dy = B[1] - A[1], L2 = dx * dx + dy * dy; let im = -1, dm = 0;
    for (let i = a + 1; i < b; i++) { const P = pts[i]; let t = L2 ? ((P[0] - A[0]) * dx + (P[1] - A[1]) * dy) / L2 : 0; t = Math.max(0, Math.min(1, t));
      const ex = A[0] + t * dx - P[0], ey = A[1] + t * dy - P[1], d = ex * ex + ey * ey; if (d > dm) { dm = d; im = i; } }
    if (im >= 0 && dm > tol * tol) { keep[im] = 1; st.push([a, im], [im, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}

/* ---------------- lưu, đặt làm phạm vi ---------------- */
function vnTao(mp, hinh, ten, them, opt) {             // -> vùng mới (ST.vgop, kieu "ve")
  opt = opt || {};
  mp = vnSach(mp); if (!mp.length) throw new Error(T("vùng không hợp lệ: cần ít nhất 3 đỉnh không thẳng hàng"));
  const ha = vnHa(mp); if (!(ha >= 0.01)) throw new Error(T("vùng quá nhỏ (dưới 100 m²)"));
  const b = vnBL(mp); if (b[0] < -180.0001 || b[2] > 180.0001 || b[1] < -90.0001 || b[3] > 90.0001) throw new Error(T("toạ độ nằm ngoài khoảng kinh độ, vĩ độ: kiểm tra hệ toạ độ"));
  if (!ST.vgop) ST.vgop = {};
  const n = vnDS().length + 1, id = "v" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  ST.vgop[id] = Object.assign({id, ten: ten || T("Vùng {n}", {n}), ten_tu: !ten, kieu: "ve", hinh, xa: [], geom: {type: "MultiPolygon", coordinates: mp}, bl: b, ha,
                               mau: VN_MAU, tao_luc: new Date().toISOString()}, them || {});
  VN.id = id; ST.vnc = id; save();
  if (!opt.im) vnSauDoi(true);
  if (!ten && VN.o.datTen) vnDatTen(id);
  return ST.vgop[id];
}
function vnSauDoi(moi) {                                // sau khi thêm, sửa, xoá vùng: các ô phạm vi, bản đồ, bảng
  xgNapPV(); document.dispatchEvent(new CustomEvent("vgop31"));
  if (moi && VN.o.tuDat && vnG()) vnDatPV(VN.id, true);
  vnVe(); vnMo(true); vnVeDS(); vnVeCT();
}
function vnCapNhatHinh(id, mp, them) {
  const g = ST.vgop[id]; if (!g) return;
  mp = vnSach(mp); if (!mp.length) throw new Error(T("vùng không hợp lệ: cần ít nhất 3 đỉnh không thẳng hàng"));
  Object.assign(g, {geom: {type: "MultiPolygon", coordinates: mp}, bl: vnBL(mp), ha: vnHa(mp), sua_luc: new Date().toISOString()}, them || {});
  delete VN.phu[id]; save(); vnSauDoi(false);
}
async function vnDatTen(id) {                          // tên theo địa danh tại tâm vùng (Nominatim), nếu người dùng chưa đặt
  const g = ST.vgop[id]; if (!g) return;
  try {
    const c = [(g.bl[0] + g.bl[2]) / 2, (g.bl[1] + g.bl[3]) / 2], km = Math.max((g.bl[2] - g.bl[0]) * 111 * Math.cos(c[1] * Math.PI / 180), (g.bl[3] - g.bl[1]) * 111);
    const z = km > 300 ? 5 : km > 60 ? 8 : km > 15 ? 10 : 12, ac = typeof AbortController !== "undefined" ? new AbortController() : null;
    const t = setTimeout(() => ac && ac.abort(), 7000);
    const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${c[1].toFixed(5)}&lon=${c[0].toFixed(5)}&zoom=${z}&accept-language=${LANG}`, ac ? {signal: ac.signal} : {});
    clearTimeout(t); if (!r.ok) return;
    const j = await r.json(), a = j.address || {};
    const ten = a.city || a.town || a.county || a.municipality || a.state_district || a.state || a.region || a.country || j.name; if (!ten) return;
    const g2 = ST.vgop[id]; if (!g2 || !g2.ten_tu) return;
    g2.ten = g2.ten + " · " + ten; g2.dia_danh = j.display_name || ten; save(); xgNapPV(); vnVe(); vnVeDS(); vnVeCT();
  } catch (e) { /* không mạng: giữ tên mặc định */ }
}
function vnDatPV(id, im) {                             // đặt vùng làm phạm vi ở mọi công cụ
  const g = ST.vgop && ST.vgop[id]; if (!g) return [];
  const v = "gop:" + id, da = []; xgNapPV();
  const co = s => s && [...s.options].some(o => o.value === v);
  ["cdPV", "tkPV", "plPV", "boPV", "s2oPV"].forEach(k => { const s = $(k); if (co(s)) { s.value = v; s.dispatchEvent(new Event("change")); da.push(k); } });
  const s = $("vgPV");
  if (co(s)) { s.value = v; da.push("vgPV");
    try { vgPVHien(); vgLuuPV(); if (typeof VG !== "undefined" && VG.mode && s.onchange) s.onchange(); } catch (e) { /* Chọn vùng chưa sẵn */ } }
  if (typeof XB !== "undefined") { XB.pham = v; da.push("xb"); }
  if (typeof TG !== "undefined" && TG.o) { TG.o.vung = v; tgLuu(); da.push("tg"); }
  if (typeof HQ !== "undefined" && HQ.o) { HQ.o.vung = v; hqLuu(); da.push("hq"); try { if (!hq$("hqP").hidden) hqVeVung(); } catch (e) { /* bảng chưa có */ } }
  ST.vnc = id; save();
  if (!im) msg(T("đã đặt {t} làm phạm vi ở mọi công cụ", {t: g.ten}), "ok", 3500);
  vnVeCT();
  return da;
}
async function vnDung(cong) {                          // mở một công cụ với vùng đang chọn làm phạm vi
  const g = vnG(); if (!g) { msg(T("chưa chọn vùng nghiên cứu"), "wa", 2500); return; }
  const v = "gop:" + g.id; xgNapPV();
  const dat = k => { const s = $(k); if (s && [...s.options].some(o => o.value === v)) { s.value = v; s.dispatchEvent(new Event("change")); return true; } return false; };
  try {
    if (cong === "s2o") { s2oMo(true); dat("s2oPV"); }
    else if (cong === "hq") { HQ.o.vung = v; hqLuu(); await hqMo(true); }
    else if (cong === "bo") { await boMo("moi"); dat("boPV"); }
    else if (cong === "cd") { await cdMo(true); dat("cdPV"); }
    else if (cong === "pl") { await plMo(true); dat("plPV"); }
    else if (cong === "tk") { await tkMo(true); dat("tkPV"); }
    else if (cong === "vung") { if (!VG.mode) vgBat(true); const s = $("vgPV"); if (s && [...s.options].some(o => o.value === v)) { s.value = v; vgPVHien(); vgLuuPV(); } }
    else if (cong === "xb") { XB.pham = v; $("bXB").click(); XB.pham = v; if (typeof xbVeND === "function") { const e = xb$("xbPham"); if (e && [...e.options].some(o => o.value === v)) { e.value = v; xbVeND(); } } }
    else if (cong === "tg") { TG.o.vung = v; tgLuu(); tgMo(); }
    else if (cong === "gs" && typeof gsMo === "function") { GS.o.vung = v; gsLuu(); await gsMo(true); if (gs$("gsVung") && [...gs$("gsVung").options].some(o => o.value === v)) { gs$("gsVung").value = v; gsDoc(); gsHien(); } }
  } catch (e) { msg(e.message || String(e), "er", 5000); }
}
async function vnPhu(g) {                              // vùng trong bộ dữ liệu sẵn có? "het" | "mot" | "ngoai" | null (không rõ)
  if (g.id in VN.phu) return VN.phu[g.id];
  if (!MAN || !MAN.layers || !MAN.layers.length || typeof v27Phu !== "function") return null;
  const b = g.bl, ds = [[(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], [b[0], b[1]], [b[2], b[1]], [b[0], b[3]], [b[2], b[3]]];
  const kq = await Promise.all(ds.map(q => v27Phu(MAN.layers[0], {lon: q[0], lat: q[1]}).catch(() => false)));
  const n = kq.filter(Boolean).length;
  return (VN.phu[g.id] = n === 5 ? "het" : n ? "mot" : "ngoai");
}
function vnXoa(id) {
  const g = ST.vgop[id]; if (!g || !confirm(T("Xoá vùng nghiên cứu {t}?", {t: g.ten}))) return;
  if (VN.sua && VN.sua.id === id) vnSuaXong(false);
  delete ST.vgop[id]; delete VN.phu[id];
  if (VN.id === id) VN.id = (vnDS().slice(-1)[0] || {}).id || null;
  if (ST.vnc === id) ST.vnc = VN.id;
  save(); vnSauDoi(false);
}
function vnDen(id) { const g = ST.vgop[id]; if (!g) return; map.fitBounds([[g.bl[1], g.bl[0]], [g.bl[3], g.bl[2]]], {padding: [30, 30]}); }
function vnGeo(tatCa) {
  const ds = tatCa ? vnDS() : [vnG()].filter(Boolean); if (!ds.length) { msg(T("chưa có vùng nghiên cứu"), "wa", 2500); return; }
  const fc = {type: "FeatureCollection", features: ds.map(g => ({type: "Feature", geometry: g.geom,
    properties: {ten: g.ten, hinh: g.hinh, dien_tich_ha: +g.ha.toFixed(4), chu_vi_m: Math.round(vnChuVi(vgMP(g.geom))), tao_luc: g.tao_luc, ban_kinh_m: g.r || null}}))};
  download(`vung_nghien_cuu_${tatCa ? ds.length + "_vung" : tenTep313(ds[0].ten)}_${stamp()}.geojson`, JSON.stringify(fc), "application/geo+json");
}
function vnKML(tatCa) {
  const ds = tatCa ? vnDS() : [vnG()].filter(Boolean); if (!ds.length) { msg(T("chưa có vùng nghiên cứu"), "wa", 2500); return; }
  const x = s => String(s).replace(/[<&>]/g, c => ({"<": "&lt;", "&": "&amp;", ">": "&gt;"}[c]));
  const vong = r => r.map(q => `${q[0].toFixed(7)},${q[1].toFixed(7)},0`).join(" ");
  const pm = g => `<Placemark><name>${x(g.ten)}</name><styleUrl>#vnc</styleUrl><MultiGeometry>` + vgMP(g.geom).map(pg => `<Polygon><outerBoundaryIs><LinearRing><coordinates>${vong(pg[0])}</coordinates></LinearRing></outerBoundaryIs>` +
    pg.slice(1).map(h => `<innerBoundaryIs><LinearRing><coordinates>${vong(h)}</coordinates></LinearRing></innerBoundaryIs>`).join("") + "</Polygon>").join("") + "</MultiGeometry></Placemark>";
  const k = `<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>${x(T("Vùng nghiên cứu"))}</name>` +
    `<Style id="vnc"><LineStyle><color>ffed3a7c</color><width>2.5</width></LineStyle><PolyStyle><color>1aed3a7c</color></PolyStyle></Style>${ds.map(pm).join("")}</Document></kml>`;
  download(`vung_nghien_cuu_${tatCa ? ds.length + "_vung" : tenTep313(ds[0].ten)}_${stamp()}.kml`, k, "application/vnd.google-earth.kml+xml");
}

/* ---------------- hiện trên bản đồ ---------------- */
function vnPane(ten, z) { if (!map.getPane(ten)) { map.createPane(ten); map.getPane(ten).style.zIndex = z; map.getPane(ten).style.pointerEvents = "none"; } }
function vnVe() {
  vnPane("vnVung", 455);
  if (!VN.lop) VN.lop = L.layerGroup().addTo(map);
  VN.lop.clearLayers(); if (!VN.o.hien) return;
  vnDS().forEach(g => {
    const on = g.id === VN.id, m = g.mau || VN_MAU;
    if (VN.sua && VN.sua.id === g.id) return;
    L.geoJSON(g.geom, {pane: "vnVung", interactive: false, pmIgnore: true, style: {color: m, weight: on ? 3 : 2, opacity: on ? 1 : 0.85, dashArray: on ? null : "7 5", fill: true, fillColor: m, fillOpacity: on ? 0.07 : 0.025}}).addTo(VN.lop);
    if (on || vnDS().length <= 6) { const nh = bgDiemNhan(vgMP(g.geom));
      if (nh) L.marker([nh[1], nh[0]], {pane: "vnVung", icon: L.divIcon({className: "bg-ten", html: bgTenHTML(g.ten, on ? 14 : 12, m), iconSize: [0, 0]}), interactive: false, pmIgnore: true}).addTo(VN.lop); }
  });
}

/* ---------------- vẽ ---------------- */
function vnBat(mode) {                                 // bật một kiểu vẽ; null: tắt
  vnHuyVe(true);
  if (!mode) return;
  if (VN.sua) vnSuaXong(false);
  if (typeof addMode !== "undefined" && addMode) $("bMode").click();          // tắt chế độ thêm điểm
  VN.mode = mode; VN.pts = []; VN.neo = null; VN.ht = null;
  const c = map.getContainer(); let d = vn$("vnBat");
  if (!d) { d = document.createElement("div"); d.id = "vnBat"; c.appendChild(d); vnGanSuKien(d); }
  d.hidden = false; d.dataset.mode = mode;
  vnPane("vnXem", 460); if (!VN.xem) VN.xem = L.layerGroup().addTo(map);
  vnMo(true); vnVeNut(); vnXem(null);
}
function vnHuyVe(im) {
  const d = vn$("vnBat"); if (d) d.hidden = true;
  if (VN.xem) VN.xem.clearLayers();
  const co = !!VN.mode; VN.mode = null; VN.pts = []; VN.neo = null; VN.ht = null;
  if (co || !im) { vnVeNut(); if (vn$("vnHD")) vn$("vnHD").hidden = true; }
}
function vnLL(q) { return [q.lng, q.lat]; }
function vnGanSuKien(d) {
  const P = typeof PointerEvent !== "undefined", [DN, MV, UP] = P ? ["pointerdown", "pointermove", "pointerup"] : ["mousedown", "mousemove", "mouseup"];
  const cp = e => map.mouseEventToContainerPoint(e), ll = e => map.mouseEventToLatLng(e);
  let x = null, lanTruoc = null;
  d.addEventListener(DN, e => {
    if (e.button) return; e.preventDefault(); e.stopPropagation();
    if (P && d.setPointerCapture && e.pointerId != null) { try { d.setPointerCapture(e.pointerId); } catch (_) { /* không cần */ } }
    x = {p0: cp(e), last: cp(e), ll0: ll(e), keo: false};
    if (VN.mode === "tudo") { VN.pts = [vnLL(x.ll0)]; vnXem(null); }
  });
  d.addEventListener(MV, e => {
    const p = cp(e), q = ll(e);
    if (!x) { VN.ht = q; vnXem(q); return; }                       // rê chuột: đường dây theo con trỏ
    if (!x.keo && p.distanceTo(x.p0) > 5) x.keo = true;
    if (!x.keo) return;
    if (VN.mode === "dg") { map.panBy([x.last.x - p.x, x.last.y - p.y], {animate: false}); x.last = p; return; }    // kéo để dời bản đồ
    if (VN.mode === "tudo") { const l = VN.pts[VN.pts.length - 1], pl = map.latLngToContainerPoint([l[1], l[0]]); if (pl.distanceTo(p) >= 3) { VN.pts.push(vnLL(q)); vnXem(null); } return; }
    if (VN.mode === "hcn" || VN.mode === "tron") { VN.neo = vnLL(x.ll0); vnXem(q); }
  });
  d.addEventListener(UP, e => {
    if (!x) return; const X = x; x = null; const q = ll(e);
    if (VN.mode === "tudo") { if (X.keo) vnXong(); else { VN.pts = []; vnXem(null); } return; }
    if (!X.keo) {                                                   // một lần nhấp; hai lần nhấp gần nhau ở đa giác: kết thúc
      const t = Date.now(), dup = VN.mode === "dg" && lanTruoc && t - lanTruoc.t < 350 && X.p0.distanceTo(lanTruoc.p) < 6;
      lanTruoc = {t, p: X.p0};
      if (dup) { vnXong(); return; }
      vnNhap(q); return;
    }
    if (VN.mode === "hcn" || VN.mode === "tron") { VN.neo = vnLL(X.ll0); vnHai(q); }
  });
  let lan = 0;
  d.addEventListener("wheel", e => { e.preventDefault(); e.stopPropagation(); const t = Date.now(); if (t - lan < 120) return; lan = t;
    map.setZoomAround(cp(e), map.getZoom() + (e.deltaY < 0 ? 1 : -1)); }, {passive: false});
  d.addEventListener("contextmenu", e => { e.preventDefault(); e.stopPropagation(); if (VN.mode === "dg") vnBoDinh(); });
  ["click", "dblclick"].concat(P ? ["mousedown", "mouseup", "mousemove", "touchstart", "touchmove", "touchend"] : []).forEach(k =>
    d.addEventListener(k, e => { if (k === "click" || k === "dblclick") e.preventDefault(); e.stopPropagation(); }, {passive: !/^(click|dblclick)$/.test(k)}));
  [DN, MV, UP].forEach(k => d.addEventListener(k, e => e.stopPropagation()));   // không lọt xuống tra cứu điểm, thêm điểm, kéo bản đồ của Leaflet
}
function vnNhap(q) {                                  // một lần nhấp lên bản đồ khi đang vẽ
  if (VN.mode === "dg") {
    if (VN.pts.length >= 3) { const f = VN.pts[0], p0 = map.latLngToContainerPoint([f[1], f[0]]), p = map.latLngToContainerPoint(q); if (p0.distanceTo(p) <= 8) { vnXong(); return; } }
    VN.pts.push(vnLL(q)); vnXem(q); return;
  }
  if (VN.mode === "hcn" || VN.mode === "tron") { if (!VN.neo) { VN.neo = vnLL(q); vnXem(q); } else vnHai(q); }
}
function vnHai(q) {                                   // chữ nhật, vòng tròn: điểm thứ hai
  const a = VN.neo, b = vnLL(q), pa = map.latLngToContainerPoint([a[1], a[0]]), pb = map.latLngToContainerPoint(q);
  if (pa.distanceTo(pb) < 4) return;
  try {
    if (VN.mode === "hcn") { const bb = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])]; vnHuyVe(true); vnTao([[vnHop(bb)]], "hcn"); }
    else { const r = Math.round(vnKC(a, b)); vnHuyVe(true); vnTao([[vnTron(a, r)]], "tron", null, {tam: a, r}); }
  } catch (e) { msg(e.message, "er", 5000); }
}
function vnXong() {                                   // kết thúc đa giác, nét tự do (Enter, nhấp đúp, nút Xong)
  const m = VN.mode; if (m !== "dg" && m !== "tudo") return;
  let pts = VN.pts.slice();
  const px = pts.map(q => { const p = map.latLngToContainerPoint([q[1], q[0]]); return [p.x, p.y]; });
  let idx = px.map((_, i) => i);
  if (m === "tudo") { const s = vnDP(px.map((p, i) => [p[0], p[1], i]), 1.5); idx = s.map(p => p[2]); }
  const giu = []; idx.forEach(i => { const l = giu[giu.length - 1]; if (l == null || Math.hypot(px[i][0] - px[l][0], px[i][1] - px[l][1]) >= 3) giu.push(i); });
  pts = giu.map(i => pts[i]);
  if (pts.length < 3) { msg(T("cần ít nhất 3 đỉnh"), "wa", 2500); if (m === "tudo") { VN.pts = []; vnXem(null); } return; }
  try { vnHuyVe(true); vnTao([[pts.concat([pts[0]])]], m); } catch (e) { msg(e.message, "er", 5000); }
}
function vnBoDinh() { if (VN.mode === "dg" && VN.pts.length) { VN.pts.pop(); vnXem(VN.ht); } else if ((VN.mode === "hcn" || VN.mode === "tron") && VN.neo) { VN.neo = null; vnXem(VN.ht); } }
function vnXem(q) {                                   // hình đang vẽ và số đo
  if (!VN.xem) return; VN.xem.clearLayers(); if (!VN.mode) return;
  const st = {pane: "vnXem", interactive: false, pmIgnore: true, color: VN_MAU, weight: 2.5}, pts = VN.pts.map(p => [p[1], p[0]]), qq = q ? [q.lat, q.lng] : null;
  let tt = "";
  if (VN.mode === "dg" || VN.mode === "tudo") {
    const all = qq && VN.mode === "dg" ? pts.concat([qq]) : pts;
    if (all.length >= 3) L.polygon(all, Object.assign({}, st, {weight: 0, fillOpacity: 0.12, fillColor: VN_MAU})).addTo(VN.xem);
    if (all.length >= 2) L.polyline(all, st).addTo(VN.xem);
    if (VN.mode === "dg") pts.forEach((p, i) => L.circleMarker(p, Object.assign({}, st, {radius: i ? 4 : 6, weight: 2, fillColor: "#fff", fillOpacity: 1})).addTo(VN.xem));
    const n = VN.pts.length, ring = all.map(p => [p[1], p[0]]);
    tt = VN.mode === "dg" ? T("{n} đỉnh", {n}) : "";
    if (ring.length >= 3) { const r = ring.concat([ring[0]]); tt += (tt ? " · " : "") + vnDT(vnHa([[r]])) + " · " + T("chu vi {p}", {p: vnDai(vnChuVi([[r]]))}); }
  } else if (VN.neo && qq) {
    const a = [VN.neo[1], VN.neo[0]];
    if (VN.mode === "hcn") { L.rectangle([a, qq], Object.assign({}, st, {fillOpacity: 0.12})).addTo(VN.xem);
      const bb = [Math.min(a[1], qq[1]), Math.min(a[0], qq[0]), Math.max(a[1], qq[1]), Math.max(a[0], qq[0])], w = vnKC([bb[0], (bb[1] + bb[3]) / 2], [bb[2], (bb[1] + bb[3]) / 2]), h = vnKC([a[1], bb[1]], [a[1], bb[3]]);
      tt = `${vnDai(w)} × ${vnDai(h)} · ${vnDT(vnHa([[vnHop(bb)]]))}`; }
    else { const r = vnKC(VN.neo, [qq[1], qq[0]]); L.circle(a, Object.assign({}, st, {radius: r, fillOpacity: 0.12})).addTo(VN.xem); L.polyline([a, qq], Object.assign({}, st, {weight: 1.5, dashArray: "4 4"})).addTo(VN.xem);
      tt = T("bán kính {r}", {r: vnDai(r)}) + " · " + vnDT(Math.PI * r * r / 1e4); }
  }
  const hd = vn$("vnHD"); if (!hd) return;
  hd.hidden = false;
  hd.innerHTML = `<b>${esc(T(VN_NUT[VN.mode]))}</b>: ${esc(T(VN_HD[VN.mode]))}` + (tt ? `<div class="vn-so">${esc(tt)}</div>` : "");
}
const VN_HD = {
  hcn: "nhấn giữ rồi kéo từ góc này sang góc kia, hoặc nhấp hai góc. Esc: huỷ.",
  dg: "nhấp từng đỉnh; nhấp đúp, nhấp lại đỉnh đầu hoặc Enter để khép vùng; Backspace hoặc chuột phải: bỏ đỉnh vừa đặt; kéo để dời bản đồ, lăn chuột để phóng. Esc: huỷ.",
  tron: "nhấn giữ ở tâm rồi kéo ra tới bán kính, hoặc nhấp tâm rồi nhấp mép. Esc: huỷ.",
  tudo: "nhấn giữ và vẽ đường bao như cầm bút; thả ra là khép vùng. Lăn chuột để phóng. Esc: huỷ."};
document.addEventListener("keydown", e => {
  if (!VN.mode) return;
  const t = e.target && e.target.tagName; if (t === "INPUT" || t === "TEXTAREA" || t === "SELECT") return;
  if (e.key === "Escape") { vnHuyVe(); e.preventDefault(); e.stopImmediatePropagation(); }
  else if (e.key === "Enter") { vnXong(); e.preventDefault(); e.stopImmediatePropagation(); }
  else if (e.key === "Backspace" || e.key === "Delete") { vnBoDinh(); e.preventDefault(); e.stopImmediatePropagation(); }
}, true);

/* ---------------- sửa đỉnh, bán kính ---------------- */
function vnSua(id) {
  const g = ST.vgop[id]; if (!g) return;
  if (!(map.pm && typeof L.PM !== "undefined")) { msg(T("chưa nạp được công cụ sửa đỉnh (Geoman): kiểm tra mạng rồi tải lại trang"), "wa", 5000); return; }
  vnHuyVe(true); if (VN.sua) vnSuaXong(false);
  VN.id = id;
  const lls = vgMP(g.geom).map(pg => pg.map(r => r.slice(0, -1).map(q => [q[1], q[0]])));
  const lay = L.polygon(lls.length === 1 ? lls[0] : lls, {color: "#0284c7", weight: 2.5, fillOpacity: 0.08, pmIgnore: false}).addTo(map);   // Geoman chế độ opt-in
  lay.pm.enable({allowSelfIntersection: false, snappable: false});
  VN.sua = {id, lay}; vnVe(); vnVeDS(); vnVeCT();
  msg(T("kéo các đỉnh để sửa; kéo điểm giữa cạnh để thêm đỉnh; nhấp chuột phải vào đỉnh để xoá đỉnh; xong bấm Lưu sửa"), "", 6000);
}
function vnSuaXong(luu) {
  const S = VN.sua; if (!S) return; VN.sua = null;
  try { S.lay.pm.disable(); } catch (e) { /* bỏ */ }
  const gj = S.lay.toGeoJSON().geometry; map.removeLayer(S.lay);
  if (luu) { const g = ST.vgop[S.id]; try { vnCapNhatHinh(S.id, vgMP(gj), g && g.hinh === "tron" ? {hinh: "dg", tam: null, r: null} : null); } catch (e) { msg(e.message, "er", 5000); } }
  vnVe(); vnVeDS(); vnVeCT();
}
function vnDoiR(r) {
  const g = vnG(); if (!g || g.hinh !== "tron" || !g.tam) return;
  r = +r; if (!(r > 1)) return;
  vnCapNhatHinh(g.id, [[vnTron(g.tam, r)]], {r: Math.round(r)});
}

/* ---------------- nhập tệp, toạ độ ---------------- */
function vnTenTT(p) { if (!p) return ""; for (const k of ["ten", "name", "Name", "NAME", "TEN", "ten_xa", "NAME_1", "NAME_2", "NAME_3", "title", "id"]) if (p[k] != null && String(p[k]).trim()) return String(p[k]).trim(); return ""; }
function vnChieuGJ(o) {                               // GeoJSON cũ có "crs": EPSG:3857 / UTM WGS 84 -> kinh vĩ độ
  const n = o && o.crs && o.crs.properties && String(o.crs.properties.name || ""); const m = n.match(/EPSG:{1,2}(\d+)/i);
  if (!m || /CRS84|4326/.test(n)) return null;
  const c = +m[1];
  if (c === 3857 || c === 900913 || c === 3785) return q => CORE.m2ll ? CORE.m2ll(q[0], q[1]) : proj4("EPSG:3857", "EPSG:4326", q);
  if ((c > 32600 && c <= 32660) || (c > 32700 && c <= 32760)) { const z = c % 100, s = c > 32700; return q => proj4(`+proj=utm +zone=${z}${s ? " +south" : ""} +datum=WGS84 +units=m +no_defs`, "EPSG:4326", q); }
  throw new Error(T("hệ toạ độ {c} chưa hỗ trợ: hãy lưu lại tệp ở WGS 84 (EPSG:4326)", {c: "EPSG:" + c}));
}
function vnTuGJ(o) {                                  // -> [{ten, mp}]
  const out = [], f = vnChieuGJ(o);
  const hinh = (geom, ten) => {
    if (!geom) return;
    if (geom.type === "GeometryCollection") { (geom.geometries || []).forEach(g => hinh(g, ten)); return; }
    let mp = geom.type === "Polygon" ? [geom.coordinates] : geom.type === "MultiPolygon" ? geom.coordinates : null; if (!mp) return;
    if (f) mp = mp.map(pg => pg.map(r => r.map(f)));
    out.push({ten, mp: mp.map(pg => pg.map(r => r.map(q => [+q[0], +q[1]])))});
  };
  if (o.type === "FeatureCollection") (o.features || []).forEach(ft => hinh(ft.geometry, vnTenTT(ft.properties)));
  else if (o.type === "Feature") hinh(o.geometry, vnTenTT(o.properties));
  else hinh(o, "");
  return out;
}
function vnTuKML(txt) {
  const x = new DOMParser().parseFromString(txt, "application/xml"); if (x.getElementsByTagName("parsererror").length) throw new Error(T("tệp KML hỏng"));
  const by = (e, t) => [...e.getElementsByTagName(t)], toaDo = s => s.trim().split(/\s+/).map(p => p.split(",").map(Number)).filter(q => q.length >= 2 && isFinite(q[0]) && isFinite(q[1])).map(q => [q[0], q[1]]);
  const vong = (pg, t) => by(pg, t).map(b => { const c = by(b, "coordinates")[0]; return c ? toaDo(c.textContent) : []; }).filter(r => r.length >= 3);
  const out = [], pms = by(x, "Placemark");
  (pms.length ? pms : [x.documentElement]).forEach(pm => {
    const nm = by(pm, "name")[0], mp = by(pm, "Polygon").map(pg => vong(pg, "outerBoundaryIs").concat(vong(pg, "innerBoundaryIs"))).filter(pg => pg.length);
    if (mp.length) out.push({ten: nm ? nm.textContent.trim() : "", mp});
  });
  return out;
}
async function vnInflate(u8) {
  if (typeof DecompressionStream === "undefined") throw new Error(T("trình duyệt không giải nén được ZIP (thiếu DecompressionStream)"));
  const ds = new DecompressionStream("deflate-raw"), w = ds.writable.getWriter(), viet = w.write(u8).then(() => w.close());
  const r = ds.readable.getReader(), ch = []; let n = 0;
  for (;;) { const {done, value} = await r.read(); if (done) break; ch.push(value); n += value.length; }
  await viet; const out = new Uint8Array(n); let o = 0; ch.forEach(c => { out.set(c, o); o += c.length; }); return out;
}
async function vnGiaiZip(ab) {                        // ZIP -> {tên tệp: Uint8Array}; nén 0 (stored) hoặc 8 (deflate)
  const u = new Uint8Array(ab), dv = new DataView(u.buffer, u.byteOffset, u.byteLength); let e = -1;
  for (let i = u.length - 22; i >= Math.max(0, u.length - 65557); i--) if (dv.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error(T("không phải tệp ZIP"));
  const n = dv.getUint16(e + 10, true), out = {}; let p = dv.getUint32(e + 16, true);
  for (let k = 0; k < n && dv.getUint32(p, true) === 0x02014b50; k++) {
    const pp = dv.getUint16(p + 10, true), csz = dv.getUint32(p + 20, true), fl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), lo = dv.getUint32(p + 42, true);
    const ten = new TextDecoder().decode(u.subarray(p + 46, p + 46 + fl)); p += 46 + fl + xl + cl;
    if (/\/$/.test(ten) || /(^|\/)__MACOSX\//.test(ten)) continue;
    const d0 = lo + 30 + dv.getUint16(lo + 26, true) + dv.getUint16(lo + 28, true), data = u.subarray(d0, d0 + csz);
    out[ten] = pp === 0 ? data : pp === 8 ? await vnInflate(data) : null;
  }
  return out;
}
function vnDBF(u8, cpg) {                             // tên từng bản ghi (cột name/ten/...), để đặt tên khi tách
  try {
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), nr = dv.getUint32(4, true), hl = dv.getUint16(8, true), rl = dv.getUint16(10, true), cot = [];
    for (let o = 32, x = 1; o < hl - 1 && u8[o] !== 0x0d; o += 32) { const ten = new TextDecoder().decode(u8.subarray(o, o + 11)).replace(/\0.*$/, ""), l = u8[o + 16]; cot.push({ten, x, l}); x += l; }
    const c = ["ten", "name", "NAME", "TEN", "Name", "NAME_3", "NAME_2", "NAME_1"].map(k => cot.find(q => q.ten === k)).find(Boolean) || cot.find(q => /name|ten/i.test(q.ten)); if (!c) return [];
    let td; try { td = new TextDecoder(/1251/.test(cpg || "") ? "windows-1251" : /1258/.test(cpg || "") ? "windows-1258" : "utf-8"); } catch (e) { td = new TextDecoder(); }
    const out = []; for (let i = 0; i < nr; i++) { const r0 = hl + i * rl; out.push(td.decode(u8.subarray(r0 + c.x, r0 + c.x + c.l)).trim()); }
    return out;
  } catch (e) { return []; }
}
function vnTuSHP(u8, prj, ten) {                      // Shapefile đa giác (kiểu 5, 15, 25) -> [{ten, mp}]
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  if (u8.byteLength < 100 || dv.getInt32(0, false) !== 9994) throw new Error(T("tệp .shp hỏng"));
  const kieu = dv.getInt32(32, true); if (![5, 15, 25].includes(kieu)) throw new Error(T("Shapefile không phải đa giác (kiểu {k})", {k: kieu}));
  const end = Math.min(dv.getInt32(24, false) * 2, u8.byteLength), out = []; let p = 100, i = 0;
  while (p + 12 <= end) {
    const clen = dv.getInt32(p + 4, false) * 2, r0 = p + 8; p = r0 + clen;
    if (dv.getInt32(r0, true) === 0) { i++; continue; }
    const np = dv.getInt32(r0 + 36, true), nq = dv.getInt32(r0 + 40, true), parts = [];
    for (let k = 0; k < np; k++) parts.push(dv.getInt32(r0 + 44 + 4 * k, true));
    const q0 = r0 + 44 + 4 * np, mp = [];
    for (let k = 0; k < np; k++) {
      const r = []; for (let j = parts[k]; j < (k + 1 < np ? parts[k + 1] : nq); j++) r.push([dv.getFloat64(q0 + 16 * j, true), dv.getFloat64(q0 + 16 * j + 8, true)]);
      if (r.length < 4) continue;
      if (vnDtCo(r) < 0 || !mp.length) mp.push([r]); else mp[mp.length - 1].push(r);     // vòng ngoài theo chiều kim đồng hồ, lỗ ngược lại
    }
    if (mp.length) out.push({ten: (ten && ten[i]) || "", mp}); i++;
  }
  let f = null;
  if (prj && /PROJCS|PROJCRS/i.test(prj)) { try { const t = proj4(prj, "EPSG:4326"); f = q => t.forward(q); } catch (e) { throw new Error(T("không đọc được hệ toạ độ trong tệp .prj: hãy lưu lại tệp ở WGS 84 (EPSG:4326)")); } }
  else if (!prj) { const b = vnBL([].concat(...out.map(o => o.mp))); if (b[0] < -180.5 || b[2] > 180.5 || b[1] < -90.5 || b[3] > 90.5) throw new Error(T("thiếu tệp .prj và toạ độ không phải kinh vĩ độ: hãy kèm .prj hoặc lưu ở WGS 84")); }
  return f ? out.map(o => ({ten: o.ten, mp: o.mp.map(pg => pg.map(r => r.map(f)))})) : out;
}
function vnWKT(s) {
  const m = s.trim().match(/^(MULTIPOLYGON|POLYGON)\s*(?:ZM|Z|M)?\s*(\(.*\))\s*;?$/is); if (!m) return null;
  const t = m[2]; let i = 0;
  const doc = () => { while (/\s/.test(t[i])) i++;
    if (t[i] === "(") { i++; const a = []; for (;;) { a.push(doc()); while (/\s/.test(t[i])) i++; if (t[i] === ",") { i++; continue; } if (t[i] === ")") { i++; break; } throw new Error(T("WKT hỏng")); } return a; }
    const j = i; while (i < t.length && t[i] !== "," && t[i] !== ")") i++; return t.slice(j, i).trim().split(/\s+/).map(Number); };
  const v = doc(), mp = /^MULTI/i.test(m[1]) ? v : [v];
  return mp.map(pg => pg.map(r => r.map(q => [q[0], q[1]])));
}
function vnTuChu(s) {                                 // dán: GeoJSON, WKT, hộp "Tây Nam Đông Bắc", hoặc danh sách "vĩ độ, kinh độ"
  s = String(s || "").trim(); if (!s) throw new Error(T("chưa nhập gì"));
  if (/^[{[]/.test(s)) return vnTuGJ(JSON.parse(s));
  if (/^\s*<\?xml|<kml/i.test(s)) return vnTuKML(s);
  const w = vnWKT(s); if (w) return [{ten: "", mp: w}];
  const dong = s.split(/\n|;/).map(l => (l.match(/-?\d+(?:\.\d+)?/g) || []).map(Number)).filter(a => a.length);
  if (dong.length === 1 && dong[0].length === 4) {
    const [a, b, c, d] = dong[0]; if (!(a < c && b < d)) throw new Error(T("hộp bao phải theo thứ tự Tây, Nam, Đông, Bắc"));
    return [{ten: "", mp: [[vnHop([a, b, c, d])]], hop: true}];
  }
  const cap = dong.length === 1 && dong[0].length >= 6 && dong[0].length % 2 === 0 ? Array.from({length: dong[0].length / 2}, (_, k) => dong[0].slice(2 * k, 2 * k + 2)) : dong;
  if (cap.length < 3 || cap.some(a => a.length !== 2)) throw new Error(T("không hiểu toạ độ: dùng 4 số Tây Nam Đông Bắc, hoặc mỗi dòng một cặp vĩ độ, kinh độ (ít nhất 3 dòng), hoặc WKT, GeoJSON"));
  const lonTruoc = cap.some(a => Math.abs(a[0]) > 90);
  const r = cap.map(a => lonTruoc ? [a[0], a[1]] : [a[1], a[0]]);
  return [{ten: "", mp: [[r.concat([r[0]])]]}];
}
async function vnDocTep(f) {                          // -> [{ten, mp}]
  const ext = (f.name.match(/\.([^.]+)$/) || [])[1] || "", e = ext.toLowerCase();
  const fr = k => new Promise((ok, loi) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => loi(r.error); k ? r.readAsText(f) : r.readAsArrayBuffer(f); });
  const chu = () => f.text ? f.text() : fr(1), ab = () => f.arrayBuffer ? f.arrayBuffer() : fr(0);
  if (e === "geojson" || e === "json") return vnTuGJ(JSON.parse(await chu()));
  if (e === "kml") return vnTuKML(await chu());
  if (e === "shp") return vnTuSHP(new Uint8Array(await ab()), null);
  if (e === "kmz" || e === "zip") {
    const z = await vnGiaiZip(await ab()), ks = Object.keys(z), td = u => new TextDecoder().decode(u);
    const shp = ks.filter(k => /\.shp$/i.test(k));
    if (shp.length) { const out = [];
      shp.forEach(k => { const goc = k.replace(/\.shp$/i, ""), lay = x => ks.find(q => q.toLowerCase() === (goc + x).toLowerCase());
        const prj = lay(".prj") ? td(z[lay(".prj")]) : null, cpg = lay(".cpg") ? td(z[lay(".cpg")]) : "", dbf = lay(".dbf") ? vnDBF(z[lay(".dbf")], cpg) : [];
        vnTuSHP(z[k], prj, dbf).forEach(o => out.push(Object.assign(o, {ten: o.ten || goc.split("/").pop()}))); });
      return out; }
    const kml = ks.find(k => /\.kml$/i.test(k)); if (kml) return vnTuKML(td(z[kml]));
    const gj = ks.find(k => /\.(geo)?json$/i.test(k)); if (gj) return vnTuGJ(JSON.parse(td(z[gj])));
    throw new Error(T("trong ZIP không có .shp, .kml hay .geojson"));
  }
  return vnTuChu(await chu());
}
async function vnNhapTep(files) {
  let n = 0;
  for (const f of [...files]) {
    try {
      const ds = await vnDocTep(f); if (!ds.length) throw new Error(T("tệp không có đa giác nào"));
      const goc = f.name.replace(/\.[^.]+$/, "");
      if (VN.o.tach && ds.length > 1) {
        if (ds.length > 300) throw new Error(T("tệp có {n} đa giác: quá nhiều để tách, bỏ chọn tách", {n: ds.length}));
        ds.forEach((d, k) => { vnTao(d.mp, "tep", d.ten || `${goc} ${k + 1}`, {nguon: f.name}, {im: true}); n++; });
      } else { vnTao([].concat(...ds.map(d => d.mp)), "tep", ds.length === 1 && ds[0].ten ? ds[0].ten : goc, {nguon: f.name}, {im: true}); n++; }
    } catch (e) { msg(T("không đọc được {f}: {e}", {f: f.name, e: e.message || String(e)}), "er", 7000); }
  }
  if (n) { vnSauDoi(true); vnDen(VN.id); msg(T("đã nhập {n} vùng", {n}), "ok", 3000); }
  return n;
}
function vnTuKhung() {
  const b = map.getBounds(); try { vnTao([[vnHop([b.getWest(), b.getSouth(), b.getEast(), b.getNorth()])]], "khung"); } catch (e) { msg(e.message, "er", 5000); }
}
function vnTuO() {                                    // ô dán toạ độ, WKT, GeoJSON
  try { const ds = vnTuChu(vn$("vnChu").value), g = vnTao([].concat(...ds.map(d => d.mp)), ds[0] && ds[0].hop ? "hcn" : "chu", ds.length === 1 && ds[0].ten ? ds[0].ten : null);
        vnDen(g.id); vn$("vnChu").value = ""; }
  catch (e) { msg(e.message || String(e), "er", 6000); }
}

/* ---------------- bảng điều khiển, nút trên bản đồ ---------------- */
(function vnDung320() {
  const st = document.createElement("style");
  st.textContent = `.ctl320{background:#fff;border-radius:6px;box-shadow:0 1px 5px rgba(0,0,0,.35);padding:3px;display:flex;gap:3px;align-items:center}
    .ctl320 button{width:30px;height:30px;min-width:30px;padding:0;display:inline-flex;align-items:center;justify-content:center}
    .ctl320 svg,#vnP .vn-cc svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;flex:none}
    .ctl320 .vn-bay{display:flex;gap:3px}.ctl320 .vn-bay[hidden]{display:none}
    .ctl320 button.on,#vnP .vn-cc button.on{background:#ede9fe;border-color:#7c3aed;color:#4c1d95}
    #vnBat{position:absolute;inset:0;z-index:650;cursor:crosshair;touch-action:none;background:transparent}#vnBat[hidden]{display:none}
    #vnP{width:440px}#vnP .vn-cc{display:flex;flex-wrap:wrap;gap:3px;margin:4px 0}#vnP .vn-cc button{display:inline-flex;align-items:center;gap:4px;padding:3px 7px}
    #vnHD{background:#f5f3ff;border:1px solid #ddd6fe;border-radius:6px;padding:5px 7px;margin:4px 0;line-height:1.4}#vnHD .vn-so{font-weight:600;color:#4c1d95;margin-top:2px}
    #vnNutVe{display:flex;gap:4px;margin:2px 0}#vnNutVe[hidden]{display:none}
    #vnDS{margin:4px 0;max-height:170px;overflow:auto;border:1px solid var(--ln);border-radius:6px}#vnDS:empty{display:none}
    #vnDS .vn-h{display:flex;align-items:center;gap:6px;padding:3px 6px;cursor:pointer;border-bottom:1px solid #f2f4f7}#vnDS .vn-h:last-child{border-bottom:0}
    #vnDS .vn-h.on{background:#f5f3ff}#vnDS .vn-h i{width:11px;height:11px;border:2px solid;border-radius:3px;flex:none}
    #vnDS .vn-h b{flex:1;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#vnDS .vn-h span{color:var(--mu);font-variant-numeric:tabular-nums;white-space:nowrap}
    #vnDS .vn-h button{padding:0 5px;min-width:0;font-size:12px}
    #vnCT .vn-so2{font-variant-numeric:tabular-nums;line-height:1.5}#vnCT input[type=text]{flex:1;min-width:0}#vnCT input[type=number]{width:90px}
    #vnDung{display:grid;grid-template-columns:repeat(3,1fr);gap:3px;margin:3px 0}#vnDung button{text-align:left;padding:3px 6px}#vnDung button.can{color:#98a2b3}
    #vnPhuTT.ngoai{color:#b54708}#vnPhuTT.het{color:#067647}#vnChu{width:100%;min-height:54px;font:12px/1.35 ui-monospace,Consolas,monospace;box-sizing:border-box}
    #vnP .vn-tt{font-size:11px;color:var(--mu)}#vnP input[type=checkbox]{min-height:0;margin:0 4px 0 0;vertical-align:middle}#vnP input[type=color]{min-height:0;width:34px;height:24px;padding:0 2px}
    .ctl320 button{min-height:30px}`;
  document.head.appendChild(st);
  const cha = vn$("map") || document.body;
  const nut = (k, t) => `<button type="button" data-ve="${k}">${VN_IC[k]}<span data-t="h_${k}"></span></button>`;
  cha.insertAdjacentHTML("beforeend", `<div id="vnP" class="pn27" hidden data-noi18n>
  <div class="vg-dau"><b data-t="tieu"></b><span style="margin-left:auto"></span><button id="vnThu" type="button">–</button><button id="vnDong" type="button">×</button></div>
  <div class="mu sm" data-t="gt"></div>
  <div class="vn-cc" id="vnCC">${["hcn", "dg", "tron", "tudo", "khung"].map(k => nut(k)).join("")}<button type="button" id="vnNhapB">${VN_IC.tep}<span data-t="h_tep"></span></button></div>
  <div id="vnHD" hidden></div>
  <div id="vnNutVe" hidden><button type="button" id="vnXongB" class="on"></button><button type="button" id="vnBoB"></button><button type="button" id="vnHuyB"></button></div>
  <div id="vnBody">
    <details id="vnChuW"><summary data-t="chuTieu"></summary>
      <textarea id="vnChu" spellcheck="false"></textarea>
      <div class="row"><button type="button" id="vnChuB"></button><span class="vn-tt" data-t="chuGT"></span></div></details>
    <div class="row"><label><input type="checkbox" id="vnTuDat"> <span data-t="tuDat"></span></label></div>
    <div class="row"><label><input type="checkbox" id="vnHien"> <span data-t="hien"></span></label> <label><input type="checkbox" id="vnTach"> <span data-t="tach"></span></label></div>
    <div id="vnDS"></div>
    <div id="vnCT"></div>
    <div class="row"><button type="button" id="vnGeoAll"></button><button type="button" id="vnKMLAll"></button></div>
  </div>
</div>`);
  const P = vn$("vnP");
  if (window.L && L.DomEvent) { L.DomEvent.disableClickPropagation(P); L.DomEvent.disableScrollPropagation(P); }
  { const dau = P.querySelector(".vg-dau"); let s = null;
    dau.addEventListener("mousedown", e => { if (e.target.closest("button")) return; s = {x: e.clientX, y: e.clientY, l: P.offsetLeft, t: P.offsetTop}; e.preventDefault(); });
    document.addEventListener("mousemove", e => { if (!s) return; P.style.left = Math.max(0, s.l + e.clientX - s.x) + "px"; P.style.top = Math.max(0, s.t + e.clientY - s.y) + "px"; });
    document.addEventListener("mouseup", () => { s = null; }); }
  const tep = document.createElement("input"); tep.type = "file"; tep.id = "vnTep"; tep.multiple = true; tep.hidden = true;
  tep.accept = ".geojson,.json,.kml,.kmz,.zip,.shp,.wkt,.txt"; document.body.appendChild(tep);
  tep.onchange = async () => { const fs = [...tep.files]; tep.value = ""; if (fs.length) await vnNhapTep(fs); };
  vn$("vnDong").onclick = () => vnMo(false);
  vn$("vnThu").onclick = () => { const b = vn$("vnBody"); b.hidden = !b.hidden; vn$("vnThu").textContent = b.hidden ? "+" : "–"; };
  P.querySelectorAll("#vnCC [data-ve]").forEach(b => { b.onclick = () => vnLam(b.dataset.ve); });
  vn$("vnNhapB").onclick = () => vnLam("tep");
  vn$("vnXongB").onclick = () => { if (VN.mode === "dg" || VN.mode === "tudo") vnXong(); };
  vn$("vnBoB").onclick = vnBoDinh; vn$("vnHuyB").onclick = () => vnHuyVe();
  vn$("vnChuB").onclick = vnTuO;
  vn$("vnTuDat").onchange = () => { VN.o.tuDat = vn$("vnTuDat").checked; vnLuuO(); };
  vn$("vnHien").onchange = () => { VN.o.hien = vn$("vnHien").checked; vnLuuO(); vnVe(); };
  vn$("vnTach").onchange = () => { VN.o.tach = vn$("vnTach").checked; vnLuuO(); };
  vn$("vnGeoAll").onclick = () => vnGeo(true); vn$("vnKMLAll").onclick = () => vnKML(true);
  vn$("vnDS").addEventListener("click", e => {
    const h = e.target.closest("[data-id]"); if (!h) return; const id = h.dataset.id, a = e.target.closest("[data-a]");
    if (a && a.dataset.a === "den") vnDen(id); else if (a && a.dataset.a === "xoa") { vnXoa(id); return; }
    VN.id = id; ST.vnc = id; save(); vnVe(); vnVeDS(); vnVeCT();
  });
  vn$("vnCT").addEventListener("click", e => {
    const b = e.target.closest("[data-c]"); if (!b) return; const g = vnG(); if (!g) return; const c = b.dataset.c;
    if (c === "pv") vnDatPV(g.id); else if (c === "den") vnDen(g.id); else if (c === "sua") vnSua(g.id); else if (c === "luu") vnSuaXong(true); else if (c === "huy") vnSuaXong(false);
    else if (c === "geo") vnGeo(false); else if (c === "kml") vnKML(false); else if (c === "xoa") vnXoa(g.id); else if (c === "s2o0") vnDung("s2o");
  });
  vn$("vnCT").addEventListener("change", e => {
    const g = vnG(); if (!g) return;
    if (e.target.id === "vnTen") { const t = e.target.value.trim(); if (t) { g.ten = t; g.ten_tu = false; save(); xgNapPV(); vnVe(); vnVeDS(); } }
    else if (e.target.id === "vnR") { try { vnDoiR(e.target.value); } catch (x) { msg(x.message, "er", 4000); } }
    else if (e.target.id === "vnMau") { g.mau = e.target.value; save(); vnVe(); vnVeDS(); }
  });
  vn$("vnCT").addEventListener("click", e => { const b = e.target.closest("[data-dung]"); if (b) vnDung(b.dataset.dung); });
  // nút trên bản đồ, ngay dưới ô tìm xã
  const Ctl320 = L.Control.extend({options: {position: "topleft"}, onAdd() {
    const d = L.DomUtil.create("div", "ctl320");
    d.innerHTML = `<button type="button" id="vnCtl">${VN_IC.but}</button><div class="vn-bay" id="vnBay" hidden>` +
      ["hcn", "dg", "tron", "tudo", "khung", "tep", "bang"].map(k => `<button type="button" data-bay="${k}">${VN_IC[k]}</button>`).join("") + "</div>";
    L.DomEvent.disableClickPropagation(d); L.DomEvent.disableScrollPropagation(d); return d; }});
  new Ctl320().addTo(map);
  vn$("vnCtl").onclick = () => { const b = vn$("vnBay"); b.hidden = !b.hidden; vn$("vnCtl").classList.toggle("on", !b.hidden); };
  document.querySelectorAll("#vnBay [data-bay]").forEach(b => { b.onclick = () => { const k = b.dataset.bay; if (k === "bang") vnMo(); else vnLam(k); }; });
  const t = $("bVNC"); if (t) t.onclick = () => vnMo();
  const gop = $("bGop"); if (gop && !$("bVeVung")) { gop.insertAdjacentHTML("afterend", `<button id="bVeVung" type="button" data-noi18n></button>`); $("bVeVung").onclick = () => { vnMo(true); }; }
  VN.id = ST.vnc && ST.vgop && ST.vgop[ST.vnc] ? ST.vnc : (vnDS().slice(-1)[0] || {}).id || null;
  vnChu(); vnVe();
})();
function vnLam(k) {                                    // nút công cụ: vẽ, khung nhìn, nhập tệp
  if (k === "khung") { vnHuyVe(true); vnTuKhung(); return; }
  if (k === "tep") { vnHuyVe(true); vn$("vnTep").click(); return; }
  if (VN.mode === k) { vnHuyVe(); return; }
  vnBat(k);
}
function vnMo(on) {
  const P = vn$("vnP"); P.hidden = on === false ? true : on === true ? false : !P.hidden;
  const t = $("bVNC"); if (t) t.classList.toggle("on", !P.hidden);
  if (P.hidden) { vnHuyVe(true); if (VN.sua) vnSuaXong(false); return; }
  vnChu(); vnVeNut(); vnVeDS(); vnVeCT();
}
function vnVeNut() {                                   // nút đang bật, dòng hướng dẫn, nút Xong / Bỏ đỉnh / Huỷ
  document.querySelectorAll("#vnCC [data-ve], #vnBay [data-bay]").forEach(b => b.classList.toggle("on", (b.dataset.ve || b.dataset.bay) === VN.mode));
  const nv = vn$("vnNutVe"); if (!nv) return;
  nv.hidden = !VN.mode; vn$("vnXongB").hidden = !(VN.mode === "dg" || VN.mode === "tudo"); vn$("vnBoB").hidden = !(VN.mode === "dg" || VN.mode === "hcn" || VN.mode === "tron");
  vn$("vnBody").hidden = !!VN.mode || vn$("vnThu").textContent === "+";
  if (!VN.mode) vn$("vnHD").hidden = true;
}
function vnVeDS() {
  const e = vn$("vnDS"); if (!e) return; const ds = vnDS();
  if (VN.id && !ds.some(g => g.id === VN.id)) VN.id = (ds.slice(-1)[0] || {}).id || null;
  e.innerHTML = ds.map(g => `<div class="vn-h${g.id === VN.id ? " on" : ""}" data-id="${g.id}"><i style="border-color:${esc(g.mau || VN_MAU)}"></i><b title="${esc(g.ten)}">${esc(g.ten)}</b>` +
    `<span>${esc(T(VN_HINH[g.hinh] || g.hinh || ""))} · ${vnDT(g.ha)}</span><button type="button" data-a="den" title="${esc(T("bay tới vùng"))}">⤢</button><button type="button" data-a="xoa" title="${esc(T("xoá vùng"))}">×</button></div>`).join("");
  if (!ds.length) e.innerHTML = "";
}
async function vnVeCT() {                              // chi tiết vùng đang chọn và các nút dùng vùng
  const e = vn$("vnCT"); if (!e) return; const g = vnG();
  if (!g) { e.innerHTML = `<div class="mu sm">${esc(T("Chưa có vùng nghiên cứu: bấm một kiểu vẽ ở trên rồi vẽ ngay trên bản đồ, hoặc nhập tệp."))}</div>`; return; }
  const mp = vgMP(g.geom), dinh = mp.reduce((s, pg) => s + pg.reduce((a, r) => a + r.length - 1, 0), 0), b = g.bl, c = [(b[1] + b[3]) / 2, (b[0] + b[2]) / 2];
  const rong = vnKC([b[0], c[0]], [b[2], c[0]]), cao = vnKC([c[1], b[1]], [c[1], b[3]]), sua = VN.sua && VN.sua.id === g.id;
  const pvLa = (typeof HQ !== "undefined" && HQ.o && HQ.o.vung === "gop:" + g.id);
  const CONG = [["s2o", "S2 trực tuyến", 0], ["hq", "Hồi quy chỉ số", 0], ["bo", "Tạo bộ điểm", 0], ["xb", "Xuất bản đồ", 0], ["tg", "Xếp tầng", 0],
                ["gs", "Giám sát", 0], ["vung", "Chọn vùng", 0], ["pl", "Phân loại", 0], ["tk", "Lớp phủ", 0], ["cd", "Thay đổi", 0]];   // bản 3.24: mọi công cụ có nguồn trực tuyến
  e.innerHTML = `<div class="row" style="margin-top:6px"><span data-t2>${esc(T("Tên"))}</span><input type="text" id="vnTen" value="${esc(g.ten)}"><input type="color" id="vnMau" value="${esc(g.mau || VN_MAU)}" title="${esc(T("màu viền"))}"></div>
    <div class="vn-so2">${esc(T("Diện tích {a} · chu vi {p} · {n} đỉnh · {w} × {h}", {a: vnDT(g.ha), p: vnDai(vnChuVi(mp)), n: dinh, w: vnDai(rong), h: vnDai(cao)}))}<br>
      <span class="vn-tt">${esc(T("Tâm {la}, {lo} · {k}", {la: c[0].toFixed(5), lo: c[1].toFixed(5), k: T(VN_HINH[g.hinh] || g.hinh || "")}))}${g.nguon ? " · " + esc(g.nguon) : ""}</span></div>
    ${g.hinh === "tron" && g.tam ? `<div class="row"><span>${esc(T("Bán kính (m)"))}</span><input type="number" id="vnR" min="10" step="10" value="${g.r || ""}"></div>` : ""}
    <div id="vnPhuTT" class="sm"></div>
    <div class="row">${sua ? `<button type="button" data-c="luu" class="on">${esc(T("Lưu sửa"))}</button><button type="button" data-c="huy">${esc(T("Huỷ sửa"))}</button>` :
      `<button type="button" data-c="pv" class="on" title="${esc(T("đặt vùng này làm phạm vi ở Chọn vùng, Phân loại, Lớp phủ, Thay đổi, Hồi quy chỉ số, S2 trực tuyến, Tạo bộ điểm, Xuất bản đồ, Xếp tầng"))}">${esc(T("Đặt làm phạm vi ở mọi công cụ"))}</button>`}
      <button type="button" data-c="den">⤢ ${esc(T("Đến"))}</button><button type="button" data-c="sua"${sua ? " disabled" : ""}>✎ ${esc(T("Sửa đỉnh"))}</button></div>
    ${pvLa ? `<div class="vn-tt">✓ ${esc(T("đang là phạm vi của các công cụ"))}</div>` : ""}
    <div class="sm" style="margin-top:4px"><b>${esc(T("Dùng vùng này cho"))}</b></div>
    <div id="vnDung">${CONG.map(([k, t, can]) => `<button type="button" data-dung="${k}"${can ? " data-can" : ""}>${esc(T(t))}</button>`).join("")}</div>
    <div class="row"><button type="button" data-c="geo">GeoJSON</button><button type="button" data-c="kml">KML</button><button type="button" data-c="xoa">× ${esc(T("Xoá"))}</button></div>`;
  const kmV = rong * cao / 1e6, tt = [];
  if (kmV > 40000) tt.push(T("hộp bao {a} km²: rộng hơn giới hạn S2 trực tuyến (40 000 km²); Hồi quy chỉ số vẫn chạy trên lưới thô", {a: Math.round(kmV).toLocaleString(LANG)}));
  const ph = await vnPhu(g); if (vnG() !== g) return;
  const el = vn$("vnPhuTT"); if (!el) return;
  if (ph === "ngoai") { el.className = "sm ngoai";
    el.innerHTML = esc(T("Vùng nằm ngoài bộ dữ liệu sẵn có: mọi công cụ dùng nguồn trực tuyến (Sentinel-2, Landsat, HLS, MODIS, Sentinel-1, Sentinel-3, Sentinel-5P; lớp phủ ESA WorldCover, Esri LULC). Riêng embedding, PC chuỗi năm và các lớp riêng của bộ dữ liệu chỉ có trong vùng bộ dữ liệu.")) +
      ` <button type="button" data-c="s2o0">🛰 ${esc(T("Tạo ảnh S2 trực tuyến cho vùng"))}</button>`;
  }
  else if (ph === "mot") { el.className = "sm"; el.textContent = T("Vùng nằm một phần trong bộ dữ liệu sẵn có: phần ngoài chỉ có nguồn trực tuyến."); }
  else if (ph === "het") { el.className = "sm het"; el.textContent = T("Vùng nằm trong bộ dữ liệu sẵn có: mọi công cụ dùng được."); }
  else el.className = "sm";
  if (tt.length) el.insertAdjacentHTML("beforeend", `<div class="vn-tt">${tt.map(esc).join("<br>")}</div>`);
}
function vnChu() {                                     // chữ theo ngôn ngữ
  const w = vn$("vnP"); if (!w) return; const t = (k, s) => w.querySelectorAll(`[data-t="${k}"]`).forEach(e => { e.textContent = s; });
  t("tieu", "⠿ " + T("Vùng nghiên cứu"));
  t("gt", T("Vẽ vùng ở bất kỳ đâu trên Trái Đất ngay trên bản đồ, hoặc nhập tệp; vùng lưu lại là phạm vi ở mọi công cụ, thay cho tìm xã, tỉnh hay khung nhìn."));
  Object.keys(VN_NUT).forEach(k => t("h_" + k, T(VN_NUT[k])));
  t("chuTieu", T("Dán toạ độ, WKT hoặc GeoJSON")); t("chuGT", T("4 số: Tây Nam Đông Bắc; hoặc mỗi dòng một cặp vĩ độ, kinh độ"));
  t("tuDat", T("vẽ xong thì đặt làm phạm vi ở mọi công cụ")); t("hien", T("hiện các vùng trên bản đồ")); t("tach", T("nhập tệp: mỗi đa giác một vùng"));
  vn$("vnChuB").textContent = T("Tạo vùng"); vn$("vnXongB").textContent = "✓ " + T("Xong"); vn$("vnBoB").textContent = "↶ " + T("Bỏ đỉnh"); vn$("vnHuyB").textContent = "✕ " + T("Huỷ");
  vn$("vnGeoAll").textContent = T("Mọi vùng: GeoJSON"); vn$("vnKMLAll").textContent = T("Mọi vùng: KML");
  vn$("vnThu").title = T("thu gọn / mở rộng bảng"); vn$("vnDong").title = T("đóng");
  vn$("vnTuDat").checked = VN.o.tuDat; vn$("vnHien").checked = VN.o.hien; vn$("vnTach").checked = VN.o.tach;
  vn$("vnChu").placeholder = "47.55 43.80 47.90 44.05\n43.93, 47.71\nPOLYGON((47.6 43.9, 47.8 43.9, 47.7 44.0, 47.6 43.9))";
  const TT = {hcn: "Vẽ hình chữ nhật", dg: "Vẽ đa giác", tron: "Vẽ vòng tròn", tudo: "Vẽ tự do (như cầm bút)", khung: "Lấy khung nhìn hiện tại làm vùng",
              tep: "Nhập vùng từ tệp GeoJSON, KML, KMZ, Shapefile (ZIP) hoặc .shp", bang: "Bảng các vùng nghiên cứu"};
  document.querySelectorAll("#vnBay [data-bay]").forEach(b => { b.title = T(TT[b.dataset.bay]); });
  w.querySelectorAll("#vnCC [data-ve]").forEach(b => { b.title = T(TT[b.dataset.ve]); }); vn$("vnNhapB").title = T(TT.tep);
  const c = vn$("vnCtl"); if (c) c.title = T("Vẽ vùng nghiên cứu ngay trên bản đồ");
  const bv = $("bVeVung"); if (bv) { bv.textContent = "✏ " + T("Vẽ vùng nghiên cứu…"); bv.title = T("vẽ vùng bất kỳ trên bản đồ thay cho chọn xã: chữ nhật, đa giác, vòng tròn, tự do, nhập tệp"); }
  const tb = $("bVNC"); if (tb) tb.title = T("Vẽ vùng nghiên cứu ở bất kỳ đâu trên bản đồ (chữ nhật, đa giác, vòng tròn, tự do) hoặc nhập tệp; dùng làm phạm vi ở mọi công cụ");
  if (VN.mode) vnXem(VN.ht);
}

/* ---------------- nối vào các phần cũ ---------------- */
const _xgNapPV320 = xgNapPV;
xgNapPV = function () {                               // thêm vùng vào ô phạm vi của Chọn vùng; nhãn vùng nghiên cứu khác vùng gộp xã
  _xgNapPV320.apply(this, arguments);
  const s = $("vgPV");
  if (s) {
    const cu = s.value, sv = (ls("laymau_hp_vung_pv_v1") || {}).pv, co = v => [...s.options].some(o => o.value === v);
    [...s.options].filter(o => /^gop:/.test(o.value)).forEach(o => o.remove());
    xgDS().forEach(g => { const o = document.createElement("option"); o.value = "gop:" + g.id; s.appendChild(o); });
    if (!VN.vgNap && sv && co(sv)) s.value = sv; else if (co(cu)) s.value = cu; else if (/^gop:/.test(cu)) s.value = "lien";
    VN.vgNap = true;
  }
  ["cdPV", "tkPV", "plPV", "boPV", "s2oPV", "vgPV"].forEach(id => { const e = $(id); if (!e) return;
    [...e.options].forEach(o => { if (/^gop:/.test(o.value)) { const g = ST.vgop && ST.vgop[o.value.slice(4)]; if (g) o.textContent = vnNhan(g); } }); });
  const c = $("xgChon"); if (c) [...c.options].forEach(o => { const g = o.value && ST.vgop && ST.vgop[o.value]; if (g && g.kieu === "ve") o.remove(); });
};
const _xbPhamDS320 = xbPhamDS;
xbPhamDS = function () {
  return _xbPhamDS320.apply(this, arguments).map(q => { if (/^gop:/.test(q[0])) { const g = ST.vgop && ST.vgop[q[0].slice(4)]; if (g) return [q[0], vnNhan(g)].concat(q.slice(2)); } return q; });
};
const _setLang320 = setLang;
setLang = function (l) { _setLang320(l); vnChu(); xgNapPV(); if (!vn$("vnP").hidden) { vnVeDS(); vnVeCT(); } };
document.addEventListener("vgop31", () => { if (vn$("vnP") && !vn$("vnP").hidden) vnVeDS(); });
xgNapPV();
