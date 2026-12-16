# Bản 3.36: ảnh Esri Wayback trong «Bằng chứng ảnh» chọn theo ngày chụp (lớp siêu dữ liệu của Esri), không theo ngày phát hành.
R336 = [
("Esri Wayback: tìm ngày chụp ảnh trước và sau…", "Esri Wayback: поиск дат съёмки до и после…", "Esri Wayback: finding acquisition dates before and after…"),
("chụp {d}", "съёмка {d}", "acquired {d}"),
("SAU?", "ПОСЛЕ?", "AFTER?"),
("chụp giữa hai ngày quan sát: chưa rõ trước hay sau thay đổi", "снят между двумя наблюдениями: до или после изменения, неясно", "acquired between the two observations: before or after the change is unclear"),
("ngày chụp chưa rõ (không đọc được siêu dữ liệu)", "дата съёмки неизвестна (метаданные не прочитаны)", "acquisition date unknown (metadata not read)"),
("không có ảnh chụp trước thay đổi", "нет снимка, сделанного до изменения", "no image acquired before the change"),
("không có ảnh chụp sau thay đổi", "нет снимка, сделанного после изменения", "no image acquired after the change"),
("ảnh mới nhất chụp {d}", "последний снимок: {d}", "latest image acquired {d}"),
("Esri Wayback: ảnh chọn theo ngày chụp (siêu dữ liệu Esri tại điểm đại diện), không theo ngày phát hành; ▲ trên đồ thị: ngày chụp.",
 "Esri Wayback: снимки выбраны по дате съёмки (метаданные Esri в представительной точке), а не по дате выпуска; ▲ на графике: дата съёмки.",
 "Esri Wayback: images chosen by acquisition date (Esri metadata at the representative point), not by release date; ▲ on the chart: acquisition date."),
("Esri Wayback: không đọc được ngày chụp, ảnh chọn theo ngày phát hành nên có thể là ảnh chụp trước thay đổi.",
 "Esri Wayback: дата съёмки не прочитана, снимки выбраны по дате выпуска и могут быть сделаны до изменения.",
 "Esri Wayback: acquisition dates could not be read; images were chosen by release date and may predate the change."),
]
HELP336 = {
  "ru": ("<li><b>Чтение снимков онлайн без зависаний (3.35.1)</b>", """
    <li><b>Снимки Wayback по дате съёмки (3.36)</b>: в «Снимках-доказательствах» снимки Esri Wayback до и после выбираются по дате съёмки из слоя метаданных Esri в представительной точке участка, а не по дате выпуска (новый выпуск может содержать снимок, сделанный много лет назад). Снимок «до» – последняя съёмка не позже последнего наблюдения перед изменением, снимок «после» – первая съёмка не раньше первого наблюдения после изменения; подпись указывает дату съёмки, разрешение и выпуск. Если есть только снимок между двумя наблюдениями, ячейка подписана «ПОСЛЕ?» (до или после изменения, неясно); если снимка после изменения нет, ячейка остаётся пустой с датой последней съёмки. На графике ряда даты съёмки отмечены треугольниками; в CSV добавлены столбцы wayback_chup_truoc, wayback_chup_sau, wayback_sau_kieu. Если метаданные прочитать не удалось, страница выбирает снимки по дате выпуска, как раньше, и пишет об этом на рисунке.</li>"""),
  "en": ("<li><b>Online imagery without hangs (3.35.1)</b>", """
    <li><b>Wayback images by acquisition date (3.36)</b>: in «Image evidence», the Esri Wayback before and after images are chosen by acquisition date read from the Esri metadata layer at the area's representative point, not by release date (a new release can still hold imagery acquired years earlier). The before image is the latest acquisition not after the last observation before the change, the after image the earliest acquisition not before the first observation after the change; labels give the acquisition date, resolution and release. If only an image acquired between the two observations exists, the cell reads «AFTER?» (before or after the change is unclear); if no image was acquired after the change, the cell stays empty and gives the latest acquisition date. The series chart marks acquisition dates with triangles; the CSV gains the columns wayback_chup_truoc, wayback_chup_sau, wayback_sau_kieu. If the metadata cannot be read, the page falls back to choosing by release date, as before, and says so on the figure.</li>"""),
}
