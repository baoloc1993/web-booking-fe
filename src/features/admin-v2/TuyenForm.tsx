import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  changApi, tuyenApi, V2AuthError, V2Error,
  type Chang, type MauTuyen, type Not, type TrangThaiChung, type Tuyen, type TuyenChang,
} from "../../services/adminV2Api";
import { CongTac, ConfirmDelete, CrumbDetail, datChipCho, EmptyBox, Field, PageHead, Skeleton, useChanRoi, useDangNhapLai, useGhi, useXungDot } from "./cmsUi";
import NotModal from "./NotModal";
import { BangNot, CanhBaoHo, ChonMau, DanhSachChang, TongGiaBlock } from "./tuyenUi";
import { doiCho, giongNgoaiNot, soNguyenAm, tenNotGoiY, tongGia } from "./tuyenLogic";

// S21 — Thêm/sửa Tuyến (vòng 16, AC-66/AC-67): TRANG RIÊNG, 2 tab, đúng bản thiết kế (không phải modal).
// Tab 1 giữ trọn state chặng + điều chỉnh tại client (↑/↓/✕ chỉ đổi state), bấm Lưu mới gửi cả danh sách theo thứ tự.
// Tab 2 là Nốt: tài nguyên con nên cần tuyến đã tồn tại — thao tác Nốt lưu NGAY vào API, độc lập với nút Lưu Tuyến.
type Tab = "chang" | "not";
type Tai = { kind: "loading" } | { kind: "notfound" } | { kind: "error"; message: string } | { kind: "ready"; tuyen: Tuyen | null; changs: Chang[] };

const toTuyenChang = (c: Chang, thuTu: number): TuyenChang => ({
  thuTu, id: c.id, ten: c.ten, trangThai: c.trangThai, diemDiId: c.diemDiId, diemDiTen: c.diemDiTen,
  diemDenId: c.diemDenId, diemDenTen: c.diemDenTen, giaNl: c.giaNl, giaTe: c.giaTe, giaEb: c.giaEb, soTour: 0,
});

export default function TuyenForm() {
  const { id } = useParams();
  const dangNhapLai = useDangNhapLai();
  const [tai, setTai] = useState<Tai>({ kind: "loading" });
  const [lan, setLan] = useState(0);

  useEffect(() => {
    let huy = false;
    setTai({ kind: "loading" });
    Promise.all([id ? tuyenApi.get(id) : Promise.resolve(null), changApi.list()]).then(
      ([tuyen, changs]) => { if (!huy) setTai({ kind: "ready", tuyen, changs }); },
      (e) => {
        if (huy) return;
        if (e instanceof V2AuthError) return dangNhapLai();
        if (e instanceof V2Error && (e.status === 404 || e.status === 400)) return setTai({ kind: "notfound" });
        setTai({ kind: "error", message: e instanceof V2Error ? e.message : "Không tải được dữ liệu, vui lòng thử lại" });
      },
    );
    return () => { huy = true; };
  }, [id, lan, dangNhapLai]);

  if (tai.kind === "loading") return <Skeleton />;
  if (tai.kind === "notfound") {
    return (
      <div className="cms-empty" role="status">
        <p>Không tìm thấy tuyến này</p>
        <Link to="/admin-v2/tuyen" className="admin-btn-primary" style={{ display: "inline-block", textDecoration: "none" }}>← Về danh sách tuyến</Link>
      </div>
    );
  }
  if (tai.kind === "error") return <EmptyBox text={tai.message} loi actionLabel="Thử lại" onAction={() => setLan((x) => x + 1)} />;
  return <TuyenFormBody key={tai.tuyen?.id ?? "moi"} tuyen={tai.tuyen} tatCaChang={tai.changs} onTaiLai={() => setLan((x) => x + 1)} />;
}

