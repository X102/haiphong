// Bản 3.21.1: nhập toạ độ. Bộ đọc toạ độ (thập phân, dấu phẩy thập phân, độ-phút, độ-phút-giây, chữ bán cầu Anh/Việt/Nga, số âm, nhãn,
// UTM, EPSG:326xx, VN-2000 múi 3°/6° có/không KTT, đường dẫn Google Maps/OSM/Yandex; chữ thường không phải toạ độ; lỗi phạm vi) đối chiếu
// pyproj (VN-2000 theo phép chuyển EPSG "VN-2000 to WGS 84 (2)"); dạng xuất UTM, VN-2000; ô tìm trên bản đồ (toạ độ, đảo thứ tự, tên xã
// vẫn tìm được); dấu điểm: tra cứu, thêm điểm mẫu, hành chính tại điểm, vùng tròn, sao chép, đổi KTT; ô toạ độ khi chọn hành chính tại
// điểm; dán vào trang; tiếng Nga.
const {ok, xong} = require("./kiemtra"), {moTrang, loiJS} = require("./trang");
const gan = (a, b, t) => a != null && b != null && Math.abs(a - b) <= t;
const KQ = {"vn1": [20.917900105225772, 106.39600096752716], "vn2": [19.88671788814834, 106.95684448271079], "vn3": [20.92418055666924, 105.64622306850912],
  "vnF": [2308312.6789881173, 596971.868573245], "utm": [20.9187837221683, 106.61065120167672], "utmF": [675170.9177192195, 2308146.019002832]};   // pyproj 3 (PROJ), xem đầu tệp
