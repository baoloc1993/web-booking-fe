import { useEffect, useMemo, useRef, useState } from "react";
import {
  bookingApi, cauHinhApi, daiLyApi, tourApi, tuyenApi, V2AuthError, V2Error,
  type Booking, type CauHinh, type DaiLy, type LocBooking, type ThongKeBooking, type TourDong, type Tuyen,
} from "../../services/adminV2Api";
import {
  cuonToiLoi, EmptyBox, Field, Modal, ModalActions, NgayInput, PageHead, PhanTrang, Skeleton, CrumbList, TypeChip,
  useBanMoi, useChanRoi, useChipKetQua, useDangNhapLai, useGhi, useTrang, useXungDot,
} from "./cmsUi";
import {
  bookingRong, bookingTu, ckMacDinh, demLoai, diemCuaTuyen, kenhNhan, khachMoi, kiemBooking, KENH, LOAI_GIA, phiHuyDuKien, soNgayToi,
  thuCuaNgay, tongThanhToan, ttBooking, ttThanhToan, TT_BOOKING, TT_THANH_TOAN, type BookingForm,
} from "./bookingLogic";
import { taoKhoaUuid } from "./khoaUuid";
import { soTien, tien } from "./khoLogic";
import { ngayHienThi } from "./khoLogic";

// S31 — Danh sách Booking (vòng 24, AC-111): 4 thẻ thống kê + tìm + Bộ lọc 8 ô (lọc ở server) + bảng 8 cột.
const LOC_RONG: LocBooking = {};
const NHAN_THU: Record<string, string> = { t2: "T2", t3: "T3", t4: "T4", t5: "T5", t6: "T6", t7: "T7", cn: "CN" };

