import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { tourApi, V2AuthError, V2Error, type Tour } from "../../services/adminV2Api";
import {
  BangThongTin, ConfirmDelete, CrumbDetail, CrumbList, datChipCho, EmptyBox, Skeleton, StatusChip, TheChiTiet, useChipKetQua, useDangNhapLai, useGhi,
} from "./cmsUi";
import { PriceBlock, vnd } from "./giaUi";
import { DongCoGia } from "./khoUi";
import { Chips, DaiNhacNoiDung, diemChip, KhoiChangDoc, MucNoiDungDoc } from "./tourUi";
import { ChamMau } from "./tuyenUi";
import "./cms22-tuyen-tour.css";

// Ảnh của tour: URL chết → khung "Không tải được ảnh" (không chặn gì).
function AnhTour({ url, alt, className }: { url: string; alt: string; className?: string }) {
  const [hong, setHong] = useState(false);
  if (hong) return <div className="cms-up-thumb"><span className="cms-up-hong">Không tải được ảnh</span></div>;
  return <img className={className} src={url} alt={alt} loading="lazy" onError={() => setHong(true)} />;
}

// S25 — Chi tiết Tour v2 (vòng 17, AC-73a/b/d): đọc lại trọn một tour trước khi bán (vòng sau).
// Vòng 22 (AC-98/AC-100/AC-101): "← Danh sách / <tên>" + chip · Sửa · Xoá ở góc phải; ảnh đã lưu hiện lại; thẻ nhãn–giá trị.
type State = { kind: "loading" } | { kind: "notfound" } | { kind: "error"; message: string } | { kind: "ready"; t: Tour };

