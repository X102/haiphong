// Bản 3.34: công cụ «Nhiệt và nước ven biển» và chỉ số chất lượng nước mới trong Giám sát, trên dữ liệu Landsat giả có đáp án.
// Bờ biển là kinh tuyến giữa vùng (đất phía tây). Xả ấm thường xuyên ở bắc, nước ngầm 24 °C ở nam (lạnh mùa nóng, ấm mùa lạnh),
// cửa sông đục ở giữa (ấm mùa nóng, lạnh mùa lạnh), một sự kiện nóng đột xuất ngoài khơi ở một cảnh. 3 năm × 8 cảnh.
const {ok, xong} = require("./kiemtra"), {moTrang, loiJS} = require("./trang");
(async () => {
  const {w, $, E, sleep, until, errs} = moTrang({geoman: true});
  await until(() => E("MAN") && Object.keys(E("ST.diem")).length === 4, 8000, "manifest");
  ok(E("VERSION").localeCompare("3.34", undefined, {numeric: true}) >= 0, "bản " + E("VERSION"));

  // ---------- 1. chỉ số mới trong Giám sát
  const CS = E(`(() => { const a = gsCsBien("TURBD", "s2"), b = gsCsBien("TURBD", "ls"), hu = gsCsBien("HUE", "ls"), fdi = gsCsBien("FDI", "ls"), fdi2 = gsCsBien("FDI", "s2"), chl = gsCsBien("CHLN", "s2");
    const v = new Array(10).fill(NaN); const B = GS_NG.s2.bang; v[B.indexOf("B4")] = 0.02; v[B.indexOf("B8A")] = 0.003; v[B.indexOf("B5")] = 0.03;
    return {a: !!a && a.chi.join(), b: !!b && b.chi.join(), tu: a.f(v), hu: !!hu, fdi: fdi === null, fdi2: !!fdi2, chl: chl.f(v), chip: !!document.querySelector('#gsCS input[value="TURBD"]') && !!document.querySelector('#gsCS input[value="FAI"]')}; })()`);
  ok(CS.a === "2,7" && CS.b === "2,3" && Math.abs(CS.tu - 5.195) < 0.01 && CS.hu && CS.fdi && CS.fdi2 && CS.chl > 20 && CS.chip,
    `Giám sát: độ đục Dogliotti (S2 B4, B8A; Landsat B4, B8), góc màu, FDI chỉ có ở S2, diệp lục NDCI ${CS.chl.toFixed(1)} mg/m³; có trong danh sách chỉ số`);

  // ---------- 2. dữ liệu Landsat giả
  E("VN.o.datTen = false; map.setView([44.3, 47.2], 12, {animate: false})");
  const G1 = E(`(() => { const c = map.getCenter(), d = 0.02; window.TAM = [c.lng, c.lat]; const g = vnTao([[[[c.lng - d, c.lat - d], [c.lng + d, c.lat - d], [c.lng + d, c.lat + d], [c.lng - d, c.lat + d], [c.lng - d, c.lat - d]]]], "hcn", "Vịnh thử"); return {id: g.id}; })()`);
  E(`(() => { let hat = 77; const rnd = () => (hat = (hat * 16807) % 2147483647) / 2147483647, gau = () => { let u = 0, v = 0; while (!u) u = rnd(); while (!v) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
    const kx = 111320 * Math.cos(TAM[1] * Math.PI / 180), ky = 110540, dm = (lon, lat, a, b) => Math.hypot((lon - a) * kx, (lat - b) * ky);
    window.NBG = {goi: 0, xa: [TAM[0], TAM[1] + 0.01], ngam: [TAM[0], TAM[1] - 0.012], song: [TAM[0], TAM[1]], sk: [TAM[0] + 0.012, TAM[1] + 0.003], skNgay: "2022-07-15"};
    gsDocKy = async (P, X) => { const N = X.N, g = X.g, thang = [1, 3, 5, 6, 7, 8, 10, 12], D = thang.length, nb = X.bang.length, B = Array.from({length: nb}, () => new Float32Array(D * N).fill(NaN)), ngay = [];
      NBG.goi++;
      for (let d = 0; d < D; d++) { const m = thang[d], ng = P.y + "-" + String(m).padStart(2, "0") + "-15", nong = m >= 5 && m <= 10, sea = nong ? 30 : 20; ngay.push(ng);
        for (let i = 0; i < N; i++) { if (X.vung && !X.vung[i]) continue; const ll = CORE.pixToLL(g, (i % g.w) + 0.5, Math.floor(i / g.w) + 0.5), lon = ll[0], lat = ll[1];
          const dat = lon < TAM[0], v = {};
          if (dat) Object.assign(v, {B1: 0.06, B2: 0.07, B3: 0.08, B4: 0.09, B8: 0.3, B11: 0.25, B12: 0.18, ST: sea + 6 + gau()});
          else { let t = sea + 0.2 * gau(); const d1 = dm(lon, lat, ...NBG.xa), d2 = dm(lon, lat, ...NBG.ngam), d3 = dm(lon, lat, ...NBG.song); let r4 = 0.02, r8 = 0.004, r3 = 0.04;
            if (d1 < 900) t += 3 * Math.exp(-d1 / 300);
            if (d2 < 700) t += (24 - sea) * 0.6 * Math.exp(-d2 / 250);
            if (d3 < 900) { const e = Math.exp(-d3 / 300); t += (nong ? 2.5 : -2.5) * e; r4 += 0.06 * e; r8 += 0.04 * e; r3 += 0.03 * e; }
            if (ng === NBG.skNgay && dm(lon, lat, ...NBG.sk) < 250) t += 4;
            Object.assign(v, {B1: 0.03, B2: 0.035, B3: r3, B4: r4, B8: r8, B11: 0.002, B12: 0.001, ST: t}); }
          for (let q = 0; q < nb; q++) { const x = v[X.bang[q]]; if (x != null) B[q][d * N + i] = x; } } }
      await new Promise(r => setTimeout(r, 0));
      return {B, D, ngay, st: {tim: D, doc: D, dung: D, ds: ngay.map((n, j) => ({id: "L" + n, ngay: n, may: 5}))}}; };
  })(); 0`);

  // ---------- 3. bảng điều khiển
  ok(!!$("bNB") && /Nhiệt, nước/.test($("bNB").textContent) && $("bNB").previousElementSibling.id === "bA2B", "nút «Nhiệt, nước» trong nhóm Phân tích, sau «Giám sát», «Ảnh → bản đồ»");
  $("bNB").click(); await sleep(60);
  ok(!$("nbP").hidden && !!$("nbVung") && !!$("nbRBo") && !!$("nbBoSGD"), "bảng «Nhiệt và nước ven biển» với phạm vi, ngưỡng dị thường, loại bỏ dải ven bờ, phân loại");
  const dat = (id, v) => { $(id).value = String(v); $(id).dispatchEvent(new w.Event("change", {bubbles: true})); };
  $("nbVung").value = "gop:" + G1.id; $("nbVung").dispatchEvent(new w.Event("change", {bubbles: true}));
  dat("nbA", 2021); dat("nbB", 2023); dat("nbLuoi", 150); dat("nbMinHa", 1); await sleep(20);
  ok(/3 năm × tối đa 20 cảnh; lưới \d+ × \d+/.test($("nbUoc").textContent), "ước lượng: " + $("nbUoc").textContent);
  $("nbChay").click(); await until(() => /^xong|lỗi/.test($("nbTT").textContent), 300000, "chạy nhiệt");
  ok(/^xong: 24 cảnh dùng được/.test($("nbTT").textContent), "trạng thái: " + $("nbTT").textContent);

  // ---------- 4. kết quả có đáp án
  const R = E(`(() => { const K = NB.kq, kx = 111320 * Math.cos(TAM[1] * Math.PI / 180), dm = (q, p) => Math.hypot((q.lon - p[0]) * kx, (q.lat - p[1]) * 110540);
    const tim = (lop, p) => K.dn.filter(q => q.lop === lop).map(q => ({q, d: dm(q, p)})).sort((a, b) => a.d - b.d)[0];
    const a = tim(1, NBG.xa), b = tim(2, NBG.ngam), c = tim(4, NBG.song), sk = K.suKien.map(s => ({s, d: dm(s, NBG.sk)})).sort((x, y) => x.d - y.d)[0];
    return {nong: K.nong, lanh: K.lanh, xa: a && {d: a.d, f: a.q.fW, n: a.q.tbN, l: a.q.tbL}, ngam: b && {d: b.d, n: b.q.tbN, l: b.q.tbL, bo: b.q.ganM}, song: c && {d: c.d, duc: c.q.duc},
      sk: sk && {d: sk.d, ngay: sk.s.ngay, c: sk.s.cuc}, giN: K.nGi, R: K.R, ndn: K.dn.length, xuDuc: K.xuDuc.n, zsd: K.canh.every(c => c.coB1) && K.canh[0].tvZsd > 0, luong: K.canh.reduce((s, c) => s + c.ds.length, 0)}; })()`);
  ok(R.nong === 15 && R.lanh === 9, `mùa nóng (tháng 5 – 10): ${R.nong} cảnh, mùa lạnh ${R.lanh} cảnh`);
  ok(R.xa && R.xa.d < 400 && R.xa.f > 0.5 && R.xa.n > 0.5 && R.xa.l > 0.5, `xả ấm thường xuyên cách vị trí thật ${R.xa && R.xa.d.toFixed(0)} m, tần suất ấm ${R.xa && (100 * R.xa.f).toFixed(0)} %, ΔT mùa nóng ${R.xa && R.xa.n.toFixed(2)}, mùa lạnh ${R.xa && R.xa.l.toFixed(2)} °C`);
  ok(R.ngam && R.ngam.d < 400 && R.ngam.n < -0.5 && R.ngam.l > 0.3, `nghi nước ngầm cách vị trí thật ${R.ngam && R.ngam.d.toFixed(0)} m: ΔT mùa nóng ${R.ngam && R.ngam.n.toFixed(2)}, mùa lạnh ${R.ngam && R.ngam.l.toFixed(2)} °C, cách bờ ${R.ngam && R.ngam.bo.toFixed(0)} m`);
  ok(R.song && R.song.d < 400 && R.song.duc > 1.5, `cửa sông đục cách vị trí thật ${R.song && R.song.d.toFixed(0)} m, độ đục gấp ${R.song && R.song.duc.toFixed(1)} lần`);
  ok(R.sk && R.sk.d < 300 && R.sk.ngay === "2022-07-15" && R.sk.c > 2.5, `sự kiện đột xuất (RPCA) đúng ngày ${R.sk && R.sk.ngay}, cách ${R.sk && R.sk.d.toFixed(0)} m, ΔT ${R.sk && R.sk.c.toFixed(1)} °C; hạng ${R.R && R.R.hang}`);
  ok(R.ndn <= 6 && R.giN > 0 && R.zsd && R.xuDuc === 24, `${R.ndn} điểm nghi, ${R.giN} ô Gi* có ý nghĩa, Secchi QAA cho cảnh có băng 443 nm, xu thế độ đục trên 24 cảnh; ${R.luong} luồng dị thường`);

  // ---------- 5. các thẻ
  const nd = $("nbND").textContent;
  ok(/Đã phân tích 24 cảnh Landsat/.test(nd) && /Xả ấm thường xuyên: \d+ điểm/.test(nd) && /Nghi nước ngầm thoát ra: \d+ điểm/.test(nd) && /Sự kiện nhiệt đột xuất/.test(nd) && /Độ trong Secchi trung vị/.test(nd), "thẻ Nhận định: tóm tắt, bốn loại điểm nghi, sự kiện, chất lượng nước, giới hạn");
  ok($("nbDiem").querySelectorAll("tr[data-nbd]").length === R.ndn && $("nbCanh").querySelectorAll("tr[data-nbc]").length === 24 && !!$("nbCanh").querySelector("svg"), "thẻ Điểm nghi, Các cảnh (24 dòng, đồ thị SST và độ đục)");
  ok(E("!!NB.lop && !!NB.diem && NB.diem.getLayers().length === NB.kq.dn.length") && /xả ấm thường xuyên/.test($("nbLeg").textContent), "bản đồ: lớp điểm nghi, điểm nguồn, chú giải");
  E(`document.querySelector('#nbCanh tr[data-nbc="5"]').click()`); await sleep(50);
  ok(E("NB.o.canh === 5 && NB.o.lop === 'dT' && !!NB.lop") && $("nbLop").value === "dT" && !$("nbCanhC").disabled, "nhấp một cảnh: lớp ΔT của cảnh đó");
  for (const k of ["sst", "A", "fr", "duc", "zsd", "hue", "fW", "tbN", "tsBD", "gi", "sk", "zsdTB", "hueTB"]) { $("nbLop").value = k; $("nbLop").dispatchEvent(new w.Event("change")); await sleep(5); }
  ok(E("!!NB.lop") && errs.length === 0, "vẽ được mọi lớp tổng hợp và từng cảnh");

  // ---------- 6. xuất, báo cáo
  E(`window.TAI = []; { const d0 = download; download = function (ten, du, kieu) { TAI.push({ten, du}); return d0.apply(this, arguments); }; }`);
  E(`document.querySelector('[data-nbx="diem"]').click(); document.querySelector('[data-nbx="luong"]').click(); document.querySelector('[data-nbx="geo"]').click(); document.querySelector('[data-nbx="canh"]').click()`); await sleep(30);
  const X = E(`TAI.map(t => ({ten: t.ten, n: String(t.du).length, dau: String(t.du).replace(/^\\uFEFF/, "").slice(0, 60)}))`);
  X.forEach(x => { x.dau = x.dau.replace(/^\uFEFF/, ""); });
  const geo = E(`JSON.parse(TAI[2].du).features.map(f => f.geometry.type)`);
  ok(X.length === 4 && /diem_nghi_.*\.csv$/.test(X[0].ten) && /^stt,loai,ten_loai/.test(X[0].dau) && /^ngay,mua,dau/.test(X[1].dau) && geo.includes("Polygon") && geo.includes("Point") && /^ngay,mua,nuoc_quang_ha/.test(X[3].dau),
    "CSV điểm nghi, CSV luồng, GeoJSON (đa giác + điểm nguồn), CSV các cảnh");
  const BC = await E(`(async () => { const r = await BC_THEM[BC_THEM.length - 1]({svg: (s, c) => s ? "<figure>" + s + "</figure>" : "", tab: (c, h) => h, fig: (a, c) => "<img>", anh: async () => "x"}); return r && {t: r.t, n: (r.h.match(/<img>/g) || []).length}; })()`);
  ok(BC && BC.t === "Nhiệt và nước ven biển" && BC.n === 2, "mục «Nhiệt và nước ven biển» trong Báo cáo tổng hợp (2 bản đồ)");

  // ---------- 7. tiếng Nga
  E(`setLang("ru")`); await sleep(150);
  ok(/Тепло, вода/.test($("bNB").textContent) && /Тепловые аномалии и воды побережья/.test($("nbP").textContent) && /разгрузка подземных вод/.test($("nbND").textContent), "tiếng Nga");
  E(`setLang("vi")`); await sleep(50);
  ok(errs.length === 0, loiJS(errs));
  xong();
})();
