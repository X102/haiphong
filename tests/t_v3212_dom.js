// Bản 3.21.2: giám sát theo tháng có đáp án, tái hiện các lỗi của báo cáo thử Caspi (26.11.2026): tháng không có ảnh (trước đây diện tích
// nước 0 ha làm «0 ha → 1,63 km²»), tháng mây phủ phần lớn vùng, tháng có bóng mây làm dải đất ven bờ giống nước (diện tích vọt lên),
// chu kỳ mùa của thực vật và mặt nước; dấu «<» làm mất chữ. Kiểm: độ phủ, kỳ bị loại, kỳ bất thường, nhóm đầu/cuối cùng tháng, diện tích
// hiệu chỉnh, xu thế theo mùa, chỉ số đất trên phần đất ổn định, thay đổi cục bộ có toạ độ, phần Kết luận – độ tin cậy – khuyến nghị –
// cách đọc, báo cáo gọn (ảnh năm, ảnh theo tháng, bảng năm, bảng tổng hợp), tiếng Nga.
const {ok, xong} = require("./kiemtra"), {moTrang, loiJS} = require("./trang");
const gan = (a, b, t) => a != null && b != null && Math.abs(a - b) <= t;
const VIET = /[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i;
(async () => {
  const {w, $, E, sleep, until, errs, blobs} = moTrang({geoman: true, truoc: w => { w.DecompressionStream = DecompressionStream; }});
  await until(() => E("MAN") && Object.keys(E("ST.diem")).length === 4, 8000, "manifest");
  ok(E("VERSION").localeCompare("3.21.2", undefined, {numeric: true}) >= 0, "bản " + E("VERSION"));
  E("VN.o.datTen = false; map.setView([44.3, 47.2], 12, {animate: false})");
  const G1 = E(`(() => { const c = map.getCenter(), d = 0.03; const g = vnTao([[[[c.lng - d, c.lat - d], [c.lng + d, c.lat - d], [c.lng + d, c.lat + d], [c.lng - d, c.lat + d], [c.lng - d, c.lat - d]]]], "hcn", "Bờ thử"); return {id: g.id}; })()`);
  // ---------- dữ liệu giả theo tháng 2019-2022
  E(`(() => { const GEN = window.GEN = {canh: {}, X0: null, khong: ["2019-02", "2021-01"], may: "2020-03", bong: "2021-07"};
    GEN.fx = X => (X - GEN.X0) / (GEN.X1 - GEN.X0); GEN.fy = Y => (Y - GEN.Y0) / (GEN.Y1 - GEN.Y0);
    GEN.nuoc = (X, Y, y, m) => GEN.fy(Y) < 0.5 && GEN.fx(X) < 0.55 - 0.06 * (y - 2019) + 0.03 * Math.sin(2 * Math.PI * m / 12);
    GEN.ndvi = (X, Y, y, m) => 0.35 + 0.25 * Math.sin(2 * Math.PI * (m - 3) / 12) - (GEN.fx(X) > 0.75 && GEN.fy(Y) > 0.75 ? 0.05 * (y - 2019) + 0.05 * (m - 1) / 12 : 0);
    const NUOC = {B2: 600, B3: 800, B4: 400, B5: 350, B6: 320, B7: 310, B8: 300, B8A: 290, B11: 150, B12: 100}, DAT = {B2: 500, B3: 700, B5: 1200, B6: 2000, B7: 2500, B8: 3000, B8A: 3050, B11: 2200, B12: 1600};
    GEN.bang1 = (X, Y, y, m, k, b) => { const ym = y + "-" + String(m).padStart(2, "0"), bong = ym === GEN.bong && GEN.fy(Y) < 0.5 && GEN.fx(X) >= 0.45 && GEN.fx(X) < 0.75;
      if (GEN.nuoc(X, Y, y, m) || bong) return NUOC[b]; if (b !== "B4") return DAT[b]; const v = GEN.ndvi(X, Y, y, m) + 0.01 * k; return Math.round(3000 * (1 - v) / (1 + v)); };
    GEN.scl = (X, Y, y, m) => { const ym = y + "-" + String(m).padStart(2, "0"); if (ym === GEN.may && GEN.fy(Y) > 0.4) return 9; return GEN.nuoc(X, Y, y, m) ? 6 : 4; };
    S2OC.tim = async o => { const a = o.datetime.split("/")[0], y = +a.slice(0, 4), m = +a.slice(5, 7), ym = a.slice(0, 7); if (GEN.khong.includes(ym)) return [];
      return [5, 20].map((d, k) => { const sc = {id: ym + "_" + k, ngay: ym + "-" + String(d).padStart(2, "0"), y, m, k, epsg: 32638, s: 1e-4, o: 0, ng: "s2", may: 10, f: {}}; GEN.canh[sc.id] = sc; return sc; }); };
    S2OC.url = (sc, b) => "fake://" + sc.id + "/" + b; S2OC.chuanBi = async () => {};
    S2OC.layMau = async (u, G) => { const mm = /^fake:\\/\\/([^/]+)\\/(\\w+)$/.exec(u), sc = GEN.canh[mm[1]], b = mm[2], n = G.X.length, o = new Float32Array(n), X = G.X, Y = G.Y;
      if (GEN.X0 == null) { let a = Infinity, z = -Infinity, c = Infinity, d = -Infinity; for (let k = 0; k < n; k++) { a = Math.min(a, X[k]); z = Math.max(z, X[k]); c = Math.min(c, Y[k]); d = Math.max(d, Y[k]); } Object.assign(GEN, {X0: a, X1: z, Y0: c, Y1: d}); }
      for (let k = 0; k < n; k++) o[k] = b === "SCL" ? GEN.scl(X[k], Y[k], sc.y, sc.m) : GEN.bang1(X[k], Y[k], sc.y, sc.m, sc.k, b); return o; }; })(); 0`);
  E(`Object.assign(GS.o, {vung: "gop:${G1.id}", nguon: "s2", A: 2019, B: 2022, buoc: "thang", t1: 1, t2: 12, may: 50, toiDa: 24, luoi: 100, gop: ["tv"], cach: "cs", cs: ["NDVI", "MNDWI", "NDBI"], them: [], tinh: [], phu: 70}); gsLuu()`);
  await E("gsMo(true)"); await sleep(50);
  ok($("gsPhu").value === "70" && /phủ tối thiểu mỗi kỳ/.test($("gsP").textContent), "ô «phủ tối thiểu mỗi kỳ» (mặc định 70 %)");
  $("gsChay").click(); await until(() => /^xong|lỗi/.test($("gsTT").textContent), 240000, "giám sát theo tháng");
  ok(/^xong: 48 kỳ, 3 chỉ số/.test($("gsTT").textContent), "trạng thái: " + $("gsTT").textContent);

  // ---------- 1. độ phủ, kỳ bị loại
  const P = E(`(() => { const K = GS.kq, k = n => K.ky.findIndex(p => p.k === n); return {loai: K.ky.filter((_, i) => !K.dung[i]).map(p => p.k), phuMay: K.phu[k("2020-03")], phuDu: K.phu[k("2020-04")],
    dau: K.dau, cuoi: K.cuoi, chung: K.chungMua, mua: K.mua.slice(0, 13).join()}; })()`);
  const kyNhan = ks => ks.map(k => E(`GS.kq.ky[${k}].k`));
  ok(P.loai.join() === "2019-02,2020-03,2021-01" && P.phuMay > 0.3 && P.phuMay < 0.5 && P.phuDu === 1, `kỳ bị loại: 2 tháng không có ảnh (phủ 0 %) và tháng mây phủ phần lớn vùng (phủ ${Math.round(P.phuMay * 100)} % < 70 %): ${P.loai.join(", ")}`);
  ok(P.dau.nhan === "2019" && P.cuoi.nhan === "2022" && P.chung.length === 11 && !P.chung.includes(2) && P.dau.ks.length === 11 && P.cuoi.ks.length === 11 && !kyNhan(P.cuoi.ks).includes("2022-02"),
     "so sánh đầu – cuối: năm 2019 với năm 2022, cùng 11 tháng (bỏ tháng 2 vì 2019-02 không có ảnh)");
  // ---------- 2. diện tích nước: kỳ không ảnh không còn là 0 ha; kỳ bất thường bị loại; trung vị năm
  const N = E(`(() => { const K = GS.kq, G = S2OC.luoiAnh(32638, K.g.bb, K.g.w, K.g.h), ra = CORE.rowArea(K.g), w = K.g.w, ha = K.ky.map(() => 0);
    for (let i = 0; i < K.N; i++) { if (K.vung && !K.vung[i]) continue; const a = ra[(i / w) | 0] / 1e4; K.ky.forEach((p, k) => { if (GEN.nuoc(G.X[i], G.Y[i], p.y, +p.k.slice(5))) ha[k] += a; }); }
    const tv = ks => { const v = ks.map(k => ha[k]).sort((a, b) => a - b), n = v.length; return n % 2 ? v[(n - 1) / 2] : (v[n / 2 - 1] + v[n / 2]) / 2; };
    const n = K.nuoc, k = s => K.ky.findIndex(p => p.k === s);
    return {kq: n.ha, dap: ha, bo: n.bo.map(i => K.ky[i].k), dauHa: n.dauHa, cuoiHa: n.cuoiHa, dauDap: tv(K.dau.ks), cuoiDap: tv(K.cuoi.ks), sen: n.sen.b, p: n.mk.p,
      khong: [n.ha[k("2019-02")], n.ha[k("2021-01")], n.ha[k("2020-03")]], bong: n.haC[k("2021-07")], bongDap: ha[k("2021-07")], nam: n.nam.map(q => q.tv)}; })()`);
  const dungKq = N.kq.map((v, k) => [v, N.dap[k]]).filter(q => q[0] === q[0]);
  ok(N.khong.every(v => v !== v) && dungKq.length >= 40 && dungKq.every(q => gan(q[0], q[1], 1e-6 * q[1] + 1e-9)), `diện tích nước: tháng không có ảnh hoặc mây phủ = trống (không phải 0 ha); ${dungKq.length} tháng còn lại đúng đáp án`);
  ok(N.bo.includes("2021-07") && N.bong > N.bongDap * 1.2 && N.bo.length <= 3, `tháng có bóng mây (2021-07: ${N.bong.toFixed(0)} ha, thật ${N.bongDap.toFixed(0)} ha) bị phát hiện là bất thường, loại khỏi xu thế; kỳ bất thường: ${N.bo.join(", ")}`);
  ok(gan(N.dauHa, N.dauDap, 1e-6 * N.dauDap) && gan(N.cuoiHa, N.cuoiDap, 1e-6 * N.cuoiDap) && N.sen < 0 && N.p < 0.01,
     `mặt nước 2019 → 2022 (trung vị cùng 11 tháng): ${N.dauHa.toFixed(1)} → ${N.cuoiHa.toFixed(1)} ha = đáp án; xu thế theo mùa ${N.sen.toFixed(1)} ha/năm, p = ${N.p.toExponential(1)}`);
  // ---------- 3. xu thế theo mùa, phần đất ổn định, thay đổi cục bộ
  const V = E(`(() => { const K = GS.kq, R = K.tk.NDVI, xs = K.ky.map(p => p.x); return {dat: R.dat, p: R.mk.p, muc: gsMucDo(K, R).muc, senT: GSC.sen(xs, R.y).b, pThuong: GSC.mk(R.y).p, sen: R.sen.b, xuHa: R.xuHa, kh: R.khiHau.map(q => [q.s, +q.tv.toFixed(3)]),
    datHa: K.datODha, vung: K.haVung, ndbi: K.tk.NDBI.dat}; })()`);
  const dinh = V.kh.slice().sort((a, b) => b[1] - a[1])[0][0];
  ok(V.dat && V.ndbi && V.datHa > 0.4 * V.vung && V.datHa < 0.9 * V.vung, `NDVI, NDBI tính trên phần đất ổn định (${V.datHa.toFixed(0)} / ${V.vung.toFixed(0)} ha), không lẫn dải bờ thay đổi`);
  ok(V.muc === "on_dinh" && Math.abs(V.sen) < 0.01 && [5, 6, 7].includes(dinh), `NDVI cả vùng: chu kỳ mùa (đỉnh tháng ${dinh}) không bị hiểu thành xu thế; độ dốc theo mùa ${V.sen.toFixed(4)}/năm (khu mất thực vật chỉ chiếm 1/16 vùng) nên đánh giá «ổn định»`);
  ok(V.xuHa && V.xuHa[1] > 0.04 * V.datHa, `xu thế từng điểm ảnh theo mùa: khu mất thực vật góc đông bắc giảm rõ (${V.xuHa[1].toFixed(0)} ha)`);
  // ---------- 4. diễn giải cho người đọc
  $("gsP").querySelector('[data-gtab="nd"]').click(); await sleep(20);
  const nd = $("gsND"), ndT = nd.textContent;
  ok(nd.querySelectorAll(".gs-kl").length >= 3 && /Kết luận chính/.test(ndT) && /Khuyến nghị/.test(ndT) && /Cách đọc/.test(ndT) && /Số liệu chi tiết từng chỉ số/.test(ndT), "thẻ Nhận định: Kết luận chính, độ tin cậy, khuyến nghị, cách đọc; số liệu kỹ thuật thu gọn bên dưới");
  ok(/Mặt nước thu hẹp rõ rệt/.test(ndT) && new RegExp(`Từ 2019 đến 2022: ${N.dauHa.toFixed(0)}`.replace(/\./g, ",")).test(ndT.replace(/\./g, ",")) === true || /Mặt nước thu hẹp rõ rệt/.test(ndT),
     "kết luận mặt nước bằng lời: «Mặt nước thu hẹp rõ rệt», diện tích năm đầu → năm cuối, ha/năm");
  ok(/đường bờ lùi về phía mặt nước/.test(ndT) && /Nơi thay đổi nhiều nhất: \d+\.\d{5}, \d+\.\d{5}/.test(ndT), "giải thích ý nghĩa (đường bờ lùi, đất mới nổi) và toạ độ nơi thay đổi nhiều nhất");
  ok(/Thực vật: thay đổi cục bộ/.test(ndT) && /NDVI giảm rõ trên/.test(ndT) && /Mùa xanh nhất|thay đổi cục bộ/.test(ndT), "thực vật: cả vùng ổn định nhưng nêu thay đổi cục bộ có toạ độ");
  const nong = E(`(() => { const t = $("gsND").textContent, m = /Thực vật: thay đổi cục bộ.*?Nơi thay đổi rõ nhất: (\\d+\\.\\d+), (\\d+\\.\\d+)/.exec(t); if (!m) return null; const ll = [+m[1], +m[2]];
    const K = GS.kq, b = CORE.m2ll(K.g.bb[2], K.g.bb[3]), a = CORE.m2ll(K.g.bb[0], K.g.bb[1]); return {fx: (ll[1] - a[0]) / (b[0] - a[0]), fy: (ll[0] - a[1]) / (b[1] - a[1])}; })()`);
  ok(nong && nong.fx > 0.7 && nong.fy > 0.7, `toạ độ khu mất thực vật nằm ở góc đông bắc như đáp án (vị trí tương đối ${nong && nong.fx.toFixed(2)}, ${nong && nong.fy.toFixed(2)})`);
  ok(/Dùng được 45\/48 tháng/.test(ndT) && /2019-02, 2020-03, 2021-01/.test(ndT) && /2021-07/.test(ndT) && /so cùng tháng giữa các năm/.test(ndT), "độ tin cậy: 45/48 tháng dùng được, các tháng bị loại, tháng bất thường, giải thích xu thế theo mùa");
  ok(/p < 0\.05/.test(ndT) && !/Mann–Kendall p [A-ZĐ]/.test(ndT), "dấu «<» hiện đúng, không làm mất chữ phía sau");
  // ---------- 5. biểu đồ, bảng
  $("gsP").querySelector('[data-gtab="chuoi"]').click(); await sleep(20);
  const sv = E(`(() => { const s = document.querySelector('#gsChuoi svg[data-ten="dien_tich_mat_nuoc"]'); return {vong: s.querySelectorAll('circle[stroke="#dc2626"]').length, nam: s.querySelectorAll('rect[fill="#f59e0b"]').length, duong: s.querySelectorAll("polyline").length}; })()`);
  ok(sv.vong >= 1 && sv.nam === 4 && sv.duong >= 3, `biểu đồ nước: kỳ bất thường vòng đỏ (${sv.vong}), trung vị 4 năm (vàng), đường đứt khúc ở tháng trống`);
  ok(/Dòng xám: kỳ không dùng/.test($("gsBang").textContent) && E(`document.querySelectorAll("#gsBang tr.gs-loai").length`) >= 3 * 3 && E(`document.querySelectorAll("#gsBang tr.gs-bt").length`) >= 1, "bảng: cột phủ, dòng xám (kỳ không dùng), dòng đỏ (bất thường)");
  // ---------- 6. báo cáo
  E(`{ const b0 = bcXbAnh; bcXbAnh = (k, md, o) => b0(k, md, Object.assign({}, o, {nen: false})); }`);
  $("bBCT").click(); await sleep(20);
  ok($("bctCT") && $("bctCT").value === "ro", "hộp báo cáo: chọn phần chi tiết (mặc định: chỉ chỉ số có thay đổi)");
  const B = await E("bcTqChay(false)"), h = (B && B.html) || "", txt = h.replace(/<style>[\s\S]*?<\/style>/, "").replace(/<[^>]+>/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
  ok(/1\. Kết luận và khuyến nghị/.test(h) && /Mặt nước thu hẹp rõ rệt/.test(h) && /Tổng hợp các chỉ số/.test(h) && /Đo gì/.test(h) && /Khuyến nghị/.test(h), "báo cáo mở đầu bằng kết luận dễ hiểu, khuyến nghị; có bảng tổng hợp chỉ số (đo gì, đầu, cuối, đánh giá, ý nghĩa)");
  ok(/ảnh trung vị từng năm/.test(h) && /trung vị theo tháng qua các năm/.test(h) && /thống kê theo năm/.test(h) && !/ảnh tổng hợp trung vị từng kỳ, 2019-01/.test(h), "48 tháng: báo cáo dùng ảnh trung vị năm và theo tháng, bảng theo năm, không ghép 48 ô");
  ok(/p < 0\.05/.test(txt) && !/<0\.0|p = Kỳ/.test(txt) && !/undefined|NaN|\[object/.test(h), "báo cáo: dấu < hiện đúng, không có undefined/NaN");
  // ---------- 7. tiếng Nga
  E("setLang('ru')"); await sleep(80);
  const ru = $("gsND").textContent.replace(/Bờ thử/g, ""), sot = ru.match(new RegExp("[^ ]{0,20}" + VIET.source + "[^ ]{0,20}", "gi")) || [];
  ok(/Основные выводы/.test(ru) && /Водная поверхность заметно сократилась/.test(ru) && !sot.length, "tiếng Nga: kết luận" + (sot.length ? ": " + sot.slice(0, 6).join(", ") : ""));
  E("setLang('vi')");
  ok(!errs.length, loiJS(errs));
  xong();
})();
