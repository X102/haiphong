// Bản 3.22: ① đường bờ kiểu DSAS tự chạy sau giám sát (mặt nước giả thu hẹp đều, đáp án tốc độ), thẻ Đường bờ, lớp bản đồ, GeoJSON, CSV,
// tính lại, độ cao đường bờ theo DEM; ② khí hậu, thuỷ văn (Open-Meteo ERA5, GloFAS, NASA POWER, NOAA LSA, NOAA NCEI giả) và tương quan
// với mặt nước; ③ hành chính tại điểm mọi cấp (Nominatim details + Overpass + lookup giả), geoBoundaries; ④ Sentinel-5P qua Sentinel Hub
// giả (token, evalscript, GeoTIFF trả về); ⑤ báo cáo có mục đường bờ, khí hậu; ⑥ tiếng Nga.
const {ok, xong} = require("./kiemtra"), {moTrang, loiJS} = require("./trang"), fs = require("fs"), {execSync} = require("child_process");
const gan = (a, b, t) => a != null && b != null && Math.abs(a - b) <= t;
const VIET = /[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i;
(async () => {
  const {w, $, E, sleep, until, errs, blobs} = moTrang({geoman: true, truoc: w => { w.DecompressionStream = DecompressionStream; }});
  await until(() => E("MAN") && Object.keys(E("ST.diem")).length === 4, 8000, "manifest");
  ok(E("VERSION").localeCompare("3.22", undefined, {numeric: true}) >= 0, "bản " + E("VERSION"));
  const doc = async b => Buffer.from(await new Promise(res => { const fr = new w.FileReader(); fr.onload = () => res(fr.result); fr.readAsArrayBuffer(b); }));
  const tich = (sel, on) => { const i = w.document.querySelector(sel); if (!i) return false; i.checked = on; i.dispatchEvent(new w.Event("change", {bubbles: true})); return true; };
  E(`HTMLCanvasElement.prototype.toBlob = function (cb, t) { const u = this.toDataURL(t || "image/png"), s = atob(u.slice(u.indexOf(",") + 1)), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); setTimeout(() => cb(new Blob([a], {type: t || "image/png"})), 0); }`);
  E(`window.TAI = []; { const d0 = download; download = function (ten, du, kieu) { TAI.push({ten, du}); return d0.apply(this, arguments); }; }`);
  E("VN.o.datTen = false; map.setView([44.3, 47.2], 12, {animate: false})");
  const G1 = E(`(() => { const c = map.getCenter(), d = 0.02; const g = vnTao([[[[c.lng - d, c.lat - d], [c.lng + d, c.lat - d], [c.lng + d, c.lat + d], [c.lng - d, c.lat + d], [c.lng - d, c.lat - d]]]], "hcn", "Bờ thử"); return {id: g.id}; })()`);
  // ---------- dữ liệu ảnh giả: mặt nước chiếm phần trái lưới, bờ lùi về phía tây 5 % bề ngang mỗi năm
  E("window._docKy0 = gsDocKy");
  E(`(() => { const G = window.GEN = {}; G.fw = y => 0.65 - 0.05 * (y - 2016);
    gsDocKy = async (P, X) => { const N = X.N, g = X.g, D = 2, nb = X.bang.length, B = Array.from({length: nb}, () => new Float32Array(D * N).fill(NaN));
      for (let d = 0; d < D; d++) { for (let i = 0; i < N; i++) { if (X.vung && !X.vung[i]) continue; const nuoc = ((i % g.w) + 0.5) / g.w < G.fw(P.y);
          for (let q = 0; q < nb; q++) { const b = X.bang[q]; B[q][d * N + i] = nuoc ? {B3: 0.08, B11: 0.02, B8: 0.02, B4: 0.05}[b] || 0.03 : {B3: 0.06, B11: 0.25, B8: 0.3 + 0.01 * (P.y - 2016), B4: 0.05}[b] || 0.1; } }
        await new Promise(r => setTimeout(r, 0)); }
      return {B, D, st: {tim: 2, doc: 2, dung: 2, ds: [{id: "a" + P.k, ngay: P.y + "-03-01", may: 5}, {id: "b" + P.k, ngay: P.y + "-09-01", may: 5}]}}; };
  })(); 0`);
  // ---------- máy chủ khí hậu giả: mưa giảm theo năm (cùng nhịp với mặt nước), các nguồn khác
  E(`(() => { const KHQ = window.KHQ = []; const F0 = window.fetch;
    const mua = y => 900 - 25 * (y - 2016) + (y % 3) * 5, ngay = (a, b) => { const o = []; for (let t = Date.UTC(a, 0, 1); t <= Date.UTC(b, 11, 31); t += 864e5) o.push(new Date(t).toISOString().slice(0, 10)); return o; };
    window.fetch = async (u, o) => { const s = String(u), J = d => ({ok: true, status: 200, json: async () => d, text: async () => (typeof d === "string" ? d : JSON.stringify(d)), arrayBuffer: async () => d});
      if (/archive-api\\.open-meteo\\.com/.test(s)) { KHQ.push("era5"); const a = +/start_date=(\\d{4})/.exec(s)[1], b = +/end_date=(\\d{4})/.exec(s)[1], t = ngay(a, b);
        return J({latitude: 44.3, longitude: 47.2, daily: {time: t, precipitation_sum: t.map(d => mua(+d.slice(0, 4)) / 365), temperature_2m_mean: t.map(d => 12 + 0.03 * (+d.slice(0, 4) - 2000)),
          et0_fao_evapotranspiration: t.map(() => 2.5), shortwave_radiation_sum: t.map(() => 14), wind_speed_10m_max: t.map(() => 20)}}); }
      if (/flood-api\\.open-meteo\\.com/.test(s)) { KHQ.push("glofas"); const lat = /latitude=([^&]+)/.exec(s)[1].split(","), a = +/start_date=(\\d{4})/.exec(s)[1], b = +/end_date=(\\d{4})/.exec(s)[1], t = ngay(a, b);
        const mot = (la, k) => ({latitude: +la, longitude: 47.2, daily: {time: t, river_discharge: t.map(d => k === 0 ? 300 - 5 * (+d.slice(0, 4) - 2000) : 2)}});
        return J(lat.length > 1 ? lat.map((la, k) => mot(la, k)) : mot(lat[0], 0)); }
      if (/power\\.larc\\.nasa\\.gov/.test(s)) { KHQ.push("power"); const P = {ALLSKY_SFC_SW_DWN: {}, TOA_SW_DWN: {}}; for (let y = 1990; y <= 2025; y++) { P.ALLSKY_SFC_SW_DWN[y + "13"] = 4 + 0.01 * (y - 2000); P.TOA_SW_DWN[y + "13"] = 8; }
        return J({properties: {parameter: P}}); }
      if (/ncei\\.noaa\\.gov\\/access\\/services\\/search/.test(s)) { KHQ.push("tim_tram"); return J({results: [{location: {coordinates: [47.1, 44.2]}, stations: [{id: "RSM00034880", name: "ASTRAKHAN-THU", dataTypes: [{id: "PRCP"}, {id: "TAVG"}]}]}]}); }
      if (/ncei\\.noaa\\.gov\\/access\\/services\\/data/.test(s)) { KHQ.push("tram"); const r = []; for (let y = 2000; y <= 2024; y++) for (let m = 1; m <= 12; m++) r.push({DATE: y + "-" + String(m).padStart(2, "0"), PRCP: String(mua(y) / 12 * 0.9), TAVG: "11.5"}); return J(r); }
      if (/star\\.nesdis\\.noaa\\.gov/.test(s)) { KHQ.push("bien"); return J("#x\\nyear,a\\n2000.1,1\\n"); }
      return F0(u, o); }; })(); 0`);
  E(`Object.assign(GS.o, {vung: "gop:${G1.id}", nguon: "s2", dsNg: [], A: 2017, B: 2024, buoc: "nam", t1: 1, t2: 12, may: 50, toiDa: 24, luoi: 150, gop: ["tv"], cach: "cs", cs: ["NDVI", "MNDWI"], them: [], tinh: [], phu: 70}); gsLuu()`);
  await E("gsMo(true)"); await sleep(50);
  $("gsChay").click(); await until(() => /^xong|lỗi/.test($("gsTT").textContent), 240000, "giám sát");
  ok(/^xong: 8 kỳ/.test($("gsTT").textContent), "giám sát: " + $("gsTT").textContent);

  // ---------- 1. đường bờ tự động
  const B = E(`(() => { const K = GS.kq, B = K.bo; return {loi: B.loi, n: B.mc.length, tt: B.tt, xs: B.xs.length, buoc: B.o.buoc, L: B.o.L, res: K.res, w: K.g.w, r2: B.mc.filter(m => m.lrr === m.lrr).map(m => m.lr2), lrr: B.mc.filter(m => m.lrr === m.lrr && Math.abs(m.nv[1]) < 0.2).map(m => m.lrr)}; })()`);
  const dapAn = 0.05 * B.w * B.res;
  ok(!B.loi && B.xs === 8 && B.n >= 10 && B.tt.n >= 10, `đường bờ tự chạy sau giám sát: ${B.xs} thời điểm, ${B.n} mặt cắt cách ${B.buoc} m, dài ${B.L} m mỗi phía (mặc định theo điểm ảnh ${Math.round(B.res)} m)`);
  ok(B.lrr.length >= 8 && B.lrr.every(v => gan(v, dapAn, 0.04 * dapAn)) && gan(B.tt.tv, dapAn, 0.04 * dapAn) && B.tt.ptTien > 0.9, `LRR trung vị ${B.tt.tv.toFixed(1)} m/năm = đáp án ${dapAn.toFixed(1)} (bờ tiến ra phía nước vì nước thu hẹp), ${Math.round(B.tt.ptTien * 100)} % mặt cắt có ý nghĩa`);
  const nd = $("gsND").textContent;
  ok(/Đường bờ tiến về phía nước \(bồi tụ hoặc nước rút\)/.test(nd) && /Đo theo kiểu DSAS trên \d+ mặt cắt/.test(nd) && /Sai số vị trí đường bờ/.test(nd), "Nhận định có thẻ đường bờ (hướng, tốc độ, sai số)");
  E("gsTab('bo')"); await sleep(30);
  ok(!$("gsBo").closest("[data-gpane]").hidden && E(`document.querySelectorAll("#gsBo svg[data-ten='duong_bo_lrr']").length`) === 1 && /chiều dài bờ \(km\)/.test($("gsBo").textContent) && E("!!(GS.boLop && map.hasLayer(GS.boLop))"),
     "thẻ Đường bờ: tham số, nhận định, biểu đồ LRR dọc bờ, bảng theo thời điểm; lớp mặt cắt trên bản đồ");
  ok(E(`GS.boLop.getLayers().filter(l => l.getPopup && l.getPopup()).length`) === B.n && /Mặt cắt #1/.test(E(`(() => { const l = GS.boLop.getLayers().find(l => l.getPopup && l.getPopup()); const c = l.getPopup().getContent(); return typeof c === "function" ? c(l) : c; })()`)),
     "mỗi mặt cắt có cửa sổ thông tin (LRR, EPR, NSM, SCE, biểu đồ khoảng cách theo thời gian)");
  E("TAI.length = 0"); E("boXuatGJ(); boXuatCSV()"); await sleep(20);
  const gj = JSON.parse(E("TAI[0].du")), csv = E("TAI[1].du").replace(/^﻿/, "").split(/\r?\n/);
  const lop = k => gj.features.filter(f => f.properties.lop === k).length;
  ok(lop("duong_bo") === 8 && lop("duong_co_so") >= 1 && lop("mat_cat") === B.n && gj.features.find(f => f.properties.lop === "mat_cat").properties.lrr_m_nam != null && /^id,lon,lat,n,nsm_m,sce_m,epr_m_nam,lrr_m_nam/.test(csv[0]) && csv.length - 1 === B.n,
     `GeoJSON: ${lop("duong_bo")} đường bờ, đường cơ sở, ${lop("mat_cat")} mặt cắt có thuộc tính; CSV ${csv.length - 1} dòng`);
  // độ cao đường bờ theo DEM: DEM tăng dần về phía đông, đường bờ lùi về phía tây -> độ cao đường bờ giảm 1 m/năm
  E(`(() => { const K = GS.kq, d = new Float32Array(K.N); for (let i = 0; i < K.N; i++) d[i] = 20 * ((i % K.g.w) + 0.5) / K.g.w - 13; K.tinh = {dem: d}; })()`);
  $("boBuoc").value = String(2 * B.buoc); E(`document.querySelector('#gsBoTS [data-boc="chay"]').click()`); await until(() => E("GS.kq.bo && GS.kq.bo.o.buoc") === 2 * B.buoc, 20000, "tính lại");
  const B2 = E("({n: GS.kq.bo.mc.length, sen: GS.kq.bo.demSen.b, h: GS.kq.bo.demH.map(q => +q.h.toFixed(2))})");
  ok(B2.n < B.n && gan(B2.sen, -1, 0.06) && E(`document.querySelectorAll("#gsBo svg[data-ten='duong_bo_do_cao']").length`) === 1 && /Độ cao đường bờ đọc trên DEM thay đổi −1/.test($("gsND").textContent),
     `Tính lại với khoảng cách ${2 * B.buoc} m: ${B2.n} mặt cắt; độ cao đường bờ theo DEM ${B2.sen.toFixed(3)} m/năm (đáp án −1): ${B2.h.join(", ")}`);
  E("delete GS.kq.tinh");

  // ---------- 2. khí hậu, thuỷ văn, nguyên nhân
  const KH = E(`(() => { const K = GS.kq, kh = K.kh; if (!kh) return {loi: JSON.stringify(K.khLoi && Object.fromEntries(Object.entries(K.khLoi.nguon).map(([k, v]) => [k, v.loi])))}; const A = khPhanTich(K), l = A.lk.find(q => q.R.k === "nuoc" && q.b === "p");
    return {nam: Object.keys(kh.nam).length, p2020: kh.nam[2020].p, q: kh.nam[2020].q, swp: kh.nam[2020].swp, sp: kh.nam[2020].sp, bien: kh.nguon.bien.loi || "", tram: kh.nguon.tram.tram && kh.nguon.tram.tram.id, r: l && l.r0.r, p: l && l.r0.p, xuP: A.xu.p.sen.b, chuan: A.xu.p.chuan, goi: KHQ.slice().sort().join()}; })()`);
  ok(!KH.loi && KH.nam >= 30 && gan(KH.p2020, 805, 3) && gan(KH.q, 200, 1e-6) && gan(KH.swp, 4.2, 1e-9) && KH.tram === "RSM00034880" && gan(KH.sp, 805 * 0.9, 1),
     `tự tải khí hậu sau giám sát: ERA5 ${KH.nam} năm (mưa 2020 = ${KH.p2020.toFixed(0)} mm), GloFAS chọn điểm sông lớn nhất (${KH.q} m³/s), NASA POWER, trạm ${KH.tram}; gọi: ${KH.goi}`);
  ok(KH.r > 0.9 && KH.p < 0.01 && gan(KH.xuP, -25, 2) && KH.chuan != null && /không có chuỗi mực nước biển/.test(KH.bien), `diện tích nước đi cùng nhịp với mưa (ρ = ${KH.r.toFixed(2)}, p = ${KH.p.toExponential(1)}); xu thế mưa ${KH.xuP.toFixed(1)} mm/năm; biển Caspi không có chuỗi mực nước NOAA`);
  E("gsTab('kh')"); await sleep(30);
  const khT = $("gsKH").textContent;
  ok(/Khí hậu, thuỷ văn và nguyên nhân có thể/.test(khT) && /Diện tích mặt nước đi cùng nhịp với lượng mưa năm/.test(khT) && /biển Caspi/.test(khT) && /Tương quan hạng Spearman/.test(khT) && E(`document.querySelectorAll("#gsKH svg").length`) >= 1,
     "thẻ Nguyên nhân: nhận định (quan hệ đáng chú ý, ghi chú biển Caspi), biểu đồ chuẩn hoá z, bảng tương quan, số liệu theo năm, nguồn");
  ok(/Khí hậu, thuỷ văn và nguyên nhân có thể/.test($("gsND").textContent), "thẻ khí hậu cũng có trong Nhận định");

  // ---------- 3. báo cáo: mục đường bờ, khí hậu; ZIP có GeoJSON đường bờ
  E(`{ const b0 = bcXbAnh; bcXbAnh = (k, md, o) => b0(k, md, Object.assign({}, o, {nen: false})); }`);
  E(`BCT.muc = {tq: true, gs: true, tinh: true, hq: true, khac: true, pl: true}; BCT.boCs = []; BCT.tieu = ""; BCT.anhIn = false; BCT.tif = false; BCT.csv = true; BCT.tachAnh = true; bcTqLuu()`);
  $("bBCT").click(); await sleep(30);
  const H = await E(`bcTqChay(false).then(r => r && r.html)`);
  ok(/Dịch chuyển đường bờ \(kiểu DSAS\)/.test(H) && /Khí hậu, thuỷ văn và nguyên nhân có thể<\/h2>/.test(H) && /data-ten="duong_bo_lrr"/.test(H) && /Tương quan hạng Spearman giữa các chuỗi/.test(H), "báo cáo HTML: mục đường bờ (ảnh, biểu đồ, bảng), mục khí hậu – nguyên nhân");
  await E(`bcTqChay(true)`);
  fs.writeFileSync("/tmp/fx/bc322.zip", await doc(blobs[blobs.length - 1]));
  const Z = execSync(`python3 -c "import zipfile; print('|'.join(zipfile.ZipFile('/tmp/fx/bc322.zip').namelist()))"`).toString().trim().split("|");
  ok(Z.includes("duong_bo/duong_bo_mat_cat.geojson") && Z.includes("duong_bo/mat_cat_dsas.csv"), "gói ZIP có duong_bo/ (GeoJSON, CSV mặt cắt)");
  E(`$("dlgBCT").close && $("dlgBCT").close()`);

  // ---------- 4. hành chính tại điểm: mọi cấp
  E(`(() => { const F1 = window.fetch; window.HCQ = []; hcCho = async () => {};
    const vuong = (d) => ({type: "Polygon", coordinates: [[[47.2 - d, 44.3 - d], [47.2 + d, 44.3 - d], [47.2 + d, 44.3 + d], [47.2 - d, 44.3 + d], [47.2 - d, 44.3 - d]]]});
    window.fetch = async (u, o) => { const s = String(u), J = d => ({ok: true, status: 200, json: async () => d});
      if (/nominatim\\.openstreetmap\\.org\\/reverse/.test(s)) { HCQ.push("reverse " + /zoom=(\\d+)/.exec(s)[1]); return J({osm_type: "way", osm_id: 77, address: {country_code: "ru"}}); }
      if (/nominatim\\.openstreetmap\\.org\\/details/.test(s)) { HCQ.push("details"); return J({address: [{localname: "Дагестан", osm_type: "R", osm_id: 109876, admin_level: 4, class: "boundary", type: "administrative"}, {localname: "Тарумовский район", osm_type: "R", osm_id: 1749100, admin_level: 6, class: "boundary", type: "administrative"}]}); }
      if (/overpass/.test(s)) { HCQ.push("overpass"); return J({elements: [{type: "area", id: 3600060189, tags: {name: "Россия", admin_level: "2", boundary: "administrative"}}, {type: "area", id: 3600109876, tags: {name: "Дагестан", admin_level: "4"}},
        {type: "area", id: 3601749100, tags: {name: "Тарумовский район", admin_level: "6"}}, {type: "area", id: 3601760000, tags: {name: "Сельсовет Кочубейский", admin_level: "8"}}]}); }
      if (/nominatim\\.openstreetmap\\.org\\/lookup/.test(s)) { const ids = /osm_ids=([^&]+)/.exec(s)[1].split(","); HCQ.push("lookup " + ids.length);
        const D = {60189: 3, 109876: 1, 1749100: 0.3, 1760000: 0.05}; return J(ids.map(x => ({osm_type: "relation", osm_id: +x.slice(1), display_name: "x", geojson: vuong(D[+x.slice(1)])}))); }
      return F1(u, o); }; })(); 0`);
  $("bVNC").click(); await sleep(20);
  E("hcNhap({lat: 44.3, lng: 47.2})"); await until(() => E("HC.ds.length") === 4 && E("HC.ds.every(x => x.gj)"), 20000, "hành chính mọi cấp");
  const hc = E("HC.ds.map(x => x.cap + ':' + x.ten).join(' | ')");
  ok(hc === "2:Россия | 4:Дагестан | 6:Тарумовский район | 8:Сельсовет Кочубейский" && /cấp 8 · xã, phường, thị trấn/.test($("vnHC").textContent) && E("HCQ.filter(q => /^lookup/.test(q)).length") <= 3,
     "hành chính tại điểm: 4 cấp OSM từ quốc gia đến cấp 8 (Nominatim details + Overpass), ranh giới tải gộp: " + hc);
  const nv = E("vnDS().length"); E(`document.querySelector('#vnHC [data-hc="r1760000"]:not([data-xem])').click()`); await sleep(30);
  ok(E("vnDS().length") === nv + 1 && /Сельсовет Кочубейский/.test(E("vnG().ten")), "lấy cấp chi tiết nhất làm vùng nghiên cứu");
  // geoBoundaries
  E(`(() => { const F2 = window.fetch; window.fetch = async (u, o) => { const s = String(u), J = d => ({ok: true, status: 200, json: async () => d});
      if (/geoboundaries\\.org\\/api\\/current\\/gbOpen\\/ALL\\/ADM0/.test(s)) return J([{boundaryISO: "VNM", boundaryName: "Vietnam"}, {boundaryISO: "RUS", boundaryName: "Russian Federation"}]);
      if (/geoboundaries\\.org\\/api\\/current\\/gbOpen\\/VNM\\/ALL/.test(s)) return J(["ADM0", "ADM1", "ADM2", "ADM3"].map((a, k) => ({boundaryType: a, admUnitCount: [1, 63, 705, 10599][k], boundaryYearRepresented: 2020, simplifiedGeometryGeoJSON: "https://gb.test/" + a + ".geojson"})));
      if (/gb\\.test\\/ADM3/.test(s)) return J({type: "FeatureCollection", features: [{type: "Feature", properties: {shapeName: "Xã Thử"}, geometry: {type: "Polygon", coordinates: [[[106.6, 20.8], [106.62, 20.8], [106.62, 20.82], [106.6, 20.82], [106.6, 20.8]]]}}]});
      return F2(u, o); }; })(); 0`);
  E(`GB.iso = "VNM"; $("gbW").open = true; gbMo()`); await until(() => E(`document.querySelectorAll("#gbAdm option").length`) === 4, 10000, "geoBoundaries");
  ok(E(`$("gbIso").value`) === "VNM" && E(`$("gbAdm").value`) === "ADM3" && /4 cấp có sẵn; cấp chi tiết nhất: ADM3/.test($("gbTT").textContent), "geoBoundaries: danh sách quốc gia, tự chọn Việt Nam, 4 cấp, mặc định cấp chi tiết nhất ADM3");
  await E("gbHien()");
  ok(E("!!(GB.lop && map.hasLayer(GB.lop))") && /ADM3: 1 đơn vị/.test($("gbTT").textContent), "hiện ranh giới ADM3 trên bản đồ: " + $("gbTT").textContent.slice(0, 60));
  const nv2 = E("vnDS().length"); E(`gbChon(GB.gj["VNM/ADM3"].features[0], "Xã Thử")`); await sleep(20); E(`document.querySelector(".leaflet-popup-content button").click()`); await sleep(30);
  ok(E("vnDS().length") === nv2 + 1 && E("vnG().ten") === "Xã Thử" && E("vnG().cap_hc") === "ADM3", "nhấp một đơn vị geoBoundaries: lấy làm vùng nghiên cứu");

  // ---------- 5. Sentinel-5P qua Sentinel Hub giả
  E("gsDocKy = _docKy0");
  E(`(() => { const F3 = window.fetch; window.SHQ = {tok: 0, req: []}; window.fetch = async (u, o) => { const s = String(u);
      if (/identity\\.dataspace\\.copernicus\\.eu/.test(s)) { SHQ.tok++; const ok_ = /client_id=id-thu/.test(o.body) && /client_secret=bi-mat/.test(o.body);
        return {ok: ok_, status: ok_ ? 200 : 401, json: async () => (ok_ ? {access_token: "TOK", expires_in: 600} : {error: "invalid_client"})}; }
      if (/sh\\.dataspace\\.copernicus\\.eu\\/api\\/v1\\/process/.test(s)) { const b = JSON.parse(o.body); SHQ.req.push({auth: o.headers.Authorization, b}); const W = b.output.width, Hh = b.output.height, y = +b.input.data[0].dataFilter.timeRange.from.slice(0, 4);
        const v = new Float32Array(W * Hh).fill(40 + 5 * (y - 2019)), n = new Float32Array(W * Hh).fill(20);
        const buf = XH.tifGhi({w: W, h: Hh, bands: [v, n], x0: b.input.bounds.bbox[0], y1: b.input.bounds.bbox[3], res: (b.input.bounds.bbox[2] - b.input.bounds.bbox[0]) / W, epsg: 3857, nodata: NaN});
        return {ok: true, status: 200, arrayBuffer: async () => buf}; }
      return F3(u, o); }; })(); 0`);
  E(`$("shKhoaB").click()`); await sleep(20);
  E(`window._f4 = window.fetch; window.fetch = async (u, o) => { if (/identity\\.dataspace/.test(String(u))) throw new TypeError("Failed to fetch"); return _f4(u, o); }`);
  $("shId").value = "id-cu"; $("shBm").value = "bm-cu"; $("shThu").click(); await until(() => /lỗi/.test($("shKQ").textContent), 5000, "CORS");
  ok(/Single-page application \(SPA\)/.test($("shKQ").textContent) && /Allow all domains/.test($("shKQ").textContent) && /Single-page application/.test($("shHD").textContent),
     "client không bật SPA (trình duyệt chặn CORS): báo rõ phải tạo OAuth client kiểu Single-page application, cho phép miền; bước hướng dẫn ghi bắt buộc");
  E("window.fetch = _f4");
  $("shId").value = "id-thu"; $("shBm").value = "bi-mat"; E(`document.querySelector('input[name="shLuu"][value="phien"]').checked = true`); $("shThu").click(); await until(() => /khoá hợp lệ|lỗi/.test($("shKQ").textContent), 5000, "kiểm tra khoá");
  ok(/khoá hợp lệ: Copernicus cấp mã truy cập \(hết hạn sau 10 phút\)/.test($("shKQ").textContent), "hộp khoá Copernicus: Kiểm tra lấy token: " + $("shKQ").textContent);
  $("shLuuB").click(); await sleep(30); E(`$("dlgSH").close()`);
  ok(/đã có khoá/.test($("shTT").textContent) && E("sessionStorage.getItem(SH.KLS) !== null"), "lưu khoá (chỉ trong phiên)");
  E(`Object.assign(GS.o, {nguon: "s5p", dsNg: [], A: 2019, B: 2021, cs: ["S5P_NO2"], them: []}); gsLuu(); gsChu()`); await sleep(20);
  $("gsChay").click(); await until(() => /^xong|lỗi/.test($("gsTT").textContent), 60000, "Sentinel-5P");
  const S5 = E(`(() => { const K = GS.kq, R = K.tk.S5P_NO2; return {tt: $("gsTT").textContent, ky: K.ky.length, y: R.y.map(v => +v.toFixed(3)), w: K.g.w, r: SHQ.req.map(q => [q.auth, q.b.input.data[0].type, q.b.input.data[0].processing.minQa, q.b.input.bounds.properties.crs, /mosaicking:"ORBIT"/.test(q.b.evalscript), /"NO2","dataMask"/.test(q.b.evalscript), q.b.input.data[0].dataFilter.timeRange.from]), tok: SHQ.tok}; })()`);
  ok(/^xong: 3 kỳ, 1 chỉ số/.test(S5.tt) && S5.y.join() === "40,45,50" && S5.w >= 20, `Sentinel-5P NO₂: 3 kỳ, trung vị vùng ${S5.y.join(", ")} µmol/m² = giá trị máy chủ trả; lưới nội suy ${S5.w} ô (vùng nhỏ hơn điểm ảnh 5,5 km)`);
  ok(S5.r.length === 3 && S5.r.every(q => q[0] === "Bearer TOK" && q[1] === "sentinel-5p-l2" && q[2] === 75 && /EPSG\/0\/3857/.test(q[3]) && q[4] && q[5]) && S5.r.map(q => q[6].slice(0, 10)).join() === "2019-01-01,2020-01-01,2021-01-01" && S5.tok === 2,
     "yêu cầu Process API: mã truy cập dùng lại cho mọi kỳ (1 lần xin token khi Kiểm tra, 1 lần sau khi Lưu), sentinel-5p-l2, minQa 75 cho NO₂, lưới EPSG:3857, evalscript trung vị theo quỹ đạo (ORBIT), mỗi kỳ một yêu cầu");

  // ---------- 6. tiếng Nga
  E("setLang('ru')"); await sleep(150);
  const ru = E(`[...document.querySelectorAll("#gsP [data-gtab], #gsKH, #gbW, #shKhoaB, #shTT")].map(e => e.textContent).join(" | ")`);
  const sot = (ru.match(new RegExp("[^ |]{0,25}" + VIET.source + "[^ |]{0,25}", "gi")) || []);
  ok(/Береговая линия/.test(ru) && /Причины/.test(ru) && /geoBoundaries/.test(ru) && /Ключ Copernicus/.test(ru) && !sot.length, "tiếng Nga" + (sot.length ? ": còn " + sot.slice(0, 8).join(", ") : ""));
  E("setLang('vi')");
  ok(!errs.length, loiJS(errs));
  xong();
})();
