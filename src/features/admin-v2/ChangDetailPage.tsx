import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { changApi, tuyenApi, V2AuthError, V2Error, type Chang, type Tuyen } from "../../services/adminV2Api";
import {
  BangThongTin, ConfirmDelete, CrumbDetail, CrumbList, datChipCho, EmptyBox, Skeleton, StatusChip, TheChiTiet, useChipKetQua, useDangNhapLai, useGhi,
} from "./cmsUi";
import ChangForm from "./ChangForm";
import { HetHanChip, muaNhan, ngayVN, PriceBlock, UsedList } from "./giaUi";
import "./cms22-tuyen-tour.css";

// S19 — Chi tiết Chặng (vòng 15, AC-62): xem lại một chặng với giá đang áp.
// Vòng 22 (AC-98/AC-100): "← Danh sách / <tên>" + Sửa · Xoá · chip ở góc phải; thẻ nhãn–giá trị. Xoá chuyển từ danh sách vào đây.
type State = { kind: "loading" } | { kind: "notfound" } | { kind: "error"; message: string } | { kind: "ready"; c: Chang };

export default function ChangDetailPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const ghi = useGhi();
  const dangNhapLai = useDangNhapLai();
  const { chip, bao } = useChipKetQua();
  const [state, setState] = useState<State>({ kind: "loading" });
  const [sua, setSua] = useState(false);
  const [xoa, setXoa] = useState(false);
  const [n, setN] = useState(0);
  const [tuyenDung, setTuyenDung] = useState<Tuyen[] | null>(null);

  useEffect(() => {
    let huy = false;
    setState({ kind: "loading" });
    changApi.get(id).then(
      (c) => { if (!huy) setState({ kind: "ready", c }); },
      (e) => {
        if (huy) return;
        if (e instanceof V2AuthError) return dangNhapLai();
        if (e instanceof V2Error && (e.status === 404 || e.status === 400)) return setState({ kind: "notfound" });
        setState({ kind: "error", message: e instanceof V2Error ? e.message : "Không tải được dữ liệu, vui lòng thử lại" });
      },
    );
    return () => { huy = true; };
  }, [id, n, dangNhapLai]);

  // Tuyến đang dùng chặng này (AC-68a) — lỗi tải chỉ làm khối này trống, không làm hỏng cả trang
  useEffect(() => {
    let huy = false;
    tuyenApi.list().then(
      (t) => { if (!huy) setTuyenDung(t.filter((x) => x.changs.some((k) => k.id === id))); },
      () => { if (!huy) setTuyenDung(null); },
    );
    return () => { huy = true; };
  }, [id, n]);

  const reload = useCallback(() => setN((x) => x + 1), []);

  if (state.kind === "loading") return <><CrumbList nhom="Danh mục" muc="Chặng" /><Skeleton /></>;
  if (state.kind === "notfound") {
    return (
      <>
        <CrumbList nhom="Danh mục" muc="Chặng" />
        <div className="cms-empty" role="status">
          <p>Không tìm thấy chặng này</p>
          <Link to="/admin-v2/chang" className="admin-btn-primary" style={{ display: "inline-block", textDecoration: "none" }}>← Về danh sách chặng</Link>
        </div>
      </>
    );
  }
  if (state.kind === "error") {
    return <><CrumbList nhom="Danh mục" muc="Chặng" /><EmptyBox text={state.message} loi actionLabel="Thử lại" onAction={reload} /></>;
  }

  const c = state.c;
  const ngung = (t: string) => (t === "ngung" ? <span className="cms-muted"> (đã ngừng)</span> : null);
  return (
    <>
      <CrumbDetail
        backTo="/admin-v2/chang"
        ten={c.ten}
        phai={(
          <>
            {chip}
            <StatusChip value={c.trangThai} />
            <button type="button" className="admin-btn-ghost admin-btn-edit" onClick={() => setSua(true)}>✏️ Sửa</button>
            <button type="button" className="admin-btn-ghost admin-btn-danger" onClick={() => setXoa(true)}>Xoá</button>
          </>
        )}
      />

      <div className="cms-detail-cols">
        <TheChiTiet tieuDe="Thông tin chặng">
          <BangThongTin dong={[
            { nhan: "Tên chặng", gia: c.ten },
            { nhan: "Điểm đi (A)", gia: <><Link className="cms-linkish" to={`/admin-v2/diem/${c.diemDiId}`}>{c.diemDiMa} — {c.diemDiTen}</Link>{ngung(c.diemDiTrangThai)}</> },
            { nhan: "Điểm đến (B)", gia: <><Link className="cms-linkish" to={`/admin-v2/diem/${c.diemDenId}`}>{c.diemDenMa} — {c.diemDenTen}</Link>{ngung(c.diemDenTrangThai)}</> },
            { nhan: "Dịch vụ", gia: <>{c.dichVuTen}{ngung(c.dichVuTrangThai)}</> },
            { nhan: "Loại xe", gia: <>{c.loaiXeTen} — {c.loaiXeSoCho} chỗ{ngung(c.loaiXeTrangThai)}</> },
            { nhan: "Số ghế áp dụng", gia: c.soGhe },
          ]} />
        </TheChiTiet>

        <TheChiTiet tieuDe="Bảng giá">
          <p className="cms-sub" style={{ margin: "0 0 var(--otm-space-sm)" }}>
            <Link className="cms-linkish" to={`/admin-v2/bang-gia/${c.bangGiaId}`}>{c.bangGiaTen}</Link>{" "}
            <StatusChip value={c.bangGiaTrangThai} /> <HetHanChip denNgay={c.denNgay} />
          </p>
          <p className="cms-sub" style={{ margin: "0 0 var(--otm-space-sm)" }}>{muaNhan(c.muaApDung)} · {ngayVN(c.tuNgay)} – {ngayVN(c.denNgay)}</p>
          <PriceBlock giaNl={c.giaNl} giaTe={c.giaTe} giaEb={c.giaEb} />
        </TheChiTiet>
      </div>

      <TheChiTiet tieuDe="Tuyến đang dùng chặng này">
        {tuyenDung === null
          ? <p className="cms-muted cms-used-empty">Không tải được danh sách tuyến</p>
          : <UsedList nhan="Tuyến" items={tuyenDung} trong="Chưa có tuyến nào dùng chặng này" hrefCua={(tid) => `/admin-v2/tuyen/${tid}`} />}
      </TheChiTiet>

      {sua && <ChangForm sua={c} onClose={() => setSua(false)} onSaved={(moi) => { setSua(false); setState({ kind: "ready", c: moi }); bao("luu"); }} />}
      {xoa && (
        <ConfirmDelete
          ten={c.ten}
          onCancel={() => setXoa(false)}
          onConfirm={async () => {
            const r = await ghi(() => changApi.remove(c.id));
            if (!r.ok) return r.error.message;
            datChipCho("xoa");
            navigate("/admin-v2/chang");
            return null;
          }}
        />
      )}
    </>
  );
}
