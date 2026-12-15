/* =============================== BẢN 3.35.1: GIẢI NÉN Ô COG KHÔNG BAO GIỜ TREO =============================== */
/* Bản 3.2.1 giải nén ô COG trong các luồng phụ bằng Pool của geotiff.js 2.1.3. Khi một ô tải về bị hỏng (dữ liệu cụt hoặc sai do
   mạng, máy chủ), mã giải nén deflate trong luồng phụ ném lỗi «Cannot read properties of undefined (reading 'buffer')» nhưng không
   trả lời, nên lời hứa ở luồng chính chờ mãi: tìm cảnh, ghép ảnh, đọc tại điểm đứng ở «đang tìm…» (báo lỗi 15/12/2026, đã tái hiện
   trên Chrome bằng một ô cụt một nửa). Ở đây:
   1) tự quản các luồng phụ, chạy đúng mã giải nén của geotiff.js (lấy lúc Pool tạo luồng) nhưng bọc thêm một lớp để luồng phụ luôn
      trả lời, được hoặc lỗi; mỗi luồng làm một ô một lúc, quá HAN mili giây thì bỏ luồng, tạo luồng mới và báo lỗi ô đó;
   2) ô 0 byte (ô thưa của GDAL, toàn không dữ liệu) trả về ô toàn 0 mà không giải nén;
   3) ô giải nén lỗi thì tải lại đúng đoạn byte của ô thẳng từ máy chủ một lần, không qua bộ đệm khối (khối 64 KiB dùng chung với
      các ô bên cạnh nên không xoá); ô tải hỏng «Request failed» cũng thử lại một lần như cách cũ; vẫn lỗi thì báo lỗi lên trên để
      cảnh đó bị bỏ qua (các chỗ gọi đều đã bắt lỗi), không treo;
   4) không tạo được luồng phụ (trình duyệt cũ, trang thử) thì giải nén ở luồng chính, lỗi cũng thành lỗi chứ không treo. */
