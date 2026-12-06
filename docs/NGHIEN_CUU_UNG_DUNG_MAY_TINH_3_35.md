---
title: Bản ứng dụng máy tính cho HP Geoportal
lang: vi
---

# Bản ứng dụng máy tính cho HP Geoportal: chọn công nghệ và lộ trình

*Nghiên cứu kèm bản 3.35, ngày 07/12/2026. Khung dự án đi kèm nằm trong thư mục `desktop/` của kho, quy trình dựng nằm trong `.github/workflows/ung-dung.yml`.*

## 1. Câu hỏi và kết luận

Câu hỏi đặt ra là có nên làm một bản geoportal cài được trên laptop như phần mềm thông thường hay không, viết bằng Rust hoặc ngôn ngữ nào cho chạy được trên Windows, macOS, Linux và tối ưu nhất.

Kết luận của nghiên cứu là nên dùng **Tauri 2**: phần vỏ ứng dụng viết bằng Rust, giao diện và toàn bộ tính toán hiện có giữ nguyên là trang web, hiển thị bằng trình duyệt nhúng sẵn của hệ điều hành. Cách này không phải viết lại khoảng 27 nghìn dòng mã của trang, tệp cài chỉ cỡ vài MB thay vì cả trăm MB như Electron, và mở đường để về sau chuyển dần các phép tính nặng sang Rust. Điểm yếu cần chấp nhận là mỗi hệ điều hành hiển thị bằng một động cơ khác nhau; trên Windows (máy của anh) động cơ là WebView2, cùng lõi Chromium với Chrome và Edge, nên mọi chức năng chạy như trên trình duyệt, còn trên Linux một số chức năng mới (WebGPU) chưa có. Khi Tauri 3 ổn định, có thể bật động cơ Chromium nhúng (CEF) cho riêng bản Linux mà không đổi mã.

Trong bản 3.35 đã có khung dự án Tauri 2 hoàn chỉnh (cấu hình, mã Rust, mã nối trang, biểu tượng, quy trình GitHub Actions dựng cho ba hệ điều hành). Cấu hình đã được kiểm theo lược đồ của `tauri-cli` 2.13.0, mã nối trang đã được kiểm trên chính trang geoportal bằng jsdom. Riêng phần Rust **chưa được biên dịch**, vì môi trường soạn không cài được bộ công cụ Rust; lần dựng đầu tiên trên máy anh hoặc trên GitHub Actions có thể cần sửa vài chỗ nhỏ.

## 2. Geoportal hiện tại nhìn từ góc độ đóng gói

Geoportal là một tệp `index.html` khoảng 3,7 MB, tự chứa toàn bộ mã của các bản 2.x – 3.35. Các thư viện bản đồ (Leaflet, proj4, geotiff.js, FlatGeobuf, Geoman…) nạp từ CDN, dữ liệu đọc trực tuyến từ Hugging Face, Planetary Computer, Element 84, Copernicus Data Space, OpenStreetMap, Overture và nhiều dịch vụ khác. Trang đã dùng những khả năng sau của trình duyệt, và chính chúng quyết định việc chọn động cơ hiển thị:

| Khả năng | Dùng ở đâu trong geoportal | Nếu động cơ không có |
|---|---|---|
| IndexedDB, localStorage | lưu tiến độ, bộ điểm, khoá API (mã hoá), kết quả Ảnh → bản đồ | không lưu được giữa các lần mở |
| Web Worker, WASM | giải nén ảnh, chạy mô hình (3.28), ảnh lớn chia phần (3.28.1) | chậm hơn nhưng vẫn chạy |
| WebGPU | mô hình nhà, đường trong «Ảnh → bản đồ» (3.28) | trang tự lùi về WASM, chậm hơn nhiều lần |
| WebCodecs | video chính xác từng khung trong «Xếp tầng» (3.18.1) | mất chức năng xuất video MP4 |
| Tải tệp bằng `<a download>` trỏ tới `blob:` | mọi chức năng xuất (CSV, GeoTIFF, GeoJSON, KML, ZIP báo cáo…) | không xuất được tệp |
| Service worker, manifest | cài như ứng dụng web (PWA, bản 2.9.1), chạy khi mất mạng | không cài kiểu PWA được |
| Clipboard | chép toạ độ, KML sang Google Earth (3.25) | phải chép tay |

