//! HP Geoportal, bản ứng dụng máy tính. Toàn bộ giao diện và tính toán vẫn là trang web (index.html của kho);
//! phần Rust chỉ dựng cửa sổ, ghi tệp người dùng lưu, mở liên kết ra ngoài bằng trình duyệt của máy.
//! Các lệnh nặng viết bằng Rust (đọc GeoTIFF lớn, tính song song) thêm vào đây ở giai đoạn sau, xem docs/NGHIEN_CUU_UNG_DUNG_MAY_TINH_3_35.

use std::path::{Path, PathBuf};

use tauri::ipc::{InvokeBody, Request};
use tauri::{AppHandle, Manager, WebviewWindowBuilder};
use tauri_plugin_dialog::DialogExt;
use tauri_plugin_opener::OpenerExt;

/// Mã nối chạy trước trang (lưu tệp, liên kết ngoài, tắt service worker).
const SHIM: &str = include_str!("shim.js");

/// Giải mã chuỗi kiểu encodeURIComponent (tên tệp gửi qua tiêu đề HTTP chỉ được dùng ký tự ASCII).
fn giai_ma_url(s: &str) -> String {
    let b = s.as_bytes();
    let mut ra = Vec::with_capacity(b.len());
    let mut i = 0;
    while i < b.len() {
        if b[i] == b'%' && i + 2 < b.len() {
            if let Some(v) = std::str::from_utf8(&b[i + 1..i + 3]).ok().and_then(|h| u8::from_str_radix(h, 16).ok()) {
                ra.push(v);
                i += 3;
                continue;
            }
        }
        ra.push(b[i]);
        i += 1;
    }
    String::from_utf8_lossy(&ra).into_owned()
}

/// Bỏ ký tự không hợp lệ trong tên tệp trên Windows, macOS, Linux; không cho chứa đường dẫn.
fn ten_an_toan(ten: &str) -> String {
    let t: String = ten
        .chars()
        .map(|c| if "<>:\"/\\|?*".contains(c) || c.is_control() { '_' } else { c })
        .collect();
    let t = t.trim().trim_matches('.').to_string();
    if t.is_empty() { "tep".into() } else { t }
}

/// Lưu một tệp do trang tạo ra: hiện hộp «Lưu thành…», ghi dữ liệu nhị phân nhận nguyên dạng từ trang.
/// Trả về đường dẫn đã lưu, hoặc None nếu người dùng bấm Huỷ.
#[tauri::command]
async fn luu_tep(app: AppHandle, request: Request<'_>) -> Result<Option<String>, String> {
    let InvokeBody::Raw(du_lieu) = request.body() else {
        return Err("lệnh luu_tep cần dữ liệu nhị phân".into());
    };
    let ten = request
        .headers()
        .get("x-ten")
        .and_then(|v| v.to_str().ok())
        .map(giai_ma_url)
        .unwrap_or_else(|| "tep".into());
    let ten = ten_an_toan(&ten);
    let mut hop = app.dialog().file().set_file_name(&ten);
    if let Some(duoi) = Path::new(&ten).extension().and_then(|e| e.to_str()) {
        hop = hop.add_filter(duoi.to_uppercase(), &[duoi]);
    }
    if let Ok(thu_muc) = app.path().download_dir() {
        hop = hop.set_directory(thu_muc);
    }
    // Lệnh async chạy ngoài luồng giao diện nên được phép dùng hộp thoại dạng chờ.
    let Some(chon) = hop.blocking_save_file() else {
        return Ok(None);
    };
    let duong: PathBuf = chon.into_path().map_err(|e| e.to_string())?;
    std::fs::write(&duong, du_lieu).map_err(|e| format!("không ghi được {}: {e}", duong.display()))?;
    Ok(Some(duong.display().to_string()))
}

/// Mở liên kết ra ngoài (http, https, mailto) bằng chương trình mặc định của máy.
#[tauri::command]
fn mo_lien_ket(app: AppHandle, url: String) -> Result<(), String> {
    let thap = url.to_ascii_lowercase();
    if !(thap.starts_with("https://") || thap.starts_with("http://") || thap.starts_with("mailto:")) {
        return Err("chỉ mở được liên kết http, https, mailto".into());
    }
    app.opener().open_url(url, None::<&str>).map_err(|e| e.to_string())
}

#[derive(serde::Serialize)]
struct ThongTin {
    phien_ban: &'static str,
    he_dieu_hanh: &'static str,
    kien_truc: &'static str,
}

/// Phiên bản ứng dụng và hệ điều hành, để trang ghi vào báo cáo hoặc thông báo lỗi.
#[tauri::command]
fn thong_tin() -> ThongTin {
    ThongTin { phien_ban: env!("CARGO_PKG_VERSION"), he_dieu_hanh: std::env::consts::OS, kien_truc: std::env::consts::ARCH }
}

/// Địa chỉ thuộc chính ứng dụng (trang đóng gói, cầu nối IPC) hay không.
fn noi_bo(url: &tauri::Url) -> bool {
    match url.scheme() {
        "tauri" | "asset" | "ipc" | "data" | "blob" | "about" => true,
        "http" | "https" => matches!(url.host_str(), Some("tauri.localhost") | Some("ipc.localhost") | Some("asset.localhost") | Some("localhost")),
        _ => false,
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let mut b = tauri::Builder::default();
    #[cfg(desktop)]
    {
        // Mở lần thứ hai thì đưa cửa sổ đang có lên trước thay vì chạy bản mới (phải đăng ký đầu tiên).
        b = b
            .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
                if let Some(w) = app.get_webview_window("main") {
                    let _ = w.unminimize();
                    let _ = w.set_focus();
                }
            }))
            .plugin(tauri_plugin_window_state::Builder::default().build());
    }
    b.plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![luu_tep, mo_lien_ket, thong_tin])
        .setup(|app| {
            // Cửa sổ khai trong tauri.conf.json với "create": false để gắn thêm mã nối và bộ lọc điều hướng.
            let cau_hinh = app
                .config()
                .app
                .windows
                .iter()
                .find(|w| w.label == "main")
                .cloned()
                .ok_or("thiếu cấu hình cửa sổ main")?;
            let h = app.handle().clone();
            WebviewWindowBuilder::from_config(app.handle(), &cau_hinh)?
                .initialization_script(SHIM)
                .on_navigation(move |url| {
                    if noi_bo(url) {
                        return true;
                    }
                    // Trang chuyển sang địa chỉ ngoài (ví dụ mailto: của nút Báo lỗi): mở bằng chương trình của máy, giữ nguyên cửa sổ.
                    if matches!(url.scheme(), "http" | "https" | "mailto") {
                        let _ = h.opener().open_url(url.as_str(), None::<&str>);
                    }
                    false
                })
                .build()?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("không khởi động được HP Geoportal");
}

#[cfg(test)]
mod kiem_thu {
    use super::*;

    #[test]
    fn giai_ma_ten_tep() {
        assert_eq!(giai_ma_url("vung_bien_dong_2019-2021.csv"), "vung_bien_dong_2019-2021.csv");
        assert_eq!(giai_ma_url("b%C3%A1o%20c%C3%A1o.html"), "báo cáo.html");
        assert_eq!(giai_ma_url("100%"), "100%");
        assert_eq!(giai_ma_url("%zz"), "%zz");
    }

    #[test]
    fn ten_hop_le() {
        assert_eq!(ten_an_toan("a/b:c.csv"), "a_b_c.csv");
        assert_eq!(ten_an_toan(".."), "tep");
        assert_eq!(ten_an_toan("  bản đồ.png "), "bản đồ.png");
    }
}
