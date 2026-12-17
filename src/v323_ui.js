/* =============================== BẢN 3.23: HỒI QUY CHỈ SỐ – VÙNG BIẾN ĐỘNG, THỜI ĐIỂM BIẾN ĐỘNG, MẶT NƯỚC ỔN ĐỊNH =============================== */
/* Thêm vào bảng Hồi quy chỉ số (bản 3.19):
   - Mặt nước ổn định (nước ở đầu và cuối kỳ theo tần suất nước từng năm) không tính là biến động: NDVI của nước dao động theo độ đục,
     tảo, mực nước nên trước đây nước hay bị xếp «biến động mạnh». Nước -> đất, đất -> nước vẫn là biến động. Tô xanh nhạt trên bản đồ.
   - Thẻ «Vùng biến động»: các điểm ảnh liền nhau cùng chiều (giảm hoặc tăng, cấp vừa và mạnh hoặc chỉ mạnh) gộp thành vùng, lọc theo diện
     tích tối thiểu; mỗi vùng: diện tích (phần mạnh), toạ độ tâm và điểm đại diện nằm trong vùng, khung bao, xã, hệ số góc, tỉ lệ nước -> đất;
     thời điểm biến động từ chuỗi trung bình của vùng theo từng ngày chụp (vbd_core.js): đột ngột giữa hai ngày chụp nào, hay bắt đầu giảm
     (tăng) dần từ lúc nào, mức thay đổi, độ tin cậy; đồ thị chuỗi và mô hình; viền vùng trên bản đồ; đến vùng; chuỗi tại điểm đại diện;
     lấy vùng làm vùng nghiên cứu; CSV, GeoJSON, điểm kiểm tra tại các vùng. Nhận định có thêm các vùng lớn nhất kèm toạ độ, thời điểm.
   - Thẻ «Tại điểm»: thêm thời điểm biến động của chuỗi đọc đúng tại điểm. */
const HQ_KHO_MB = 192;                                   // bộ nhớ tối đa cho kho chuỗi theo ngày (MB); vượt thì gộp khối f × f
HQ.o = Object.assign({boNuoc: true, nuocNg: 50, vbdMuc: "vua", vbdMin: 0.05, tg: true}, HQ.o);
const HQV = {lop: null, poly: {}, chon: null, xem: 50, tgMax: 60, tok: 0, MAU: {giam: "#c81e1e", tang: "#14843b"}, NUOC: "#9ecae1"};