Bản PWA (2.9.1) đã cho phép «cài» geoportal từ Chrome, Edge. Bản ứng dụng máy tính đem lại thêm những điều PWA không làm được: tệp cài phát hành như phần mềm (không phụ thuộc trình duyệt người dùng đang dùng), hộp «Lưu thành…» của hệ điều hành cho mọi tệp xuất, mở liên kết ngoài bằng trình duyệt mặc định, và quan trọng nhất là cửa để chạy mã Rust trên máy: đọc ảnh GeoTIFF rất lớn ngay trên đĩa, tính song song nhiều nhân, ghi tệp hàng GB không qua bộ nhớ của trang.

## 3. Các phương án

| Phương án | Ngôn ngữ phần lõi | Động cơ hiển thị | Cỡ tệp cài (tham khảo) | Mức trưởng thành cuối 2026 | Phải viết lại giao diện? |
|---|---|---|---|---|---|
| **Tauri 2** | Rust | webview của hệ điều hành | vài MB | ổn định, dòng 2.12 – 2.13 | không |
| Tauri 3 + CEF | Rust | Chromium nhúng (tuỳ chọn) | lớn như Electron | alpha (3.0.0-alpha.6, 11/2026) | không |
| Electron | Node.js | Chromium nhúng | 85 – 320 MB | rất ổn định | không |
| Wails v3 | Go | webview của hệ điều hành | vài MB | vừa ra bản chính thức, nguồn còn vênh nhau | không |
| Electrobun | TypeScript chạy trên Bun | webview của hệ điều hành | tuỳ cách đóng gói | v1 ổn định, còn mới | không |
| Neutralino | C++ (nhẹ) | webview của hệ điều hành | dưới 5 MB | ổn định, ít API | không |
| Flutter, Qt | Dart, C++ | tự vẽ | 20 – 60 MB | ổn định | **có**, viết lại toàn bộ |
| PWA (đã có) | không | trình duyệt người dùng | 0 | đã chạy từ 2.9.1 | không |

Các số đo so sánh Tauri với Electron trên mạng chênh nhau nhiều tuỳ cách đo, nhưng cùng một chiều. Một phép thử tháng 7/2026 cho ứng dụng «Hello World» Tauri 3,2 MB so với 85 MB của Electron 34, ứng dụng sáu cửa sổ 8,6 MB so với 244 MB, bộ nhớ lúc nghỉ 42 MB so với 168 MB; phép thử của Hopp với sáu cửa sổ đo được khoảng 172 MB so với 409 MB bộ nhớ; Better Stack đo một ứng dụng mẫu được 57 MB (Tauri) so với 323 MB (Electron). Các tác giả đều lưu ý rằng nên đo trên chính ứng dụng của mình. Với geoportal, phần nặng là trang web 3,7 MB và dữ liệu đọc trực tuyến, nên tệp cài Tauri ước khoảng 5 – 10 MB (con số ước lượng, chưa dựng thật).

Flutter hay Qt loại ngay vì phải viết lại toàn bộ giao diện và mọi lõi tính toán đang chạy trong trình duyệt. Electron chắc chắn chạy được mọi chức năng vì mang theo Chromium, nhưng nặng gấp hàng chục lần và lõi là Node.js chứ không phải Rust. Wails và Electrobun có cùng kiến trúc với Tauri (webview của hệ điều hành) nên mang cùng ưu, nhược điểm về động cơ, trong khi cộng đồng, plugin và công cụ phát hành của Tauri đầy đủ hơn và lõi Rust đúng với hướng anh muốn. Neutralino nhẹ nhất nhưng ít API, không có cầu nối nhị phân để ghi tệp lớn.

## 4. Động cơ hiển thị trên từng hệ điều hành

