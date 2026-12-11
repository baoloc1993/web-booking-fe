import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import dayjs from "dayjs";
import { fetchTourDetail, LoiTourApi, type TourDetail } from "../../services/tourApi";
import { taoDonHang, LoiDonHang, type DonHangRequest, type DonHangResponse, type PhuongThucThanhToan } from "../../services/donHangApi";
import { useTranslate } from "../../i18n/LanguageContext";
import { useCurrency } from "../../i18n/CurrencyContext";
import type { I18nKey } from "../../i18n/vi";
import "./thanh-toan.css";

// S8/S9 (vòng 6, context/PRD.md AC-24..AC-27). MỘT component, hai "bước" (chọn phương
// thức / xác nhận) toggle bằng state cục bộ — không tách route riêng cho S9 vì không có
// endpoint public đọc lại đơn theo mã (ngoài scope), nên tải lại trang sẽ mất trạng thái
// dù có tách route hay không; giữ đơn giản.

const PHUONG_THUC_KEY: Record<PhuongThucThanhToan, I18nKey> = {
  CHUYEN_KHOAN: "s8_pt_chuyenKhoan",
  VAN_PHONG: "s8_pt_vanPhong",
  THE_QUOC_TE: "s8_pt_theQuocTe",
  QR_MB: "s8_pt_qrMb",
};
const PHUONG_THUC_MA_LIST: PhuongThucThanhToan[] = ["CHUYEN_KHOAN", "VAN_PHONG", "THE_QUOC_TE", "QR_MB"];

// Hằng số tĩnh — không có màn CRUD riêng ở vòng này (context/DECISIONS.md 2026-08-27).
const NGAN_HANG_NHAN_TIEN = {
  ten: "Ngân hàng TMCP Quân Đội (MB Bank)",
  chiNhanh: "Nam Hà Nội",
  soTaiKhoan: "000000000",
  chuTaiKhoan: "CÔNG TY TNHH DEMOTRAVEL",
};
const VAN_PHONG_DEMOTRAVEL = [
  { ten: "DemoTravel Hà Nội", diaChi: "Tầng 5, số 1 Phố Demo, Hà Nội", dienThoai: "(+84) 900 000 001" },
  { ten: "DemoTravel Osaka, Nhật Bản", diaChi: "〒000-0000 Osaka (địa chỉ demo)", dienThoai: "070-0000-0006" },
  { ten: "DemoTravel Paris, Pháp", diaChi: "1 Rue Demo, 75000 Paris", dienThoai: "(+33) 100 000 007" },
];

const TEN_LOAI_THE: Record<string, I18nKey> = { VISA_MC_JCB_UNIONPAY: "s8_loaiThe_visaMcJcbUnionpay", AMEX: "s8_loaiThe_amex" };
const TEN_NOI_PHAT_HANH: Record<string, I18nKey> = { VIET_NAM: "s8_phatHanhVietNam", QUOC_TE: "s8_phatHanhQuocTe" };