/* ---------------- tính vùng ---------------- */
function hqVbdXep(ds) {                                   // 3.30: thứ tự theo cột người dùng chọn (mặc định: diện tích giảm dần); bảng, viền bản đồ, CSV, GeoJSON dùng chung
  const x = HQV.xep; if (!x || typeof xepDS !== "function") return ds;
  const f = {id: d => d.id, loai: d => T(d.loai === "giam" ? "giảm" : "tăng"), ha: d => d.ha, haManh: d => d.haManh, lat: d => d.lat, xa: d => d.xa || null, aTB: d => isFinite(d.aTB) ? d.aTB : null,
    tg: d => !d.tg ? null : d.tg.ngSau ? Date.parse(d.tg.ngSau) : d.tg.kieu === "nam" ? Date.UTC(d.tg.b, 0, 1) : null}[x.k];
  return f ? xepDS(ds, f, x.d) : ds;
}
function hqVbdDS(K, ky) {
  if (ky.vbd) return ky.vbd;
  const o = HQ.o, manh = o.vbdMuc === "manh", g = K.g, N = K.N, ra = CORE.rowArea(g), ds = [];
  ["giam", "tang"].forEach(loai => {
    const m = new Uint8Array(N), mm = new Uint8Array(N), kM = loai === "giam" ? 1 : 5, kV = loai === "giam" ? 2 : 4;
    for (let i = 0; i < N; i++) { const k = ky.cls[i]; if (k === kM) { m[i] = 1; mm[i] = 1; } else if (!manh && k === kV) m[i] = 1; }
    const L = VBD.nhan(m, g.w, g.h), R = VBD.vung(L, g.w, g.h, {dtHang: ra, a: ky.R.a, r2: ky.R.r2, manh: mm, minDt: Math.max(0, +o.vbdMin || 0) * 1e4});
    R.ds.forEach((d, k) => {
      const px = R.px.subarray(R.off[k], R.off[k + 1]), c = CORE.pixToLL(g, d.x, d.y), dx = d.dai % g.w, dy = (d.dai - dx) / g.w, p = CORE.pixToLL(g, dx + 0.5, dy + 0.5);
      const a0 = CORE.pixToLL(g, d.bb[0], d.bb[3]), a1 = CORE.pixToLL(g, d.bb[2], d.bb[1]);
      let nd = 0, dn = 0; const xa = new Map();
      for (let q = 0; q < px.length; q++) { const i = px[q]; if (ky.nuoc) { if (ky.nuoc[i] === 2) nd++; else if (ky.nuoc[i] === 3) dn++; }
        if (K.xaIdx && K.xaIdx[i]) xa.set(K.xaIdx[i], (xa.get(K.xaIdx[i]) || 0) + 1); }
      let xaM = null, xaN = 0; xa.forEach((v, kk) => { if (v > xaN) { xaN = v; xaM = kk; } });
      ds.push({loai, ha: d.dt / 1e4, haManh: d.dtManh / 1e4, n: d.n, lat: c[1], lon: c[0], latD: p[1], lonD: p[0], dai: d.dai, bbPx: d.bb, bbLL: [a0[0], a0[1], a1[0], a1[1]],
               aTB: d.aTB, aCuc: d.aCuc, r2TB: d.r2TB, nd: nd / d.n, dn: dn / d.n, xa: xaM != null ? hqTenXa(xaM) : "", px});
    });
  });
  ds.sort((a, b) => b.ha - a.ha); ds.forEach((d, k) => { d.id = k + 1; });
  const tong = l => ds.filter(d => d.loai === l).reduce((s, d) => s + d.ha, 0);
  let haND = 0, haDN = 0;
  if (ky.nuoc) for (let j = 0; j < g.h; j++) { const a = ra[j] / 1e4; for (let x = 0; x < g.w; x++) { const i = j * g.w + x, k = ky.cls[i]; if (!k || k === 3) continue; if (ky.nuoc[i] === 2) haND += a; else if (ky.nuoc[i] === 3) haDN += a; } }
  ky.vbd = {ds, nGiam: ds.filter(d => d.loai === "giam").length, nTang: ds.filter(d => d.loai === "tang").length, haGiam: tong("giam"), haTang: tong("tang"), haND, haDN, muc: o.vbdMuc, min: +o.vbdMin || 0};
  return ky.vbd;
}
function hqVbdTG(K, ky, d) {                              // thời điểm biến động của một vùng (tính một lần)
  if (d.tg !== undefined) return d.tg;
  if (!K.canh) {                                          // ảnh tổng hợp năm: chỉ biết năm nào sang năm nào
    const ts = [], ys = [];
    K.nam.filter(y => y >= ky.a && y <= ky.b).forEach(y => { const V = K.V[y]; if (!V) return; let s = 0, n = 0; for (let q = 0; q < d.px.length; q++) { const v = V[d.px[q]]; if (v === v) { s += v; n++; } } if (n) { ts.push(y); ys.push(s / n); } });
    const b = VBD.buocNam(ts, ys); d.chuoi = {t: ts.map(y => y + 0.5), v: ys, ngay: ts.map(String), f: 1};
    return (d.tg = b ? {kieu: "nam", a: ts[b.iTruoc], b: ts[b.iSau], muc: b.muc, n: ts.length} : {kieu: "it", n: ts.length});
  }
  if (!K.kho) return (d.tg = null);
  const ch = VBD.chuoi(K.kho, d.px, {chon: e => { const y = hqNamMua(K, e); return y >= ky.a && y <= ky.b; }}); ch.f = K.kho.f; d.chuoi = ch;
  const r = VBD.timGay(ch.t, ch.v);
  if (r.iTruoc != null) { r.ngTruoc = ch.ngay[r.iTruoc]; r.ngSau = ch.ngay[r.iSau]; }
  return (d.tg = r);
}
function hqNgay(s) { const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(String(s || "")); return m ? `${m[3]}/${m[2]}/${m[1]}` : String(s || ""); }
function hqTGChu(r, ngan) {                               // câu mô tả thời điểm biến động
  if (r == null) return T("chưa có chuỗi theo ngày (bật «lưu chuỗi theo ngày» rồi tính lại)");
  if (r.kieu === "it") return T("quá ít lần quan sát ({n})", {n: r.n});
  if (r.kieu === "nam") return T("giữa năm {a} và {b} (Δ {m})", {a: r.a, b: r.b, m: (r.muc >= 0 ? "+" : "") + r.muc.toFixed(3)});
  if (r.kieu === "khong") return T("không thấy thời điểm rõ: dao động theo mùa vụ hoặc nhiễu");
  const tc = r.tinCay ? (ngan ? "" : " · " + T("tin cậy {t}", {t: T(r.tinCay === "cao" ? "cao" : r.tinCay === "kha" ? "khá" : "thấp")})) : "";
  const giam = (r.kieu === "dan" || r.kieu === "deu" ? r.doc : r.muc) < 0, m = (r.muc >= 0 ? "+" : "") + r.muc.toFixed(3), d = r.doc != null ? (r.doc >= 0 ? "+" : "") + r.doc.toFixed(3) : "";
  if (r.kieu === "dot_ngot") return T("đột ngột giữa {a} và {b} (Δ {m})", {a: hqNgay(r.ngTruoc), b: hqNgay(r.ngSau), m}) + tc;
  if (r.kieu === "dan") return T(giam ? "bắt đầu giảm dần từ khoảng {a} – {b} ({d}/năm, đến cuối kỳ Δ {m})" : "bắt đầu tăng dần từ khoảng {a} – {b} ({d}/năm, đến cuối kỳ Δ {m})", {a: hqNgay(r.ngTruoc), b: hqNgay(r.ngSau), d, m}) + tc;
  return T(giam ? "giảm đều suốt kỳ ({d}/năm)" : "tăng đều suốt kỳ ({d}/năm)", {d}) + tc;
}
function hqTGKieu(r) { return !r ? "" : {dot_ngot: T("đột ngột"), dan: T("bắt đầu dần"), deu: T("đều suốt kỳ"), khong: T("không rõ"), it: T("ít quan sát"), nam: T("theo năm")}[r.kieu] || ""; }

/* ---------------- đồ thị chuỗi của vùng (hoặc điểm) và mô hình ---------------- */
function hqVbdSvg(ch, r, ky, ten, cs) {
  if (!ch || !ch.t.length) return "";
  const W = 440, H = 190, l = 40, rr = 10, tp = 10, bt = 24, tA = Math.min(ky.a, Math.floor(ch.t[0])), tB = Math.max(ky.b + 1, Math.ceil(ch.t[ch.t.length - 1]));
  const vMin = Math.min(...ch.v), vMax = Math.max(...ch.v), pad = Math.max(0.02, (vMax - vMin) * 0.1), v0 = vMin - pad, v1 = vMax + pad;
  const X = t => l + (t - tA) / (tB - tA || 1) * (W - l - rr), Y = v => tp + (v1 - v) / (v1 - v0 || 1) * (H - tp - bt);
  const giu = r && r.giu ? new Set(r.giu) : null;
  let s = `<svg data-ten="${esc(ten)}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" font-family="sans-serif">`;
  for (let y = tA; y < tB; y++) { if ((y - tA) % 2) s += `<rect x="${X(y).toFixed(1)}" y="${tp}" width="${(X(y + 1) - X(y)).toFixed(1)}" height="${H - tp - bt}" fill="#f2f4f7"/>`;
    s += `<text x="${X(y + 0.5).toFixed(1)}" y="${H - 7}" font-size="9" text-anchor="middle" fill="#344054">${y}</text>`; }
  [v0 + pad, (v0 + v1) / 2, v1 - pad].forEach(v => { s += `<text x="${l - 3}" y="${(Y(v) + 3).toFixed(1)}" font-size="8.5" text-anchor="end" fill="#667085">${v.toFixed(2)}</text><line x1="${l}" x2="${W - rr}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="#e4e7ec"/>`; });
  if (r && r.tTruoc != null) { const x0 = X(r.tTruoc), x1 = X(r.tSau);
    s += `<rect x="${x0.toFixed(1)}" y="${tp}" width="${Math.max(2, x1 - x0).toFixed(1)}" height="${H - tp - bt}" fill="#f79009" fill-opacity="0.28"><title>${esc(hqNgay(r.ngTruoc))} – ${esc(hqNgay(r.ngSau))}</title></rect>`; }
  if (r && r.mh && r.kieu !== "khong" && r.kieu !== "it") { const t0 = ch.t[0], t1 = ch.t[ch.t.length - 1], pts = [];
    for (let k = 0; k <= 240; k++) { const t = t0 + (t1 - t0) * k / 240; pts.push(X(t).toFixed(1) + "," + Y(VBD.giaTri(r.mh, t)).toFixed(1)); }
    s += `<polyline points="${pts.join(" ")}" fill="none" stroke="#111" stroke-width="1.3"/>`; }
  ch.t.forEach((t, k) => { const ngoai = giu && !giu.has(k);
    s += `<circle cx="${X(t).toFixed(1)}" cy="${Y(ch.v[k]).toFixed(1)}" r="2.3" fill="${ngoai ? "none" : "#0b63ce"}" stroke="${ngoai ? "#98a2b3" : "none"}" fill-opacity="0.75"><title>${esc(hqNgay(ch.ngay[k]))}: ${ch.v[k].toFixed(3)}${ngoai ? " (" + esc(T("ngoại lai, không dùng")) + ")" : ""}</title></circle>`; });
  s += `<text x="4" y="${tp + 2}" font-size="9" fill="#667085">${esc(cs || "")}</text></svg>`;
  return s;
}

