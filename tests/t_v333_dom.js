// Bản 3.33: vùng đệm quanh phạm vi «Giám sát toàn diện». Dữ liệu giả có đáp án: vùng chọn là hình vuông 0,02° (lat 44,3);
// trong vùng chọn NDVI tăng đều, có một ao cố định; ở vành đệm NDVI không đổi, dải nước phía tây thu hẹp dần.
// Đáp án: NDVI «chỉ trong vùng chọn», mặt nước «chỉ ở xung quanh» (giảm). Kiểm: biến đổi khoảng cách so với cách tính trực tiếp,
// xem trước (ước lượng, đường viền), mặt nạ (vành ≤ d km, diện tích), ba kết quả dùng chung ảnh nhưng ảnh chỉ số trong nước của kết quả
// toàn bộ không bị xoá ở vành đệm, thẻ vùng, so sánh, CSV, báo cáo, hai nguồn, tắt vùng đệm như cũ, tiếng Nga.
const {ok, xong} = require("./kiemtra"), {moTrang, loiJS} = require("./trang");
const gan = (a, b, t) => a != null && b != null && Math.abs(a - b) <= t;
(async () => {
  const {w, $, E, sleep, until, errs} = moTrang({geoman: true});
  await until(() => E("MAN") && Object.keys(E("ST.diem")).length === 4, 8000, "manifest");
  ok(E("VERSION").localeCompare("3.33", undefined, {numeric: true}) >= 0, "bản " + E("VERSION"));
  const dat = (id, v) => { $(id).value = String(v); $(id).dispatchEvent(new w.Event("change", {bubbles: true})); };

  // ---------- 0. biến đổi khoảng cách Euclid
  const EDT = E(`(() => { const w = 37, h = 29, m = new Uint8Array(w * h); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < w * h; i++) if (r() < 0.03) m[i] = 1; const D = gsEDT(m, w, h); let sai = 0;
    for (let i = 0; i < w * h; i++) { let b = Infinity; const x = i % w, y = (i / w) | 0; for (let j = 0; j < w * h; j++) if (m[j]) b = Math.min(b, Math.hypot(x - j % w, y - ((j / w) | 0))); sai = Math.max(sai, Math.abs(b - D[i])); }
    return sai; })()`);
  ok(EDT < 1e-9, "biến đổi khoảng cách khớp cách tính trực tiếp (sai lớn nhất " + EDT + ")");

  E("VN.o.datTen = false; map.setView([44.3, 47.2], 12, {animate: false})");
  const G1 = E(`(() => { const c = map.getCenter(), d = 0.01; window.TAM = [c.lng, c.lat]; const g = vnTao([[[[c.lng - d, c.lat - d], [c.lng + d, c.lat - d], [c.lng + d, c.lat + d], [c.lng - d, c.lat + d], [c.lng - d, c.lat - d]]]], "hcn", "Vùng thử"); return {id: g.id}; })()`);
  E(`(() => { const G = window.GEN = {goi: 0};
    G.dLon = 1000 / (111320 * Math.cos(TAM[1] * Math.PI / 180));
    G.fw = y => 0.8 - 0.07 * (y - 2016);                                     // phần dải nước phía tây ở vành đệm: thu hẹp đều
    G.loai = (lon, lat) => { const x = lon - TAM[0], y = lat - TAM[1], loi = Math.abs(x) <= 0.01 && Math.abs(y) <= 0.01; return {loi, ao: loi && y > 0.004 && x < -0.004, tay: x < -0.01 && Math.abs(y) <= 0.01}; };
    gsDocKy = async (P, X) => { const N = X.N, g = X.g, D = 2, nb = X.bang.length, B = Array.from({length: nb}, () => new Float32Array(D * N).fill(NaN)); G.goi++; const t = P.y - 2016;
      for (let i = 0; i < N; i++) { if (X.vung && !X.vung[i]) continue; const ll = CORE.pixToLL(g, (i % g.w) + 0.5, ((i / g.w) | 0) + 0.5), q = G.loai(ll[0], ll[1]);
        const nuoc = q.ao || (q.tay && (TAM[0] - 0.01 - ll[0]) / G.dLon > 1 - G.fw(P.y));
        for (let d = 0; d < D; d++) for (let k = 0; k < nb; k++) { const b = X.bang[k];
          B[k][d * N + i] = nuoc ? {B2: 0.06, B3: 0.08, B4: 0.05, B5: 0.04, B6: 0.03, B7: 0.03, B8: 0.02, B8A: 0.02, B11: 0.02, B12: 0.01}[b]
            : {B2: 0.05, B3: 0.06, B4: 0.05, B5: 0.1, B6: 0.2, B7: 0.25, B8: 0.3 + (q.loi ? 0.03 * t : 0) + 0.002 * d, B8A: 0.3, B11: 0.25, B12: 0.18}[b]; } }
      await new Promise(r => setTimeout(r, 0));
      return {B, D, st: {tim: 2, doc: 2, dung: 2, ds: [{id: P.k + "a", ngay: P.y + "-03-01", may: 5}, {id: P.k + "b", ngay: P.y + "-09-01", may: 5}]}}; };
  })(); 0`);
  E(`Object.assign(GS.o, {vung: "gop:${G1.id}", nguon: "s2", dsNg: [], A: 2016, B: 2023, buoc: "nam", t1: 1, t2: 12, may: 50, toiDa: 24, luoi: 150, gop: ["tv"], cach: "cs", cs: ["NDVI", "MNDWI", "NDTI"], them: [], tinh: [], phu: 70, dem: 0}); gsLuu()`);
  await E("gsMo(true)"); await sleep(50);

  // ---------- 1. ô vùng đệm, xem trước
  ok(!!$("gsDem") && /Vùng đệm/.test($("gsP").textContent) && $("gsDem").closest(".vg-o") === $("gsVung").closest(".vg-o"), "ô «Vùng đệm» cạnh «Phạm vi»");
  const g0 = E("(() => { const U = gsUoc(GS.o); return {w: U.g.w, h: U.g.h, bb: U.g.bb}; })()");
  ok(!/vùng đệm/.test($("gsUoc").textContent) && !E("GS.demLop"), "vùng đệm 0: không có xem trước");
  dat("gsDem", 1); await sleep(30);
  const XT = E("(() => { const U = gsUoc(GS.o), X = GS.demXT; return {w: U.g.w, h: U.g.h, bb: U.g.bb, dem: GS.o.dem, haL: X.haLoi, haV: X.haVanh, lop: GS.demLop ? GS.demLop.getLayers().length : 0, ngoai: !!X.mpNgoai}; })()");
  const haL0 = 0.02 * 111320 * 0.02 * 111320 * Math.cos(44.3 * Math.PI / 180) / 1e4, ch = 2 * (0.02 * 111320 + 0.02 * 111320 * Math.cos(44.3 * Math.PI / 180)) / 1000, haV0 = (ch * 1 + Math.PI) * 100;
  ok(XT.dem === 1 && XT.bb[0] < g0.bb[0] - 1000 && XT.bb[2] > g0.bb[2] + 1000 && XT.lop === 2 && XT.ngoai, `xem trước: khung mở rộng, lưới ${g0.w}×${g0.h} → ${XT.w}×${XT.h}, hai đường viền trên bản đồ`);
  ok(gan(XT.haL, haL0, 0.06 * haL0) && gan(XT.haV, haV0, 0.08 * haV0) && /vùng đệm 1 km: vùng chọn .* vành đệm .*phân tích thêm riêng từng phần/.test($("gsUoc").textContent),
    `diện tích: vùng chọn ${XT.haL.toFixed(0)} ha (≈ ${haL0.toFixed(0)}), vành đệm ${XT.haV.toFixed(0)} ha (≈ ${haV0.toFixed(0)}); ước lượng: ${$("gsUoc").textContent.split(" · ").pop()}`);
  ok(JSON.parse(w.localStorage.getItem("laymau_hp_gs_v1")).dem === 1, "nhớ bề rộng vùng đệm");

  // ---------- 2. chạy
  $("gsChay").click(); await until(() => /^xong|lỗi/.test($("gsTT").textContent), 240000, "giám sát có vùng đệm");
  ok(/^xong: 7 kỳ/.test($("gsTT").textContent), "trạng thái: " + $("gsTT").textContent);
  const M = E(`(() => { const K = GS.kq, B = K.bien, g = K.g, d = K.dem; let nV = 0, xa = 0, chong = 0, ngoai = 0;
    for (let i = 0; i < K.N; i++) { if (K.vung[i]) nV++; if (d.loi[i] && d.vanh[i]) chong++; if (K.vung[i] !== (d.loi[i] | d.vanh[i])) ngoai++;
      if (d.vanh[i]) { const p = CORE.pixToLL(g, (i % g.w) + 0.5, ((i / g.w) | 0) + 0.5), dx = Math.max(0, Math.abs(p[0] - TAM[0]) - 0.01) * 111320 * Math.cos(p[1] * Math.PI / 180), dy = Math.max(0, Math.abs(p[1] - TAM[1]) - 0.01) * 111320; xa = Math.max(xa, Math.hypot(dx, dy)); } }
    return {ca: K === B.ca, ten: K.ten, tenL: B.loi.ten, tenD: B.dem.ten, nV, nCa: K.nV, nL: B.loi.nV, nD: B.dem.nV, chong, ngoai, xa, gr: d.gr, haCa: K.haVung, haL: B.loi.haVung, haD: B.dem.haVung,
      chung: B.loi.anh === K.anh && B.dem.ky === K.ky, goi: GEN.goi, kqs: GS.kqs.length, xem: GS.dem.xem}; })()`);
  ok(M.ca && M.nV === M.nCa && M.nCa === M.nL + M.nD && M.chong === 0 && M.ngoai === 0, `mặt nạ toàn bộ = vùng chọn ∪ vành đệm (${M.nL} + ${M.nD} ô), không chồng nhau`);
  ok(M.xa <= 1000 + 0.75 * M.gr && gan(M.haCa, M.haL + M.haD, 0.01) && gan(M.haL, haL0, 0.06 * haL0), `ô xa nhất của vành đệm cách vùng chọn ${M.xa.toFixed(0)} m (≤ 1 km + nửa ô ${(M.gr / 2).toFixed(0)} m)`);
  ok(M.chung && M.goi === 7 && M.ten === "Vùng thử + vùng đệm 1 km" && M.tenL === "Vùng thử" && M.tenD === "vành đệm 1 km quanh Vùng thử" && M.xem === "ca",
    `ba kết quả dùng chung ảnh đã đọc (đọc ${M.goi} kỳ một lần): «${M.ten}», «${M.tenL}», «${M.tenD}»; mặc định xem toàn bộ`);
  // ảnh chỉ số trong nước (NDTI) của kết quả toàn bộ còn giá trị ở dải nước vành đệm (lần phân tích riêng vùng chọn không được xoá)
  const NT = E(`(() => { const K = GS.kq, a = K.anh.NDTI.tv[0], d = K.dem; let co = 0, nuocVanh = 0; const m = K.nuoc.M[0]; for (let i = 0; i < K.N; i++) if (d.vanh[i] && m[i] === 1) { nuocVanh++; if (a[i] === a[i]) co++; } return {co, nuocVanh}; })()`);
  ok(NT.nuocVanh > 50 && NT.co === NT.nuocVanh, `NDTI (chỉ tính trong nước) còn đủ ở ${NT.co}/${NT.nuocVanh} ô nước của vành đệm sau ba lần phân tích`);

  // ---------- 3. so sánh vùng chọn – vành đệm
  ok(!$("gsDemW").hidden && $("gsDemTab").querySelectorAll("button").length === 3 && /Toàn bộ: vùng chọn \+ đệm 1 km/.test($("gsDemTab").textContent), "thẻ vùng: toàn bộ, vùng chọn, vành đệm");
  const S = E(`(() => { const so = gsDemSoI(0), f = k => so.muc.find(m => m.key === k); return {nuoc: f("nuoc").loai, nH: f("nuoc").b.huong, nA: f("nuoc").a.muc, ndvi: f("NDVI").loai, vH: f("NDVI").a.huong, vB: f("NDVI").b.muc, n: so.muc.length, dau: so.muc[0].key}; })()`);
  ok(S.ndvi === "cuc_bo" && S.vH === 1 && S.vB === "on_dinh", "NDVI: tăng trong vùng chọn, vành đệm ổn định → «chỉ trong vùng chọn»");
  ok(S.nuoc === "xung_quanh" && S.nH === -1 && S.nA === "on_dinh" && S.dau === "nuoc", "mặt nước: giảm ở vành đệm, ao trong vùng chọn không đổi → «chỉ ở xung quanh»");
  const so = $("gsDemSo").textContent;
  ok(/Vùng chọn \(.*\) so với vành đệm 1 km xung quanh/.test(so) && /NDVI.*: tăng trong vùng chọn, vành đệm ổn định/.test(so) && /Diện tích mặt nước: giảm ở vành đệm, vùng chọn ổn định/.test(so) && /Tỉ lệ mặt nước cuối kỳ/.test(so)
    && $("gsDemSo").querySelectorAll("svg[data-ten]").length >= 2 && /chỉ vùng chọn/.test($("gsDemSoW").querySelector("summary").textContent), "khung so sánh: tóm tắt, thẻ từng mục, bảng, đồ thị hai đường");
  ok(E("[0,1,-1].flatMap(x => [0,1,-1].map(y => gsDemLoai({muc: x ? 'ro' : 'on_dinh', huong: x}, {muc: y ? 'ro' : 'on_dinh', huong: y}))).join()") === "on_dinh,xung_quanh,xung_quanh,cuc_bo,chung,nguoc,cuc_bo,nguoc,chung"
    && E("gsDemLoai({muc: 'thieu', huong: 0}, {muc: 'ro', huong: 1})") === "thieu", "bảng phân loại hướng thay đổi hai khu vực");

  // ---------- 4. chuyển vùng
  const nd0 = $("gsND").textContent, bang0 = $("gsBang").textContent;
  $("gsDemTab").querySelector('[data-gdem="loi"]').click(); await sleep(150);
  const V1 = E(`({kq: GS.kq === GS.dem.bo.loi[0], kqs: GS.kqs[0] === GS.kq, xem: GS.dem.xem, on: document.querySelector('#gsDemTab [data-gdem="loi"]').classList.contains("on"), mp: GS.kq.mp === GS.kq.dem.mpLoi})`);
  ok(V1.kq && V1.kqs && V1.xem === "loi" && V1.on && V1.mp && $("gsND").textContent !== nd0 && $("gsBang").textContent !== bang0, "thẻ «Vùng chọn»: kết quả, nhận định, bảng đổi theo vùng chọn");
  ok(E("!!GS.demLop && GS.demLop.getLayers().length === 2"), "đường viền vẫn trên bản đồ");
  $("gsDemTab").querySelector('[data-gdem="dem"]').click(); await sleep(150);
  ok(E("GS.kq === GS.dem.bo.dem[0] && /vành đệm/.test(GS.kq.ten)") && E("gsMucDo(GS.kq, GS.kq.tk.NDVI).huong") === 0, "thẻ «Vành đệm»: NDVI không có xu thế");
  $("gsDemTab").querySelector('[data-gdem="ca"]').click(); await sleep(150);
  ok(E("GS.kq === GS.dem.bo.ca[0] && GS.dem.xem === 'ca'"), "về «Toàn bộ»");

  // ---------- 5. CSV, báo cáo
  E(`window.TAI = []; { const d0 = download; download = function (ten, du, kieu) { TAI.push({ten, du}); return d0.apply(this, arguments); }; }`);
  $("gsDemCSV").click(); await sleep(20);
  const csv = E("TAI[TAI.length - 1]"), dong = String(csv.du).replace(/^\uFEFF/, "").split(/\r?\n/), hd = dong[0].split(",");
  ok(/vung_dem_1km/.test(csv.ten) && hd[0] === "khu_vuc" && hd.includes("so_sanh_vung") && dong.filter(l => /^vung_chon,chi_so,NDVI,/.test(l)).length === 7 && dong.filter(l => /^vanh_dem,chi_so,NDVI,/.test(l)).length === 7
    && dong.some(l => /^vanh_dem,vung_dem,nuoc,.*xung_quanh/.test(l)), "CSV: cột khu_vuc, chuỗi NDVI từng khu vực, dòng so sánh: " + csv.ten);
  const BC = E(`(() => { const r = bcGsThem(GS.kq, (s, c) => "<figure>" + s + "</figure>"); return r && {t: r.t, n: (r.h.match(/<figure>/g) || []).length, h: r.h.length}; })()`);
  ok(BC && BC.t === "Vùng chọn và vành đệm xung quanh" && BC.n >= 2, "mục «Vùng chọn và vành đệm xung quanh» cho Báo cáo tổng hợp (" + (BC && BC.n) + " hình)");

  // ---------- 6. hai nguồn cùng vùng đệm
  E(`GS.o.dsNg = ["ls"]; gsLuu(); gsChu(); gsHien()`); await sleep(20);
  $("gsChay").click(); await until(() => /^xong|lỗi/.test($("gsTT").textContent), 300000, "hai nguồn có vùng đệm");
  const H2 = E(`({n: GS.kqs.length, bo: ["ca","loi","dem"].map(k => GS.dem.bo[k].length).join(), ng: GS.dem.bo.dem.map(K => K.ng).join(), so: !!GS.so})`);
  ok(/xong/.test($("gsTT").textContent) && H2.n === 2 && H2.bo === "2,2,2" && H2.ng === "s2,ls" && H2.so, "hai nguồn: mỗi nguồn ba kết quả, đối chiếu nguồn");
  {
    E(`document.querySelector('#gsNgTab [data-gng="1"]').click()`); await sleep(150);
    $("gsDemTab").querySelector('[data-gdem="dem"]').click(); await sleep(150);
    const H3 = E(`({kq: GS.kq === GS.dem.bo.dem[1], ng: GS.kq.ng, so: GS.so && GS.so.ng.join(), loi: gsDemSoI(1).muc.find(m => m.key === "NDVI").loai})`);
    ok(H3.kq && H3.ng === "ls" && H3.so === "s2,ls" && H3.loi === "cuc_bo", "thẻ Landsat rồi «Vành đệm»: giữ nguồn, đối chiếu nguồn tính lại cho vành đệm, so sánh vùng của Landsat");
  }

  // ---------- 7. tắt vùng đệm: như cũ
  E(`GS.o.dsNg = []; gsLuu(); gsChu()`); dat("gsDem", 0); await sleep(20);
  ok(E("GS.demXT === null && !!GS.demLop"), "đặt 0: bỏ xem trước, còn đường viền của kết quả đang xem");
  $("gsChay").click(); await until(() => /^xong|lỗi/.test($("gsTT").textContent), 240000, "không vùng đệm");
  const K0 = E(`(() => { const K = GS.kq; let n = 0; for (let i = 0; i < K.N; i++) if (K.vung[i]) n++; return {dem: GS.dem, bien: !!K.bien, n, nL: ${M.nL}, w: K.g.w, ten: K.ten, lop: !!GS.demLop}; })()`);
  ok(K0.dem === null && !K0.bien && K0.ten === "Vùng thử" && K0.w === g0.w && $("gsDemW").hidden && !K0.lop, `không vùng đệm: một kết quả như trước (lưới ${K0.w}), khung so sánh ẩn`);

  // ---------- 8. tiếng Nga
  dat("gsDem", 1); await sleep(10);
  E(`setLang("ru")`); await sleep(150);
  ok(/Буферная зона/.test($("gsP").textContent) && /буферная зона 1 км/.test($("gsUoc").textContent), "tiếng Nga: " + $("gsUoc").textContent.split(" · ").pop());
  E(`setLang("vi")`); await sleep(50);
  ok(errs.length === 0, loiJS(errs));
  xong();
})();
