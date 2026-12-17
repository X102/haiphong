/* =============================== BẢN 3.25: MỞ CẢ ĐA GIÁC CỦA VÙNG TRONG GOOGLE EARTH =============================== */
/* Google Earth web (bản Flutter, đã kiểm 01.12.2026) nhận KML dán từ bộ nhớ tạm: khi đang mở một dự án hoặc một tệp KML cục bộ,
   Ctrl+V hay Edit → Paste thêm đúng các đa giác (cả lỗ, nhiều mảnh, thư mục), giữ màu viền và nền, mô tả HTML, bảng thuộc tính
   (ExtendedData) và LookAt (bấm đúp tên vùng để bay tới). Geoportal không ghi được vào tab Google Earth (Cross-Origin-Opener-Policy
   same-origin, xem bản 3.6.1), nên cách làm là: dựng KML của vùng, chép vào bộ nhớ tạm ngay trong lúc bấm (trước khi mở tab mới, vì
   tab mới lấy mất tiêu điểm), mở Google Earth đúng khung của vùng ở lần đầu, người dùng dán. Các lần sau chỉ chép, không mở thêm tab
   (mỗi lần mở là một Google Earth tải lại từ đầu, xem tmDem); Shift + bấm thì mở tab mới. Không chép được thì tải tệp .kml.
   KML cũng tải được để mở bằng Google Earth Pro (bấm đúp tệp) hoặc File → Import trong Google Earth web.
   Dùng cho: vùng biến động của Hồi quy chỉ số (từng vùng, các vùng đang hiện trong bảng, tải mọi vùng) và vùng nghiên cứu. */
const GEK = {mo: false, kml: ""};
function gekX(s) { return String(s == null ? "" : s).replace(/[<&>"]/g, c => ({"<": "&lt;", "&": "&amp;", ">": "&gt;", '"': "&quot;"}[c])); }
function gekMau(hex, a) { const h = String(hex || "#c81e1e").replace("#", ""); return (a || "ff") + h.slice(4, 6) + h.slice(2, 4) + h.slice(0, 2); }   // #rrggbb -> aabbggrr
function gekVong(r) { return r.map(q => `${(+q[0]).toFixed(6)},${(+q[1]).toFixed(6)}`).join(" "); }
function gekHinh(mp) {                                    // MultiPolygon (lon, lat) -> Polygon hoặc MultiGeometry của KML
  const pg = p => `<Polygon><outerBoundaryIs><LinearRing><coordinates>${gekVong(p[0])}</coordinates></LinearRing></outerBoundaryIs>` +
    p.slice(1).map(h => `<innerBoundaryIs><LinearRing><coordinates>${gekVong(h)}</coordinates></LinearRing></innerBoundaryIs>`).join("") + "</Polygon>";
  return mp.length === 1 ? pg(mp[0]) : "<MultiGeometry>" + mp.map(pg).join("") + "</MultiGeometry>";
}
function gekBBmp(mp) { let a = [Infinity, Infinity, -Infinity, -Infinity]; mp.forEach(p => p[0].forEach(q => { a = [Math.min(a[0], q[0]), Math.min(a[1], q[1]), Math.max(a[2], q[0]), Math.max(a[3], q[1])]; })); return a; }
function gekBB(ds) { return ds.reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])], [Infinity, Infinity, -Infinity, -Infinity]); }
function gekTam(bb) {                                     // khung [tây, nam, đông, bắc] -> tâm và khoảng cách máy ảnh (m) đủ thấy cả khung
  const lat = (bb[1] + bb[3]) / 2, lon = (bb[0] + bb[2]) / 2, w = (bb[2] - bb[0]) * 111320 * Math.cos(lat * Math.PI / 180), h = (bb[3] - bb[1]) * 110574;
  return {lat, lon, r: Math.max(300, Math.round(2.2 * Math.max(w, h)))};
}
function gekLookAt(bb) { const v = gekTam(bb);
  return `<LookAt><longitude>${v.lon.toFixed(6)}</longitude><latitude>${v.lat.toFixed(6)}</latitude><altitude>0</altitude><heading>0</heading><tilt>0</tilt><range>${v.r}</range><altitudeMode>relativeToGround</altitudeMode></LookAt>`; }