export default function TourDetailPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const dangNhapLai = useDangNhapLai();
  const { chip } = useChipKetQua();
  const ghi = useGhi();
  const [xoa, setXoa] = useState(false);
  const [state, setState] = useState<State>({ kind: "loading" });
  const [n, setN] = useState(0);

  useEffect(() => {
    let huy = false;
    setState({ kind: "loading" });
    tourApi.get(id).then(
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

  if (state.kind === "loading") return <><CrumbList nhom="Vận hành" muc="Tour" /><Skeleton /></>;
  if (state.kind === "notfound") {
    return (
      <>
        <CrumbList nhom="Vận hành" muc="Tour" />
        <div className="cms-empty" role="status">
          <p>Không tìm thấy tour này</p>
          <Link to="/admin-v2/tour" className="admin-btn-primary" style={{ display: "inline-block", textDecoration: "none" }}>← Về danh sách tour</Link>
        </div>
      </>
    );
  }
  if (state.kind === "error") return <><CrumbList nhom="Vận hành" muc="Tour" /><EmptyBox text={state.message} loi actionLabel="Thử lại" onAction={reload} /></>;

  const t = state.t;
  const trong = <span className="cms-muted">—</span>;
  const dung = (x: { ten: string; trangThai: string } | null) => (x ? <>{x.ten}{x.trangThai === "ngung" && <span className="cms-muted"> (đã ngừng)</span>}</> : trong);
  const anhLon = t.anhBannerUrl || t.anhBiaUrl;
  return (
    <>
      <CrumbDetail
        backTo="/admin-v2/tour"
        ten={t.ten}
        phai={(
          <>
            {chip}
            <StatusChip value={t.trangThai} />
            <button type="button" className="admin-btn-ghost admin-btn-edit" onClick={() => navigate(`/admin-v2/tour/${t.id}/sua`)}>✏️ Sửa</button>
            <button type="button" className="admin-btn-ghost admin-btn-danger" onClick={() => setXoa(true)}>Xoá</button>
          </>
        )}
      />

      {anhLon && <AnhTour url={anhLon} alt={`Ảnh bìa ${t.ten}`} className="cms-cover-rong" />}

      <div className="cms-detail-cols">
        <TheChiTiet tieuDe="Thông tin tour">
          <BangThongTin dong={[
            { nhan: "Điểm xuất phát", gia: dung(t.diemXuatPhat) },
            { nhan: "Điểm tham gia", gia: t.diemThamGia ?? trong },
            { nhan: "Số ngày/đêm", gia: t.soNgay == null ? trong : `${t.soNgay} ngày ${t.soDem ?? 0} đêm` },
            { nhan: "Tần suất", gia: t.tanSuat ?? trong },
            { nhan: "Link Youtube", gia: t.linkYoutube ? <a className="cms-linkish" href={t.linkYoutube} target="_blank" rel="noopener noreferrer">{t.linkYoutube}</a> : trong },
            {
              nhan: "Giờ khởi hành",
              gia: (
                <>
                  {t.gioKhoiHanh.length === 0 ? <span className="cms-muted">Chưa có giờ nào</span> : <Chips items={t.gioKhoiHanh.map((g) => ({ key: g, nhan: g }))} />}
                  {t.cheDoGio === "moc_buoc" && t.buocNhayPhut != null && <span className="cms-hint"> Mốc {t.mocGioBatDau}, cách nhau {t.buocNhayPhut} phút</span>}
                </>
              ),
            },
            { nhan: "Mô tả", gia: <span style={{ whiteSpace: "pre-line" }}>{t.moTa ?? trong}</span> },
          ]} />
        </TheChiTiet>

        <div>
          <TheChiTiet tieuDe="Giá bán">
            {t.bangGia ? (
              <>
                <p className="cms-sub" style={{ margin: "0 0 var(--otm-space-sm)" }}>
                  Bảng giá: <strong>{t.bangGia.ten}</strong>{t.bangGia.trangThai === "ngung" && <span className="cms-muted"> (đã ngừng)</span>}
                </p>
                <PriceBlock giaNl={t.bangGia.giaNl} giaTe={t.bangGia.giaTe} giaEb={t.bangGia.giaEb} />
                <p className="cms-sub">Phụ thu phòng đơn: <strong>{vnd(t.phuThuPhongDon)}</strong></p>
              </>
            ) : <p className="cms-muted">Chưa chọn bảng giá.</p>}
            {t.tuyens.length > 0 && (
              <p className="cms-hint">
                Tổng giá tự cộng của các tuyến: Người lớn {vnd(t.tongNl)} · Trẻ em {vnd(t.tongTe)} · Em bé {vnd(t.tongEb)} — số tham khảo (giá vốn từ chặng), không bắt buộc khớp giá bán.
              </p>
            )}
          </TheChiTiet>

          <TheChiTiet tieuDe="Dịch vụ">
            <BangThongTin dong={[
              { nhan: "Loại dịch vụ", gia: dung(t.dichVu) },
              { nhan: "Loại xe", gia: dung(t.loaiXe) },
            ]} />
          </TheChiTiet>

          <TheChiTiet tieuDe={`Add-on dịch vụ (${t.addons.length})`}>
            {t.addons.length === 0 ? <p className="cms-muted cms-used-empty">Không có add-on nào</p> : (
              <ul className="cms-used-list">
                {t.addons.map((a) => (
                  <li key={a.dichVuId}>
                    <strong>{a.dichVuTen}</strong>
                    <span className="cms-muted">{a.bangGiaTen}{a.bangGiaTrangThai === "ngung" ? " (đã ngừng)" : ""} — Người lớn {vnd(a.giaNl)} · Trẻ em {vnd(a.giaTe)} · Em bé {vnd(a.giaEb)}</span>
                  </li>
                ))}
              </ul>
            )}
          </TheChiTiet>
        </div>
      </div>

      {(t.anhHanhTrinhUrl || t.anhBiaUrl || t.anhBannerUrl) && (
        <TheChiTiet tieuDe="Hình ảnh">
          <div className="cms-gallery-4">
            {t.anhHanhTrinhUrl && <AnhTour url={t.anhHanhTrinhUrl} alt="Ảnh hành trình" />}
            {t.anhBiaUrl && <AnhTour url={t.anhBiaUrl} alt="Ảnh bìa / Poster" />}
            {t.anhBannerUrl && <AnhTour url={t.anhBannerUrl} alt="Ảnh banner" />}
          </div>
        </TheChiTiet>
      )}

      <TheChiTiet tieuDe="Add-on lưu trú & ăn uống">
        <DongCoGia
          rong="Chưa có khách sạn / nhà hàng nào"
          rows={(t.addonLuuTru ?? []).map((a) => ({
            key: `${a.loai}-${a.id}`,
            ten: <>{a.ten}{a.trangThai === "ngung" && <span className="cms-muted"> (đã ngừng)</span>}</>,
            phu: a.loai === "khach_san" ? a.phongTen ?? "—" : a.mons.map((m) => m.ten).join(", ") || "—",
            gia: a.loai === "khach_san" ? `${vnd(a.giaDem ?? 0)}/đêm` : vnd(a.mons.reduce((s, m) => s + m.gia, 0)),
          }))}
        />
      </TheChiTiet>

      <TheChiTiet tieuDe={`Tuyến (${t.tuyens.length})`}>
        {t.tuyens.length === 0 ? <p className="cms-muted cms-used-empty">Chưa có tuyến nào</p> : (
          <ul className="cms-used-list">
            {t.tuyens.map((x) => (
              <li key={x.id}>
                <ChamMau mau={x.mau} />
                <Link className="cms-linkish" to={`/admin-v2/tuyen/${x.id}`}>{x.ten}</Link>
                <span className="cms-muted">{x.soChang} chặng{x.trangThai === "ngung" ? " · đã ngừng" : ""}</span>
              </li>
            ))}
          </ul>
        )}
      </TheChiTiet>

      <TheChiTiet tieuDe="Lịch trình">
        {t.changs.length === 0 ? <p className="cms-muted cms-used-empty">Chưa có chặng nào trong lịch trình</p> : t.changs.map((c) => (
          <KhoiChangDoc key={`${c.tuyenId}/${c.changId}`} mau={c.tuyenMau} thu={c.thu} ten={c.tenOverride ?? c.tenGoc}
            ngung={c.trangThaiChang === "ngung"} mocGios={c.mocGios} anhBiaUrl={c.anhBiaUrl} tuyenTen={c.tuyenTen} />
        ))}
      </TheChiTiet>

      <TheChiTiet tieuDe="Điểm du lịch">
        {t.diemDuLich.length === 0 ? <p className="cms-muted cms-used-empty">Chưa có điểm du lịch nào</p> : <Chips items={t.diemDuLich.map(diemChip)} />}
      </TheChiTiet>
      <TheChiTiet tieuDe="Điểm dừng">
        {t.diemDung.length === 0 ? <p className="cms-muted cms-used-empty">Chưa có điểm dừng nào</p> : <Chips items={t.diemDung.map(diemChip)} />}
      </TheChiTiet>

      <TheChiTiet tieuDe="Bảng giá nội dung">
        <DaiNhacNoiDung />
        {t.bangGiaNoiDung.length === 0 ? <p className="cms-muted cms-used-empty">Chưa có mục nào</p> : t.bangGiaNoiDung.map((n, i) => <MucNoiDungDoc key={i} {...n} />)}
      </TheChiTiet>

      {xoa && (
        <ConfirmDelete
          ten={t.ten}
          onCancel={() => setXoa(false)}
          onConfirm={async () => {
            const r = await ghi(() => tourApi.remove(t.id));
            if (!r.ok) return r.error.message;
            datChipCho("xoa");
            navigate("/admin-v2/tour");
            return null;
          }}
        />
      )}
    </>
  );
}
