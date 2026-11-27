// Bản 3.21: ① hành chính tại điểm (Nominatim giả: 7 cấp, trùng, lỗi, không phải đa giác; 1 yêu cầu/giây; lấy ranh giới làm vùng, diện tích
// = geopandas); ② giám sát toàn diện trên vùng đó: Sentinel-2 giả có đáp án (biển lùi dần, NDVI nửa bắc tăng, độ đục trong nước tăng,
// mây theo điểm ảnh) -> ảnh tổng hợp trung vị/trung bình/lớn nhất từng kỳ, mặt nạ nước, diện tích nước, chuyển đổi nước–đất, chất lượng
// nước chỉ trong nước, xu thế Sen + Mann–Kendall (vùng, từng điểm ảnh) tính lại độc lập; nhận định, biểu đồ, bảng, bản đồ, ghép kỳ, CSV,
// GeoTIFF, GeoJSON; dừng giữa chừng; ③ MODIS MOD13Q1 qua Planetary Computer giả (lật trang STAC, cảnh trùng, vé SAS theo tài khoản/thùng
// chứa, lưới sin), lớp tham chiếu JRC, WorldCover, Esri LULC, DEM, vùng cháy; ④ Xuất bản đồ nhiều kỳ (ghép, từng kỳ một tệp); ⑤ báo cáo
// tổng hợp HTML, ZIP (CSV, GeoTIFF, bản đồ in); ⑥ tiếng Nga.
const {ok, xong} = require("./kiemtra"), {moTrang, loiJS} = require("./trang"), fs = require("fs"), {execSync} = require("child_process");
const gan = (a, b, t) => a != null && Math.abs(a - b) <= t;
const VIET = /[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i;
(async () => {
  const {w, $, E, sleep, key, until, errs, blobs, docBlob} = moTrang({geoman: true, truoc: w => { w.DecompressionStream = DecompressionStream; }});
  await until(() => E("MAN") && Object.keys(E("ST.diem")).length === 4, 8000, "manifest");
  ok(E("VERSION").localeCompare("3.21", undefined, {numeric: true}) >= 0, "bản " + E("VERSION"));
  E("VN.o.datTen = false");
  E(`HTMLCanvasElement.prototype.toBlob = function (cb, t) { const png = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=="), c => c.charCodeAt(0)), jpg = new Uint8Array([0xFF,0xD8,0xFF,0xE0,0,16,0x4A,0x46,0x49,0x46,0,1,1,0,0,1,0,1,0,0,0xFF,0xD9]);
    cb(new Blob([/png/.test(t || "image/png") ? png : jpg], {type: t || "image/png"})); }`);
  E(`window.TAI = []; { const d0 = download; download = function (ten, du, kieu) { TAI.push({ten, du}); return d0.apply(this, arguments); }; }`);
  const doc = async b => Buffer.from(await new Promise(res => { const fr = new w.FileReader(); fr.onload = () => res(fr.result); fr.readAsArrayBuffer(b); }));
  const dat = (id, v) => { $(id).value = String(v); $(id).dispatchEvent(new w.Event("change", {bubbles: true})); };
  const tich = (sel, on) => { const i = w.document.querySelector(sel); if (!i) return false; i.checked = on; i.dispatchEvent(new w.Event("change", {bubbles: true})); return true; };

  // ---------- 1. thanh công cụ
  const nhom = E(`[...document.querySelectorAll("#thanhCC .cc-ten")].map(e => e.textContent + ":" + [...e.nextElementSibling.querySelectorAll("button,select")].map(b => b.id).join(","))`);
  ok(/^Phân tích:.*bHQ,bGS/.test(nhom[1]) && /^Trình bày:bXB,bTang,bBCT,selDock$/.test(nhom[2]), "nút Giám sát (nhóm Phân tích, sau Hồi quy), nút Báo cáo (nhóm Trình bày): " + nhom.slice(1, 3).join(" | "));

  // ---------- 2. hành chính tại điểm
  E("map.setView([43.85, 46.71], 10, {animate: false})"); await sleep(30);
  const C = E("(() => { const c = map.getCenter(); return [c.lng, c.lat]; })()");
  const vuong = (d, dx) => [[[C[0] - (dx || d), C[1] - d], [C[0] + (dx || d), C[1] - d], [C[0] + (dx || d), C[1] + d], [C[0] - (dx || d), C[1] + d], [C[0] - (dx || d), C[1] - d]]];
  const huyen = [[[C[0] - 0.2, C[1] - 0.2], [C[0] + 0.2, C[1] - 0.2], [C[0] + 0.25, C[1] + 0.05], [C[0], C[1] + 0.2], [C[0] - 0.22, C[1] + 0.1], [C[0] - 0.2, C[1] - 0.2]]];
  const lang = [vuong(0.01).map(r => r.map(([x, y]) => [x - 0.012, y])), vuong(0.008).map(r => r.map(([x, y]) => [x + 0.012, y]))];
  const R_ = {3: {osm_type: "relation", osm_id: 60189, name: "Россия", display_name: "Россия", addresstype: "country", place_rank: 4, geojson: {type: "Polygon", coordinates: vuong(3)}},
    5: {osm_type: "relation", osm_id: 109876, name: "Дагестан", display_name: "Дагестан, Россия", addresstype: "state", place_rank: 8, geojson: {type: "Polygon", coordinates: vuong(1)}},
    8: {osm_type: "relation", osm_id: 1749112, name: "Кизлярский район", display_name: "Кизлярский район, Дагестан, Россия", addresstype: "county", place_rank: 12, geojson: {type: "Polygon", coordinates: huyen}},
    12: 500, 14: {osm_type: "relation", osm_id: 2222, name: "Кизляр", display_name: "Кизляр, Кизлярский район, Дагестан, Россия", addresstype: "town", place_rank: 16, geojson: {type: "MultiPolygon", coordinates: lang}},
    16: {osm_type: "way", osm_id: 5, name: "улица", geojson: {type: "Point", coordinates: C}}};
  R_[10] = R_[8];
  E(`window.NOMI = []; window.NOMI_R = ${JSON.stringify(R_)}; window.F1 = window.fetch; window.fetch = async (u, o) => { const s = String(u);
    if (/nominatim\\.openstreetmap\\.org\\/reverse/.test(s)) { const z = +/zoom=(\\d+)/.exec(s)[1], r = NOMI_R[z]; NOMI.push({z, t: Date.now(), lang: /accept-language=(\\w+)/.exec(s)[1], poly: /polygon_geojson=1/.test(s)});
      return {ok: r !== 500, status: r === 500 ? 500 : 200, json: async () => (r === undefined ? {error: "Unable to geocode"} : r)}; }
    return F1(u, o); }; 0`);
  $("bVNC").click(); await sleep(20);
  ok(!!w.document.querySelector('#vnCC [data-ve="hc"]') && !!w.document.querySelector('#vnBay [data-bay="hc"]'), "nút «Hành chính tại điểm» trong bảng Vùng nghiên cứu và trên nút bút của bản đồ");
  w.document.querySelector('#vnCC [data-ve="hc"]').click(); await sleep(10);
  ok(E("VN.mode") === "hc" && !$("vnBat").hidden && /cấp hành chính/.test($("vnHD").textContent), "bật chế độ: lớp bắt chuột, dòng hướng dẫn");
  key("Escape"); await sleep(10);
  ok(E("VN.mode") === null && $("vnBat").hidden, "Esc huỷ");
  w.document.querySelector('#vnBay [data-bay="hc"]').click(); await sleep(10);
  const PE = E("typeof PointerEvent !== 'undefined'"), ev = (k, x, y) => $("vnBat").dispatchEvent(new (PE ? w.PointerEvent : w.MouseEvent)((PE ? {down: "pointerdown", up: "pointerup"} : {down: "mousedown", up: "mouseup"})[k], {clientX: x, clientY: y, bubbles: true, cancelable: true, button: 0, pointerId: 1}));
  const nV0 = E("vnDS().length");
  ev("down", 450, 350); ev("up", 450, 350);
  await until(() => /cấp hành chính chứa điểm|không tìm được/.test(($("vnHC") || {}).textContent || ""), 15000, "tra hành chính");
  const NQ = E("NOMI").filter(q => q.poly), ds = E("HC.ds.map(x => [x.id, x.ten, x.kieu])");   // bản 3.22: hỏi trước điểm chi tiết (zoom 18, không đa giác); Overpass, details không có thì quay về hỏi theo mức phóng
  const gian = NQ.slice(1).map((q, i) => q.t - NQ[i].t);
  ok(NQ.length === 7 && NQ.map(q => q.z).join() === "3,5,8,10,12,14,16" && NQ.every(q => q.poly && q.lang === "vi") && Math.min(...gian) >= 1000,
     `hỏi Nominatim đủ 7 cấp, xin đa giác, theo ngôn ngữ trang, cách nhau ≥ 1 s (tối thiểu ${Math.min(...gian)} ms)`);
  ok(ds.length === 4 && ds.map(x => x[1]).join("|") === "Россия|Дагестан|Кизлярский район|Кизляр" && E("VN.mode") === null,
     "4 cấp chứa điểm, từ cao xuống thấp; bỏ cấp trùng, cấp lỗi, kết quả không phải đa giác; tắt chế độ nhấp: " + ds.map(x => x[1] + " (" + x[2] + ")").join(", "));
  ok(/quốc gia/.test($("vnHC").textContent) && /huyện, quận/.test($("vnHC").textContent) && /thị trấn/.test($("vnHC").textContent), "danh sách ghi kiểu cấp (quốc gia, huyện, thị trấn)");
  w.document.querySelector('#vnHC [data-hc="r109876"][data-xem]').click(); await sleep(20);
  ok(E("HC.lop.getLayers().filter(l => l.feature || l.getLayers).length") >= 1 && vnDS_len() === nV0, "👁 hiện ranh giới trên bản đồ, chưa tạo vùng");
  function vnDS_len() { return E("vnDS().length"); }
  w.document.querySelector('#vnHC [data-hc="r1749112"]:not([data-xem])').click(); await sleep(30);
  const G1 = E("(() => { const g = vnG(); return g && {id: g.id, ten: g.ten, hinh: g.hinh, ha: g.ha, osm: g.osm, cap: g.cap_hc, dd: g.dia_danh}; })()");
  const cea = mp => +execSync(`python3 -c "import json,sys; from shapely.geometry import shape; import geopandas as gpd; print(gpd.GeoSeries([shape(json.loads(sys.argv[1]))], crs=4326).to_crs('+proj=cea +datum=WGS84').area.iloc[0] / 1e4)" '${JSON.stringify({type: "MultiPolygon", coordinates: mp})}'`).toString();
  const haH = cea([huyen]);
  ok(G1 && G1.hinh === "hc" && G1.ten === "Кизлярский район" && gan(G1.ha, haH, 1e-6 * haH) && G1.osm === "relation/1749112" && G1.cap === "county" && /Дагестан/.test(G1.dd || ""),
     `«Lấy làm vùng»: vùng nghiên cứu ${G1 && G1.ten}, ${G1 && G1.ha.toFixed(1)} ha = geopandas (CEA, WGS 84) ${haH.toFixed(1)} ha; ghi mã OSM, cấp, địa danh`);
  ok(E("XB.pham") === "gop:" + G1.id && E("HQ.o.vung") === "gop:" + G1.id && E("GS.o.vung") === "gop:" + G1.id && $("vnHC").hidden, "vùng thành phạm vi ở mọi công cụ, kể cả Giám sát; danh sách cấp đóng lại");
  ok(!!w.document.querySelector('#vnDung [data-dung="gs"]'), "nút «Dùng vùng này cho» có Giám sát toàn diện");

  // ---------- 3. bảng Giám sát
  w.document.querySelector('#vnDung [data-dung="gs"]').click(); await until(() => !$("gsP").hidden, 3000, "mở Giám sát");
  ok($("gsVung").value === "gop:" + G1.id && /vùng nghiên cứu: Кизлярский район/.test($("gsVung").selectedOptions[0].textContent), "mở bảng Giám sát với vùng đã chọn: " + $("gsVung").selectedOptions[0].textContent);
  ok([...$("gsNguon").options].map(o => o.value).join().startsWith("s2,ls,hls,mod09,mod13,mod11,s1"), "7 nguồn ảnh: S2, Landsat, HLS, MODIS phản xạ, MODIS NDVI/EVI, MODIS nhiệt độ, Sentinel-1 (bản 3.22 thêm Sentinel-3, Sentinel-5P)");
  const moCS = () => E(`[...document.querySelectorAll("#gsCS input")].filter(i => !i.disabled).map(i => i.value).join()`);
  dat("gsNguon", "mod13"); const m13 = moCS(); dat("gsNguon", "s1"); const s1 = moCS(); dat("gsNguon", "hls"); const hls = moCS(); dat("gsNguon", "ls"); const lsC = moCS(); dat("gsNguon", "s2"); const s2 = moCS();
  ok(m13 === "MOD_NDVI,MOD_EVI" && s1 === "VVDB,VHDB,RVI,VHVV" && !/NDRE|NDCI|LST|MOD_/.test(hls) && /MNDWI/.test(hls) && /LST/.test(lsC) && !/LSTD/.test(lsC) && /NDRE/.test(s2) && /NDCI/.test(s2) && !/LST|VVDB|MOD_/.test(s2),
     "chỉ số theo băng của nguồn: MOD13Q1 chỉ NDVI/EVI sản phẩm; Sentinel-1 radar; HLS không có băng đỏ biên; Landsat có nhiệt độ bề mặt; S2 có NDRE, NDCI");
  const nLib = E(`$("gsThuVien").options.length`);
  ok(nLib > 200 && /chỉ số khác trong thư viện \(\d+ chỉ số\)/.test($("gsThuVien").options[0].textContent), `thư viện chỉ số: ${nLib - 1} chỉ số dùng được với S2`);
  const idb = E(`[...$("gsThuVien").options].map(o => o.value).find(v => /^idb:/.test(v))`);
  dat("gsThuVien", idb); $("gsThem").click(); await sleep(10);
  ok(E("GS.o.them").includes(idb) && $("gsThemDS").querySelectorAll("[data-bo]").length === 1, "thêm một chỉ số thư viện: " + idb);
  $("gsThemDS").querySelector("[data-bo]").click(); await sleep(10);
  ok(!E("GS.o.them").length, "bỏ chỉ số thư viện đã thêm");
  const kyQ = E(`gsKyDS({A: 2020, B: 2020, buoc: "quy", t1: 1, t2: 12}).map(q => q.k + "=" + q.dt)`), kyM = E(`gsKyDS({A: 2021, B: 2021, buoc: "nam", t1: 11, t2: 3})[0]`), kyT = E(`gsKyDS({A: 2020, B: 2020, buoc: "thang", t1: 6, t2: 8}).map(q => q.k)`);
  ok(kyQ.length === 4 && /2020Q2=2020-04-01T00:00:00Z\/2020-06-30T23:59:59Z/.test(kyQ[1]) && /^2020-11-01/.test(kyM.dt) && /2021-03-31/.test(kyM.dt) && gan(kyM.x, 2021 + 1 / 24, 1e-9) && kyT.join() === "2020-06,2020-07,2020-08",
     `kỳ: quý (${kyQ[1]}), mùa vắt năm (tháng 11–3: ${kyM.dt}), tháng (${kyT.join(", ")})`);
  // phép tổng hợp: chỉ số từng lần chụp rồi gộp, hay gộp từng băng rồi tính chỉ số
  const th = await E(`(async () => { const c = [gsCsBien("NDVI", "s2")], nb = GS_NG.s2.bang.length, iB4 = GS_NG.s2.bang.indexOf("B4"), iB8 = GS_NG.s2.bang.indexOf("B8");
    const B = Array.from({length: nb}, () => new Float32Array(3).fill(0.1)); B[iB4].set([0.05, 0.10, 0.02]); B[iB8].set([0.20, 0.30, 0.40]);
    const KQ = {B, D: 3}, a = (await gsTongHop(KQ, {N: 1, bang: GS_NG.s2.bang, o: {gop: ["tv"], cach: "cs"}, vung: null}, c)).NDVI.tv[0], b = (await gsTongHop(KQ, {N: 1, bang: GS_NG.s2.bang, o: {gop: ["tv"], cach: "bang"}, vung: null}, c)).NDVI.tv[0];
    const nd = [0, 1, 2].map(d => (B[iB8][d] - B[iB4][d]) / (B[iB8][d] + B[iB4][d])).sort((p, q) => p - q); return {a, b, ka: nd[1], kb: (0.30 - 0.05) / (0.30 + 0.05)}; })()`);
  ok(gan(th.a, th.ka, 1e-6) && gan(th.b, th.kb, 1e-6) && Math.abs(th.a - th.b) > 0.01, `trung vị NDVI các lần chụp = ${th.a.toFixed(4)}; NDVI của băng trung vị = ${th.b.toFixed(4)}`);

  // ---------- 4. Sentinel-2 giả có đáp án
  E(`window.GEN = {ngay: {}, canh: {}, dung: 0, X0: null, OFF: [0, 0.01, 0.05], goi: 0};
    for (let y = 2019; y <= 2023; y++) GEN.ngay[y] = [y + "-02-10", y + "-06-15", y + "-10-20"];
    GEN.fx = X => (X - GEN.X0) / (GEN.X1 - GEN.X0); GEN.fy = Y => (Y - GEN.Y0) / (GEN.Y1 - GEN.Y0);
    GEN.nuoc = (X, Y, y) => GEN.fy(Y) < 0.5 && GEN.fx(X) < 0.6 - 0.1 * (y - 2019);                       // biển lùi về tây mỗi năm
    GEN.may = (X, Y, di) => (Math.floor(X / 700) * 7 + Math.floor(Y / 700) * 13 + di) % 5 === 0;        // mỗi điểm ảnh mây tối đa một ngày
    GEN.bang = (X, Y, y, di) => { if (GEN.nuoc(X, Y, y)) return {B2: 600, B3: 800, B4: 300 + 60 * (y - 2019) + 10 * di, B5: 350, B6: 320, B7: 310, B8: 300, B8A: 290, B11: 150, B12: 100};
      const v = (GEN.fy(Y) >= 0.5 ? 0.3 + 0.08 * (y - 2019) : 0.5) + GEN.OFF[di], b8 = 3000;
      return {B2: 500, B3: 700, B4: Math.round(b8 * (1 - v) / (1 + v)), B5: 1200, B6: 2000, B7: 2500, B8: b8, B8A: 3050, B11: 2200, B12: 1600}; };
    S2OC.tim = async o => { GEN.goi++; const y = +o.datetime.split("/")[1].slice(0, 4); return (GEN.ngay[y] || []).map((d, di) => { const sc = {id: y + "_" + di, ngay: d, di, y, epsg: 32638, s: 1e-4, o: 0, ng: "s2", may: 10, f: {}}; GEN.canh[sc.id] = sc; return sc; }); };
    S2OC.url = (sc, b) => "fake://" + sc.id + "/" + b;
    S2OC.chuanBi = async () => {};
    S2OC.layMau = async (u, G) => { if (GEN.dung) await new Promise(r => setTimeout(r, GEN.dung));
      const m = /^fake:\\/\\/([^/]+)\\/(\\w+)$/.exec(u), sc = GEN.canh[m[1]], b = m[2], n = G.X.length, o = new Float32Array(n);
      if (GEN.X0 == null) { let a = Infinity, z = -Infinity, c = Infinity, d = -Infinity; for (let k = 0; k < n; k++) { a = Math.min(a, G.X[k]); z = Math.max(z, G.X[k]); c = Math.min(c, G.Y[k]); d = Math.max(d, G.Y[k]); } Object.assign(GEN, {X0: a, X1: z, Y0: c, Y1: d}); }
      for (let k = 0; k < n; k++) { const X = G.X[k], Y = G.Y[k];
        if (b === "SCL") o[k] = GEN.may(X, Y, sc.di) ? 9 : GEN.nuoc(X, Y, sc.y) ? 6 : 4; else o[k] = GEN.bang(X, Y, sc.y, sc.di)[b]; }
      return o; }; 0`);
  dat("gsNguon", "s2"); dat("gsA", 2019); dat("gsB", 2023); dat("gsBuoc", "nam"); dat("gsT1", 1); dat("gsT2", 12); dat("gsMay", 50); dat("gsToiDa", 24); dat("gsLuoi", 150); dat("gsCach", "cs");
  ["tv", "tb", "max"].forEach(g => tich(`#gsGop input[value="${g}"]`, true)); ["min", "p10", "p90", "std", "n"].forEach(g => tich(`#gsGop input[value="${g}"]`, false));
  E(`document.querySelectorAll("#gsCS input").forEach(i => { i.checked = ["NDVI", "MNDWI", "NDTI", "NDBI"].includes(i.value); })`); E(`document.querySelectorAll("#gsTinh input").forEach(i => { i.checked = false; })`);
  tich('#gsCS input[value="NDVI"]', true);
  ok(/^5 kỳ × tối đa 24 cảnh; 4 chỉ số; lưới \d+ × \d+, \d+ m; bộ nhớ một kỳ ~\d+ MB( · kết quả ~\d+ MB)?$/.test($("gsUoc").textContent) && E("GS.o.gop").join() === "tv,tb,max", "ước lượng: " + $("gsUoc").textContent);
  $("gsChay").click(); await until(() => /^xong|lỗi/.test($("gsTT").textContent), 120000, "giám sát S2");
  ok(/^xong: 5 kỳ, 4 chỉ số, 15 cảnh dùng được$/.test($("gsTT").textContent), "trạng thái: " + $("gsTT").textContent);
  const K1 = E(`(() => { const K = GS.kq; return {ky: K.ky.map(p => p.k).join(), cs: K.cs.map(c => c.id + (c.an ? "*" : "")).join(), w: K.g.w, h: K.g.h, nV: K.nV, st: K.st.map(s => [s.tim, s.dung])}; })()`);
  ok(K1.ky === "2019,2020,2021,2022,2023" && K1.cs === "NDVI,MNDWI,NDTI,NDBI" && K1.st.every(s => s[0] === 3 && s[1] === 3), `kỳ ${K1.ky}; chỉ số ${K1.cs}; lưới ${K1.w} × ${K1.h}, ${K1.nV} điểm ảnh trong vùng; mỗi kỳ 3 cảnh, 3 ngày dùng được`);
  const chk = E(`(() => { const K = GS.kq, G = S2OC.luoiAnh(32638, K.g.bb, K.g.w, K.g.h), f32 = x => Math.fround(x * 1e-4); let sai = 0, dem = 0, maxd = 0, trongNuoc = 0;
    for (let i = 0; i < K.N; i += 13) { if (K.vung && !K.vung[i]) continue; const X = G.X[i], Y = G.Y[i];
      K.ky.forEach((p, k) => { const y = p.y, vs = {NDVI: [], MNDWI: [], NDTI: [], NDBI: []};
        for (let di = 0; di < 3; di++) { if (GEN.may(X, Y, di)) continue; const b = GEN.bang(X, Y, y, di), r = {}; for (const q in b) r[q] = f32(b[q]);
          vs.NDVI.push((r.B8 - r.B4) / (r.B8 + r.B4)); vs.MNDWI.push((r.B3 - r.B11) / (r.B3 + r.B11)); vs.NDTI.push((r.B4 - r.B3) / (r.B4 + r.B3)); vs.NDBI.push((r.B11 - r.B8) / (r.B11 + r.B8)); }
        const nuoc = GEN.nuoc(X, Y, y);
        for (const c in vs) { const a = vs[c].slice().sort((u, v) => u - v), n = a.length;
          const ky = {tv: n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2, tb: a.reduce((s, v) => s + v, 0) / n, max: a[n - 1]};
          for (const g of ["tv", "tb", "max"]) { let e = ky[g]; if (c === "NDTI" && !nuoc) e = NaN; const v = K.anh[c][g][k][i];
            if (e !== e) { if (v === v) sai++; else trongNuoc++; continue; } dem++; const d = Math.abs(v - e); if (!(d < 2e-6)) sai++; maxd = Math.max(maxd, d); } } }); }
    return {sai, dem, maxd, trongNuoc}; })()`);
  ok(chk.dem > 3000 && chk.sai === 0 && chk.maxd < 2e-6 && chk.trongNuoc > 100,
     `ảnh tổng hợp trung vị, trung bình, lớn nhất của ${chk.dem} điểm ảnh × kỳ × chỉ số khớp tính lại (mây theo điểm ảnh), sai lệch ${chk.maxd.toExponential(1)}; NDTI bỏ trống ngoài mặt nước`);
  const nk = E(`(() => { const K = GS.kq, G = S2OC.luoiAnh(32638, K.g.bb, K.g.w, K.g.h), ra = CORE.rowArea(K.g), w = K.g.w, ha = K.ky.map(() => 0); let wl = 0, ww = 0, bac = 0, nuocLuon = 0;
    for (let i = 0; i < K.N; i++) { if (K.vung && !K.vung[i]) continue; const X = G.X[i], Y = G.Y[i], a = ra[(i / w) | 0] / 1e4;
      K.ky.forEach((p, k) => { if (GEN.nuoc(X, Y, p.y)) ha[k] += a; });
      const d = GEN.nuoc(X, Y, 2019), c = GEN.nuoc(X, Y, 2023); if (d && c) ww += a; if (d && !c) wl += a; if (GEN.fy(Y) >= 0.5) bac += a; if (c) nuocLuon += a; }
    const R = K.tk.NDVI; return {ha, wl, ww, bac, nuocLuon, kq: K.nuoc.ha, cd: K.nuoc.cdHa, sen: K.nuoc.sen.b, p: K.nuoc.mk.p, xuHa: R.xuHa, dat: R.dat, ndviSen: R.sen.b, ndtiSen: K.tk.NDTI.sen.b, cs: K.nuoc.cs}; })()`);
  ok(nk.cs === "MNDWI" && nk.kq.every((v, k) => gan(v, nk.ha[k], 1e-6 * nk.ha[0])) && nk.ha[0] > nk.ha[4] * 2,
     `diện tích mặt nước theo kỳ = đáp án: ${nk.kq.map(v => v.toFixed(0)).join(" → ")} ha`);
  ok(gan(nk.cd[2], nk.wl, 1e-6 * nk.wl) && gan(nk.cd[1], nk.ww, 1e-6 * nk.ww) && nk.cd[3] === 0 && nk.sen < 0 && nk.p < 0.05,
     `chuyển đổi kỳ đầu → cuối: nước → đất ${nk.cd[2].toFixed(0)} ha, nước giữ ${nk.cd[1].toFixed(0)} ha, đất → nước 0; xu thế ${nk.sen.toFixed(0)} ha/năm, p = ${nk.p.toFixed(3)}`);
  ok(nk.xuHa && gan(nk.xuHa[2], nk.bac, 1e-6 * nk.bac) && nk.xuHa[1] === 0 && nk.dat && nk.ndviSen > 0 && nk.ndtiSen > 0,
     `xu thế từng điểm ảnh NDVI trên phần đất ổn định: tăng có ý nghĩa đúng nửa bắc (${nk.xuHa && nk.xuHa[2].toFixed(0)} ha), không có điểm giảm (vùng nước đã tách riêng); NDTI trong nước tăng`);
  const xuB = E(`(() => { const K = GS.kq, G = S2OC.luoiAnh(32638, K.g.bb, K.g.w, K.g.h), R = K.tk.NDVI.xu; let n = 0, lech = 0;
    for (let i = 0; i < K.N; i++) { if (K.vung && !K.vung[i] || GEN.fy(G.Y[i]) < 0.5) continue; const xs = K.ky.map(p => p.x), ys = K.ky.map((_, k) => K.anh.NDVI.tv[k][i]); const s = GSC.sen(xs, ys); lech = Math.max(lech, Math.abs(s.b - R.b[i])); n++; }
    return {n, lech}; })()`);
  ok(xuB.n > 500 && xuB.lech < 1e-6, `độ dốc Sen từng điểm ảnh nửa bắc = Sen của chuỗi trung vị (${xuB.n} điểm ảnh)`);

  // ---------- 5. hiện kết quả
  const nd = $("gsND").textContent;
  ok(/Tổng quan/.test(nd) && /Mặt nước và đường bờ/.test(nd) && /Diện tích mặt nước \(mặt nước \(MNDWI > 0\)\)/.test(nd) && /giảm có ý nghĩa/.test(nd) && /Biến động nổi bật/.test(nd) && /NDTI độ đục: .*chỉ tính trên điểm ảnh là nước/.test(nd),
     "nhận định: tổng quan, mặt nước giảm có ý nghĩa, biến động nổi bật, chất lượng nước chỉ trong nước");
  ok(/15 ngày chụp dùng được \(trong 15 cảnh tìm thấy\)/.test(nd) && /Kizl|Кизлярский район/.test(nd), "tổng quan ghi phạm vi, số ngày chụp, số cảnh");
  const svgs = E(`[...document.querySelectorAll("#gsChuoi svg")].map(s => s.dataset.ten).join()`);
  ok(svgs === "dien_tich_mat_nuoc,chuoi_NDVI,dien_tich_NDVI,chuoi_MNDWI,chuoi_NDTI,chuoi_NDBI,dien_tich_NDBI", "biểu đồ chuỗi: diện tích nước, trung bình vùng mỗi chỉ số, diện tích theo ngưỡng: " + svgs);
  ok(E(`document.querySelectorAll("#gsBang table").length`) === 5 && /Ảnh dùng theo kỳ/.test($("gsBang").textContent), "bảng thống kê: 4 chỉ số + ảnh dùng theo kỳ");
  $("gsP").querySelector('[data-gtab="bd"]').click(); await sleep(10);
  const mdN = E(`$("gsXemMd").options.length`), cs0 = $("gsXemCS").value;
  ok(cs0 === "NDVI" && mdN === 3 * 5 + 3 && $("gsXemMd").value === "NDVI|tv|4" && E("!!GS.hien && map.hasLayer(GS.hien)") && /NDVI: -0.2 .. 0.9/.test($("gsLeg").textContent),
     `bản đồ: NDVI có ${mdN} lựa chọn (3 phép × 5 kỳ, hiệu, xu thế, xu thế có ý nghĩa); lớp trên bản đồ; chú giải [${cs0} ${$("gsXemMd").value} ${E("!!GS.hien")} ${$("gsLeg").textContent.slice(0, 60)}]`);
  dat("gsXemCS", "nuoc"); dat("gsXemMd", "nuoc|cd|"); await sleep(10);
  ok(/nước → đất/.test($("gsLeg").textContent) && /\d/.test($("gsLeg").textContent), "bản đồ chuyển đổi nước – đất, chú giải kèm diện tích: " + $("gsLeg").textContent.replace(/\s+/g, " ").slice(0, 120));
  dat("gsXemCS", "NDVI"); dat("gsXemMd", "NDVI|tb|2"); $("gsGhepB").click(); await sleep(20);
  ok(E(`document.querySelectorAll("#gsGhep canvas").length`) === 1, "ghép các kỳ (xem trước)");
  // xuất
  let n0 = E("TAI.length"); $("gsCSV").click(); await sleep(20);
  const csv = E(`TAI[TAI.length - 1]`);
  const dong = csv.du.split(/\r?\n/), hd = dong[0].split(","), cot = k => hd.indexOf(k);
  const nuocCSV = dong.filter(l => l.startsWith("mat_nuoc,")).map(l => +l.split(",")[cot("ha_nuoc")]);
  ok(/^giam_sat_.*_s2_2019_2023_.*\.csv$/.test(csv.ten) && nuocCSV.length === 5 && nuocCSV.every((v, k) => gan(v, nk.kq[k], 1e-3 + 1e-6 * v)) && dong.some(l => /^xu_the,NDVI,/.test(l)) && dong.filter(l => /^anh,/.test(l)).length === 5,
     "CSV: thống kê chỉ số theo kỳ, xu thế, diện tích nước = kết quả, ảnh dùng: " + csv.ten);
  dat("gsXemMd", "NDVI|tv|4"); let nb = blobs.length; $("gsTifB").click(); await sleep(50);
  fs.writeFileSync("/tmp/fx/gs_ndvi.tif", await doc(blobs[nb]));
  const pix = E(`(() => { const K = GS.kq; let i = 0; while (!(K.vung[i] && K.anh.NDVI.tv[0][i] === K.anh.NDVI.tv[0][i])) i++; return {i, w: K.g.w, v: K.ky.map((_, k) => K.anh.NDVI.tv[k][i])}; })()`);
  const tif = JSON.parse(execSync(`python3 -c "
import rasterio, json
r = rasterio.open('/tmp/fx/gs_ndvi.tif'); a = r.read(); i = ${pix.i}; print(json.dumps({'n': r.count, 'crs': r.crs.to_epsg(), 'v': [float(a[b, i // ${pix.w}, i % ${pix.w}]) for b in range(r.count)]}))"`).toString());
  ok(tif.n === 5 && tif.crs === 3857 && tif.v.every((v, k) => gan(v, pix.v[k], 1e-6)), "GeoTIFF: mỗi kỳ một băng, EPSG:3857, giá trị = ảnh tổng hợp (rasterio)");
  n0 = E("TAI.length"); $("gsGeoN").click(); await sleep(50);
  const gj = JSON.parse(E(`TAI[TAI.length - 1].du`)), haGJ = [2019, 2020, 2021, 2022, 2023].map(y => gj.features.filter(f => f.properties.ky === String(y)).reduce((s, f) => s + f.properties.dien_tich_ha, 0));
  ok(gj.features.length >= 5 && haGJ.every((v, k) => gan(v, nk.kq[k], 0.01 * nk.kq[k])), "GeoJSON ranh giới mặt nước từng kỳ (đo đường bờ): diện tích đa giác ≈ diện tích nước (±1 %): " + haGJ.map(v => v.toFixed(0)).join(", "));

  // ---------- 6. dừng giữa chừng: giữ kết quả cũ
  const luc0 = E("GS.kq.luc"); E("GEN.dung = 25"); $("gsChay").click(); await sleep(400);
  ok(E("GS.chay") && /Dừng/.test($("gsChay").textContent), "đang chạy: nút đổi thành Dừng");
  $("gsChay").click(); await sleep(300);
  ok(!E("GS.chay") && /đã dừng/.test($("gsTT").textContent) && E("GS.kq.luc") === luc0, "dừng: kết quả trước giữ nguyên " + [E("GS.chay"), $("gsTT").textContent, E("GS.kq.luc") === luc0]); E("GEN.dung = 0");

  // ---------- 7. báo cáo tổng hợp (kết quả S2)
  E(`{ const b0 = bcXbAnh; bcXbAnh = (k, md, o) => b0(k, md, Object.assign({}, o, {nen: false})); }`);   // không tải ảnh nền
  $("bBCT").click(); await sleep(20);
  const mucBC = E(`[...document.querySelectorAll("#bctMuc [data-muc]")].map(i => i.dataset.muc + (i.disabled ? "-" : i.checked ? "+" : "")).join()`);
  ok($("dlgBCT").open && mucBC === "tq+,gs+,tinh-,hq-,khac-,pl+" && $("bctTieu").value === "Báo cáo giám sát Кизлярский район" && E(`document.querySelectorAll("#bctMuc [data-bccs]").length`) === 4,
     "hộp Báo cáo tổng hợp: mục có kết quả được chọn, mục chưa có bị khoá; tiêu đề mặc định; chọn chỉ số: " + mucBC);
  tich('#bctMuc [data-bccs="NDBI"]', false);
  const B1 = await E(`bcTqChay(false)`);
  const h1 = B1 && B1.html || "";
  const nHinh = (h1.match(/<figcaption>/g) || []).length, nBang = (h1.match(/class="cap"/g) || []).length;
  ok(/<h2 id="s1">1\. Kết luận và khuyến nghị<\/h2>/.test(h1) && /2\. Vùng nghiên cứu/.test(h1) && /3\. Kết quả giám sát/.test(h1) && /4\. Dữ liệu, phương pháp và phụ lục/.test(h1) && (h1.match(/<li><a href="#s\d">/g) || []).length === 4,
     "báo cáo HTML: mục lục 4 mục (kết luận và khuyến nghị, vùng nghiên cứu, kết quả giám sát, dữ liệu–phương pháp–phụ lục)");
  ok(nHinh >= 10 && new RegExp(`Hình ${nHinh}\\.`).test(h1) && new RegExp(`${nHinh} hình, ${nBang} bảng`).test(h1) && /data-ten="dien_tich_mat_nuoc"/.test(h1) && /NDVI: ảnh tổng hợp trung vị từng kỳ, 2019–2023/.test(h1),
     `hình đánh số liên tục (${nHinh} hình, ${nBang} bảng): bản đồ tổng quan, biểu đồ diện tích nước, ảnh ghép các kỳ từng chỉ số, xu thế`);
  ok(!/NDBI: ảnh tổng hợp/.test(h1) && /Copernicus Sentinel-2 L2A/.test(h1) && /OpenStreetMap/.test(h1) && !/undefined|NaN|\[object/.test(h1) && /đã tạo bao_cao_.*\.html: 4 mục/.test($("bctTT").textContent),
     "bỏ chỉ số không chọn; giấy phép dữ liệu; không có chữ undefined/NaN: " + $("bctTT").textContent.slice(0, 90));

  // ---------- 8. MODIS MOD13Q1 qua Planetary Computer giả + lớp tham chiếu
  E(`window.GEN2 = {Gsin: null, sasQ: [], pcQ: [], url: []}; window.F2 = window.fetch;
    { const U = gsUoc(Object.assign({}, GS.o, {nguon: "mod13", luoi: 150})), a = CORE.m2ll(U.g.bb[0], U.g.bb[1]), b = CORE.m2ll(U.g.bb[2], U.g.bb[3]); GEN2.latMid = (a[1] + b[1]) / 2; GEN2.lonMid = (a[0] + b[0]) / 2; }
    GEN2.R = 6371007.181; GEN2.ll = (epsg, X, Y) => { if (epsg === "sinu") { const la = Y / GEN2.R; return [X / (GEN2.R * Math.cos(la)) * 180 / Math.PI, la * 180 / Math.PI]; }
      if (epsg === 4326) return [X, Y]; return proj4(S2OC.projUTM(epsg), "EPSG:4326", [X, Y]); };
    GEN2.ndvi = (lon, lat, y, d) => lat > GEN2.latMid ? 0.4 + 0.05 * (y - 2019) + 0.1 * d : 0.6;
    GEN2.may = (lon, lat, d) => (Math.floor(lon * 40) + Math.floor(lat * 40) + d) % 4 === 0;
    const blob = (acc, cont, p) => "https://" + acc + ".blob.core.windows.net/" + cont + "/" + p;
    GEN2.tra = b => { const c = b.collections[0], y = b.datetime ? +b.datetime.slice(0, 4) : null, it = (id, coll, props, assets) => ({id, collection: coll, properties: props, assets});
      if (c === "modis-13Q1-061") { const ds = [[y + "-03-06", "065"], [y + "-08-13", "225"]].map(([d, doy], j) => it("MOD13Q1.A" + y + doy + ".h22v04.061.2021" + (100000000 + j), c,
          {datetime: d + "T00:00:00Z", platform: "terra", "proj:wkt2": 'PROJCRS["unnamed",BASEGEOGCRS["Unknown datum based upon the custom spheroid"],CONVERSION["Sinusoidal"]]'},
          Object.fromEntries(["250m_16_days_NDVI", "250m_16_days_EVI", "250m_16_days_pixel_reliability"].map(k => [k, {href: blob("modiseuwest", "modis-061-cogs", "MOD13Q1/22/04/" + y + doy + "/" + j + "/" + k + ".tif")}]))));
        ds.push(Object.assign({}, ds[0], {id: ds[0].id.replace(/\\.\\d{13}$/, ".2023999999999")}));               // bản xử lý lại cùng ngày, cùng ô
        if (!b.token) return {features: ds.slice(0, 1), links: [{rel: "next", method: "POST", href: "https://planetarycomputer.microsoft.com/api/stac/v1/search", body: {token: "trang2"}}]};
        return {features: ds.slice(1), links: []}; }
      if (c === "jrc-gsw") return {features: [it("jrc-gsw-40E_50N", c, {"proj:epsg": 4326}, {occurrence: {href: blob("ai4edataeuwest", "jrcglobalwater", "occurrence/occ.tif")}, transitions: {href: blob("ai4edataeuwest", "jrcglobalwater", "transitions/tr.tif")}})]};
      if (c === "esa-worldcover") return {features: [2020, 2021].map(y2 => it("ESA_WorldCover_10m_" + y2 + "_v" + (y2 - 1920) + "_N42E045", c, {"proj:epsg": 4326}, {map: {href: blob("ai4edataeuwest", "esa-worldcover", y2 + "/map.tif")}}))};
      if (c === "io-lulc-annual-v02") return {features: [2017, 2023].map(y2 => it("38T-" + y2, c, {"proj:epsg": 32638}, {data: {href: blob("ai4edataeuwest", "io-lulc", y2 + "/38T.tif")}}))};
      if (c === "cop-dem-glo-30") return {features: [it("Copernicus_DSM_COG_10_N43_00_E046_00", c, {"proj:epsg": 4326}, {data: {href: blob("elevationeuwest", "copernicus-dem", "COP30.tif")}})]};
      if (c === "modis-64A1-061") return {features: y === 2021 ? [it("MCD64A1.A2021182.h22v04.061", c, {}, {Burn_Date: {href: blob("modiseuwest", "modis-061-cogs", "MCD64A1/2021/Burn_Date.tif")}})] : []};
      return {features: []}; };
    window.fetch = async (u, o) => { const s = String(u);
      if (/planetarycomputer\\.microsoft\\.com\\/api\\/sas\\/v1\\/token\\//.test(s)) { GEN2.sasQ.push(s.split("/token/")[1]); return {ok: true, status: 200, json: async () => ({token: "sv=fake&sig=GS", "msft:expiry": new Date(Date.now() + 3600e3).toISOString()})}; }
      if (/planetarycomputer\\.microsoft\\.com\\/api\\/stac\\/v1\\/search/.test(s)) { const b = JSON.parse(o.body); GEN2.pcQ.push(b); const r = GEN2.tra(b); return {ok: true, status: 200, json: async () => r}; }
      return F2(u, o); };
    S2OC.tiff = async u => ({_bb: [-1e15, -1e15, 1e15, 1e15]});
    S2OC.layMau = async (u, G) => { if (!/sig=GS/.test(u)) throw new Error("thiếu vé SAS: " + u); GEN2.url.push(u.split("?")[0]); const n = G.X.length, o = new Float32Array(n), p = u.split("?")[0];
      let epsg = 4326, f;
      if (/MOD13Q1/.test(p)) { epsg = "sinu"; if (!GEN2.Gsin) GEN2.Gsin = G; const m = /MOD13Q1\\/22\\/04\\/(\\d{4})\\d{3}\\/(\\d)\\/(\\w+)\\.tif/.exec(p), y = +m[1], d = +m[2], k = m[3];
        f = (lon, lat) => k === "250m_16_days_pixel_reliability" ? (GEN2.may(lon, lat, d) ? 3 : 0) : Math.round((k === "250m_16_days_EVI" ? 0.6 : 1) * GEN2.ndvi(lon, lat, y, d) * 1e4); }
      else if (/MCD64A1/.test(p)) { epsg = "sinu"; f = (lon, lat) => (lat < GEN2.latMid && lon < GEN2.lonMid ? 200 : 0); }
      else if (/occurrence/.test(p)) f = (lon, lat) => (lat > GEN2.latMid ? 80 : 10);
      else if (/transitions/.test(p)) f = (lon, lat) => (lat > GEN2.latMid ? 1 : 3);
      else if (/esa-worldcover/.test(p)) { const y = /\\/(\\d{4})\\/map/.exec(p)[1]; f = (lon, lat) => (y === "2021" && lat > GEN2.latMid ? 50 : 40); }
      else if (/io-lulc/.test(p)) { epsg = 32638; const y = /\\/(\\d{4})\\/38T/.exec(p)[1]; f = (lon, lat) => (lat > GEN2.latMid ? (y === "2017" ? 5 : 7) : 1); }
      else if (/copernicus-dem/.test(p)) f = (lon, lat) => -28 + (lat - GEN2.latMid) * 50;
      for (let i = 0; i < n; i++) { const q = GEN2.ll(epsg, G.X[i], G.Y[i]); o[i] = f(q[0], q[1]); }
      return o; }; 0`);
  dat("gsNguon", "mod13"); dat("gsA", 2019); dat("gsB", 2023); dat("gsLuoi", 150);
  tich('#gsCS input[value="MOD_NDVI"]', true); tich('#gsCS input[value="MOD_EVI"]', true);
  E(`document.querySelectorAll("#gsTinh input").forEach(i => { i.checked = true; }); gsDoc()`);
  ok(E("gsCsChon(GS.o).filter(id => gsCsBien(id, 'mod13')).join()") === "MOD_NDVI,MOD_EVI" && E("GS.o.tinh").join() === "jrc,wc,io,dem,chay", "MOD13Q1: NDVI, EVI; mọi lớp tham chiếu");
  $("gsChay").click(); await until(() => /^xong|lỗi/.test($("gsTT").textContent), 120000, "giám sát MODIS");
  ok(/^xong: 5 kỳ, 2 chỉ số, 10 cảnh dùng được$/.test($("gsTT").textContent), "trạng thái: " + $("gsTT").textContent + " " + JSON.stringify(E("[GS.kq.st.map(s => [s.tim, s.doc, s.dung]), GEN2.pcQ.length, GEN2.url.length, GEN2.sasQ.length]")));
  const P2 = E(`(() => { const K = GS.kq, q = GEN2.pcQ; return {st: K.st.map(s => s.tim), tok: q.filter(b => b.token).length, mod: q.filter(b => b.collections[0] === "modis-13Q1-061" && !b.token).length,
    may: q.filter(b => b.query).length, sas: GEN2.sasQ.slice().sort(), cs: K.cs.map(c => c.id).join(), nuoc: !!K.nuoc}; })()`);
  ok(P2.st.every(v => v === 2) && P2.tok === 5 && P2.mod === 5 && P2.may === 0, "STAC: lật trang (5 kỳ × 2 trang); bỏ bản xử lý lại trùng ngày, trùng ô (mỗi kỳ 2 cảnh); MODIS không lọc theo mây cảnh");
  ok(P2.sas.join() === "ai4edataeuwest/esa-worldcover,ai4edataeuwest/io-lulc,ai4edataeuwest/jrcglobalwater,elevationeuwest/copernicus-dem,modiseuwest/modis-061-cogs",
     "vé SAS xin một lần cho mỗi tài khoản/thùng chứa (5 vé cho ~40 tệp): " + P2.sas.join(", "));
  const sin = E(`(() => { const K = GS.kq, G = GEN2.Gsin, g = K.g; let lech = 0; for (let i = 0; i < K.N; i += 97) { const ll = CORE.m2ll(g.x0 + (i % g.w + 0.5) * g.res, g.y1 - (Math.floor(i / g.w) + 0.5) * g.res), la = ll[1] * Math.PI / 180;
      lech = Math.max(lech, Math.abs(G.X[i] - GEN2.R * ll[0] * Math.PI / 180 * Math.cos(la)), Math.abs(G.Y[i] - GEN2.R * la)); } return lech; })()`);
  ok(sin < 0.01, `toạ độ điểm ảnh trên lưới sin MODIS (R = 6 371 007.181 m) đúng công thức, sai lệch ${sin.toExponential(1)} m`);
  const mq = E(`(() => { const K = GS.kq, g = K.g; let sai = 0, dem = 0;
    for (let i = 0; i < K.N; i += 7) { if (!K.vung[i]) continue; const ll = CORE.m2ll(g.x0 + (i % g.w + 0.5) * g.res, g.y1 - (Math.floor(i / g.w) + 0.5) * g.res);
      K.ky.forEach((p, k) => { const v = []; for (let d = 0; d < 2; d++) if (!GEN2.may(ll[0], ll[1], d)) v.push(Math.round(GEN2.ndvi(ll[0], ll[1], p.y, d) * 1e4) * 1e-4); v.sort((a, b) => a - b);
        const e = v.length ? (v.length % 2 ? v[(v.length - 1) / 2] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2) : NaN, x = K.anh.MOD_NDVI.tv[k][i];
        if (e !== e) { if (x === x) sai++; return; } dem++; if (!(Math.abs(x - e) < 2e-6)) sai++; }); }
    return {sai, dem}; })()`);
  ok(mq.dem > 1000 && mq.sai === 0, `NDVI MOD13Q1 (thang 1e-4, che theo pixel_reliability) tổng hợp trung vị khớp đáp án (${mq.dem} điểm ảnh × kỳ)`);
  const tk = E(`(() => { const K = GS.kq, g = K.g, ra = CORE.rowArea(g), t = K.tinhTk; let bac = 0, nam = 0, chay = 0; const dem = [];
    for (let i = 0; i < K.N; i++) { if (!K.vung[i]) continue; const ll = CORE.m2ll(g.x0 + (i % g.w + 0.5) * g.res, g.y1 - (Math.floor(i / g.w) + 0.5) * g.res), a = ra[(i / g.w) | 0] / 1e4;
      if (ll[1] > GEN2.latMid) bac += a; else nam += a; if (ll[1] < GEN2.latMid && ll[0] < GEN2.lonMid) chay += a; dem.push(-28 + (ll[1] - GEN2.latMid) * 50); }
    dem.sort((a, b) => a - b);
    return {bac, nam, chay, demTv: GSC.phanVi(dem, dem.length, 0.5), jrc1: t.jrcTr[1], jrc3: t.jrcTr[3], thuong: t.jrcThuong, wc20: t.wc[2020][40], wc21: t.wc[2021][50], io: t.ioMT && t.ioMT.M, ioA: t.ioMT && t.ioMT.a, ioB: t.ioMT && t.ioMT.b,
      dem: t.dem.tv, chay21: t.chay[2021], chayY: Object.keys(t.chay).join(), loi: K.tinhLoi || ""}; })()`);
  ok(gan(tk.jrc1, tk.bac, 1e-6 * tk.bac) && gan(tk.jrc3, tk.nam, 1e-6 * tk.nam) && gan(tk.thuong, tk.bac, 1e-6 * tk.bac), `JRC: nước thường xuyên ${tk.jrc1.toFixed(0)} ha, mất nước thường xuyên ${tk.jrc3.toFixed(0)} ha, tần suất > 50 %: đúng đáp án`);
  ok(gan(tk.wc20, tk.bac + tk.nam, 1e-6 * tk.bac) && gan(tk.wc21, tk.bac, 1e-6 * tk.bac), "ESA WorldCover 2020, 2021 tách đúng năm theo tên cảnh");
  ok(tk.ioA === "2017" && tk.ioB === "2023" && gan(tk.io["5>7"], tk.bac, 0.01 * tk.bac) && gan(tk.io["1>1"], tk.nam, 0.01 * tk.nam), `Esri LULC (UTM 38N): ma trận 2017 → 2023: cây trồng → xây dựng ${tk.io["5>7"].toFixed(0)} ha (đáp án ${tk.bac.toFixed(0)} ±1 %)`);
  ok(gan(tk.dem, tk.demTv, 1e-3) && gan(tk.chay21, tk.chay, 1e-6 * tk.chay) && tk.chayY === "2021" && !tk.loi, `DEM trung vị ${tk.dem.toFixed(2)} m = đáp án; vùng cháy 2021: ${tk.chay21.toFixed(0)} ha, các năm khác không có cảnh`);
  const nd2 = $("gsND").textContent;
  ok(/Đối chiếu với các bộ dữ liệu toàn cầu/.test(nd2) && /JRC 1984–2020: nước thường xuyên/.test(nd2) && /Esri LULC 2017 → 2023: tăng nhiều nhất xây dựng/.test(nd2) && /giảm nhiều nhất cây trồng/.test(nd2) && /Vùng cháy MODIS 2021–2021/.test(nd2) && /Copernicus DEM, EGM2008/.test(nd2),
     "nhận định đối chiếu: JRC, Esri LULC (tăng xây dựng, giảm cây trồng), DEM, vùng cháy");
  ok(/Ma trận chuyển đổi Esri LULC 2017 → 2023/.test($("gsTinhKQ").textContent) && E(`document.querySelectorAll("#gsTinhKQ table").length`) >= 5, "thẻ Tham chiếu: bảng JRC, WorldCover, Esri theo năm, ma trận, vùng cháy");
  const mdT = E(`gsMdDS(GS.kq).filter(q => q[2] === "tinh").map(q => q[0]).join()`);
  ok(mdT === "tinh|jrcocc|,tinh|jrctr|,tinh|wc|2020,tinh|wc|2021,tinh|io|2017,tinh|io|2023,tinh|dem|,tinh|chay|2021", "bản đồ tham chiếu: " + mdT);

  // ---------- 9. Xuất bản đồ nhiều kỳ
  const tatNen = () => E(`XB.lop.forEach(s => { if (s.k === "base" || s.k === "nhan") s.on = false; }); xbVeLop()`);
  E(`GS.xem = "MOD_NDVI|tv|4"; xbMo("gs", "kq")`); await sleep(60); tatNen();
  ok(!$("xbLoatW").hidden && /Nhiều kỳ/.test($("xbLoatW").textContent) && [...$("xbLoatNam").querySelectorAll("label")].map(l => l.textContent.trim()).join() === "2019,2020,2021,2022,2023" &&
     /từng kỳ một tệp/.test([...$("xbLoat").options].map(o => o.textContent).join("|")), "Xuất bản đồ: lớp Giám sát có mục Nhiều kỳ, danh sách kỳ 2019–2023");
  $("xbLoat").value = "ghep"; $("xbLoat").onchange(); await sleep(20);
  const RG = await E(`(async () => { const L = xbLoatND(), o = Object.assign({}, xbDoc(), {dpi: 60}); const R = await xbVeGhep(o, L, xbLoatNamChon(L)); return {n: R.Fds.length, cg: R.CG.map(g => g.tieuDe)}; })()`);
  ok(RG.n === 5 && /NDVI MODIS \(sản phẩm\) · trung vị · 2019–2023/.test(RG.cg[0] || ""), `ghép 5 kỳ trong một ảnh, chú giải chung: ${RG.cg[0]}`);
  $("xbLoat").value = "tep"; $("xbLoat").onchange(); await sleep(20);
  ok(/5 kỳ: 5 tệp/.test($("xbLoatTT").textContent), "từng kỳ một tệp: " + $("xbLoatTT").textContent);
  nb = blobs.length; $("xbXuatBtn").click(); await until(() => /đã xuất|lỗi/.test($("xbTT").textContent) && blobs.length > nb, 60000, "xuất từng kỳ");
  ok(/đã xuất .*\.zip: 5 kỳ, 5 tệp/.test($("xbTT").textContent), "xuất: " + $("xbTT").textContent.replace(/^.*\.zip/, "….zip"));
  fs.writeFileSync("/tmp/fx/gs_loat.zip", await doc(blobs[blobs.length - 1]));
  const Z1 = JSON.parse(execSync(`python3 -c "import zipfile, json; print(json.dumps(zipfile.ZipFile('/tmp/fx/gs_loat.zip').namelist()))"`).toString());
  ok(Z1.filter(f => /\.(jpg|png)$/.test(f)).length === 5 && ["2019", "2020", "2021", "2022", "2023"].every(y => Z1.some(f => f.includes(y))), "ZIP: mỗi kỳ một ảnh, tên tệp theo kỳ: " + Z1.slice(0, 3).join(", ") + "…");
  E(`GS.xem = "tinh|io|2023"; xbMo("gs", "kq")`); await sleep(60); tatNen();
  $("xbLoat").value = "ghep"; $("xbLoat").onchange(); $("xbLoatBang").value = "ha"; $("xbLoatBang").onchange(); await sleep(20);
  const RI = await E(`(async () => { const L = xbLoatND(), o = Object.assign({}, xbDoc(), {dpi: 60}); const R = await xbVeGhep(o, L, xbLoatNamChon(L)); return {n: R.Fds.length, ys: R.B && R.B.ys.map(y => R.B.nhan ? R.B.nhan(y) : y), hang: R.B && R.B.hang.map(h => [h.m.ten, h.ha.map(v => Math.round(v))])}; })()`);
  const hXD = RI.hang && RI.hang.find(h => h[0] === "xây dựng");
  ok(RI.n === 2 && RI.ys.join() === "Esri LULC 2017,Esri LULC 2023" && hXD && hXD[1][0] === 0 && gan(hXD[1][1], tk.bac, 0.01 * tk.bac), `lớp tham chiếu Esri LULC: ghép 2017, 2023 kèm bảng diện tích lớp (xây dựng 0 → ${hXD && hXD[1][1]} ha; đáp án ${tk.bac.toFixed(0)}) ${JSON.stringify(RI.hang)}`);
  ok(E(`xbKyMdMac({md: [["lop|2019-2020", "a"], ["lop|2020-2021", "b"], ["lop|all", "c"], ["a|2019-2020", "d"]], md0: "lop|2019-2020"}, {md: "lop|2020-2021"}).map(q => q[0]).join()`) === "lop|2019-2020,lop|2020-2021,lop|all",
     "kết quả Hồi quy: các kỳ của cùng chế độ hiển thị được xuất hàng loạt");
  E(`$("dlgXB") && $("dlgXB").close && $("dlgXB").close()`);

  // ---------- 10. báo cáo ZIP (MODIS + tham chiếu), bản đồ in
  E(`BCT.muc = {tq: true, gs: true, tinh: true, hq: true, khac: true, pl: true}; BCT.boCs = []; BCT.tieu = ""; bcTqLuu()`);
  $("bBCT").click(); await sleep(20); $("bctIn").checked = true; $("bctIn").dispatchEvent(new w.Event("change", {bubbles: true}));
  nb = blobs.length; const B2 = await E(`bcTqChay(true)`);
  ok(B2 && /đã tạo bao_cao_.*\.zip: báo cáo và \d+ tệp/.test($("bctTT").textContent), "gói ZIP: " + $("bctTT").textContent.slice(0, 100));
  fs.writeFileSync("/tmp/fx/bc.zip", await doc(blobs[blobs.length - 1]));
  const Z2 = JSON.parse(execSync(`python3 -c "
import zipfile, json
z = zipfile.ZipFile('/tmp/fx/bc.zip'); n = z.namelist(); h = [x for x in n if x.endswith('.html')][0]
print(json.dumps({'n': n, 'h': z.read(h).decode('utf-8')}))"`).toString());
  const h2 = Z2.h;
  ok(Z2.n.filter(f => /\.html$/.test(f)).length === 1 && Z2.n.some(f => /^so_lieu\/.*\.csv$/.test(f)) && Z2.n.filter(f => /^geotiff\/.*\.tif$/.test(f)).length >= 2 && Z2.n.filter(f => /^ban_do\/.*\.png$/.test(f)).length >= 10 && !Z2.n.includes("ban_do/_loi.txt"),
     `ZIP: báo cáo HTML, CSV, GeoTIFF, ${Z2.n.filter(f => /^ban_do\//.test(f)).length} tệp bản đồ in (mỗi chỉ số × kỳ, xu thế)`);
  ok(/Đối chiếu bộ dữ liệu toàn cầu/.test(h2) && /JRC Global Surface Water v1\.3/.test(h2) && /ESA WorldCover 10 m 2020/.test(h2) && /NASA MODIS MOD13Q1/.test(h2) && /Ma trận chuyển đổi Esri LULC/.test(h2),
     "báo cáo có mục đối chiếu toàn cầu, giấy phép từng bộ dữ liệu đã dùng");

  // ---------- 11. tiếng Nga
  E("setLang('ru')"); await sleep(80);
  const ruP = E(`[...document.querySelectorAll("#gsP [data-t], #gsP label, #gsP button, #gsND, #gsBang, #gsTinhKQ, #gsChuoi text")].map(e => e.textContent).join(" | ")`);
  const sot = (ruP.match(new RegExp("[^ |]{0,25}" + VIET.source + "[^ |]{0,25}", "gi")) || []);
  ok(/Комплексный мониторинг/.test(ruP) && /Заключение/.test(ruP) && /Сопоставление с глобальными наборами данных/.test(ruP) && !sot.length, "tiếng Nga: bảng Giám sát, nhận định, bảng, tham chiếu không còn chữ Việt" + (sot.length ? ": " + sot.slice(0, 8).join(", ") : ""));
  E("hcVe('')");
  ok(/страна/.test($("vnHC").textContent) && /район, округ/.test($("vnHC").textContent) && /Взять как область/.test($("vnHC").textContent), "tiếng Nga: danh sách cấp hành chính");
  const B3 = await E(`bcTqChay(false)`), h3 = (B3 && B3.html || "").replace(/<style>[\s\S]*?<\/style>/, "");
  const sot3 = (h3.replace(/<[^>]+>/g, " ").replace(/Phạm Đăng Hiển/g, "").match(new RegExp("[^ ]{0,25}" + VIET.source + "[^ ]{0,25}", "gi")) || []);
  ok(/Сводный отчёт|Отчёт о мониторинге/.test(h3) && /Содержание/.test(h3) && /Рис\. 1\./.test(h3) && !sot3.length, "báo cáo tiếng Nga" + (sot3.length ? ": còn " + sot3.slice(0, 8).join(", ") : ""));
  E("setLang('vi')");
  ok(!errs.length, loiJS(errs));
  xong();
})();
