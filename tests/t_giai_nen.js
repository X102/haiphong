// Bản 3.35.1: giải nén ô COG không treo (giai_nen.js). Chạy trong node với luồng phụ giả: mã luồng phụ giống của geotiff.js (không tự
// bắt lỗi), chạy trong cùng tiến trình, trả lời bất đồng bộ như Worker thật. Đọc COG thật (DEM giả, deflate, ô 256) qua máy chủ cục bộ.
// Kiểm: kết quả đúng như giải nén ở luồng chính; ô cụt một lần thì tải lại và đúng; ô luôn hỏng thì báo lỗi ngay (trước đây treo);
// ô 0 byte; luồng phụ kẹt thì quá hạn, thay luồng mới; không tạo lại được luồng thì chuyển sang luồng chính và vẫn đọc đúng.
// Đường luồng phụ thật (Chrome) đã kiểm riêng: tái hiện treo trên trang 3.35 với ô cụt một nửa, rồi chạy 80 cảnh S2 với 15 % ô bị làm hỏng.
const {ok, xong} = require("./kiemtra");
const NM = process.env.NM || "/tmp/nt/node_modules", vm = require("vm"), fs = require("fs"), path = require("path");
const GeoTIFF = require(NM + "/geotiff"); global.GeoTIFF = GeoTIFF;
const BLOB = new Map(); let soURL = 0, choTao = true, soTao = 0;
URL.createObjectURL = b => { const u = "blob:gia/" + (++soURL); BLOB.set(u, b); return u; };
class WorkerGia {
  constructor(u) {
    if (!choTao) throw new Error("không tạo được luồng"); soTao++;
    const me = this; this.dong = false; this.nghe = [];
    this.self = {addEventListener: (t, f) => { if (t === "message") me.nghe.push(f); },
                 postMessage: d => setTimeout(() => { if (!me.dong && me.onmessage) me.onmessage({data: d}); }, 0)};
    this.san = BLOB.get(u).text().then(src => { new Function("self", "GeoTIFF", src)(me.self, GeoTIFF); });
    if (global.LOI_NGOAI) setTimeout(() => { if (!me.dong && me.onerror) me.onerror({preventDefault() {}}); }, 0);   // mã luồng phụ không chạy được
  }
  postMessage(d) { this.san.then(() => setTimeout(() => { if (!this.dong) this.nghe.forEach(f => f({data: d})); }, 0)); }
  terminate() { this.dong = true; }
}
global.Worker = WorkerGia;
const SRC = `/* decodeBlock */ self.addEventListener("message", async function (e) { const {id, fileDirectory, buffer} = e.data;
  if (buffer.byteLength === 3) return new Promise(() => {});
  const d = await GeoTIFF.getDecoder(fileDirectory); const r = await d.decode(fileDirectory, buffer); self.postMessage({decoded: r, id}, [r]); });`;
