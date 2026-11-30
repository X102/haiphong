// Bản 3.23: Hồi quy chỉ số – vùng biến động, thời điểm biến động, mặt nước ổn định. Cảnh giả lập có đáp án (12 ngày chụp mỗi năm 2019-2021):
// một phần ba bên trái là đất có NDVI tụt bậc 0.8 -> 0.3 giữa ngày 15/05/2020 và 15/06/2020; một phần ba giữa là nước (SCL = 6) với NDVI
// tụt từ -0.05 xuống -0.45 năm 2020 (trước đây bị xếp «giảm mạnh»); một phần ba bên phải là thực vật ổn định có mùa; mây theo điểm ảnh.
// Kiểm: nước ổn định bị loại (diện tích, cấp = 0, tô xanh trong chú giải, giá trị tại điểm), bỏ chọn thì nước lại thành giảm mạnh; vùng
// biến động (một vùng giảm lớn ở bên trái, toạ độ tâm và điểm đại diện nằm trong, diện tích = diện tích cấp giảm); thời điểm «đột ngột giữa
// 15/05/2020 và 15/06/2020», mức ≈ -0.5; chỉ cấp mạnh / diện tích tối thiểu; nhận định; chi tiết vùng, đồ thị; viền trên bản đồ; CSV,
// GeoJSON; điểm kiểm tra; lấy làm vùng nghiên cứu; thẻ «Tại điểm» có thời điểm; tiếng Nga.
const {ok, xong} = require("./kiemtra"), {moTrang, loiJS} = require("./trang");
(async () => {
  const {w, $, E, sleep, key, until, errs, blobs, docBlob} = moTrang({geoman: true});
  await until(() => E("MAN") && Object.keys(E("ST.diem")).length === 4, 8000, "manifest");
  ok(E("VERSION").localeCompare("3.23", undefined, {numeric: true}) >= 0, "bản " + E("VERSION"));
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

  // ---------- 1. mặt nước ổn định
  const A = E(`(() => { const K = HQ.kq, q = K.ky.find(k => k.k === "2019-2020"); let nN = 0, nNc = 0, nDat = 0, nDatG = 0;
    for (let i = 0; i < K.N; i++) { if (K.vung && !K.vung[i]) continue; const v = GEN.vi[i];
      if (v === "nuoc" && q.nuoc[i] === 1) { nN++; if (q.cls[i]) nNc++; } if (v === "dat" && q.cls[i]) { nDat++; if (q.cls[i] === 1) nDatG++; } }
    return {kho: !!K.kho, f: K.kho && K.kho.f, ngay: K.kho && K.kho.ngay.length, wf: Object.keys(K.wf).join(), nN, nNc, nDat, nDatG, dtNuoc: q.dtNuoc, giam: q.dt[1], boNuoc: q.boNuoc}; })()`);
  ok(A.kho && A.f === 1 && A.ngay === 36 && A.wf === "2019,2020,2021", `kho chuỗi theo ngày: ${A.ngay} ngày, khối ${A.f} × ${A.f}; tần suất nước từng năm ${A.wf}`);
  ok(A.boNuoc && A.nN > 50 && A.nNc === 0 && A.dtNuoc > 0 && A.nDatG > 0.95 * A.nDat, `nước (SCL 6) NDVI -0.05 -> -0.45: ${A.nN} điểm ảnh là mặt nước ổn định, không điểm nào còn cấp biến động (${A.dtNuoc.toFixed(2)} ha không tính); đất tụt bậc vẫn giảm mạnh (${A.nDatG}/${A.nDat})`);
  const leg = $("hqLeg").textContent;
  ok(/mặt nước ổn định \(không tính\)/.test(leg) && E(`hqCGMuc(HQ.kq, hqKyDang(), "lop").length`) === 6, "chú giải có ô mặt nước ổn định kèm diện tích: " + leg.replace(/\s+/g, " ").slice(0, 160));
  dat("hqKy", "2019-2020"); await sleep(50);
  const pN = E(`(() => { const K = HQ.kq; for (let j = 0; j < K.g.h; j++) for (let x = 0; x < K.g.w; x++) { const i = j * K.g.w + x; if ((!K.vung || K.vung[i]) && hqKyDang().nuoc[i] === 1) { const ll = CORE.pixToLL(K.g, x + 0.5, j + 0.5); return {lat: ll[1], lng: ll[0]}; } } })()`);
  ok(/mặt nước ổn định: không tính biến động/.test(JSON.stringify(E(`hqTaiDiem(${JSON.stringify(pN)})`))), "giá trị tại điểm trên mặt nước: «mặt nước ổn định: không tính biến động»");
  $("hqNgW").open = true; $("hqBoNuoc").checked = false; $("hqBoNuoc").dispatchEvent(new w.Event("change")); await sleep(50);
  const B = E(`(() => { const q = HQ.kq.ky.find(k => k.k === "2019-2020"); return {giam: q.dt[1], dtNuoc: q.dtNuoc, bo: q.boNuoc}; })()`);
  ok(!B.bo && B.dtNuoc === 0 && Math.abs(B.giam - (A.giam + A.dtNuoc)) < 0.02 * A.dtNuoc + 1e-6 && /Đang tính cả mặt nước ổn định/.test($("hqTom").textContent),
     `bỏ chọn: nước lại bị xếp giảm mạnh (${A.giam.toFixed(2)} -> ${B.giam.toFixed(2)} ha = + ${A.dtNuoc.toFixed(2)} ha nước), không đọc lại ảnh`);
  $("hqBoNuoc").checked = true; $("hqBoNuoc").dispatchEvent(new w.Event("change")); await sleep(50);

  // ---------- 2. vùng biến động
  E(`hqTab("vbd")`); await sleep(400);
  const V = E(`(() => { const K = HQ.kq, ky = hqKyDang(), V = hqVbdDS(K, ky), d = V.ds[0], c = CORE.llToPix(K.g, d.lon, d.lat), ic = Math.floor(c[1]) * K.g.w + Math.floor(c[0]);
    return {n: V.ds.length, ky: ky.k, loai: d.loai, ha: d.ha, giam: ky.dt[1] + ky.dt[2], haG: V.haGiam, nG: V.nGiam, vDai: GEN.vi[d.dai], vTam: GEN.vi[ic], lat: d.lat, lon: d.lon, latD: d.latD, lonD: d.lonD,
      bb: d.bbLL, rows: document.querySelectorAll("#hqVbd tr[data-vid]").length, vien: HQV.lop ? HQV.lop.getLayers().length : 0}; })()`);
  ok(V.ky === "2019-2020" && V.loai === "giam" && V.vDai === "dat" && V.vTam === "dat" && Math.abs(V.haG - V.giam) < 1e-6 && V.ha > 0.5 * V.giam,
     `kỳ 2019–2020: vùng lớn nhất là vùng giảm ở phần đất (${V.ha.toFixed(2)} ha / tổng giảm ${V.giam.toFixed(2)} ha, ${V.nG} vùng giảm); tâm và điểm đại diện nằm ở phần đất`);
  ok(V.lat > V.bb[1] && V.lat < V.bb[3] && V.lon > V.bb[0] && V.lon < V.bb[2] && V.rows === Math.min(50, V.n) && V.vien === Math.min(200, V.n), `toạ độ tâm ${V.lat.toFixed(5)}, ${V.lon.toFixed(5)} trong khung bao; bảng ${V.rows} dòng; ${V.vien} viền trên bản đồ`);
  await until(() => E(`!!hqVbdDS(HQ.kq, hqKyDang()).ds[0].tg`), 5000, "thời điểm vùng 1");
  const TG = E(`(() => { const d = hqVbdDS(HQ.kq, hqKyDang()).ds[0], r = d.tg; return {kieu: r.kieu, a: r.ngTruoc, b: r.ngSau, muc: r.muc, tc: r.tinCay, n: r.n, chu: hqTGChu(r)}; })()`);
  ok(TG.kieu === "dot_ngot" && TG.a === "2020-05-15" && TG.b === "2020-06-15" && Math.abs(TG.muc + 0.5) < 0.06 && TG.tc === "cao", `thời điểm vùng 1: ${TG.chu} (${TG.n} ngày chụp)`);
  $("hqVbd").querySelector('tr[data-vid="1"]').click(); await sleep(80);
  const CT = $("hqVbdCT");
  ok(/Vùng #1/.test(CT.textContent) && /Điểm đại diện/.test(CT.textContent) && /đột ngột giữa 15\/05\/2020 và 15\/06\/2020/.test(CT.textContent) && !!CT.querySelector('svg[data-ten="vung_1"] polyline') && !!CT.querySelector('svg[data-ten="vung_1"] rect[fill="#f79009"]'),
     "chi tiết vùng: toạ độ, điểm đại diện, câu thời điểm, đồ thị chuỗi có đường mô hình và dải cam");
  ok(/Vùng biến động kỳ 2019–2020/.test($("hqTom").textContent) && /Vùng #1 giảm/.test($("hqTom").textContent) && /Mặt nước ổn định của kỳ/.test($("hqTom").textContent), "nhận định: tổng số vùng, vùng lớn nhất kèm toạ độ, thời điểm; mặt nước không tính");
  // kỳ 2020-2021: bậc nằm trong năm 2020 nên vẫn là vùng giảm, thời điểm vẫn phải là 15/05 – 15/06/2020
  dat("hqKy", "2020-2021"); await sleep(200);
  const V2 = E(`(() => { const K = HQ.kq, ky = hqKyDang(), d = hqVbdDS(K, ky).ds[0], r = hqVbdTG(K, ky, d); return {loai: d.loai, kieu: r.kieu, a: r.ngTruoc, b: r.ngSau}; })()`);
  ok(V2.loai === "giam" && V2.kieu === "dot_ngot" && V2.a === "2020-05-15" && V2.b === "2020-06-15", `kỳ 2020–2021 (bậc xảy ra trong năm 2020): vùng lớn nhất vẫn giảm, thời điểm ${V2.a} → ${V2.b}`);
  dat("hqKy", "2019-2020"); await sleep(200);
  // chỉ cấp mạnh, diện tích tối thiểu
  $("hqVbdMin").value = "1000000"; $("hqVbdMin").dispatchEvent(new w.Event("change")); await sleep(100);
  ok(E(`hqVbdDS(HQ.kq, hqKyDang()).ds.length`) === 0 && /Không có vùng nào đạt điều kiện/.test($("hqVbd").textContent), "diện tích tối thiểu 10⁶ ha: không còn vùng nào");
  $("hqVbdMin").value = "0.05"; $("hqVbdMin").dispatchEvent(new w.Event("change")); dat("hqVbdMuc", "manh"); await sleep(100);
  ok(E(`(() => { const V = hqVbdDS(HQ.kq, hqKyDang()); return V.muc === "manh" && Math.abs(V.haGiam - hqKyDang().dt[1]) < 1e-6; })()`), "chỉ cấp mạnh: tổng diện tích vùng giảm = diện tích giảm mạnh");
  dat("hqVbdMuc", "vua"); await sleep(300);

  // ---------- 3. xuất
  await until(() => E(`!!hqVbdDS(HQ.kq, hqKyDang()).ds[0].tg`), 5000, "thời điểm sau khi đổi");
  let nb = blobs.length; $("hqVbd").querySelector('[data-vbd="csv"]').click(); await until(() => blobs.length > nb, 5000, "CSV vùng");
  const csv = await docBlob(blobs[blobs.length - 1]), dong = csv.replace(/^﻿/, "").split(/\r?\n/), cot = dong[0].split(",");
  const r1 = Object.fromEntries(cot.map((c, k) => [c, dong[1].split(",")[k]]));
  ok(cot.includes("tam_vi_do") && cot.includes("dai_dien_kinh_do") && cot.includes("tu_ngay") && r1.chieu === "giam" && r1.kieu_bien_dong === "dot_ngot" && r1.tu_ngay === "2020-05-15" && r1.den_ngay === "2020-06-15" && Math.abs(+r1.tam_vi_do - V.lat) < 1e-6,
     `CSV vùng: ${dong.filter(Boolean).length - 1} vùng; vùng 1: ${r1.dien_tich_ha} ha, tâm ${r1.tam_vi_do}, ${r1.tam_kinh_do}, ${r1.kieu_bien_dong} ${r1.tu_ngay} → ${r1.den_ngay}`);
  nb = blobs.length; $("hqVbd").querySelector('[data-vbd="geo"]').click(); await until(() => blobs.length > nb, 5000, "GeoJSON vùng");
  const gj = JSON.parse(await docBlob(blobs[blobs.length - 1]));
  ok(gj.features.length === V.n && gj.features[0].geometry.type === "MultiPolygon" && gj.features[0].properties.id === 1 && gj.features[0].properties.tu_ngay === "2020-05-15", `GeoJSON: ${gj.features.length} đa giác vùng có thuộc tính toạ độ, thời điểm`);
  const bo0 = E("Object.keys(ST.bo_cfg).length"); $("hqNDiem").value = "3";
  $("hqVbd").querySelector('[data-vbd="rai"]').click(); await sleep(150);
  const RB = E(`(() => { const ds = Object.values(ST.diem).filter(p => p.bo === ST.bo), d = hqVbdDS(HQ.kq, hqKyDang()).ds[0]; return {n: ds.length, cach: ST.bo_cfg[ST.bo].cach, gan: ds.some(p => Math.abs(p.lat - d.latD) < 1e-4 && Math.abs(p.lon - d.lonD) < 1e-4)}; })()`);
  ok(E("Object.keys(ST.bo_cfg).length") === bo0 + 1 && RB.cach === "kiem_tra_vung_bien_dong" && RB.n >= 1 && RB.gan, `điểm kiểm tra tại các vùng: bộ mới ${RB.n} điểm, có điểm tại điểm đại diện của vùng 1`);
  const nv = E("vnDS().length"); $("hqVbd").querySelector('tr[data-vid="1"]').click(); await sleep(60);
  E(`hqTab("vbd")`); await sleep(100); $("hqVbd").querySelector('tr[data-vid="1"]').click(); await sleep(60);
  $("hqVbdCT").querySelector('[data-vct="vung"]').click(); await sleep(60);
  ok(E("vnDS().length") === nv + 1 && /Vùng biến động #1/.test(E("vnDS().slice(-1)[0].ten")), "lấy vùng biến động làm vùng nghiên cứu: " + E("vnDS().slice(-1)[0].ten"));

  // ---------- 4. thẻ «Tại điểm»: thời điểm của chuỗi tại điểm
  E(`(() => { const K = HQ.kq, d = hqVbdDS(K, hqKyDang()).ds[0], obs = [];
    [2019, 2020, 2021].forEach(y => GEN.ngay[y].forEach(ng => { const t = HQC.namTP(ng); obs.push({t, v: GEN.ndviR(GEN.vi[d.dai], t, 0.003 * Math.sin(97 * t)), ngay: ng}); }));
    HQ.diem = {ll: L.latLng(d.latD, d.lonD), i: d.dai, obs}; hqTab("diem"); hqVeDiem(); })()`); await sleep(50);
  ok(/Thời điểm biến động tại điểm, kỳ 2019–2020/.test($("hqDiem").textContent) && /đột ngột giữa 15\/05\/2020 và 15\/06\/2020/.test($("hqDiem").textContent) && !!$("hqDiem").querySelector('svg[data-ten="diem_thoi_diem"]'),
     "thẻ «Tại điểm»: thời điểm biến động của chuỗi đọc tại điểm, có đồ thị");
  ok(E("HQV.lop") === null, "rời thẻ «Vùng biến động»: bỏ viền vùng khỏi bản đồ");

  // ---------- 5. tiếng Nga
  E(`setLang("ru")`); await sleep(100); E(`hqTab("vbd")`); await sleep(200);
  ok(w.document.querySelector('#hqP [data-htab="vbd"]').textContent === "Участки изменений" && /Участков снижения/.test($("hqVbd").textContent) && /Не учитывать постоянную водную поверхность/.test($("hqP").textContent), "tiếng Nga: thẻ, tóm tắt, ô cài đặt");
  E(`setLang("vi")`); await sleep(50);
  ok(errs.length === 0, loiJS(errs));
  xong();
})();
