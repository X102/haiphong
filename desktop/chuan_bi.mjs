// Gom trang web của kho (index.html, cau_hinh.json, manifest, biểu tượng) vào desktop/dist để Tauri đóng gói vào ứng dụng.
// Không chép sw.js vì ứng dụng không dùng service worker. Chạy tự động trước «tauri dev» và «tauri build».
import {cpSync, existsSync, mkdirSync, rmSync} from "node:fs";
import {dirname, join} from "node:path";
import {fileURLToPath} from "node:url";

const D = dirname(fileURLToPath(import.meta.url)), GOC = join(D, ".."), RA = join(D, "dist");
if (!existsSync(join(GOC, "index.html"))) {
  console.error("Không thấy index.html ở thư mục gốc của kho: dựng trang trước (python tools/dung_trang.py).");
  process.exit(1);
}
rmSync(RA, {recursive: true, force: true});
mkdirSync(RA, {recursive: true});
for (const t of ["index.html", "cau_hinh.json", "manifest.webmanifest", "icons"]) {
  const n = join(GOC, t);
  if (existsSync(n)) cpSync(n, join(RA, t), {recursive: true});
}
console.log("Đã gom trang web vào " + RA);
