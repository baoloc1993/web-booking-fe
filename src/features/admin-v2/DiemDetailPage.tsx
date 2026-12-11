import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { diemApi, V2AuthError, V2Error, type Diem } from "../../services/adminV2Api";
import { BangThongTin, ConfirmDelete, CrumbDetail, CrumbList, datChipCho, EmptyBox, Skeleton, StatusChip, TheChiTiet, useDangNhapLai, useChipKetQua, useGhi } from "./cmsUi";
import { AnhCoLoi, BanDo } from "./diemThanhPhan";
import "./cms22-diem-kho.css";
import DiemForm, { khoangGia, loaiDiemNhan } from "./DiemForm";

// S15 — Chi tiết Điểm (vòng 14, AC-58): xem lại toàn bộ dữ liệu một điểm trước khi dùng nó dựng Chặng (vòng sau).
type State = { kind: "loading" } | { kind: "notfound" } | { kind: "error"; message: string } | { kind: "ready"; diem: Diem };

export default function DiemDetailPage() {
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
    diemApi.get(id).then(
      (diem) => { if (!huy) setState({ kind: "ready", diem }); },
      (e) => {
        if (huy) return;
        if (e instanceof V2AuthError) return dangNhapLai();
        // id sai định dạng UUID cũng là "không tìm thấy" (400), cùng cách xử với v1
        if (e instanceof V2Error && (e.status === 404 || e.status === 400)) return setState({ kind: "notfound" });
        setState({ kind: "error", message: e instanceof V2Error ? e.message : "Không tải được dữ liệu, vui lòng thử lại" });
      },
    );
    return () => { huy = true; };
  }, [id, n, dangNhapLai]);

  const reload = useCallback(() => setN((x) => x + 1), []);

  if (state.kind === "loading") return <><CrumbList nhom="Danh mục" muc="Điểm" /><Skeleton /></>;
  if (state.kind === "notfound") {
    return (
      <>
        <CrumbList nhom="Danh mục" muc="Điểm" />
        <div className="cms-empty" role="status">
          <p>Không tìm thấy điểm này</p>
          <Link to="/admin-v2/diem" className="admin-btn-primary" style={{ display: "inline-block", textDecoration: "none" }}>← Về danh sách điểm</Link>
        </div>
      </>
    );
  }
  if (state.kind === "error") {
    return <><CrumbList nhom="Danh mục" muc="Điểm" /><EmptyBox text={state.message} loi actionLabel="Thử lại" onAction={reload} /></>;
  }

  const d = state.diem;
  const trong = <span className="cms-muted">—</span>;
  const coToaDo = d.viDo != null && d.kinhDo != null;

  return (
    <>
      <CrumbDetail
        backTo="/admin-v2/diem" ten={d.ten}
        phai={(
          <>
            {chip}
            <button type="button" className="admin-btn-ghost admin-btn-edit" onClick={() => setSua(true)}>✏️ Sửa</button>
            <button type="button" className="admin-btn-ghost admin-btn-danger" onClick={() => setXoa(true)}>Xoá</button>
            <StatusChip value={d.trangThai} />
          </>
        )}
      />

      <div className="cms-detail-cols">
        <TheChiTiet tieuDe="Thông tin điểm">
          <BangThongTin dong={[
            { nhan: "Mã điểm", gia: <span className="cms-ma">{d.ma}</span> },
            { nhan: "Tên điểm", gia: d.ten },
            { nhan: "Loại điểm", gia: <>{loaiDiemNhan(d.loaiDiem)}{d.loaiDiem === "trung_chuyen" && " — điểm đổi tuyến (HUB)"}</> },
            { nhan: "Quốc gia", gia: d.quocGia },
            { nhan: "Thành phố", gia: d.thanhPho },
            { nhan: "Địa chỉ chi tiết", gia: d.diaChi || trong },
            ...(coToaDo ? [{ nhan: "Toạ độ", gia: <span className="cms-mono">{d.viDo}, {d.kinhDo}</span> }] : []),
            ...(d.loaiDiem === "tham_quan" ? [{ nhan: "Khoảng giá", gia: <span className="cms-mono">{khoangGia(d)}</span> }] : []),
            { nhan: "Mô tả", gia: d.moTa || trong },
          ]} />
        </TheChiTiet>
        <div className="cms-map-cot">
          <TheChiTiet tieuDe="Bản đồ">
            <BanDo viDo={d.viDo} kinhDo={d.kinhDo} diaChi={d.diaChi} thanhPho={d.thanhPho} quocGia={d.quocGia} tieuDe={`Bản đồ ${d.ten}`} />
          </TheChiTiet>
          <TheChiTiet tieuDe="Hình ảnh bìa">
            {d.anhBiaUrl ? <AnhCoLoi className="cms-anh-bia" src={d.anhBiaUrl} alt={`Ảnh bìa ${d.ten}`} /> : <div className="cms-anh-rong">Chưa có ảnh</div>}
          </TheChiTiet>
        </div>
      </div>

      <TheChiTiet tieuDe="Hình ảnh chi tiết (Gallery)">
        {d.anh.length === 0 ? <div className="cms-anh-rong">Chưa có ảnh</div> : (
          <div className="cms-gallery-4">
            {d.anh.map((u, i) => <AnhCoLoi key={`${u}-${i}`} src={u} alt={`${d.ten} — ảnh ${i + 1}`} />)}
          </div>
        )}
      </TheChiTiet>

      {sua && <DiemForm sua={d} onClose={() => setSua(false)} onSaved={(moi) => { setSua(false); setState({ kind: "ready", diem: moi }); bao("luu"); }} />}
      {xoa && (
        <ConfirmDelete
          ten={`${d.ma} — ${d.ten}`}
          onCancel={() => setXoa(false)}
          onConfirm={async () => {
            const r = await ghi(() => diemApi.remove(d.id));
            if (!r.ok) return r.error.message;
            datChipCho("xoa");
            navigate("/admin-v2/diem");
            return null;
          }}
        />
      )}
    </>
  );
}