/* ---------------- thẻ «Vùng biến động» ---------------- */
function hqVbdVe() {
  const K = HQ.kq, ky = hqKyDang(), e = hq$("hqVbd"); if (!e) return; if (!K || !ky) { e.innerHTML = ""; return; }
  const V = hqVbdDS(K, ky), tok = ++HQV.tok, muc = V.muc === "manh" ? T("chỉ cấp mạnh") : T("cấp vừa và mạnh");
  let h = `<p class="mu sm">${T("Kỳ {k}: điểm ảnh liền nhau cùng chiều biến động ({m}) gộp thành vùng; mỗi vùng ≥ {a} ha. Tâm: trọng tâm diện tích; điểm đại diện: điểm ảnh của vùng gần tâm nhất, luôn nằm trong vùng.", {k: esc(hqKyTen(ky)), m: esc(muc), a: V.min})}</p>`;
  h += `<p>${T("{ng} vùng giảm, tổng {hg} ha; {nt} vùng tăng, tổng {ht} ha.", {ng: V.nGiam, hg: V.haGiam.toFixed(2), nt: V.nTang, ht: V.haTang.toFixed(2)})}` +
    (ky.boNuoc && ky.dtNuoc > 0 ? " " + T("Mặt nước ổn định không tính: {a} ha.", {a: ky.dtNuoc.toFixed(2)}) : "") +
    (V.haND + V.haDN > 0 ? " " + T("Nước → đất {a} ha, đất → nước {b} ha (vẫn là biến động).", {a: V.haND.toFixed(2), b: V.haDN.toFixed(2)}) : "") + "</p>";
  if (K.canh && K.kho && K.kho.f > 1) h += `<p class="mu sm">${T("Vùng rộng: chuỗi theo ngày lưu theo khối {f} × {f} điểm ảnh để vừa bộ nhớ; vùng biến động nhỏ hơn khối có chuỗi bị pha với xung quanh. Chọn vùng nhỏ hơn hoặc ít năm hơn để có chuỗi đúng từng điểm ảnh.", {f: K.kho.f})}</p>`;
  h += `<div class="row"><button type="button" data-vbd="csv">CSV</button><button type="button" data-vbd="geo">GeoJSON</button><button type="button" data-vbd="rai"></button>` +
    `<label class="sm"><input type="checkbox" id="hqVbdVien"${HQV.vien !== false ? " checked" : ""}> ${esc(T("viền vùng trên bản đồ"))}</label></div>`;
  if (!V.ds.length) { h += `<p class="mu">${T("Không có vùng nào đạt điều kiện.")}</p>`; e.innerHTML = h; hqVbdNut(e); hqVbdLop(); return; }
  const ds = hqVbdXep(V.ds).slice(0, HQV.xem), x = HQV.xep, cot = (k, t, so) => `<th data-k="${k}"${so ? ' class="so"' : ""}${x && x.k === k ? ` data-xep-dang="${x.d}"` : ""}>${t}</th>`;   // 3.30: nhấp tiêu đề để xếp toàn bộ vùng
  h += `<table class="hq-vbd" data-xep="hqv"><tr>${cot("id", "#")}${cot("loai", T("chiều"))}${cot("ha", T("ha"), 1)}${cot("haManh", T("mạnh"), 1)}${cot("lat", T("tâm (vĩ độ, kinh độ)"))}${cot("xa", T("xã, phường"))}${cot("aTB", "a", 1)}${cot("tg", T("thời điểm"))}</tr>` +
    ds.map(d => `<tr data-vid="${d.id}"${HQV.chon === d.id ? ' class="on"' : ""}><td>${d.id}</td><td><i class="hq-sw" style="background:${HQV.MAU[d.loai]}"></i>${esc(T(d.loai === "giam" ? "giảm" : "tăng"))}</td>` +
      `<td class="so">${d.ha.toFixed(2)}</td><td class="so">${d.haManh.toFixed(2)}</td><td><code>${d.lat.toFixed(5)}, ${d.lon.toFixed(5)}</code></td><td>${esc(d.xa)}</td>` +
      `<td class="so">${hqSo(d.aTB, 3)}</td><td data-tg="${d.id}" class="sm">${d.tg !== undefined ? esc(hqTGKieu(d.tg)) + (d.tg && d.tg.ngTruoc ? " " + esc(hqNgay(d.tg.ngSau)) : d.tg && d.tg.kieu === "nam" ? ` ${d.tg.a}→${d.tg.b}` : "") : "…"}</td></tr>`).join("") + "</table>";
  if (V.ds.length > ds.length) h += `<p><button type="button" data-vbd="them">${esc(T("xem thêm {n} vùng", {n: Math.min(50, V.ds.length - ds.length)}))}</button> <span class="mu sm">${esc(T("{n} vùng (đủ trong CSV, GeoJSON)", {n: V.ds.length}))}</span></p>`;
  h += `<div id="hqVbdCT"></div>`;
  e.innerHTML = h; hqVbdNut(e); hqVbdLop();
  if (HQV.chon && V.ds.some(d => d.id === HQV.chon)) hqVbdCT(HQV.chon);
  (async () => {                                          // thời điểm của các vùng đầu bảng: tính dần, không làm đơ trang
    for (let k = 0; k < Math.min(ds.length, HQV.tgMax); k++) {
      if (tok !== HQV.tok) return; const d = ds[k]; if (d.tg !== undefined) continue;
      hqVbdTG(K, ky, d); const td = e.querySelector(`[data-tg="${d.id}"]`);
      if (td) td.textContent = hqTGKieu(d.tg) + (d.tg && d.tg.ngTruoc ? " " + hqNgay(d.tg.ngSau) : d.tg && d.tg.kieu === "nam" ? ` ${d.tg.a}→${d.tg.b}` : "");
      if (k % 4 === 3) await new Promise(r => setTimeout(r, 0));
    }
  })();
}
function hqVbdNut(e) {
  const rb = e.querySelector('[data-vbd="rai"]'); if (rb) rb.textContent = T("Điểm kiểm tra tại các vùng");
  e.querySelectorAll("[data-vbd]").forEach(b => { b.onclick = () => { const k = b.dataset.vbd;
    if (k === "csv") hqVbdCSV(); else if (k === "geo") hqVbdGeo(); else if (k === "rai") hqVbdRai(); else if (k === "them") { HQV.xem += 50; hqVbdVe(); } }; });
  e.querySelectorAll("tr[data-vid]").forEach(tr => { tr.onclick = () => hqVbdChon(+tr.dataset.vid, true); });
  const v = e.querySelector("#hqVbdVien"); if (v) v.onchange = () => { HQV.vien = v.checked; hqVbdLop(); };
}
function hqVbdTim(id) { const K = HQ.kq, ky = hqKyDang(); return K && ky ? hqVbdDS(K, ky).ds.find(d => d.id === id) : null; }
function hqVbdPoly(K, d) {                                // viền của vùng (MultiPolygon lon, lat), vẽ trên khung bao để khỏi duyệt cả lưới
  if (d.poly) return d.poly; const g = K.g, [x0, y0, x1, y1] = d.bbPx, bw = x1 - x0, bh = y1 - y0, m = new Uint8Array(bw * bh);
  for (let q = 0; q < d.px.length; q++) { const i = d.px[q], x = i % g.w, y = (i - x) / g.w; m[(y - y0) * bw + (x - x0)] = 1; }
  const gc = {x0: g.x0 + x0 * g.res, y1: g.y1 - y0 * g.res, res: g.res, w: bw, h: bh, bb: [g.x0 + x0 * g.res, g.y1 - y1 * g.res, g.x0 + x1 * g.res, g.y1 - y0 * g.res]};
  return (d.poly = CORE.vectorize(m, gc, 0.5));
}
function hqVbdLop() {                                     // viền các vùng đầu bảng trên bản đồ (khi đang mở thẻ)
  if (HQV.lop) { map.removeLayer(HQV.lop); HQV.lop = null; } HQV.poly = {};
  const K = HQ.kq, ky = hqKyDang(); if (!K || !ky || HQ.tab !== "vbd" || hq$("hqP").hidden || HQV.vien === false) return;
  const ds = typeof hqVbdLopDS === "function" ? hqVbdLopDS(K, ky) : hqVbdXep(hqVbdDS(K, ky).ds).slice(0, Math.max(HQV.xem, 200)); HQV.lop = L.layerGroup().addTo(map);   // 3.36.1: mọi vùng trong khung nhìn
  ds.forEach(d => { const on = HQV.chon === d.id;
    const ly = L.geoJSON({type: "MultiPolygon", coordinates: hqVbdPoly(K, d)}, {pmIgnore: true, style: {color: HQV.MAU[d.loai], weight: on ? 3 : 1.4, fill: on, fillOpacity: 0.15, opacity: 0.95}})
      .bindTooltip(`#${d.id} · ${T(d.loai === "giam" ? "giảm" : "tăng")} · ${d.ha.toFixed(2)} ${T("ha")}`, {sticky: true})
      .on("click", ev => { if (ev.originalEvent) L.DomEvent.stop(ev.originalEvent); hqVbdChon(d.id, false); }).addTo(HQV.lop);
    HQV.poly[d.id] = ly; });
}
function hqVbdChon(id, bay) {
  const K = HQ.kq, d = hqVbdTim(id); if (!K || !d) return; HQV.chon = id;
  document.querySelectorAll("#hqVbd tr[data-vid]").forEach(tr => tr.classList.toggle("on", +tr.dataset.vid === id));
  Object.entries(HQV.poly).forEach(([k, ly]) => ly.setStyle({weight: +k === id ? 3 : 1.4, fill: +k === id}));
  if (bay) map.fitBounds([[d.bbLL[1], d.bbLL[0]], [d.bbLL[3], d.bbLL[2]]], {maxZoom: 17, padding: [40, 40]});
  hqVbdCT(id);
}
function hqVbdCT(id) {                                    // chi tiết một vùng
  const K = HQ.kq, ky = hqKyDang(), d = hqVbdTim(id), e = hq$("hqVbdCT"); if (!K || !ky || !d || !e) return;
  const r = hqVbdTG(K, ky, d), td = document.querySelector(`#hqVbd [data-tg="${d.id}"]`);
  if (td) td.textContent = hqTGKieu(r) + (r && r.ngTruoc ? " " + hqNgay(r.ngSau) : r && r.kieu === "nam" ? ` ${r.a}→${r.b}` : "");
  const toaDo = (la, lo) => `<code>${la.toFixed(6)}, ${lo.toFixed(6)}</code> <button type="button" class="hq-luu" data-chep="${la.toFixed(6)}, ${lo.toFixed(6)}" title="${esc(T("sao chép"))}">⧉</button>`;
  let h = `<h4 style="margin:8px 0 2px">${T("Vùng #{k}", {k: d.id})} · <span style="color:${HQV.MAU[d.loai]}">${esc(T(d.loai === "giam" ? "giảm" : "tăng"))}</span> · ${d.ha.toFixed(3)} ${T("ha")}` +
    (d.haManh ? ` (${T("mạnh")} ${d.haManh.toFixed(3)} ${T("ha")})` : "") + `</h4>`;
  h += `<div class="sm">${T("Tâm")}: ${toaDo(d.lat, d.lon)}<br>${T("Điểm đại diện (trong vùng)")}: ${toaDo(d.latD, d.lonD)}<br>` +
    `${T("Khung bao")}: <code>${d.bbLL.map(v => v.toFixed(5)).join(", ")}</code> · ${T("{n} điểm ảnh", {n: d.n})}${d.xa ? " · " + esc(d.xa) : ""}<br>` +
    `${T("Hệ số góc trung bình {a}, cực trị {c} ({cs}/năm); R² trung bình {r}", {a: hqSo(d.aTB, 4), c: hqSo(d.aCuc, 4), cs: esc(K.cs.ten), r: hqSo(d.r2TB, 3)})}` +
    (d.nd > 0.05 || d.dn > 0.05 ? `<br>${T("Nước → đất {a} % diện tích vùng, đất → nước {b} %", {a: (100 * d.nd).toFixed(0), b: (100 * d.dn).toFixed(0)})}` : "") + "</div>";
  h += `<p style="margin:5px 0"><b>${T("Thời điểm biến động")}:</b> ${esc(hqTGChu(r))}` +
    (r && r.n && K.canh ? ` <span class="mu sm">· ${T("{n} ngày chụp", {n: r.n})}${r.nLoai ? ", " + T("bỏ {k} ngoại lai", {k: r.nLoai}) : ""}${d.chuoi && d.chuoi.f > 1 ? ", " + T("khối {f} × {f}", {f: d.chuoi.f}) : ""}</span>` : "") + "</p>";
  if (d.chuoi && d.chuoi.t.length) h += `<p class="mu sm">${T("Chuỗi trung bình của vùng theo ngày chụp; đường đen: mô hình (mùa + thay đổi); dải cam: khoảng xảy ra thay đổi; chấm rỗng: ngoại lai.")}<button class="hq-luu" type="button" data-svg="vung_${d.id}">SVG</button><button class="hq-luu" type="button" data-vcsv>CSV</button></p>` +
    hqVbdSvg(d.chuoi, r && r.kieu !== "nam" ? r : null, ky, "vung_" + d.id, K.cs.ten);
  h += `<div class="row"><button type="button" data-vct="den">${esc(T("Đến vùng"))}</button><button type="button" data-vct="diem">${esc(T("Chuỗi tại điểm đại diện"))}</button><button type="button" data-vct="vung">${esc(T("Lấy làm vùng nghiên cứu"))}</button></div>`;
  e.innerHTML = h;
  e.querySelectorAll("[data-chep]").forEach(b => { b.onclick = () => { if (typeof tdChep === "function") tdChep(b.dataset.chep); }; });
  const vc = e.querySelector("[data-vcsv]"); if (vc) vc.onclick = () => download(hqTenTep(K, `vung${d.id}_chuoi`) + ".csv",
    CORE.toCSV(d.chuoi.t.map((t, k) => ({ngay: d.chuoi.ngay[k], nam_thap_phan: +t.toFixed(5), gia_tri: +d.chuoi.v[k].toFixed(5), ty_le_phu: d.chuoi.phu ? +d.chuoi.phu[k].toFixed(3) : "", mo_hinh: r && r.mh ? +VBD.giaTri(r.mh, t).toFixed(5) : ""})), ["ngay", "nam_thap_phan", "gia_tri", "ty_le_phu", "mo_hinh"]), "text/csv");
  e.querySelectorAll("[data-vct]").forEach(b => { b.onclick = () => { const k = b.dataset.vct;
    if (k === "den") map.fitBounds([[d.bbLL[1], d.bbLL[0]], [d.bbLL[3], d.bbLL[2]]], {maxZoom: 17, padding: [40, 40]});
    else if (k === "diem") hqDiemChay(L.latLng(d.latD, d.lonD));
    else if (k === "vung" && typeof vnTao === "function") { try { const v = vnTao(hqVbdPoly(K, d), "vbd", T("Vùng biến động #{k} {ky}", {k: d.id, ky: hqKyTen(ky)}), {nguon: T("Hồi quy chỉ số"), chi_so: K.cs.ten});
      msg(T("đã thêm vùng nghiên cứu {t} ({a})", {t: v.ten || "", a: typeof vnDT === "function" ? vnDT(v.ha) : ""}), "ok", 3500); } catch (er) { msg(er.message || String(er), "er", 4000); } } }; });
}

