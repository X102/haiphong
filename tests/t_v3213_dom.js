// Bản 3.21.3: ① giám sát nhiều nguồn một lần (Sentinel-2 + Landsat, rồi thêm MODIS MOD13Q1) trên dữ liệu giả có đáp án: mặt nước thu hẹp
// đều, NDVI đất tăng (S2, Landsat) nhưng giảm ở MODIS (để có mâu thuẫn); mỗi nguồn bắt đầu từ năm có ảnh; chỉ số theo băng từng nguồn;
// thẻ nguồn, khung đối chiếu (thống nhất, mâu thuẫn, tương quan theo năm), mục Xuất bản đồ theo nguồn, CSV có cột nguồn; giới hạn bộ nhớ;
// ② tính toán không chặn luồng: khoảng lặng dài nhất của một bộ đếm 10 ms khi chạy và khi tạo báo cáo; ③ ZIP bất đồng bộ (đúng định dạng,
// CRC, Blob ghép), báo cáo HTML (ảnh nhúng) và ZIP (ảnh tách hinh/, GeoTIFF theo nguồn), nút Dừng; ④ tiếng Nga.
const {ok, xong} = require("./kiemtra"), {moTrang, loiJS} = require("./trang"), fs = require("fs"), {execSync} = require("child_process");
const gan = (a, b, t) => a != null && b != null && Math.abs(a - b) <= t;
const VIET = /[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i;
(async () => {
  const {w, $, E, sleep, until, errs, blobs} = moTrang({geoman: true, truoc: w => { w.DecompressionStream = DecompressionStream; }});
  await until(() => E("MAN") && Object.keys(E("ST.diem")).length === 4, 8000, "manifest");
  ok(E("VERSION").localeCompare("3.21.3", undefined, {numeric: true}) >= 0, "bản " + E("VERSION"));
  const doc = async b => Buffer.from(await new Promise(res => { const fr = new w.FileReader(); fr.onload = () => res(fr.result); fr.readAsArrayBuffer(b); }));
  const tich = (sel, on) => { const i = w.document.querySelector(sel); if (!i) return false; i.checked = on; i.dispatchEvent(new w.Event("change", {bubbles: true})); return true; };
  const dat = (id, v) => { $(id).value = String(v); $(id).dispatchEvent(new w.Event("change", {bubbles: true})); };
  E("VN.o.datTen = false; map.setView([44.3, 47.2], 12, {animate: false})");
  const G1 = E(`(() => { const c = map.getCenter(), d = 0.01; const g = vnTao([[[[c.lng - d, c.lat - d], [c.lng + d, c.lat - d], [c.lng + d, c.lat + d], [c.lng - d, c.lat + d], [c.lng - d, c.lat - d]]]], "hcn", "Hai nguồn"); return {id: g.id}; })()`);
  E(`HTMLCanvasElement.prototype.toBlob = function (cb, t) { const u = this.toDataURL(t || "image/png"), s = atob(u.slice(u.indexOf(",") + 1)), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); setTimeout(() => cb(new Blob([a], {type: t || "image/png"})), 0); }`);
  // ---------- dữ liệu giả: thay gsDocKy (đọc một kỳ) cho mọi nguồn; giá trị theo vị trí tương đối trong lưới, nên mọi nguồn thấy cùng một mặt đất
  E(`(() => { const G = window.GEN3 = {goi: {}, tre: 0};
    G.fw = y => 0.6 - 0.05 * (y - 2016);                                        // phần nước (theo bề ngang): thu hẹp đều
    G.val = (ng, b, nuoc, y, d) => { const t = y - 2016;
      if (ng === "mod13") return b === "NDVI" ? 0.7 - 0.04 * t + 0.002 * d : 0.4 - 0.02 * t;   // MODIS: NDVI giảm (mâu thuẫn có chủ ý)
      if (nuoc) return {B2: 0.06, B3: 0.08, B4: 0.05, B5: 0.04, B6: 0.03, B7: 0.03, B8: 0.02, B8A: 0.02, B11: 0.02, B12: 0.01, ST: 0}[b];
      return {B2: 0.05, B3: 0.06, B4: 0.05, B5: 0.1, B6: 0.2, B7: 0.25, B8: 0.3 + 0.03 * t + 0.002 * d, B8A: 0.3, B11: 0.25, B12: 0.18, ST: 0}[b]; };
    gsDocKy = async (P, X) => { const N = X.N, g = X.g, D = 2, nb = X.bang.length, B = Array.from({length: nb}, () => new Float32Array(D * N).fill(NaN));
      G.goi[X.ng] = (G.goi[X.ng] || []).concat(P.y);
      for (let d = 0; d < D; d++) { for (let i = 0; i < N; i++) { if (X.vung && !X.vung[i]) continue; const nuoc = ((i % g.w) + 0.5) / g.w < G.fw(P.y);
          for (let q = 0; q < nb; q++) B[q][d * N + i] = G.val(X.ng, X.bang[q], nuoc, P.y, d); }
        await new Promise(r => setTimeout(r, G.tre)); }
      return {B, D, st: {tim: 2, doc: 2, dung: 2, ds: [{id: X.ng + P.k + "a", ngay: P.y + "-03-01", may: 5}, {id: X.ng + P.k + "b", ngay: P.y + "-09-01", may: 5}]}}; };
  })(); 0`);
  E(`Object.assign(GS.o, {vung: "gop:${G1.id}", nguon: "s2", dsNg: [], A: 2016, B: 2023, buoc: "nam", t1: 1, t2: 12, may: 50, toiDa: 24, luoi: 150, gop: ["tv"], cach: "cs", cs: ["NDVI", "MNDWI"], them: [], tinh: [], phu: 70}); gsLuu()`);
  await E("gsMo(true)"); await sleep(50);

  // ---------- 1. chọn nguồn thêm
  const chip = E(`[...document.querySelectorAll("#gsNgThem input")].map(i => i.value).join()`);
  ok(chip.startsWith("ls,hls,mod09,mod13,mod11,s1") && /Nguồn thêm \(đối chiếu\)/.test($("gsP").textContent) && $("gsA").options[0].textContent === "2017", "ô Nguồn thêm: mọi nguồn trừ nguồn chính; chỉ S2 thì năm từ 2017: " + chip);
  tich('#gsNgThem input[value="ls"]', true); await sleep(10);
  ok(E("GS.o.dsNg").join() === "ls" && $("gsA").options[0].textContent === "1984", "thêm Landsat: năm chọn được từ 1984 (năm sớm nhất của các nguồn)");
  dat("gsA", 2016); await sleep(10);
  ok(/2 nguồn, chạy lần lượt; kết quả ~\d+ MB/.test($("gsUoc").textContent), "ước lượng: " + $("gsUoc").textContent);
  tich('#gsNgThem input[value="mod13"]', true); await sleep(10);
  const mod = E(`(() => { const l = document.querySelector('#gsCS input[value="MOD_NDVI"]').closest("label"); return {dis: l.querySelector("input").disabled, title: l.title, sup: !!l.querySelector("sup"), ndvi: document.querySelector('#gsCS input[value="NDVI"]').disabled}; })()`);
  ok(!mod.dis && mod.sup && /có ở: MODIS NDVI, EVI 16 ngày MOD13Q1/.test(mod.title) && !mod.ndvi, "chỉ số dùng được nếu một nguồn có băng; dấu * và chú thích nguồn nào có: " + mod.title);
  // giới hạn bộ nhớ
  E("window._GH = GS_MB_TOI_DA; GS_MB_TOI_DA = 0.01; gsHien()");
  ok(/vượt giới hạn 0\.01 MB/.test($("gsUoc").textContent) && $("gsUoc").style.color, "vượt giới hạn: ước lượng đỏ, có lời khuyên");
  $("gsChay").click(); await until(() => /lỗi|xong/.test($("gsTT").textContent), 10000, "chặn");
  ok(/kết quả cần khoảng \d+ MB bộ nhớ/.test($("gsTT").textContent) && !E("GEN3.goi.s2"), "vượt giới hạn thì không chạy: " + $("gsTT").textContent);
  E("GS_MB_TOI_DA = _GH; gsHien()");
  tich('#gsNgThem input[value="mod13"]', false); tich('#gsCS input[value="MOD_NDVI"]', true); await sleep(10);

  // ---------- 2. chạy S2 + Landsat, đo khoảng lặng của luồng chính
  E(`window.NHIP = {t: performance.now(), max: 0, n: 0}; window.NHIP_ID = setInterval(() => { const t = performance.now(); NHIP.max = Math.max(NHIP.max, t - NHIP.t); NHIP.t = t; NHIP.n++; }, 10); GS_NGHI.n = 0`);
  $("gsChay").click(); await sleep(30);
  const tt0 = $("gsTT").textContent;
  await until(() => /^xong|lỗi/.test($("gsTT").textContent), 240000, "giám sát hai nguồn");
  const nhip1 = E("({max: NHIP.max, n: NHIP.n, nghi: GS_NGHI.n})"); E("clearInterval(NHIP_ID)");
  ok(/^xong: 7 kỳ, 2 chỉ số.*2 nguồn: Sentinel-2 L2A, Landsat 4–9 C2 L2/.test($("gsTT").textContent), "trạng thái: " + $("gsTT").textContent);
  ok(/^Nguồn 1\/2 · Sentinel-2 L2A: /.test(tt0), "trong lúc chạy: tiền tố nguồn: " + tt0.slice(0, 60));
  const K = E(`(() => { const Ks = GS.kqs; return Ks.map(K => ({ng: K.ng, ky: K.ky.map(p => p.y).join(), cs: K.cs.filter(c => !c.an).map(c => c.id).join(), w: K.g.w, res: Math.round(K.res),
    dau: K.nuoc.dauHa, cuoi: K.nuoc.cuoiHa, hv: K.haVung, ndvi: K.tk.NDVI.y.map(v => +v.toFixed(4))})); })()`);
  ok(K.length === 2 && K[0].ng === "s2" && K[1].ng === "ls" && K[0].ky === "2017,2018,2019,2020,2021,2022,2023" && K[1].ky === "2016,2017,2018,2019,2020,2021,2022,2023" && E("GEN3.goi.s2").join() === "2017,2018,2019,2020,2021,2022,2023",
     "mỗi nguồn bắt đầu từ năm có ảnh: S2 2017–2023, Landsat 2016–2023");
  ok(K[0].cs === "NDVI,MNDWI" && K[1].cs === "NDVI,MNDWI" && K[0].res < K[1].res, `chỉ số theo băng từng nguồn (MOD_NDVI không có ở S2, Landsat); lưới S2 ${K[0].res} m, Landsat ${K[1].res} m`);
  const fw = y => 0.6 - 0.05 * (y - 2016);
  ok(K.every(q => gan(q.dau / q.hv, fw(+q.ky.split(",")[0]), 0.03) && gan(q.cuoi / q.hv, fw(2023), 0.03)), `diện tích nước mỗi nguồn khớp đáp án (đầu ${K.map(q => (q.dau / q.hv).toFixed(3)).join(", ")}; cuối ${K.map(q => (q.cuoi / q.hv).toFixed(3)).join(", ")}; đáp án ${fw(2017)}, ${fw(2016)} → ${fw(2023)})`);
  ok(nhip1.max < 400 && nhip1.nghi > 20, `luồng chính không bị chặn lâu: khoảng lặng dài nhất ${nhip1.max.toFixed(0)} ms, ${nhip1.n} nhịp, ${nhip1.nghi} lần nhường luồng`);
  // khung đối chiếu
  const SO = E(`(() => { const s = GS.so; return {ng: s.ng.join(), muc: s.muc.map(m => m.key + ":" + m.dong + ":" + m.tc + ":" + (m.r === m.r ? m.r.toFixed(3) : "NaN") + ":" + m.nChung).join("|")}; })()`);
  ok(SO.ng === "s2,ls" && /nuoc:thong_nhat:cao:0\.99\d:7/.test(SO.muc) && /NDVI:thong_nhat:cao:(1\.000|0\.99\d):7/.test(SO.muc) && /MNDWI:thong_nhat/.test(SO.muc), "đối chiếu: mặt nước, NDVI, MNDWI thống nhất, độ tin cậy cao, r = 1 trên 7 năm chung: " + SO.muc);
  const so = $("gsSo").textContent;
  ok(!$("gsNgW").hidden && E(`document.querySelectorAll("#gsNgTab [data-gng]").length`) === 2 && /Đối chiếu 2 nguồn ảnh \(Sentinel-2 L2A, Landsat 4–9 C2 L2\): 3 mục thống nhất, 0 mâu thuẫn/.test(so) &&
     /Diện tích mặt nước: các nguồn thống nhất \(giảm\)/.test(so) && /cùng nhịp \(r = (1\.00|0\.99), 7 năm chung\)/.test(so) && E(`document.querySelectorAll("#gsSo svg[data-ten]").length`) === 3,
     "thẻ nguồn, khung «Đối chiếu các nguồn ảnh»: tóm tắt, từng mục, đồ thị theo năm");
  ok(/Đối chiếu các nguồn ảnh \(3\/3 thống nhất\)/.test(E(`document.querySelector("#gsSoW summary").textContent`)), "tiêu đề khung có số mục thống nhất");
  // chuyển nguồn
  const nd0 = $("gsND").textContent; E(`document.querySelector('#gsNgTab [data-gng="1"]').click()`); await sleep(80);
  ok(E("GS.kq.ng") === "ls" && E(`document.querySelector('#gsNgTab [data-gng="1"]').classList.contains("on")`) && $("gsND").textContent !== nd0 && /2016/.test($("gsBang").textContent), "bấm thẻ Landsat: kết quả, bảng (từ 2016) đổi theo nguồn");
  const xb = E(`xbDS().filter(d => /^gs/.test(d.k)).map(d => d.k + "=" + d.ten).join(" | ")`);
  ok(/^gs=Giám sát Landsat 4–9 C2 L2 2016–2023 \| gs_s2=Giám sát Sentinel-2 L2A 2017–2023$/.test(xb), "Xuất bản đồ, Xếp tầng, Báo cáo: mỗi nguồn một mục: " + xb);
  E(`document.querySelector('#gsNgTab [data-gng="0"]').click()`); await sleep(80);
  // CSV nhiều nguồn
  E(`window.TAI = []; { const d0 = download; download = function (ten, du, kieu) { TAI.push({ten, du}); return d0.apply(this, arguments); }; }`);
  $("gsCSV").click(); await sleep(20);
  const csv = E("TAI[TAI.length - 1]"), dong = csv.du.replace(/^\ufeff/, "").split(/\r?\n/), hd = dong[0].split(",");
  ok(/nhieu_nguon/.test(csv.ten) && hd[0] === "nguon" && dong.filter(l => /^s2,mat_nuoc,/.test(l)).length === 7 && dong.filter(l => /^ls,mat_nuoc,/.test(l)).length === 8 && dong.filter(l => /,doi_chieu,/.test(l)).length === 6 && hd.includes("thong_nhat"),
     "CSV nhiều nguồn: cột nguon, mặt nước S2 7 kỳ, Landsat 8 kỳ, 6 dòng đối chiếu: " + csv.ten);

  // ---------- 3. thêm MODIS: NDVI mâu thuẫn
  tich('#gsNgThem input[value="mod13"]', true); await sleep(10);
  $("gsChay").click(); await until(() => /^xong|lỗi/.test($("gsTT").textContent), 240000, "giám sát ba nguồn");
  const SO2 = E(`(() => { const s = GS.so, m = s.muc.find(q => q.key === "NDVI"); return {ng: s.ng.join(), dong: m.dong, tc: m.tc, ds: m.ds.map(d => d.ng + ":" + (d.c && d.c.id) + ":" + d.huong).join(), nuoc: s.muc.find(q => q.key === "nuoc").ds.length}; })()`);
  ok(SO2.ng === "s2,ls,mod13" && SO2.dong === "mau_thuan" && SO2.tc === "thap" && SO2.ds === "s2:NDVI:1,ls:NDVI:1,mod13:MOD_NDVI:-1" && SO2.nuoc === 2,
     "ba nguồn: NDVI S2, Landsat tăng, NDVI MODIS (sản phẩm, coi là cùng chỉ số) giảm: mâu thuẫn, độ tin cậy thấp; mặt nước chỉ so 2 nguồn có chỉ số nước");
  ok(/NDVI: các nguồn mâu thuẫn/.test($("gsSo").textContent) && /Sentinel-2 L2A, Landsat 4–9 C2 L2 cho thấy tăng, MODIS NDVI, EVI 16 ngày MOD13Q1 cho thấy giảm/.test($("gsSo").textContent), "lời giải thích mâu thuẫn, nguyên nhân thường gặp");

  // ---------- 4. ZIP bất đồng bộ: định dạng, CRC, không chặn luồng
  const ZT = await E(`(async () => { const a = new Uint8Array(24e6); for (let i = 0; i < a.length; i++) a[i] = (i * 2654435761) >>> 24;
    window.NHIP = {t: performance.now(), max: 0, n: 0}; const id = setInterval(() => { const t = performance.now(); NHIP.max = Math.max(NHIP.max, t - NHIP.t); NHIP.t = t; NHIP.n++; }, 10);
    const t0 = performance.now(), b = await XH.zipAsync([{ten: "thư_mục/a.bin", du: a}, {ten: "b.txt", du: "chào"}, {ten: "c.bin", du: new Blob([a.subarray(0, 5000)])}]), ms = performance.now() - t0; clearInterval(id);
    window.ZB = b; return {ms, max: NHIP.max, n: NHIP.n, size: b.size, blob: b instanceof Blob}; })()`);
  fs.writeFileSync("/tmp/fx/zip3213.zip", await doc(E("ZB")));
  const zt = execSync(`python3 -c "
import zipfile; z = zipfile.ZipFile('/tmp/fx/zip3213.zip'); print(z.testzip(), '|'.join(i.filename + ':' + str(i.file_size) for i in z.infolist()), z.read('b.txt').decode())"`).toString().trim();
  ok(ZT.blob && zt === "None thư_mục/a.bin:24000000|b.txt:5|c.bin:5000 chào", "ZIP bất đồng bộ (Blob ghép, CRC từng khúc) đúng định dạng, CRC đúng (zipfile.testzip): " + zt);
  ok(ZT.max < 250, `đóng gói 24 MB: ${ZT.ms.toFixed(0)} ms, khoảng lặng dài nhất ${ZT.max.toFixed(0)} ms (${ZT.n} nhịp)`);

  // ---------- 5. báo cáo: HTML ảnh nhúng, ZIP ảnh tách, nhiều nguồn
  E(`{ const b0 = bcXbAnh; bcXbAnh = (k, md, o) => b0(k, md, Object.assign({}, o, {nen: false})); }`);
  E(`BCT.muc = {tq: true, gs: true, tinh: true, hq: true, khac: true, pl: true}; BCT.boCs = []; BCT.tieu = ""; BCT.anhIn = false; BCT.tif = true; BCT.csv = true; BCT.tachAnh = true; bcTqLuu()`);
  $("bBCT").click(); await sleep(30);
  ok(/Ước tính: báo cáo HTML ~[\d.,]+ (kB|MB); gói ZIP ~[\d.,]+ (kB|MB)\./.test($("bctUoc").textContent) && $("bctTach").checked && /ảnh tách thành tệp riêng/.test($("dlgBCT").textContent), "hộp Báo cáo: ước tính dung lượng, tuỳ chọn ảnh tách riêng: " + $("bctUoc").textContent);
  E(`window.NHIP = {t: performance.now(), max: 0, n: 0}; window.NHIP_ID = setInterval(() => { const t = performance.now(); NHIP.max = Math.max(NHIP.max, t - NHIP.t); NHIP.t = t; NHIP.n++; }, 10)`);
  const B1 = await E(`bcTqChay(false).then(r => r && {html: r.html})`); const nhip2 = E("({max: NHIP.max, n: NHIP.n})"); E("clearInterval(NHIP_ID)");
  const h1 = B1 && B1.html || "";
  const imgs = (h1.match(/<img [^>]*src="([^"]{0,30})/g) || []);
  ok(/Đối chiếu các nguồn ảnh<\/h2>/.test(h1) && /Kết quả giám sát: Sentinel-2 L2A<\/h2>/.test(h1) && /Kết quả giám sát: Landsat 4–9 C2 L2<\/h2>/.test(h1) && /Kết quả giám sát: MODIS NDVI, EVI 16 ngày MOD13Q1<\/h2>/.test(h1) &&
     /Đối chiếu nguồn ảnh:<\/b> Diện tích mặt nước: thống nhất; NDVI: mâu thuẫn/.test(h1), "báo cáo nhiều nguồn: kết luận có dòng đối chiếu, mục Đối chiếu các nguồn ảnh, kết quả chi tiết nguồn đang xem, mục gọn cho nguồn khác");
  ok(imgs.length >= 3 && imgs.every(s => /src="data:image\/(png|jpeg);base64,/.test(s)) && !/\u0000|IMG\d/.test(h1) && !/undefined|NaN|\[object/.test(h1.replace(/<svg[\s\S]*?<\/svg>/g, "")), `HTML tự chứa: ${imgs.length} ảnh nhúng data:, không còn chỗ giữ ảnh, không có undefined/NaN`);
  ok(/USGS Landsat Collection 2/.test(h1) && /Copernicus Sentinel-2 L2A/.test(h1) && /NASA MODIS MOD13Q1/.test(h1) && /đã tạo bao_cao_.*\.html: \d+ mục, \d+ hình, \d+ bảng · [\d.]+ (kB|MB)/.test($("bctTT").textContent), "giấy phép của mọi nguồn; trạng thái ghi dung lượng: " + $("bctTT").textContent.slice(-60));
  ok(nhip2.max < 400, `tạo báo cáo HTML: khoảng lặng dài nhất ${nhip2.max.toFixed(0)} ms (${nhip2.n} nhịp)`);
  let nb = blobs.length; const B2 = await E(`bcTqChay(true).then(r => r && {tep: r.tep})`);
  fs.writeFileSync("/tmp/fx/bc3213.zip", await doc(blobs[blobs.length - 1]));
  const Z = JSON.parse(execSync(`python3 -c "
import zipfile, json
z = zipfile.ZipFile('/tmp/fx/bc3213.zip'); n = z.namelist(); h = [x for x in n if x.endswith('.html')][0]; c = [x for x in n if x.endswith('.csv')][0]
print(json.dumps({'n': n, 'h': z.read(h).decode('utf-8'), 'csv': z.read(c).decode('utf-8'), 'bad': z.testzip()}))"`).toString());
  const anhZ = Z.n.filter(f => /^hinh\/hinh_\d{3}\.(png|jpg)$/.test(f)), refs = (Z.h.match(/src="hinh\/hinh_\d{3}\.(png|jpg)"/g) || []).map(s => s.slice(5, -1));
  ok(Z.bad === null && anhZ.length >= 3 && refs.length === anhZ.length && refs.every(r => Z.n.includes(r)) && !/data:image/.test(Z.h), `ZIP: ảnh tách thành ${anhZ.length} tệp hinh/, HTML trỏ đúng tệp, không nhúng ảnh (HTML ${Math.round(Z.h.length / 1024)} kB)`);
  ok(["s2", "ls", "mod13"].every(ng => Z.n.some(f => f.startsWith(`geotiff/${ng}/`) && f.endsWith(".tif"))) && /^\ufeff?nguon,/.test(Z.csv) && /\nmod13,chi_so,MOD_NDVI,/.test(Z.csv), "ZIP: GeoTIFF theo thư mục từng nguồn, CSV có cột nguon");
  ok(B2 && /đã tạo bao_cao_.*\.zip: báo cáo và \d+ tệp · [\d.]+ (kB|MB)/.test($("bctTT").textContent) && $("bctTien").hidden && !$("bctHTML").disabled && $("bctDung").hidden, "ZIP xong: trạng thái, thanh tiến độ ẩn, nút trở lại: " + $("bctTT").textContent.slice(-50));
  // dừng giữa chừng
  E("GS.kqs.forEach(K => { K._luu = true; })");
  nb = blobs.length; E("window.BDung = bcTqChay(true)"); await sleep(5);
  ok(!$("bctDung").hidden && $("bctHTML").disabled, "đang tạo: hiện nút Dừng, khoá nút tạo");
  $("bctDung").click(); const B3 = await E("BDung"); await sleep(30);
  ok(B3 === null && /đã dừng tạo báo cáo/.test($("bctTT").textContent) && blobs.length === nb && !$("bctHTML").disabled && $("bctDung").hidden, "Dừng: không tải tệp nào, trạng thái «đã dừng», nút trở lại");
  E(`$("dlgBCT").close && $("dlgBCT").close()`);

  // ---------- 6. tiếng Nga
  E("setLang('ru')"); await sleep(120);
  const ru = E(`[...document.querySelectorAll("#gsNgW, #gsNgThem, #gsP [data-t='ngThem'], #gsUoc")].map(e => e.textContent).join(" | ")`);
  const sot = (ru.match(new RegExp("[^ |]{0,25}" + VIET.source + "[^ |]{0,25}", "gi")) || []);
  ok(/Сопоставление источников снимков/.test(ru) && /Доп\. источники/.test(ru) && !sot.length, "tiếng Nga: nguồn thêm, khung đối chiếu" + (sot.length ? ": còn " + sot.slice(0, 8).join(", ") : ""));
  E("setLang('vi')");
  ok(!errs.length, loiJS(errs));
  xong();
})();
