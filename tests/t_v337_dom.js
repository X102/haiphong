// Bản 3.37: lún đất InSAR (InFORM). Manifest và COG giả do mk_fx337.py dựng bằng chính hàm của ô Colab.
const {execSync} = require("child_process"), fs = require("fs"), {ok, xong} = require("./kiemtra"), {moTrang, loiJS} = require("./trang");
if (!fs.existsSync("/tmp/fx/data/manifest337.json")) execSync("python3 " + __dirname + "/mk_fx337.py");
const gan = (a, b, t) => a != null && Math.abs(a - b) <= t;
(async () => {
  let ten = "manifest.json";
  const {w, $, E, sleep, until, errs} = moTrang({geoman: true, truoc: w => { const f = w.fetch; w.fetch = (u, o) => f(String(u).replace(/manifest\.json(\?.*)?$/, () => ten), o); }});
  w.DecompressionStream = DecompressionStream;
  await until(() => E("MAN"), 8000, "manifest");
  ok(/^3\.37/.test(E("VERSION")) && !!$("bIF") && $("bIF").textContent === "Lún đất", "bản 3.37, có nút Lún đất");
  $("bIF").click(); ok(!$("ifP").hidden && /chưa có dữ liệu InFORM/.test($("ifP").textContent), "bộ dữ liệu cũ chưa có InFORM: báo cách làm, không lỗi");
  ten = "manifest337.json"; await E("loadManifest()"); await sleep(100);
  ok($("ifP").querySelectorAll("[data-ifl]").length === 2 && /chưa kiểm chứng/.test($("ifP").textContent), "nạp manifest mới: bảng tự có hai lớp và lời cảnh báo");
  E("setYear(2025)"); const cb = $("ifP").querySelector('[data-ifl="insar_u"]'); cb.checked = true; cb.onchange(); await sleep(300);
  ok(E("!!OVL.insar_u.layer") && /không đổi theo năm/.test(E("OVL.insar_u.span.textContent")), "lớp cả thời kỳ vẫn hiện ở năm 2025");
  E("OVL.s2o && (OVL.s2o.on = true); buildOverlays()"); ok(E("OVL.insar_u.layer.options.zIndex") > 6, "lớp InSAR nằm trên ảnh Sentinel-2");
  ok(/mm\/năm/.test($("tmau").textContent), "thang màu có đơn vị mm/năm");
  const rows = await E("giaTriTai(L.latLng(20.92, 106.63))"), r = rows.find(q => /gần thẳng đứng/.test(q[0]));
  ok(r && gan(parseFloat(r[1].replace(",", ".").replace("−", "-")), -8, 0.1), "giá trị tại điểm ≈ -8 mm/năm: " + (r && r[1]));
  $("ifChon").click(); ok(E("IF.chon") && $("ifChon").classList.contains("on"), "bật chế độ bấm bản đồ");
  E(`map.fire("click", {latlng: L.latLng(20.92, 106.63)})`); await until(() => E("IF.d && IF.d.v"), 5000, "điểm");
  ok(/-8/.test($("ifD").textContent) && /cụm 1/.test($("ifD").textContent) && !$("ifTimB").disabled, "bảng điểm: tốc độ, cụm 1, nút tìm bật: " + $("ifD").textContent.trim().slice(0, 150));
  E(`map.setView([20.925, 106.595], 11, {animate: false})`); await sleep(100); const K = await E("ifTim()");
  const tai = (lo, la) => E(`(() => { const g = IF.kq.g, p = CORE.llToPix(g, ${lo}, ${la}); return IF.kq.c[Math.floor(p[1]) * g.w + Math.floor(p[0])]; })()`);
  ok(K && tai(106.64, 20.95) > 0.9, "nơi cùng loại (đông): cos " + tai(106.64, 20.95).toFixed(3)); ok(tai(106.55, 20.9) < 0, "nơi khác loại (tây): cos " + tai(106.55, 20.9).toFixed(3));
  ok(Number.isNaN(tai(106.595, 20.92)), "dải không có điểm đo: trống"); ok(E("!!IF.lop"), "lớp tương đồng trên bản đồ");
  const s = E("ifThongKe(IF.kq, 0.8)"), haD = (106.66 - 106.598) * 111.32 * Math.cos(20.925 * Math.PI / 180) * .11 * 110.6 * 100;
  ok(gan(s.ha / haD, 1, 0.06), `diện tích giống ${Math.round(s.ha)} ha, đáp án ≈ ${Math.round(haD)} ha`); ok(gan(s.u, -8, 0.1), "trung vị tốc độ nơi giống ≈ -8");
  $("ifNg").value = "0.98"; $("ifNg").oninput({target: $("ifNg")}); ok(E("ifThongKe(IF.kq, IF.o.ng).ha") <= s.ha && $("ifNgT").textContent === "0.98", "kéo ngưỡng: tính lại ngay");
  E(`window.TAI = []; v28Tai = (t, b) => TAI.push([t, b.byteLength || b.length])`); $("ifTif").click(); ok(E("TAI.length") === 1 && /inform_tuong_dong_des91.*\.tif$/.test(E("TAI[0][0]")), "xuất GeoTIFF: " + E("TAI[0][0]"));
  await E("ifDiem({lat: 20.92, lng: 106.5971})"); ok(E("IF.d.v") && E("IF.d.xa") > 50 && E("IF.d.xa") < 260 && E("IF.d.lng") > 106.598 && /cách chỗ bấm/.test($("ifD").textContent), "bấm cạnh ô có dữ liệu: lấy ô gần nhất, cách " + E("IF.d.xa") + " m"); await E("ifTim()");
  await E("ifDiem({lat: 20.92, lng: 106.595})"); ok(!E("IF.d.v") && $("ifTimB").disabled && /không có điểm đo/.test($("ifTT").textContent) && !E("IF.lop"), "bấm chỗ không có điểm đo: báo rõ, tắt nút tìm, bỏ kết quả cũ");
  $("ifSp").value = "asc55"; await $("ifSp").onchange({target: $("ifSp")}); await until(() => E("IF.d.sp") === "asc55", 3000, "đổi quỹ đạo"); ok(true, "đổi quỹ đạo: đọc lại điểm");
  E(`VG.mode = VG.mode || null`); const d = await E("lopAt({x: 1, y: 2, lon: 106.63, lat: 20.92})"); ok(d.insar_cum && d.insar_cum.map[2021] === 1, "dải lớp theo năm đọc được cụm (không vỡ công cụ cũ)");
  for (const l of ["ru", "en"]) { E(`setLang("${l}")`); await sleep(60); ok(!/[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i.test($("ifP").textContent.replace(/[\s\S]*?(?=Orbit|Орбита)/, "").replace(/<option[\s\S]*/, "").slice(0, 60)) && $("bIF").textContent === (l === "ru" ? "Оседание" : "Subsidence"), "dịch " + l); }
  ok(E("[...T_MISS]").filter(x => /InFORM|InSAR|cụm|tương tự|giống|Lún|quỹ đạo/i.test(x)).length === 0, "không sót khoá dịch: " + E("[...T_MISS]").filter(x => /InFORM|InSAR|cụm|tương tự|giống|Lún|quỹ đạo/i.test(x)).join(" | "));
  E(`setLang("vi")`); $("ifDong").click(); ok($("ifP").hidden && !E("IF.chon") && !E("IF.dau"), "đóng bảng: dọn lớp, dấu điểm, chế độ bấm"); ok(errs.length === 0, loiJS(errs)); xong();
})();
