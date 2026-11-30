// Bản 3.24: nguồn trực tuyến cho mọi công cụ. Lõi đọc của Giám sát (gsTim, gsDocKy, Sentinel Hub) thay bằng cảnh giả lập có đáp án:
// Sentinel-1: nửa trái VV 0.20 -> 0.05 (−7 -> −13 dB) từ 01/07/2021, nửa phải là nước VV 0.01 (−20 dB); Sentinel-5P: NO₂ tăng 10/năm (ảnh
// trung vị từng tháng); HLS: nửa trái thực vật năm 2020 thành đất trống năm 2022. Kiểm: Hồi quy với S1 (chỉ số theo nguồn, dB, mặt nước
// radar bị loại, vùng biến động, thời điểm, tại điểm, gợi ý ngưỡng), với S5P (12 lần quan sát mỗi năm, không có mặt nước); Thay đổi với
// HLS (ảnh trung vị năm, phát hiện đúng nửa trái), S1 không có băng quang học thì báo khi chọn xếp loại sơ bộ; Xu hướng; đặc trưng trực
// tuyến cho Phân loại / Chọn vùng (vgDoc); lớp phủ WorldCover, Esri trực tuyến (paDS, paDoc); Vùng nghiên cứu không khoá công cụ; tiếng Nga.
const {ok, xong} = require("./kiemtra"), {moTrang, loiJS} = require("./trang");
(async () => {
  const {w, $, E, sleep, key, until, errs} = moTrang({geoman: true});
  await until(() => E("MAN") && Object.keys(E("ST.diem")).length === 4, 8000, "manifest");
  ok(E("VERSION").localeCompare("3.24", undefined, {numeric: true}) >= 0, "bản " + E("VERSION"));
  E("setYear(2025)"); key("o"); await sleep(50); await until(() => E("VG.xa && VG.xa.length") === 2, 5000, "ranh giới xã"); key("o"); await sleep(20);
  E(`window.GEN = {canh: {}, mid: null, goiTim: 0, goiSH: 0,
    trai(X) { return X < GEN.mid; },
    gt(sc, b, X) { const t = HQC.namTP(sc.ngay), tr = GEN.trai(X);
      if (sc.ng === "s1") { if (b === "SCL") return 1; const vv = tr ? (t < 2021.5 ? 0.20 : 0.05) : 0.01; return b === "VV" ? vv : vv / 4; }
      if (sc.ng === "hls") { if (b === "MASK") return 0; const bare = tr && t > 2021; const v = bare ? {B2: 0.08, B3: 0.12, B4: 0.20, B8: 0.25, B11: 0.30, B12: 0.25} : {B2: 0.04, B3: 0.07, B4: 0.05, B8: 0.35, B11: 0.15, B12: 0.08}; return (v[b] || 0.1) * 1e4; }
      return 0; }
  };
  gsTim = async (ng, bbox, dt) => { GEN.goiTim++; const [a, b] = dt.split("/").map(s => Date.parse(s)), out = [];
    for (let y = new Date(a).getUTCFullYear(); y <= new Date(b).getUTCFullYear(); y++) for (let m = 1; m <= 12; m++) { const d = Date.UTC(y, m - 1, 15); if (d < a || d > b) continue;
      const ngay = new Date(d).toISOString().slice(0, 10), sc = {id: ng + "_" + ngay, ngay, epsg: 32648, s: 1, o: 0, ng, pc: false, may: 5, f: {}}; GEN.canh[sc.id] = sc; out.push(sc); }
    return out; };
  S2OC.url = (sc, b) => "fake://" + sc.id + "/" + b; S2OC.chuanBi = async () => {};
  S2OC.layMau = async (u, G) => { const m = /^fake:\\/\\/([^/]+)\\/(\\w+)$/.exec(u), sc = GEN.canh[m[1]], b = m[2], n = G.X.length, o = new Float32Array(n);
    if (GEN.mid == null) { let lo = Infinity, hi = -Infinity; for (let k = 0; k < n; k++) { lo = Math.min(lo, G.X[k]); hi = Math.max(hi, G.X[k]); } GEN.mid = (lo + hi) / 2; }
    for (let k = 0; k < n; k++) o[k] = GEN.gt(sc, b, G.X[k]); return o; };
  shYeuCau = async (Nn, g, G, P) => { GEN.goiSH++; const n = G.w * G.h; return {ra: g.ra.map(() => new Float32Array(n).fill(40 + 10 * (P.x - 2020))), n: new Float32Array(n).fill(5)}; };
  0`);

  // ---------- 1. Hồi quy với Sentinel-1
  $("bHQ").click(); await until(() => !$("hqP").hidden && $("hqVung").options.length > 2, 4000, "mở bảng hồi quy");
  const ngs = E(`[...$("hqNguon").options].map(o => o.value)`);
  ok(["tt:hls", "tt:mod09", "tt:mod13", "tt:mod11", "tt:s1", "tt:s3w", "tt:s3l", "tt:s5p"].every(v => ngs.includes(v)) && /Sentinel-1.*mọi cảnh quang đãng \(trực tuyến\)/.test(E(`$("hqNguon").querySelector('[value="tt:s1"]').textContent`)) && /trung vị từng tháng/.test(E(`$("hqNguon").querySelector('[value="tt:s5p"]').textContent`)),
     "nguồn Hồi quy: thêm HLS, MODIS (3 sản phẩm), Sentinel-1, Sentinel-3 (2), Sentinel-5P");
  const dat = (id, v) => { $(id).value = String(v); $(id).dispatchEvent(new w.Event("change")); };
  dat("hqNguon", "tt:s1"); await sleep(30);
  const cs1 = E(`[...$("hqCS").options].map(o => o.value).join()`);
  ok(cs1 === "VVDB,VHDB,RVI,VHVV" && $("hqCS").value === "VVDB" && E(`$("hqA").options[0].value`) === "2015", "Sentinel-1: chỉ số radar (VV dB, VH dB, RVI, VH − VV), năm từ 2015: " + cs1);
  dat("hqVung", "xa:1"); dat("hqLuoi", "300"); dat("hqA", 2020); dat("hqB", 2021);
  $("hqChay").click(); await until(() => /xong|lỗi/.test($("hqTT").textContent), 60000, "hồi quy S1");
  ok(/xong: 2 năm, 1 kỳ · 24 cảnh dùng được/.test($("hqTT").textContent), "trạng thái: " + $("hqTT").textContent);
  const S1 = E(`(() => { const K = HQ.kq, q = K.ky[0]; let nT = 0, gT = 0, nP = 0, nuoc = 0, cls = 0; const res0 = K.g.res;
    return {res: K.res, cs: K.cs.id, kho: K.kho && K.kho.ngay.length, coNuoc: K.coNuoc, dtNuoc: q.dtNuoc, giam: q.dt[1], tang: q.dt[4] + q.dt[5], tong: q.tong}; })()`);
  ok(S1.cs === "VVDB" && S1.kho === 24 && S1.coNuoc && S1.dtNuoc > 0 && S1.giam > 0 && S1.tang === 0, `VV dB: nửa trái giảm mạnh (${S1.giam.toFixed(1)} ha), nửa phải là nước radar ổn định (VV < −16 dB) bị loại (${S1.dtNuoc.toFixed(1)} ha); kho chuỗi 24 ngày`);
  E(`hqTab("vbd")`); await until(() => E(`(() => { const d = hqVbdDS(HQ.kq, hqKyDang()).ds[0]; return !!(d && d.tg); })()`), 8000, "thời điểm vùng S1");
  const TG = E(`(() => { const d = hqVbdDS(HQ.kq, hqKyDang()).ds[0]; return {loai: d.loai, kieu: d.tg.kieu, a: d.tg.ngTruoc, b: d.tg.ngSau, m: d.tg.muc}; })()`);
  ok(TG.loai === "giam" && TG.kieu === "dot_ngot" && TG.a === "2021-06-15" && TG.b === "2021-07-15" && Math.abs(TG.m + 6.02) < 0.3, `vùng biến động radar: đột ngột giữa ${TG.a} và ${TG.b}, Δ ${TG.m.toFixed(2)} dB`);
  const c0 = E("[HQ.o.c1, HQ.o.c2]"); $("hqGoiY").click(); await sleep(60);
  const c1 = E("[HQ.o.c1, HQ.o.c2]");
  ok(c1[0] > 0 && c1[1] > c1[0] && (c1[0] !== c0[0] || c1[1] !== c0[1]) && /theo phân bố/.test($("hqGoiY").textContent), `nút «theo phân bố»: ngưỡng ${c0.join(" / ")} -> ${c1.join(" / ")} (1σ / 2σ bền của hệ số góc)`);
  const pt = E(`(() => { const K = HQ.kq; for (let i = 0; i < K.N; i++) if (hqKyDang().cls[i] === 1 || hqKyDang().cls[i] === 2) { const x = i % K.g.w, y = (i - x) / K.g.w, ll = CORE.pixToLL(K.g, x + 0.5, y + 0.5); return {lat: ll[1], lng: ll[0]}; } })()`);
  await w.eval(`hqDiemChay(L.latLng(${pt.lat}, ${pt.lng}))`); await until(() => E("HQ.diem && HQ.diem.obs.length") >= 24 || /lỗi/.test($("hqDiemTT").textContent), 10000, "tại điểm S1");
  ok(E("HQ.diem.obs.length") === 24 && /đột ngột giữa 15\/06\/2021 và 15\/07\/2021/.test($("hqDiem").textContent), "thẻ «Tại điểm»: đọc Sentinel-1 đúng ô chứa điểm (24 lần), thời điểm biến động tại điểm");

  // ---------- 2. Hồi quy với Sentinel-5P (Sentinel Hub, trung vị từng tháng)
  dat("hqNguon", "tt:s5p"); await sleep(30);
  ok($("hqCS").value === "S5P_NO2" && E(`$("hqA").options[0].value`) === "2018", "Sentinel-5P: mặc định NO₂, năm từ 2018");
  dat("hqVung", "nhin"); dat("hqA", 2020); dat("hqB", 2021); const sh0 = E("GEN.goiSH");
  $("hqChay").click(); await until(() => /xong|lỗi/.test($("hqTT").textContent) && !E("HQ.chay"), 60000, "hồi quy S5P");
  const S5 = E(`(() => { const K = HQ.kq, q = K.ky[0]; let s = 0, n = 0; for (let i = 0; i < K.N; i++) if (q.cls[i]) { s += q.R.a[i]; n++; } return {st: K.nam.map(y => K.st[y].dung), a: s / n, coNuoc: K.coNuoc, res: Math.round(K.g.res), nuoc: q.nuoc}; })()`);
  ok(S5.st.join() === "12,12" && Math.abs(S5.a - 10) < 0.01 && S5.coNuoc === false && !S5.nuoc && E("GEN.goiSH") - sh0 === 24, `S5P: 12 ảnh trung vị tháng mỗi năm qua Sentinel Hub, hệ số góc NO₂ ${S5.a.toFixed(3)}/năm (đáp án 10), không xét mặt nước`);

  // ---------- 3. Thay đổi (HLS) và Xu hướng
  E(`hqMo(false); GEN.mid = null`); $("bCD").click(); await until(() => !$("cdP").hidden, 3000, "mở bảng thay đổi");
  const optCD = E(`[...$("cdNguonAnh").options].map(o => o.value)`);
  ok(!$("cdNguonW").hidden && ["tt:s2", "tt:hls", "tt:s1", "tt:s5p"].every(v => optCD.includes(v)), "Thay đổi: ô nguồn ảnh có mọi nguồn trực tuyến: " + optCD.join(","));
  dat("cdNguonAnh", "tt:hls"); await sleep(80);
  ok(E(`cdNamCo()[0]`) === 2013 && !!$("cdTTcd").querySelector('[data-ttcd="t1"]') && E("qhNguon().quang") === true, "HLS: năm từ 2013, ô cài đặt ảnh trực tuyến (tháng, mây, số cảnh)");
  dat("cdPV", "tinh"); await sleep(20); dat("cdA", 2020); dat("cdB", 2022); await sleep(20);
  $("cdChay").click(); await until(() => E("CD.kq") || /lỗi|cần|không/.test($("cdTrang").textContent), 60000, "thay đổi HLS");
  const CDK = E(`(() => { const K = CD.kq; if (!K) return null; let dT = 0, dP = 0, nT = 0, nP = 0; for (let i = 0; i < K.N; i++) { if (!K.valid[i]) continue; const x = i % K.g.w, X = K.g.x0 + (x + 0.5) * K.g.res;
      const ll = CORE.m2ll(X, 0)[0], tr = x < K.g.w / 2; if (tr) { nT++; dT += K.doi[i]; } else { nP++; dP += K.doi[i]; } } return {fT: dT / nT, fP: dP / nP, ten: K.ten.join(), res: Math.round(K.g.res)}; })()`);
  ok(CDK && CDK.fT > 0.8 && CDK.fP < 0.1 && /B4/.test(CDK.ten), `HLS 2020 → 2022: thay đổi ở ${(100 * (CDK || {}).fT).toFixed(0)} % nửa trái, ${(100 * (CDK || {}).fP).toFixed(0)} % nửa phải (ảnh trung vị năm)` + ($("cdTrang").textContent ? " · " + $("cdTrang").textContent : ""));
  dat("cdNguonAnh", "tt:s1"); await sleep(60); dat("cdPV", "tinh"); dat("cdA", 2020); dat("cdB", 2021); dat("cdPL", "sobo"); await sleep(20);
  $("cdChay").click(); await until(() => /quang học/.test($("cdTrang").textContent), 30000, "S1 sơ bộ");
  ok(/không có băng quang học/.test($("cdTrang").textContent), "S1 không có băng quang học: chọn xếp loại sơ bộ thì báo rõ: " + $("cdTrang").textContent);
  dat("cdNguonAnh", "tt:hls"); await sleep(60);
  const xh = E(`(async () => { const g = CORE.gridFor(v27PhamVi("tinh").bb, 80, {x0: 0, y1: 0, res0: 30}), c = qhNguon().cs(csLay("NDVI")), a = await xhDocCS(g, 2020, c), b = await xhDocCS(g, 2022, c);
    let tA = 0, tB = 0, n = 0; for (let i = 0; i < a.length; i++) { const x = i % g.w; if (x < g.w / 2 - 1 && isFinite(a[i]) && isFinite(b[i])) { tA += a[i]; tB += b[i]; n++; } } return {a: tA / n, b: tB / n}; })()`);
  const XH_ = await xh;
  ok(Math.abs(XH_.a - (0.35 - 0.05) / 0.40) < 0.01 && Math.abs(XH_.b - (0.25 - 0.20) / 0.45) < 0.01, `Xu hướng: NDVI ảnh trung vị năm HLS nửa trái ${XH_.a.toFixed(3)} (2020) -> ${XH_.b.toFixed(3)} (2022)`);

  // ---------- 4. Đặc trưng trực tuyến cho Phân loại, Chọn vùng
  const nh = E(`VG_NHOM.map(q => q[0]).filter(k => /^tt_/.test(k))`), dsDT = E(`vgNguonDT().filter(d => /^tt:/.test(d.id)).map(d => d.id)`);
  ok(nh.length === 10 && dsDT.includes("tt:hls:cs:NDVI") && dsDT.includes("tt:s1:cs:VVDB") && dsDT.includes("tt:s5p:cs:S5P_NO2") && !dsDT.includes("tt:s1:VV") && E(`vgCoNam("tt:hls:B4", 2014)`) && !E(`vgCoNam("tt:s1:cs:VVDB", 2014)`),
     `nhóm đặc trưng trực tuyến: ${nh.length} nguồn, ${dsDT.length} đặc trưng (băng, chỉ số chính); năm theo nguồn`);
  const VD = await E(`(async () => { const g = CORE.gridFor(v27PhamVi("tinh").bb, 60, {x0: 0, y1: 0, res0: 10}), D = await vgDoc(g, 2020, ["tt:hls:cs:NDVI", "tt:hls:B4"], {});
    const a = D.lst[0].data, b = D.lst[1].data; return {n: D.lst.length, ndvi: a[Math.floor(g.h / 2) * g.w + 2], b4: b[Math.floor(g.h / 2) * g.w + 2], w: g.w}; })()`);
  ok(VD.n === 2 && VD.ndvi === 1 + Math.round(254 * ((0.75 + 0.2) / 1.1)) && VD.b4 === 1 + Math.round(254 * 0.05 / 0.4), `vgDoc: đặc trưng trực tuyến (NDVI trên khoảng −0.2..0.9, B4 trên 0..0.4) từ ảnh tổng hợp năm: ${VD.ndvi}, ${VD.b4}`);
  ok(!!w.document.querySelector("#vgDT")?.previousElementSibling?.querySelector('[data-ttcd="may"]') && !!w.document.querySelector("#plDT")?.previousElementSibling?.querySelector('[data-ttcd="may"]'), "ô cài đặt ảnh trực tuyến ở Chọn vùng và Phân loại");

  // Phân loại trọn vẹn ở vùng chỉ có nguồn trực tuyến: điểm mẫu D1 (nửa trái, đất trống từ 2022) và T3 (nửa phải, thực vật), đặc trưng HLS
  const PLK = await E(`(async () => { const P = v27PhamVi("tinh"), a = CORE.m2ll(P.bb[0], P.bb[1]), b = CORE.m2ll(P.bb[2], P.bb[3]), pts = [];
    for (let k = 0; k < 6; k++) { const la = a[1] + (b[1] - a[1]) * (0.3 + 0.07 * k); pts.push({lon: a[0] + (b[0] - a[0]) * 0.2, lat: la, nhan: {2024: "D1"}}); pts.push({lon: a[0] + (b[0] - a[0]) * 0.8, lat: la, nhan: {2024: "T3"}}); }
    taoBoTuDiem("thu phan loai truc tuyen", [2024], pts); ls("laymau_hp_pl_dt_v1", ["tt:hls:cs:NDVI", "tt:hls:B4", "tt:hls:B11"]);
    await plMo(true); const s = pl$("plPV"); s.value = "tinh"; s.dispatchEvent(new Event("change")); pl$("plNam").value = "2024"; if ([...pl$("plBo").options].some(o => o.value === ST.bo)) pl$("plBo").value = ST.bo;
    if (pl$("plHe")) pl$("plHe").value = [...pl$("plHe").options].some(o => o.value === "chi_tiet") ? "chi_tiet" : pl$("plHe").value;
    await plChay(); const K = PL.kq; if (!K) return {loi: pl$("plTT").textContent};
    let tr = {}, ph = {}; for (let i = 0; i < K.cls.length; i++) { if (!K.cls[i]) continue; const x = i % K.g.w, l = K.lop[K.cls[i] - 1], ten = l ? String(l.v) : "?"; const o = x < K.g.w * 0.45 ? tr : x > K.g.w * 0.55 ? ph : null; if (o) o[ten] = (o[ten] || 0) + 1; }
    return {ids: K.ids.join(), lop: K.lop.map(l => String(l.v)).join(), tr, ph, n: K.nMau}; })()`);
  const top = o => Object.entries(o || {}).sort((p, q) => q[1] - p[1])[0] || [];
  ok(PLK && !PLK.loi && /tt:hls:cs:NDVI/.test(PLK.ids) && PLK.n === 12 && top(PLK.tr)[0] !== top(PLK.ph)[0] && PLK.lop.split(",").length === 2,
     `Phân loại bằng đặc trưng trực tuyến (HLS) ở vùng không cần bộ dữ liệu: 12 điểm mẫu, nửa trái chủ yếu lớp ${top(PLK.tr)[0]}, nửa phải lớp ${top(PLK.ph)[0]}` + (PLK && PLK.loi ? " · " + PLK.loi : ""));

  // ---------- 5. Lớp phủ toàn cầu trực tuyến
  E(`gsTimPC = async (colls) => [{id: colls[0] === "esa-worldcover" ? "ESA_WorldCover_10m_2021_v200_N21E105" : "48Q-2021", collection: colls[0], assets: {map: {href: "h"}, data: {href: "h"}}, properties: {"proj:epsg": 4326}}];
    gsDocTinh = async (its, tai, X) => { const a = new Float32Array(X.N); for (let i = 0; i < X.N; i++) a[i] = (i % X.g.w) < X.g.w / 2 ? (tai === "map" ? 80 : 1) : (tai === "map" ? 50 : 7); return a; }; 0`);
  const PA = await E(`(async () => { const ds = paDS(), wc = ds.find(p => p.id === "tt:wc"), io = ds.find(p => p.id === "tt:io"), g = CORE.gridFor(v27PhamVi("tinh").bb, 50, {x0: 0, y1: 0, res0: 10});
    const a = await paDoc(wc, g, 2021), b = await paDoc(io, g, 2021), c = await paDoc(wc, g, 2019);
    return {wc: !!wc, io: !!io, ten: paTen(wc), namIO: io.nam.join(), lop: [wc.lop[80].chung, wc.lop[50].chung, io.lop[1].chung, io.lop[7].chung], a0: a[0], aN: a[g.w - 1], b0: b[0], c}; })()`);
  ok(PA.wc && PA.io && /WorldCover/.test(PA.ten) && PA.namIO === "2017,2018,2019,2020,2021,2022,2023" && PA.lop.join() === "1,6,1,6" && PA.a0 === 80 && PA.aN === 50 && PA.b0 === 1 && PA.c === null,
     "phương án lớp phủ trực tuyến: ESA WorldCover (2020, 2021), Esri LULC (2017–2023), chú giải chung (nước, xây dựng...), đọc theo lưới, năm không có thì trả null");

  // ---------- 6. Vùng nghiên cứu, tiếng Nga
  const gx = E(`vnTao([[[[47.55, 43.80], [47.90, 43.80], [47.90, 44.05], [47.55, 44.05], [47.55, 43.80]]]], "hcn", "Терек").id`);
  E("vnMo(true)"); await sleep(20); await E(`vnVeCT()`); await sleep(60);
  ok(!$("vnCT").querySelector("button.can") && !!$("vnCT").querySelector('[data-dung="gs"]') && /mọi công cụ dùng nguồn trực tuyến/.test($("vnPhuTT").textContent), "Vùng nghiên cứu ngoài bộ dữ liệu: không khoá công cụ nào, có Giám sát");
  E(`setLang("ru")`); await sleep(100); E(`hqMo(true)`); await sleep(100);
  ok(/онлайн/.test(E(`$("hqNguon").querySelector('[value="tt:s1"]').textContent`)) && /по распределению/.test($("hqGoiY").textContent) && /Онлайн-снимки/.test(w.document.querySelector(".tt-cdw").textContent), "tiếng Nga: nguồn trực tuyến, nút ngưỡng, ô cài đặt");
  E(`setLang("vi")`); await sleep(50);
  ok(errs.length === 0, loiJS(errs));
  xong();
})();
