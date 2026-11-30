// Bản 3.22.1 (lỗi anh Hiển gặp 30/11/2026): đã chọn nguồn Sentinel-5P (hoặc Sentinel-3) trong Giám sát toàn diện rồi mở lại trang
// -> lúc mở trang hộp Giám sát được vẽ trước khi bản 3.22 khai báo các nguồn này, gsVeNam lỗi "reading 'nam0'", mọi mã từ bản 3.21.1 trở đi
// không chạy: hộp Giám sát trống (phạm vi, nguồn, năm, chỉ số), mất nguồn thêm, khoá Copernicus, đường bờ, ô tìm toạ độ...
// Bài thử: nguồn đã lưu là s5p (và một nguồn lạ trong danh sách nguồn thêm) -> trang mở không lỗi, hộp Giám sát đủ, giữ đúng nguồn s5p;
// nguồn đã lưu không tồn tại -> về Sentinel-2.
const {ok, xong} = require("./kiemtra"), {moTrang, loiJS} = require("./trang");
const mo = async (gs) => {
  const P = moTrang({geoman: true, truoc: w => { w.DecompressionStream = DecompressionStream; w.localStorage.setItem("laymau_hp_gs_v1", JSON.stringify(gs)); }});
  await P.until(() => P.E("typeof MAN !== 'undefined' && MAN") && Object.keys(P.E("ST.diem")).length === 4, 8000, "manifest");
  await P.sleep(300); return P;
};
(async () => {
  // ---------- 1. nguồn đã lưu: Sentinel-5P (khai báo ở bản 3.22, nạp sau Giám sát 3.21)
  let P = await mo({nguon: "s5p", dsNg: ["s1", "khong_co"], buoc: "thang", A: 2019, B: 2024, gop: ["tb"], cs: ["S5P_NO2", "S5P_CO"]});
  let {E, $, errs} = P;
  ok(errs.length === 0, "mở trang với nguồn đã lưu là Sentinel-5P: " + loiJS(errs));
  ok(E("GS_NG.s5p ? 1 : 0") === 1 && E("typeof SH === 'object' ? 1 : 0") === 1 && !!$("gsNgThem") && $("gsNgThem").querySelectorAll("input").length >= 8 && !!$("shKhoaB"),
     "mã bản 3.21.3 và 3.22 vẫn chạy: có nguồn Sentinel-5P, ô nguồn thêm, nút khoá Copernicus");
  await E("gsMo(true)"); await P.sleep(300);
  ok($("gsNguon").value === "s5p" && $("gsA").options.length > 0 && $("gsVung").options.length > 0 && $("gsCS").querySelectorAll("input").length > 10,
     `hộp Giám sát đủ: nguồn ${$("gsNguon").value}, ${$("gsA").options.length} năm, ${$("gsVung").options.length} phạm vi, ${$("gsCS").querySelectorAll("input").length} chỉ số`);
  ok(JSON.stringify(E("GS.o.dsNg")) === JSON.stringify(["s1"]) && E("gsDsNg(GS.o).join()") === "s5p,s1" && $("gsCS").querySelector('input[value="S5P_NO2"]').checked,
     "giữ nguồn thêm hợp lệ (s1), bỏ nguồn lạ; chỉ số Sentinel-5P đã chọn vẫn được tích");
  ok(E("typeof tdSach === 'function' && $('xaTim') ? 1 : 0") === 1 && (await E("(async () => { $('xaTimB').click(); $('xaTim').value = \"44°18ʹ15ʺ 47°3ʹ14ʺ\"; $('xaTim').dispatchEvent(new Event('input')); await new Promise(r => setTimeout(r, 80)); return $('xaGoiY').textContent; })()")).includes("44.304167"),
     "ô tìm toạ độ (bản 3.21.1, 3.22.1) chạy");
  P.w.close();

  // ---------- 2. nguồn đã lưu không còn tồn tại
  P = await mo({nguon: "nguon_cu_da_bo", dsNg: [], buoc: "nam", A: 2019, B: 2024});
  ({E, $, errs} = P);
  await E("gsMo(true)"); await P.sleep(300);
  ok(errs.length === 0 && E("GS.o.nguon") === "s2" && $("gsNguon").value === "s2" && $("gsA").options.length > 0, "nguồn đã lưu không còn: về Sentinel-2, không lỗi: " + loiJS(errs));
  xong();
})();
