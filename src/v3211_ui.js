/* =============================== BẢN 3.21.1: NHẬP TOẠ ĐỘ =============================== */
/* Gõ toạ độ vào ô tìm trên bản đồ (hoặc ô toạ độ khi đang chọn "hành chính tại điểm", hoặc dán vào trang) để đến đúng điểm cần, rồi:
   tra cứu điểm, thêm điểm mẫu, đơn vị hành chính tại điểm, vùng tròn bán kính r quanh điểm; sao chép toạ độ ở mọi dạng.
   Dạng đọc được: độ thập phân (dấu chấm hoặc dấu phẩy thập phân), độ-phút, độ-phút-giây; chữ bán cầu tiếng Anh (N S E W), tiếng Việt
   (B N Đ T, Bắc Nam Đông Tây), tiếng Nga (с.ш. ю.ш. в.д. з.д.); số âm; nhãn vĩ độ/kinh độ; UTM (48Q 667500 2314000, EPSG:32648 ...);
   VN-2000 múi 3° hoặc 6° (kinh tuyến trục ghi kèm hoặc mặc định 105°45' của Hải Phòng; tham số chuyển đổi theo Thông tư 973/2001/TT-TCĐC,
   như phép chuyển EPSG "VN-2000 to WGS 84 (2)"); đường dẫn Google Maps, OpenStreetMap, Yandex. */
const TD_VN = "+towgs84=-191.90441429,-39.30318279,-111.45032835,0.00928836,-0.01975479,0.00427372,0.252906278";   // khung toạ độ (EPSG) đổi sang vectơ vị trí (proj4)
const TD = Object.assign({lop: null, p: null, r: 1000, ktt: 105.75}, ls("laymau_hp_td_v1") || {}, {lop: null, p: null});
function tdLuu() { ls("laymau_hp_td_v1", {r: TD.r, ktt: TD.ktt}); }
function tdVnProj(ktt, k) { return `+proj=tmerc +lat_0=0 +lon_0=${ktt} +k=${k} +x_0=500000 +y_0=0 +ellps=WGS84 ${TD_VN} +units=m +no_defs`; }
function tdUtmProj(z, nam) { return `+proj=utm +zone=${z}${nam ? " +south" : ""} +datum=WGS84 +units=m +no_defs`; }
function tdDM(v) { const d = Math.floor(v + 1e-9), m = Math.round((v - d) * 60 * 100) / 100; return m ? `${d}°${String(+m.toFixed(2))}'` : `${d}°`; }
function tdKQ(lat, lon, kieu, ghi, mo) {
  if (!(isFinite(lat) && isFinite(lon))) throw new Error(T("không hiểu toạ độ"));
  if (Math.abs(lat) > 90 || Math.abs(lon) > 180) throw new Error(T("toạ độ ngoài phạm vi: vĩ độ trong ±90°, kinh độ trong ±180°"));
  return {lat, lon, kieu, ghi: ghi || "", mo: !!mo};
}
function tdSoLon(s) { return (String(s).match(/-?\d+(?:[.,]\d+)?/g) || []).map(x => +x.replace(",", ".")); }
/* bản 3.22.1: dọn chữ chép từ trang web, PDF, Word, bảng tính: bỏ ký tự vô hình (đánh dấu hướng chữ, khoảng trắng không rộng),
   khoảng trắng lạ và xuống dòng thành một dấu cách, dấu trừ toán học thành dấu trừ thường */
