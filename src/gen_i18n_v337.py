# Bản 3.37: lún đất (InSAR) từ embedding InFORM.
R337 = [
("đang đọc tại điểm…", "чтение в точке…", "reading at the point…"),
("chỗ này không có điểm đo InSAR (mặt nước, ruộng, cây cối thường không có)", "здесь нет точек измерения InSAR (обычно их нет на воде, полях и в зарослях)", "no InSAR measurement points here (water, fields and vegetation usually have none)"),
("ô có dữ liệu gần nhất, cách chỗ bấm khoảng {m} m", "ближайшая ячейка с данными, около {m} м от щелчка", "nearest cell with data, about {m} m from the click"),
("đang tìm nơi tương tự…", "поиск похожих мест…", "searching for similar places…"),
("phạm vi này nằm ngoài vùng có dữ liệu InFORM", "эта область вне зоны данных InFORM", "this extent is outside the InFORM data area"),
("{a} ha giống điểm đã chọn ({p} % diện tích có dữ liệu trong {v})", "{a} га похожи на выбранную точку ({p} % площади с данными, охват: {v})", "{a} ha similar to the selected point ({p} % of the area with data, extent: {v})"),
("Tốc độ gần thẳng đứng, trung vị: nơi giống {a}, cả phạm vi {b} mm/năm", "Почти вертикальная скорость, медиана: похожие места {a}, весь охват {b} мм/год", "Near-vertical rate, median: similar places {a}, whole extent {b} mm/yr"),
("giống", "сходство", "similarity"), ("xoá kết quả", "удалить результат", "clear result"),
("Lún đất (InSAR, InFORM)", "Оседание земли (InSAR, InFORM)", "Land subsidence (InSAR, InFORM)"),
("Bộ dữ liệu chưa có dữ liệu InFORM. Chạy mục 6 của notebook InFORM_Lab_v2 trên Colab rồi nạp lại trang.", "В наборе ещё нет данных InFORM. Выполните раздел 6 блокнота InFORM_Lab_v2 в Colab и перезагрузите страницу.", "The dataset has no InFORM data yet. Run section 6 of the InFORM_Lab_v2 notebook on Colab, then reload the page."),
("Tốc độ được đọc gián tiếp từ embedding InFORM, chưa kiểm chứng bằng thuỷ chuẩn hay GNSS. Nên so nơi này với nơi khác, chưa nên dùng con số tuyệt đối.", "Скорости получены косвенно из эмбеддинга InFORM и не проверены нивелированием или ГНСС. Сравнивайте места между собой, не используйте абсолютные значения.", "Rates are read indirectly from the InFORM embedding and are not validated by levelling or GNSS. Compare places with each other rather than using absolute values."),
("đang chờ bấm lên bản đồ…", "щёлкните по карте…", "click on the map…"), ("Xem tại một điểm", "Показать в точке", "Inspect a point"),
("Tìm nơi có hành vi biến dạng giống điểm này", "Найти места с похожим характером деформации", "Find places that deform like this point"),
("Quỹ đạo", "Орбита", "Orbit"), ("Giống từ", "Сходство от", "Similarity from"), ("Tìm nơi tương tự", "Найти похожие места", "Find similar places"),
("Lún đất", "Оседание", "Subsidence"),
("Lún đất từ InSAR (embedding InFORM): tốc độ, cụm hành vi, tìm nơi biến dạng giống nhau", "Оседание земли по InSAR (эмбеддинг InFORM): скорость, кластеры поведения, поиск мест с похожей деформацией", "Land subsidence from InSAR (InFORM embedding): rates, behaviour clusters, search for places that deform alike"),
] + [(f"cụm {k}, xếp theo tốc độ (1 thấp nhất)", f"кластер {k} по скорости (1 самая низкая)", f"cluster {k} by rate (1 lowest)") for k in range(1, 7)]
HELP337 = {
  "ru": ("<li><b>Выбор участка изменений щелчком в любом месте", """
    <li><b>Оседание земли по InSAR (3.37)</b>: кнопка «Оседание» открывает слои из эмбеддинга InFORM (Sentinel-1, 2019–2023): почти вертикальная скорость, скорости по трём орбитам, шесть кластеров поведения, цветной образ. Щелчок по карте показывает значения в точке, а «Найти похожие места» отмечает участки, которые деформируются так же. Скорости косвенные и не проверены нивелированием или ГНСС.</li>"""),
  "en": ("<li><b>Select change regions by clicking anywhere", """
    <li><b>Land subsidence from InSAR (3.37)</b>: the Subsidence button opens layers read from the InFORM embedding (Sentinel-1, 2019–2023): near-vertical rate, rates for three orbits, six behaviour clusters and a colour image. Clicking the map shows the values at a point, and Find similar places marks areas that deform in the same way. Rates are indirect and not validated by levelling or GNSS.</li>"""),
}