function TuyenFormBody({ tuyen, tatCaChang, onTaiLai }: { tuyen: Tuyen | null; tatCaChang: Chang[]; onTaiLai: () => void }) {
  const navigate = useNavigate();
  const loc = useLocation();
  const ghi = useGhi();
  const guiRef = useRef(false); // khoá ĐỒNG BỘ — bấm Lưu dồn chỉ tạo một tuyến
  const [tab, setTab] = useState<Tab>(new URLSearchParams(loc.search).get("tab") === "not" && tuyen ? "not" : "chang");
  const [dirty, setDirty] = useState(false);
  const [version, setVersion] = useState(tuyen?.version ?? 0); // khoá lạc quan (AC-80): gửi lại đúng version đã đọc

  const [ten, setTen] = useState(tuyen?.ten ?? "");
  const [mau, setMau] = useState<MauTuyen>(tuyen?.mau ?? "do");
  const [trangThai, setTrangThai] = useState<TrangThaiChung>(tuyen?.trangThai ?? "hoat_dong");
  const [changs, setChangs] = useState<TuyenChang[]>(tuyen?.changs ?? []);
  const [dieuChinh, setDieuChinh] = useState(tuyen ? String(tuyen.dieuChinhGia) : "0");
  const [busy, setBusy] = useState(false);
  const [loi, setLoi] = useState<Record<string, string>>({});
  const [loiChung, setLoiChung] = useState<string | null>(null);

  const [nots, setNots] = useState<Not[]>(tuyen?.nots ?? []);
  const [notForm, setNotForm] = useState<{ sua: Not | null } | null>(null);
  const [notXoa, setNotXoa] = useState<Not | null>(null);

  const sua = !!tuyen;
  const dc = soNguyenAm(dieuChinh);
  const tong = tongGia(changs, Number.isNaN(dc) ? 0 : dc);
  const conLai = tatCaChang.filter((c) => c.trangThai === "hoat_dong" && !changs.some((x) => x.id === c.id));
  const sua_ = (fn: () => void) => { fn(); setDirty(true); setLoi({}); setLoiChung(null); };

  // AC-81a: Huỷ / Back / link trong app / F5 khi đang dơ đều hỏi; đang gửi thì chặn hẳn
  const { roi, boChan, hop } = useChanRoi({ dirty, dangGuiRef: guiRef, onBo: () => navigate("/admin-v2/tuyen") });
  // AC-80: 409 `version:` → giữ nguyên chữ đã gõ + "Tải bản mới" (bấm mới nạp lại trang từ server)
  const xd = useXungDot(async () => { onTaiLai(); return null; });

  // Nốt luôn đọc lại từ server sau khi thêm/sửa/xoá: thứ tự xếp theo giờ do server quyết
  const taiLaiNot = useCallback(async () => {
    if (!tuyen) return;
    const r = await ghi(() => tuyenApi.get(tuyen.id));
    if (r.ok) {
      setNots(r.value.nots);
      // Nốt lưu ngay và có thể làm server tăng version của Tuyến: chỉ nhận version mới khi phần Tuyến (không kể Nốt)
      // giống hệt bản đã đọc — nếu người khác đã sửa Tuyến thì giữ version cũ để lần Lưu Tuyến báo xung đột đúng.
      if (giongNgoaiNot(tuyen, r.value)) setVersion(r.value.version);
    }
  }, [tuyen, ghi]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (guiRef.current || busy) return;
    setLoiChung(null);
    const l: Record<string, string> = {};
    if (!ten.trim()) l.ten = "Tên tuyến là bắt buộc";
    if (Number.isNaN(dc)) l.dieuChinhGia = "Điều chỉnh phải là số nguyên, vd -500000 hoặc 200000";
    else if (Math.abs(dc) > 1e12) l.dieuChinhGia = "Điều chỉnh vượt quá ±1.000.000.000.000";
    if (Object.keys(l).length) { setLoi(l); setTab("chang"); return; }

    xd.xoa();
    guiRef.current = true;
    setBusy(true);
    setLoi({});
    const req = { ten: ten.trim(), mau, dieuChinhGia: dc, changIds: changs.map((c) => c.id), trangThai };
    const r = await ghi(() => (sua ? tuyenApi.update(tuyen!.id, req, version) : tuyenApi.create(req)));
    guiRef.current = false;
    setBusy(false);
    if (r.ok) {
      boChan();
      setDirty(false);
      datChipCho("luu");
      // tuyến mới + đang ở tab Nốt → sang trang sửa của chính nó để thêm nốt; còn lại về danh sách
      if (!sua && tab === "not") navigate(`/admin-v2/tuyen/${r.value.id}/sua?tab=not`, { replace: true });
      else navigate("/admin-v2/tuyen");
      return;
    }
    if (xd.xuLy(r.error)) return;
    setTab("chang");
    if (r.error.field) setLoi({ [r.error.field]: r.error.message }); else setLoiChung(r.error.message);
  }

  return (
    <>
      <CrumbDetail backTo="/admin-v2/tuyen" ten={sua ? `Sửa ${tuyen!.ten}` : "Thêm mới Tuyến"} />
      <PageHead title={sua ? "Sửa Tuyến" : "Thêm mới Tuyến"} sub="Chặng xếp theo thứ tự · Nốt khai lịch chạy theo thứ trong tuần" />

      <div className="cms-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === "chang"} onClick={() => setTab("chang")}>Thông tin chung &amp; Chặng</button>
        <button type="button" role="tab" aria-selected={tab === "not"} onClick={() => setTab("not")}>Nốt xuất phát{sua ? ` (${nots.length})` : ""}</button>
      </div>

      <form onSubmit={submit} noValidate>
        {loiChung && <div className="admin-error-banner" role="alert">{loiChung}</div>}
        {xd.hop}

        {tab === "chang" && (
          <>
            <h3 className="cms-section-title">Thông tin chung</h3>
            <Field label="Tên tuyến *" htmlFor="tu-ten" error={loi.ten} hint="Không trùng tên tuyến khác (không phân biệt hoa thường).">
              <input id="tu-ten" value={ten} maxLength={200} placeholder="VD: Tuyến Osaka – Kyoto" onChange={(e) => sua_(() => setTen(e.target.value))} />
            </Field>
            <div className={`admin-field${loi.mau ? " has-error" : ""}`}>
              <span className="cms-label">Màu sắc tuyến *</span>
              <ChonMau value={mau} onChange={(m) => sua_(() => setMau(m))} />
              <span className="cms-hint">Chọn trong 9 màu tuyến của Hệ Tuyến — màu chỉ áp dụng trong ngữ cảnh tuyến này.</span>
              {loi.mau && <span className="err-msg" role="alert">{loi.mau}</span>}
            </div>
            {/* Vòng 30 (AC-135, C9): công tắc "Đang hoạt động" thay ô chọn Trạng thái — như Loại xe · Chặng · Bảng giá */}
            <div className="admin-field">
              <CongTac id="tu-tt" checked={trangThai === "hoat_dong"} onChange={(b) => sua_(() => setTrangThai(b ? "hoat_dong" : "ngung"))} />
            </div>

            <h3 className="cms-section-title">Danh sách Chặng ({changs.length})</h3>
            {changs.length === 0 ? (
              <div className="cms-empty"><p>Chưa có chặng nào trong tuyến này — thêm chặng ở ô bên dưới, xếp theo thứ tự đi; tổng giá tuyến tính từ các chặng.</p></div>
            ) : (
              <DanhSachChang
                changs={changs}
                mau={mau}
                hanhDong={{
                  len: (i) => sua_(() => setChangs((c) => doiCho(c, i, -1))),
                  xuong: (i) => sua_(() => setChangs((c) => doiCho(c, i, 1))),
                  go: (i) => {
                    // Gỡ chặng đang nằm trong Tour: cảnh báo, vẫn cho (AC-73d) — mốc giờ đã nhập ở các tour đó sẽ mất khi lưu
                    const n = changs[i].soTour;
                    if (n > 0 && !window.confirm(`Chặng này đang nằm trong ${n} tour. Gỡ rồi lưu sẽ mất mốc giờ đã nhập ở các tour đó. Vẫn gỡ?`)) return;
                    sua_(() => setChangs((c) => c.filter((_, k) => k !== i)));
                  },
                }}
              />
            )}
            <CanhBaoHo changs={changs} />
            <div className={`admin-field${loi.changIds ? " has-error" : ""}`} style={{ marginTop: "var(--otm-space-lg)" }}>
              <label htmlFor="tu-them">Thêm chặng vào tuyến</label>
              <select
                id="tu-them"
                value=""
                onChange={(e) => {
                  const c = tatCaChang.find((x) => x.id === e.target.value);
                  if (c) sua_(() => setChangs((cu) => [...cu, toTuyenChang(c, cu.length + 1)]));
                }}
              >
                <option value="">+ Thêm chặng vào tuyến…</option>
                {conLai.map((c) => <option key={c.id} value={c.id}>{c.ten}</option>)}
              </select>
              <span className="cms-hint">Chỉ liệt kê chặng đang hoạt động và chưa có trong tuyến này.
                {tatCaChang.length === 0 && <> Chưa có chặng nào — tạo ở <Link to="/admin-v2/chang" className="cms-linkish">Chặng</Link> trước.</>}</span>
              {loi.changIds && <span className="err-msg" role="alert">{loi.changIds}</span>}
            </div>

            <h3 className="cms-section-title">Tổng giá theo đối tượng</h3>
            <TongGiaBlock
              tong={tong}
              dieuChinh={
                <>
                  <input
                    id="tu-dc"
                    className="admin-input"
                    inputMode="numeric"
                    aria-label="Điều chỉnh (±)"
                    aria-invalid={!!loi.dieuChinhGia}
                    value={dieuChinh}
                    onChange={(e) => sua_(() => setDieuChinh(e.target.value))}
                  />
                  {loi.dieuChinhGia && <span className="err-msg" role="alert">{loi.dieuChinhGia}</span>}
                </>
              }
            />
            <p className="cms-hint">Tổng = cộng giá bảng giá của từng chặng + điều chỉnh. Điều chỉnh được cộng (hoặc trừ, nếu âm) vào cả Người lớn, Trẻ em và Em bé. Sửa giá ở Bảng giá thì tổng này đổi theo.</p>
          </>
        )}

        {tab === "not" && (
          !sua ? (
            <div className="cms-empty">
              <p>Nốt xuất phát nằm trong tuyến, nên cần lưu tuyến trước rồi mới thêm nốt.</p>
              <button type="submit" className="admin-btn-primary" disabled={busy}>{busy ? "Đang lưu…" : "Lưu tuyến rồi thêm nốt"}</button>
            </div>
          ) : (
            <>
              <h3 className="cms-section-title">Danh sách Nốt ({nots.length})</h3>
              {nots.length === 0 ? (
                <div className="cms-empty">
                  <p>Chưa có nốt xuất phát nào — nốt là giờ xuất phát, xe và các thứ trong tuần mà tuyến này chạy.</p>
                  <button type="button" className="admin-btn-primary" onClick={() => setNotForm({ sua: null })}>+ Thêm Nốt</button>
                </div>
              ) : (
                <>
                  <BangNot nots={nots} hanhDong={{ sua: (n) => setNotForm({ sua: n }), xoa: setNotXoa }} />
                  <div className="cms-row-actions" style={{ marginTop: "var(--otm-space-lg)" }}>
                    <button type="button" className="admin-btn-primary" onClick={() => setNotForm({ sua: null })}>+ Thêm Nốt</button>
                  </div>
                </>
              )}
              <p className="cms-hint">Ghế trống = số ghế của chiếc xe đã chọn (vòng này chưa có đặt chỗ nên chưa trừ ai).
                Một xe không được xếp hai nốt trùng giờ và trùng thứ — kiểm qua mọi tuyến. Nốt được lưu ngay khi bấm Lưu trong hộp thoại.</p>
            </>
          )
        )}

        <div className="cms-row-actions" style={{ marginTop: "var(--otm-space-xl)" }}>
          <button type="button" className="admin-btn-ghost" onClick={roi} disabled={busy}>{tab === "not" && sua && !dirty ? "← Về danh sách" : "Huỷ"}</button>
          {(tab === "chang" || (sua && dirty)) && <button type="submit" className="admin-btn-primary" disabled={busy}>{busy ? "Đang lưu…" : "Lưu Tuyến"}</button>}
        </div>
      </form>

      {notForm && tuyen && (
        <NotModal
          sua={notForm.sua}
          tenGoiY={tenNotGoiY(nots.length)}
          luu={(req) => (notForm.sua ? tuyenApi.updateNot(tuyen.id, notForm.sua.id, req) : tuyenApi.createNot(tuyen.id, req))}
          onClose={() => setNotForm(null)}
          onSaved={() => { setNotForm(null); void taiLaiNot(); }}
        />
      )}
      {hop}
      {notXoa && tuyen && (
        <ConfirmDelete
          ten={notXoa.ten}
          onCancel={() => setNotXoa(null)}
          onConfirm={async () => {
            const r = await ghi(() => tuyenApi.removeNot(tuyen.id, notXoa.id));
            if (!r.ok) return r.error.message;
            setNotXoa(null);
            void taiLaiNot();
            return null;
          }}
        />
      )}
    </>
  );
}