function gekKieu(id, mau, day) { return `<Style id="${id}"><LineStyle><color>${gekMau(mau)}</color><width>${day || 3}</width></LineStyle><PolyStyle><color>${gekMau(mau, "40")}</color></PolyStyle></Style>`; }
function gekPM(o) {                                       // {ten, moTa (HTML), kieu, bb, mp, tt: [[tên, giá trị]]}
  return `<Placemark><name>${gekX(o.ten)}</name>` + (o.moTa ? `<description><![CDATA[${String(o.moTa).replace(/]]>/g, "]]&gt;")}]]></description>` : "") + gekLookAt(o.bb || gekBBmp(o.mp)) +
    (o.kieu ? `<styleUrl>#${o.kieu}</styleUrl>` : "") +
    (o.tt && o.tt.length ? "<ExtendedData>" + o.tt.map(([k, v]) => `<Data name="${gekX(k)}"><value>${gekX(v)}</value></Data>`).join("") + "</ExtendedData>" : "") + gekHinh(o.mp) + "</Placemark>";
}
function gekThu(ten, than) { return `<Folder><name>${gekX(ten)}</name><open>1</open>${than}</Folder>`; }
function gekTaiLieu(ten, kieu, than, bb) { return `<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>${gekX(ten)}</name><open>1</open>${bb ? gekLookAt(bb) : ""}${kieu}${than}</Document></kml>`; }
function gekUrl(bb) { const v = gekTam(bb); return `https://earth.google.com/web/@${v.lat.toFixed(6)},${v.lon.toFixed(6)},0a,${v.r}d,35y,0h,0t,0r`; }
function gekNguon() { return /^https?:/.test(location.protocol) ? location.origin + location.pathname : ""; }
function gekChep(s) {                                     // chép đồng bộ, ngay trong thao tác bấm
  let ok = false; const t = document.createElement("textarea"); t.value = s; t.setAttribute("readonly", ""); t.style.cssText = "position:fixed;left:-9999px;top:0;opacity:0";
  document.body.appendChild(t); t.select(); try { ok = document.execCommand("copy"); } catch (e) { ok = false; } t.remove(); return ok;
}
async function gekGui(kml, bb, nhan, tenTep, ev) {        // chép KML, mở Google Earth (lần đầu hoặc Shift + bấm)
  let ok = gekChep(kml); GEK.kml = kml;
  const mo = !GEK.mo || !!(ev && (ev.shiftKey || ev.ctrlKey || ev.metaKey));
  if (mo) { window.open(gekUrl(bb), "_blank", "noopener"); GEK.mo = true; if (typeof tmDem === "function") tmDem(); }
  if (!ok && navigator.clipboard && navigator.clipboard.writeText) { try { await navigator.clipboard.writeText(kml); ok = true; } catch (e) { ok = false; } }
  if (!ok) {                                              // trình duyệt không cho chép: tải tệp để mở bằng File → Import / Google Earth Pro
    download(tenTep + ".kml", kml, "application/vnd.google-earth.kml+xml");
    msg(T("Trình duyệt không cho chép vào bộ nhớ tạm: đã tải {f}. Trong Google Earth web: File → Import (hoặc «Local KML editor» → «Open KML/Z from device»); Google Earth Pro: bấm đúp tệp.", {f: tenTep + ".kml"}), "wa", 14000);
    return false;
  }
  msg(mo ? T("Đã chép {t} (KML) và mở Google Earth ở tab mới. Trong Google Earth: mở một dự án, hoặc «Local KML editor» → «Create new KML file», rồi bấm Ctrl+V (hoặc Edit → Paste). Bấm đúp tên vùng để bay tới. Các lần sau geoportal chỉ chép, không mở thêm tab: sang tab đó bấm Ctrl+V (Shift + bấm để mở tab mới).", {t: nhan})
         : T("Đã chép {t} (KML): sang tab Google Earth, bấm Ctrl+V (hoặc Edit → Paste). Shift + bấm để mở tab Google Earth mới.", {t: nhan}), "ok", mo ? 16000 : 7000);
  return true;
}