| Hệ điều hành | Động cơ của Tauri 2 | Ảnh hưởng tới geoportal |
|---|---|---|
| Windows 10 (từ 4/2018), 11 | WebView2, lõi Chromium, cập nhật cùng Edge | chạy như Chrome: WebGPU, WebCodecs, IndexedDB đều có |
| macOS 11 trở lên | WKWebView, lõi Safari | WebGPU có từ macOS 26 (Safari 26); thẻ `<a download>` trỏ tới `blob:` không tải được, đã xử lý bằng mã nối |
| Linux (Ubuntu 22.04 trở lên…) | WebKitGTK | chưa có WebGPU (mô hình trong Ảnh → bản đồ chạy WASM, chậm hơn); WebCodecs chưa chắc có trong bản ổn định, video Xếp tầng có thể không xuất được |

Tauri 3 tách phần động cơ thành «runtime»: ngoài webview của hệ điều hành (wry) có thêm runtime CEF nhúng Chromium. Đây là cách dứt điểm sự khác biệt trên Linux, nhưng hiện mới ở alpha, và các báo cáo lỗi cho thấy bản Linux với CEF còn vướng việc đóng gói thư viện đồ hoạ và màn hình đồng ý lần đầu của Chromium. Đề xuất là chờ bản ổn định rồi mới bật CEF cho riêng bản Linux.

## 5. Những điểm phải xử lý khi đưa trang web vào ứng dụng

**Tải và lưu tệp.** Mọi chức năng xuất của geoportal tạo một `Blob`, gắn vào thẻ `<a download>` rồi bấm. Trên WKWebView cách này không chạy (lỗi đã ghi nhận ở WebKit và ở Tauri), còn trên các webview khác hành vi tải xuống mỗi nơi một kiểu. Mã nối `shim.js` (chạy trước trang) bắt mọi lần tải như vậy, lấy đúng `Blob` mà trang đã tạo, gửi nguyên dạng nhị phân sang Rust (Tauri 2 cho phép gửi `Uint8Array` làm thân yêu cầu dạng `application/octet-stream`, không qua JSON) kèm tên tệp trong tiêu đề, rồi lệnh Rust `luu_tep` mở hộp «Lưu thành…» tại thư mục Tải về và ghi tệp. Trang không phải sửa dòng nào. Vì trang thu hồi địa chỉ `blob:` sau 0,5 – 4 giây, mã nối giữ `Blob` thêm hai phút để hộp lưu mở lâu vẫn ghi được.

**Liên kết ra ngoài.** `window.open` tới Google Earth, Google Maps, Street View, Yandex… và các thẻ `target="_blank"` được chuyển thành lệnh `mo_lien_ket`, mở bằng trình duyệt mặc định. Nếu trang tự chuyển địa chỉ ra ngoài (ví dụ `mailto:` của nút Báo lỗi), bộ lọc điều hướng trong Rust chặn lại và mở bằng chương trình của máy, cửa sổ geoportal giữ nguyên.

**Nguồn gốc trang và CORS.** Trong ứng dụng, trang có nguồn gốc `https://tauri.localhost` (Windows, đã bật `useHttpsScheme`) hoặc `tauri://localhost` (macOS, Linux) thay vì `https://x102.github.io`. Các máy chủ trả `Access-Control-Allow-Origin: *` (Hugging Face, Planetary Computer, Element 84, Overpass, Nominatim, Open-Meteo…) không bị ảnh hưởng. Máy chủ nào chỉ cho phép đúng địa chỉ GitHub Pages sẽ từ chối; khi chạy thử phải đi qua danh sách nguồn ở mục 9, nguồn nào lỗi thì thêm một lệnh Rust tải hộ (hoặc plugin HTTP của Tauri với danh sách địa chỉ được phép).

**Service worker và nút Cài.** Ứng dụng đã đóng gói sẵn trang nên không cần service worker; mã nối chặn việc đăng ký và báo cho phần PWA của trang biết đây đã là ứng dụng để ẩn nút «Cài ứng dụng».

**Kéo thả tệp.** WebView2 thay bộ xử lý kéo thả của trang bằng bộ của Tauri; cấu hình đặt `dragDropEnabled: false` để việc kéo tệp CSV, GeoJSON, GeoTIFF vào bản đồ chạy như trên web.