function tdSach(s) {
  return String(s == null ? "" : s).normalize("NFC").replace(/[\u00AD\u180E\u200B-\u200F\u202A-\u202E\u2060-\u2064\uFEFF]/g, "")
    .replace(/[\s\u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000]+/g, " ").replace(/[\u2212\uFE63\uFF0D]/g, "-").trim();
}
/* -> {lat, lon, kieu, ghi, mo} ; null: không giống toạ độ (để ô tìm tìm theo tên) ; ném lỗi: giống toạ độ nhưng sai */
function tdDoc(s0) {
  const s = tdSach(s0); if (!s) return null;
  let m;
  // đường dẫn bản đồ
  if (/^https?:\/\//i.test(s) || /google\.[a-z.]+\/maps|openstreetmap|yandex|2gis/i.test(s)) {
    if (/yandex/i.test(s) && (m = /[?&](?:ll|pt|whatshere%5Bpoint%5D|whatshere\[point\])=(-?\d+\.\d+)(?:,|%2C)(-?\d+\.\d+)/i.exec(s))) return tdKQ(+m[2], +m[1], "url", "Yandex");
    if ((m = /@(-?\d{1,2}\.\d+),(-?\d{1,3}\.\d+)/.exec(s))) return tdKQ(+m[1], +m[2], "url");
    if ((m = /[?&#](?:q|ll|query|center|destination|daddr)=(-?\d{1,2}\.\d+)(?:,|%2C)\s*(-?\d{1,3}\.\d+)/i.exec(s))) return tdKQ(+m[1], +m[2], "url");
    if ((m = /mlat=(-?\d+\.\d+)[^#]*?mlon=(-?\d+\.\d+)/i.exec(s)) || (m = /map=\d+(?:\.\d+)?\/(-?\d+\.\d+)\/(-?\d+\.\d+)/.exec(s))) return tdKQ(+m[1], +m[2], "url", "OpenStreetMap");
    throw new Error(T("không tìm thấy toạ độ trong đường dẫn"));
  }
  // VN-2000
  if (/vn[\s-]*2000/i.test(s)) {
    let r = s.replace(/vn[\s-]*2000/ig, " "), k = 0.9999, ktt = null;
    if (/(?:múi|mui|zone|зона)\s*6|k\s*=\s*0[.,]9996/i.test(r)) k = 0.9996;
    r = r.replace(/k\s*=\s*0[.,]999\d+/ig, " ").replace(/(?:múi|mui|zone|зона)\s*[36]\s*°?/ig, " ");
    if ((m = /(1[01]\d)\s*°\s*(\d{1,2}(?:[.,]\d+)?)?\s*['′]?/.exec(r))) { ktt = +m[1] + (m[2] ? +m[2].replace(",", ".") / 60 : 0); r = r.replace(m[0], " "); }
    const so = tdSoLon(r);
    if (ktt == null) { const c = so.find(v => v >= 100 && v <= 120); if (c != null) ktt = c; }
    const lon = so.filter(v => Math.abs(v) >= 1e5);
    if (lon.length !== 2) throw new Error(T("VN-2000 cần hai số X (bắc) và Y (đông), ví dụ: VN2000 105°45' X=2314000 Y=567000"));
    const x = Math.max(...lon), y = Math.min(...lon), kt = ktt == null ? TD.ktt : ktt;
    const q = proj4(tdVnProj(kt, k), "EPSG:4326", [y, x]);
    return tdKQ(q[1], q[0], "vn2000", `VN-2000, ${T("KTT")} ${tdDM(kt)}, ${T("múi")} ${k === 0.9996 ? 6 : 3}°${ktt == null ? " (" + T("KTT mặc định") + ")" : ""}`);
  }
  // UTM, EPSG:326xx / 327xx
  let z = null, nam = false, ro = false, r = s;
  if ((m = /EPSG\s*:?\s*(32[67])(\d\d)/i.exec(s))) { z = +m[2]; nam = m[1] === "327"; ro = true; r = s.replace(m[0], " "); }
  else if ((m = /UTM\s*(?:zone\s*)?(\d{1,2})\s*([C-HJ-NP-X]|north|south|bắc|nam)?(?![a-zà-ỹ])/i.exec(s))) {
    z = +m[1]; const h = (m[2] || "N").toLowerCase(); nam = h === "south" || h === "nam" || (h.length === 1 && h.toUpperCase() < "N"); ro = true; r = s.replace(m[0], " "); }
  else if ((m = /(?:^|[\s,;(])(\d{1,2})\s*([C-HJ-NP-X])(?=[\s,;:)]|$)/.exec(s))) { z = +m[1]; nam = m[2] < "N"; r = s.replace(m[0], " "); }
  if (z) {
    const so = tdSoLon(r).filter(v => Math.abs(v) >= 1e4);
    if (so.length === 2 && z >= 1 && z <= 60) {
      let [e, n] = so; if (!(e > 1e5 && e < 9e5) && n > 1e5 && n < 9e5) [e, n] = [n, e];
      if (!(e > 1e5 && e < 9e5)) throw new Error(T("UTM: toạ độ đông (E) phải trong khoảng 100 000 .. 900 000 m"));
      const q = proj4(tdUtmProj(z, nam), "EPSG:4326", [e, n]);
      return tdKQ(q[1], q[0], "utm", `UTM ${z}${nam ? "S" : "N"} (WGS 84)`);
    }
    if (ro) throw new Error(T("UTM cần hai số: toạ độ đông (E) và bắc (N)"));
  }
  return tdDo(s);
}
function tdDo(s0) {                                     // độ thập phân, độ-phút, độ-phút-giây
  const BAC = "↑", NAM = "↓", DONG = "→", TAY = "←";
  // dấu độ, phút, giây viết bằng nhiều ký tự trông giống nhau (ʹ ʺ ˝ là "chữ bổ trợ" Unicode, trước đây bị coi là chữ nên không nhận ra toạ độ)
  let s = " " + tdSach(s0).replace(/[″‶ʺ˝“”„‟〃＂״ˮ]|[′'’ʹ]{2}/g, '"').replace(/[′‵’‘‛`´ʹʼˈˊꞌ＇׳᾿]/g, "'").replace(/[º˚ᵒ∘◦⁰]/g, "°") + " ";
  s = s.replace(/(\d+(?:[.,]\d+)?)\s*d\s*(\d+(?:[.,]\d+)?)\s*m(?:\s*(\d+(?:[.,]\d+)?)\s*s)?(?![a-z])/gi, (a, d, m, x) => `${d}°${m}'` + (x ? `${x}"` : ""));   // 44d18m15s
  const nLat = s.search(/lat|vĩ\s*độ|vi\s*do|широт/i), nLon = s.search(/lon|lng|kinh\s*độ|kinh\s*do|долгот/i);
  s = s.replace(/lat(?:itude)?|lon(?:gitude)?|lng|vĩ\s*độ|vi\s*do|kinh\s*độ|kinh\s*do|широт[аыеу]?|долгот[аыеу]?|[:=]/gi, " ");
  s = s.replace(/с\.?\s*ш\.?/gi, BAC).replace(/ю\.?\s*ш\.?/gi, NAM).replace(/в\.?\s*д\.?/gi, DONG).replace(/з\.?\s*д\.?/gi, TAY);
  s = s.replace(/(^|[^а-яё])(?:север[а-яё]*|с)(?![а-яё])/gi, "$1" + BAC).replace(/(^|[^а-яё])(?:юж[а-яё]*|юг|ю)(?![а-яё])/gi, "$1" + NAM)   // tiếng Nga: С Ю В З đứng riêng (Google Earth giao diện Nga), «северной», «восточной»
    .replace(/(^|[^а-яё])(?:восто[а-яё]*|в)(?![а-яё])/gi, "$1" + DONG).replace(/(^|[^а-яё])(?:запад[а-яё]*|з)(?![а-яё])/gi, "$1" + TAY);
  s = s.replace(/(^|[^a-zà-ỹ])bắc(?![a-zà-ỹ])/gi, "$1" + BAC).replace(/(^|[^a-zà-ỹ])nam(?![a-zà-ỹ])/gi, "$1" + NAM).replace(/(^|[^a-zà-ỹ])đông(?![a-zà-ỹ])/gi, "$1" + DONG).replace(/(^|[^a-zà-ỹ])tây(?![a-zà-ỹ])/gi, "$1" + TAY);
  s = s.replace(/(^|[^a-zà-ỹ])north(?![a-z])/gi, "$1" + BAC).replace(/(^|[^a-zà-ỹ])south(?![a-z])/gi, "$1" + NAM).replace(/(^|[^a-zà-ỹ])east(?![a-z])/gi, "$1" + DONG).replace(/(^|[^a-zà-ỹ])west(?![a-z])/gi, "$1" + TAY);
  const VN = /(^|[\d°'"\s,;])[BĐđ](?=[\s,;]|$)/.test(s);   // B, Đ đứng riêng: chữ bán cầu tiếng Việt (N là Nam, T là Tây)
  const MAP = VN ? {B: BAC, b: BAC, N: NAM, n: NAM, "Đ": DONG, "đ": DONG, T: TAY, t: TAY} : {N: BAC, n: BAC, S: NAM, s: NAM, E: DONG, e: DONG, W: TAY, w: TAY};
  s = s.replace(/(^|[^a-zà-ỹA-ZÀ-Ỹ])([NSEWBĐTnsewbđt])(?![a-zà-ỹA-ZÀ-Ỹ])/g, (a, p, c) => p + (MAP[c] || c));
  if (/\p{L}/u.test(s)) return null;                      // còn chữ cái thật: không phải toạ độ (ô tìm sẽ tìm theo tên); ký hiệu lạ không còn chặn
  if (!/\d\.\d/.test(s) && /\d,\d/.test(s) && (/;/.test(s) || /\d,\d+[°'"\s↑↓→←]+[+-]?\d/.test(s))) s = s.replace(/(\d),(\d)/g, "$1.$2");   // dấu phẩy thập phân
  const tk = [], re = /([+-]?\d+(?:\.\d+)?)\s*([°'"])?|([↑↓→←])/g; let m;
  while ((m = re.exec(s))) { if (m[3]) tk.push({h: m[3], pos: tk.filter(t => t.v != null).length}); else tk.push({v: +m[1], u: m[2] || "", am: /^-/.test(m[1])}); }
  const so = tk.filter(t => t.v != null), hs = tk.filter(t => t.h);
  if (so.length < 2) return null;
  let G, H = [null, null];
  if (hs.length >= 2) {
    const [a, b] = hs;
    if (a.pos === 0) { G = [so.slice(0, b.pos), so.slice(b.pos)]; H = [a.h, b.h]; }
    else { G = [so.slice(0, a.pos), so.slice(a.pos, b.pos === a.pos ? so.length : b.pos)]; H = [a.h, b.h]; }
  } else {
    const iDo = so.map((t, i) => (t.u === "°" ? i : -1)).filter(i => i >= 0);
    if (iDo.length === 2 && iDo[0] === 0) G = [so.slice(0, iDo[1]), so.slice(iDo[1])];
    else if (so.length === 2 || so.length === 4 || so.length === 6) G = [so.slice(0, so.length / 2), so.slice(so.length / 2)];
    else throw new Error(T("không hiểu toạ độ"));
    if (hs.length === 1) { const h = hs[0]; H = h.pos === 0 || h.pos <= G[0].length ? [h.h, null] : [null, h.h]; }
  }
  if (G.some(g => !g.length || g.length > 3)) throw new Error(T("không hiểu toạ độ"));
  const giaTri = g => { const [d, mi = {v: 0}, se = {v: 0}] = g;
    if (mi.v < 0 || mi.v >= 60 || se.v < 0 || se.v >= 60 || (g.length > 1 && d.v !== Math.trunc(d.v)) || (g.length > 2 && mi.v !== Math.trunc(mi.v))) throw new Error(T("phút, giây phải nhỏ hơn 60 (độ, phút nguyên khi có phần sau)"));
    return (d.am || d.v < 0 ? -1 : 1) * (Math.abs(d.v) + mi.v / 60 + se.v / 3600); };
  let v = G.map(giaTri);
  H.forEach((h, i) => { if (h === NAM || h === TAY) v[i] = -Math.abs(v[i]); });
  const laVi = h => h === BAC || h === NAM, laKinh = h => h === DONG || h === TAY;
  let lat, lon, mo = false;
  if (laKinh(H[0]) || laVi(H[1])) { lon = v[0]; lat = v[1]; }
  else if (laVi(H[0]) || laKinh(H[1])) { lat = v[0]; lon = v[1]; }
  else if (nLat >= 0 && nLon >= 0) { if (nLon < nLat) { lon = v[0]; lat = v[1]; } else { lat = v[0]; lon = v[1]; } }
  else if (Math.abs(v[0]) > 90 && Math.abs(v[1]) <= 90) { lon = v[0]; lat = v[1]; }
  else { lat = v[0]; lon = v[1]; mo = Math.abs(v[1]) <= 90; }
  const kieu = G.some(g => g.length > 1) ? "dms" : "dd";
  return Object.assign(tdKQ(lat, lon, kieu, "", mo), {chinhXac: G.every(g => g.length > 1 || /\.\d{3,}/.test(String(g[0].v)))});
}
/* các dạng của một điểm */
function tdDMS(v, d, a) { const x = Math.abs(v), g = Math.floor(x), p = Math.floor((x - g) * 60), s = ((x - g) * 60 - p) * 60;
  let ss = s.toFixed(2), pp = p, gg = g; if (+ss >= 60) { ss = "0.00"; pp++; } if (pp >= 60) { pp = 0; gg++; }
  return `${gg}°${String(pp).padStart(2, "0")}'${ss.padStart(5, "0")}"${v < 0 ? a : d}`; }
function tdUtm(lat, lon) { const z = Math.min(60, Math.floor((lon + 180) / 6) + 1), nam = lat < 0, q = proj4("EPSG:4326", tdUtmProj(z, nam), [lon, lat]);
  const band = "CDEFGHJKLMNPQRSTUVWX"[Math.max(0, Math.min(19, Math.floor((lat + 80) / 8)))]; return {z, band, nam, e: q[0], n: q[1]}; }
function tdVn(lat, lon, ktt) { if (lon < 101 || lon > 118 || lat < 7 || lat > 24.5) return null; const q = proj4("EPSG:4326", tdVnProj(ktt, 0.9999), [lon, lat]); return {x: q[1], y: q[0], ktt}; }
function tdCacDang(p) {
  const u = tdUtm(p.lat, p.lon), vn = tdVn(p.lat, p.lon, TD.ktt), ds = [["dd", `${p.lat.toFixed(6)}, ${p.lon.toFixed(6)}`],
    ["dms", `${tdDMS(p.lat, "N", "S")} ${tdDMS(p.lon, "E", "W")}`], ["utm", `UTM ${u.z}${u.band} ${u.e.toFixed(1)} ${u.n.toFixed(1)}`]];
  if (vn) ds.push(["vn", `VN-2000 (${T("KTT")} ${tdDM(vn.ktt)}, ${T("múi")} 3°) X ${vn.x.toFixed(2)} Y ${vn.y.toFixed(2)}`]);
  return ds;
}
function tdTomTat(p) { return `${p.lat.toFixed(6)}, ${p.lon.toFixed(6)}` + (p.ghi ? ` · ${p.ghi}` : "") + (p.mo ? ` · ${T("hiểu là vĩ độ, kinh độ")}` : ""); }

/* ---------------- dấu điểm và các việc làm tại điểm ---------------- */
function tdDen(p, khongBay) {
  TD.p = p; if (!TD.lop) TD.lop = L.layerGroup().addTo(map); TD.lop.clearLayers();
  const ic = L.divIcon({className: "td-dau", html: '<svg viewBox="0 0 30 30" width="30" height="30"><circle cx="15" cy="15" r="9" fill="none" stroke="#d92d20" stroke-width="2.4"/><path d="M15 1v9M15 20v9M1 15h9M20 15h9" stroke="#d92d20" stroke-width="2.4"/><circle cx="15" cy="15" r="1.8" fill="#d92d20"/></svg>', iconSize: [30, 30], iconAnchor: [15, 15]});
  const mk = L.marker([p.lat, p.lon], {icon: ic, pmIgnore: true, keyboard: false}).addTo(TD.lop);
  mk.bindPopup(() => tdHTML(p), {maxWidth: 360, minWidth: 260, className: "td-pop", autoPanPadding: [20, 20]});
  if (!khongBay) map.setView([p.lat, p.lon], Math.max(map.getZoom(), 15), {animate: false});
  mk.openPopup(); return mk;
}
function tdHTML(p) {
  const d = tdCacDang(p);
  return `<div class="td-o"><b>📍 ${esc(T("Toạ độ"))}</b>${p.ghi ? ` <span class="mu">· ${esc(p.ghi)}</span>` : ""}` +
    d.map(([k, t]) => `<div class="td-d"><code>${esc(t)}</code><button type="button" data-td-chep="${k}" title="${esc(T("sao chép"))}">⧉</button></div>`).join("") +
    (tdVn(p.lat, p.lon, TD.ktt) ? `<div class="td-d mu">${esc(T("KTT VN-2000"))} <input type="number" data-td-ktt step="0.25" min="102" max="117" value="${TD.ktt}" style="width:72px"></div>` : "") +
    `<div class="td-nut"><button type="button" data-td="tra">${esc(T("Tra cứu điểm"))}</button><button type="button" data-td="diem">${esc(T("Thêm điểm mẫu"))}</button>` +
    `<button type="button" data-td="hc">${esc(T("Hành chính tại điểm"))}</button></div>` +
    `<div class="td-nut"><button type="button" data-td="tron">${esc(T("Vùng tròn"))}</button><input type="number" data-td-r min="10" step="10" value="${TD.r}" style="width:80px"> m` +
    `<span style="margin-left:auto"></span><button type="button" data-td="bo" title="${esc(T("bỏ dấu"))}">×</button></div></div>`;
}
async function tdChep(s) {
  try { if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(s); msg(T("đã sao chép: {s}", {s}), "ok", 2500); return true; } } catch (e) { /* thử cách khác */ }
  const t = document.createElement("textarea"); t.value = s; document.body.appendChild(t); t.select(); let ok = false; try { ok = document.execCommand("copy"); } catch (e) { ok = false; } t.remove();
  msg(ok ? T("đã sao chép: {s}", {s}) : s, ok ? "ok" : "wa", 4000); return ok;
}
function tdViec(k, el) {
  const p = TD.p; if (!p) return;
  if (k === "tra") { if (typeof traBat === "function" && typeof TRA_ON !== "undefined" && !TRA_ON) traBat(true); traDat(L.latLng(p.lat, p.lon)); map.closePopup(); return; }
  if (k === "diem") { const q = themDiemTai(p.lon, p.lat); if (q) { q.ghi_chu = (q.ghi_chu ? q.ghi_chu + " | " : "") + T("toạ độ nhập: {t}", {t: `${p.lat.toFixed(6)}, ${p.lon.toFixed(6)}`}); save(); }
    msg(T("đã thêm điểm mẫu tại {t}", {t: `${p.lat.toFixed(6)}, ${p.lon.toFixed(6)}`}), "ok", 3000); map.closePopup(); return; }
  if (k === "hc") { map.closePopup(); hcNhap({lat: p.lat, lng: p.lon}); return; }
  if (k === "tron") { const box = el && el.closest(".td-o"), r = Math.round(+(box && box.querySelector("[data-td-r]") ? box.querySelector("[data-td-r]").value : TD.r));
    if (!(r >= 10)) { msg(T("bán kính phải từ 10 m"), "wa", 3000); return; } TD.r = r; tdLuu();
    try { const g = vnTao([[vnTron([p.lon, p.lat], r)]], "tron", null, {tam: [p.lon, p.lat], r}); map.closePopup(); vnMo(true); msg(T("đã tạo vùng tròn bán kính {r} m ({a})", {r, a: vnDT(g.ha)}), "ok", 3500); }
    catch (e) { msg(e.message, "er", 4000); } return; }
  if (k === "bo") { if (TD.lop) TD.lop.clearLayers(); TD.p = null; map.closePopup(); }
}
function tdGanPop(el) {                                // nút trong khung dấu điểm (khung của Leaflet chặn nhấp lan ra ngoài nên gắn ngay trên khung)
  if (!el || el.dataset.tdGan) return; el.dataset.tdGan = "1";
  el.addEventListener("click", e => {
    const b = e.target.closest("[data-td], [data-td-chep]"); if (!b) return;
    if (b.dataset.tdChep) { const d = TD.p && tdCacDang(TD.p).find(x => x[0] === b.dataset.tdChep); if (d) tdChep(d[1]); return; }
    tdViec(b.dataset.td, b);
  });
  el.addEventListener("change", e => {
    const i = e.target.closest("[data-td-ktt]"); if (!i) return;
    const v = +i.value; if (v >= 102 && v <= 117) { TD.ktt = v; tdLuu(); const mk = TD.lop && TD.lop.getLayers()[0]; if (TD.p && mk && mk.getPopup()) mk.setPopupContent(tdHTML(TD.p)); }
  });
  el.addEventListener("keydown", e => e.stopPropagation());
}
map.on("popupopen", e => { const el = e.popup && e.popup.getElement && e.popup.getElement(); if (el && el.querySelector(".td-o")) tdGanPop(el); });

/* ---------------- ô tìm trên bản đồ: nhận cả toạ độ ---------------- */
if (typeof xaVeGoiY === "function") {
  const _xaVeGoiY3211 = xaVeGoiY;
  xaVeGoiY = function () {
    const q = $("xaTim").value.trim(); let p = null, loi = null;
    try { p = tdDoc(q); } catch (e) { loi = e.message; }
    if (!p && !loi) return _xaVeGoiY3211.apply(this, arguments);
    const u = $("xaGoiY");
    XT.ds = p ? [{toaDo: p}].concat(p.mo ? [{toaDo: Object.assign({}, p, {lat: p.lon, lon: p.lat, mo: false, ghi: T("kinh độ, vĩ độ")})}] : []) : []; XT.i = XT.ds.length ? 0 : -1;
    u.innerHTML = p ? XT.ds.map((x, i) => `<li data-i="${i}" class="${i === 0 ? "on" : ""}">${i ? "⇄" : "📍"} ${esc(tdTomTat(x.toaDo))}</li>`).join("") : `<li class="mu">⚠ ${esc(loi)}</li>`;
    u.hidden = false;
    u.querySelectorAll("li[data-i]").forEach(li => { li.onmousedown = ev => { ev.preventDefault(); xaChonTim(XT.ds[+li.dataset.i]); }; });
  };
  const _xaChonTim3211 = xaChonTim;
  xaChonTim = function (x) { if (x && x.toaDo) { $("xaGoiY").hidden = true; tdDen(x.toaDo); return; } return _xaChonTim3211.apply(this, arguments); };
  /* bản 3.22.1: dán nhiều dòng (vĩ độ một dòng, kinh độ dòng khác). Ô một dòng của trình duyệt tự bỏ dấu xuống dòng, làm hai số dính
     vào nhau ("44.3041" + "47.0538" -> "44.304147.0538"), nên tự dán thay: các dòng nối bằng dấu cách. */
  const _oTim = $("xaTim");
  if (_oTim) _oTim.addEventListener("paste", e => {
    const cd = e.clipboardData || window.clipboardData, s = cd ? cd.getData("text") : "";
    if (!s || !/[\r\n\t\u2028\u2029]/.test(s)) return;
    e.preventDefault();
    const t = tdSach(s), a = _oTim.selectionStart != null ? _oTim.selectionStart : _oTim.value.length, b = _oTim.selectionEnd != null ? _oTim.selectionEnd : a;
    _oTim.value = _oTim.value.slice(0, a) + t + _oTim.value.slice(b);
    try { _oTim.setSelectionRange(a + t.length, a + t.length); } catch (x) { /* không cần */ }
    _oTim.dispatchEvent(new Event("input", {bubbles: true}));
  });
}
function tdChu() {
  const i = $("xaTim"); if (i) { i.placeholder = T("tìm xã, thành phố hoặc nhập toạ độ…"); i.title = T("Tên xã, thành phố; hoặc toạ độ: 20.8652, 106.6838 · 20°51'55\"N 106°41'02\"E · UTM 48Q 571234 2307456 · VN2000 105°45' X Y · đường dẫn Google Maps"); }
  const b = $("xaTimB"); if (b) b.title = T("Tìm xã, thành phố theo tên, hoặc đến một toạ độ");
  const h = $("tdHCo"); if (h) h.placeholder = T("hoặc nhập toạ độ, Enter"); const hb = $("tdHCb"); if (hb) hb.textContent = T("Tìm");
}
/* ---------------- "hành chính tại điểm": ô nhập toạ độ thay cho nhấp bản đồ ---------------- */
(function tdGan() {
  const st = document.createElement("style");
  st.textContent = ".td-dau{background:none;border:0}.td-o{font-size:12px;line-height:1.4}.td-d{display:flex;gap:4px;align-items:center;margin:2px 0}.td-d code{flex:1;font-size:11.5px;user-select:all}" +
    ".td-d button{padding:0 5px;min-height:0}.td-nut{display:flex;flex-wrap:wrap;gap:4px;align-items:center;margin-top:5px}.td-nut button{padding:2px 7px}#tdHC{margin:4px 0;gap:4px}#tdHC[hidden]{display:none}" +
    // bản 3.22.1: danh sách gợi ý của ô tìm nằm trên các nút điều khiển bên dưới (nút vẽ ✎...) và trên các góc bản đồ khác: mỗi nút điều khiển
    // của Leaflet có z-index 800 nên nút đứng sau trong cùng góc che mất danh sách, dù danh sách đặt z-index cao
    ".leaflet-control.ctl23{z-index:1001}.leaflet-top.leaflet-left.td-moGoiY{z-index:1002}";
  document.head.appendChild(st);
  const gy = $("xaGoiY"), goc = gy && gy.closest(".leaflet-top");   // góc chứa ô tìm nổi lên trên các góc khác khi đang mở danh sách gợi ý
  if (gy && goc && typeof MutationObserver === "function") { const dat = () => goc.classList.toggle("td-moGoiY", !gy.hidden); new MutationObserver(dat).observe(gy, {attributes: true, attributeFilter: ["hidden"]}); dat(); }
  const hd = $("vnHD"); if (hd && !$("tdHC")) { hd.insertAdjacentHTML("afterend", `<div id="tdHC" class="row" hidden data-noi18n><input id="tdHCo" type="text" style="flex:1;min-width:0"><button type="button" id="tdHCb"></button></div>`);
    const chay = () => { let p = null; try { p = tdDoc($("tdHCo").value); } catch (e) { msg(e.message, "er", 4000); return; } if (!p) { msg(T("không hiểu toạ độ"), "er", 3000); return; }
      vnHuyVe(true); $("tdHC").hidden = true; tdDen(p, false); map.closePopup(); hcNhap({lat: p.lat, lng: p.lon}); };
    $("tdHCb").onclick = chay;
    $("tdHCo").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); chay(); } e.stopPropagation(); }); }
  tdChu();
})();
const _vnBat3211 = vnBat;
vnBat = function (mode) { const r = _vnBat3211.apply(this, arguments); const e = $("tdHC"); if (e) { e.hidden = mode !== "hc"; if (mode === "hc") setTimeout(() => { try { $("tdHCo").focus(); } catch (x) { /* không cần */ } }, 30); } return r; };
const _vnHuyVe3211 = vnHuyVe;
vnHuyVe = function () { const r = _vnHuyVe3211.apply(this, arguments); const e = $("tdHC"); if (e) e.hidden = true; return r; };
/* ---------------- dán vào trang: nhận thêm độ-phút-giây, UTM, VN-2000, đường dẫn bản đồ ---------------- */
if (typeof gePhanTich === "function") {
  const _ge3211 = gePhanTich;
  gePhanTich = function (txt) {
    const r = _ge3211.apply(this, arguments); if (r) return r;
    const dong = String(txt || "").split(/\r?\n/).filter(l => l.trim());
    let p = null; try { p = tdDoc(dong[0] || ""); } catch (e) { p = null; }
    if (!p && dong.length >= 2 && dong.length <= 4) { try { p = tdDoc(dong.join(" ")); } catch (e) { p = null; } }   // vĩ độ, kinh độ trên hai dòng
    if (p && (p.kieu !== "dd" || p.chinhXac)) return {lat: p.lat, lon: p.lon, ngay: null, ngayGoc: "", url: "", r: null};
    return null;
  };
}
const _setLang3211 = setLang;
setLang = function (l) { _setLang3211(l); tdChu(); if (TD.p && TD.lop) { const mk = TD.lop.getLayers()[0]; if (mk && mk.getPopup()) mk.setPopupContent(tdHTML(TD.p)); } };
