// Bản 3.30: sắp xếp mọi bảng theo cột (v330_ui.js) và bảng vùng biến động của Hồi quy chỉ số xếp trên toàn bộ dữ liệu.
// Kiểm phần chung trên bảng dựng sẵn đặt trong một bảng nổi chặn lan sự kiện nhấp (như Leaflet): cột số (dấu −, khoảng trắng nghìn, toạ độ),
// cột chữ theo thứ tự tiếng Việt, cột ngày (dd/mm/yyyy và yyyy-mm-dd), ô trống luôn cuối, hàng «Tổng» giữ cuối, lần ba về thứ tự gốc, phím Enter,
// ô chọn trong tiêu đề không xếp, bảng khoá–giá trị và bảng có tiêu đề nhóm không bị đánh dấu, bảng vẽ lại giữ cách xếp, data-xem chỉ hiện N dòng
// đầu theo thứ tự đang xếp; rồi chạy Hồi quy chỉ số (cảnh giả lập của t_v323_dom.js): bảng vùng biến động xếp toàn bộ vùng (không chỉ dòng đang
// hiện), theo thời điểm, CSV theo đúng thứ tự, lần ba về mặc định; bảng theo xã xếp được; tiếng Nga.
const {ok, xong} = require("./kiemtra"), {moTrang, loiJS} = require("./trang"), fs = require("fs");
const s323 = fs.readFileSync(__dirname + "/t_v323_dom.js", "utf8"), a = s323.indexOf("E(`window.GEN = {"), b = s323.indexOf("  0`);", a) + 6;
(async () => {
  const {w, $, E, sleep, key, until, errs, blobs, docBlob} = moTrang({geoman: true});
  await until(() => E("MAN") && Object.keys(E("ST.diem")).length === 4, 8000, "manifest");
  ok(E("VERSION").localeCompare("3.30", undefined, {numeric: true}) >= 0, "bản " + E("VERSION"));
  // ---------- 1. bảng dựng sẵn
  const BANG = `<table id="tbA"><tr><th><input type="checkbox" id="chA"></th><th>#</th><th>tên</th><th>diện tích (ha)</th><th>toạ độ</th><th>ngày</th></tr>
    <tr><td><input type="checkbox"></td><td>1</td><td>Đông Hải</td><td>12.5</td><td>20.86925, 106.83228</td><td>16/09/2025</td></tr>
    <tr><td><input type="checkbox"></td><td>2</td><td>An Dương</td><td>−3.2</td><td>20.80000, 106.70000</td><td>01/01/2024</td></tr>
    <tr><td><input type="checkbox"></td><td>3</td><td>Ân Thi</td><td></td><td>21.00000, 106.90000</td><td>05/05/2025</td></tr>
    <tr><td><input type="checkbox"></td><td>4</td><td>Bình Minh</td><td>1 377.88</td><td>20.90000, 106.60000</td><td></td></tr>
    <tr><td><input type="checkbox"></td><td>5</td><td>Cát Bi</td><td>0.5</td><td>20.85000, 106.65000</td><td>2025-03-01</td></tr>
    <tr><td></td><td>Tổng</td><td></td><td>1387.68</td><td></td><td></td></tr></table>
    <table id="tbKV"><tr><th>khoá</th><td>giá trị 1</td></tr><tr><th>khoá 2</th><td>giá trị 2</td></tr><tr><th>khoá 3</th><td>3</td></tr></table>
    <table id="tbNhom"><tr><th>lớp</th><th>ha</th></tr><tr><td>a</td><td>1</td></tr><tr><th colspan="2">nhóm 2</th></tr><tr><td>b</td><td>2</td></tr><tr><td>c</td><td>3</td></tr></table>`;
  E(`window.__P = document.createElement("div"); __P.id = "xepThuP"; __P.className = "pn27"; document.body.appendChild(__P); L.DomEvent.disableClickPropagation(__P);
     __P.innerHTML = ${JSON.stringify(BANG)}; document.querySelector("#tbA tr:nth-child(3)").onclick = () => { window.__bamHang = (window.__bamHang || 0) + 1; }; 0`);
  await sleep(20);
  const th = t => [...$("tbA").rows[0].cells].find(c => c.textContent.trim() === t), ten = () => [...$("tbA").rows].slice(1).map(r => r.cells[2].textContent || r.cells[1].textContent);
  ok($("tbA").classList.contains("xep-duoc") && th("diện tích (ha)").dataset.xepC === "3" && /nhấp để sắp xếp/.test(th("tên").title) && !$("tbA").rows[0].cells[0].dataset.xepC
     && !$("tbKV").classList.contains("xep-duoc") && !$("tbNhom").classList.contains("xep-duoc"), "đánh dấu cột xếp được; ô chọn trong tiêu đề, bảng khoá–giá trị, bảng có tiêu đề nhóm thì không");
  th("diện tích (ha)").click(); await sleep(5);
  ok(ten().join() === "An Dương,Cát Bi,Đông Hải,Bình Minh,Ân Thi,Tổng" && th("diện tích (ha)").dataset.xepDang === "tang", "cột số tăng dần (dấu −, khoảng trắng nghìn); ô trống cuối; «Tổng» cuối: " + ten().join(", "));
  th("diện tích (ha)").click(); await sleep(5);
  ok(ten().join() === "Bình Minh,Đông Hải,Cát Bi,An Dương,Ân Thi,Tổng" && th("diện tích (ha)").dataset.xepDang === "giam", "lần hai giảm dần, ô trống vẫn cuối: " + ten().join(", "));
  th("diện tích (ha)").click(); await sleep(5);
  ok(ten().join() === "Đông Hải,An Dương,Ân Thi,Bình Minh,Cát Bi,Tổng" && !th("diện tích (ha)").dataset.xepDang, "lần ba về thứ tự gốc");
  th("tên").click(); await sleep(5);
  ok(ten().join() === "An Dương,Ân Thi,Bình Minh,Cát Bi,Đông Hải,Tổng", "cột chữ theo thứ tự tiếng Việt (A < Â < B < C < Đ): " + ten().join(", "));
  th("ngày").click(); await sleep(5);
  ok(ten().join() === "An Dương,Cát Bi,Ân Thi,Đông Hải,Bình Minh,Tổng", "cột ngày (dd/mm/yyyy và yyyy-mm-dd), ô trống cuối: " + ten().join(", "));
  th("toạ độ").focus(); th("toạ độ").dispatchEvent(new w.KeyboardEvent("keydown", {key: "Enter", bubbles: true})); await sleep(5);
  ok(ten().join() === "An Dương,Cát Bi,Đông Hải,Bình Minh,Ân Thi,Tổng" && th("toạ độ").dataset.xepDang === "tang", "phím Enter trên tiêu đề; cột toạ độ xếp theo số đầu: " + ten().join(", "));
  $("chA").click(); ok($("chA").checked && th("toạ độ").dataset.xepDang === "tang", "bấm ô chọn trong tiêu đề không làm xếp lại");
  [...$("tbA").rows].find(r => r.cells[2].textContent === "An Dương").click(); ok(E("window.__bamHang") === 1, "hàng dời chỗ vẫn giữ sự kiện nhấp của mô-đun");
  // vẽ lại giữ cách xếp
  E(`__P.innerHTML = ${JSON.stringify(BANG)}; 0`); await sleep(20);
  ok(ten().join() === "An Dương,Cát Bi,Đông Hải,Bình Minh,Ân Thi,Tổng" && th("toạ độ").dataset.xepDang === "tang", "bảng vẽ lại (cùng tiêu đề) tự xếp như lần trước");
  // data-xem
  E(`__P.innerHTML = '<table id="tbDai" data-xem="10"><tr><th>mã</th><th>giá trị</th></tr>' + Array.from({length: 60}, (_, i) => '<tr><td>m' + i + '</td><td>' + ((i * 37) % 60) + '</td></tr>').join("") + '</table>'; 0`);
  await sleep(20);
  const hien = () => [...$("tbDai").rows].slice(1).filter(r => r.style.display !== "none").map(r => +r.cells[1].textContent);
  ok(hien().length === 10 && /đang hiện 10 \/ 60 dòng/.test($("tbDai").nextElementSibling.textContent), "data-xem=10: hiện 10 / 60 dòng, có nút hiện tất cả");
  [...$("tbDai").rows[0].cells][1].click(); await sleep(5); [...$("tbDai").rows[0].cells][1].click(); await sleep(5);
  ok(hien().join() === "59,58,57,56,55,54,53,52,51,50", "xếp giảm dần: 10 dòng đang hiện là 10 giá trị lớn nhất của cả 60 dòng");
  $("tbDai").nextElementSibling.querySelector("button").click(); await sleep(5);
  ok(hien().length === 60 && /đang hiện cả 60 dòng/.test($("tbDai").nextElementSibling.textContent), "hiện tất cả 60 dòng; nút đổi thành thu gọn");
  E(`__P.remove(); 0`);
  // ---------- 2. Hồi quy chỉ số: vùng biến động
  E("setYear(2025)"); key("o"); await sleep(50); await until(() => E("VG.xa && VG.xa.length") === 2, 5000, "ranh giới xã"); key("o"); await sleep(20);
  E(s323.slice(a + 3, b - 3).replace(/\\\\/g, "\\"));
  $("bHQ").click(); await until(() => !$("hqP").hidden && $("hqVung").options.length > 2, 4000, "mở bảng hồi quy");
  const dat = (id, v) => { $(id).value = String(v); $(id).dispatchEvent(new w.Event("change")); };
  dat("hqVung", "tinh"); dat("hqLuoi", "300"); dat("hqA", 2019); dat("hqB", 2021); dat("hqVbdMin", "0");
  $("hqChay").click(); await until(() => /xong/.test($("hqTT").textContent) || /lỗi/.test($("hqTT").textContent), 60000, "tính hồi quy");
  E(`hqTab("vbd")`); await sleep(300);
  E(`(() => { const V = hqVbdDS(HQ.kq, hqKyDang()), d0 = V.ds[0];   // cảnh giả lập chỉ có một vùng lớn: nhân thêm 5 vùng (cùng điểm ảnh, khác diện tích, xã, a) để thử xếp
    for (let k = 1; k <= 5; k++) V.ds.push(Object.assign({}, d0, {id: k + 1, ha: d0.ha / (k + 1), haManh: d0.haManh / (k + 2), aTB: d0.aTB * k / 3, lat: d0.lat + k * 1e-4, xa: ["Bình", "An", "Cát", "Ân", "Đông"][k - 1], tg: undefined}));
    V.nGiam = V.ds.length; HQV.tok++; hqVbdVe(); })(); 0`); await sleep(100);
  const n = E("hqVbdDS(HQ.kq, hqKyDang()).ds.length"), tb = () => $("hqVbd").querySelector("table.hq-vbd"), ids = () => [...tb().querySelectorAll("tr[data-vid]")].map(r => +r.dataset.vid);
  ok(n >= 4 && tb().dataset.xep === "hqv" && tb().querySelectorAll("th[data-xep-c]").length === 8 && tb().classList.contains("xep-duoc"), `bảng vùng biến động (${n} vùng) xếp theo dữ liệu: 8 cột có thể xếp`);
  E(`HQV.xem = 2; hqVbdVe(); 0`); await sleep(20);
  const goc = ids(); ok(goc.join() === "1,2", "mặc định: diện tích giảm dần, chỉ hiện 2 dòng đầu (thử phân trang)");
  tb().querySelector('th[data-k="ha"]').click(); await sleep(30);
  const haMin = E("Math.min(...hqVbdDS(HQ.kq, hqKyDang()).ds.map(d => d.ha))"), r1 = E(`hqVbdDS(HQ.kq, hqKyDang()).ds.find(d => d.id === ${ids()[0]}).ha`);
  ok(ids().length === 2 && Math.abs(r1 - haMin) < 1e-12 && E("HQV.xep.k") === "ha" && tb().querySelector('th[data-k="ha"]').dataset.xepDang === "tang",
     `nhấp «ha»: xếp toàn bộ ${n} vùng tăng dần, dòng đầu là vùng nhỏ nhất (${r1.toFixed(4)} ha) dù chỉ hiện 2 dòng`);
  E(`HQV.xem = 50; hqVbdVe(); 0`); await sleep(20);
  const sapHa = ids(), nb = blobs.length; $("hqVbd").querySelector('[data-vbd="csv"]').click(); await until(() => blobs.length > nb, 20000, "CSV");
  await sleep(50); const csv = (await docBlob(blobs[blobs.length - 1])).replace(/^﻿/, "").trim().split(/\r?\n/), cId = csv[0].split(",").indexOf("id");
  ok(csv.slice(1).map(l => +l.split(",")[cId]).join() === sapHa.join(), "CSV xuất theo đúng thứ tự đang xếp");
  tb().querySelector('th[data-k="tg"]').click(); await until(() => E("HQV.xep && HQV.xep.k === 'tg'"), 20000, "xếp theo thời điểm"); await sleep(50);
  const tgs = E(`(() => { const D = hqVbdDS(HQ.kq, hqKyDang()).ds; return [...document.querySelectorAll("#hqVbd tr[data-vid]")].map(r => { const d = D.find(q => q.id === +r.dataset.vid); return d.tg && d.tg.ngSau ? d.tg.ngSau : ""; }); })()`);
  const coNgay = tgs.filter(Boolean), dauRong = tgs.indexOf("");
  ok(coNgay.length >= 1 && coNgay.every((t, i) => !i || t >= coNgay[i - 1]) && (dauRong < 0 || tgs.slice(dauRong).every(t => !t)), `nhấp «thời điểm»: tính thời điểm rồi xếp tăng dần theo ngày (${coNgay.length} vùng có ngày), vùng không có ngày xuống cuối`);
  tb().querySelector('th[data-k="tg"]').click(); await sleep(30); tb().querySelector('th[data-k="tg"]').click(); await sleep(30);
  ok(!E("HQV.xep") && ids().slice(0, 3).join() === "1,2,3" && !tb().querySelector("th[data-xep-dang]"), "lần ba về mặc định (diện tích giảm dần)");
  // bảng theo xã
  E(`hqTab("xa")`); await sleep(100);
  const tx = $("hqXa").querySelector("table");
  ok(!!tx && tx.dataset.xem === "40" && tx.classList.contains("xep-duoc"), "bảng theo xã: đủ các xã, data-xem 40, xếp được");
  // tiếng Nga
  E(`setLang("ru")`); await sleep(30); E(`hqTab("vbd")`); await sleep(100);
  ok(/сортировки/.test(tb().querySelector('th[data-k="ha"]').title) && /(3\.30)/.test(E("I18N.ru.__html.helpBody")), "tiếng Nga: gợi ý trên tiêu đề, trợ giúp");
  E(`setLang("vi")`);
  ok(errs.length === 0, loiJS(errs));
  xong();
})().catch(e => { console.error(e); process.exit(1); });