/* ---------------- vùng biến động (Hồi quy chỉ số, bản 3.23) ---------------- */
const HQV_GE_COT = ["ky", "chi_so", "chieu", "dien_tich_ha", "dien_tich_manh_ha", "so_diem_anh", "tam_vi_do", "tam_kinh_do", "dai_dien_vi_do", "dai_dien_kinh_do", "xa",
  "he_so_goc_tb", "r2_tb", "nuoc_sang_dat_pct", "dat_sang_nuoc_pct", "kieu_bien_dong", "tu_ngay", "den_ngay", "muc_thay_doi", "tin_cay"];
function hqVbdTen(d) { return d.diem ? `${T("điểm")} ${d.lat.toFixed(5)}, ${d.lon.toFixed(5)}` : `#${d.id} ${T(d.loai === "giam" ? "giảm" : "tăng")} ${d.ha.toFixed(2)} ${T("ha")}`; }
function hqVbdMoTa(K, ky, d) {
  const r = d.tg, ng = typeof hqNguonTen === "function" ? hqNguonTen(K) : "", u = gekNguon();
  const dong = [`<b>${gekX(T("Vùng #{k}", {k: d.id}))}</b> · <span style="color:${HQV.MAU[d.loai]}">${gekX(T(d.loai === "giam" ? "giảm" : "tăng"))}</span> · ${gekX(K.cs.ten)} · ${gekX(hqKyTen(ky))}${ng ? " · " + gekX(ng) : ""}`,
    gekX(T("Diện tích: {a} ha (mạnh {m} ha), {n} điểm ảnh", {a: d.ha.toFixed(3), m: d.haManh.toFixed(3), n: d.n})),
    gekX(T("Tâm: {t}; điểm đại diện (trong vùng): {p}", {t: `${d.lat.toFixed(6)}, ${d.lon.toFixed(6)}`, p: `${d.latD.toFixed(6)}, ${d.lonD.toFixed(6)}`}))];
  if (d.xa) dong.push(gekX(T("Xã, phường: {x}", {x: d.xa})));
  dong.push(gekX(T("Hệ số góc trung bình {a} ({cs}/năm); R² trung bình {r}", {a: hqSo(d.aTB, 4), cs: K.cs.ten, r: hqSo(d.r2TB, 3)})));
  if (d.nd > 0.05 || d.dn > 0.05) dong.push(gekX(T("Nước → đất {a} % diện tích vùng, đất → nước {b} %", {a: (100 * d.nd).toFixed(0), b: (100 * d.dn).toFixed(0)})));
  if (r !== undefined) dong.push(`<b>${gekX(T("Thời điểm biến động"))}:</b> ${gekX(hqTGChu(r))}`);
  if (u) dong.push(`<a href="${gekX(u)}">${gekX(T("Geoportal lớp phủ Hải Phòng"))}</a>`);
  return dong.join("<br>");
}
function hqVbdKML(K, ky, ds, thuMuc) {                    // KML của một hay nhiều vùng: thư mục giảm / tăng (khi nhiều vùng hoặc thuMuc), màu như trên bản đồ
  const pm = d => { const h = hqVbdHang(K, ky, d);
    return gekPM({ten: hqVbdTen(d), moTa: hqVbdMoTa(K, ky, d), kieu: "vbd_" + d.loai, bb: d.bbLL, mp: hqVbdPoly(K, d), tt: HQV_GE_COT.filter(c => h[c] !== "" && h[c] != null).map(c => [c, h[c]])}); };
  const kieu = gekKieu("vbd_giam", HQV.MAU.giam) + gekKieu("vbd_tang", HQV.MAU.tang);
  let than;
  if (ds.length === 1 && !thuMuc) than = pm(ds[0]);
  else than = ["giam", "tang"].map(l => { const a = ds.filter(d => d.loai === l); return a.length ? gekThu(`${T(l === "giam" ? "Giảm" : "Tăng")} (${a.length})`, a.map(pm).join("")) : ""; }).join("");
  return gekTaiLieu(T("Vùng biến động {cs} {k}", {cs: K.cs.ten, k: hqKyTen(ky)}), kieu, than, gekBB(ds.map(d => d.bbLL)));
}
function hqVbdTGDu(K, ky, ds) { if (ds.length <= HQV.tgMax) ds.forEach(d => { if (d.tg === undefined) hqVbdTG(K, ky, d); }); }   // thời điểm cho mô tả (bảng đã tính dần sẵn)
function hqVbdGE(ids, ev) {                               // ids: mảng số hiệu vùng; rỗng = các vùng đang hiện trong bảng
  const K = HQ.kq, ky = hqKyDang(); if (!K || !ky) return; const V = hqVbdDS(K, ky);
  const ds = ids && ids.length ? V.ds.filter(d => ids.includes(d.id)) : V.ds.slice(0, HQV.xem); if (!ds.length) { msg(T("Không có vùng nào đạt điều kiện."), "wa", 3000); return; }
  hqVbdTGDu(K, ky, ds);
  const nhan = ds.length === 1 ? T("vùng #{k}", {k: ds[0].id}) : T("{n} vùng", {n: ds.length});
  return gekGui(hqVbdKML(K, ky, ds, !(ids && ids.length)), gekBB(ds.map(d => d.bbLL)), nhan, hqTenTep(K, ky.k + (ds.length === 1 ? "_vung" + ds[0].id : "_vung_bien_dong")), ev);
}
async function hqVbdKMLTai(ids) {                         // tải KML: một vùng, hoặc mọi vùng (tối đa 3000 như GeoJSON)
  const K = HQ.kq, ky = hqKyDang(); if (!K || !ky) return; const V = hqVbdDS(K, ky);
  const ds = ids && ids.length ? V.ds.filter(d => ids.includes(d.id)) : V.ds.slice(0, 3000); if (!ds.length) return;
  await hqVbdDuTG(K, ky, ds, 500); hqTT("");
  download(hqTenTep(K, ky.k + (ids && ids.length === 1 ? "_vung" + ids[0] : "_vung_bien_dong")) + ".kml", hqVbdKML(K, ky, ds, !(ids && ids.length)), "application/vnd.google-earth.kml+xml");
}
const _hqVbdVe325 = hqVbdVe;
hqVbdVe = function () {
  const r = _hqVbdVe325.apply(this, arguments), e = hq$("hqVbd"); if (!e) return r;
  const geo = e.querySelector('[data-vbd="geo"]');
  if (geo && !e.querySelector("[data-vbdge]")) geo.insertAdjacentHTML("afterend", `<button type="button" data-vbdge="kml" title="${esc(T("tải mọi vùng thành tệp KML (Google Earth Pro, QGIS)"))}">KML</button>` +
    `<button type="button" data-vbdge="ge" title="${esc(T("chép đa giác các vùng đang hiện trong bảng (KML) và mở Google Earth; trong Google Earth bấm Ctrl+V"))}">🌍 Google Earth</button>`);
  const hd = e.querySelector("table.hq-vbd tr:first-child"); if (hd && !hd.querySelector(".hq-geth")) hd.insertAdjacentHTML("beforeend", `<th class="hq-geth"></th>`);
  e.querySelectorAll("table.hq-vbd tr[data-vid]").forEach(tr => { if (!tr.querySelector("[data-ge]"))
    tr.insertAdjacentHTML("beforeend", `<td><button type="button" class="hq-luu" data-ge="${tr.dataset.vid}" title="${esc(T("mở đa giác vùng này trong Google Earth (chép KML, dán bằng Ctrl+V); Shift + bấm: mở tab mới"))}">🌍</button></td>`); });
  e.querySelectorAll("[data-vbdge]").forEach(b => { b.onclick = ev => { if (b.dataset.vbdge === "kml") hqVbdKMLTai(null); else hqVbdGE(null, ev); }; });
  e.querySelectorAll("[data-ge]").forEach(b => { b.onclick = ev => { ev.stopPropagation(); hqVbdGE([+b.dataset.ge], ev); }; });
  return r;
};
const _hqVbdCT325 = hqVbdCT;
hqVbdCT = function (id) {
  const r = _hqVbdCT325.apply(this, arguments), e = hq$("hqVbdCT"); if (!e) return r;
  const hang = e.querySelector("[data-vct]") && e.querySelector("[data-vct]").parentElement;
  if (hang && !hang.querySelector("[data-vctge]")) {
    hang.insertAdjacentHTML("beforeend", `<button type="button" data-vctge="ge" title="${esc(T("mở đa giác vùng này trong Google Earth (chép KML, dán bằng Ctrl+V); Shift + bấm: mở tab mới"))}">🌍 Google Earth</button><button type="button" data-vctge="kml">KML</button>`);
    hang.querySelectorAll("[data-vctge]").forEach(b => { b.onclick = ev => { if (b.dataset.vctge === "kml") hqVbdKMLTai([id]); else hqVbdGE([id], ev); }; });
  }
  return r;
};