function KhoiChiTietPhuongThuc({
  phuongThuc,
  maDon,
  loaiThe,
  noiPhatHanh,
  touched,
  readOnly,
  onLoaiTheChange,
  onNoiPhatHanhChange,
}: {
  phuongThuc: PhuongThucThanhToan;
  maDon?: string;
  loaiThe?: string | null;
  noiPhatHanh?: string | null;
  touched?: boolean;
  // Màn xác nhận (S9, sau khi tạo đơn) tái dùng đúng component này để hiện lại lựa
  // chọn — dogfood vai newbie (2026-08-27) phát hiện: hiện lại y nguyên 2 nhóm radio
  // "Loại thẻ/Nơi phát hành" TƯƠNG TÁC ĐƯỢC ở màn xác nhận trông như form còn dang dở,
  // không rõ khách cần làm gì tiếp. readOnly=true đổi sang dòng tóm tắt tĩnh.
  readOnly?: boolean;
  onLoaiTheChange?: (v: "VISA_MC_JCB_UNIONPAY" | "AMEX") => void;
  onNoiPhatHanhChange?: (v: "VIET_NAM" | "QUOC_TE") => void;
}) {
  const { t } = useTranslate();
  if (phuongThuc === "CHUYEN_KHOAN") {
    return (
      <div className="thanhtoan-detail">
        {maDon && (
          <div className="row">
            <span>{t("s8_noiDungChuyenKhoan")}</span>
            <b>{t("s8_thanhToanDonHang")} {maDon}</b>
          </div>
        )}
        <div className="bank-card">
          <div>
            <div className="bank-name">{NGAN_HANG_NHAN_TIEN.ten}</div>
            <div>{t("s8_chiNhanh")} {NGAN_HANG_NHAN_TIEN.chiNhanh}</div>
            <div>{t("s8_soTaiKhoan")} <b>{NGAN_HANG_NHAN_TIEN.soTaiKhoan}</b></div>
            <div>{t("s8_chuTaiKhoan")} <b>{NGAN_HANG_NHAN_TIEN.chuTaiKhoan}</b></div>
          </div>
          <div className="qr-box">{t("s8_anhQr")}</div>
        </div>
        <p className="bank-note">{t("s8_ghiChuChuyenKhoan")}</p>
      </div>
    );
  }
  if (phuongThuc === "VAN_PHONG") {
    return (
      <div className="thanhtoan-detail">
        {VAN_PHONG_DEMOTRAVEL.map((vp) => (
          <div className="office-card" key={vp.ten}>
            <div className="office-name">{vp.ten}</div>
            <div className="office-addr">{vp.diaChi}</div>
            <div className="office-phone">📞 {vp.dienThoai}</div>
          </div>
        ))}
      </div>
    );
  }
  if (phuongThuc === "THE_QUOC_TE") {
    const errLoai = touched && !loaiThe;
    const errNoi = touched && !noiPhatHanh;
    if (readOnly) {
      return (
        <div className="thanhtoan-detail">
          <div className="row"><span>{t("s8_loaiThe")}</span><b>{(loaiThe && t(TEN_LOAI_THE[loaiThe])) ?? "—"}</b></div>
          <div className="row"><span>{t("s8_noiPhatHanh")}</span><b>{(noiPhatHanh && t(TEN_NOI_PHAT_HANH[noiPhatHanh])) ?? "—"}</b></div>
          <p className="bank-note">{t("s8_ghiChuThe")}</p>
        </div>
      );
    }
    return (
      <div className="thanhtoan-detail">
        <div className={`field ${errLoai ? "field-error" : ""}`}>
          <label>{t("s8_loaiThe")} *</label>
          <div className="radio-row">
            <label><input type="radio" name="loaiThe" checked={loaiThe === "VISA_MC_JCB_UNIONPAY"} onChange={() => onLoaiTheChange?.("VISA_MC_JCB_UNIONPAY")} /> {t("s8_loaiThe_visaMcJcbUnionpay")}</label>
            <label><input type="radio" name="loaiThe" checked={loaiThe === "AMEX"} onChange={() => onLoaiTheChange?.("AMEX")} /> {t("s8_loaiThe_amex")}</label>
          </div>
          <span className="field-error-msg">{t("s8_loiLoaiThe")}</span>
        </div>
        <div className={`field ${errNoi ? "field-error" : ""}`}>
          <label>{t("s8_noiPhatHanh")} *</label>
          <div className="radio-row">
            <label><input type="radio" name="noiPhatHanh" checked={noiPhatHanh === "VIET_NAM"} onChange={() => onNoiPhatHanhChange?.("VIET_NAM")} /> {t("s8_phatHanhVietNam")}</label>
            <label><input type="radio" name="noiPhatHanh" checked={noiPhatHanh === "QUOC_TE"} onChange={() => onNoiPhatHanhChange?.("QUOC_TE")} /> {t("s8_phatHanhQuocTe")}</label>
          </div>
          <span className="field-error-msg">{t("s8_loiNoiPhatHanh")}</span>
        </div>
        <div className="card-logos">VISA · Mastercard · JCB · UnionPay</div>
      </div>
    );
  }
  // QR MB Bank — vẫn chỉ là placeholder ảnh ở vòng này (không sinh QR động,
  // context/ARCHITECTURE.md §6 "DonHang"). Dogfood vai edge (2026-08-27) phát hiện: nếu
  // chỉ có mỗi ô "Quét QR" mà không quét được gì, khách không có cách nào hoàn tất thanh
  // toán bằng phương thức này — hiện thêm thông tin ngân hàng làm phương án dự phòng
  // (đúng số tài khoản MB Bank mã QR thật sẽ trỏ tới), giữ nguyên quyết định không sinh
  // QR động.
  return (
    <div className="thanhtoan-detail">
      <div className="bank-card">
        <div>
          <div className="bank-name">{NGAN_HANG_NHAN_TIEN.ten}</div>
          <div>{t("s8_chiNhanh")} {NGAN_HANG_NHAN_TIEN.chiNhanh}</div>
          <div>{t("s8_soTaiKhoan")} <b>{NGAN_HANG_NHAN_TIEN.soTaiKhoan}</b></div>
          <div>{t("s8_chuTaiKhoan")} <b>{NGAN_HANG_NHAN_TIEN.chuTaiKhoan}</b></div>
        </div>
        <div className="qr-box">{t("s8_anhQr")}</div>
      </div>
      {maDon && (
        <div className="row">
          <span>{t("s8_noiDungChuyenKhoan")}</span>
          <b>{t("s8_thanhToanDonHang")} {maDon}</b>
        </div>
      )}
      <p className="bank-note">{t("s8_ghiChuQr")}</p>
    </div>
  );
}

