import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { InputNumber, Popover } from "antd";
import dayjs, { type Dayjs } from "dayjs";
import { ArrowLeft } from "lucide-react";
import DatePickerPanel from "../../components/DatePickerPanel";
import { fetchTourDetail, imageUrl, LoiTourApi, type NgayLichTrinh, type TourDetail } from "../../services/tourApi";
import { useTranslate } from "../../i18n/LanguageContext";
import { useCurrency } from "../../i18n/CurrencyContext";
import "../open-tour-detail/open-tour-detail.css";
import "./customize-tour.css";

// Vòng 13 (AC-53) — "Tùy chỉnh tour", BẢN DEMO TẠM (Authority chốt qua chat 2026-09-14:
// "làm tính năng này trước để demo tạm... quan trọng là để có thể chọn khoảng ngày, chưa
// có tùy chỉnh tour"). Mô hình ghép chặng qua nhiều tuyến/HUB (ảnh mockup gốc — "CHỌN
// ĐIỂM DU LỊCH" rẽ nhánh mỗi ngày) là "Giai đoạn 1 — Bộ máy Open Tour" trong
// `context/KE-HOACH-OPEN-TOUR.md` (còn DRAFT, chờ duyệt) — KHÔNG làm ở đây. Trang này chỉ
// cho khách chọn điểm bắt đầu + điểm kết thúc trong LỊCH TRÌNH TUYẾN TÍNH có sẵn của một
// tour, giá tính theo tỷ lệ số ngày thực đi — tái dùng đúng CSS/khuôn hình `customize-tour.css`
// đã có sẵn từ trước (kho token, không phải dựng mới).

type Khach = { nguoiLon: number; treEm: number; treDuoi2: number };
const KHACH_MAC_DINH: Khach = { nguoiLon: 1, treEm: 0, treDuoi2: 0 };
const TONG_TOI_DA = 20;

function clampKhach(next: Khach): Khach {
  const nguoiLon = Math.max(1, Math.min(TONG_TOI_DA, Math.floor(next.nguoiLon || 1)));
  const treEm = Math.max(0, Math.min(TONG_TOI_DA - nguoiLon, Math.floor(next.treEm || 0)));
  const treDuoi2 = Math.max(0, Math.floor(next.treDuoi2 || 0));
  return { nguoiLon, treEm, treDuoi2 };
}

const NGAY_THAM_GIA_MIN_DATE = dayjs().add(3, "day").startOf("day");
const isNgayThamGiaHopLe = (date: Dayjs) =>
  date.isSame(NGAY_THAM_GIA_MIN_DATE, "day") || date.isAfter(NGAY_THAM_GIA_MIN_DATE, "day");

function formatNgayThamGia(date: Dayjs): string {
  const thu = date.format("dddd");
  const thuHoa = thu.charAt(0).toUpperCase() + thu.slice(1);
  return `${thuHoa} ngày ${date.format("D [tháng] M, YYYY")}`;
}

// Tham chiếu ổn định — tránh effect phụ thuộc `lichTrinh` chạy lại vô ích mỗi render
// khi tour đang loading/error (cùng pattern OpenTourDetailPage.tsx).
const EMPTY_LICH_TRINH: NgayLichTrinh[] = [];

type ApiTourState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "notfound" }
  | { status: "ok"; data: TourDetail };

