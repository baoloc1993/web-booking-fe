import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { bangGiaApi, V2AuthError, V2Error, type BangGia } from "../../services/adminV2Api";
import { BangThongTin, ConfirmDelete, CrumbDetail, CrumbList, datChipCho, EmptyBox, Skeleton, StatusChip, TheChiTiet, useDangNhapLai, useChipKetQua, useGhi } from "./cmsUi";
import BangGiaForm from "./BangGiaForm";
import { HetHanChip, muaNhan, ngayVN, PriceBlock, UsedList } from "./giaUi";

// S17 — Chi tiết Bảng giá (vòng 15, AC-61): xem lại một bảng giá và biết chặng nào đang dùng nó trước khi sửa/xoá.
type State = { kind: "loading" } | { kind: "notfound" } | { kind: "error"; message: string } | { kind: "ready"; bg: BangGia };

export default function BangGiaDetailPage() {
  const { id = "" } = useParams();
  const dangNhapLai = useDangNhapLai();
  const { chip, bao } = useChipKetQua();
  const [state, setState] = useState<State>({ kind: "loading" });
  const navigate = useNavigate();
  const ghi = useGhi();
  const [sua, setSua] = useState(false);
  const [xoa, setXoa] = useState(false);
  const [n, setN] = useState(0);

  useEffect(() => {
    let huy = false;
    setState({ kind: "loading" });
    bangGiaApi.get(id).then(
      (bg) => { if (!huy) setState({ kind: "ready", bg }); },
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

  if (state.kind === "loading") return <><CrumbList nhom="Danh mục" muc="Bảng giá" /><Skeleton /></>;
  if (state.kind === "notfound") {
    return (
      <>
        <CrumbList nhom="Danh mục" muc="Bảng giá" />
        <div className="cms-empty" role="status">
          <p>Không tìm thấy bảng giá này</p>
          <Link to="/admin-v2/bang-gia" className="admin-btn-primary" style={{ display: "inline-block", textDecoration: "none" }}>← Về danh sách bảng giá</Link>
        </div>
      </>
    );
  }
  if (state.kind === "error") {
    return <><CrumbList nhom="Danh mục" muc="Bảng giá" /><EmptyBox text={state.message} loi actionLabel="Thử lại" onAction={reload} /></>;
  }

  const b = state.bg;
  const tourDung = b.tourDung ?? []; // API cũ chưa có trường này (deploy lệch nhịp) → coi như rỗng, không vỡ trang
  return (
    <>
      <CrumbDetail
        backTo="/admin-v2/bang-gia"
        ten={b.ten}
        phai={<>
          {chip}
          <StatusChip value={b.trangThai} />
          <button type="button" className="admin-btn-ghost admin-btn-edit" onClick={() => setSua(true)}>✏️ Sửa</button>
          <button type="button" className="admin-btn-ghost admin-btn-danger" onClick={() => setXoa(true)}>Xoá</button>
        </>}
      />

      {/* Vòng 30 (AC-135, C6): bố cục theo bản thiết kế — Thông tin chung + Trạng thái cạnh nhau, rồi 3 mức giá, rồi Chặng / Tour đang dùng */}
      <div className="cms-detail-2col">
        <TheChiTiet tieuDe="Thông tin chung">
          <BangThongTin dong={[
            { nhan: "Tên bảng giá", gia: b.ten },
            { nhan: "Loại dịch vụ", gia: <>{b.dichVuTen}{b.dichVuTrangThai === "ngung" && <span className="cms-muted"> (đã ngừng)</span>}</> },
            { nhan: "Loại xe", gia: <>{b.loaiXeTen} — {b.loaiXeSoCho} chỗ{b.loaiXeTrangThai === "ngung" && <span className="cms-muted"> (đã ngừng)</span>}</> },
            { nhan: "Mùa áp dụng", gia: muaNhan(b.muaApDung) },
            { nhan: "Thời gian hiệu lực", gia: <>{ngayVN(b.tuNgay)} – {ngayVN(b.denNgay)} <HetHanChip denNgay={b.denNgay} /></> },
          ]} />
        </TheChiTiet>
        <TheChiTiet tieuDe="Trạng thái">
          <p className="cms-detail-tt"><StatusChip value={b.trangThai} /></p>
        </TheChiTiet>
      </div>

      <TheChiTiet tieuDe="Bảng 3 mức giá theo đối tượng">
        <PriceBlock giaNl={b.giaNl} giaTe={b.giaTe} giaEb={b.giaEb} />
      </TheChiTiet>

      <TheChiTiet tieuDe="Chặng / Tour đang dùng bảng giá này">
        {b.changDung.length === 0 && tourDung.length === 0
          ? <p className="cms-muted cms-used-empty">Chưa có chặng hay tour nào dùng bảng giá này</p>
          : (
            <>
              {b.changDung.length > 0 && <UsedList nhan="Chặng" items={b.changDung} trong="" hrefCua={(cid) => `/admin-v2/chang/${cid}`} />}
              {tourDung.length > 0 && <UsedList nhan="Tour" items={tourDung} trong="" hrefCua={(tid) => `/admin-v2/tour/${tid}`} />}
            </>
          )}
      </TheChiTiet>

      {xoa && (
        <ConfirmDelete
          ten={b.ten}
          onCancel={() => setXoa(false)}
          onConfirm={async () => {
            const r = await ghi(() => bangGiaApi.remove(b.id));
            if (!r.ok) return r.error.message;
            datChipCho("xoa");
            navigate("/admin-v2/bang-gia");
            return null;
          }}
        />
      )}
      {sua && <BangGiaForm sua={b} onClose={() => setSua(false)} onSaved={() => { setSua(false); reload(); bao("luu"); }} />}
    </>
  );
}