/* ---------------- xuất ---------------- */
async function hqVbdDuTG(K, ky, ds, toiDa) {              // tính thời điểm cho nhiều vùng, nhường luồng
  for (let k = 0; k < Math.min(ds.length, toiDa); k++) { hqVbdTG(K, ky, ds[k]); if (k % 5 === 4) { hqTT(T("đang tìm thời điểm biến động: {i}/{n}", {i: k + 1, n: Math.min(ds.length, toiDa)})); await new Promise(r => setTimeout(r, 0)); } }
}
function hqVbdHang(K, ky, d) {
  const r = d.tg, tt = r && r.ngTruoc != null;
  return {ky: hqKyTen(ky), tu_nam: ky.a, den_nam: ky.b, chi_so: K.cs.ten, id: d.id, chieu: d.loai, dien_tich_ha: +d.ha.toFixed(4), dien_tich_manh_ha: +d.haManh.toFixed(4), so_diem_anh: d.n,
    tam_vi_do: +d.lat.toFixed(7), tam_kinh_do: +d.lon.toFixed(7), dai_dien_vi_do: +d.latD.toFixed(7), dai_dien_kinh_do: +d.lonD.toFixed(7),
    khung_tay: +d.bbLL[0].toFixed(6), khung_nam: +d.bbLL[1].toFixed(6), khung_dong: +d.bbLL[2].toFixed(6), khung_bac: +d.bbLL[3].toFixed(6), xa: d.xa,
    he_so_goc_tb: isFinite(d.aTB) ? +d.aTB.toFixed(5) : "", he_so_goc_cuc: isFinite(d.aCuc) ? +d.aCuc.toFixed(5) : "", r2_tb: isFinite(d.r2TB) ? +d.r2TB.toFixed(4) : "",
    nuoc_sang_dat_pct: +(100 * d.nd).toFixed(1), dat_sang_nuoc_pct: +(100 * d.dn).toFixed(1),
    kieu_bien_dong: r ? r.kieu : "", tu_ngay: tt ? r.ngTruoc : r && r.kieu === "nam" ? String(r.a) : "", den_ngay: tt ? r.ngSau : r && r.kieu === "nam" ? String(r.b) : "",
    muc_thay_doi: r && isFinite(r.muc) ? +r.muc.toFixed(5) : "", doc_nam: r && isFinite(r.doc) ? +r.doc.toFixed(5) : "", tin_cay: r ? r.tinCay || "" : "", dbic: r && isFinite(r.dBIC) ? +r.dBIC.toFixed(2) : "",
    so_ngay_chup: r ? r.n || "" : "", khoi_chuoi: d.chuoi ? d.chuoi.f : "", mo_ta: hqTGChu(r, true)};
}
const HQV_COT = ["ky", "tu_nam", "den_nam", "chi_so", "id", "chieu", "dien_tich_ha", "dien_tich_manh_ha", "so_diem_anh", "tam_vi_do", "tam_kinh_do", "dai_dien_vi_do", "dai_dien_kinh_do",
  "khung_tay", "khung_nam", "khung_dong", "khung_bac", "xa", "he_so_goc_tb", "he_so_goc_cuc", "r2_tb", "nuoc_sang_dat_pct", "dat_sang_nuoc_pct", "kieu_bien_dong", "tu_ngay", "den_ngay",
  "muc_thay_doi", "doc_nam", "tin_cay", "dbic", "so_ngay_chup", "khoi_chuoi", "mo_ta"];