export default function BookingPage() {
  const dangNhapLai = useDangNhapLai();
  const { chip, bao } = useChipKetQua();
  const [loc, setLoc] = useState<LocBooking>(LOC_RONG);
  const [q, setQ] = useState("");
  const [moLoc, setMoLoc] = useState(false);
  const [lan, setLan] = useState(0);
  const [tai, setTai] = useState<{ kind: "loading" } | { kind: "error"; message: string } | { kind: "ready"; items: Booking[] }>({ kind: "loading" });
  const [tk, setTk] = useState<ThongKeBooking | null>(null);   // thống kê tính trên MỌI booking → chỉ tải lại sau khi lưu, không theo bộ lọc (giảm một nửa số request)
  const [daiLys, setDaiLys] = useState<DaiLy[]>([]);
  const [form, setForm] = useState<{ sua: Booking | null } | null>(null);

  useEffect(() => { daiLyApi.list().then(setDaiLys, () => undefined); }, []);

  useEffect(() => {
    let boQua = false;
    bookingApi.thongKe().then((x) => { if (!boQua) setTk(x); }, (e) => { if (e instanceof V2AuthError) dangNhapLai(); });
    return () => { boQua = true; };
  }, [lan, dangNhapLai]);

  useEffect(() => {
    let boQua = false;
    const h = setTimeout(() => {
      bookingApi.list({ ...loc, q }).then(
        (items) => { if (!boQua) setTai({ kind: "ready", items }); },
        (e) => { if (boQua) return; if (e instanceof V2AuthError) return dangNhapLai(); setTai({ kind: "error", message: e instanceof V2Error ? e.message : "Không tải được dữ liệu, vui lòng thử lại" }); },
      );
    }, q ? 250 : 0);   // gõ tìm: chờ 250ms rồi mới hỏi server
    return () => { boQua = true; clearTimeout(h); };
  }, [loc, q, lan, dangNhapLai]);

  const items = tai.kind === "ready" ? tai.items : [];
  const pg = useTrang(items, JSON.stringify(loc) + q);
  const dat = (k: keyof LocBooking, v: string) => setLoc((l) => ({ ...l, [k]: v || undefined }));
  const dangLoc = Object.values(loc).some(Boolean) || q !== "";
  const themMoi = () => setForm({ sua: null });
  const sel = (k: keyof LocBooking, nhan: string, ds: { v: string; nhan: string }[]) => (
    <select aria-label={nhan} value={loc[k] ?? ""} onChange={(e) => dat(k, e.target.value)}>
      <option value="">{nhan}</option>{ds.map((o) => <option key={o.v} value={o.v}>{o.nhan}</option>)}
    </select>
  );

  return (
    <>
      <CrumbList muc="Booking" />
      <PageHead
        chip={chip}
        title="Quản lý Booking"
        sub={tk ? `${tk.tong} booking · Tổng giá trị ${tien(tk.tongGiaTri)} (không tính booking đã huỷ)` : "Booking đại lý và khách tự đặt"}
        action={<button type="button" className="admin-btn-primary" onClick={themMoi}>+ Tạo booking</button>}
      />
      {tk && (
        <div className="cms-stats">
          <div className="cms-stat"><span>Tổng booking</span><b>{tk.tong}</b><small>{tk.khachTuDat} khách tự đặt</small></div>
          <div className="cms-stat tone-blue"><span>Chờ xử lý</span><b>{tk.choXuLy}</b><small>Giữ chỗ &amp; chờ thanh toán</small></div>
          <div className="cms-stat tone-success"><span>Đã thanh toán</span><b>{tk.daThanhToan}</b><small>Booking thanh toán đủ</small></div>
          <div className="cms-stat tone-danger"><span>Nợ quá hạn</span><b>{tien(tk.noQuaHan)}</b><small>{tk.soQuaHan} booking cần xử lý</small></div>
        </div>
      )}
      {tai.kind === "loading" && !tk && <Skeleton />}
      {/* Vòng 30 (dogfood edge): API hỏng/mất mạng thì cả danh sách lẫn thống kê đều lỗi → khối bên dưới không vẽ, trang từng trắng trơn */}
      {tai.kind === "error" && !tk && <EmptyBox text={tai.message} loi actionLabel="Thử lại" onAction={() => setLan((x) => x + 1)} />}
      {(tai.kind === "ready" || tk) && (
        <>
          <div className="cms-filters">
            <input type="search" aria-label="Tìm booking" placeholder="Tìm mã booking, khách, Tour hoặc Tuyến..." value={q} onChange={(e) => setQ(e.target.value)} />
            <button type="button" className="admin-btn-ghost" aria-expanded={moLoc} onClick={() => setMoLoc(!moLoc)}>Bộ lọc ⌄</button>
            <span className="cms-hint cms-ketqua" role="status">{tai.kind === "ready" ? `${items.length} kết quả` : ""}</span>
          </div>
          {moLoc && (
            <div className="cms-filters">
              {sel("nguon", "Tất cả nguồn đặt", [{ v: "dai_ly", nhan: "Đại lý" }, { v: "khach_tu_dat", nhan: "Khách tự đặt" }])}
              {sel("hinhThuc", "Tất cả hình thức", [{ v: "tour", nhan: "Theo lịch trình Tour" }, { v: "doan", nhan: "Tự chọn điểm đón–trả" }])}
              {sel("daiLyId", "Tất cả đại lý", daiLys.map((d) => ({ v: d.id, nhan: d.ten })))}
              {sel("kenh", "Tất cả kênh đặt", KENH)}
              {sel("trangThai", "Trạng thái booking", TT_BOOKING)}
              {sel("trangThaiTt", "Trạng thái thanh toán", TT_THANH_TOAN)}
              <label className="cms-loc-ngay"><span>Từ ngày</span><input type="date" value={loc.tuNgay ?? ""} onChange={(e) => dat("tuNgay", e.target.value)} /></label>
              <label className="cms-loc-ngay"><span>Đến ngày</span><input type="date" value={loc.denNgay ?? ""} onChange={(e) => dat("denNgay", e.target.value)} /></label>
              {loc.tuNgay && loc.denNgay && loc.tuNgay > loc.denNgay && <span className="err-msg" role="alert">Khoảng ngày ngược: "Từ ngày" đang sau "Đến ngày".</span>}
            </div>
          )}
          {tai.kind === "error" ? (
            <EmptyBox text={tai.message} loi actionLabel="Thử lại" onAction={() => setLan((x) => x + 1)} />
          ) : tai.kind === "loading" ? <Skeleton /> : items.length === 0 ? (
            dangLoc
              ? <EmptyBox text="Không có booking nào khớp bộ lọc." actionLabel="Bỏ lọc" onAction={() => { setLoc(LOC_RONG); setQ(""); }} />
              : <EmptyBox text="Chưa có booking nào — tạo booking cho đại lý hoặc khách gọi tổng đài." actionLabel="+ Tạo booking" onAction={themMoi} />
          ) : (
            <>
              <div className="cms-table-wrap">
                <table className="admin-table cms-bk">
                  <thead><tr><th className="cms-col-ten">Mã booking / đặt chỗ</th><th>Nguồn / hình thức</th><th>Hành trình</th><th>Đại lý</th><th>Khách đại diện</th><th className="cms-num">Tổng tiền</th><th>Thanh toán</th><th>Booking</th><th className="cms-col-tt"><span className="cms-sr">Thao tác</span></th></tr></thead>
                  <tbody>
                    {pg.items.map((b) => {
                      const t = ttThanhToan(b.trangThaiTt), s = ttBooking(b.trangThai);
                      return (
                        <tr key={b.id}>
                          <td className="cms-col-ten"><span className="cms-ma">{b.ma}</span></td>
                          <td>{b.nguon === "dai_ly" ? "Đại lý" : "Khách tự đặt"}<br /><span className="cms-hint">{b.hinhThuc === "tour" ? "Theo lịch trình Tour" : "Tự chọn điểm đón–trả"} · {kenhNhan(b.kenh)}</span></td>
                          <td>
                            <span className="cms-cat" title={(b.hinhThuc === "tour" ? b.tour?.ten : b.tuyen?.ten) ?? ""}>{b.hinhThuc === "tour" ? b.tour?.ten : b.tuyen?.ten}</span>
                            {b.canhBaoKhoiHanh && <> <span className="cms-badge warn" title="Chưa đủ số khách tối thiểu">⚠ Chưa đủ khách</span></>}
                            <br /><span className="cms-hint">{b.hinhThuc === "doan" && <>{b.diemLen?.ten} → {b.diemXuong?.ten} · </>}{ngayHienThi(b.ngayKhoiHanh ?? b.ngayDi ?? "")}</span>
                          </td>
                          <td>{b.daiLy ? <span className="cms-cat" title={b.daiLy.ten}>{b.daiLy.ten}</span> : "Bán trực tiếp"}</td>
                          <td><span className="cms-cat" title={b.nguoiDatTen}>{b.nguoiDatTen}</span><span className="cms-hint">{b.soKhach} khách</span></td>
                          <td className="cms-num">{tien(b.tongThanhToan)}</td>
                          <td><TypeChip sac={b.quaHan && b.trangThaiTt !== "qua_han" ? "danger" : t.sac}>{b.quaHan && b.trangThaiTt !== "qua_han" ? "Quá hạn" : t.nhan}</TypeChip></td>
                          <td><TypeChip sac={s.sac}>{s.nhan}</TypeChip></td>
                          <td className="cms-col-tt"><button type="button" className="admin-btn-ghost admin-btn-edit" onClick={() => setForm({ sua: b })}>Sửa</button></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <PhanTrang pg={pg} />
            </>
          )}
        </>
      )}
      {form && <BookingFormModal sua={form.sua} onClose={() => setForm(null)} onSaved={() => { setForm(null); setLan((x) => x + 1); bao("luu"); }} />}
    </>
  );
}

// S32 — Form Tạo / Sửa booking. Nền (đại lý, tour, tuyến, cấu hình) nạp một lần; tổng tiền hiện cho nhân viên là DỰ TÍNH,
// server tính lại và trả số cuối.
type Nen = { daiLys: DaiLy[]; tours: TourDong[]; tuyens: Tuyen[]; ch: CauHinh };

function BookingFormModal(props: { sua: Booking | null; onClose: () => void; onSaved: () => void }) {
  const { ban, lan, taiBanMoi } = useBanMoi(props.sua, bookingApi.get);
  return <BookingFormInner key={lan} {...props} sua={ban} onTaiBanMoi={taiBanMoi} />;
}

function BookingFormInner({ sua, onClose, onSaved, onTaiBanMoi }: { sua: Booking | null; onClose: () => void; onSaved: () => void; onTaiBanMoi: () => Promise<string | null> }) {
  const ghi = useGhi();
  const dangNhapLai = useDangNhapLai();
  const guiRef = useRef(false);
  const khoaRef = useRef<string>(taoKhoaUuid());   // gửi hai lần cùng khoá → server trả lại booking cũ
  const [nen, setNen] = useState<{ kind: "loading" } | { kind: "error"; message: string } | { kind: "ready"; nen: Nen }>({ kind: "loading" });
  const [lanNen, setLanNen] = useState(0);
  const [f, setF] = useState<BookingForm>(() => (sua ? bookingTu(sua) : bookingRong()));
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loi, setLoi] = useState<Record<string, string>>({});
  const [loiChung, setLoiChung] = useState<string | null>(null);
  const [cho, setCho] = useState<{ conTrong: number; soGhe: number; changDiQua: string[] } | null>(null);
  const [loiCho, setLoiCho] = useState<string | null>(null);
  const [goiY, setGoiY] = useState<string | null>(null);
  const [gocTay, setGocTay] = useState(!!sua);   // Sửa: giữ số đã lưu; Tạo mới: tự gợi ý từ bảng giá cho tới khi người dùng gõ tay
  const { roi: huy, hop } = useChanRoi({ dirty, dangGuiRef: guiRef, onBo: onClose });
  const xd = useXungDot(onTaiBanMoi);
  const tuDonWeb = !!sua?.maDonHang;

  useEffect(() => {
    let boQua = false;
    setNen({ kind: "loading" });
    Promise.all([daiLyApi.list(), tourApi.list(), tuyenApi.list(), cauHinhApi.get()]).then(
      ([daiLys, tours, tuyens, c]) => { if (!boQua) setNen({ kind: "ready", nen: { daiLys, tours, tuyens, ch: c.cauHinh } }); },
      (e) => { if (boQua) return; if (e instanceof V2AuthError) return dangNhapLai(); setNen({ kind: "error", message: e instanceof V2Error ? e.message : "Không tải được dữ liệu, vui lòng thử lại" }); },
    );
    return () => { boQua = true; };
  }, [lanNen, dangNhapLai]);

  const doi = (fn: (x: BookingForm) => BookingForm, ...xoaLoi: string[]) => {
    setF(fn); setDirty(true);
    setLoi((l) => { const n = { ...l }; xoaLoi.forEach((k) => delete n[k]); return n; });
  };
  const set = <K extends keyof BookingForm>(k: K, v: BookingForm[K]) => doi((x) => ({ ...x, [k]: v }), k as string);

  const n = nen.kind === "ready" ? nen.nen : null;
  const daiLy = n?.daiLys.find((d) => d.id === f.daiLyId) ?? null;
  const tuyen = n?.tuyens.find((t) => t.id === f.tuyenId) ?? null;
  const diem = useMemo(() => (tuyen ? diemCuaTuyen(tuyen) : []), [tuyen]);
  const iLen = diem.findIndex((d) => d.id === f.diemLenId);
  const xuongDuoc = iLen >= 0 ? diem.filter((d) => d.i > diem[iLen].i) : [];
  const nots = tuyen?.nots.filter((x) => x.trangThai === "hoat_dong" || x.id === sua?.not?.id) ?? [];
  const notChon = tuyen?.nots.find((x) => x.id === f.notId) ?? null;
  const ngaySaiThu = !!(notChon && f.ngayDi && /^\d{4}-\d{2}-\d{2}$/.test(f.ngayDi) && !notChon.cacThu.includes(thuCuaNgay(f.ngayDi) as never));
  const laDaiLy = f.nguon === "dai_ly";

  // Chiết khấu: chọn đại lý → tự điền mức mặc định (ô trống = mức mặc định); khách tự đặt luôn 0
  const ckMd = n && daiLy ? ckMacDinh(n.ch, daiLy) : null;
  const ckHieuLuc = !laDaiLy ? 0 : f.chietKhau.trim() ? Number(f.chietKhau.replace(",", ".")) : ckMd ?? 0;
  const goc = soTien(f.tongGoc), phu = soTien(f.phuThu);
  const duTinh = n && goc !== null && !Number.isNaN(goc) && Number.isFinite(ckHieuLuc)
    ? tongThanhToan(goc, phu !== null && !Number.isNaN(phu) ? phu : 0, ckHieuLuc, n.ch.chietKhau.phamVi) : null;
  const doiCk = laDaiLy && ckMd !== null && f.chietKhau.trim() !== "" && Number(f.chietKhau) !== ckMd;
  const canLyDo = !!n && n.ch.vanHanh.lyDoDoiCk && doiCk;
  const ngayChay = f.hinhThuc === "tour" ? f.ngayKhoiHanh : f.ngayDi;
  const conNgay = /^\d{4}-\d{2}-\d{2}$/.test(ngayChay) ? soNgayToi(ngayChay) : null;
  const phiHuy = n && f.trangThai === "da_huy" && conNgay !== null ? phiHuyDuKien(n.ch, conNgay, duTinh ?? 0) : null;
  const dem = demLoai(f.khach);

  // Ghế trống của đoạn: hỏi server mỗi khi đủ tuyến + nốt + ngày + 2 điểm
  useEffect(() => {
    setCho(null); setLoiCho(null);
    if (f.hinhThuc !== "doan" || !f.tuyenId || !f.notId || !/^\d{4}-\d{2}-\d{2}$/.test(f.ngayDi) || !f.diemLenId || !f.diemXuongId) return;
    let boQua = false;
    bookingApi.choTrong({ tuyenId: f.tuyenId, notId: f.notId, ngayDi: f.ngayDi, diemLenId: f.diemLenId, diemXuongId: f.diemXuongId, boQuaBookingId: sua?.id }).then(
      (r) => { if (!boQua) setCho(r); }, (e) => { if (!boQua) setLoiCho(e instanceof V2Error ? e.message : "Không tải được số ghế"); });
    return () => { boQua = true; };
  }, [f.hinhThuc, f.tuyenId, f.notId, f.ngayDi, f.diemLenId, f.diemXuongId, sua?.id]);

  async function layGoiY() {
    setGoiY(null);
    try {
      const r = await bookingApi.goiYGia({ hinhThuc: f.hinhThuc, tourId: f.tourId || null, tuyenId: f.tuyenId || null, diemLenId: f.diemLenId || null, diemXuongId: f.diemXuongId || null, ...dem });
      doi((x) => ({ ...x, tongGoc: String(r.tongGoc) }), "tongGoc");
      setGoiY(`Đã điền ${tien(r.tongGoc)} từ bảng giá cho ${dem.nl} người lớn, ${dem.te} trẻ em, ${dem.eb} em bé — sửa tay được.`);
    } catch (e) { setGoiY(e instanceof V2Error ? e.message : "Không lấy được giá gợi ý"); }
  }

  // Tạo mới: đủ Tour (hoặc tuyến + 2 điểm) thì tự điền tổng tiền gốc, đổi số khách thì tính lại — cho tới khi người dùng gõ tay
  const duGoiY = f.hinhThuc === "tour" ? !!f.tourId : !!(f.tuyenId && f.diemLenId && f.diemXuongId);
  useEffect(() => {
    if (gocTay || sua || !duGoiY || nen.kind !== "ready") return;
    let boQua = false;
    bookingApi.goiYGia({ hinhThuc: f.hinhThuc, tourId: f.tourId || null, tuyenId: f.tuyenId || null, diemLenId: f.diemLenId || null, diemXuongId: f.diemXuongId || null, nl: dem.nl, te: dem.te, eb: dem.eb }).then(
      (r) => { if (boQua) return; setF((x) => ({ ...x, tongGoc: String(r.tongGoc) })); setGoiY(`Tự điền ${tien(r.tongGoc)} từ bảng giá cho ${dem.nl} người lớn, ${dem.te} trẻ em, ${dem.eb} em bé — gõ tay để sửa.`); },
      () => undefined);
    return () => { boQua = true; };
  }, [gocTay, sua, duGoiY, nen.kind, f.hinhThuc, f.tourId, f.tuyenId, f.diemLenId, f.diemXuongId, dem.nl, dem.te, dem.eb]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (guiRef.current || busy || !n) return;
    setLoiChung(null);
    // "Khách 1 · Đại diện" và "người đặt" thường là một người: ô nào còn trống thì lấy từ ô kia (một lần nhập)
    const d0 = f.khach[0];
    const f2: BookingForm = d0 ? { ...f,
      nguoiDatTen: f.nguoiDatTen.trim() || d0.hoTen, nguoiDatSdt: f.nguoiDatSdt.trim() || d0.soDienThoai,
      khach: [{ ...d0, hoTen: d0.hoTen.trim() || f.nguoiDatTen, soDienThoai: d0.soDienThoai.trim() || f.nguoiDatSdt }, ...f.khach.slice(1)] } : f;
    if (f2 !== f) setF(f2);
    const kt = kiemBooking(f2);
    if (kt.loi) { setLoi(kt.loi); cuonToiLoi(); return; }
    xd.xoa();
    guiRef.current = true; setBusy(true); setLoi({});
    const req = { ...kt.req, khoaChongTrung: sua ? undefined : khoaRef.current };
    const r = await ghi(() => (sua ? bookingApi.update(sua.id, req, sua.version) : bookingApi.create(req)));
    guiRef.current = false; setBusy(false);
    if (r.ok) return onSaved();
    if (xd.xuLy(r.error)) return;
    if (r.error.field) setLoi({ [r.error.field]: r.error.message }); else setLoiChung(r.error.message);
    cuonToiLoi();
  }

  const chon = (truong: "nguon" | "hinhThuc", v: string, tieuDe: string, phu: string, khoa?: boolean) => (
    <button type="button" className="cms-choice" aria-pressed={f[truong] === v} disabled={khoa}
      onClick={() => doi((x) => ({ ...x, [truong]: v } as BookingForm), truong)}>
      <b>{tieuDe}</b><span>{phu}</span>
    </button>
  );

  return (
    <>
      <Modal title={sua ? `Sửa booking ${sua.ma}` : "Tạo booking mới"} onClose={huy} busy={busy}>
        {nen.kind === "loading" && <Skeleton />}
        {nen.kind === "error" && <EmptyBox text={nen.message} loi actionLabel="Thử lại" onAction={() => setLanNen((x) => x + 1)} />}
        {n && (
          <form onSubmit={submit} noValidate>
            {loiChung && <div className="admin-error-banner" role="alert">{loiChung}</div>}
            {xd.hop}
            {tuDonWeb && <p className="cms-hint">Booking này sinh từ đơn {sua!.maDonHang} đặt trên web (kênh {kenhNhan(sua!.kenh)}). Nguồn, kênh và hình thức không đổi được; sửa ở đây không đổi đơn hàng v1.</p>}

            <h4 className="cms-section-title">Nguồn đặt</h4>
            <div className="cms-choices" role="group" aria-label="Nguồn đặt">
              {chon("nguon", "dai_ly", "Đại lý", "Áp dụng chiết khấu & chính sách B2B", tuDonWeb)}
              {chon("nguon", "khach_tu_dat", "Khách tự đặt trên cổng", "Bán trực tiếp, không chiết khấu đại lý", tuDonWeb)}
            </div>
            {laDaiLy && (
              <div className="cms-form-grid">
                <Field label="Đại lý" htmlFor="bk-dl" error={loi.daiLyId} batBuoc>
                  <select id="bk-dl" value={f.daiLyId} onChange={(e) => { set("daiLyId", e.target.value); doi((x) => ({ ...x, chietKhau: "" }), "chietKhau"); }}>
                    <option value="">Chọn đại lý</option>
                    {n.daiLys.filter((d) => d.trangThai === "hoat_dong" || d.id === sua?.daiLy?.id).map((d) => <option key={d.id} value={d.id}>{d.ten} · {d.tyLeChietKhau}%</option>)}
                  </select>
                </Field>
                <Field label="Kênh đặt" htmlFor="bk-kenh" error={loi.kenh} batBuoc>
                  <select id="bk-kenh" value={f.kenh} disabled={tuDonWeb} onChange={(e) => set("kenh", e.target.value as BookingForm["kenh"])}>
                    {KENH.filter((k) => k.v !== "cong_khach_hang").map((k) => <option key={k.v} value={k.v}>{k.nhan}</option>)}
                  </select>
                </Field>
              </div>
            )}

            <h4 className="cms-section-title">Hình thức đặt</h4>
            <div className="cms-choices" role="group" aria-label="Hình thức đặt">
              {chon("hinhThuc", "tour", "Theo lịch trình Tour", "Chọn Tour và ngày khởi hành", tuDonWeb)}
              {chon("hinhThuc", "doan", "Tự chọn điểm đón–trả", "Chọn một đoạn trên Tuyến & Nốt", tuDonWeb)}
            </div>
            {f.hinhThuc === "tour" ? (
              <div className="cms-form-grid">
                <Field label="Tour" htmlFor="bk-tour" error={loi.tourId} batBuoc>
                  <select id="bk-tour" value={f.tourId} onChange={(e) => set("tourId", e.target.value)}>
                    <option value="">Chọn Tour</option>
                    {n.tours.filter((t) => t.trangThai === "da_xuat_ban" || t.id === sua?.tour?.id).map((t) => <option key={t.id} value={t.id}>{t.ten}</option>)}
                  </select>
                </Field>
                <Field label="Ngày khởi hành" htmlFor="bk-ngay" error={loi.ngayKhoiHanh} batBuoc>
                  <NgayInput id="bk-ngay" value={f.ngayKhoiHanh} onChange={(v) => set("ngayKhoiHanh", v)} />
                </Field>
              </div>
            ) : (
              <>
                <div className="cms-form-grid">
                  <Field label="Tuyến" htmlFor="bk-tuyen" error={loi.tuyenId} batBuoc>
                    <select id="bk-tuyen" value={f.tuyenId} onChange={(e) => doi((x) => ({ ...x, tuyenId: e.target.value, notId: "", diemLenId: "", diemXuongId: "" }), "tuyenId", "notId", "diemLenId", "diemXuongId")}>
                      <option value="">Chọn tuyến</option>
                      {n.tuyens.filter((t) => t.trangThai === "hoat_dong" || t.id === sua?.tuyen?.id).map((t) => <option key={t.id} value={t.id}>{t.ten}</option>)}
                    </select>
                  </Field>
                  <Field label="Nốt" htmlFor="bk-not" error={loi.notId} hint="Nốt = một chuyến chạy của tuyến (giờ xuất phát + các thứ trong tuần). T2 = Thứ hai … CN = Chủ nhật." batBuoc>
                    <select id="bk-not" value={f.notId} disabled={!tuyen} onChange={(e) => set("notId", e.target.value)}>
                      <option value="">Chọn Nốt</option>
                      {nots.map((x) => <option key={x.id} value={x.id}>{x.ten} · {x.gioXuatPhat} · {x.cacThu.map((t) => NHAN_THU[t]).join(", ")}</option>)}
                    </select>
                  </Field>
                  <Field label="Ngày đi" htmlFor="bk-ngaydi" error={loi.ngayDi ?? (ngaySaiThu ? `Ngày đi không trùng lịch chạy của Nốt (${notChon!.cacThu.map((t) => NHAN_THU[t]).join(", ")})` : undefined)} hint="Chọn ngày trùng lịch chạy của Nốt" batBuoc>
                    <NgayInput id="bk-ngaydi" value={f.ngayDi} onChange={(v) => set("ngayDi", v)} />
                  </Field>
                  <span />
                  <Field label="Điểm lên" htmlFor="bk-len" error={loi.diemLenId} batBuoc>
                    <select id="bk-len" value={f.diemLenId} disabled={!tuyen} onChange={(e) => doi((x) => ({ ...x, diemLenId: e.target.value, diemXuongId: "" }), "diemLenId", "diemXuongId")}>
                      <option value="">Chọn điểm lên</option>
                      {diem.slice(0, -1).map((d) => <option key={d.i} value={d.id}>{d.ten}</option>)}
                    </select>
                  </Field>
                  <Field label="Điểm xuống" htmlFor="bk-xuong" error={loi.diemXuongId} hint={iLen < 0 ? "Chọn điểm lên trước — điểm xuống phải nằm sau điểm lên trên tuyến." : undefined} batBuoc>
                    <select id="bk-xuong" value={f.diemXuongId} disabled={iLen < 0} onChange={(e) => set("diemXuongId", e.target.value)}>
                      <option value="">Chọn điểm xuống</option>
                      {xuongDuoc.map((d) => <option key={d.i} value={d.id}>{d.ten}</option>)}
                    </select>
                  </Field>
                </div>
                <div role="status" className="cms-hint">
                  {loiCho && <span className="err-msg">{loiCho}</span>}
                  {cho && <>
                    <p><b>Số ghế còn trống:</b> {cho.conTrong} / {cho.soGhe}{dem.nl + dem.te > cho.conTrong ? " — không đủ cho số khách đang nhập" : ""}</p>
                    <p>Các Chặng đi qua: {cho.changDiQua.join(" · ")}</p>
                  </>}
                </div>
              </>
            )}

            <h4 className="cms-section-title">Danh sách khách</h4>
            {loi.khach && <span className="err-msg" role="alert">{loi.khach}</span>}
            {f.khach.map((k, i) => (
              <fieldset key={k.k} className="cms-card" aria-label={`Khách ${i + 1}`}>
                <div className="cms-title-row">
                  <h5 className="cms-card-title">Khách {i + 1}{i === 0 ? " · Đại diện" : ""}</h5>
                  {f.khach.length > 1 && <button type="button" className="admin-btn-ghost admin-btn-danger" onClick={() => doi((x) => ({ ...x, khach: x.khach.filter((y) => y.k !== k.k) }))}>Xoá</button>}
                </div>
                <div className="cms-form-grid">
                  <Field label="Họ tên" htmlFor={`bk-k${k.k}-ten`} error={loi[`khach[${i}].hoTen`]} batBuoc><input id={`bk-k${k.k}-ten`} value={k.hoTen} maxLength={200} onChange={(e) => doi((x) => ({ ...x, khach: x.khach.map((y) => y.k === k.k ? { ...y, hoTen: e.target.value } : y) }), `khach[${i}].hoTen`)} /></Field>
                  <Field label="Ngày sinh" htmlFor={`bk-k${k.k}-ns`} error={loi[`khach[${i}].ngaySinh`]}><NgayInput id={`bk-k${k.k}-ns`} value={k.ngaySinh} onChange={(v) => doi((x) => ({ ...x, khach: x.khach.map((y) => y.k === k.k ? { ...y, ngaySinh: v } : y) }), `khach[${i}].ngaySinh`)} /></Field>
                  <Field label="Giới tính" htmlFor={`bk-k${k.k}-gt`}>
                    <select id={`bk-k${k.k}-gt`} value={k.gioiTinh} onChange={(e) => doi((x) => ({ ...x, khach: x.khach.map((y) => y.k === k.k ? { ...y, gioiTinh: e.target.value as typeof k.gioiTinh } : y) }))}>
                      <option value="nam">Nam</option><option value="nu">Nữ</option><option value="khac">Khác</option>
                    </select>
                  </Field>
                  <Field label="Loại giá" htmlFor={`bk-k${k.k}-lg`}>
                    <select id={`bk-k${k.k}-lg`} value={k.loaiGia} onChange={(e) => doi((x) => ({ ...x, khach: x.khach.map((y) => y.k === k.k ? { ...y, loaiGia: e.target.value as typeof k.loaiGia } : y) }))}>
                      {LOAI_GIA.map((o) => <option key={o.v} value={o.v}>{o.nhan}</option>)}
                    </select>
                  </Field>
                  <Field label="Số điện thoại" htmlFor={`bk-k${k.k}-sdt`} error={loi[`khach[${i}].soDienThoai`]} batBuoc={i === 0}><input id={`bk-k${k.k}-sdt`} value={k.soDienThoai} maxLength={30} onChange={(e) => doi((x) => ({ ...x, khach: x.khach.map((y) => y.k === k.k ? { ...y, soDienThoai: e.target.value } : y) }), `khach[${i}].soDienThoai`)} /></Field>
                  <Field label="Số hộ chiếu" htmlFor={`bk-k${k.k}-hc`}><input id={`bk-k${k.k}-hc`} value={k.hoChieu} maxLength={50} onChange={(e) => doi((x) => ({ ...x, khach: x.khach.map((y) => y.k === k.k ? { ...y, hoChieu: e.target.value } : y) }))} /></Field>
                  <Field label="Yêu cầu đặc biệt" htmlFor={`bk-k${k.k}-yc`} rong><input id={`bk-k${k.k}-yc`} value={k.yeuCau} maxLength={500} onChange={(e) => doi((x) => ({ ...x, khach: x.khach.map((y) => y.k === k.k ? { ...y, yeuCau: e.target.value } : y) }))} /></Field>
                </div>
              </fieldset>
            ))}
            {f.khach.length < 100 && <button type="button" className="admin-btn-ghost" onClick={() => doi((x) => ({ ...x, khach: [...x.khach, khachMoi()] }))}>+ Thêm khách</button>}

            <h4 className="cms-section-title">Khách hàng đại diện / người đặt</h4>
            <div className="cms-form-grid">
              <Field label="Họ tên" htmlFor="bk-dat-ten" error={loi.nguoiDatTen} batBuoc><input id="bk-dat-ten" value={f.nguoiDatTen} maxLength={200} onChange={(e) => set("nguoiDatTen", e.target.value)} /></Field>
              <Field label="Số điện thoại" htmlFor="bk-dat-sdt" error={loi.nguoiDatSdt} batBuoc><input id="bk-dat-sdt" value={f.nguoiDatSdt} maxLength={30} onChange={(e) => set("nguoiDatSdt", e.target.value)} /></Field>
              <Field label="Email" htmlFor="bk-dat-email" error={loi.nguoiDatEmail} rong><input id="bk-dat-email" type="email" value={f.nguoiDatEmail} maxLength={200} onChange={(e) => set("nguoiDatEmail", e.target.value)} /></Field>
            </div>

            <h4 className="cms-section-title">Giá trị đơn hàng</h4>
            <div className="cms-form-grid">
              <Field label="Tổng tiền gốc (VNĐ)" htmlFor="bk-goc" error={loi.tongGoc}
                hint={goiY ?? (goc !== null && !Number.isNaN(goc) ? (goc > 0 ? `= ${tien(goc)}` : "Đang là 0 — chọn Tour (hoặc đoạn tuyến) để tự gợi ý từ bảng giá, hoặc nhập tay.") : undefined)}>
                <input id="bk-goc" inputMode="numeric" value={f.tongGoc} onFocus={(e) => e.target.select()} onChange={(e) => { setGocTay(true); setGoiY(null); set("tongGoc", e.target.value); }} />
                <button type="button" className="admin-btn-ghost" disabled={!duGoiY} onClick={() => { setGocTay(false); void layGoiY(); }}>Tính lại từ bảng giá</button>
              </Field>
              <Field label="Phụ thu (VNĐ)" htmlFor="bk-phu" error={loi.phuThu}><input id="bk-phu" inputMode="numeric" value={f.phuThu} onFocus={(e) => e.target.select()} onChange={(e) => set("phuThu", e.target.value)} /></Field>
              <Field label="Chiết khấu (%)" htmlFor="bk-ck" error={loi.chietKhau} hint={laDaiLy ? (ckMd !== null ? `Mặc định ${ckMd}% theo đại lý` : "Chọn đại lý để có mức mặc định") : "Khách tự đặt không chiết khấu"}>
                <input id="bk-ck" inputMode="decimal" value={laDaiLy ? f.chietKhau : "0"} disabled={!laDaiLy} placeholder={ckMd !== null ? String(ckMd) : ""} onChange={(e) => set("chietKhau", e.target.value)} />
              </Field>
              <Field label="Mã khuyến mại" htmlFor="bk-km" error={loi.maKhuyenMai} hint="Chỉ ghi nhận — chưa tự trừ tiền"><input id="bk-km" value={f.maKhuyenMai} maxLength={50} onChange={(e) => set("maKhuyenMai", e.target.value)} /></Field>
              {canLyDo && <Field label="Lý do đổi chiết khấu" htmlFor="bk-lydo" error={loi.lyDoDoiCk} batBuoc rong><input id="bk-lydo" value={f.lyDoDoiCk} maxLength={500} onChange={(e) => set("lyDoDoiCk", e.target.value)} /></Field>}
            </div>
            <div className="cms-stat" role="status"><span>Tổng phải thanh toán</span><b>{duTinh === null ? "—" : tien(duTinh)}</b><small>Dự tính — server tính lại khi lưu</small></div>

            <h4 className="cms-section-title">Thanh toán &amp; trạng thái</h4>
            <div className="cms-form-grid">
              <Field label="Hạn thanh toán" htmlFor="bk-han" error={loi.hanThanhToan} hint={n.ch.thanhToan.hanTruocKhoiHanh ? `Để trống: ${n.ch.thanhToan.hanTruocKhoiHanh} ngày trước khởi hành` : undefined}>
                <NgayInput id="bk-han" value={f.hanThanhToan} onChange={(v) => set("hanThanhToan", v)} />
              </Field>
              <Field label="Phương thức" htmlFor="bk-pt" error={loi.phuongThuc}>
                <select id="bk-pt" value={f.phuongThuc} onChange={(e) => set("phuongThuc", e.target.value as BookingForm["phuongThuc"])}>
                  <option value="">Chưa chọn</option><option value="chuyen_khoan">Chuyển khoản</option>{n.ch.thanhToan.phuongThuc === "ck_the" && <option value="the">Thẻ</option>}
                </select>
              </Field>
              <Field label="Trạng thái thanh toán" htmlFor="bk-ttt" error={loi.trangThaiTt}>
                <select id="bk-ttt" value={f.trangThaiTt} onChange={(e) => set("trangThaiTt", e.target.value as BookingForm["trangThaiTt"])}>{TT_THANH_TOAN.map((o) => <option key={o.v} value={o.v}>{o.nhan}</option>)}</select>
              </Field>
              <Field label="Trạng thái booking" htmlFor="bk-tt" error={loi.trangThai}
                hint={f.trangThai === "giu_cho" ? `Đang giữ chỗ: giữ tối đa ${n.ch.giuCho.soNgayToiDa} ngày, tối đa ${n.ch.giuCho.soKhachToiDa} khách, và chỉ cho giữ khi còn ít nhất ${n.ch.giuCho.truocKhoiHanhToiThieu} ngày trước khởi hành (Cấu hình Đại lý).` : f.trangThai !== "da_huy" && conNgay !== null && duTinh !== null ? `Nếu huỷ hôm nay (còn ${conNgay} ngày): phí huỷ ${phiHuyDuKien(n.ch, conNgay, duTinh).pt}% = ${tien(phiHuyDuKien(n.ch, conNgay, duTinh).tien)}.` : undefined}>
                <select id="bk-tt" value={f.trangThai} onChange={(e) => set("trangThai", e.target.value as BookingForm["trangThai"])}>{TT_BOOKING.filter((o) => o.v !== "cho_thanh_toan" || f.trangThai === "cho_thanh_toan").map((o) => <option key={o.v} value={o.v}>{o.nhan}</option>)}</select>
              </Field>
            </div>
            {phiHuy && <p className="cms-hint" role="status">Huỷ khi còn {conNgay} ngày → phí huỷ {phiHuy.pt}% = {tien(phiHuy.tien)} (biểu phí ở Cấu hình Đại lý). Chưa có quy trình hoàn tiền.</p>}
            <Field label="Ghi chú vận hành" htmlFor="bk-gc" error={loi.ghiChu} rong><textarea id="bk-gc" value={f.ghiChu} maxLength={2000} onChange={(e) => set("ghiChu", e.target.value)} /></Field>
            {sua?.nhatKy && <Field label="Nhật ký sửa giá trị (chỉ đọc)" htmlFor="bk-nk" rong><textarea id="bk-nk" readOnly value={sua.nhatKy} rows={4} /></Field>}
            <ModalActions onCancel={huy} busy={busy} submitLabel={sua ? "Lưu booking" : "Tạo booking"} />
          </form>
        )}
        {nen.kind !== "ready" && <div className="cms-modal-actions"><button type="button" className="admin-btn-ghost" onClick={huy}>Huỷ</button></div>}
      </Modal>
      {hop}
    </>
  );
}
