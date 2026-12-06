// Bản 3.35: mã nối của bản ứng dụng máy tính (desktop/src-tauri/src/shim.js) chạy trước trang, với cầu nối Tauri giả.
// Kiểm: tải tệp kiểu download() của trang (blob, thu hồi sau 0,5 s) thành lệnh luu_tep với đúng byte và tên (cả tên có dấu);
// thẻ a data: URL; a.dispatchEvent; window.open và a target=_blank ra ngoài thành mo_lien_ket; liên kết nội bộ không bị chặn;
// service worker không đăng ký; phần PWA biết đã là ứng dụng; báo lỗi khi Rust trả lỗi; người dùng bấm Huỷ.
const {ok, xong} = require("./kiemtra"), fs = require("fs"), path = require("path");
const {JSDOM} = require((process.env.NM || "/tmp/nt/node_modules") + "/jsdom");
const SHIM = fs.readFileSync(path.join(__dirname, "..", "desktop", "src-tauri", "src", "shim.js"), "utf8");
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const goi = [], tra = {luu_tep: () => "/home/u/Downloads/x", mo_lien_ket: () => null, thong_tin: () => ({phien_ban: "3.35.0", he_dieu_hanh: "linux", kien_truc: "x86_64"})};
  const html = `<!doctype html><html lang="vi"><head><script>
    var PWA = window.PWA = {standalone: false, coTheCai: true, hoan: {}, ve: function () { document.getElementById("bCai").hidden = !!PWA.standalone; }};
    window.SW = "chua"; if (window.ServiceWorkerContainer && navigator.serviceWorker) navigator.serviceWorker.register("sw.js").then(function () { SW = "da"; }, function () { SW = "tu_choi"; });
  </script></head><body><button id="bCai">Cài ứng dụng</button><a id="noi" href="#muc">nội bộ</a><a id="ngoai" href="https://x102.github.io/haiphong" target="_blank">ngoài</a><div id="muc"></div>
  <script>
    var THONG = []; function msg(t, k) { THONG.push([k, t]); }
    function download(name, text, type) { var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], {type: type || "text/plain"}));
      a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
  </script></body></html>`;
  const dom = new JSDOM(html, {url: "https://tauri.localhost/index.html", runScripts: "dangerously", pretendToBeVisual: true,
    beforeParse(w) {
      w.ServiceWorkerContainer = function () {}; w.ServiceWorkerContainer.prototype.register = () => Promise.resolve({});
      Object.defineProperty(w.navigator, "serviceWorker", {value: new w.ServiceWorkerContainer(), configurable: true});
      w.Blob.prototype.arrayBuffer = w.Blob.prototype.arrayBuffer || function () { return new Promise(r => { const f = new w.FileReader(); f.onload = () => r(f.result); f.readAsArrayBuffer(this); }); };
      w.URL.createObjectURL = () => "blob:https://tauri.localhost/" + Math.random().toString(36).slice(2); w.URL.revokeObjectURL = () => {};
      w.fetch = async u => { const m = /^data:[^,]*?(;base64)?,(.*)$/.exec(u); const b = m[1] ? Buffer.from(m[2], "base64") : Buffer.from(decodeURIComponent(m[2])); return {arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length)}; };
      w.__TAURI_INTERNALS__ = {invoke(lenh, doiSo, tuyChon) { goi.push({lenh, doiSo, tuyChon}); const f = tra[lenh]; try { return Promise.resolve(f ? f(doiSo, tuyChon) : null); } catch (e) { return Promise.reject(e); } }};
      w.eval(SHIM);
    }});
  const w = dom.window, d = w.document;
  await sleep(80);

  ok(w.__HP_UNG_DUNG__ && d.documentElement.getAttribute("data-ung-dung") === "1" && w.PWA.standalone && d.getElementById("bCai").hidden && w.__HP_UNG_DUNG__.heDieuHanh === "linux",
    "đã là ứng dụng: PWA.standalone, nút Cài ẩn, thông tin hệ điều hành");
  ok(w.SW === "tu_choi", "service worker không được đăng ký (" + w.SW + ")");

  // 1. download() của trang: blob bị thu hồi sau 0,5 s nhưng hộp lưu có thể mở lâu hơn
  goi.length = 0; w.download("vùng biến động 2019-2021.csv", "\uFEFFa,b\r\n1,2", "text/csv");
  await sleep(700);
  const g = goi.find(x => x.lenh === "luu_tep");
  const byte = g && Buffer.from(g.doiSo).toString("utf8");
  ok(g && g.doiSo instanceof w.Uint8Array && byte === "\uFEFFa,b\r\n1,2" && decodeURIComponent(g.tuyChon.headers["x-ten"]) === "vùng biến động 2019-2021.csv" && /^[\x21-\x7e]+$/.test(g.tuyChon.headers["x-ten"]),
    "download() → luu_tep: dữ liệu nhị phân đúng từng byte, tên có dấu mã hoá ASCII trong tiêu đề");
  ok(w.THONG.some(t => t[0] === "ok" && /Đã lưu: \/home\/u\/Downloads\/x/.test(t[1])), "báo đã lưu qua ô thông báo của trang");

  // 2. data: URL và dispatchEvent
  goi.length = 0; const a = d.createElement("a"); a.href = "data:image/png;base64," + Buffer.from([137, 80, 78, 71]).toString("base64"); a.download = "ban_do.png"; d.body.appendChild(a);
  a.dispatchEvent(new w.MouseEvent("click", {bubbles: true, cancelable: true, button: 0})); await sleep(50);
  const g2 = goi.find(x => x.lenh === "luu_tep");
  ok(g2 && Array.from(g2.doiSo).join() === "137,80,78,71" && decodeURIComponent(g2.tuyChon.headers["x-ten"]) === "ban_do.png", "a data: + dispatchEvent → luu_tep đúng byte PNG");

  // 3. liên kết ngoài
  goi.length = 0; const r = w.open("https://earth.google.com/web/@20.8,106.7,0a", "_blank", "noopener"); await sleep(20);
  ok(r === null && goi.some(x => x.lenh === "mo_lien_ket" && x.doiSo.url.startsWith("https://earth.google.com/")), "window.open ra ngoài → mo_lien_ket");
  goi.length = 0; d.getElementById("ngoai").click(); await sleep(20);
  ok(goi.length === 1 && goi[0].lenh === "mo_lien_ket" && goi[0].doiSo.url === "https://x102.github.io/haiphong", "a target=_blank → mo_lien_ket");
  goi.length = 0; d.getElementById("noi").click(); await sleep(20);
  ok(goi.length === 0 && w.location.hash === "#muc", "liên kết nội bộ chạy bình thường");

  // 4. Rust trả lỗi, người dùng bấm Huỷ
  tra.luu_tep = () => { throw new Error("không ghi được /x: Permission denied"); }; w.THONG.length = 0;
  w.download("a.txt", "x"); await sleep(50);
  ok(w.THONG.some(t => t[0] === "er" && /Không lưu được tệp: không ghi được/.test(t[1])), "lỗi ghi tệp hiện ra ô thông báo");
  tra.luu_tep = () => null; w.THONG.length = 0; const truoc = w.__HP_UNG_DUNG__.daLuu;
  w.download("a.txt", "x"); await sleep(50);
  ok(w.THONG.length === 0 && w.__HP_UNG_DUNG__.daLuu === truoc, "bấm Huỷ: không báo gì");

  // 5. tiếng Nga
  d.documentElement.lang = "ru"; tra.luu_tep = () => "C:\\Users\\u\\Downloads\\x.csv"; w.THONG.length = 0;
  w.download("x.csv", "1"); await sleep(50);
  ok(w.THONG.some(t => /^Сохранено: C:\\Users/.test(t[1])), "thông báo tiếng Nga");
  w.close();

  // 6. trang geoportal thật chạy cùng mã nối (cần máy chủ dữ liệu giả ở cổng 8765 như các bài thử trang khác)
  const {moTrang, loiJS} = require("./trang"), goi2 = [];
  const T = moTrang({truoc(w2) {
    w2.Blob.prototype.arrayBuffer = w2.Blob.prototype.arrayBuffer || function () { return new Promise(r => { const f = new w2.FileReader(); f.onload = () => r(f.result); f.readAsArrayBuffer(this); }); };
    w2.__TAURI_INTERNALS__ = {invoke(lenh, doiSo, tuyChon) { goi2.push({lenh, doiSo, tuyChon}); return Promise.resolve(lenh === "luu_tep" ? "/tmp/x" : lenh === "thong_tin" ? {phien_ban: "3.35.0", he_dieu_hanh: "windows"} : null); }};
    w2.eval(SHIM);
  }});
  await T.until(() => T.E("MAN") && Object.keys(T.E("ST.diem")).length === 4, 8000, "manifest");
  await T.sleep(200);
  ok(T.E("PWA.standalone === true && document.getElementById('bCai').hidden && document.documentElement.dataset.heDieuHanh === 'windows'"), "trang thật: đã là ứng dụng, ẩn nút Cài");
  goi2.length = 0; T.E(`download("diem_mau.csv", "\\uFEFFid,lop\\r\\n1,2", "text/csv")`); await T.sleep(100);
  const g3 = goi2.find(x => x.lenh === "luu_tep");
  ok(g3 && Buffer.from(g3.doiSo).toString("utf8") === "\uFEFFid,lop\r\n1,2", "trang thật: download() của trang đi qua luu_tep");
  goi2.length = 0; T.E(`window.open("https://www.google.com/maps/@20.86,106.68,15z", "_blank", "noopener")`); await T.sleep(30);
  ok(goi2.some(x => x.lenh === "mo_lien_ket"), "trang thật: mở bản đồ ngoài qua mo_lien_ket");
  ok(T.errs.length === 0, loiJS(T.errs));
  xong();
})();