**Dữ liệu lưu cục bộ.** IndexedDB, localStorage của ứng dụng nằm riêng trong thư mục dữ liệu của ứng dụng, không dùng chung với bản web vì khác nguồn gốc. Muốn chuyển tiến độ giữa web và ứng dụng thì dùng chức năng xuất, nhập phiên làm việc đã có.

**An toàn.** Trang chỉ gọi được ba lệnh riêng (`luu_tep`, `mo_lien_ket`, `thong_tin`); tệp quyền `capabilities/default.json` chỉ cấp quyền lõi mặc định, không cấp thẳng quyền đọc ghi đĩa hay chạy lệnh cho trang. Lệnh `mo_lien_ket` chỉ mở `http`, `https`, `mailto`; tên tệp lưu được làm sạch ký tự cấm và không được chứa đường dẫn.

## 6. Rust dùng vào việc gì

Rust tham gia ở ba tầng, theo thứ tự nên làm:

1. **Vỏ ứng dụng** (đã có trong 3.35): cửa sổ, hộp lưu tệp, mở liên kết, một phiên bản duy nhất, nhớ kích thước cửa sổ.
2. **Rust biên dịch sang WebAssembly cho các lõi tính toán nặng**, dùng chung cho cả bản web lẫn bản ứng dụng: hồi quy theo từng điểm ảnh và phân cấp (Hồi quy chỉ số), RPCA, Gi* (Nhiệt và nước ven biển), biến đổi khoảng cách (vùng đệm 3.33), véc-tơ hoá vùng. Lợi ích đến với mọi người dùng, kể cả người chỉ mở trang web, và không phụ thuộc động cơ hiển thị.
3. **Lệnh gốc chỉ có trong ứng dụng** cho những việc trình duyệt làm kém: đọc GeoTIFF, COG nhiều GB ngay trên đĩa; tính song song trên mọi nhân CPU; ghi thẳng ZIP báo cáo lớn xuống đĩa; giữ bộ nhớ đệm ảnh trên đĩa để làm việc ngoại tuyến ở thực địa. Nên ưu tiên các crate thuần Rust (đọc TIFF, nén) trước khi nghĩ tới GDAL, vì GDAL cần thư viện C riêng cho từng hệ điều hành và làm việc dựng ba nền tảng phức tạp hơn nhiều.

## 7. Phát hành và cập nhật

Quy trình `ung-dung.yml` dùng `tauri-apps/tauri-action@v1` theo hướng dẫn chính thức của Tauri: mỗi lần bấm tay hoặc đẩy thẻ `app-v*`, GitHub dựng song song tệp cài Windows (`.exe` NSIS, `.msi`), macOS (`.dmg` cho Apple Silicon và Intel), Linux (`.deb`, `.rpm`, `.AppImage`) rồi đưa lên trang Releases dưới dạng bản nháp. Trước đó máy chủ Linux chạy thêm các bài kiểm của phần Rust (`cargo test`).

Về thời gian chạy WebView2 trên Windows, Tauri có năm chế độ; cấu hình chọn chế độ mặc định vì Windows 10 (từ 4/2018) và Windows 11 đã có sẵn WebView2:

| Chế độ | Cần mạng khi cài | Tăng cỡ tệp cài |
|---|---|---|
| downloadBootstrapper (mặc định, đang dùng) | có, nếu máy chưa có WebView2 | 0 MB |
| embedBootstrapper | có | khoảng 1,8 MB |
| offlineInstaller | không | khoảng 127 MB |
| fixedVersion | không | khoảng 180 MB |

**Ký số.** Bản dựng chưa ký số vẫn cài được, nhưng Windows hiện cảnh báo SmartScreen (bấm «More info → Run anyway»), còn macOS chặn ứng dụng tải từ mạng. Cấu hình đã đặt ký ad-hoc cho macOS (`signingIdentity: "-"`), theo hướng dẫn của Tauri là đủ để máy Apple Silicon không báo «ứng dụng bị hỏng»; người dùng vẫn phải bấm chuột phải → Open ở lần đầu. Muốn hết hẳn cảnh báo cần chứng chỉ ký mã cho Windows và tài khoản Apple Developer (ký Developer ID, công chứng) cho macOS; Linux không cần ký.