type TourState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "notfound" } // Vòng 12 (AC-48)
  | { status: "ok"; data: TourDetail };

// Vòng 12 (AC-52b) — lưu nháp form thanh toán theo (tourId, ngày). Đổi lựa chọn tour →
// key khác → không khôi phục. Xoá key sau khi tạo đơn thành công.
const draftKey = (tourId: string, ngay: string) => `demotravel.thanhtoan.${tourId}.${ngay}`;
type NhapThanhToan = {
  phuongThuc: PhuongThucThanhToan | "";
  loaiThe: "VISA_MC_JCB_UNIONPAY" | "AMEX" | "";
  noiPhatHanh: "VIET_NAM" | "QUOC_TE" | "";
  hoTen: string;
  soDienThoai: string;
  email: string;
};
function docNhap(tourId: string, ngay: string): Partial<NhapThanhToan> {
  if (!tourId || !ngay) return {};
  try {
    const raw = localStorage.getItem(draftKey(tourId, ngay));
    return raw ? (JSON.parse(raw) as Partial<NhapThanhToan>) : {};
  } catch {
    return {};
  }
}

export default function ThanhToanPage() {
  const { t } = useTranslate();
  const { formatGia } = useCurrency();
  const [params] = useSearchParams();
  const tourId = params.get("tourId") ?? "";
  const ngayLichTrinhId = params.get("ngayLichTrinhId") ?? "";
  // Vòng 13 (AC-53, "Tùy chỉnh tour") — điểm kết thúc tuỳ chọn; không có = đi hết tour.
  const ngayLichTrinhKetThucId = params.get("ngayLichTrinhKetThucId") ?? undefined;
  const ngayThamGia = params.get("ngayThamGia") ?? "";
  // Vòng 11 (AC-45) — breakdown 3 loại khách. Link cũ chỉ có ?soKhach= → coi = người lớn.
  const soNguoiLon = Number(params.get("soNguoiLon") ?? params.get("soKhach") ?? "1");
  const soTreEm = Number(params.get("soTreEm") ?? "0");
  const soTreDuoi2 = Number(params.get("soTreDuoi2") ?? "0");

  const [tour, setTour] = useState<TourState>({ status: "loading" });
  const nhapDaLuu = useRef(docNhap(tourId, ngayThamGia)).current;
  const [phuongThuc, setPhuongThuc] = useState<PhuongThucThanhToan | "">(nhapDaLuu.phuongThuc ?? "");
  const [loaiThe, setLoaiThe] = useState<"VISA_MC_JCB_UNIONPAY" | "AMEX" | "">(nhapDaLuu.loaiThe ?? "");
  const [noiPhatHanh, setNoiPhatHanh] = useState<"VIET_NAM" | "QUOC_TE" | "">(nhapDaLuu.noiPhatHanh ?? "");
  const [hoTen, setHoTen] = useState(nhapDaLuu.hoTen ?? "");
  const [soDienThoai, setSoDienThoai] = useState(nhapDaLuu.soDienThoai ?? "");
  const [email, setEmail] = useState(nhapDaLuu.email ?? "");
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const dangGuiRef = useRef(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [donHang, setDonHang] = useState<DonHangResponse | null>(null);

  useEffect(() => {
    if (!tourId) {
      setTour({ status: "error" });
      return;
    }
    fetchTourDetail(tourId)
      .then((data) => setTour({ status: "ok", data }))
      .catch((err) =>
        setTour({ status: err instanceof LoiTourApi && (err.status === 404 || err.status === 400) ? "notfound" : "error" }),
      );
  }, [tourId]);

  // Lưu nháp mỗi khi đổi (chưa tạo đơn) — khôi phục ở lần render sau nếu query khớp.
  useEffect(() => {
    if (!tourId || !ngayThamGia || donHang) return;
    try {
      localStorage.setItem(
        draftKey(tourId, ngayThamGia),
        JSON.stringify({ phuongThuc, loaiThe, noiPhatHanh, hoTen, soDienThoai, email }),
      );
    } catch {
      // localStorage đầy / bị chặn — bỏ qua, không chặn luồng
    }
  }, [tourId, ngayThamGia, phuongThuc, loaiThe, noiPhatHanh, hoTen, soDienThoai, email, donHang]);

  const khachHopLe =
    [soNguoiLon, soTreEm, soTreDuoi2].every((n) => Number.isInteger(n) && n >= 0) &&
    soNguoiLon >= 1 &&
    soNguoiLon + soTreEm <= 20;

  if (!tourId || !ngayLichTrinhId || !ngayThamGia || !khachHopLe) {
    return (
      <div className="container thanhtoan-page">
        <div className="thanhtoan-error">
          <p>{t("s8_chuaChonDu")}</p>
          <Link className="thanhtoan-back" to="/">← {t("common_veTrangChu")}</Link>
        </div>
      </div>
    );
  }

  if (tour.status === "loading") {
    return <div className="container thanhtoan-page"><div className="thanhtoan-error">{t("common_dangTai")}</div></div>;
  }
  if (tour.status === "error") {
    return (
      <div className="container thanhtoan-page">
        <div className="thanhtoan-error">
          <p>{t("s2_khongTaiDuocTrang")}</p>
          <Link className="thanhtoan-back" to="/">← {t("common_veTrangChu")}</Link>
        </div>
      </div>
    );
  }
  if (tour.status === "notfound") {
    return (
      <div className="container thanhtoan-page">
        <div className="thanhtoan-error">
          <p>{t("s2_khongTimThayTour")}</p>
          <Link className="thanhtoan-back" to="/">← {t("s2_veDanhSachTour")}</Link>
        </div>
      </div>
    );
  }

  // Vòng 13 (AC-53) — số ngày thực tế (điểm tham gia → điểm kết thúc), có thể ít hơn
  // soNgay gốc. Không khớp được (ca hiếm) → rơi về soNgay gốc (hành vi cũ).
  const ngayBatDauLichTrinh = tour.data.lichTrinh.find((n) => n.id === ngayLichTrinhId);
  const ngayKetThucLichTrinh = ngayLichTrinhKetThucId
    ? tour.data.lichTrinh.find((n) => n.id === ngayLichTrinhKetThucId)
    : undefined;
  const soNgayThucTe =
    ngayBatDauLichTrinh && ngayKetThucLichTrinh
      ? ngayKetThucLichTrinh.thuTuNgay - ngayBatDauLichTrinh.thuTuNgay + 1
      : tour.data.soNgay;

  // Giá hiển thị tham khảo — backend tính lại (KhachBreakdown.tongGia). Clamp tỷ lệ ≤ 1
  // + guard soNgay=0 để khớp đúng backend (cùng fix CustomizeTourPage.tsx, phát hiện dữ
  // liệu thật production 2026-09-15 — Tour.soNgay lệch số dòng NgayLichTrinh thật).
  const tyLeNgay = tour.data.soNgay > 0 ? Math.min(soNgayThucTe / tour.data.soNgay, 1) : 1;
  const tongGia =
    (tour.data.giaCoBanPerKhach * soNguoiLon +
      tour.data.giaTreEm * soTreEm +
      tour.data.giaTreDuoi2 * soTreDuoi2) *
    tyLeNgay;
  const breakdownText = [
    `${soNguoiLon} ${t("s2_nguoiLon").toLowerCase()}`,
    soTreEm > 0 ? `${soTreEm} ${t("s2_treEm").toLowerCase()}` : null,
    soTreDuoi2 > 0 ? `${soTreDuoi2} ${t("s2_treDuoi2").toLowerCase()}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  if (donHang) {
    return (
      <div className="container thanhtoan-page">
        <div className="xacnhan-card">
          <div className="xacnhan-madon">{donHang.maDon}</div>
          <div className="xacnhan-tongtien">{formatGia(donHang.tongTien)}</div>
          {/* Vòng 12 (AC-49) — nhắc lại tên tour + ngày để khách tự đối chiếu đơn */}
          <div className="row"><span>{t("s8_tuyen")}</span><b>{tour.data.tenTuyen}</b></div>
          <div className="row"><span>{t("s8_ngayThamGia")}</span><b>{dayjs(ngayThamGia).format("D [tháng] M, YYYY")}</b></div>
          <div className="row">
            <span>{t("s8_soHanhKhach")}</span>
            <b>
              {[
                `${donHang.soNguoiLon} ${t("s2_nguoiLon").toLowerCase()}`,
                donHang.soTreEm > 0 ? `${donHang.soTreEm} ${t("s2_treEm").toLowerCase()}` : null,
                donHang.soTreDuoi2 > 0 ? `${donHang.soTreDuoi2} ${t("s2_treDuoi2").toLowerCase()}` : null,
              ]
                .filter(Boolean)
                .join(" · ")}
            </b>
          </div>
          <p>
            {t("s9_daGhiNhan")}{" "}
            <b>{phuongThuc ? t(PHUONG_THUC_KEY[phuongThuc]) : ""}</b>. {t("s9_nhanVienXacNhan")}
          </p>
          {phuongThuc && (
            <KhoiChiTietPhuongThuc phuongThuc={phuongThuc} maDon={donHang.maDon} loaiThe={loaiThe} noiPhatHanh={noiPhatHanh} readOnly />
          )}
          <Link className="thanhtoan-back" to="/">← {t("common_veTrangChu")}</Link>
        </div>
      </div>
    );
  }

  const soDienThoaiHopLe = /^0\d{9}$/.test(soDienThoai.trim());
  const emailHopLe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const theHopLe = phuongThuc !== "THE_QUOC_TE" || (loaiThe !== "" && noiPhatHanh !== "");
  const hopLe = phuongThuc !== "" && hoTen.trim() !== "" && soDienThoaiHopLe && emailHopLe && theHopLe;

  async function onXacNhan() {
    setTouched(true);
    if (!hopLe || dangGuiRef.current) return;
    dangGuiRef.current = true;
    setSubmitError(null);
    setSubmitting(true);
    const req: DonHangRequest = {
      tourId,
      ngayLichTrinhId,
      ngayLichTrinhKetThucId,
      ngayThamGia,
      soNguoiLon,
      soTreEm,
      soTreDuoi2,
      phuongThuc,
      loaiThe: loaiThe || null,
      noiPhatHanh: noiPhatHanh || null,
      hoTen: hoTen.trim(),
      soDienThoai: soDienThoai.trim(),
      email: email.trim(),
    };
    try {
      const res = await taoDonHang(req);
      setDonHang(res);
      try { localStorage.removeItem(draftKey(tourId, ngayThamGia)); } catch { /* bỏ qua */ }
    } catch (err) {
      setSubmitError(err instanceof LoiDonHang ? err.message : t("s8_xacNhanThatBai"));
    } finally {
      dangGuiRef.current = false;
      setSubmitting(false);
    }
  }

  return (
    <div className="container thanhtoan-page">
      <Link className="thanhtoan-back" to={`/open-tour/${tourId}`}>{t("s8_quayLai")}</Link>
      <h2>{t("s8_tieuDe")}</h2>

      <div className="thanhtoan-summary">
        <div className="row"><span>{t("s8_tuyen")}</span><b>{tour.data.tenTuyen}</b></div>
        <div className="row"><span>{t("s8_ngayThamGia")}</span><b>{dayjs(ngayThamGia).format("D [tháng] M, YYYY")}</b></div>
        <div className="row"><span>{t("s8_soHanhKhach")}</span><b>{breakdownText}</b></div>
        <div className="row total"><span>{t("s8_tongTien")}</span><b>{formatGia(tongGia)}</b></div>
      </div>

      {/* AC-32 (vòng 7) — "Thông tin khách hàng" nay hiện TRƯỚC danh sách chọn
          phương thức (đảo đúng thứ tự JSX, không đổi logic/validate). */}
      <div className="lienhe-form">
        <h3>{t("s8_thongTinLienHe")}</h3>
        <div className={`field ${touched && hoTen.trim() === "" ? "field-error" : ""}`}>
          <label>{t("s8_hoTen")}</label>
          <input type="text" value={hoTen} onChange={(e) => setHoTen(e.target.value)} />
          <span className="field-error-msg">{t("s8_loiHoTen")}</span>
        </div>
        <div className={`field ${touched && !soDienThoaiHopLe ? "field-error" : ""}`}>
          <label>{t("s8_soDienThoai")}</label>
          <input type="text" value={soDienThoai} onChange={(e) => setSoDienThoai(e.target.value)} />
          <span className="field-error-msg">{t("s8_loiSdt")}</span>
        </div>
        <div className={`field ${touched && !emailHopLe ? "field-error" : ""}`}>
          <label>{t("s8_email")}</label>
          <input type="text" value={email} onChange={(e) => setEmail(e.target.value)} />
          <span className="field-error-msg">{t("s8_loiEmail")}</span>
        </div>
      </div>

      <div className="phuongthuc-list">
        {PHUONG_THUC_MA_LIST.map((ma) => (
          <div className={`phuongthuc-item ${phuongThuc === ma ? "active" : ""}`} key={ma}>
            <label className="phuongthuc-head">
              <input type="radio" name="phuongThuc" checked={phuongThuc === ma} onChange={() => setPhuongThuc(ma)} />
              <span>{t(PHUONG_THUC_KEY[ma])}</span>
            </label>
            {phuongThuc === ma && (
              <KhoiChiTietPhuongThuc
                phuongThuc={ma}
                loaiThe={loaiThe}
                noiPhatHanh={noiPhatHanh}
                touched={touched}
                onLoaiTheChange={setLoaiThe}
                onNoiPhatHanhChange={setNoiPhatHanh}
              />
            )}
          </div>
        ))}
      </div>

      {submitError && (
        <div className="thanhtoan-error">
          <p>{submitError}</p>
          <button className="thanhtoan-retry" onClick={onXacNhan}>{t("s8_thuLai")}</button>
        </div>
      )}

      <button className="thanhtoan-submit" disabled={submitting} onClick={onXacNhan}>
        {submitting ? t("s8_dangXuLy") : t("s8_xacNhanThanhToan")}
      </button>
    </div>
  );
}