export default function CustomizeTourPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { t } = useTranslate();
  const { formatGia } = useCurrency();
  const [apiTour, setApiTour] = useState<ApiTourState>({ status: "loading" });
  const [diemBatDauId, setDiemBatDauId] = useState<string>("");
  const [diemKetThucId, setDiemKetThucId] = useState<string>("");
  const [ngay, setNgay] = useState<Dayjs>(() => NGAY_THAM_GIA_MIN_DATE);
  const [khach, setKhach] = useState<Khach>(KHACH_MAC_DINH);
  const [ngayOpen, setNgayOpen] = useState(false);
  const ngayTriggerRef = useRef<HTMLButtonElement>(null);
  const [ngayWidth, setNgayWidth] = useState<number>();
  const [thang, setThang] = useState<Dayjs>(() => ngay.startOf("month"));
  const [diemBatDauOpen, setDiemBatDauOpen] = useState(false);

  useEffect(() => {
    if (!id) return;
    setApiTour({ status: "loading" });
    fetchTourDetail(id)
      .then((data) => setApiTour({ status: "ok", data }))
      .catch((err) =>
        setApiTour({ status: err instanceof LoiTourApi && (err.status === 404 || err.status === 400) ? "notfound" : "error" }),
      );
  }, [id]);

  const lichTrinh: NgayLichTrinh[] = apiTour.status === "ok" ? apiTour.data.lichTrinh : EMPTY_LICH_TRINH;

  // Mặc định: bắt đầu ngày 1, kết thúc ngày cuối (đi hết tour) — reset khi tour đổi.
  useEffect(() => {
    if (lichTrinh.length === 0) return;
    setDiemBatDauId(lichTrinh[0].id);
    setDiemKetThucId(lichTrinh[lichTrinh.length - 1].id);
  }, [lichTrinh]);

  const diemBatDau = lichTrinh.find((n) => n.id === diemBatDauId);
  const diemKetThuc = lichTrinh.find((n) => n.id === diemKetThucId);

  // Đổi điểm bắt đầu sang ngày SAU điểm kết thúc đang chọn → đẩy điểm kết thúc theo,
  // không cho "kết thúc trước khi bắt đầu" (cùng ràng buộc backend `KhachBreakdown.soNgayThucTe`).
  useEffect(() => {
    if (!diemBatDau || !diemKetThuc) return;
    if (diemKetThuc.thuTuNgay < diemBatDau.thuTuNgay) {
      const ngayHopLe = lichTrinh.find((n) => n.thuTuNgay >= diemBatDau.thuTuNgay);
      if (ngayHopLe) setDiemKetThucId(ngayHopLe.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [diemBatDauId, lichTrinh]);

  if (apiTour.status === "notfound") {
    return (
      <div className="container customize-page">
        <div className="customize-body">
          <p>{t("s2_khongTimThayTour")}</p>
          <Link to="/">← {t("s2_veDanhSachTour")}</Link>
        </div>
      </div>
    );
  }

  const tourData = apiTour.status === "ok" ? apiTour.data : null;
  const soNgayGoc = tourData?.soNgay ?? 0;
  const soNgayThucTe = diemBatDau && diemKetThuc ? diemKetThuc.thuTuNgay - diemBatDau.thuTuNgay + 1 : soNgayGoc;
  // `Tour.soNgay` là field admin nhập tay, độc lập với số dòng NgayLichTrinh thật — nếu
  // lệch dữ liệu (đi hết mọi ngày lịch trình nhưng soNgay nhập ít hơn số ngày thật), tỷ lệ
  // có thể > 1. Clamp ≤ 1 để KHỚP đúng backend (KhachBreakdown.tongGia đã clamp cùng kiểu,
  // `soNgayThucTe >= tour.soNgay` → giá trọn gói) — tránh hiển thị giá cao hơn giá sẽ tính
  // thật lúc tạo đơn (phát hiện dữ liệu thật production 2026-09-15).
  const tyLeNgay = soNgayGoc > 0 ? Math.min(soNgayThucTe / soNgayGoc, 1) : 1;
  const tongTienKhach = tourData
    ? (tourData.giaCoBanPerKhach * khach.nguoiLon +
        tourData.giaTreEm * khach.treEm +
        tourData.giaTreDuoi2 * khach.treDuoi2) *
      tyLeNgay
    : 0;
  const khachHopLe = khach.nguoiLon >= 1 && khach.nguoiLon + khach.treEm <= TONG_TOI_DA;
  const sanSangThanhToan = !!diemBatDau && !!diemKetThuc && khachHopLe;

  // Chỉ liệt kê điểm kết thúc từ cùng/sau điểm bắt đầu (không cho lùi).
  const diemKetThucOptions = diemBatDau ? lichTrinh.filter((n) => n.thuTuNgay >= diemBatDau.thuTuNgay) : lichTrinh;

  function nhan(n: NgayLichTrinh): string {
    return n.tieuDe.includes(" — ") ? n.tieuDe.split(" — ")[0] : `Ngày ${n.thuTuNgay}`;
  }

  // Phần mô tả KHÔNG lặp lại tiền tố đã tách ra ở nhan() — tieuDe seed cũ có dạng
  // "CN — NAGOYA - ..."/"Ngày 1 — TOKYO - ..."; hiện nguyên tieuDe cạnh nhan() sẽ lặp
  // chữ đầu 2 lần ("CN" đậm rồi lại "CN — ..." ngay dưới). Không có tiền tố → rơi về
  // nguyên văn tieuDe (không mất thông tin).
  function moTa(n: NgayLichTrinh): string {
    return n.tieuDe.includes(" — ") ? n.tieuDe.split(" — ").slice(1).join(" — ") : n.tieuDe;
  }

  function onThanhToan() {
    if (!id || !diemBatDau || !diemKetThuc) return;
    const params = new URLSearchParams({
      tourId: id,
      ngayLichTrinhId: diemBatDau.id,
      ngayThamGia: ngay.format("YYYY-MM-DD"),
      soNguoiLon: String(khach.nguoiLon),
      soTreEm: String(khach.treEm),
      soTreDuoi2: String(khach.treDuoi2),
    });
    // Luôn gửi điểm kết thúc — kể cả khi trùng ngày cuối tour gốc. Bỏ field này chỉ an
    // toàn khi ĐIỂM THAM GIA CŨNG là ngày 1 (đi hết tour từ đầu); nếu khách đã đổi điểm
    // tham gia sang giữa tour mà vẫn giữ điểm kết thúc = ngày cuối, thiếu field này khiến
    // backend hiểu nhầm "đi hết tour" (ngayKetThuc=null → soNgayThucTe=soNgay gốc) và tính
    // giá CAO HƠN giá vừa hiển thị cho khách (bug tìm thấy ở dogfood 2026-09-14, đã sửa).
    // Backend tính `soNgayThucTe = ketThuc.thuTuNgay - batDau.thuTuNgay + 1` nên gửi luôn
    // vẫn ra đúng kết quả cho ca "đi hết tour" (= soNgay gốc), không cần tối ưu bỏ field.
    params.set("ngayLichTrinhKetThucId", diemKetThuc.id);
    navigate(`/thanh-toan?${params.toString()}`);
  }

  // Popover antd không tự giới hạn chiều rộng nội dung — không khớp trigger thì `Calendar`
  // (w-full!) phình ra gần bằng viewport, bị cắt cụt nếu trigger không nằm sát mép trái
  // (phát hiện dữ liệu thật production 2026-09-15: cột "Thứ hai" bị che khuất do popover
  // tràn âm ra ngoài màn hình). Đo đúng chiều rộng nút bấm, cùng pattern đã có ở
  // OpenTourDetailPage.tsx (`ngayWidth`/`ngayTriggerRef`).
  function handleNgayOpenChange(next: boolean) {
    if (next) {
      setNgayWidth(ngayTriggerRef.current ? ngayTriggerRef.current.offsetWidth : undefined);
    }
    setNgayOpen(next);
  }

  const ngayPopoverContent = (
    <div className="customize-inline-calendar" style={{ width: ngayWidth }}>
      <DatePickerPanel
        month={thang}
        selected={ngay}
        isDeparture={isNgayThamGiaHopLe}
        canPrev={thang.isAfter(dayjs().startOf("month"), "month")}
        canNext={thang.isBefore(dayjs().add(3, "year"), "month")}
        bordered={false}
        selectedColor="#000"
        onSelect={(date) => {
          setNgay(date);
          setNgayOpen(false);
        }}
        onMonthChange={setThang}
      />
    </div>
  );

  return (
    <div className="container customize-page">
      <div className="customize-body">
        <div className="customize-head">
          <button type="button" className="customize-back" onClick={() => navigate(-1)}>
            <ArrowLeft size={16} aria-hidden="true" />
            {t("sc_quayLai")}
          </button>
        </div>

        <h1 className="customize-title">{t("sc_tieuDe")}</h1>

        <div className="customize-top-grid">
          <div className="customize-card">
            <span className="customize-card-label">{t("s2_tuyenDuong")}</span>
            {/* Chỉ 1 tuyến/tour trong mô hình lịch trình tuyến tính hiện có — không có
                gì để đổi nên hiện tĩnh (không Popover), khác "Điểm tham gia" bên dưới
                vốn có nhiều lựa chọn thật. Tái dùng khuôn chip đỏ cho đồng bộ hình thức. */}
            <div className="open-tour-detail-pickup open-tour-detail-pickup-static">
              <span className="open-tour-detail-pickup-place">{tourData?.tenTuyen ?? ""}</span>
            </div>
          </div>

          <div className="customize-card">
            <span className="customize-card-label">{t("s2_diemThamGia")}</span>
            <Popover
              content={
                <ul className="customize-options">
                  {lichTrinh.filter((n) => n.id !== diemBatDauId).map((n) => (
                    <li key={n.id}>
                      <button
                        type="button"
                        className="customize-option"
                        onClick={() => {
                          setDiemBatDauId(n.id);
                          setDiemBatDauOpen(false);
                        }}
                      >
                        {nhan(n)} — {moTa(n)}
                      </button>
                    </li>
                  ))}
                </ul>
              }
              trigger="click"
              open={diemBatDauOpen}
              onOpenChange={setDiemBatDauOpen}
              placement="bottomLeft"
              arrow={false}
              destroyTooltipOnHide
            >
              <div className="open-tour-detail-pickup" role="button" tabIndex={0} aria-haspopup="true" aria-expanded={diemBatDauOpen}>
                <b>{diemBatDau ? nhan(diemBatDau) : ""}</b>
                <span className="open-tour-detail-pickup-place">{diemBatDau ? moTa(diemBatDau) : ""}</span>
              </div>
            </Popover>
          </div>

          <div className="customize-card">
            <span className="customize-card-label">{t("s2_ngayThamGia")}</span>
            <Popover
              content={ngayPopoverContent}
              trigger="click"
              open={ngayOpen}
              onOpenChange={handleNgayOpenChange}
              placement="bottomLeft"
              arrow={false}
              classNames={{ root: "open-tour-detail-field-popover open-tour-detail-field-popover-ngay" }}
              destroyTooltipOnHide
            >
              <button ref={ngayTriggerRef} type="button" className="customize-field">
                {formatNgayThamGia(ngay)}
              </button>
            </Popover>
          </div>
        </div>

        <div className="customize-main-grid">
          <div className="customize-itinerary">
            {apiTour.status === "loading" && <p>{t("common_dangTai")}</p>}
            {apiTour.status === "error" && <p>{t("s2_khongTheTaiLichTrinh")}</p>}
            {apiTour.status === "ok" && lichTrinh.length === 0 && <p>{t("s2_chuaCoLichTrinh")}</p>}
            {/* Chỉ liệt kê từ điểm tham gia trở đi — ngày trước đó khách không tham gia,
                hiện ra chỉ gây rối, không có ý nghĩa gì để bấm chọn (Authority chốt qua
                chat: "chọn thứ 2 thì không hiện chủ nhật nữa, không hiện ngày đã qua"). */}
            {diemKetThucOptions.map((n) => {
              const trongKhoang =
                diemBatDau && diemKetThuc && n.thuTuNgay >= diemBatDau.thuTuNgay && n.thuTuNgay <= diemKetThuc.thuTuNgay;
              // Ngày đầu/cuối khoảng chọn → chấm to (điểm mốc); ngày giữa → thanh dọc
              // (đang đi qua); ngoài khoảng → chấm xám — gợi ý trực quan một đoạn liền
              // mạch, gần với khuôn mockup gốc (dù mockup gốc là ghép chặng thật).
              const laMoc = trongKhoang && (n.id === diemBatDauId || n.id === diemKetThucId);
              const railClass = laMoc ? "customize-rail is-dot-active" : trongKhoang ? "customize-rail is-bar" : "customize-rail is-dot";
              return (
                <div className="customize-day" key={n.id}>
                  <div className="customize-stop">
                    <div className="customize-stop-day">
                      <b>{nhan(n)}</b>
                      <em>{moTa(n)}</em>
                    </div>
                    <span />
                    <div className="customize-rail-cell">
                      {/* Danh sách đã lọc chỉ còn ngày ≥ điểm tham gia (diemKetThucOptions)
                          nên MỌI dòng ở đây đều chọn được làm điểm kết thúc. */}
                      <button
                        type="button"
                        className={`${railClass} customize-rail-btn`}
                        aria-label={`${t("sc_chonLamDiemKetThuc")}: ${nhan(n)}`}
                        aria-pressed={n.id === diemKetThucId}
                        onClick={() => setDiemKetThucId(n.id)}
                      />
                    </div>
                    <span />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="customize-side">
            {/* KHÔNG dùng class "customize-passenger-side" — CSS gốc ẩn nó dưới 1159px
                để nhường chỗ cho biến thể "customize-passenger-top" (dựng ở đầu trang
                khi màn hẹp), nhưng bản demo này chỉ có MỘT card, không có biến thể top.
                Giữ card luôn hiện, layout hàng ngang ở mọi kích thước màn hình. */}
            <div className="customize-card customize-passenger">
              <span className="customize-card-label">{t("s2_soHanhKhach")}</span>
              {([
                { key: "nguoiLon", nhan: t("s2_nguoiLon"), min: 1, max: TONG_TOI_DA - khach.treEm },
                { key: "treEm", nhan: t("s2_treEm"), min: 0, max: TONG_TOI_DA - khach.nguoiLon },
                { key: "treDuoi2", nhan: t("s2_treDuoi2"), min: 0, max: 99 },
              ] as const).map(({ key, nhan: nhanKhach, min, max }) => (
                <div className="customize-passenger-row" key={key}>
                  <span className="customize-passenger-label">{nhanKhach}</span>
                  <InputNumber
                    min={min}
                    max={max}
                    value={khach[key]}
                    aria-label={nhanKhach}
                    className="customize-passenger-count"
                    onChange={(val) =>
                      setKhach(clampKhach({ ...khach, [key]: typeof val === "number" ? val : min }))
                    }
                  />
                </div>
              ))}
            </div>

            <div className="customize-summary">
              {tourData && imageUrl(tourData.anhUrl) && (
                <img className="customize-summary-photo" src={imageUrl(tourData.anhUrl)} alt={tourData.tenTuyen} />
              )}
              <div className="customize-summary-row">
                <span className="customize-summary-label">{t("s2_tuyenDuong")}</span>
                <span className="customize-summary-value">{tourData?.tenTuyen ?? ""}</span>
              </div>
              <div className="customize-summary-row">
                <span className="customize-summary-label">{t("s2_soNgay")}</span>
                <span className="customize-summary-value">{soNgayThucTe} Ngày</span>
              </div>
              <div className="customize-summary-row">
                <span className="customize-summary-label">{t("s2_soHanhKhach")}</span>
                <span className="customize-summary-value">{khach.nguoiLon + khach.treEm + khach.treDuoi2}</span>
              </div>
              <div className="customize-summary-row">
                <span className="customize-summary-label">{t("s2_chiPhi")}</span>
                <span className="customize-summary-price">{tourData ? formatGia(tongTienKhach) : ""}</span>
              </div>
              <div className="customize-summary-row is-actions">
                <button type="button" className="customize-pay" disabled={!sanSangThanhToan} onClick={onThanhToan}>
                  {t("s2_thanhToan")}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
