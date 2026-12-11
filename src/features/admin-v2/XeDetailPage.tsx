import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { xeApi, V2AuthError, V2Error, type Xe, type XeNot } from "../../services/adminV2Api";
import { BangThongTin, ConfirmDelete, CrumbDetail, CrumbList, datChipCho, EmptyBox, Skeleton, StatusChip, TheChiTiet, useDangNhapLai, useChipKetQua, useGhi } from "./cmsUi";
import { isoSangNgayVN } from "./cmsLogic";
import { ChamMau } from "./tuyenUi";
import { thuNhan } from "./tuyenLogic";
import { XeForm } from "./XePage";

// S13b — Chi tiết Xe (vòng 30, AC-134): thông tin xe · trạng thái + giấy đăng kiểm · các Nốt đang gán xe này (theo bản thiết kế BA).
type State =
  | { kind: "loading" } | { kind: "notfound" } | { kind: "error"; message: string }
  | { kind: "ready"; xe: Xe; nots: XeNot[] | null }; // nots null = khối Nốt không tải được (chỉ khối đó lỗi, trang xe vẫn xem được)

const laPdf = (u: string) => /\.pdf($|\?)/i.test(u);

export default function XeDetailPage() {
  const { id = "" } = useParams();
  const dangNhapLai = useDangNhapLai();
  const { chip, bao } = useChipKetQua();
  const [state, setState] = useState<State>({ kind: "loading" });
  const navigate = useNavigate();
  const ghi = useGhi();
  const [sua, setSua] = useState(false);
  const [xoa, setXoa] = useState(false);
  const [n, setN] = useState(0);
  const [anhHong, setAnhHong] = useState(false);

  useEffect(() => {
    let huy = false;
    setState({ kind: "loading" });
    setAnhHong(false);
    // Chỉ 404/400 của CHÍNH xe mới là "không tìm thấy"; lỗi của khối Nốt (vd API cũ chưa có /not khi deploy lệch nhịp) không được làm cả trang chết
    Promise.all([xeApi.get(id), xeApi.nots(id).catch((e) => { if (e instanceof V2AuthError) throw e; return null; })]).then(
      ([xe, nots]) => { if (!huy) setState({ kind: "ready", xe, nots }); },
      (e) => {
        if (huy) return;
        if (e instanceof V2AuthError) return dangNhapLai();
        // id sai định dạng UUID cũng là "không tìm thấy" (400), cùng cách xử với các trang chi tiết khác
        if (e instanceof V2Error && (e.status === 404 || e.status === 400)) return setState({ kind: "notfound" });
        setState({ kind: "error", message: e instanceof V2Error ? e.message : "Không tải được dữ liệu, vui lòng thử lại" });
      },
    );
    return () => { huy = true; };
  }, [id, n, dangNhapLai]);

  const reload = useCallback(() => setN((x) => x + 1), []);

  if (state.kind === "loading") return <><CrumbList nhom="Vận hành" muc="Xe" /><Skeleton /></>;
  if (state.kind === "notfound") {
    return (
      <>
        <CrumbList nhom="Vận hành" muc="Xe" />
        <div className="cms-empty" role="status">
          <p>Không tìm thấy xe này</p>
          <Link to="/admin-v2/xe" className="admin-btn-primary" style={{ display: "inline-block", textDecoration: "none" }}>← Về danh sách xe</Link>
        </div>
      </>
    );
  }
  if (state.kind === "error") {
    return <><CrumbList nhom="Vận hành" muc="Xe" /><EmptyBox text={state.message} loi actionLabel="Thử lại" onAction={reload} /></>;
  }

  const { xe, nots } = state;
  const giay = xe.giayDangKiemUrl;
  return (
    <>
      <CrumbDetail
        backTo="/admin-v2/xe"
        ten={xe.bienKiemSoat}
        phai={<>
          {chip}
          <button type="button" className="admin-btn-ghost admin-btn-edit" onClick={() => setSua(true)}>✏️ Sửa</button>
        </>}
      />

      <div className="cms-detail-2col">
        <TheChiTiet tieuDe="Thông tin xe">
          <BangThongTin dong={[
            { nhan: "Biển kiểm soát", gia: <span className="cms-bks">{xe.bienKiemSoat}</span> },
            { nhan: "Hãng xe", gia: xe.hangXe ?? "—" },
            { nhan: "Loại xe", gia: xe.loaiXeTen },
            { nhan: "Số ghế", gia: `${xe.soGhe} chỗ` },
          ]} />
        </TheChiTiet>

        <TheChiTiet tieuDe="Trạng thái">
          <p className="cms-detail-tt"><StatusChip value={xe.trangThai} /></p>
          <h3 className="cms-card-sub">Giấy đăng kiểm</h3>
          {(xe.soDangKiem || xe.hanDangKiem) && (
            <BangThongTin dong={[
              { nhan: "Số đăng kiểm", gia: xe.soDangKiem ?? "—" },
              { nhan: "Hết hạn", gia: xe.hanDangKiem ? isoSangNgayVN(xe.hanDangKiem) : "—" },
            ]} />
          )}
          <div className="cms-giay-box">
            {!giay && <><span aria-hidden="true" className="cms-giay-icon">📋</span><span>Chưa upload đăng kiểm</span></>}
            {giay && laPdf(giay) && <a className="cms-linkish" href={giay} target="_blank" rel="noreferrer">📄 Xem giấy đăng kiểm (PDF)</a>}
            {giay && !laPdf(giay) && (anhHong
              ? <span className="cms-muted">Không tải được ảnh</span>
              : <a href={giay} target="_blank" rel="noreferrer"><img src={giay} alt={`Giấy đăng kiểm ${xe.bienKiemSoat}`} onError={() => setAnhHong(true)} /></a>)}
          </div>
        </TheChiTiet>
      </div>

      <TheChiTiet tieuDe="Nốt đang gán xe này">
        {nots === null
          ? <p className="cms-muted cms-used-empty" role="alert">Không tải được danh sách nốt — tải lại trang để thử lại</p>
          : nots.length === 0
          ? <p className="cms-muted cms-used-empty">Chưa có nốt nào dùng xe này</p>
          : (
            <ul className="cms-xe-not">
              {nots.map((nt) => (
                <li key={nt.id}>
                  <ChamMau mau={nt.mau} />
                  <div className="cms-xe-not-ten">
                    <Link className="cms-linkish" to={`/admin-v2/tuyen/${nt.tuyenId}`}>{nt.ten} — {nt.tuyenTen}</Link>
                    {nt.trangThai === "ngung" && <span className="cms-muted"> (đã ngừng)</span>}
                    <span className="cms-sub-dong">{nt.cacThu.map(thuNhan).join(", ")} · Khởi hành {nt.gioXuatPhat}</span>
                  </div>
                  <span className="cms-muted">{nt.gheTrong} ghế trống</span>
                </li>
              ))}
            </ul>
          )}
      </TheChiTiet>

      {sua && (
        <XeForm
          sua={xe}
          onXoa={() => setXoa(true)}
          onClose={() => setSua(false)}
          onSaved={() => { setSua(false); reload(); bao("luu"); }}
        />
      )}
      {xoa && (
        <ConfirmDelete
          ten={xe.bienKiemSoat}
          onCancel={() => setXoa(false)}
          onConfirm={async () => {
            const r = await ghi(() => xeApi.remove(xe.id));
            if (!r.ok) return r.error.message;
            datChipCho("xoa");
            setXoa(false);
            setSua(false); // gỡ form Sửa (đang dơ) trước khi rời trang, nếu không useChanRoi hỏi "Bỏ thay đổi?" dù xe đã xoá
            setTimeout(() => navigate("/admin-v2/xe"), 0);
            return null;
          }}
        />
      )}
    </>
  );
}