/* ---------------- vùng nghiên cứu (bản 3.20) ---------------- */
function vnKMLChu(ds) {
  const kieu = ds.map((g, k) => gekKieu("vn" + k, g.mau || "#7c3aed", 2.5)).join("");
  const than = ds.map((g, k) => { const mp = vgMP(g.geom), c = [(g.bl[1] + g.bl[3]) / 2, (g.bl[0] + g.bl[2]) / 2];
    return gekPM({ten: g.ten, kieu: "vn" + k, bb: g.bl, mp, moTa: [gekX(g.ten), gekX(T("Diện tích: {a}", {a: typeof vnDT === "function" ? vnDT(g.ha) : g.ha.toFixed(2) + " ha"})),
      gekX(T("Tâm {la}, {lo} · {k}", {la: c[0].toFixed(5), lo: c[1].toFixed(5), k: T(VN_HINH[g.hinh] || g.hinh || "")}))].concat(g.nguon ? [gekX(g.nguon)] : []).join("<br>"),
      tt: [["ten", g.ten], ["dien_tich_ha", +g.ha.toFixed(4)], ["hinh", g.hinh || ""]].concat(g.r ? [["ban_kinh_m", g.r]] : [])}); }).join("");
  return gekTaiLieu(ds.length === 1 ? ds[0].ten : T("Vùng nghiên cứu"), kieu, than, gekBB(ds.map(g => g.bl)));
}
function vnGE(ev) {
  const g = vnG(); if (!g) { msg(T("chưa có vùng nghiên cứu"), "wa", 2500); return; }
  return gekGui(vnKMLChu([g]), g.bl, T("vùng {t}", {t: g.ten}), "vung_nghien_cuu_" + (typeof tenTep313 === "function" ? tenTep313(g.ten) : "vung"), ev);
}
const _vnVeCT325 = vnVeCT;
vnVeCT = function () {
  const p = _vnVeCT325.apply(this, arguments), e = vn$("vnCT");          // phần nút được vẽ trước lần chờ đầu tiên
  const kml = e && e.querySelector('[data-c="kml"]');
  if (kml && !e.querySelector('[data-c="ge"]')) kml.insertAdjacentHTML("afterend", `<button type="button" data-c="ge" title="${esc(T("mở đa giác vùng này trong Google Earth (chép KML, dán bằng Ctrl+V); Shift + bấm: mở tab mới"))}">🌍 Google Earth</button>`);
  return p;
};
(function vnGE325() {
  const e = typeof vn$ === "function" && vn$("vnCT"); if (!e) return;
  e.addEventListener("click", ev => { const b = ev.target.closest('[data-c="ge"]'); if (b) vnGE(ev); });
})();
