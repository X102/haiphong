/* HP Geoportal, bản ứng dụng máy tính (Tauri 2). Tệp này được Rust nạp làm initialization_script nên chạy trước mọi mã của trang.
   1) Lưu tệp: trang web tải tệp bằng thẻ <a download> trỏ tới blob: hoặc data:. WKWebView (macOS) không tải được blob:, còn mỗi
      webview xử lý tải xuống một kiểu, nên ở đây mọi lần tải như vậy đều đổi thành hộp «Lưu thành…» của hệ điều hành; dữ liệu
      gửi sang Rust nguyên dạng nhị phân (không qua JSON) rồi Rust ghi xuống đĩa.
   2) Liên kết ra ngoài (window.open, thẻ a target=_blank) mở bằng trình duyệt mặc định của máy.
   3) Không đăng ký service worker; báo cho phần PWA của trang biết đây đã là ứng dụng để ẩn nút «Cài ứng dụng». */
(function () {
  "use strict";
  if (window.__HP_UNG_DUNG__) return;
  var UD = window.__HP_UNG_DUNG__ = {phienBan: null, heDieuHanh: null, daLuu: 0};

  var CHU = {
    vi: {luu: "Đã lưu: ", loiLuu: "Không lưu được tệp: ", loiMo: "Không mở được liên kết: "},
    ru: {luu: "Сохранено: ", loiLuu: "Не удалось сохранить файл: ", loiMo: "Не удалось открыть ссылку: "},
    en: {luu: "Saved: ", loiLuu: "Could not save the file: ", loiMo: "Could not open the link: "}
  };
  function chu(k) {
    var l = (document.documentElement.getAttribute("lang") || navigator.language || "vi").slice(0, 2).toLowerCase();
    return (CHU[l] || CHU.vi)[k];
  }
  function bao(s, loi) {                                   // dùng ô thông báo của trang nếu có
    try { if (typeof window.msg === "function") { window.msg(s, loi ? "er" : "ok", loi ? 0 : 4000); return; } } catch (e) { /* trang chưa sẵn sàng */ }
    if (loi) console.error(s); else console.log(s);
  }
  function goi(lenh, doiSo, tuyChon) {                     // gọi lệnh Rust; cầu nối có thể được nạp sau tệp này nên tra lúc gọi
    var T = window.__TAURI_INTERNALS__;
    if (!T || typeof T.invoke !== "function") return Promise.reject(new Error("không có cầu nối Tauri"));
    return T.invoke(lenh, doiSo, tuyChon);
  }
  function noiBo(u) { try { return new URL(u, location.href).origin === location.origin; } catch (e) { return false; } }

  /* ---------- 1. lưu tệp ---------- */
  var BLOB = new Map(), tao = URL.createObjectURL, huy = URL.revokeObjectURL;
  URL.createObjectURL = function (o) { var u = tao.call(URL, o); if (typeof Blob !== "undefined" && o instanceof Blob) BLOB.set(u, o); return u; };
  URL.revokeObjectURL = function (u) {                     // trang thu hồi sau 0,5 – 4 s; giữ thêm để kịp đọc khi hộp lưu đang mở
    setTimeout(function () { BLOB.delete(u); huy.call(URL, u); }, 120000);
  };
  function duLieu(href) {
    var b = BLOB.get(href);
    if (b) return b.arrayBuffer();
    return fetch(href).then(function (r) { return r.arrayBuffer(); });
  }
  function tenMacDinh(href) { var m = /^data:([\w.+-]+)\/([\w.+-]+)/.exec(href); return "tep" + (m ? "." + m[2].replace(/^svg\+xml$/, "svg") : ""); }
  function luu(ten, href) {
    return duLieu(href).then(function (ab) {
      return goi("luu_tep", new Uint8Array(ab), {headers: {"x-ten": encodeURIComponent(ten || tenMacDinh(href))}});
    }).then(function (duong) {
      if (duong) { UD.daLuu++; bao(chu("luu") + duong); }
      return duong;
    }).catch(function (e) { bao(chu("loiLuu") + ((e && e.message) || e), true); return null; });
  }
  UD.luu = luu;

  /* ---------- 2. liên kết ra ngoài ---------- */
  function moNgoai(u) {
    return goi("mo_lien_ket", {url: String(u)}).catch(function (e) { bao(chu("loiMo") + ((e && e.message) || e), true); });
  }
  UD.moNgoai = moNgoai;

  function xuLyNeo(a, ev) {                                // true nếu đã xử lý thay trình duyệt
    var href = a.href || "";
    if (a.hasAttribute("download") && /^(blob|data):/i.test(href)) {
      if (ev) ev.preventDefault();
      luu(a.getAttribute("download") || tenMacDinh(href), href); return true;
    }
    if (/^(https?|mailto):/i.test(href) && !noiBo(href) && (a.target === "_blank" || a.hasAttribute("download"))) {
      if (ev) ev.preventDefault();
      moNgoai(href); return true;
    }
    return false;
  }
  var bam0 = HTMLAnchorElement.prototype.click;            // trang gọi a.click() trên thẻ chưa gắn sự kiện
  HTMLAnchorElement.prototype.click = function () { if (!xuLyNeo(this, null)) return bam0.apply(this, arguments); };
  document.addEventListener("click", function (ev) {       // người dùng bấm thẳng vào liên kết
    var a = ev.target && ev.target.closest ? ev.target.closest("a[href]") : null;
    if (a && !ev.defaultPrevented && ev.button === 0) xuLyNeo(a, ev);
  }, true);
  var mo0 = window.open;
  window.open = function (u) {
    var s = u == null ? "" : String(u);
    if (/^(https?|mailto):/i.test(s) && !noiBo(s)) { moNgoai(s); return null; }
    return mo0.apply(window, arguments);
  };

  /* ---------- 3. không dùng service worker, đã là ứng dụng ---------- */
  try {
    if (window.ServiceWorkerContainer) ServiceWorkerContainer.prototype.register = function () { return Promise.reject(new Error("ứng dụng máy tính không dùng service worker")); };
  } catch (e) { /* webview không có service worker */ }
  window.addEventListener("DOMContentLoaded", function () {
    document.documentElement.setAttribute("data-ung-dung", "1");
    var P = window.PWA; if (P) { P.standalone = true; P.coTheCai = false; P.hoan = null; if (typeof P.ve === "function") P.ve(); }
    goi("thong_tin").then(function (t) { if (!t) return; UD.phienBan = t.phien_ban; UD.heDieuHanh = t.he_dieu_hanh; document.documentElement.setAttribute("data-he-dieu-hanh", t.he_dieu_hanh); }).catch(function () {});
  });
})();