**Tự cập nhật.** Plugin updater của Tauri đọc bản mới từ GitHub Releases và kiểm chữ ký số riêng của bản cập nhật. Việc này nên làm sau khi bản đầu tiên chạy ổn trên ba hệ điều hành.

## 8. Đề xuất và lộ trình

1. **Giai đoạn 1 (xong trong 3.35):** khung Tauri 2 bọc trang hiện có, ba lệnh Rust, mã nối, biểu tượng, quy trình GitHub Actions, bài kiểm mã nối trên trang thật.
2. **Giai đoạn 2:** dựng lần đầu trên máy Windows của anh (`npm run chay`), sửa lỗi biên dịch nếu có, rồi chạy quy trình GitHub để có tệp cài ba hệ điều hành; đi hết danh sách kiểm ở mục 9 trên ít nhất Windows và một máy macOS hoặc Linux.
3. **Giai đoạn 3:** tự cập nhật qua GitHub Releases; cân nhắc chứng chỉ ký số nếu phát cho nhiều người.
4. **Giai đoạn 4:** chuyển dần lõi tính toán nặng sang Rust → WASM (dùng chung web và ứng dụng); thêm lệnh gốc đọc ảnh lớn trên đĩa và bộ nhớ đệm ngoại tuyến.
5. **Khi Tauri 3 ổn định:** nâng cấp, bật runtime CEF cho riêng bản Linux nếu người dùng Linux cần WebGPU hoặc video Xếp tầng.

Chỉ nên chọn Electron nếu cần ngay lập tức hành vi giống hệt nhau trên mọi hệ điều hành và chấp nhận tệp cài trên 100 MB.

## 9. Danh sách kiểm khi chạy thử trên máy thật

- Mở ứng dụng, trang hiện đủ bản đồ nền, danh sách năm, ngôn ngữ vi/ru/en; mở lần hai thì cửa sổ cũ được đưa lên trước.
- Nguồn dữ liệu: lớp tham chiếu Hugging Face; Sentinel-2, Landsat, Sentinel-1 trực tuyến (Planetary Computer, Element 84); khoá Copernicus Data Space (Sentinel-3, Sentinel-5P); OSM, Overpass, Nominatim; Overture; ERA5, GloFAS, NASA POWER, NOAA; Wayback, EOX; trợ lý AI và relay. Nguồn nào báo lỗi CORS thì ghi lại.
- Xuất tệp: CSV điểm mẫu, GeoTIFF, GeoJSON, KML, ảnh bản đồ 300 dpi, Báo cáo tổng hợp HTML và ZIP lớn (vài trăm MB); bấm Huỷ ở hộp lưu.
- Liên kết ngoài: Google Earth, Google Maps, Street View, Yandex; nút Báo lỗi (thư).
- Kéo thả tệp vào bản đồ; nhập, xuất phiên làm việc; tắt mở lại vẫn còn tiến độ.
- «Ảnh → bản đồ» với mô hình (WebGPU trên Windows, macOS 26; WASM trên Linux); video «Xếp tầng» MP4.
- Chép KML sang Google Earth (clipboard).

## 10. Cách dựng trên máy

Trên Windows cần cài Rust qua `rustup` (bộ công cụ MSVC), Microsoft C++ Build Tools và Node.js; WebView2 đã có sẵn. Trên macOS cần Xcode Command Line Tools; trên Linux cần các gói `libwebkit2gtk-4.1-dev`, `librsvg2-dev`, `patchelf` như trong quy trình GitHub. Sau đó, ở thư mục gốc của kho (đã có `index.html` mới nhất):

```
cd desktop
npm install
npm run chay      # mở ứng dụng ở chế độ phát triển
npm run dung      # dựng tệp cài vào desktop/src-tauri/target/release/bundle/
```

Phiên bản ứng dụng ghi ở ba chỗ (`desktop/package.json`, `desktop/src-tauri/Cargo.toml`, `desktop/src-tauri/tauri.conf.json`) và nên đổi cùng lúc với số bản của geoportal.

## 11. Giới hạn của nghiên cứu này

