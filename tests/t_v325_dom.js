// Bản 3.25: mở cả đa giác vùng biến động (và vùng nghiên cứu) trong Google Earth. Dùng lại cảnh giả lập của t_v323_dom.js (bậc NDVI 0.8 -> 0.3
// ở một phần ba bên trái giữa 15/05 và 15/06/2020). Kiểm: nút 🌍 ở từng dòng, trong chi tiết vùng, phía trên bảng; KML chép vào bộ nhớ tạm
// (đọc lại bằng DOMParser): một Placemark, tên, kiểu màu, LookAt, ExtendedData, mô tả có thời điểm; diện tích đa giác KML (tính lại theo
// hệ số mét/độ WGS84) khớp diện tích vùng; mở Google Earth đúng khung lần đầu, các lần sau chỉ chép, Shift + bấm mở tab mới; mọi vùng
// đang hiện: thư mục Giảm/Tăng; tải KML mọi vùng; không chép được thì tải tệp; vùng nghiên cứu; tiếng Nga.
const {ok, xong} = require("./kiemtra"), {moTrang, loiJS} = require("./trang");
(async () => {
  const {w, $, E, sleep, key, until, errs, blobs, docBlob} = moTrang({geoman: true});
  await until(() => E("MAN") && Object.keys(E("ST.diem")).length === 4, 8000, "manifest");
  ok(E("VERSION").localeCompare("3.25", undefined, {numeric: true}) >= 0, "bản " + E("VERSION"));
  E("setYear(2025)"); key("o"); await sleep(50); await until(() => E("VG.xa && VG.xa.length") === 2, 5000, "ranh giới xã"); key("o"); await sleep(20);
  E(`window.GEN = {
    ngay: {}, x0: null, x1: null, canh: {},
    vung(X) { const a = GEN.x0 + (GEN.x1 - GEN.x0) / 3, b = GEN.x0 + 2 * (GEN.x1 - GEN.x0) / 3; return X < a ? "dat" : X < b ? "nuoc" : "xanh"; },
    ndvi(X, Y, t) { return GEN.ndviR(GEN.vung(X), t, 0.01 * (((Math.floor(X / 10) * 31 + Math.floor(Y / 10) * 17) % 13) / 13)); },
    ndviR(v, t, n) {
      if (v === "dat") return (t < 2020 + 151 / 366 ? 0.8 : 0.3) + 0.04 * Math.sin(2 * Math.PI * t) + n;          // tụt bậc giữa 15/05 và 15/06/2020 (31/05)
      if (v === "nuoc") return (t < 2020 ? -0.05 : -0.45) + n; return 0.6 + 0.05 * Math.sin(2 * Math.PI * t) + n; },
    may(X, Y, di) { return (Math.floor(X / 10) + Math.floor(Y / 10) + di) % 9 === 0; }
  };
  [2019, 2020, 2021].forEach(y => { GEN.ngay[y] = Array.from({length: 12}, (_, m) => y + "-" + String(m + 1).padStart(2, "0") + "-15"); });
  S2OC.tim = async o => { const y = +o.datetime.split("/")[1].slice(0, 4); return (GEN.ngay[y] || []).map((d, di) => { const sc = {id: y + "_" + di, ngay: d, di, epsg: 32648, s: 1e-4, o: 0, ng: "s2", may: 10, f: {}}; GEN.canh[sc.id] = sc; return sc; }); };
  S2OC.url = (sc, b) => "fake://" + sc.id + "/" + b; S2OC.chuanBi = async () => {};
  S2OC.layMau = async (u, G) => { const m = /^fake:\\/\\/([^/]+)\\/(\\w+)$/.exec(u), sc = GEN.canh[m[1]], b = m[2], n = G.X.length, o = new Float32Array(n);
    if (GEN.x0 == null) { let a = Infinity, z = -Infinity; for (let k = 0; k < n; k++) { a = Math.min(a, G.X[k]); z = Math.max(z, G.X[k]); } GEN.x0 = a; GEN.x1 = z; GEN.vi = Array.from(G.X, X => GEN.vung(X)); }
    const t = HQC.namTP(sc.ngay);
    for (let k = 0; k < n; k++) { const X = G.X[k], Y = G.Y[k];
      if (b === "SCL") o[k] = GEN.may(X, Y, sc.di) ? 9 : GEN.vung(X) === "nuoc" ? 6 : 4;
      else { const v = GEN.ndvi(X, Y, t), b8 = 3000; o[k] = b === "B8" ? b8 : b === "B4" ? b8 * (1 - v) / (1 + v) : 1000; } }
    return o; };
  0`);
  $("bHQ").click(); await until(() => !$("hqP").hidden && $("hqVung").options.length > 2, 4000, "mở bảng hồi quy");
  ok(!!$("hqBoNuoc") && $("hqBoNuoc").checked && $("hqNuocNg").value === "50" && $("hqVbdMuc").value === "vua" && $("hqVbdMin").value === "0.05" && $("hqTG").checked && !!w.document.querySelector('#hqP [data-htab="vbd"]'),
     "ô mới: không tính mặt nước ổn định (mặc định bật, ≥ 50 %), vùng biến động vừa + mạnh, ≥ 0.05 ha, lưu chuỗi theo ngày; thẻ «Vùng biến động»");
  const dat = (id, v) => { $(id).value = String(v); $(id).dispatchEvent(new w.Event("change")); };
  dat("hqVung", "tinh"); dat("hqLuoi", "300"); dat("hqA", 2019); dat("hqB", 2021);
  $("hqChay").click(); await until(() => /xong/.test($("hqTT").textContent) || /lỗi/.test($("hqTT").textContent), 60000, "tính hồi quy");
  ok(/xong: 3 năm, 3 kỳ · 36 cảnh dùng được/.test($("hqTT").textContent), "trạng thái: " + $("hqTT").textContent);

  dat("hqKy", "2019-2020"); E(`hqTab("vbd")`); await sleep(400);
  await until(() => E(`!!hqVbdDS(HQ.kq, hqKyDang()).ds[0].tg`), 5000, "thời điểm vùng 1");
  E(`window.__mo = []; window.__chep = []; window.__cmd = true; window.open = u => { __mo.push(u); return null; };
     document.execCommand = c => { if (c !== "copy" || !__cmd) return false; const t = document.body.lastElementChild; __chep.push(t && t.value); return true; }; 0`);
  const tin = () => [...$("msgs").children].map(d => d.textContent).slice(-1)[0] || "";
  const KML = s => { const x = new w.DOMParser().parseFromString(s, "application/xml"); return x; };
  const dtKML = pm => {                                   // diện tích (ha) các đa giác của một Placemark: mét/độ WGS84 tại vĩ độ tâm
    let s = 0;
    pm.querySelectorAll("Polygon").forEach(pg => { const vong = el => el.textContent.trim().split(/\s+/).map(q => q.split(",").map(Number));
      const ngoai = vong(pg.querySelector("outerBoundaryIs coordinates")), lo = [vong(pg.querySelector("outerBoundaryIs coordinates"))].concat([...pg.querySelectorAll("innerBoundaryIs coordinates")].map(vong));
      const f = ngoai.reduce((a, q) => a + q[1], 0) / ngoai.length * Math.PI / 180, my = 111132.954 - 559.822 * Math.cos(2 * f) + 1.175 * Math.cos(4 * f), mx = 111412.84 * Math.cos(f) - 93.5 * Math.cos(3 * f);
      lo.forEach((r, k) => { let a = 0; for (let i = 0; i < r.length - 1; i++) a += r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1]; s += (k ? -1 : 1) * Math.abs(a) / 2 * mx * my; }); });
    return s / 1e4; };

  // ---------- 1. nút trong bảng
  const N = E(`(() => { const e = $("hqVbd"); return {th: !!e.querySelector("th.hq-geth"), rows: e.querySelectorAll("tr[data-vid]").length, nut: e.querySelectorAll("tr[data-vid] [data-ge]").length,
    kml: !!e.querySelector('[data-vbdge="kml"]'), ge: (e.querySelector('[data-vbdge="ge"]') || {}).textContent, n: hqVbdDS(HQ.kq, hqKyDang()).ds.length}; })()`);
  ok(N.th && N.rows > 0 && N.nut === N.rows && N.kml && N.ge === "🌍 Google Earth", `bảng vùng biến động: ${N.nut}/${N.rows} dòng có nút 🌍; phía trên bảng có KML và «${N.ge}»`);

  // ---------- 2. một vùng: KML chép vào bộ nhớ tạm, mở Google Earth đúng khung
  const chon0 = E("HQV.chon");
  $("hqVbd").querySelector('[data-ge="1"]').click(); await sleep(60);
  const D1 = E(`(() => { const d = hqVbdDS(HQ.kq, hqKyDang()).ds[0]; return {id: d.id, ha: d.ha, bb: d.bbLL, lat: d.lat, lon: d.lon, r: gekTam(d.bbLL).r, chon: HQV.chon, mo: __mo.slice(), chep: __chep.slice()}; })()`);
  if (process.env.KML_RA) require("fs").writeFileSync(process.env.KML_RA, D1.chep[0]);   // gỡ lỗi: KML thật để dán thử vào Google Earth
  const x1 = KML(D1.chep[0]), pm1 = x1.querySelectorAll("Placemark"), m = /^https:\/\/earth\.google\.com\/web\/@(-?[\d.]+),(-?[\d.]+),0a,(\d+)d,35y,0h,0t,0r$/.exec(D1.mo[0] || "");
  ok(D1.mo.length === 1 && m && +m[1] > D1.bb[1] && +m[1] < D1.bb[3] && +m[2] > D1.bb[0] && +m[2] < D1.bb[2] && +m[3] === D1.r && D1.chon === chon0,
     `bấm 🌍 dòng 1: mở Google Earth ${D1.mo[0]} (tâm khung vùng, khoảng nhìn ${D1.r} m), không đổi dòng đang chọn`);
  ok(!x1.querySelector("parsererror") && pm1.length === 1 && x1.querySelector("Placemark > name").textContent === `#1 giảm ${D1.ha.toFixed(2)} ha` && x1.querySelector("Placemark > styleUrl").textContent === "#vbd_giam" &&
     x1.querySelector('Style[id="vbd_giam"] LineStyle color').textContent === "ff1e1ec8" && x1.querySelector('Style[id="vbd_giam"] PolyStyle color').textContent === "401e1ec8" &&
     +x1.querySelector("Placemark > LookAt range").textContent === D1.r,
     `KML hợp lệ: 1 Placemark «${x1.querySelector("Placemark > name").textContent}», kiểu #vbd_giam (viền ff1e1ec8, nền 40), LookAt ${D1.r} m`);
  const ha1 = dtKML(pm1[0]);
  ok(Math.abs(ha1 - D1.ha) < 0.03 * D1.ha, `diện tích đa giác trong KML ${ha1.toFixed(3)} ha = diện tích vùng ${D1.ha.toFixed(3)} ha (lệch ${(100 * (ha1 / D1.ha - 1)).toFixed(2)} %)`);
  const ed = Object.fromEntries([...x1.querySelectorAll("ExtendedData Data")].map(e => [e.getAttribute("name"), e.querySelector("value").textContent]));
  const mt = x1.querySelector("Placemark > description").textContent;
  ok(Math.abs(+ed.dien_tich_ha - D1.ha) < 1e-3 && ed.chieu === "giam" && ed.kieu_bien_dong === "dot_ngot" && ed.tu_ngay === "2020-05-15" && ed.den_ngay === "2020-06-15" && Math.abs(+ed.tam_vi_do - D1.lat) < 1e-6 &&
     /Thời điểm biến động:<\/b> đột ngột giữa 15\/05\/2020 và 15\/06\/2020/.test(mt) && /Diện tích: [\d.]+ ha \(mạnh/.test(mt) && /điểm đại diện \(trong vùng\)/.test(mt),
     `thuộc tính (${Object.keys(ed).length} trường: diện tích, tâm, ${ed.kieu_bien_dong} ${ed.tu_ngay} → ${ed.den_ngay}) và mô tả HTML có thời điểm biến động`);
  ok(/mở Google Earth ở tab mới/.test(tin()) && /Ctrl\+V/.test(tin()), "thông báo lần đầu: " + tin().slice(0, 120));

  // ---------- 3. lần sau chỉ chép; Shift + bấm mở tab mới
  E("__chep = []"); $("hqVbd").querySelector('[data-ge="1"]').click(); await sleep(60);
  const c2 = E("({mo: __mo.length, k: __chep.slice(-1)[0]})");
  ok(c2.mo === 1 && /<name>#1 /.test(c2.k) && /sang tab Google Earth/.test(tin()), "bấm lần hai: chỉ chép KML, không mở thêm tab; " + tin().slice(0, 70));
  $("hqVbd").querySelector('[data-ge="1"]').dispatchEvent(new w.MouseEvent("click", {bubbles: true, shiftKey: true})); await sleep(60);
  ok(E("__mo.length") === 2, "Shift + bấm: mở tab Google Earth mới");
  const n2 = true;
  // nhiều vùng hai chiều: thư mục Giảm / Tăng, hai kiểu màu
  const xg = KML(E(`(() => { const d = hqVbdDS(HQ.kq, hqKyDang()).ds[0]; return hqVbdKML(HQ.kq, hqKyDang(), [d, Object.assign({}, d, {id: 99, loai: "tang", tg: null})]); })()`));
  ok([...xg.querySelectorAll("Folder > name")].map(e => e.textContent).join("|") === "Giảm (1)|Tăng (1)" && xg.querySelector('Folder:nth-of-type(2) Placemark > styleUrl').textContent === "#vbd_tang" &&
     xg.querySelector('Style[id="vbd_tang"] LineStyle color').textContent === "ff3b8414" && /<name>#99 tăng /.test(new w.XMLSerializer().serializeToString(xg)),
     "nhiều vùng: thư mục «Giảm (1)», «Tăng (1)», vùng tăng tô xanh (ff3b8414)");

  // ---------- 4. mọi vùng đang hiện; tải KML mọi vùng
  $("hqVbd").querySelector('[data-vbdge="ge"]').click(); await sleep(100);
  const T4 = E(`(() => { const ds = hqVbdDS(HQ.kq, hqKyDang()).ds.slice(0, HQV.xem); return {n: ds.length, g: ds.filter(d => d.loai === "giam").length, t: ds.filter(d => d.loai === "tang").length, k: __chep.slice(-1)[0]}; })()`);
  const x4 = KML(T4.k), th = [...x4.querySelectorAll("Folder > name")].map(e => e.textContent);
  ok(x4.querySelectorAll("Placemark").length === T4.n && th.includes(`Giảm (${T4.g})`) && (T4.t === 0 || th.includes(`Tăng (${T4.t})`)) && /<Document><name>Vùng biến động /.test(T4.k),
     `«🌍 Google Earth» phía trên bảng: ${T4.n} vùng đang hiện, thư mục ${th.join(", ")}`);
  let nb = blobs.length; $("hqVbd").querySelector('[data-vbdge="kml"]').click(); await until(() => blobs.length > nb, 5000, "KML mọi vùng");
  const x5 = KML(await docBlob(blobs[blobs.length - 1]));
  ok(x5.querySelectorAll("Placemark").length === N.n && !x5.querySelector("parsererror"), `tải KML: ${N.n} vùng (mọi vùng, như GeoJSON)`);

  // ---------- 5. chi tiết vùng
  $("hqVbd").querySelector('tr[data-vid="1"]').click(); await sleep(80);
  const ct = $("hqVbdCT");
  ok(!!ct.querySelector('[data-vctge="ge"]') && !!ct.querySelector('[data-vctge="kml"]'), "chi tiết vùng #1 có nút «🌍 Google Earth» và KML");
  ct.querySelector('[data-vctge="ge"]').click(); await sleep(60);
  ok(/<name>#1 /.test(E("__chep.slice(-1)[0]")) && E("__mo.length") === (n2 ? 2 : 1), "nút trong chi tiết: chép KML vùng #1");
  nb = blobs.length; ct.querySelector('[data-vctge="kml"]').click(); await until(() => blobs.length > nb, 5000, "KML một vùng");
  ok(KML(await docBlob(blobs[blobs.length - 1])).querySelectorAll("Placemark").length === 1, "KML trong chi tiết: tải đúng một vùng");

  // ---------- 6. không chép được: tải tệp
  E("__cmd = false"); nb = blobs.length; $("hqVbd").querySelector('[data-ge="1"]').click(); await until(() => blobs.length > nb, 5000, "tải khi không chép được");
  ok(/không cho chép vào bộ nhớ tạm: đã tải \S*_vung1\S*\.kml/.test(tin()) && /<name>#1 /.test(await docBlob(blobs[blobs.length - 1])), "trình duyệt không cho chép: tải tệp KML của vùng, " + tin().slice(0, 90));
  E("__cmd = true");

  // ---------- 7. vùng nghiên cứu
  $("hqVbdCT").querySelector('[data-vct="vung"]').click(); await sleep(80);
  E("vnMo(true)"); await sleep(150);
  const gb = w.document.querySelector('#vnCT [data-c="ge"]');
  ok(!!gb, "Vùng nghiên cứu: nút «🌍 Google Earth» cạnh KML");
  gb.click(); await sleep(60);
  const G = E(`(() => { const g = vnG(); return {ten: g.ten, n: vgMP(g.geom).length, ha: g.ha, k: __chep.slice(-1)[0]}; })()`), x7 = KML(G.k);
  ok(x7.querySelector("Placemark > name").textContent === G.ten && x7.querySelectorAll("Polygon").length === G.n && Math.abs(dtKML(x7.querySelector("Placemark")) - G.ha) < 0.03 * G.ha,
     `vùng nghiên cứu «${G.ten}»: KML đúng tên, ${G.n} mảnh, diện tích khớp`);
  E("vnMo(false)");

  // ---------- 8. tiếng Nga
  E(`setLang("ru")`); await sleep(100); E(`hqTab("vbd")`); await sleep(200);
  const tt = $("hqVbd").querySelector('[data-ge="1"]').title;
  $("hqVbd").querySelector('[data-ge="1"]').click(); await sleep(60);
  ok(/открыть полигон этого участка в Google Earth/.test(tt) && /Скопировано: участок №1 \(KML\)/.test(tin()) && /<name>#1 снижение /.test(E("__chep.slice(-1)[0]")) && /Момент изменения/.test(E("__chep.slice(-1)[0]")),
     "tiếng Nga: chú thích nút, thông báo, tên và mô tả trong KML");
  E(`setLang("vi")`); await sleep(50);
  ok(errs.length === 0, loiJS(errs));
  xong();
})();