const mDen = (a, b) => Math.hypot((a[0] - b[0]) * 111320, (a[1] - b[1]) * 111320 * Math.cos(a[0] * Math.PI / 180));
(async () => {
  const {w, $, E, sleep, key, until, errs} = moTrang({geoman: true, truoc: w => { w.DecompressionStream = DecompressionStream;
    Object.defineProperty(w.navigator, "clipboard", {value: {writeText: async t => { w.__chep = t; }, readText: async () => w.__dan || ""}, configurable: true}); }});
  await until(() => E("MAN") && Object.keys(E("ST.diem")).length === 4, 8000, "manifest");
  ok(E("VERSION").localeCompare("3.21.1", undefined, {numeric: true}) >= 0, "bản " + E("VERSION"));
  E("VN.o.datTen = false");
  const doc = s => E(`(() => { try { const p = tdDoc(${JSON.stringify(s)}); return p ? {lat: p.lat, lon: p.lon, kieu: p.kieu, mo: p.mo, ghi: p.ghi} : null; } catch (e) { return {loi: e.message}; } })()`);
  const la = (s, lat, lon, tol, kieu) => { const p = doc(s); return p && !p.loi && gan(p.lat, lat, tol) && gan(p.lon, lon, tol) && (!kieu || p.kieu === kieu) ? p : (console.log("   ✗", s, JSON.stringify(p)), null); };

  // ---------- 1. bộ đọc toạ độ
  const p1 = la("20.8652, 106.6838", 20.8652, 106.6838, 1e-12, "dd"), p2 = doc("43.85, 46.71");
  ok(p1 && !p1.mo && p2 && p2.lat === 43.85 && p2.mo && la("106.6838 20.8652", 20.8652, 106.6838, 1e-12) && la("20,8652; 106,6838", 20.8652, 106.6838, 1e-12) && la("20,8652 106,6838", 20.8652, 106.6838, 1e-12),
     "độ thập phân: «vĩ, kinh»; kinh độ > 90 thì tự đảo; dấu phẩy thập phân; hai số đều ≤ 90 thì báo «hiểu là vĩ độ, kinh độ»");
  ok(la(`20°51'54.72"N 106°41'1.68"E`, 20.8652, 106.6838, 1e-9, "dms") && la("N 20°51.912' E 106°41.028'", 20.8652, 106.6838, 1e-9) && la("20 51 54.72 106 41 1.68", 20.8652, 106.6838, 1e-9) &&
     la("20°51′54.72″ N, 106°41′01.68″ E", 20.8652, 106.6838, 1e-9) && la("20.8652N 106.6838E", 20.8652, 106.6838, 1e-12), "độ-phút-giây, độ-phút, sáu số liền, dấu ′ ″, chữ bán cầu đứng trước hoặc sau");
  ok(la(`20°51'54.72" B, 106°41'01.68" Đ`, 20.8652, 106.6838, 1e-9) && la("vĩ độ 20.8652 Bắc, kinh độ 106.6838 Đông", 20.8652, 106.6838, 1e-12) && la("10°45'N 106°40'Đ", -10.75, 106 + 40 / 60, 1e-9) &&
     la("43°51′ с.ш. 46°42′36″ в.д.", 43.85, 46.71, 1e-9), "tiếng Việt (B, Đ; N là Nam khi có B/Đ; Bắc, Đông) và tiếng Nga (с.ш., в.д.)");
  ok(la("33°52'S 151°12'E", -(33 + 52 / 60), 151.2, 1e-9) && la("40.7128 N, 74.0060 W", 40.7128, -74.006, 1e-12) && la("-33.8688, 151.2093", -33.8688, 151.2093, 1e-12) && la("lon 46.71 lat 43.85", 43.85, 46.71, 1e-12) &&
     la("lat: 43.85; lon: 46.71", 43.85, 46.71, 1e-12), "nam bán cầu, tây bán cầu, số âm, nhãn lat/lon quyết định thứ tự");
  ok(la("48Q 667500 2314000", KQ.utm[0], KQ.utm[1], 1e-9, "utm") && la("EPSG:32648 667500 2314000", KQ.utm[0], KQ.utm[1], 1e-9) && la("UTM 48N 2314000 667500", KQ.utm[0], KQ.utm[1], 1e-9) && la("UTM zone 48 north: E 667500, N 2314000", KQ.utm[0], KQ.utm[1], 1e-9),
     `UTM (48Q, EPSG:32648, đảo E/N, «zone 48 north») = pyproj: ${KQ.utm.map(v => v.toFixed(6)).join(", ")}`);
  const v1 = la("VN2000 105°45' X=2314000 Y=567000", KQ.vn1[0], KQ.vn1[1], 1e-8, "vn2000"), v2 = la("VN-2000 2314000 567000", KQ.vn1[0], KQ.vn1[1], 1e-8);
  ok(v1 && v2 && /mặc định/.test(v2.ghi) && la("VN2000 KTT 106 múi 3: 2200000 600000", KQ.vn2[0], KQ.vn2[1], 1e-8) && la("vn 2000 105 múi 6 X 2314000 Y 567000", KQ.vn3[0], KQ.vn3[1], 1e-8),
     `VN-2000 (KTT 105°45', mặc định, 106°; múi 3° và 6°) = pyproj theo phép chuyển EPSG «VN-2000 to WGS 84 (2)» (sai lệch < 1 mm): ${KQ.vn1.map(v => v.toFixed(7)).join(", ")}`);
  ok(la("https://www.google.com/maps/place/Hai+Phong/@20.8652,106.6838,15z/data=!3m1", 20.8652, 106.6838, 1e-12, "url") && la("https://maps.google.com/?q=20.8652,106.6838", 20.8652, 106.6838, 1e-12) &&
     la("https://www.openstreetmap.org/#map=17/20.86520/106.68380", 20.8652, 106.6838, 1e-12) && la("https://yandex.ru/maps/?ll=46.710000%2C43.850000&z=12", 43.85, 46.71, 1e-12), "đường dẫn Google Maps (@ và q=), OpenStreetMap (#map), Yandex (ll = kinh, vĩ)");
  const kp = ["Thủy Nguyên", "Đông", "Lê Chân 2", "2019", "xã Tây"].map(doc), loi = ["95, 200", "20°75' 106°10'", "UTM 48Q 1234 2314000", "VN2000 105°45' 2314000", "https://example.com/abc"].map(doc);
  ok(kp.every(x => x === null) && loi.every(x => x && x.loi), "chữ thường (tên xã, một số) không phải toạ độ, để ô tìm tìm theo tên; toạ độ sai báo lỗi: " + loi.map(x => x && x.loi).join(" | "));
  const D = E(`tdCacDang({lat: 20.8652, lon: 106.6838}).map(x => x[1])`), u = /UTM 48Q ([\d.]+) ([\d.]+)/.exec(D[2]), vn = /X ([\d.]+) Y ([\d.]+)/.exec(D[3] || "");
  ok(D[0] === "20.865200, 106.683800" && D[1] === `20°51'54.72"N 106°41'01.68"E` && u && gan(+u[1], KQ.utmF[0], 0.06) && gan(+u[2], KQ.utmF[1], 0.06) && vn && gan(+vn[1], KQ.vnF[0], 0.006) && gan(+vn[2], KQ.vnF[1], 0.006),
     "dạng xuất: thập phân, độ-phút-giây, UTM 48Q, VN-2000 (KTT 105°45') = pyproj: " + D.join(" · "));

  // ---------- 2. ô tìm trên bản đồ
  $("xaTimB").click(); await sleep(30);
  ok(/nhập toạ độ/.test($("xaTim").placeholder), "ô tìm ghi rõ nhận cả toạ độ: " + $("xaTim").placeholder);
  const go = async s => { $("xaTim").value = s; $("xaTim").dispatchEvent(new w.Event("input")); await sleep(60); };
  await go(`20°51'54.72"N 106°41'1.68"E`);
  ok(!$("xaGoiY").hidden && /📍 20\.865200, 106\.683800/.test($("xaGoiY").textContent), "gõ toạ độ: gợi ý " + $("xaGoiY").textContent);
  $("xaTim").dispatchEvent(new w.KeyboardEvent("keydown", {key: "Enter", bubbles: true})); await sleep(80);
  const C = E("[map.getCenter().lat, map.getCenter().lng, map.getZoom()]"), pop = () => E("TD.lop && TD.lop.getLayers()[0] && TD.lop.getLayers()[0].getPopup() && TD.lop.getLayers()[0].getPopup().getElement()");
  ok(E("TD.p && [TD.p.lat, TD.p.lon].join()") === "20.8652,106.6838" && gan(C[0], 20.8652, 1e-6) && gan(C[1], 106.6838, 1e-6) && C[2] >= 15 && E("TD.lop.getLayers().length") === 1, "Enter: bay đến đúng toạ độ (phóng ≥ 15), đặt dấu điểm");
  let P = pop();
  ok(P && /UTM 48Q/.test(P.textContent) && /VN-2000/.test(P.textContent) && P.querySelectorAll("[data-td]").length === 5 && P.querySelectorAll("[data-td-chep]").length === 4, "khung dấu điểm: 4 dạng toạ độ để sao chép, các nút việc");
  P.querySelector('[data-td-chep="utm"]').click(); await sleep(20);
  ok(/^UTM 48Q [\d.]+ [\d.]+$/.test(w.__chep || ""), "sao chép dạng UTM: " + w.__chep);
  const kt = P.querySelector("[data-td-ktt]"); kt.value = "105.5"; kt.dispatchEvent(new w.Event("change", {bubbles: true})); await sleep(20);
  ok(E("TD.ktt") === 105.5 && /KTT 105°30'/.test(pop().textContent), "đổi kinh tuyến trục VN-2000 (105°30'): dạng VN-2000 tính lại");
  pop().querySelector("[data-td-ktt]").value = "105.75"; pop().querySelector("[data-td-ktt]").dispatchEvent(new w.Event("change", {bubbles: true})); await sleep(20);
  // tra cứu, thêm điểm mẫu, vùng tròn
  pop().querySelector('[data-td="tra"]').click(); await sleep(50);
  const pr = E("PROBE && [PROBE.lat, PROBE.lon]");
  ok(pr && mDen(pr, [20.8652, 106.6838]) < 8, `Tra cứu điểm: điểm tra cứu đặt vào ô 10 m chứa toạ độ (cách ${pr && mDen(pr, [20.8652, 106.6838]).toFixed(1)} m)`);
  E("TD.lop.getLayers()[0].openPopup()"); await sleep(20);
  const n0 = Object.keys(E("ST.diem")).length; pop().querySelector('[data-td="diem"]').click(); await sleep(50);
  const ds = E("Object.values(ST.diem).map(p => [p.lat, p.lon, p.ghi_chu])"), moi = ds[ds.length - 1];
  ok(ds.length === n0 + 1 && mDen(moi, [20.8652, 106.6838]) < 8 && /toạ độ nhập: 20\.865200, 106\.683800/.test(moi[2]), "Thêm điểm mẫu tại toạ độ, ghi chú toạ độ nhập");
  E("TD.lop.getLayers()[0].openPopup()"); await sleep(20);
  pop().querySelector("[data-td-r]").value = "500"; const nv = E("vnDS().length"); pop().querySelector('[data-td="tron"]').click(); await sleep(50);
  const vt = E("(() => { const g = vnDS().slice(-1)[0]; return {n: vnDS().length, hinh: g.hinh, ha: g.ha, tam: g.tam}; })()");
  ok(vt.n === nv + 1 && vt.hinh === "tron" && gan(vt.ha, Math.PI * 500 * 500 / 1e4, 1e-4 * 78.54) && E("TD.r") === 500, `Vùng tròn bán kính 500 m quanh toạ độ: ${vt.ha.toFixed(4)} ha = πr² ${(Math.PI * 25).toFixed(4)} ha`);
  // hành chính tại điểm từ dấu điểm
  E(`window.NOMI = []; window.F1 = window.fetch; window.fetch = async (u, o) => { const s = String(u);
    if (/nominatim\\.openstreetmap\\.org\\/reverse/.test(s)) { NOMI.push({lat: /lat=([\\d.-]+)/.exec(s)[1], lon: /lon=([\\d.-]+)/.exec(s)[1], z: +/zoom=(\\d+)/.exec(s)[1]});
      return {ok: true, status: 200, json: async () => ({osm_type: "relation", osm_id: 9, name: "Hải Phòng", display_name: "Hải Phòng, Việt Nam", addresstype: "city", place_rank: 8,
        geojson: {type: "Polygon", coordinates: [[[106.5, 20.7], [106.9, 20.7], [106.9, 21.0], [106.5, 21.0], [106.5, 20.7]]]}})}; }
    return F1(u, o); }; hcCho = async () => {}; 0`);
  E("TD.lop.getLayers()[0].openPopup()"); await sleep(20);
  pop().querySelector('[data-td="hc"]').click(); await until(() => /cấp hành chính chứa điểm/.test(($("vnHC") || {}).textContent || ""), 8000, "hành chính");
  ok(E("NOMI.filter(q => q.z !== 18).length") === 7 && E("NOMI[0].lat") === "20.865200" && E("NOMI[0].lon") === "106.683800" && E("HC.ds.length") === 1, "Hành chính tại điểm: hỏi Nominatim đúng toạ độ nhập (20.865200, 106.683800)");
  // đảo thứ tự khi mơ hồ, tên xã vẫn tìm được
  $("xaTimB").click(); $("xaTimB").click(); await sleep(20);
  await go("43.85, 46.71");
  ok($("xaGoiY").querySelectorAll("li[data-i]").length === 2 && /⇄ 46\.710000, 43\.850000/.test($("xaGoiY").textContent), "hai số đều ≤ 90: gợi ý thêm dòng ⇄ đảo thứ tự");
  $("xaTim").dispatchEvent(new w.KeyboardEvent("keydown", {key: "ArrowDown", bubbles: true})); $("xaTim").dispatchEvent(new w.KeyboardEvent("keydown", {key: "Enter", bubbles: true})); await sleep(60);
  ok(E("[TD.p.lat, TD.p.lon].join()") === "46.71,43.85", "chọn dòng ⇄: vĩ độ 46.71, kinh độ 43.85");
  await go("95, 200");
  ok(/⚠ toạ độ ngoài phạm vi/.test($("xaGoiY").textContent), "toạ độ sai: gợi ý báo lỗi");
  await go("Đông");
  ok(/Đông/.test($("xaGoiY").textContent) && !/📍/.test($("xaGoiY").textContent), "gõ tên xã: vẫn tìm theo tên như cũ");

  // ---------- 3. ô toạ độ khi chọn hành chính tại điểm
  E("NOMI.length = 0"); $("bVNC").click(); await sleep(20);
  w.document.querySelector('#vnCC [data-ve="hc"]').click(); await sleep(50);
  ok(E("VN.mode") === "hc" && !$("tdHC").hidden, "chọn «Hành chính tại điểm»: hiện ô nhập toạ độ thay cho nhấp bản đồ");
  $("tdHCo").value = "VN2000 105°45' X=2314000 Y=567000"; $("tdHCo").dispatchEvent(new w.KeyboardEvent("keydown", {key: "Enter", bubbles: true}));
  await until(() => E("NOMI.filter(q => q.z !== 18).length") === 7, 8000, "hành chính từ ô toạ độ");
  ok(E("VN.mode") === null && $("tdHC").hidden && E("NOMI[0].lat") === KQ.vn1[0].toFixed(6) && E("NOMI[0].lon") === KQ.vn1[1].toFixed(6), `ô toạ độ (VN-2000): hỏi Nominatim tại ${KQ.vn1[0].toFixed(6)}, ${KQ.vn1[1].toFixed(6)}; tắt chế độ nhấp`);
  w.document.querySelector('#vnCC [data-ve="hc"]').click(); await sleep(30); key("Escape"); await sleep(20);
  ok($("tdHC").hidden && E("VN.mode") === null, "Esc: ô toạ độ ẩn cùng chế độ");

  // ---------- 4. dán vào trang
  const dan = s => { const ev = new w.Event("paste", {bubbles: true, cancelable: true}); ev.clipboardData = {getData: () => s}; w.document.dispatchEvent(ev); };
  let n1 = Object.keys(E("ST.diem")).length; dan("48Q 667500 2314000"); await sleep(50);
  const d2 = E("Object.values(ST.diem).slice(-1)[0]"), n2 = Object.keys(E("ST.diem")).length;
  ok(n2 === n1 + 1 && mDen([d2.lat, d2.lon], KQ.utm) < 8, "dán UTM vào trang: tạo điểm mẫu tại đúng chỗ");
  dan("12 34"); await sleep(30); dan("2019 2020"); await sleep(30);
  ok(Object.keys(E("ST.diem")).length === n2, "dán hai số ngắn (12 34, 2019 2020): không tạo điểm nhầm");

  // ---------- 5. tiếng Nga
  E("setLang('ru')"); await sleep(60);
  E("tdDen({lat: 20.8652, lon: 106.6838, kieu: 'dd', ghi: '', mo: false})"); await sleep(30);
  ok(/координат/.test($("xaTim").placeholder) && /Справка по точке/.test(pop().textContent) && /Круговая область/.test(pop().textContent) && /Координаты/.test(pop().textContent), "tiếng Nga: ô tìm, khung dấu điểm");
  ok(!errs.length, loiJS(errs));
  xong();
})();
