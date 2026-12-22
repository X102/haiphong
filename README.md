# Geoportal lớp phủ Hải Phòng

Trang web một tệp (`index.html`) để xem và gán nhãn lớp phủ đa năm (2017-2026) cho thành phố Hải Phòng mới:
ảnh Esri Wayback theo năm, ảnh Sentinel-2 mùa khô, ảnh Landsat mùa khô 1987-2026, PCA chuỗi năm, embedding, CTX, bản đồ lớp và OpenStreetMap.
Dữ liệu đọc thẳng từ bộ dữ liệu Hugging Face [`lopmaybay/haiphong-lop-tham-chieu`](https://huggingface.co/datasets/lopmaybay/haiphong-lop-tham-chieu)
theo từng đoạn (COG, FlatGeobuf), nên trang không cần máy chủ riêng.

Giao diện tiếng Anh (mặc định), tiếng Việt, tiếng Nga (`?lang=en`, `?lang=vi`, `?lang=ru`), dùng được trên điện thoại.

## Tính năng chính

- Gán nhãn từng điểm cho từng năm theo hệ 12 + 3 lớp (sang điểm mới thì tự về năm đầu tiên chưa gán); tạo bộ điểm mới (lưới, ngẫu nhiên, phân tầng theo bản đồ, từ OpenStreetMap) với các năm cần gán riêng.
- Ảnh nền Wayback theo năm đang gán; ô thiếu ảnh chi tiết được phóng to có nội suy từ ô cha của cùng bản phát hành, không còn ô trắng.
- Lớp đối chiếu: màu thật, B11-B8-B4, PCA chuỗi năm, PC1-5, embedding g7, bản đồ 3 lớp, và lớp S2 10 băng với tổ hợp màu, chỉ số, CTX tính trong trình duyệt.
- Đường mùa vụ 6 kỳ nhiều năm, đồ thị giá trị điểm ảnh theo năm (PC, embedding, S2, chỉ số, CTX) có đánh dấu năm lệch.
- Tra cứu nhanh: nhấp bất kỳ chỗ nào trên bản đồ để xem dải ảnh theo năm và đường mùa vụ tại đó, không cần tạo điểm.
- Chọn vùng nhiều lớp (điểm mẫu gắn lớp, các lớp cạnh tranh), xoá hoặc giữ mảng, sửa ranh giới; phạm vi theo xã có điểm mẫu hoặc xã chọn ở danh sách (nhóm xã đặt tên); điểm mẫu chỉ có hiệu lực trong xã của nó hoặc trong bán kính R; trừ chỗ đã lưu; chốt khu rồi làm khu khác.
- So sánh các năm: bảng, biểu đồ diện tích từng lớp theo năm, bản đồ vùng từng năm, được / mất, số năm thuộc lớp, năm bắt đầu thuộc lớp.
- Tìm xã, phường theo tên (không dấu cũng được); ẩn bảng điều khiển để rộng bản đồ; ẩn, hiện vùng đã lưu.
- Chỉ số: thư viện 248 chỉ số Sentinel-2 (Index DataBase) và công thức tự nhập, dùng cho lớp S2, đồ thị, đường mùa vụ, giá trị tại điểm, chọn vùng.
- Chuẩn hoá đa giác (làm trơn, vuông góc hoá, bám đường kênh OSM, xoá mảnh vụn), gán lại lớp, sửa vùng đã lưu ngay trên bản đồ; tự lưu điểm mẫu chọn vùng thành bộ điểm, gộp bộ; tệp tiến độ chứa cả phiên làm việc.
- DEM Copernicus GLO-30: độ cao, độ dốc, bóng địa hình; giá trị các lớp tại điểm khi nhấp bản đồ; đặc trưng chọn vùng gồm S2, chỉ số, CTX, PC, DEM.
- Hồi quy xu hướng chỉ số theo năm (OLS kèm R², Theil–Sen kèm Mann–Kendall; 5 cấp như công cụ GEE ChuyenDoiXanh; bảng từng cặp năm liền kề) và IR-MAD (Nielsen 2007) bên cạnh véc tơ thay đổi.
- Phát hiện thay đổi giữa hai năm (khung nhìn, các xã, một vùng đã lưu): chuẩn hoá bức xạ theo điểm ảnh ổn định, độ lớn thay đổi gộp 10 băng, chỉ số, CTX, PC, embedding; ngưỡng Otsu, theo điểm mẫu (tối ưu F1) hoặc tự đặt; loại thay đổi không cần mẫu (lớp sơ bộ từ chỉ số), theo điểm mẫu hoặc theo bản đồ lớp; nhận định, bảng, ma trận từ-đến, biểu đồ, CSV, GeoJSON, rải điểm kiểm tra.
- Trợ lý AI: DeepSeek, Yandex AI Studio, ProxyAPI, ChatGPT, Gemini, Claude, Grok, Ollama, LM Studio hoặc máy chủ tương thích OpenAI; khoá lưu mã hoá trong trình duyệt; gửi số liệu và ảnh của điểm để nhận mô tả, gợi ý nhãn, gán một chạm hoặc hàng loạt; nhận định kết quả phát hiện thay đổi; relay riêng miễn phí trên Google Apps Script (hoặc Hugging Face Space, cần gói PRO) để khỏi dùng VPN (xem `docs/AI_RELAY.md`).
- Tạo bản đồ lớp phủ từ điểm mẫu không cần học máy (cosine hoặc khoảng cách chuẩn hoá như công cụ chọn vùng; mẫu gần nhất, nguyên mẫu, tâm lớp), kiểm định chéo, cảnh báo chỗ cần thêm mẫu, cặp lớp lẫn, lớp nên tách, nhãn nghi sai, xã chưa có mẫu.
- Thống kê và so sánh lớp phủ: bản đồ của bộ dữ liệu, bản đồ toàn cầu (Dynamic World, Esri 10 m, ESA WorldCover, GLC_FCS30D), bản đồ tạo từ điểm mẫu, GeoTIFF của người dùng; chú giải gốc, chung 7 lớp hoặc 3 lớp; diện tích theo năm, theo xã, đồng thuận (kappa), CSV, GeoTIFF.
- Ranh giới 34 tỉnh, 3321 xã (từ 01/07/2025): chọn tỉnh, tìm xã trên cả nước; ảnh nền Google, OpenStreetMap, lớp nhãn; dải ảnh theo năm ở mọi nơi (Sentinel-2 cloudless của EOX, Esri Wayback).
- OpenStreetMap: xem, lọc bằng biểu thức, thống kê, sửa thẻ và hình (lưu trong trình duyệt, xuất GeoJSON), rải điểm mẫu trong đa giác.
- Liên kết ngoài theo điểm (Google Maps, Earth, Street View, Wayback, Copernicus, Bing, Yandex, OSM, Wikimapia, cổng quy hoạch Hải Phòng); nút báo lỗi.
- Tiến độ lưu tự động trong trình duyệt; xuất CSV, GeoJSON, tệp tiến độ JSON (nhập lại, gộp nhiều người).
- Xuất bản đồ in ấn: chọn bản đồ cần xuất (phân loại, thay đổi, xu hướng, lớp phủ, vùng, một lớp dữ liệu hoặc như màn hình), quản lý lớp ngay trong hộp thoại, khung theo kết quả, tỉnh hoặc vùng (cắt theo ranh giới), chú giải kèm diện tích ha, km² và %; JPEG, PNG 150 đến 600 dpi (kèm world file), PDF có toạ độ, GeoTIFF khung bản đồ; lưới toạ độ, thước tỉ lệ, mũi tên bắc, tiêu đề, dòng nguồn.
- GeoTIFF bản đồ lớp có nodata 255, bảng màu và tệp kiểu QGIS .qml; độ trong suốt cho mọi lớp đang hiện; kéo giãn cột, dải dưới bản đồ, các bảng nổi.
- Lưu kết quả thành tệp HTML tự chứa (phát hiện thay đổi, thống kê lớp phủ, phân loại, vùng chọn, câu trả lời của trợ lý AI): số liệu, bảng, biểu đồ, bản đồ có khung, lưới toạ độ và chú giải, nhận định; vùng chọn còn xuất được GeoTIFF, GeoJSON; biểu đồ lưu SVG, PNG; dải ảnh theo năm lưu PNG.
- Gộp nhiều tệp tiến độ JSON (nhiều người, nhiều lần làm) một lần; nhãn khác nhau được giải theo cách chọn, đánh dấu xem lại, liệt kê CSV.
- Cài như ứng dụng (PWA) trên điện thoại, máy tính bảng, máy tính: biểu tượng riêng, cửa sổ riêng, mở được khi mất mạng (giao diện, điểm, nhãn đã lưu), báo bản mới, mở tệp tiến độ bằng ứng dụng; nút "⤓ Cài ứng dụng" hiện hộp cài của trình duyệt hoặc hướng dẫn theo thiết bị. Các tệp `manifest.webmanifest`, `sw.js`, `icons/` cần đưa lên cùng `index.html`.
- Landsat 1987-2026 (bản 3.0): nguồn ảnh quang học thứ hai; lớp Landsat 6 băng tính trong trình duyệt (tổ hợp màu theo tên băng, chỉ số dùng được với 6 băng, nhiệt độ bề mặt, nguồn điểm ảnh, cảm biến) chọn năm ngay trong lớp; màu thật, PC1-5 của PCA phổ chuỗi năm, embedding Landsat; dải ảnh, giá trị tại điểm, đồ thị theo năm; phát hiện thay đổi, IR-MAD và xu hướng chọn được nguồn ảnh Landsat (30 m, so hai năm bất kỳ từ 1987).
- Bản 3.1: ranh giới hành chính chỉnh được màu, độ dày, kiểu nét, nền, hiện tên xã và tên tỉnh (mặc định kiểu sáng, rõ trên ảnh vệ tinh); gộp nhiều xã thành một vùng (gõ tên không dấu, dán danh sách tên kèm tỉnh, nhấp trên bản đồ), hoà tan ranh giới, dùng làm phạm vi ở mọi bảng phân tích và xuất GeoJSON; Sentinel-2 trực tuyến cho vùng chưa có dữ liệu sẵn: tìm cảnh L2A trên Element 84 Earth Search theo tháng tự chọn (qua năm được), chấm cảnh theo lớp SCL trong phạm vi, chọn ít cảnh nhất, ghép trung vị ngay trong trình duyệt từ COG trên AWS (màu thật, tổ hợp màu, chỉ số), dải ảnh và giá trị tại điểm, kế hoạch cảnh lưu CSV, JSON.
- Bản 3.2: S2 trực tuyến có R-G-B tuỳ chọn và xem một cảnh theo ngày; giá trị tại điểm ghi cảnh nào quang đãng, cảnh nào mây đúng tại điểm; đồ thị theo năm và theo cảnh tại điểm (mỗi năm có giá trị khi có cảnh quang đãng, chấm từng cảnh trong năm, CSV); khi gán nhãn ghi ảnh đã xem (cảnh S2 và ngày, Wayback, lớp đang bật), xuất cột `anh` trong CSV; dải ảnh EOX báo rõ năm không có ảnh (như 2017 ở Việt Nam).

## Cấu trúc kho

| thư mục, tệp | nội dung |
|---|---|
| `index.html` | trang đã dựng, là thứ được đăng lên web |
| `cau_hinh.json` | cấu hình web (xem dưới) |
| `src/` | mã nguồn trang: `tpl.html` (khung, CSS, lõi), `*_ui.js`, từ điển `i18n.json` và các tệp sinh từ điển |
| `tools/dung_trang.py` | dựng `index.html` từ `src/` |
| `tools/ai_relay/` | relay AI: `ai_relay_gas.gs` (Google Apps Script, miễn phí) và `ai_relay.py` (Python chuẩn, Docker cho Hugging Face Space hoặc VPS); `tools/tao_o_relay.py` sinh ô Colab `colab/HF_AI_RELAY_cell.py` |
| `tools/phuc_vu_cuc_bo.py` | máy chủ tĩnh cục bộ có HTTP Range, để thử trang với dữ liệu trên máy |
| `tests/` | bài thử jsdom trên dữ liệu giả (`mk_fixtures.py` tạo dữ liệu, `chay_het.sh` chạy tất cả) |
| `colab/` | ô và notebook Colab dựng dữ liệu rồi đẩy lên Hugging Face |
| `docs/TRIEN_KHAI.md` | hướng dẫn đưa lên GitHub Pages và cập nhật |
| `docs/DU_LIEU_2_7.md` | ranh giới Việt Nam, bản đồ lớp phủ toàn cầu (ô Colab, dùng lại ảnh GL_* trên Drive không cần GEE), thống kê, phân loại, ảnh nền mới, thay đổi 2.7.1 |
| `docs/BAN_2_8.md` | GeoTIFF có nodata, hồi quy xu hướng, IR-MAD, xuất bản đồ in ấn, độ trong suốt, kéo giãn bảng |
| `docs/BAN_2_9.md` | sửa lỗi 'offset' khi phát hiện thay đổi cả tỉnh; xuất bản đồ có quản lý lớp, chú giải kèm diện tích, PDF có toạ độ, GeoTIFF; báo cáo HTML có bản đồ đầy đủ; xuất vùng, biểu đồ, dải ảnh; gộp nhiều tệp tiến độ |
| `docs/BAN_2_9_1.md` | cài như ứng dụng (PWA): manifest, service worker, biểu tượng, nút cài, mở tệp bằng ứng dụng, chạy khi mất mạng |
| `docs/BAN_3_0.md` | Landsat 1987-2026 trên trang: lớp 6 băng, nhóm lớp, dải ảnh, giá trị tại điểm, đồ thị, nguồn ảnh cho phát hiện thay đổi và xu hướng |
| `docs/BAN_3_1.md` | ranh giới hành chính (màu, tên xã), gộp xã thành vùng, Sentinel-2 trực tuyến từ AWS (tìm cảnh, chấm SCL, ghép trung vị, offset theo cờ `boa_offset_applied`) |
| `docs/BAN_3_2.md` | S2 trực tuyến: đổi băng, một cảnh, chuỗi tại điểm theo năm và theo cảnh, ghi ảnh đã xem khi gán; sửa 'Request failed', ô trắng EOX 2017 |
| `docs/BAN_3_3.md` | ranh giới toàn thế giới từ OpenStreetMap (Nominatim, Overpass), đồ thị theo năm nhanh hơn |
| `docs/LANDSAT_PHUONG_AN.md` | phương án dữ liệu Landsat: dựng lại trên GEE (chính sách cảm biến, lọc, mùa khô, cờ nguồn), chuẩn hoá IR-MAD, PCA, embedding; notebook `colab/ls_HF_LANDSAT.ipynb`, `colab/ls_GEE_tk1..4.ipynb` |
| `docs/AI_RELAY.md` | trợ lý AI: chọn nhà cung cấp, dựng relay không cần VPN, cách lưu khoá, dữ liệu gửi đi |

## Cấu hình web (`cau_hinh.json`)

| khoá | ý nghĩa |
|---|---|
| `hf_repo`, `hf_rev` | bộ dữ liệu **Hugging Face** và nhánh mặc định (không phải kho GitHub; người dùng vẫn đổi được trong Cài đặt) |
| `nam_can_gan` | các năm cần gán mặc định |
| `bao_loi.email` | địa chỉ nhận báo lỗi; để trống thì nút báo lỗi chỉ cho chép nội dung |
| `gioi_thieu` | tác giả (vi, ru, en), email liên hệ, đơn vị, hiện trong hộp Giới thiệu |
| `bao_loi.github` | `tài-khoản/kho` để hiện thêm nút tạo issue trên GitHub (tuỳ chọn) |
| `overpass` | máy chủ Overpass cho OSM trực tiếp |

Địa chỉ email đặt ở đây sẽ công khai trong trang; nên dùng một hộp thư riêng cho báo lỗi.

## Đăng lên GitHub Pages

Xem `docs/TRIEN_KHAI.md`. Tóm tắt: tạo kho, đẩy thư mục này lên nhánh `main`, vào Settings, Pages, chọn
Source: Deploy from a branch, `main`, `/ (root)`. Quy trình `.github/workflows/trang-web.yml` (chỉ đăng `index.html` và
`cau_hinh.json`) là cách thay thế, mặc định chỉ chạy khi bấm tay.

## Phát triển

```bash
python tools/dung_trang.py                    # dựng lại index.html sau khi sửa src/
cd src && python trich_khoa.py && python gen_i18n.py && cd ..   # sau khi thêm câu cần dịch
bash tests/chay_het.sh                        # bài thử; cần node và các gói ghi ở đầu tệp
```

## Nguồn dữ liệu và ghi công

- Ảnh Sentinel-2: Contains modified Copernicus Sentinel data (2017-2026), xử lý trên Google Earth Engine.
- Sentinel-2 trực tuyến (bản 3.1): Copernicus Sentinel-2 L2A (ESA), ảnh COG trên AWS Open Data (Sentinel-2 Cloud-Optimized GeoTIFFs), chỉ mục Element 84 Earth Search.
- Bản 3.3: ranh giới toàn thế giới © OpenStreetMap contributors (ODbL), tìm qua Nominatim, các cấp hành chính qua Overpass API.
- Bản 3.4: Landsat Collection 2 Level-2 (USGS) và Copernicus Sentinel-1 RTC (ESA, CC BY 4.0), đọc trực tuyến qua Microsoft Planetary Computer.
- Bản 3.5: lấy mẫu nhanh: nạp trước điểm kế tiếp, gợi ý lớp tại chỗ (kNN, có gán mù để đo độ đúng), chế độ lưới (xem docs/BAN_3_5.md).
- Bản 3.6: đường mùa vụ có thêm Sentinel-1 RTC (ESA, CC BY 4.0) đọc tại điểm qua API của Microsoft Planetary Computer; nạp trước tới 20 điểm (xem docs/BAN_3_6.md).
- Bản 3.7: lấy điểm mẫu từ Google Earth / Street View (dấu tâm, toạ độ, ngày ảnh, dán vào geoportal; xem docs/BAN_3_7.md). Ảnh Google Earth thuộc Google; điểm mẫu là kết quả giải đoán của người lấy mẫu.
- Bản 3.8: toạ độ giao nhiều tia nhìn Street View, nút Dán điểm (xem docs/BAN_3_8.md).
- Bản 3.9: đường mùa vụ 12 tháng, Sentinel-2 đọc trực tuyến tại điểm, trung vị các cảnh quang đãng mỗi tháng (xem docs/BAN_3_9.md).
- Bản 3.10: Overture Maps (nhà, điểm dịch vụ, thống kê chức năng quanh điểm) và nhiệt độ bề mặt Landsat ở đường mùa vụ (xem docs/BAN_3_10.md).
- Bản 3.10.1: ô đến mã đi theo điểm, thang màu cho mọi lớp vẽ bằng bảng màu, POI Overture ẩn / hiện theo nhóm và bấm xem thông tin POI, nhà, bấm vào đồ thị mùa vụ xem giá trị, chọn đường S1 (VV, VH, VH−VV) (xem docs/BAN_3_10_1.md).
- Bản 3.11: nguồn mới chuẩn bị trên Colab rồi đẩy lên Hugging Face (colab/HF_311_NGUON_MOI_cell.py): AlphaEarth 64 chiều (độ giống giữa các năm, gợi ý lớp), OPERA DIST, DSWx, ánh sáng đêm VIIRS, GlobalBuildingAtlas; giá trị thật kèm đơn vị (xem docs/BAN_3_11.md).
- Bản 3.11.1: bấm vào thang màu (và mọi khung trên bản đồ) không còn tạo điểm tra cứu; tự mở Google Earth một tab (chép toạ độ để dán), nhắc khi mở Google Earth quá nhiều (xem docs/BAN_3_11_1.md).
- Bản 3.12: phân loại từ điểm mẫu lấy thêm mẫu ở vùng xung quanh (2, 5, 10 km) hoặc mọi điểm đã gán, phân loại riêng phạm vi đã chọn; đọc ảnh UTM chính xác hơn ở phạm vi rộng (xem docs/BAN_3_12.md).
- Bản 3.13: bản đồ xuất ghi tên lớp theo ngôn ngữ, tên tệp đủ thông tin, nhãn địa danh dự phòng (Google, CARTO); chọn xã bằng ô tích và lưu thành vùng gộp, xuất bản đồ theo các xã chọn; xuất điểm mẫu Shapefile; quản lý phương án (xem, đến, đổi tên, xuất bản đồ, GeoTIFF) (xem docs/BAN_3_13.md).
- Bản 3.14: phân loại nhiều năm một lần (một phương án nhiều năm); hậu xử lý (đồng nhất trong đối tượng, lọc đa số, bỏ mảnh nhỏ, làm mịn theo năm); tên phương án, tiêu đề, phụ đề bản đồ theo ngôn ngữ đang chọn (xem docs/BAN_3_14.md).
- Bản 3.15: phân loại theo khối cho phạm vi lớn (huấn luyện một lần, phân loại từng khối 512 × 512 điểm ảnh rồi ghép; lưới đơn quá lớn thì tự chuyển), chạy được cả tỉnh, nhiều năm; gộp nhiều phương án (ví dụ từng xã) thành một bản đồ (xem docs/BAN_3_15.md).
- Bản 3.16: xuất bản đồ nhiều năm: từng năm một tệp (ZIP kèm bảng diện tích CSV) hoặc ghép các năm trong một ảnh (cùng phạm vi, cùng tỉ lệ, chung chú giải, bảng diện tích từng lớp theo năm và cột thay đổi) (xem docs/BAN_3_16.md).
- Bản 3.16.1: hộp gộp tệp tiến độ đóng được (nút Đóng trùng mã); tiến độ lớn hơn bộ nhớ localStorage được lưu trong IndexedDB và nạp lại khi mở trang; sau khi gộp báo số điểm từng bộ (xem docs/BAN_3_16_1.md).
- Bản 3.17: Chọn vùng có biểu đồ diện tích theo ngưỡng (0..0.4): độ thuần theo bản đồ tham chiếu, độ phủ điểm đã gán cùng lớp, điểm lớp khác bị chọn, bước nhảy diện tích; gợi ý khoảng ngưỡng, nhấp để đặt ngưỡng, tô bản đồ theo ngưỡng vào vùng, xuất CSV (xem docs/BAN_3_17.md).
- Bản 3.17.1: phần đầu các bảng nổi (tiêu đề, thông báo trạng thái/lỗi, nút thu gọn/đóng; ở Chọn vùng cả hàng công cụ và dòng gợi ý) và hàng nút + trạng thái của hộp Xuất bản đồ, Gộp tệp, Trợ lý AI được ghim khi cuộn (xem docs/BAN_3_17_1.md).
- Bản 3.18: sơ đồ lớp xếp tầng (nút 🧱): các lớp chọn thành từng tấm nhìn nghiêng xếp chồng, cắt theo ranh giới vùng, xã, tỉnh hoặc hình tròn, vuông, lục giác…; mỗi năm một tầng, tầng đáy tổng hợp, kéo để xoay; xuất PNG/JPEG, ảnh động WebM (xem docs/BAN_3_18.md).
- Bản 3.18.1: xếp tầng — xem trước hiện dần, ▶ xem chuyển động, tổ hợp kênh riêng từng tầng (S2 10 băng, Landsat, DEM), mẫu trình bày; video chính xác từng khung MP4 (H.264) hoặc WebM (VP9) với 5 kiểu chuyển động, có xoay vòng 360° (xem docs/BAN_3_18_1.md).
- Bản 3.19: hồi quy chỉ số theo ảnh đa thời gian theo luận án (mọi cảnh Sentinel-2 hoặc Landsat quang đãng, hệ số góc, R², p từng điểm ảnh theo từng cặp năm và cả khoảng, 5 cấp biến động, bảng kiểu bảng 25, theo xã, đối chiếu lớp phủ, chuỗi tại điểm); thanh công cụ theo 4 nhóm có biểu tượng (xem docs/BAN_3_19.md).
- Bản 3.19.1: xuất điểm mẫu theo từng bộ: chọn bộ trong hộp Xuất…, mỗi bộ một tệp (nhiều bộ gói ZIP) hoặc gộp; CSV, GeoJSON, Shapefile, tệp tiến độ riêng của bộ; cột năm theo bộ; CSV dạng dài ghi đủ cột (xem docs/BAN_3_19_1.md).
- Bản 3.20: vùng nghiên cứu vẽ ngay trên bản đồ ở bất kỳ đâu trên Trái Đất (chữ nhật, đa giác, vòng tròn, tự do, khung nhìn; nhập GeoJSON, KML, KMZ, Shapefile; dán WKT, toạ độ), dùng làm phạm vi ở mọi công cụ; báo vùng trong hay ngoài bộ dữ liệu sẵn có; diện tích trên ellipsoid WGS 84 (xem docs/BAN_3_20.md).
- Bản 3.21: giám sát toàn diện một vùng ở bất kỳ đâu (Sentinel-2, Landsat có nhiệt độ bề mặt, HLS, MODIS phản xạ/NDVI/nhiệt độ, Sentinel-1; mọi chỉ số của thư viện; ảnh tổng hợp trung vị/trung bình/nhỏ nhất/lớn nhất từng kỳ; chuỗi, xu thế Sen + Mann–Kendall cả vùng và từng điểm ảnh; mặt nước, đường bờ, chất lượng nước; JRC, WorldCover, Esri LULC, DEM, vùng cháy; nhận định tự động); hành chính tại điểm nhấp (mọi cấp, OpenStreetMap); xuất bản đồ nhiều kỳ; báo cáo tổng hợp HTML/ZIP (xem docs/BAN_3_21.md).
- Bản 3.21.1: nhập toạ độ ở ô tìm trên bản đồ (thập phân, độ-phút-giây, chữ bán cầu Anh/Việt/Nga, UTM, VN-2000 múi 3°/6°, đường dẫn Google Maps/OSM/Yandex); dấu điểm có toạ độ mọi dạng để sao chép và các nút tra cứu điểm, thêm điểm mẫu, hành chính tại điểm, vùng tròn; ô toạ độ khi chọn hành chính tại điểm; dán toạ độ các dạng trên tạo điểm mẫu (xem docs/BAN_3_21_1.md).
- Bản 3.21.2: giám sát tin cậy hơn (độ phủ dữ liệu từng kỳ, loại kỳ thiếu ảnh và kỳ bất thường, diện tích hiệu chỉnh theo độ phủ, xu thế theo mùa cho chuỗi tháng/quý, so sánh năm đầu – năm cuối, chỉ số đất trên phần đất ổn định) và báo cáo dễ hiểu (tóm lại, kết luận có độ tin cậy, toạ độ nơi thay đổi, khuyến nghị, cách đọc; ảnh năm và theo tháng, bảng tổng hợp chỉ số, JPEG) (xem docs/BAN_3_21_2.md).
- Bản 3.21.3: Giám sát toàn diện chạy nhiều nguồn ảnh một lần (nguồn chính + nguồn thêm, mỗi nguồn từ năm có ảnh), thẻ chuyển nguồn, khung đối chiếu các nguồn (mặt nước, chỉ số chung: thống nhất, mâu thuẫn, nhịp theo năm), CSV và báo cáo nhiều nguồn; ước lượng và giới hạn bộ nhớ; tính toán từng khúc không làm đơ trang; báo cáo và ZIP lớn tạo bất đồng bộ (toBlob, Blob từng phần, CRC từng khúc, ảnh tách thư mục hinh/, tiến độ, ước tính dung lượng, nút Dừng). Xem docs/BAN_3_21_3.md.
- Bản 3.22: đo dịch chuyển đường bờ tự động kiểu DSAS sau mỗi lần giám sát (đường bờ từng năm, đường cơ sở tự động, mặt cắt vuông góc, NSM, SCE, EPR, LRR, đoạn nóng, độ cao đường bờ theo DEM, GeoJSON, CSV, mục báo cáo); thẻ Nguyên nhân với ERA5, GloFAS, NASA POWER, mực nước biển NOAA (TOPEX → Sentinel-6), trạm NOAA và tương quan theo năm; hành chính tại điểm mọi cấp OSM, ranh giới geoBoundaries ADM0–ADM5 mọi quốc gia; Sentinel-3 OLCI, Sentinel-5P qua Copernicus Data Space bằng khoá người dùng. Xem docs/BAN_3_22.md.
- Bản 3.22.1–3.22.2: ô tìm trên bản đồ nhận toạ độ chép từ mọi nơi (vĩ độ, kinh độ trên hai dòng; dấu phút/giây bằng ký tự trông giống nhau ʹ ʺ ˝ ′ ″; ký tự vô hình; chữ bán cầu tiếng Nga С Ю В З; 44d18m15s); danh sách gợi ý không còn bị nút vẽ che; sửa lỗi hộp Giám sát trống và các chức năng từ 3.21.1 không chạy sau khi đã chọn nguồn Sentinel-3/5P. Xem docs/BAN_3_22_1.md.
- Bản 3.23: Hồi quy chỉ số không tính mặt nước ổn định là biến động (tần suất nước từng năm theo SCL/QA_PIXEL/MNDWI; nước → đất, đất → nước vẫn là biến động); thẻ Vùng biến động: vùng liền cùng chiều (vừa + mạnh hoặc chỉ mạnh, diện tích tối thiểu) với diện tích, toạ độ tâm, điểm đại diện, khung bao, xã, và thời điểm biến động từ chuỗi theo ngày chụp (mùa + bậc nhảy / bắt đầu đổi dần / xu thế, BIC, loại ngoại lai); đồ thị, viền trên bản đồ, CSV, GeoJSON, điểm kiểm tra, lấy làm vùng nghiên cứu; thời điểm tại điểm. Xem docs/BAN_3_23.md.
- Bản 3.24: nguồn trực tuyến cho mọi công cụ, mọi vùng: lõi đọc của Giám sát (Sentinel-2, Landsat, HLS, MODIS 09A1/13Q1/11A2, Sentinel-1, Sentinel-3 OLCI, Sentinel-5P) dùng chung; Hồi quy chỉ số có mọi nguồn này (chỉ số theo nguồn, mặt nước radar/MNDWI, tại điểm, ngưỡng theo phân bố); Phát hiện thay đổi và Xu hướng chọn được nguồn trực tuyến; đặc trưng trực tuyến cho Phân loại, Chọn vùng; lớp phủ ESA WorldCover, Esri LULC trực tuyến; Vùng nghiên cứu không khoá công cụ, thêm Giám sát. Xem docs/BAN_3_24.md.
- Bản 3.25: mở cả đa giác vùng biến động trong Google Earth: nút 🌍 ở từng dòng bảng Vùng biến động, trong chi tiết vùng và phía trên bảng chép KML (viền có lỗ và nhiều mảnh, màu giảm/tăng, mô tả có diện tích, tâm, thời điểm biến động, bảng thuộc tính, LookAt) rồi mở Google Earth đúng khung vùng lần đầu; trong Google Earth bấm Ctrl+V; nút KML tải tệp cho Google Earth Pro, QGIS; vùng nghiên cứu cũng có nút này. Xem docs/BAN_3_25.md.
- Bản 3.26: bằng chứng ảnh vệ tinh trước – sau cho các vùng biến động đã tích: ảnh trước và sau cắt quanh vùng có viền, thước tỉ lệ, mũi tên bắc, ngày chụp; hàng chỉ số theo thang màu, hàng Esri Wayback độ phân giải cao (bản trước và bản đầu tiên có ảnh mới), đồ thị chuỗi; mốc quanh thời điểm biến động, đầu – cuối kỳ hoặc hai ngày tự chọn; tổ hợp băng sẵn có, tự chọn R, G, B hoặc chỉ số, kéo giãn chung; xuất PNG/JPEG, ZIP kèm GeoTIFF và CSV. Xem docs/BAN_3_26.md.
- Bản 3.27: công cụ «Ảnh → bản đồ» chuyển ảnh vệ tinh độ phân giải cao (ảnh nền đang xem, Esri mới nhất, bản Esri Wayback, hoặc ảnh tải lên) thành bản đồ lớp phủ dạng vector bằng xử lý ảnh cổ điển: luật màu HSV, siêu điểm ảnh SLIC, gán bóng đổ, hình thái học, khối nhà và lấp lỗ, đa giác hoá nhà (hình chữ nhật bao nhỏ nhất, Douglas–Peucker); xem từng bước, chỉnh ngưỡng, lấy mẫu màu, số hoá tay, nhà OSM; xuất bản đồ PNG, GeoJSON, GeoTIFF, CSV. Mọi bảng nổi và hộp thoại vừa màn hình điện thoại, tấm dưới tự thu khi mở bảng. Xem docs/BAN_3_27.md.
- Bản 3.28: mô hình EdgeTAM (Meta, Apache-2.0) chạy ngay trong trình duyệt để tách từng nhà trong công cụ «Ảnh → bản đồ»: kéo khung quanh nhà, chạm vào mái, hoặc tự tách nhà cả ảnh (lưới điểm trên vùng mái, lọc theo IoU dự đoán, diện tích, độ chồng lấn). Trang tự chọn cấu hình theo thiết bị: WebGPU (mã hoá fp32, giải mã fp16/fp32) hoặc CPU WebAssembly (mã hoá fp16, giải mã int8), hỏi trước khi tải trên điện thoại, tải một lần rồi lưu trong máy, chạy trong Web Worker, tự chuyển CPU khi GPU lỗi. Nhà từ mô hình vào khối nhà, bản đồ PNG và GeoJSON. Xem docs/BAN_3_28.md.
- Bản 3.28.1: «Ảnh → bản đồ» không còn từ chối khung trên 4,2 triệu điểm ảnh: ảnh nền ghép theo dải, các bước ③–⑧ chạy lần lượt từng phần (lõi ≤ 1400 × 1400, lề 128 điểm ảnh) rồi ghép lõi, các bước ⑨–⑪ chạy trên cả ảnh nên nhà ở chỗ nối không bị cắt; giới hạn theo bộ nhớ máy (khoảng 32 triệu điểm ảnh với 8 GB), vượt thì gợi ý mức phóng vừa; ảnh xem trước và bản đồ PNG thu về khoảng 4 triệu điểm ảnh, GeoTIFF và GeoJSON giữ đủ độ phân giải. Xem docs/BAN_3_28_1.md.
- Bản 3.29: «Ảnh → bản đồ» tách «📷 Lấy ảnh» khỏi «▶ Chạy luật màu»: có ảnh là dùng được ngay mô hình EdgeTAM (tự tách nhà theo mặt nạ mái nhanh khi chưa chạy luật màu), lấy mẫu màu, số hoá tay; ▶ chạy trên đúng ảnh đã lấy. Khối «🗂 Lớp và kết quả»: bật tắt từng lớp của kết quả đang làm; lưu kết quả vào trình duyệt (IndexedDB) kèm khung ảnh, nguồn và bản Wayback, vùng, tham số, bước đã chạy, cấu hình mô hình, thống kê, đối tượng vector; hiện nhiều kết quả trên bản đồ, đổi tên, mở lại để sửa (tái lập đúng thống kê), xuất GeoJSON có siêu dữ liệu, xuất gộp, so sánh (bảng, chênh lệch, CSV); tự lưu khi lấy ảnh khung khác. Xem docs/BAN_3_29.md.
- Bản 3.30: mọi bảng có hàng tiêu đề đều sắp xếp được theo cột (nhấp tiêu đề: tăng dần, giảm dần, về thứ tự gốc; tự nhận cột số, ngày, chữ theo ngôn ngữ; ô trống và hàng tổng giữ cuối; bảng vẽ lại giữ cách xếp). Bảng vùng biến động của Hồi quy chỉ số xếp trên toàn bộ vùng, CSV, GeoJSON và viền trên bản đồ theo cùng thứ tự; bảng theo xã có đủ mọi xã, hiện các dòng đầu theo thứ tự đang xếp. Xem docs/BAN_3_30.md.
- Bản 3.31: phát hiện thay đổi bằng các phép phân tích ảnh cổ điển. Công cụ riêng «Thay đổi cổ điển» trên ảnh trực tuyến (hai năm tổng hợp hoặc hai ngày): hiệu (dNDVI, dNBR…), tỉ số, log tỉ số, hiệu chuẩn hoá, hồi quy ảnh, vectơ thay đổi CVA có hướng, PCA đa thời gian; chuẩn hoá bức xạ tương đối; ngưỡng Kittler – Illingworth, Otsu, trung tâm ± kσ bền, phân vị, tự nhập; mở, đóng hình thái, diện tích tối thiểu; biểu đồ tần suất, bảng lớp và mảng, xuất GeoTIFF, GeoJSON, CSV. Bằng chứng ảnh của Hồi quy chỉ số có thêm hàng biến thay đổi và mặt nạ, kèm tỉ lệ điểm ảnh thay đổi trong và ngoài vùng. Xem docs/BAN_3_31.md.
- Bản 3.32: đánh giá đáng tin cậy theo đề xuất rút từ sách. Thay đổi cổ điển: đánh giá độ chính xác và diện tích hiệu chỉnh theo Olofsson (điểm kiểm tra phân tầng, giải đoán mù trên ảnh trước – sau, khoảng tin cậy 95 %, CSV), ma trận từ – sang trong mặt nạ, lọc nhiễu hạt Lee/Frost, ngưỡng K–I theo ô và EM, kiểm tra lệch đăng ký bằng tương quan pha. Phân loại: kiểm định chéo theo khối không gian cạnh kiểm định ngẫu nhiên, bản đồ độ bất định, lấy mẫu chủ động thành bộ điểm cần gán. Xem docs/BAN_3_32.md.
- Bản 3.33: vùng đệm quanh phạm vi Giám sát toàn diện. Ô «Vùng đệm» (km) mở rộng phạm vi ra xung quanh vùng đã chọn, xem trước ranh vùng chọn và ranh ngoài vùng đệm trên bản đồ; ảnh đọc một lần trên vùng mở rộng, mỗi nguồn cho ba kết quả (toàn bộ, riêng vùng chọn, riêng vành đệm) với thẻ chuyển; khung so sánh vùng chọn với vành đệm cho mặt nước và từng chỉ số (thay đổi chung cả khu vực, chỉ trong vùng chọn, chỉ ở xung quanh, ngược chiều, cùng ổn định), tương quan theo năm, đồ thị hai đường, CSV và mục trong Báo cáo tổng hợp. Vành đệm tính bằng biến đổi khoảng cách Euclid chính xác trên lưới phân tích. Chi tiết: docs/BAN_3_33.md.
- Bản 3.34: công cụ «Nhiệt và nước ven biển»: đọc từng cảnh Landsat 4–9, nền nhiệt độ bền theo ô, dị thường ấm/lạnh gắn bờ, phân loại điểm nghi (xả ấm thường xuyên, nghi nước ngầm thoát ra theo dấu mùa và độ ổn định nhiệt độ, lạnh thường xuyên, đổi dấu kèm nước đục), điểm nóng Gi* với FDR, sự kiện đột xuất bằng RPCA có nhiễu, front nhiệt; độ đục Dogliotti, Secchi QAA (Lee 2016), góc màu nước; Giám sát toàn diện thêm 6 chỉ số chất lượng nước. Chi tiết: docs/BAN_3_34.md.
- Bản 3.35: chọn và xoá vùng biến động trong kết quả Hồi quy chỉ số (tích ô, Ctrl/Shift + nhấp viền trên bản đồ, tích theo điều kiện: diện tích, R², giảm/tăng, nước ↔ đất, thời điểm không rõ, khung nhìn, trong/ngoài vùng); điểm ảnh vùng đã xoá không tính trong diện tích, bảng, bản đồ (tô xám), chú giải, nhận định, CSV, GeoJSON, KML, báo cáo; giữ số thứ tự, vẫn loại khi đổi ngưỡng, khôi phục từng vùng hoặc tất cả. Khung ứng dụng máy tính Tauri 2 (thư mục desktop/, quy trình Actions «Ứng dụng máy tính» dựng tệp cài Windows, macOS, Linux) kèm nghiên cứu chọn công nghệ. Chi tiết: docs/BAN_3_35.md, docs/NGHIEN_CUU_UNG_DUNG_MAY_TINH_3_35.md.
- Bản 3.35.1: đọc ảnh trực tuyến không còn treo («tìm ảnh mãi không xong»): ô COG tải về bị hỏng làm luồng giải nén của geotiff.js lỗi mà không trả lời; nay trang tự quản luồng phụ (luôn trả lời, có hạn giờ, thay luồng hỏng), tải lại ô hỏng thẳng từ máy chủ một lần, vẫn hỏng thì bỏ qua cảnh và báo một lần; ô 0 byte coi là không có dữ liệu. Chi tiết: docs/BAN_3_35_1.md.
- Bản 3.36: «Bằng chứng ảnh» chọn ảnh Esri Wayback trước – sau theo ngày chụp (lớp siêu dữ liệu World_Imagery_Metadata của từng bản phát hành, tại điểm đại diện của vùng), không theo ngày phát hành: Esri hay phát hành lại cùng một lần chụp dưới mã ô mới, nên cách cũ có thể cho hai ảnh «trước», «sau» là một (hoặc ảnh «sau» chụp trước thay đổi). Nhãn ghi ngày chụp, độ phân giải, bản phát hành; «SAU?» khi chỉ có ảnh chụp giữa hai ngày quan sát; ô sau để trống khi chưa có ảnh chụp sau thay đổi; tam giác ngày chụp trên đồ thị; CSV thêm wayback_chup_truoc, wayback_chup_sau, wayback_sau_kieu. `src/rel.js` thêm `REL_MD` (tên lớp siêu dữ liệu của 199 bản phát hành).
- Bản 3.36.1: vùng biến động bấm chọn được ở mọi chỗ: viền vẽ cho mọi vùng trong khung nhìn (trước đây chỉ 200 vùng đầu bảng theo thứ tự đang xếp), bấm vào ô có màu là chọn vùng chứa ô đó kể cả chỗ chưa có viền, Ctrl/Shift + bấm để tích; thẻ «Tại điểm»: bấm bản đồ là đọc chuỗi, nút «Bằng chứng ảnh tại điểm» (ảnh trước – sau của ô lưới chứa điểm), xem vùng và bằng chứng ảnh của vùng chứa điểm. Chi tiết: docs/BAN_3_36_1.md.
- Bản 3.37: «Lún đất» (InSAR): các lớp đọc từ embedding InFORM (Tiwari và cs. 2026, CC BY 4.0; Sentinel-1, 2019–2023) do notebook InFORM_Lab_v2 mục 6 đẩy lên Hugging Face: tốc độ gần thẳng đứng, tốc độ theo ba quỹ đạo, sáu cụm hành vi, ảnh màu; giá trị tại điểm; tìm nơi biến dạng giống điểm đã chọn (cos của 16 thành phần chính), xuất GeoTIFF. Tốc độ là ước lượng gián tiếp, chưa kiểm chứng bằng thuỷ chuẩn hay GNSS.
- Bản 3.37.1: lớp InSAR luôn nằm trên ảnh Sentinel-2 (trước đó bị ảnh S2 đang bật che mất); bấm cạnh ô InSAR thì lấy ô có dữ liệu gần nhất trong khoảng 250 m.
- Ảnh Landsat: USGS Landsat Collection 2 Level-2 (TM, ETM+, OLI, OLI-2), courtesy of the U.S. Geological Survey; tổng hợp mùa khô trên Google Earth Engine.
- Ảnh nền: Esri World Imagery, Esri Wayback.
- OpenStreetMap: © OpenStreetMap contributors, giấy phép ODbL 1.0.
- Ranh giới hành chính: thanglequoc/vietnamese-provinces-database (MIT), dẫn xuất từ Bản đồ tham khảo đơn vị hành chính Việt Nam (sapnhap.bando.com.vn).
- Lớp phủ toàn cầu (CC BY 4.0): Dynamic World V1 (Google, WRI), Esri / Impact Observatory 10 m Annual LULC, ESA WorldCover 2020, 2021, GLC_FCS30D (Zhang và cs. 2024).
- Sentinel-2 cloudless 2016-2025 by EOX IT Services GmbH (Contains modified Copernicus Sentinel data), CC BY-NC-SA 4.0: chỉ dùng phi thương mại. Ảnh nền Google dùng theo điều khoản của Google.
- DEM: © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.
  The organisations in charge of the Copernicus programme by law or by delegation do not incur any liability for any use of the Copernicus WorldDEM-30.
- Danh sách chỉ số: Index DataBase (IDB), theo tệp tổng hợp của tác giả.
- Hệ thống lớp, điểm kiểm định và các lớp dẫn xuất: luận án của Phạm Đăng Hiển (MIIGAiK).

## Giấy phép

Mã nguồn theo giấy phép MIT (tệp `LICENSE`). Dữ liệu theo giấy phép của từng nguồn ở trên.
