import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { nhaHangApi, V2AuthError, V2Error, type NhaHang } from "../../services/adminV2Api";
import { BangThongTin, ConfirmDelete, CrumbDetail, CrumbList, datChipCho, EmptyBox, Skeleton, StatusChip, TheChiTiet, TypeChip, useDangNhapLai, useChipKetQua, useGhi } from "./cmsUi";
import { AnhCoLoi } from "./diemThanhPhan";
import { sacLoaiHinh } from "./diemUi";
import "./cms22-diem-kho.css";
import { loaiHinhNhan, tien } from "./khoLogic";
import { DongCoGia, TourDungList } from "./khoUi";
import NhaHangFormModal from "./NhaHangForm";

// S29 — Chi tiết Nhà hàng (vòng 18, AC-76/78): thực đơn đánh số theo thứ tự nhập + "Tour đang dùng (add-on)" đổ dữ liệu thật.
type State = { kind: "loading" } | { kind: "notfound" } | { kind: "error"; message: string } | { kind: "ready"; nh: NhaHang };

export default function NhaHangDetailPage() {
  const { id = "" } = useParams();
  const dangNhapLai = useDangNhapLai();
  const { chip, bao } = useChipKetQua();
  const [state, setState] = useState<State>({ kind: "loading" });
  const ghi = useGhi();
  const navigate = useNavigate();
  const [sua, setSua] = useState(false);
  const [xoa, setXoa] = useState(false);
  const [n, setN] = useState(0);

  useEffect(() => {
    let huy = false;
    setState({ kind: "loading" });
    nhaHangApi.get(id).then(
      (nh) => { if (!huy) setState({ kind: "ready", nh }); },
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

  if (state.kind === "loading") return <><CrumbList nhom="Vận hành" muc="Nhà hàng" /><Skeleton /></>;
  if (state.kind === "notfound") {
    return (
      <>
        <CrumbList nhom="Vận hành" muc="Nhà hàng" />
        <div className="cms-empty" role="status">
          <p>Không tìm thấy nhà hàng này</p>
          <Link to="/admin-v2/nha-hang" className="admin-btn-primary" style={{ display: "inline-block", textDecoration: "none" }}>← Về danh sách nhà hàng</Link>
        </div>
      </>
    );
  }
  if (state.kind === "error") return <><CrumbList nhom="Vận hành" muc="Nhà hàng" /><EmptyBox text={state.message} loi actionLabel="Thử lại" onAction={reload} /></>;

  const nh = state.nh;
  const trong = <span className="cms-muted">—</span>;

  return (
    <>
      <CrumbDetail
        backTo="/admin-v2/nha-hang" ten={nh.ten}
        phai={(
          <>
            {chip}
            <button type="button" className="admin-btn-ghost admin-btn-edit" onClick={() => setSua(true)}>✏️ Sửa</button>
            <button type="button" className="admin-btn-ghost admin-btn-danger" onClick={() => setXoa(true)}>Xoá</button>
            <StatusChip value={nh.trangThai} />
          </>
        )}
      />

      <TheChiTiet tieuDe="Thông tin nhà hàng">
        <BangThongTin dong={[
          { nhan: "Thành phố", gia: nh.thanhPho },
          { nhan: "Loại hình", gia: <TypeChip sac={sacLoaiHinh(nh.loaiHinh)}>{loaiHinhNhan(nh.loaiHinh)}</TypeChip> },
          { nhan: "Mô tả", gia: nh.moTa ?? trong },
        ]} />
      </TheChiTiet>

      <TheChiTiet tieuDe="Hình ảnh">
        {nh.anhBiaUrl ? <AnhCoLoi className="cms-anh-bia" src={nh.anhBiaUrl} alt={`Ảnh ${nh.ten}`} /> : <div className="cms-anh-rong">Chưa có ảnh</div>}
      </TheChiTiet>

      <TheChiTiet tieuDe="Danh sách món ăn & Giá tiền">
        <DongCoGia
          rong="Chưa có món ăn"
          rows={nh.mons.map((m, i) => ({ key: m.id, ten: `${i + 1}. ${m.ten}`, gia: tien(m.gia) }))}
        />
      </TheChiTiet>

      <TheChiTiet tieuDe="Tour đang dùng (add-on)">
        <TourDungList tours={nh.tourDung} loai="nhà hàng" />
      </TheChiTiet>

      {sua && <NhaHangFormModal sua={nh} onClose={() => setSua(false)} onSaved={() => { setSua(false); reload(); bao("luu"); }} />}
      {xoa && (
        <ConfirmDelete
          ten={nh.ten}
          onCancel={() => setXoa(false)}
          onConfirm={async () => {
            const r = await ghi(() => nhaHangApi.remove(nh.id));
            if (!r.ok) return r.error.message;
            datChipCho("xoa");
            navigate("/admin-v2/nha-hang");
            return null;
          }}
        />
      )}
    </>
  );
}