async function hqVbdCSV() {
  const K = HQ.kq, ky = hqKyDang(); if (!K || !ky) return; const V = hqVbdDS(K, ky);
  await hqVbdDuTG(K, ky, V.ds, 500); hqTT("");
  download(hqTenTep(K, ky.k + "_vung_bien_dong") + ".csv", CORE.toCSV(hqVbdXep(V.ds).map(d => hqVbdHang(K, ky, d)), HQV_COT), "text/csv");
}
async function hqVbdGeo() {
  const K = HQ.kq, ky = hqKyDang(); if (!K || !ky) return; const V = hqVbdDS(K, ky), ds = hqVbdXep(V.ds).slice(0, 3000);
  await hqVbdDuTG(K, ky, ds, 500); hqTT("");
  const fs = ds.map(d => ({type: "Feature", geometry: {type: "MultiPolygon", coordinates: hqVbdPoly(K, d)}, properties: hqVbdHang(K, ky, d)}));
  download(hqTenTep(K, ky.k + "_vung_bien_dong") + ".geojson", JSON.stringify({type: "FeatureCollection", features: fs}), "application/geo+json");
}
function hqVbdRai() {                                     // bộ điểm kiểm tra: điểm đại diện của từng vùng
  const K = HQ.kq, ky = hqKyDang(); if (!K || !ky) return; const ds = hqVbdDS(K, ky).ds; if (!ds.length) return;
  const n = Math.max(1, +hq$("hqNDiem").value || 10), pts = [];
  ["giam", "tang"].forEach(l => ds.filter(d => d.loai === l).slice(0, n).forEach(d => pts.push({lon: d.lonD, lat: d.latD, tang: l === "giam" ? 1 : 5})));
  const nam = []; for (let y = ky.a; y <= ky.b; y++) nam.push(y);
  taoBoTuDiem(T("kiểm tra vùng biến động {c} {k}", {c: K.cs.ten, k: hqKyTen(ky)}), nam, pts, {cach: "kiem_tra_vung_bien_dong", tham_so: {chi_so: K.cs.ten, tu_nam: ky.a, den_nam: ky.b, nguong: [ky.t1, ky.t2], muc: HQ.o.vbdMuc, dien_tich_toi_thieu_ha: HQ.o.vbdMin}});
}