Môi trường soạn không tải được bộ công cụ Rust nên mã Rust chưa qua trình biên dịch; các phần đã kiểm là cấu hình (đúng lược đồ `tauri-cli` 2.13.0), biểu tượng (dựng bằng `tauri icon`), mã nối trang (11 mục trên trang giả và 4 mục trên trang geoportal thật trong jsdom) và cú pháp quy trình GitHub. Các số đo cỡ tệp, bộ nhớ lấy từ bài viết của bên thứ ba, chưa đo trên geoportal. Tình trạng WebGPU, WebCodecs trong WebKitGTK và trạng thái phát hành của Wails v3, Tauri 3 thay đổi nhanh, cần xem lại khi bắt đầu giai đoạn 2.

## Nguồn

- Tauri, hướng dẫn dựng và phát hành bằng GitHub Actions: <https://v2.tauri.app/distribute/pipelines/github/>
- Tauri, trình cài Windows và các chế độ WebView2: <https://v2.tauri.app/distribute/windows-installer/>
- Tauri, runtime Chromium Embedded Framework (Tauri 3): <https://v3.tauri.app/develop/cef/>
- Tauri v3 alpha, runtime wry và CEF: <https://dev.to/ahmadazimi/tauri-v3-alpha-explained-decoupled-webview-runtimes-wry-vs-cef-and-the-v2-migration-guide-51dj>
- Các phiên bản tauri-runtime-cef: <https://crates.io/crates/tauri-runtime-cef/versions>
- Lỗi CEF trên Linux với Chromium 151: <https://github.com/tauri-apps/tauri/issues/15979>
- Dùng CEF cho bản Linux (WebRTC): <https://blogs.lupyd.com/blog/tauri-webrtc-video-calls-linux-cef/>
- tauri-action: <https://github.com/tauri-apps/tauri-action>
- Tauri, `InvokeBody` (thân yêu cầu nhị phân): <https://docs.rs/tauri/2.11.1/tauri/ipc/enum.InvokeBody.html>
- Tauri, `invoke` phía JavaScript: <https://v2.tauri.app/reference/javascript/api/namespacecore>
- Tauri, sự kiện tải xuống `DownloadEvent`: <https://docs.rs/tauri-runtime/2.10.0/src/tauri_runtime/webview.rs.html>
- Tauri, lỗi tải tệp bằng liên kết trên macOS: <https://github.com/tauri-apps/tauri/issues/4633>
- WebKit, `blob:` với thuộc tính download trong WKWebView: <https://bugs.webkit.org/show_bug.cgi?id=216918>
- So sánh Tauri và Electron 2026: <https://tech-insider.org/tauri-vs-electron-2026/>
- Hopp, hiệu năng và cỡ tệp Tauri, Electron: <https://dev.to/gethopp/tauri-vs-electron-performance-bundle-size-and-the-real-trade-offs-1el4>
- Better Stack, Tauri, Electron, Deno Desktop, Electrobun: <https://betterstack.com/community/guides/scaling-nodejs/tauri-vs-electron-vs-deno-vs-electrobun/>
- Tauri, Electron, Neutralino 2026: <https://dev.to/royce_fabbd83cb268312e928/tauri-vs-electron-vs-neutralino-2026-javascript-desktop-app-decision-guide-2kaf>
- WebGPU trên các trình duyệt lớn (Safari 26): <https://web.dev/blog/webgpu-supported-major-browsers>
- WebKit, WebGPU chưa có ở bản GTK: <https://bugs.webkit.org/show_bug.cgi?id=257694>
- Igalia, tiến độ WebKit tháng 3/2026 (đa phương tiện, WebCodecs): <https://blogs.igalia.com/webkit/blog/2026/wip-58/>
- WebKitGTK 2.50: <https://webkitgtk.org/2025/11/26/webkitgtk-2.50.html>
- Microsoft, phân phối WebView2: <https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/distribution>
- Wails v3: <https://v3.wails.io> và <https://github.com/wailsapp/wails/releases>
- Electrobun: <https://github.com/blackboardsh/electrobun>, <https://news.lavx.hu/article/electrobun-reaches-v1-a-new-contender-in-desktop-app-frameworks>
