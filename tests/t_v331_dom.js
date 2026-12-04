// Bản 3.31: phát hiện thay đổi cổ điển. Cảnh giả lập của t_v326_dom.js (NDVI một phần ba bên trái tụt bậc 0.8 -> 0.3 giữa 15/05 và
// 15/06/2020; phần giữa là nước, NDVI −0.05 -> −0.45 từ 2020; B8 = 3000, B4 theo NDVI; mây theo điểm ảnh).
// Kiểm: ① Bằng chứng ảnh: hàng «biến thay đổi | mặt nạ» mặc định (hiệu trên chỉ số của hồi quy), tỉ lệ thay đổi trong vùng cao, ngoài vùng
// thấp; thêm phép (CVA, log tỉ số trên B4) chỉ vẽ lại, không đọc thêm ảnh; tắt hàng; CSV có cột tỉ lệ; ② công cụ riêng: nút, bảng, đọc
// hai ngày quanh thay đổi, hiệu NDVI + Kittler – Illingworth nhận đúng phần bên trái là giảm; đổi phép (CVA hướng, PCA, hồi quy, tỉ số
// trên chỉ số âm cảnh báo) không đọc lại ảnh; hai năm (ảnh tổng hợp) thấy cả phần nước; lớp bản đồ; xuất GeoJSON, CSV, GeoTIFF; tiếng Nga.
const {ok, xong} = require("./kiemtra"), {moTrang, loiJS} = require("./trang");
(async () => {
  const {w, $, E, sleep, key, until, errs, blobs, docBlob} = moTrang({geoman: true});
  await until(() => E("MAN") && Object.keys(E("ST.diem")).length === 4, 8000, "manifest");
  ok(E("VERSION").localeCompare("3.31", undefined, {numeric: true}) >= 0, "bản " + E("VERSION"));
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
  S2OC.tim = async o => { const [a, b] = o.datetime.split("/").map(s => s.slice(0, 10)), out = [];     // bản 3.26: lọc đúng khoảng ngày
    Object.keys(GEN.ngay).forEach(y => GEN.ngay[y].forEach((d, di) => { if (d >= a && d <= b) { const sc = {id: y + "_" + di, ngay: d, di, epsg: 32648, s: 1e-4, o: 0, ng: "s2", may: 10, f: {}}; GEN.canh[sc.id] = sc; out.push(sc); } }));
    return out; };

  S2OC.url = (sc, b) => "fake://" + sc.id + "/" + b; S2OC.chuanBi = async () => {};
  S2OC.layMau = async (u, G) => { const m = /^fake:\\/\\/([^/]+)\\/(\\w+)$/.exec(u), sc = GEN.canh[m[1]], b = m[2], n = G.X.length, o = new Float32Array(n);
    if (GEN.x0 == null) { let a = Infinity, z = -Infinity; for (let k = 0; k < n; k++) { a = Math.min(a, G.X[k]); z = Math.max(z, G.X[k]); } GEN.x0 = a; GEN.x1 = z; GEN.vi = Array.from(G.X, X => GEN.vung(X)); }
    const t = HQC.namTP(sc.ngay);
    for (let k = 0; k < n; k++) { const X = G.X[k], Y = G.Y[k];
      if (b === "SCL") o[k] = GEN.may(X, Y, sc.di) ? 9 : GEN.vung(X) === "nuoc" ? 6 : 4;
      else { const v = GEN.ndvi(X, Y, t), b8 = 3000; o[k] = b === "B8" ? b8 : b === "B4" ? b8 * (1 - v) / (1 + v) : 1000; } }
    return o; };
  GEN.doc = 0; { const _lm = S2OC.layMau; S2OC.layMau = async (u, G) => { GEN.doc++; return _lm(u, G); }; }
  0`);
  $("bHQ").click(); await until(() => !$("hqP").hidden && $("hqVung").options.length > 2, 4000, "mở bảng hồi quy");
  const dat = (id, v) => { $(id).value = String(v); $(id).dispatchEvent(new w.Event("change")); };
  dat("hqVung", "tinh"); dat("hqLuoi", "300"); dat("hqA", 2019); dat("hqB", 2021);
  $("hqChay").click(); await until(() => /xong/.test($("hqTT").textContent) || /lỗi/.test($("hqTT").textContent), 60000, "tính hồi quy");
  ok(/xong: 3 năm, 3 kỳ · 36 cảnh dùng được/.test($("hqTT").textContent), "trạng thái: " + $("hqTT").textContent);

  dat("hqKy", "2019-2020"); E(`hqTab("vbd")`); await sleep(400);
  await until(() => E(`!!hqVbdDS(HQ.kq, hqKyDang()).ds[0].tg`), 5000, "thời điểm vùng 1");
  const tin = () => [...$("msgs").children].map(d => d.textContent).slice(-1)[0] || "";
  E(`window.WBMOI = "2021-06-09"; timCha = async (rel, c) => { const q = REL.find(x => String(x[1]) === String(rel)); return {r: q && q[0] >= WBMOI ? 48376 : 5205, o: oCha(c, 0), k: 0}; };
     xbAnh = async () => { const c = document.createElement("canvas"); c.width = c.height = 256; return c; }; 0`);
  const chon = (id, v) => { $(id).value = v; $(id).dispatchEvent(new w.Event("change")); };

  // ---------- 1. Bằng chứng ảnh: hàng thay đổi cổ điển mặc định
  const cb = $("hqVbd").querySelector('[data-bc="1"]'); cb.checked = true; cb.dispatchEvent(new w.Event("change")); await sleep(20);
  $("hqVbd").querySelector("[data-vbdbc]").click(); await sleep(50);
  ok(!!$("bcaCdHang") && $("bcaCdHang").checked && $("dlgBCA").querySelectorAll("[data-bcacd]").length === 7 && $("dlgBCA").querySelector('[data-bcacd="hieu"]').checked && $("bcaCdNg").value === "ki",
     "hộp thoại có mục «Thay đổi cổ điển»: bật sẵn, 7 phép, mặc định hiệu, ngưỡng Kittler – Illingworth");
  await until(() => E("!!BCA.S && !BCA.chay && !!BCA.R"), 30000, "xem trước");
  // đáp án theo cảnh giả lập: điểm ảnh thật sự đổi = NDVI trước > 0.7 và sau < 0.45 (phần đất tụt bậc)
  const DA = E(`(() => { const S = BCA.S, a = cdcMang(S.Ms[0], S.ng, "NDVI"), b = cdcMang(S.Ms[1], S.ng, "NDVI"); let t = 0, nt = 0, g = 0, ng = 0;
    for (let i = 0; i < a.length; i++) { if (a[i] !== a[i] || b[i] !== b[i]) continue; const d = a[i] > 0.7 && b[i] < 0.45 ? 1 : 0; if (S.mat[i]) { nt++; t += d; } else { ng++; g += d; } } return {trong: t / nt, ngoai: g / ng}; })()`);
  const H1 = E(`(() => { const S = BCA.S, c = S.__cdHang; return {n: c.length, phep: c[0] && c[0].phep, trong: c[0] && c[0].trong, ngoai: c[0] && c[0].ngoai, bien: c[0] && c[0].bien, h: BCA.R.cv.height, cot: BCA.R.hang.cd_hieu_trong_vung_pt}; })()`);
  ok(H1.n === 1 && H1.phep === "hieu" && H1.bien === "NDVI" && Math.abs(H1.trong - DA.trong) < 0.05 && Math.abs(H1.ngoai - DA.ngoai) < 0.05 && H1.cot > 90,
     `hàng hiệu NDVI: điểm ảnh thay đổi trong vùng ${(100 * H1.trong).toFixed(1)} %, ngoài vùng ${(100 * H1.ngoai).toFixed(1)} % (đáp án ${(100 * DA.trong).toFixed(1)} % / ${(100 * DA.ngoai).toFixed(1)} %: phần đất quanh vùng cũng tụt bậc)`);
  const doc0 = E("GEN.doc"), tick = (p, v) => { const c = $("dlgBCA").querySelector(`[data-bcacd="${p}"]`); c.checked = v; c.dispatchEvent(new w.Event("change")); };
  tick("cva", true); tick("logTiSo", true); chon("bcaCdBien", "B4"); await sleep(60);
  const H2 = E(`(() => { const S = BCA.S, c = S.__cdHang; return {ds: c.map(q => q.phep).join(), lt: c.find(q => q.phep === "logTiSo"), cv: c.find(q => q.phep === "cva"), h: BCA.R.cv.height, R: BCA.R.hang}; })()`);
  ok(H2.ds === "hieu,logTiSo,cva" && H2.h > H1.h && E("GEN.doc") === doc0, `thêm CVA và log tỉ số, biến B4: ${H2.ds}; hình cao ${H1.h} → ${H2.h} px; không đọc thêm ảnh`);
  ok(H2.lt.bien === "B4" && Math.abs(H2.lt.trong - DA.trong) < 0.05 && Math.abs(H2.lt.ngoai - DA.ngoai) < 0.05 && Math.abs(H2.cv.trong - DA.trong) < 0.1 && Math.abs(H2.cv.ngoai - DA.ngoai) < 0.1 && /băng/.test(H2.cv.bien), `log tỉ số B4: trong ${(100 * H2.lt.trong).toFixed(1)} % / ngoài ${(100 * H2.lt.ngoai).toFixed(1)} %; CVA (${H2.cv.bien}): trong ${(100 * H2.cv.trong).toFixed(1)} % / ngoài ${(100 * H2.cv.ngoai).toFixed(1)} %`);
  ok(H2.R.cd_logTiSo_trong_vung_pt > 90 && H2.R.cd_hieu_trong_vung_pt > 90 && Math.abs(H2.R.cd_cva_ngoai_vung_pt - 100 * DA.ngoai) < 10 && H2.R.cd_tiSo_trong_vung_pt === undefined && H2.R.cd_bien === "B4", "dòng CSV có cột tỉ lệ của đúng các phép đang chọn");
  $("bcaCdHang").checked = false; $("bcaCdHang").dispatchEvent(new w.Event("change")); await sleep(40);
  ok(E("BCA.S.__cdHang.length") === 0 && E("BCA.R.cv.height") < H1.h, "tắt «thêm hàng»: hình trở về như bản 3.26");
  $("bcaCdHang").checked = true; $("bcaCdHang").dispatchEvent(new w.Event("change")); await sleep(40);
  ok(E("BCA.o.cdPhep.join()") === "hieu,logTiSo,cva" && E("ls('laymau_hp_bca_v1').cdPhep.length") === 3, "lựa chọn được nhớ");
  $("bcaTif").checked = false; $("bcaTif").dispatchEvent(new w.Event("change"));
  let nb = blobs.length; $("bcaXuat").click(); await until(() => blobs.length > nb, 20000, "PNG");
  ok(blobs[blobs.length - 1].type === "image/png", "xuất một vùng có hàng thay đổi: PNG");
  $("bcaDong").click(); await sleep(20);

  // ---------- 2. công cụ riêng
  ok(!!$("bCDC") && /Thay đổi cổ điển/.test($("bCDC").textContent) && $("bCDC").previousElementSibling && $("bCDC").previousElementSibling.id === "bCD", "nút «Thay đổi cổ điển» cạnh nút «Thay đổi»");
  $("bCDC").click(); await sleep(50);
  ok(!$("cdcP").hidden && !!$("cdcLayB") && !!$("cdcPhep") && $("cdcPhep").options.length === 7 && /chưa có ảnh/.test($("cdcP").textContent), "bảng mở: chưa có ảnh, 7 phép");
  if ([...$("cdcVung").options].some(o => o.value === "tinh")) chon("cdcVung", "tinh");
  chon("cdcLuoiO", "300"); chon("cdcNg", "s2"); chon("cdcMoc", "ngay"); await sleep(30);
  ok(!$("cdcNgay").hidden && $("cdcNam").hidden, "mốc hai ngày: hiện ô ngày");
  $("cdcD1").value = "2020-05-15"; $("cdcD2").value = "2020-06-15"; $("cdcCua").value = "5"; $("cdcCua").dispatchEvent(new w.Event("change")); await sleep(20);
  chon("cdcPhep", "hieu"); chon("cdcBien", "NDVI"); chon("cdcCach", "ki"); await sleep(20);
  const docA = E("GEN.doc"); $("cdcLayB").click(); await until(() => E("!!CDU.kq && !CDU.chay") || /lỗi/.test($("cdcTT").textContent), 60000, "lấy ảnh");
  const docB = E("GEN.doc");
  E(`window.VUNG = () => { const D = CDU.du, a = cdcMang(D.M[0], D.ng, "NDVI"), b = cdcMang(D.M[1], D.ng, "NDVI"); return Array.from(a, (x, i) => (x !== x || b[i] !== b[i] ? -1 : x > 0.7 ? 0 : x < 0.2 ? 1 : 2)); }; 0`);
  const K1 = E(`(() => { const R = CDU.kq, D = CDU.du, g = D.g, V = VUNG(); let tr = 0, nT = 0, ng = 0, nN = 0;
    for (let q = 0; q < V.length; q++) { const c = R.L[q]; if (c === 255 || V[q] < 0) continue; if (V[q] === 0) { nT++; if (c === 1) tr++; } else { nN++; if (c) ng++; } }
    return {n0: D.M[0].ngay, n1: D.M[1].ngay, w: g.w, h: g.h, tr: tr / nT, ng: ng / nN, lo: R.th.lo, hi: R.th.hi, ids: R.ids.join(), m: R.mang.length, txt: document.getElementById("cdcKQ").textContent}; })()`);
  ok(K1.n0 === "2020-05-15" && K1.n1 === "2020-06-15" && docB > docA, `đọc hai cảnh ${K1.n0} và ${K1.n1}; lưới ${K1.w} × ${K1.h}`);
  ok(K1.ids === "NDVI" && K1.tr > 0.85 && K1.ng < 0.05 && K1.lo < 0, `hiệu NDVI + Kittler – Illingworth: phần đất (NDVI 0.8 → 0.3) giảm ${(100 * K1.tr).toFixed(1)} %, phần còn lại thay đổi ${(100 * K1.ng).toFixed(1)} %; ngưỡng ${K1.lo.toFixed(3)} / ${K1.hi.toFixed(3)}`);
  ok(/Mảng thay đổi/.test(K1.txt) && !!$("cdcKQ").querySelector("svg rect") && !!$("cdcKQ").querySelector("[data-cdcm]") && E("!!CDU.lop"), `bảng kết quả, biểu đồ tần suất, ${K1.m} mảng, lớp bản đồ`);
  chon("cdcPhep", "cva"); await sleep(60);
  const K2 = E(`(() => { const R = CDU.kq; return {phia: R.phia, kieu: R.kieu, ids: R.ids.join(), m: R.mang.length, c: [...R.dem.tat].map((n, i) => n && i > 0 && i < 255 ? i : 0).filter(Boolean)}; })()`);
  ok(K2.phia === "tren" && K2.kieu === "cung" && K2.ids === "NDVI,NDBI" && E("GEN.doc") === docB && !!$("cdcDs"), `CVA trên (NDVI, NDBI): một phía, có hướng; mã: ${K2.c.join(", ")}; không đọc lại ảnh`);
  chon("cdcPhep", "pca"); await sleep(60);
  const K3 = E(`(() => { const P = CDU.kq.phu.pca; return {chon: P.chon, sc: P.sc[P.chon], n: P.W.length}; })()`);
  ok(K3.n === 4 && K3.sc >= 0.6 && /PC/.test($("cdcKQ").textContent), `PCA: chọn PC${K3.chon + 1} (tương phản ${K3.sc.toFixed(2)}), bảng hệ số`);
  chon("cdcPhep", "hoiQuy"); await sleep(60);
  ok(/Hồi quy ảnh: sau =/.test($("cdcKQ").textContent) && E("CDU.kq.phu.hoiQuy.r2") > 0, "hồi quy ảnh: dòng hệ số α, β, R²");
  chon("cdcPhep", "tiSo"); await sleep(60); chon("cdcBien", "NDVI"); await sleep(60);
  ok(!!$("cdcKQ").querySelector(".cdc-canh") || E("CDU.kq.dem.tong.n") > 0, "tỉ số trên NDVI (có giá trị âm ở phần nước): cảnh báo khi nhiều điểm ảnh không tính được");
  chon("cdcBien", "B4"); await sleep(60);
  const K4 = E(`(() => { const R = CDU.kq, V = VUNG(); let t = 0, n = 0; for (let q = 0; q < V.length; q++) if (V[q] === 0 && R.L[q] !== 255) { n++; if (R.L[q] === 2) t++; } return {t: t / n, tam: R.th.tam}; })()`);
  ok(K4.t > 0.85 && Math.abs(K4.tam - 1) < 0.15, `tỉ số B4: phần đất là tăng (${(100 * K4.t).toFixed(1)} %), tâm ≈ 1 (${K4.tam.toFixed(3)})`);
  chon("cdcPhep", "hieu"); chon("cdcBien", "NDVI"); chon("cdcMinHa", "5"); await sleep(60);
  const m5 = E("CDU.kq.mang.length"), haMin = E("Math.min(...CDU.kq.mang.map(d => d.n * CDU.kq.pxHa))");
  ok(m5 >= 1 && haMin >= 5 - 1e-6, `diện tích tối thiểu 5 ha: còn ${m5} mảng, nhỏ nhất ${haMin.toFixed(2)} ha`);
  chon("cdcMinHa", "0.05"); chon("cdcHien", "bien"); await sleep(40); ok(E("!!CDU.lop"), "hiện biến thay đổi trên bản đồ");
  chon("cdcHien", "truoc"); await sleep(40); ok(E("!!CDU.lop"), "hiện ảnh trước");
  chon("cdcHien", "lop"); await sleep(40);
  // xuất
  nb = blobs.length; $("cdcKQ").querySelector('[data-cdcx="geo"]').click(); await until(() => blobs.length > nb, 5000, "GeoJSON");
  const gj = JSON.parse(await docBlob(blobs[blobs.length - 1]));
  ok(gj.features.length > 0 && gj.features[0].properties.lop === "giảm" && gj.features[0].properties.dien_tich_ha > 0 && gj.features[0].geometry.type === "Polygon", `GeoJSON: ${gj.features.length} đa giác, lớp «${gj.features[0].properties.lop}»`);
  nb = blobs.length; $("cdcKQ").querySelector('[data-cdcx="csv"]').click(); await until(() => blobs.length > nb, 5000, "CSV");
  const cs = (await docBlob(blobs[blobs.length - 1])).replace(/^\ufeff/, "").split(/\r?\n/);
  ok(/^id,lop,ma,dien_tich_ha,tb_bien,tam_vi_do,tam_kinh_do,phep,bien/.test(cs[0]) && cs.length > 1, "CSV mảng: " + cs[0]);
  nb = blobs.length; $("cdcKQ").querySelector('[data-cdcx="tifl"]').click(); await until(() => blobs.length > nb, 5000, "GeoTIFF lớp");
  ok(blobs[nb].type === "image/tiff", "GeoTIFF lớp");
  nb = blobs.length; $("cdcKQ").querySelector('[data-cdcx="tifv"]').click(); await until(() => blobs.length > nb, 5000, "GeoTIFF biến");
  ok(blobs[nb].type === "image/tiff", "GeoTIFF biến");
  // hai năm
  chon("cdcMoc", "nam"); await sleep(30); chon("cdcY1", "2019"); chon("cdcY2", "2020"); await sleep(30);
  ok(/bấm «Lấy ảnh» để đọc lại/.test($("cdcTT").textContent), "đổi mốc: nhắc đọc lại ảnh");
  $("cdcLayB").click(); await sleep(50); await until(() => E("!CDU.chay && !!CDU.kq && CDU.du.moc === 'nam'"), 60000, "hai năm");
  $("cdcTamLT").checked = true; $("cdcTamLT").dispatchEvent(new w.Event("change")); await sleep(60);
  const K5 = E(`(() => { const R = CDU.kq, D = CDU.du, V = VUNG(), f = [0, 0, 0], n = [0, 0, 0];
    for (let q = 0; q < V.length; q++) { const c = R.L[q], k = V[q]; if (c === 255 || k < 0) continue; n[k]++; if (c === 1) f[k]++; }
    return {l: D.M.map(M => M.loai + M.nam).join(), f: f.map((x, k) => x / n[k])}; })()`);
  ok(K5.l === "nam2019,nam2020" && E("CDU.kq.th.tam") === 0 && K5.f[0] > 0.8 && K5.f[1] > 0.8 && K5.f[2] < 0.05, `hai năm 2019 → 2020 (ảnh tổng hợp): giảm NDVI ở phần đất ${(100 * K5.f[0]).toFixed(0)} %, phần nước ${(100 * K5.f[1]).toFixed(0)} %, phần cây xanh ${(100 * K5.f[2]).toFixed(1)} %`);
  // chuẩn hoá bức xạ
  $("cdcChuanHoa").checked = true; $("cdcChuanHoa").dispatchEvent(new w.Event("change")); await sleep(60);
  ok(/Chuẩn hoá bức xạ: .* điểm ảnh giả bất biến/.test($("cdcKQ").textContent), "chuẩn hoá bức xạ tương đối: dòng hệ số");
  $("cdcChuanHoa").checked = false; $("cdcChuanHoa").dispatchEvent(new w.Event("change")); await sleep(40);
  // tiếng Nga
  E(`setLang("ru")`); await sleep(100);
  ok(/Классическое обнаружение изменений/.test($("cdcP").textContent) && /Классические изменения/.test($("bCDC").textContent) && /Разность снимков/.test($("cdcPhep").textContent), "tiếng Nga: bảng và nút");
  E(`setLang("vi")`); await sleep(50);
  $("cdcDong").click(); await sleep(20); ok($("cdcP").hidden && !E("CDU.lop"), "đóng bảng: gỡ lớp bản đồ");
  ok(errs.length === 0, loiJS(errs));
  xong();
})();