/* ---------------- giao diện: ô cài đặt, thẻ, chữ ---------------- */
(function hqTao323() {
  const P = hq$("hqP"); if (!P) return;
  const st = document.createElement("style");
  st.textContent = `#hqP table.hq-vbd tr[data-vid]{cursor:pointer}#hqP table.hq-vbd tr.on td{background:#eaf2ff}#hqP table.hq-vbd code{font-size:11px}
    #hqP .hq-v23{margin-top:6px;padding-top:5px;border-top:1px dashed #d0d5dd}#hqVbdCT code{font-size:11.5px;user-select:all}`;
  document.head.appendChild(st);
  hq$("hqNgW").insertAdjacentHTML("beforeend", `<div class="hq-v23">
    <label><input type="checkbox" id="hqBoNuoc"> <span data-t="boNuoc"></span></label> <span class="hq-h" style="display:inline-flex"><span data-t="nuocNg"></span> <input id="hqNuocNg" type="number" min="10" max="100" step="5"> %</span>
    <div class="vg-o" style="margin-top:4px"><span data-t="vbdMuc"></span><span class="hq-h"><select id="hqVbdMuc"><option value="vua"></option><option value="manh"></option></select><span data-t="vbdMin"></span><input id="hqVbdMin" type="number" min="0" step="0.01"> <span data-t="ha"></span></span>
      <span data-t="tg" data-canh></span><span data-canh><label><input type="checkbox" id="hqTG"> <span data-t="tgGT"></span></label></span></div></div>`);
  const nut = P.querySelector('[data-htab="tom"]'); nut.insertAdjacentHTML("afterend", `<button data-htab="vbd"></button>`);
  P.querySelector('[data-hpane="tom"]').insertAdjacentHTML("afterend", `<div data-hpane="vbd" hidden><div id="hqVbd"></div></div>`);
  P.querySelector('[data-htab="vbd"]').onclick = () => hqTab("vbd");
  ["hqBoNuoc", "hqNuocNg"].forEach(id => hq$(id).addEventListener("change", () => { hqDoc(); if (HQ.kq) { hqPhanCap(HQ.kq); hqVeHet(); } }));
  ["hqVbdMuc", "hqVbdMin"].forEach(id => hq$(id).addEventListener("change", () => { hqDoc(); if (HQ.kq) { HQ.kq.ky.forEach(q => { q.vbd = null; }); HQV.chon = null; hqVeHet(); } }));
  hq$("hqTG").addEventListener("change", () => hqDoc());
  hqChu();
})();
const _hqChu323 = hqChu;
hqChu = function () {
  _hqChu323.apply(this, arguments); const w = hq$("hqP"); if (!w || !hq$("hqBoNuoc")) return; const t = (k, s) => w.querySelectorAll(`[data-t="${k}"]`).forEach(e => { e.textContent = s; });
  t("boNuoc", T("Không tính mặt nước ổn định (nước ở đầu và cuối kỳ)")); t("nuocNg", T("nước khi tần suất nước của năm ≥"));
  t("vbdMuc", T("Vùng biến động")); t("vbdMin", T("mỗi vùng ≥")); t("ha", T("ha")); t("tg", T("Thời điểm biến động")); t("tgGT", T("lưu chuỗi theo ngày để tìm thời điểm biến động"));
  const s = hq$("hqVbdMuc"); s.options[0].textContent = T("cấp vừa và mạnh"); s.options[1].textContent = T("chỉ cấp mạnh");
  w.querySelectorAll('[data-htab="vbd"]').forEach(b => { b.textContent = T("Vùng biến động"); b.classList.toggle("on", HQ.tab === "vbd"); });
  hq$("hqBoNuoc").title = T("NDVI và nhiều chỉ số khác của mặt nước dao động theo độ đục, tảo, mực nước: nước vẫn là nước nhưng hay bị xếp «biến động mạnh». Nước → đất và đất → nước vẫn tính là biến động.");
};
const _hqDoc323 = hqDoc;
hqDoc = function () {
  const o = HQ.o; if (hq$("hqBoNuoc")) { o.boNuoc = hq$("hqBoNuoc").checked; const nn = +hq$("hqNuocNg").value; o.nuocNg = isFinite(nn) && nn > 0 ? Math.max(10, Math.min(100, nn)) : 50;
    o.vbdMuc = hq$("hqVbdMuc").value === "manh" ? "manh" : "vua"; const mn = +hq$("hqVbdMin").value; o.vbdMin = isFinite(mn) && mn >= 0 ? mn : 0.05; o.tg = hq$("hqTG").checked; }
  return _hqDoc323.apply(this, arguments);
};
const _hqHien323 = hqHien;
hqHien = function () {
  const r = _hqHien323.apply(this, arguments), o = HQ.o;
  if (hq$("hqBoNuoc")) { hq$("hqBoNuoc").checked = o.boNuoc !== false; hq$("hqNuocNg").value = o.nuocNg == null ? 50 : o.nuocNg; hq$("hqVbdMuc").value = o.vbdMuc === "manh" ? "manh" : "vua"; hq$("hqVbdMin").value = o.vbdMin == null ? 0.05 : o.vbdMin; hq$("hqTG").checked = o.tg !== false; }
  return r;
};
const _hqTab323 = hqTab;
hqTab = function (t) { const r = _hqTab323.apply(this, arguments); if (t === "vbd") hqVbdVe(); else hqVbdLop(); return r; };
const _hqVeHet323 = hqVeHet;
hqVeHet = function () { const r = _hqVeHet323.apply(this, arguments); HQV.xem = Math.max(50, HQV.xem); if (HQ.tab === "vbd") hqVbdVe(); else hqVbdLop(); return r; };
const _hqMo323 = hqMo;
hqMo = async function (on) { const r = await _hqMo323.apply(this, arguments); if (hq$("hqP").hidden) hqVbdLop(); return r; };
const _hqChay323 = hqChay;
hqChay = async function () { if (!HQ.chay) { HQV.chon = null; HQV.xem = 50; if (HQV.lop) { map.removeLayer(HQV.lop); HQV.lop = null; } } return _hqChay323.apply(this, arguments); };

