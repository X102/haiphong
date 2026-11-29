// Bản 3.22.1: ô tìm nhận toạ độ chép từ mọi nơi. Dấu phút/giây bằng ký tự trông giống nhau (ʹ ʺ ʼ ˝ ᵒ, trước đây bị coi là chữ nên ô tìm
// chỉ hiện dòng "tìm trên toàn thế giới"), ký tự vô hình chép từ trang web, dấu trừ toán học, chữ bán cầu tiếng Nga đứng riêng (Google Earth Nga),
// «северной широты»; dán hai dòng vào ô tìm (ô một dòng tự bỏ xuống dòng làm dính số); dán hai dòng vào trang tạo điểm mẫu;
// danh sách gợi ý nổi trên nút điều khiển bên dưới (z-index); chữ thường vẫn là tên để tìm.
const {ok, xong} = require("./kiemtra"), {moTrang} = require("./trang");
const gan = (a, b, t) => a != null && b != null && Math.abs(a - b) <= t;
const LAT = 44 + 18 / 60 + 15 / 3600, LON = 47 + 3 / 60 + 14 / 3600;
(async () => {
  const {w, $, E, sleep, until} = moTrang({geoman: true, truoc: w => { w.DecompressionStream = DecompressionStream; }});
  await until(() => E("MAN") && Object.keys(E("ST.diem")).length === 4, 8000, "manifest");
  ok(E("VERSION").localeCompare("3.22.1", undefined, {numeric: true}) >= 0, "bản " + E("VERSION"));
  const doc = s => E(`(() => { try { const p = tdDoc(${JSON.stringify(s)}); return p ? {lat: p.lat, lon: p.lon, kieu: p.kieu} : null; } catch (e) { return {loi: e.message}; } })()`);
  const la = (s, lat, lon) => { const p = doc(s); return p && !p.loi && gan(p.lat, lat, 1e-9) && gan(p.lon, lon, 1e-9) ? p : (console.log("   ✗", JSON.stringify(s), JSON.stringify(p)), null); };

  // ---------- 1. bộ đọc
  ok(la(`44°18'15", 47°3'14`, LAT, LON) && la(`44°18'15"47°3'14"`, LAT, LON) && la(`44°18'15"\n\n47°3'14"`, LAT, LON), "dạng anh dán: có/không dấu phẩy, thiếu dấu giây cuối, dính nhau, hai dòng");
  ok(la("44°18ʹ15ʺ 47°3ʹ14ʺ", LAT, LON) && la("44°18ʼ15˝ 47°3ʼ14˝", LAT, LON) && la(`44ᵒ18'15" 47ᵒ3'14"`, LAT, LON) && la("44°18''15'' 47°3''14''", LAT, LON) && la("44°18′15″ 47°3′14″", LAT, LON),
     "dấu phút/giây bằng ký tự trông giống nhau: ʹ ʺ (chữ bổ trợ Unicode), ʼ ˝, ᵒ thay dấu độ, hai dấu phẩy đơn thay dấu giây, ′ ″");
  ok(la("\u200E44°18'15\"\u200E\u00A0\u200B47°3'14\"\uFEFF", LAT, LON) && la("\u221233.8688, 151.2093", -33.8688, 151.2093), "ký tự vô hình (LRM, ZWSP, BOM), khoảng trắng không ngắt; dấu trừ toán học (\u2212)");
  ok(la(`44°18'15.00"С 47° 3'14.00"В`, LAT, LON) && la("44°18′15″ северной широты 47°03′14″ восточной долготы", LAT, LON) && la("Ю 33.86 В 151.2", -33.86, 151.2) && la("44d18m15s N 47d3m14s E", LAT, LON),
     "chữ bán cầu tiếng Nga đứng riêng (С, В như Google Earth Nga; Ю), «северной широты, восточной долготы», dạng 44d18m15s");
  const ten = ["Thủy Nguyên", "Đông", "Lê Chân 2", "2019", "xã Tây", "Москва", "в 2019", "100m 200m"].map(doc);
  ok(ten.every(x => x === null), "chữ thường (tên xã, tên tiếng Nga, một số) vẫn không phải toạ độ: để ô tìm tìm theo tên");

  // ---------- 2. ô tìm: gõ, dán hai dòng
  $("xaTimB").click(); await sleep(30);
  const go = async s => { $("xaTim").value = s; $("xaTim").dispatchEvent(new w.Event("input")); await sleep(80); return $("xaGoiY").textContent; };
  let t = await go("44°18ʹ15ʺ, 47°3ʹ14ʺ");
  ok(/📍 44\.304167, 47\.053889/.test(t) && !/toàn thế giới/.test(t), "ô tìm: toạ độ có ʹ ʺ hiện 📍 44.304167, 47.053889, không còn chỉ dòng tìm toàn thế giới: " + t);
  const dan = s => { $("xaTim").value = ""; const e = new w.Event("paste", {bubbles: true, cancelable: true}); e.clipboardData = {getData: () => s}; $("xaTim").focus(); $("xaTim").setSelectionRange(0, 0); return $("xaTim").dispatchEvent(e); };
  let khongChan = dan("44.3041667\r\n\r\n47.0538889"); await sleep(120);
  ok(!khongChan && $("xaTim").value === "44.3041667 47.0538889" && /📍 44\.304167, 47\.053889/.test($("xaGoiY").textContent),
     "dán hai dòng số thập phân vào ô tìm: các dòng nối bằng dấu cách (không dính thành 44.304166747.05…), gợi ý đúng điểm: " + JSON.stringify($("xaTim").value));
  khongChan = dan(`44°18'15"\n\n47°3'14"`); await sleep(120);
  ok(!khongChan && /📍 44\.304167, 47\.053889/.test($("xaGoiY").textContent), "dán hai dòng độ-phút-giây: gợi ý đúng điểm");
  khongChan = dan("Thủy Nguyên"); await sleep(50);
  ok(khongChan, "dán một dòng: để trình duyệt tự dán như thường");
  await go(`44°18'15" 47°3'14"`);
  $("xaTim").dispatchEvent(new w.KeyboardEvent("keydown", {key: "Enter", bubbles: true})); await sleep(80);
  ok(gan(E("TD.p && TD.p.lat"), LAT, 1e-9) && gan(E("TD.p && TD.p.lon"), LON, 1e-9) && gan(E("map.getCenter().lat"), LAT, 1e-6), "Enter: bay tới 44°18'15\" 47°3'14\", đặt dấu điểm");

  // ---------- 3. danh sách gợi ý không bị che
  const ctl = $("xaTim").closest(".leaflet-control"), goc = $("xaTim").closest(".leaflet-top");
  const css = [...w.document.querySelectorAll("style")].map(s => s.textContent).join("\n");
  await go("Thủy"); await sleep(30);
  const moi = goc.classList.contains("td-moGoiY");
  $("xaGoiY").hidden = true; await sleep(30);
  ok(ctl.classList.contains("ctl23") && /\.leaflet-control\.ctl23\{z-index:1001\}/.test(css) && /\.leaflet-top\.leaflet-left\.td-moGoiY\{z-index:1002\}/.test(css) && moi && !goc.classList.contains("td-moGoiY"),
     "ô tìm có z-index 1001 (trên nút vẽ 800 cùng góc); khi danh sách mở, góc trái trên nổi trên các góc khác, đóng thì trả lại");

  // ---------- 4. dán hai dòng vào trang: tạo điểm mẫu
  const n0 = Object.keys(E("ST.diem")).length;
  E(`(() => { const e = new Event("paste", {bubbles: true, cancelable: true}); e.clipboardData = {getData: () => "44°18'15\\"\\n\\n47°3'14\\""}; document.body.dispatchEvent(e); })()`); await sleep(120);
  const ds = E("Object.values(ST.diem).map(p => [p.lat, p.lon])"), moiD = ds[ds.length - 1];
  ok(ds.length === n0 + 1 && gan(moiD[0], LAT, 1e-3) && gan(moiD[1], LON, 1e-3), "dán hai dòng độ-phút-giây vào trang (ngoài ô nhập): tạo điểm mẫu tại đúng toạ độ (" + (moiD || []).map(v => v.toFixed(5)).join(", ") + ")");
  xong();
})();