GeoTIFF.Pool = class { constructor() { URL.createObjectURL(new Blob([SRC], {type: "application/javascript"})); this._awaitingDecoder = Promise.resolve(); } destroy() {} };
vm.runInThisContext(fs.readFileSync(["giai_nen.js", "src/giai_nen.js"].map(f => path.join(__dirname, "..", f)).find(f => fs.existsSync(f)), "utf8"));   // thư mục dựng hoặc kho GitHub
const GIAI = global.GIAI;
const race = (p, ms) => Promise.race([p.then(a => ({ok: a}), e => ({loi: e})), new Promise(z => setTimeout(() => z({treo: true}), ms))]);
const URL_DEM = "http://127.0.0.1:8765/dem/dem_cop30.tif";
(async () => {
  if (process.env.GN_LOI_NGOAI) {                     // kịch bản riêng (tiến trình con): mọi luồng phụ báo lỗi ngay khi tạo
    global.LOI_NGOAI = true;
    const im = await (await GeoTIFF.fromUrl(URL_DEM, {allowFullFile: false})).getImage(0);
    const ref = (await im.readRasters({window: [0, 0, 579, 485], pool: {decode: (fd, b) => GeoTIFF.getDecoder(fd).then(d => d.decode(fd, b))}}))[0];
    const r = await race(im.readRasters({window: [0, 0, 579, 485]}), 10000);
    await new Promise(z => setTimeout(z, 300));
    console.log(JSON.stringify({ok: !!(r.ok && r.ok[0].every((v, i) => v === ref[i])), loi: r.loi ? r.loi.message : null, treo: !!r.treo, soTao, chinh: GIAI.chinh, soLuong: GIAI.soLuong}));
    return;
  }
  const mo = async () => (await GeoTIFF.fromUrl(URL_DEM, {allowFullFile: false})).getImage(0);
  const win = [0, 0, 579, 485];
  let im = await mo();
  const ref = (await im.readRasters({window: win, pool: {decode: (fd, b) => GeoTIFF.getDecoder(fd).then(d => d.decode(fd, b))}}))[0];
  ok(im.fileDirectory.Compression === 8 && im.getTileWidth() === 256, `COG thử: deflate, ô ${im.getTileWidth()}, ${ref.length} điểm ảnh`);

  // 1. đọc bình thường qua luồng phụ
  let r = await race(im.readRasters({window: win}), 10000);
  ok(r.ok && r.ok[0].every((v, i) => v === ref[i]) && GIAI.soLuong > 0 && !GIAI.chinh, `luồng phụ (${GIAI.soLuong}): kết quả khớp luồng chính`);

  // 2. ô cụt một nửa, một lần: tải lại, đúng
  im = await mo(); let S = im.source, f0 = S.fetch.bind(S), hu = 0;
  S.fetch = async (sl, sig) => { const x = await f0(sl, sig); if (hu < 1 && sl.length === 1 && sl[0].length > 200) { hu++; return [x[0].slice(0, x[0].byteLength >> 1)]; } return x; };
  r = await race(im.readRasters({window: win}), 10000);
  ok(hu === 1 && r.ok && r.ok[0].every((v, i) => v === ref[i]) && GIAI.demLoi === 0, "ô cụt một lần: tải lại thẳng từ máy chủ, kết quả đúng");

  // 3. ô luôn hỏng: báo lỗi ngay, không treo
  im = await mo(); S = im.source; const f1 = S.fetch.bind(S), R = S.source, r1 = R.fetch.bind(R); let tho = 0;
  S.fetch = async (sl, sig) => { const x = await f1(sl, sig); if (sl.length === 1 && sl[0].length > 200) return [x[0].slice(0, x[0].byteLength >> 1)]; return x; };
  R.fetch = async (sl, sig) => { const x = await r1(sl, sig); if (sl.length === 1 && sl[0].length > 200 && sl[0].length < 60000) { tho++; return x.map(d => Object.assign({}, d, {data: d.data.slice(0, d.data.byteLength >> 1)})); } return x; };
  const t0 = Date.now(); r = await race(im.readRasters({window: win}), 10000);
  ok(tho > 0 && r.loi && r.loi.giaiNen && /ô ảnh hỏng/.test(r.loi.message) && Date.now() - t0 < 3000 && GIAI.demLoi >= 1, `ô luôn hỏng (cả lần tải lại thẳng từ máy chủ): báo lỗi sau ${Date.now() - t0} ms («${r.loi && r.loi.message.slice(0, 60)}»), đếm ${GIAI.demLoi}`);

  // 4. ô 0 byte (ô thưa): ô toàn 0 đúng cỡ
  const z = await GIAI.decode(im.fileDirectory, new ArrayBuffer(0));
  ok(z.byteLength === 256 * 256 * 2 && new Uint8Array(z).every(v => v === 0), "ô 0 byte: ô toàn 0, 256 × 256 × 2 byte");

  // 5. luồng phụ kẹt: quá hạn, thay luồng mới, đọc tiếp được
  GIAI.HAN(300); const tao0 = soTao, t1 = Date.now();
  r = await race(GIAI.decode(im.fileDirectory, new ArrayBuffer(3)), 5000);
  ok(r.loi && /quá/.test(r.loi.message) && Date.now() - t1 < 2000 && soTao === tao0 + 1, `luồng kẹt: báo quá hạn sau ${Date.now() - t1} ms, tạo luồng thay`);
  im = await mo(); r = await race(im.readRasters({window: win}), 10000);
  ok(r.ok && r.ok[0].every((v, i) => v === ref[i]) && !GIAI.chinh, "sau khi thay luồng: đọc tiếp đúng");

  // 6. không tạo lại được luồng: mọi luồng kẹt thì chuyển sang luồng chính, vẫn đọc đúng
  choTao = false; const n = GIAI.soLuong;
  await Promise.all(Array.from({length: n}, () => GIAI.decode(im.fileDirectory, new ArrayBuffer(3)).catch(() => 0)));
  im = await mo(); r = await race(im.readRasters({window: win}), 10000);
  ok(GIAI.soLuong === 0 && GIAI.chinh && r.ok && r.ok[0].every((v, i) => v === ref[i]), `${n} luồng kẹt, không tạo lại được: chuyển sang luồng chính, kết quả đúng`);
  im = await mo(); S = im.source; const f2 = S.fetch.bind(S);
  S.fetch = async (sl, sig) => { const x = await f2(sl, sig); if (sl.length === 1 && sl[0].length > 200) return [new Uint8Array(x[0]).fill(7).buffer]; return x; };
  const R2 = S.source, r2 = R2.fetch.bind(R2); R2.fetch = async (sl, sig) => (await r2(sl, sig)).map(d => sl[0].length < 60000 ? Object.assign({}, d, {data: new Uint8Array(d.data).fill(7).buffer}) : d);
  r = await race(im.readRasters({window: win}), 10000);
  ok(r.loi && r.loi.giaiNen, "luồng chính, ô hỏng: cũng báo lỗi (không treo, không ra số sai)");

  // 7. mã luồng phụ không chạy được (lỗi ngay khi tạo): không tạo luồng vô hạn, chuyển sang luồng chính (tiến trình con)
  const kq = require("child_process").spawnSync(process.execPath, [__filename], {env: Object.assign({}, process.env, {GN_LOI_NGOAI: "1"}), encoding: "utf8", timeout: 60000});
  let j = null; try { j = JSON.parse((kq.stdout.trim().split("\n").pop()) || "null"); } catch (e) { /* in lỗi bên dưới */ }
  ok(j && !j.treo && j.chinh && j.soLuong === 0 && j.soTao <= 13 && j.ok, "luồng phụ lỗi ngay khi tạo: dừng sau " + (j && j.soTao) + " lần tạo, chuyển luồng chính, " + (j && j.ok ? "kết quả đúng" : "báo lỗi: " + (j && j.loi)) + (j ? "" : " | " + kq.stdout.slice(-300) + kq.stderr.slice(-300)));
  xong();
})();