/* ---------------- nhận định, bảng, bản đồ, chú giải, giá trị tại điểm ---------------- */
const _hqTom323 = hqTom;
hqTom = function () {
  _hqTom323.apply(this, arguments); const K = HQ.kq, ky = hqKyDang(), e = hq$("hqTom"); if (!K || !ky || !e) return;
  let h = "";
  if (ky.nuoc) h += `<p>${ky.boNuoc ? T("Mặt nước ổn định của kỳ {k} (nước ở đầu và cuối kỳ, tần suất nước ≥ {p} % mỗi năm): {a} ha, không tính vào biến động vì chỉ số của nước dao động theo chất lượng nước, không phải đổi lớp phủ.", {k: esc(hqKyTen(ky)), p: HQ.o.nuocNg, a: ky.dtNuoc.toFixed(2)})
    : T("Đang tính cả mặt nước ổn định vào biến động (bỏ chọn ở «Ngưỡng và kiểm định»).")}` + "</p>";
  const V = hqVbdDS(K, ky);
  h += `<p>${T("Vùng biến động kỳ {k} ({m}, mỗi vùng ≥ {a} ha): {ng} vùng giảm, tổng {hg} ha; {nt} vùng tăng, tổng {ht} ha.", {k: esc(hqKyTen(ky)), m: esc(V.muc === "manh" ? T("chỉ cấp mạnh") : T("cấp vừa và mạnh")), a: V.min, ng: V.nGiam, hg: V.haGiam.toFixed(2), nt: V.nTang, ht: V.haTang.toFixed(2)})}` +
    (V.haND + V.haDN > 0 ? " " + T("Trong đó nước → đất {a} ha, đất → nước {b} ha.", {a: V.haND.toFixed(2), b: V.haDN.toFixed(2)}) : "") + "</p>";
  const top = V.ds.slice(0, 3);
  if (top.length) h += `<ul class="sm" style="margin:2px 0 6px 18px;padding:0">` + top.map(d => { const r = hqVbdTG(K, ky, d);
    return `<li>${T("Vùng #{k} {c}: {a} ha tại {la}, {lo}{x}; {tg}.", {k: d.id, c: T(d.loai === "giam" ? "giảm" : "tăng"), a: d.ha.toFixed(2), la: d.lat.toFixed(5), lo: d.lon.toFixed(5), x: d.xa ? " (" + esc(d.xa) + ")" : "", tg: esc(hqTGChu(r, true))})}</li>`; }).join("") +
    `</ul><p class="mu sm">${T("Đủ danh sách, toạ độ, thời điểm và đồ thị chuỗi từng vùng ở thẻ «Vùng biến động».")}</p>`;
  e.insertAdjacentHTML("beforeend", h);
};
const _hqBang323 = hqBang;
hqBang = function () {
  _hqBang323.apply(this, arguments); const K = HQ.kq, e = hq$("hqBang"); if (!K || !e || !K.ky.some(q => q.nuoc)) return;
  e.insertAdjacentHTML("beforeend", `<p class="mu sm" style="margin-top:8px">${K.ky.some(q => q.boNuoc) ? T("Mặt nước ổn định không tính (ha)") : T("Mặt nước ổn định (ha, đang tính vào biến động)")}: ` +
    K.ky.filter(q => q.nuoc).map(q => { let a = q.dtNuoc; if (!q.boNuoc) { const ra = CORE.rowArea(K.g); a = 0; for (let j = 0; j < K.g.h; j++) for (let x = 0; x < K.g.w; x++) if (q.nuoc[j * K.g.w + x] === 1) a += ra[j] / 1e4; }
      return `${esc(hqKyTen(q))} ${a.toFixed(2)}`; }).join(" · ") + "</p>");
};
const _hqCanvas323 = hqCanvas;
hqCanvas = function (K, ky, mode) {                       // mặt nước ổn định đã loại: tô xanh nhạt ở chế độ cấp biến động
  const c = _hqCanvas323.apply(this, arguments); if (!c || mode !== "lop" || !ky.nuoc || !ky.boNuoc || !(ky.dtNuoc > 0)) return c;
  const ctx = c.getContext && c.getContext("2d"); if (!ctx || !ctx.getImageData) return c;
  const img = ctx.getImageData(0, 0, c.width, c.height), d = img.data, m = v28Rgb(HQV.NUOC);
  for (let i = 0; i < K.N; i++) if (ky.nuoc[i] === 1 && !ky.cls[i] && (!K.vung || K.vung[i])) { d[i * 4] = m[0]; d[i * 4 + 1] = m[1]; d[i * 4 + 2] = m[2]; d[i * 4 + 3] = 255; }
  ctx.putImageData(img, 0, 0); return c;
};
const _hqCGMuc323 = hqCGMuc;
hqCGMuc = function (K, ky, mode) {
  const ds = _hqCGMuc323.apply(this, arguments);
  if (mode === "lop" && ky.nuoc && ky.boNuoc && ky.dtNuoc > 0) ds.push({mau: HQV.NUOC, ten: T("mặt nước ổn định (không tính)"), kieu: "o", dt: ky.dtNuoc});
  return ds;
};
const _xbDS323 = xbDS;
xbDS = function () {                                     // chú giải bản đồ in: thêm ô mặt nước ổn định thì đếm 6 mục
  const ds = _xbDS323.apply(this, arguments), K = HQ.kq, e = ds.find(q => q.k === "hq"); if (!e || !K) return ds;
  const cg0 = e.cg;
  e.cg = s => { const gr = cg0(s), [m, k] = String(s.md || e.md0).split("|"), ky = K.ky.find(q => q.k === k) || K.ky[0];
    if (m === "lop" && ky.nuoc && ky.boNuoc && ky.dtNuoc > 0) gr.dem = (E, mp) => xbDem(K.g, i => (ky.cls[i] ? ky.cls[i] - 1 : ky.nuoc[i] === 1 && (!K.vung || K.vung[i]) ? 5 : undefined), 6, E, mp);
    return gr; };
  return ds;
};
const _hqTaiDiem323 = hqTaiDiem;
hqTaiDiem = function (ll) {
  const r = _hqTaiDiem323.apply(this, arguments), K = HQ.kq, ky = hqKyDang(); if (!K || !ky) return r; const i = hqDiemPix(K, ll); if (i < 0) return r;
  if (!r && ky.nuoc && ky.nuoc[i] === 1 && ky.boNuoc) return [`📈 ${K.cs.ten} ${hqKyTen(ky)}`, T("mặt nước ổn định: không tính biến động")];
  if (r && ky.vbd) { const d = ky.vbd.ds.find(q => { const [x0, y0, x1, y1] = q.bbPx, x = i % K.g.w, y = (i - x) / K.g.w; return x >= x0 && x < x1 && y >= y0 && y < y1 && q.px.includes(i); });
    if (d) r[1] += ` · ${T("vùng #{k}", {k: d.id})}`; }
  return r;
};
const _hqVeDiem323 = hqVeDiem;
hqVeDiem = function () {                                  // thẻ «Tại điểm»: thời điểm biến động của chuỗi đọc đúng tại điểm
  _hqVeDiem323.apply(this, arguments); const K = HQ.kq, D = HQ.diem, ky = hqKyDang(), e = hq$("hqDiem"); if (!K || !D || !ky || !e || !K.canh) return;
  const ob = D.obs.filter(b => { const y = hqNamMua(K, b); return y >= ky.a && y <= ky.b; }), ch = {t: ob.map(b => b.t), v: ob.map(b => b.v), ngay: ob.map(b => b.ngay)};
  const r = VBD.timGay(ch.t, ch.v); if (r.iTruoc != null) { r.ngTruoc = ch.ngay[r.iTruoc]; r.ngSau = ch.ngay[r.iSau]; }
  e.insertAdjacentHTML("beforeend", `<p style="margin:8px 0 2px"><b>${T("Thời điểm biến động tại điểm, kỳ {k}", {k: esc(hqKyTen(ky))})}:</b> ${esc(hqTGChu(r))}</p>` +
    (ch.t.length ? `<p class="mu sm">${T("Đường đen: mô hình (mùa + thay đổi); dải cam: khoảng xảy ra thay đổi.")}<button class="hq-luu" type="button" data-svg="diem_thoi_diem">SVG</button></p>` + hqVbdSvg(ch, r, ky, "diem_thoi_diem", K.cs.ten) : ""));
};
const _setLang323 = setLang;
setLang = function (l) { _setLang323(l); if (HQ.kq && HQ.tab === "vbd") hqVbdVe(); };
