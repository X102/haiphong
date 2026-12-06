# HP Geoportal, bản ứng dụng máy tính (Tauri 2)

Thư mục này đóng gói trang geoportal (`../index.html`) thành phần mềm cài được trên Windows, macOS, Linux. Giao diện và mọi tính toán vẫn là trang web; phần Rust chỉ dựng cửa sổ, lưu tệp qua hộp «Lưu thành…» và mở liên kết ngoài bằng trình duyệt của máy. Lý do chọn Tauri và lộ trình xem `../docs/NGHIEN_CUU_UNG_DUNG_MAY_TINH_3_35.md`.

> Phần Rust được soạn trong môi trường không có bộ công cụ Rust nên **chưa qua trình biên dịch**. Cấu hình đã kiểm theo lược đồ `tauri-cli` 2.13.0, mã nối trang đã kiểm bằng `tests/t_ung_dung_shim.js`. Lần dựng đầu có thể cần sửa vài chỗ nhỏ theo thông báo của `cargo`.

## Dựng trên máy

Cần một lần:

- **Windows:** Rust qua <https://rustup.rs> (chọn bộ công cụ MSVC), Microsoft C++ Build Tools («Desktop development with C++»), Node.js LTS. WebView2 đã có sẵn trên Windows 10, 11.
- **macOS:** `xcode-select --install`, Rust, Node.js.
- **Linux (Ubuntu, Debian):** `sudo apt install libwebkit2gtk-4.1-dev libappindicator3-dev librsvg2-dev patchelf build-essential`, Rust, Node.js.

Sau đó, trong thư mục `desktop` (thư mục gốc của kho phải có `index.html` mới nhất):

```
npm install
npm run chay     # mở ứng dụng để thử
npm run dung     # tạo tệp cài trong src-tauri/target/release/bundle/
cd src-tauri && cargo test --lib   # bài kiểm nhỏ của phần Rust
```

## Dựng trên GitHub

Thẻ Actions → «Ứng dụng máy tính» → Run workflow, hoặc đẩy một thẻ dạng `app-v3.35.0`. Lần đầu cần bật Settings → Actions → General → Workflow permissions → «Read and write permissions». Kết quả là một bản nháp trong Releases có tệp cài `.exe`, `.msi` (Windows), `.dmg` (macOS Apple Silicon và Intel), `.deb`, `.rpm`, `.AppImage` (Linux).

## Khi cài bản chưa ký số

- **Windows:** SmartScreen báo «Windows protected your PC» → More info → Run anyway.
- **macOS:** lần đầu bấm chuột phải vào ứng dụng → Open (bản dựng đã ký ad-hoc nên không báo «bị hỏng» trên máy Apple Silicon).
- **Linux:** không cần ký; với `.AppImage` cần `chmod +x` trước khi chạy.

## Đổi phiên bản

Sửa cùng lúc `package.json`, `src-tauri/Cargo.toml`, `src-tauri/tauri.conf.json`.

## Tệp

- `chuan_bi.mjs`: gom trang web vào `dist/` (tự chạy trước `tauri dev`, `tauri build`).
- `src-tauri/tauri.conf.json`: cửa sổ (`create: false`, Rust tự tạo để gắn mã nối), đóng gói, WebView2 tải khi thiếu, ký ad-hoc macOS.
- `src-tauri/src/lib.rs`: lệnh `luu_tep`, `mo_lien_ket`, `thong_tin`; bộ lọc điều hướng; plugin dialog, opener, single-instance, window-state.
- `src-tauri/src/shim.js`: mã nối chạy trước trang.
- `src-tauri/capabilities/default.json`: chỉ quyền lõi mặc định.
- `src-tauri/icons/`: biểu tượng (dựng lại bằng `npx tauri icon ../src/pwa/icons/icon.svg -o src-tauri/icons`).