var GIAI = (function () {
  var HAN = 30000;                                      // giới hạn giải nén một ô (ms); bình thường dưới 0,2 s
  var NGUON = null, luong = [], hang = [], so = 0, chinh = true, demLoi = 0, daBao = false, sanSang = null, loiLuong = 0;
  /* lớp bọc chạy trước mã của geotiff.js trong luồng phụ: mọi trình nghe "message" lỗi (ném ra hoặc lời hứa bị từ chối) đều trả lời {id, loi} */
  var DAU = "(function(){var g=self.addEventListener;self.addEventListener=function(t,f,o){if(t===\"message\"&&typeof f===\"function\"){var h=f;" +
    "f=function(e){var id=e&&e.data?e.data.id:null;function bao(x){try{self.postMessage({id:id,loi:String(x&&x.message||x)})}catch(_){}}" +
    "try{var r=h.call(this,e);if(r&&typeof r.then===\"function\")r.then(null,bao)}catch(x){bao(x)}}}return g.call(self,t,f,o)}})();\n";

  function loiGiai(m) { var e = new Error("ô ảnh hỏng, không giải nén được: " + m); e.giaiNen = true; return e; }
  function oRong(fd) {                                  // ô toàn 0 đúng cỡ (ô thưa)
    var tw = fd.TileWidth || fd.ImageWidth, th = fd.TileLength || fd.RowsPerStrip || fd.ImageLength, bps = fd.BitsPerSample || [8];
    var n = fd.PlanarConfiguration === 2 ? 1 : (fd.SamplesPerPixel || 1), bit = 0;
    for (var i = 0; i < n; i++) bit += bps[i] != null ? bps[i] : bps[0];
    return new ArrayBuffer(Math.ceil(tw * th * bit / 8));
  }
  function giaiChinh(fd, buf) {                         // giải nén ở luồng chính
    return GeoTIFF.getDecoder(fd).then(function (d) { return d.decode(fd, buf); })
      .then(function (r) { if (!r || r.byteLength == null) throw new Error("kết quả rỗng"); return r; },
            function (e) { throw loiGiai(e && e.message || e); })
      .catch(function (e) { throw e && e.giaiNen ? e : loiGiai(e && e.message || e); });
  }
  function layNguon() {                                 // mã luồng phụ của geotiff.js: Pool tạo luồng bằng URL.createObjectURL(new Blob([mã]))
    return new Promise(function (ok) {
      var goc = URL.createObjectURL, xong = false, p = null;
      var tra = function (s) { if (xong) return; xong = true; URL.createObjectURL = goc; ok(s); };
      URL.createObjectURL = function (b) {
        var u = goc.apply(URL, arguments);
        if (!xong && typeof Blob !== "undefined" && b instanceof Blob && /javascript/.test(b.type || "")) {
          URL.createObjectURL = goc;
          b.text().then(function (s) { tra(/decodeBlock/.test(s) && /addEventListener\(\s*["']message/.test(s) ? s : null); }, function () { tra(null); });
        }
        return u;
      };
      try { p = new GeoTIFF.Pool(1); } catch (e) { tra(null); return; }
      Promise.resolve(p._awaitingDecoder).then(function () { setTimeout(function () { try { p.destroy(); } catch (e) { /* đã đóng */ } }, 0); });
      setTimeout(function () { tra(null); }, 8000);
    });
  }
  function taoLuong() {
    var L = {w: new Worker(URL.createObjectURL(new Blob([DAU + NGUON], {type: "application/javascript"}))), viec: null, gio: 0};
    L.w.onmessage = function (e) {
      var v = L.viec, d = e.data || {}; if (!v || d.id !== v.id) return;
      clearTimeout(L.gio); L.viec = null;
      if (d.loi != null) v.loi(loiGiai(d.loi)); else if (!d.decoded || d.decoded.byteLength == null) v.loi(loiGiai("kết quả rỗng")); else v.ok(d.decoded);
      chay();
    };
    L.w.onerror = function (e) {                        // lỗi ngoài trình nghe (không chạy được mã luồng phụ...): quá 8 lần thì thôi dùng luồng phụ
      if (e && e.preventDefault) e.preventDefault();
      if (++loiLuong > 8) { luong.forEach(function (M) { clearTimeout(M.gio); try { M.w.terminate(); } catch (x) { /* bỏ */ } var v = M.viec; M.viec = null; if (v && M !== L) giaiChinh(v.fd, v.sao).then(v.ok, v.loi); }); luong = []; thay(L, "luồng giải nén gặp lỗi"); }
      else thay(L, "luồng giải nén gặp lỗi");
    };
    return L;
  }
  function thay(L, lyDo) {                              // luồng lỗi hoặc quá giờ: bỏ, tạo luồng mới; việc đang làm giải nén lại ở luồng chính
    clearTimeout(L.gio); var v = L.viec; L.viec = null;
    try { L.w.terminate(); } catch (e) { /* đã dừng */ }
    var i = luong.indexOf(L);
    if (i >= 0) { try { luong[i] = taoLuong(); } catch (e) { luong.splice(i, 1); } }
    if (v) giaiChinh(v.fd, v.sao).then(v.ok, function (e) { v.loi(loiGiai(lyDo + "; " + e.message)); });   // lỗi của luồng, không phải của dữ liệu: giải nén bản sao ở luồng chính
    if (!luong.length) { chinh = true; hang.splice(0).forEach(function (x) { giaiChinh(x.fd, x.buf).then(x.ok, x.loi); }); }
    chay();
  }
  function chay() {
    for (var i = 0; i < luong.length && hang.length; i++) {
      var L = luong[i]; if (L.viec) continue;
      var v = hang.shift(); L.viec = v;
      L.gio = setTimeout(thay.bind(null, L, "giải nén một ô quá " + HAN / 1000 + " s"), HAN);
      try { L.w.postMessage({fileDirectory: v.fd, buffer: v.buf, id: v.id}, [v.buf]); }
      catch (e) { clearTimeout(L.gio); L.viec = null; v.loi(loiGiai(e && e.message || e)); }
    }
  }
  function khoiDong() {
    if (sanSang) return sanSang;
    sanSang = (async function () {
      if (typeof GeoTIFF === "undefined" || !GeoTIFF.Pool || typeof Worker === "undefined" || typeof Blob === "undefined" ||
          (typeof window !== "undefined" && window.KHONG_POOL)) return;
      NGUON = await layNguon(); if (!NGUON) return;
      var n = Math.min(4, Math.max(1, ((typeof navigator !== "undefined" && navigator.hardwareConcurrency) || 4) - 1));
      try { for (var i = 0; i < n; i++) luong.push(taoLuong()); chinh = false; } catch (e) { luong.forEach(function (L) { try { L.w.terminate(); } catch (x) { /* bỏ */ } }); luong = []; }
    })().catch(function () { chinh = true; });
    return sanSang;
  }
  function decode(fd, buf) {
    if (!buf || !buf.byteLength) return Promise.resolve(oRong(fd));
    return khoiDong().then(function () {
      if (chinh || !luong.length) return giaiChinh(fd, buf);
      return new Promise(function (ok, loi) { hang.push({id: ++so, fd: fd, buf: buf, sao: buf.slice(0), ok: ok, loi: loi}); chay(); });   // bản sao: buf chuyển hẳn sang luồng phụ
    });
  }
  function baoMotLan() {
    if (daBao) return; daBao = true;
    try { if (typeof msg === "function" && typeof T === "function") msg(T("một số ô ảnh tải về bị hỏng (do mạng hoặc máy chủ): đã tải lại; cảnh nào vẫn hỏng thì được bỏ qua"), "wa", 8000); } catch (e) { /* chưa có giao diện */ }
  }
  var CHUNG = {decode: decode};
  if (typeof GeoTIFF !== "undefined" && GeoTIFF.GeoTIFFImage) {
    var G = GeoTIFF.GeoTIFFImage.prototype, gocRead = G.readRasters, gocO = G.getTileOrStrip;
    G.readRasters = function (o) { return gocRead.call(this, o && o.pool ? o : Object.assign({}, o, {pool: CHUNG})); };
    if (gocO) G.getTileOrStrip = function (x, y, sample, pod, signal) {
      var im = this;
      return gocO.call(im, x, y, sample, pod, signal).catch(function (e) {
        if (!e || e.name === "AbortError" || (signal && signal.aborted)) throw e;    // bị huỷ chủ động: không đọc lại
        var lai, S0 = im.source, tho = e.giaiNen && S0 && S0.source && typeof S0.source.fetch === "function" ? S0.source : null;
        if (tho) {                                                                  // ô hỏng: tải lại đúng đoạn byte của ô thẳng từ máy chủ,
          im.source = {fetch: function (sl, sig) {                                  // không qua bộ đệm khối (khối dùng chung với ô bên cạnh)
            return tho.fetch(sl, sig).then(function (ds) { return ds.map(function (d, i) { var b = d && d.data ? d.data : d; return b.byteLength > sl[i].length ? b.slice(0, sl[i].length) : b; }); });
          }};
          try { lai = gocO.call(im, x, y, sample, pod, signal); } finally { im.source = S0; }   // geotiff đọc this.source ngay khi gọi
        } else lai = gocO.call(im, x, y, sample, pod, signal);                     // tải hỏng (Request failed): thử lại một lần
        return lai.catch(function (e2) {
          if (e.giaiNen || (e2 && e2.giaiNen)) {
            demLoi++; baoMotLan();
            if (typeof console !== "undefined") console.warn("geoportal: bỏ ô ảnh hỏng", x, y, e2 && e2.message);
          }
          throw e2;
        });
      });
    };
  }
  return {decode: decode, khoiDong: khoiDong, get demLoi() { return demLoi; }, get soLuong() { return luong.length; }, get chinh() { return chinh; }, HAN: function (ms) { if (ms) HAN = ms; return HAN; }};
})();
