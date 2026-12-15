# Bản 3.35.1: giải nén ô COG không treo (ô hỏng tải lại, vẫn hỏng thì bỏ cảnh).
R3351 = [
("một số ô ảnh tải về bị hỏng (do mạng hoặc máy chủ): đã tải lại; cảnh nào vẫn hỏng thì được bỏ qua", "некоторые загруженные фрагменты снимков повреждены (из-за сети или сервера): они загружены повторно; снимки, оставшиеся повреждёнными, пропущены", "some downloaded image tiles were corrupted (network or server): they were downloaded again; scenes that stay corrupted are skipped"),
("ô ảnh hỏng, không giải nén được: ", "фрагмент снимка повреждён, распаковать не удалось: ", "corrupted image tile, could not be decompressed: "),
("kết quả rỗng", "пустой результат", "empty result"),
]
HELP3351 = {
  "ru": ("<li><b>Удаление участков изменений в результатах регрессии (3.35)</b>", """
    <li><b>Чтение снимков онлайн без зависаний (3.35.1)</b>: повреждённый фрагмент COG (из-за сети или сервера) больше не останавливает поиск снимков, сборку композита и чтение в точке: фрагмент загружается повторно, а если он снова повреждён, снимок пропускается и страница один раз сообщает об этом; пустой фрагмент (0 байт) считается отсутствием данных.</li>"""),
  "en": ("<li><b>Deleting change regions from regression results (3.35)</b>", """
    <li><b>Online imagery without hangs (3.35.1)</b>: a corrupted COG tile (network or server) no longer stalls scene search, compositing or point reads: the tile is downloaded again, and if it is still corrupted the scene is skipped and the page says so once; an empty tile (0 bytes) is treated as no data.</li>"""),
}
