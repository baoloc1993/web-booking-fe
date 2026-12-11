import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { khachSanApi, V2AuthError, V2Error, type KhachSan } from "../../services/adminV2Api";
import { BangThongTin, ConfirmDelete, CrumbDetail, CrumbList, datChipCho, EmptyBox, Skeleton, StatusChip, TheChiTiet, TypeChip, useDangNhapLai, useChipKetQua, useGhi } from "./cmsUi";
import { AnhCoLoi } from "./diemThanhPhan";
import { sacDongBoOta } from "./diemUi";
import "./cms22-diem-kho.css";
import KhachSanFormModal from "./KhachSanForm";
import { nguonOtaNhan, tien } from "./khoLogic";
import { DongCoGia, Sao, TourDungList } from "./khoUi";

// S27 — Chi tiết Khách sạn (vòng 18, AC-75/78): thông tin, ảnh, loại phòng & giá, và khối "Tour đang dùng (add-on)" đổ dữ liệu thật.
type State = { kind: "loading" } | { kind: "notfound" } | { kind: "error"; message: string } | { kind: "ready"; ks: KhachSan };

export default function KhachSanDetailPage() {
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
    khachSanApi.get(id).then(
      (ks) => { if (!huy) setState({ kind: "ready", ks }); },
      (e) => {
        if (huy) return;
        if (e instanceof V2AuthError) return dangNhapLai();
        // id sai định dạng UUID cũng là "không tìm thấy" (400), cùng cách xử với các màn chi tiết trước
        if (e instanceof V2Error && (e.status === 404 || e.status === 400)) return setState({ kind: "notfound" });
        setState({ kind: "error", message: e instanceof V2Error ? e.message : "Không tải được dữ liệu, vui lòng thử lại" });
      },
    );
    return () => { huy = true; };
  }, [id, n, dangNhapLai]);

  const reload = useCallback(() => setN((x) => x + 1), []);

  if (state.kind === "loading") return <><CrumbList nhom="Vận hành" muc="Khách sạn" /><Skeleton /></>;
  if (state.kind === "notfound") {
    return (
      <>
        <CrumbList nhom="Vận hành" muc="Khách sạn" />
        <div className="cms-empty" role="status">
          <p>Không tìm thấy khách sạn này</p>
          <Link to="/admin-v2/khach-san" className="admin-btn-primary" style={{ display: "inline-block", textDecoration: "none" }}>← Về danh sách khách sạn</Link>
        </div>
      </>
    );
  }
  if (state.kind === "error") return <><CrumbList nhom="Vận hành" muc="Khách sạn" /><EmptyBox text={state.message} loi actionLabel="Thử lại" onAction={reload} /></>;

  const k = state.ks;
  const trong = <span className="cms-muted">—</span>;

  return (
    <>
      <CrumbDetail
        backTo="/admin-v2/khach-san" ten={k.ten}
        phai={(
          <>
            {chip}
            <button type="button" className="admin-btn-ghost admin-btn-edit" onClick={() => setSua(true)}>✏️ Sửa</button>
            <button type="button" className="admin-btn-ghost admin-btn-danger" onClick={() => setXoa(true)}>Xoá</button>
            <StatusChip value={k.trangThai} />
          </>
        )}
      />

      <TheChiTiet tieuDe="Thông tin khách sạn">
        <BangThongTin dong={[
          { nhan: "Thành phố", gia: k.thanhPho },
          { nhan: "Địa chỉ", gia: k.diaChi ?? trong },
          { nhan: "Hạng sao", gia: <><Sao n={k.hangSao} /> {k.hangSao} sao</> },
          { nhan: "Nguồn OTA", gia: nguonOtaNhan(k.nguonOta) },
          { nhan: "Mã OTA", gia: k.maOta ?? trong },
          { nhan: "Phụ phí trẻ em", gia: tien(k.phuPhiTreEm) },
          { nhan: "Phụ thu phòng đơn", gia: tien(k.phuThuPhongDon) },
          { nhan: "Đồng bộ OTA", gia: <><TypeChip sac={sacDongBoOta(k.dongBoOta)}>{k.dongBoOta}</TypeChip> <span className="cms-hint">vòng này chưa nối API OTA</span></> },
        ]} />
      </TheChiTiet>

      <TheChiTiet tieuDe="Hình ảnh">
        {k.anhBiaUrl ? <AnhCoLoi className="cms-anh-bia" src={k.anhBiaUrl} alt={`Ảnh bìa ${k.ten}`} /> : <div className="cms-anh-rong">Chưa có ảnh bìa</div>}
        <div style={{ height: "var(--otm-space-md)" }} />
        {k.anh.length === 0 ? <div className="cms-anh-rong">Chưa có ảnh chi tiết</div> : (
          <div className="cms-gallery-4">
            {k.anh.map((u, i) => <AnhCoLoi key={`${u}-${i}`} src={u} alt={`${k.ten} — ảnh ${i + 1}`} />)}
          </div>
        )}
      </TheChiTiet>

      <TheChiTiet tieuDe="Loại phòng & Giá">
        <DongCoGia
          rong="Chưa có loại phòng"
          rows={k.phongs.map((p) => ({ key: p.id, ten: p.ten, phu: `Sức chứa ${p.sucChua} người`, gia: `${tien(p.giaDem)}/đêm` }))}
        />
      </TheChiTiet>

      <TheChiTiet tieuDe="Mô tả">
        <p className="cms-sub" style={{ margin: 0 }}>{k.moTa ?? "—"}</p>
      </TheChiTiet>

      <TheChiTiet tieuDe="Tour đang dùng (add-on)">
        <TourDungList tours={k.tourDung} loai="khách sạn" />
      </TheChiTiet>

      {sua && <KhachSanFormModal sua={k} onClose={() => setSua(false)} onSaved={() => { setSua(false); reload(); bao("luu"); }} />}
      {xoa && (
        <ConfirmDelete
          ten={k.ten}
          onCancel={() => setXoa(false)}
          onConfirm={async () => {
            const r = await ghi(() => khachSanApi.remove(k.id));
            if (!r.ok) return r.error.message;
            datChipCho("xoa");
            navigate("/admin-v2/khach-san");
            return null;
          }}
        />
      )}
    </>
  );
}
