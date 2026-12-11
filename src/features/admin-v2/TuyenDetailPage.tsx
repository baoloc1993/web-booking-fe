import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { tuyenApi, V2AuthError, V2Error, type Tuyen } from "../../services/adminV2Api";
import {
  BangThongTin, ConfirmDelete, CrumbDetail, CrumbList, datChipCho, EmptyBox, Skeleton, StatusChip, TheChiTiet, useChipKetQua, useDangNhapLai, useGhi,
} from "./cmsUi";
import { UsedList, vnd } from "./giaUi";
import { BangNot, CanhBaoHo, ChamMau, DanhSachChang, TongGiaBlock } from "./tuyenUi";
import { MAU_TUYEN } from "./tuyenLogic";
import "./cms22-tuyen-tour.css";

// S22 — Chi tiết Tuyến (vòng 16, AC-66): xem lại một tuyến trọn vẹn trước khi gắn vào Tour (vòng sau).
// Vòng 22 (AC-98/AC-100): "← Danh sách / <tên>" + Sửa · + Thêm Nốt · Xoá · chip ở góc phải; thẻ nhãn–giá trị (thêm Số nốt, Tổng giá người lớn).
type State = { kind: "loading" } | { kind: "notfound" } | { kind: "error"; message: string } | { kind: "ready"; t: Tuyen };

export default function TuyenDetailPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const ghi = useGhi();
  const dangNhapLai = useDangNhapLai();
  const { chip } = useChipKetQua();
  const [state, setState] = useState<State>({ kind: "loading" });
  const [xoa, setXoa] = useState(false);
  const [n, setN] = useState(0);

  useEffect(() => {
    let huy = false;
    setState({ kind: "loading" });
    tuyenApi.get(id).then(
      (t) => { if (!huy) setState({ kind: "ready", t }); },
      (e) => {
        if (huy) return;
        if (e instanceof V2AuthError) return dangNhapLai();
        if (e instanceof V2Error && (e.status === 404 || e.status === 400)) return setState({ kind: "notfound" });
        setState({ kind: "error", message: e instanceof V2Error ? e.message : "Không tải được dữ liệu, vui lòng thử lại" });
      },
    );
    return () => { huy = true; };
  }, [id, n, dangNhapLai]);
  const reload = useCallback(() => setN((x) => x + 1), []);

  if (state.kind === "loading") return <><CrumbList nhom="Danh mục" muc="Tuyến & Nốt" /><Skeleton /></>;
  if (state.kind === "notfound") {
    return (
      <>
        <CrumbList nhom="Danh mục" muc="Tuyến & Nốt" />
        <div className="cms-empty" role="status">
          <p>Không tìm thấy tuyến này</p>
          <Link to="/admin-v2/tuyen" className="admin-btn-primary" style={{ display: "inline-block", textDecoration: "none" }}>← Về danh sách tuyến</Link>
        </div>
      </>
    );
  }
  if (state.kind === "error") {
    return <><CrumbList nhom="Danh mục" muc="Tuyến & Nốt" /><EmptyBox text={state.message} loi actionLabel="Thử lại" onAction={reload} /></>;
  }

  const t = state.t;
  const mauNhan = MAU_TUYEN.find((m) => m.v === t.mau)?.nhan ?? t.mau;
  const dau = t.dieuChinhGia < 0 ? "−" : t.dieuChinhGia > 0 ? "+" : "";
  return (
    <>
      <CrumbDetail
        backTo="/admin-v2/tuyen"
        ten={t.ten}
        muc="Tuyến & Nốt"
        phai={(
          <>
            {chip}
            <StatusChip value={t.trangThai} />
            <button type="button" className="admin-btn-ghost admin-btn-edit" onClick={() => navigate(`/admin-v2/tuyen/${t.id}/sua`)}>✏️ Sửa</button>
            <button type="button" className="admin-btn-primary" onClick={() => navigate(`/admin-v2/tuyen/${t.id}/sua?tab=not`)}>+ Thêm Nốt</button>
            <button type="button" className="admin-btn-ghost admin-btn-danger" onClick={() => setXoa(true)}>Xoá</button>
          </>
        )}
      />

      <div className="cms-detail-cols">
        <TheChiTiet tieuDe={`Danh sách Chặng (${t.changs.length})`}>
          <p className="cms-sub" style={{ margin: "0 0 var(--otm-space-sm)" }}>Màu viền theo màu tuyến — màu chỉ áp dụng trong ngữ cảnh tuyến này.</p>
          {t.changs.length === 0 ? (
            <p className="cms-muted">Tuyến này chưa có chặng nào.</p>
          ) : (
            <DanhSachChang
              changs={t.changs}
              mau={t.mau}
              hrefChang={(cid) => <Link className="cms-linkish" to={`/admin-v2/chang/${cid}`}>{t.changs.find((c) => c.id === cid)?.ten}</Link>}
            />
          )}
          <CanhBaoHo changs={t.changs} />
        </TheChiTiet>

        <div>
          <TheChiTiet tieuDe="Tổng giá theo đối tượng">
            <TongGiaBlock
              tong={{ nl: t.tongNl, te: t.tongTe, eb: t.tongEb }}
              dieuChinh={<span className="val">{dau}{vnd(Math.abs(t.dieuChinhGia))}</span>}
            />
          </TheChiTiet>
          <TheChiTiet tieuDe="Thông tin tuyến">
            <BangThongTin dong={[
              { nhan: "Màu tuyến", gia: <><ChamMau mau={t.mau} />{mauNhan}</> },
              { nhan: "Số chặng", gia: t.soChang },
              { nhan: "Số nốt", gia: t.soNot },
              { nhan: "Tổng giá người lớn", gia: vnd(t.tongNl) },
              { nhan: "Trạng thái", gia: <StatusChip value={t.trangThai} /> },
            ]} />
          </TheChiTiet>
        </div>
      </div>

      <TheChiTiet tieuDe={`Danh sách Nốt xuất phát (${t.nots.length})`}>
        {t.nots.length === 0 ? <p className="cms-muted">Tuyến này chưa có nốt xuất phát nào.</p> : <BangNot nots={t.nots} />}
      </TheChiTiet>

      <TheChiTiet tieuDe="Tour đang dùng tuyến này">
        <UsedList nhan="Tour" items={t.tourDung} trong="Chưa có tour nào dùng tuyến này" hrefCua={(tid) => `/admin-v2/tour/${tid}`} />
      </TheChiTiet>

      {xoa && (
        <ConfirmDelete
          ten={t.ten}
          onCancel={() => setXoa(false)}
          onConfirm={async () => {
            const r = await ghi(() => tuyenApi.remove(t.id));
            if (!r.ok) return r.error.message;
            datChipCho("xoa");
            navigate("/admin-v2/tuyen");
            return null;
          }}
        />
      )}
    </>
  );
}
