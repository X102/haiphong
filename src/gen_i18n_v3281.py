# Bản 3.28.1: «Ảnh → bản đồ» với khung lớn: chia phần, xử lý lần lượt rồi ghép (thay cho lỗi «quá lớn»).
R3281 = [
("vượt sức bộ nhớ máy này (tối đa khoảng {t} triệu điểm ảnh): chọn mức {z2} hoặc vùng nhỏ hơn",
 "превышает память этого устройства (не более {t} млн пикселей): выберите уровень {z2} или меньшую область",
 "exceeds this device's memory (about {t} million pixels at most): choose level {z2} or a smaller area"),
("sẽ chia thành {n} phần, xử lý lần lượt rồi ghép lại", "будет разбито на {n} частей, они обрабатываются по очереди и сшиваются", "will be split into {n} parts, processed one by one and merged"),
("khung {w} × {h} điểm ảnh ({n} triệu) vượt sức bộ nhớ máy này (tối đa khoảng {t} triệu): chọn mức {z2} hoặc vùng nhỏ hơn",
 "кадр {w} × {h} пикселей ({n} млн) превышает память этого устройства (не более {t} млн): выберите уровень {z2} или меньшую область",
 "the {w} × {h} pixel frame ({n} million) exceeds this device's memory (about {t} million at most): choose level {z2} or a smaller area"),
("{n} phần", "частей: {n}", "{n} parts"),
("phần {i}/{n}", "часть {i}/{n}", "part {i}/{n}"),
("ghép vào ảnh lớn…", "сшивка с общим снимком…", "merging into the full image…"),
("Ảnh lớn: chia {n} phần, xử lý lần lượt rồi ghép; ảnh xem trước và bản đồ PNG thu về {a} × {b} điểm ảnh, GeoTIFF và GeoJSON giữ đủ độ phân giải.",
 "Большой снимок: {n} частей обработаны по очереди и сшиты; превью и карта PNG уменьшены до {a} × {b} пикселей, GeoTIFF и GeoJSON сохраняют полное разрешение.",
 "Large image: {n} parts processed one by one and merged; the previews and the PNG map are reduced to {a} × {b} pixels, the GeoTIFF and GeoJSON keep full resolution."),
]
HELP3281 = {
  "ru": ("<li><b>Модель EdgeTAM в браузере (3.28)</b>", """
    <li><b>Большие области в «Снимок → карта» (3.28.1)</b>: кадр больше 4,2 млн пикселей больше не отклоняется. Снимок собирается полосами, шаги ③–⑧ выполняются по частям (ядро до 1400 × 1400 пикселей с перекрытием 128 пикселей), ядра сшиваются, а шаги ⑨–⑪ (кварталы застройки, полигоны, карта) считаются по всему снимку, поэтому здания на стыках частей не разрезаются. Предел задаёт память устройства (около 32 млн пикселей при 8 ГБ, 16 млн при 4 ГБ, до 12 млн на смартфоне); если кадр больше, строка размера подсказывает подходящий уровень. Превью шагов и карта PNG уменьшаются примерно до 4 млн пикселей, GeoTIFF и GeoJSON сохраняют полное разрешение.</li>"""),
  "en": ("<li><b>EdgeTAM model in the browser (3.28)</b>", """
    <li><b>Large areas in «Image → map» (3.28.1)</b>: frames above 4.2 million pixels are no longer refused. The image is assembled in strips, steps ③–⑧ run part by part (cores up to 1400 × 1400 pixels with a 128-pixel overlap), the cores are merged, and steps ⑨–⑪ (building blocks, polygons, map) run on the whole image, so buildings on part boundaries are not cut. The limit follows the device memory (about 32 million pixels with 8 GB, 16 million with 4 GB, up to 12 million on phones); if the frame is larger, the size line suggests a level that fits. Step previews and the PNG map are reduced to about 4 million pixels, the GeoTIFF and GeoJSON keep full resolution.</li>"""),
}
