import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { InputNumber, Popover } from "antd";
import dayjs, { type Dayjs } from "dayjs";
import { Bus, CalendarDays, Camera, ChevronRight, Layers } from "lucide-react";
import { routeColor } from "../../theme/routeColors";
import FlagIcon from "../../components/FlagIcon";
import DatePickerPanel from "../../components/DatePickerPanel";
import type { DiemThamGia, KhoiVanBan } from "./mockOpenTourDetail";
import { fetchTourDetail, imageUrl, LoiTourApi, type NgayLichTrinh, type TourDetail } from "../../services/tourApi";
import { useTranslate } from "../../i18n/LanguageContext";
import { useCurrency } from "../../i18n/CurrencyContext";
import "../customize-tour/customize-tour.css";
import "./open-tour-detail.css";

type TabKey = "lichtrinh" | "diemthamquan" | "banggia";

// Tham chiếu ổn định (không tạo mảng [] mới mỗi render) — tránh useEffect trong
// CreateTourCard (dep lichTrinh) chạy lại vô ích khi tour đang loading/error.
const EMPTY_LICH_TRINH: NgayLichTrinh[] = [];

type ApiTourState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "notfound" } // Vòng 12 (AC-48) — tour không tồn tại (404), khác lỗi tải
  | { status: "ok"; data: TourDetail };

// Vòng 11 (AC-44) — "số khách" tách thành 3 loại. Ràng buộc: người lớn ≥ 1,
// (người lớn + trẻ em) ≤ 20, trẻ ≤2t không tính vào trần (backend kiểm lại — KhachBreakdown).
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

// Vòng 12 (AC-50b) — trigger popup C30 (`role="button"`) mở được bằng bàn phím.
// Popover đã đổi trigger sang ["hover","click"] trên desktop nên `.click()` mở được.
function moPopupBangBanPhim(e: React.KeyboardEvent) {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    (e.currentTarget as HTMLElement).click();
  }
}

function useTabs(): { ma: TabKey; nhan: string; Icon: typeof CalendarDays }[] {
  const { t } = useTranslate();
  return [
    { ma: "lichtrinh", nhan: t("s2_tab_lichTrinh"), Icon: CalendarDays },
    { ma: "diemthamquan", nhan: t("s2_tab_diemThamQuan"), Icon: Camera },
    { ma: "banggia", nhan: t("s2_tab_bangGia"), Icon: Layers },
  ];
}


function TextBlock({ khoi }: { khoi: KhoiVanBan }) {
  return (
    <div className="open-tour-detail-text">
      <h3>{khoi.tieuDe}</h3>
      {khoi.doanVan.map((doan) => (
        <p key={doan}>{doan}</p>
      ))}
    </div>
  );
} 

/** Nhãn ngắn của một ngày lịch trình cho ô "Điểm tham gia".
 * Tiêu đề cũ có tiền tố thứ trước " — " (vd "Thứ 2 — YAMANASHI - MATSUMOTO") → lấy
 * phần trước. Tiêu đề dữ liệu nhập từ dump DemoTravel không có tiền tố đó (vd
 * "HÀ NỘI – TOKYO") → dùng "Ngày N" thay vì trả về cả tiêu đề dài. */
function nhanNgayNgan(day: NgayLichTrinh | undefined, macDinh: string): string {
  if (!day) return macDinh;
  return day.tieuDe.includes(" — ") ? day.tieuDe.split(" — ")[0] : `Ngày ${day.thuTuNgay}`;
}

/** Điểm tham gia (điểm đón khách) đến từ dữ liệu tour thật — admin nhập chuỗi các
 * điểm cách nhau bởi dấu phẩy/chấm phẩy (AdminTourFormPage "Điểm tham gia").
 * Mỗi điểm được tra chéo với đúng NgayLichTrinh có tên điểm đó trong tieuDe (vd
 * "Thứ 2 — YAMANASHI - MATSUMOTO") để lấy đúng Thứ + giờ mốc đầu ngày — không dùng
 * chung Thứ/giờ ngày 1 cho mọi điểm nữa (sai thông tin nếu điểm nằm ở ngày khác,
 * phát hiện dogfood 2026-08-26). Không khớp ngày nào (tên gõ sai/không có trong lịch
 * trình) → rơi về thuMacDinh/gioMacDinh (ngày 1) như hành vi cũ, không vỡ. */
function toDiemThamGiaOptions(
  diemThamGia: string | null | undefined,
  diemKhoiHanh: string | undefined,
  lichTrinh: NgayLichTrinh[],
  thuMacDinh: string,
  gioMacDinh: string,
): DiemThamGia[] {
  const noiList = (diemThamGia ?? "")
    .split(/[,;]/)
    .map((s) => s.trim())
    .filter(Boolean);
  // ngayLichTrinhId (vòng 6) — cần UUID thật của NgayLichTrinh để tạo đơn hàng
  // (POST /api/don-hang). Không khớp ngày nào → rơi về ngày đầu tiên của lịch trình
  // (đã dùng làm nguồn thu/gioMacDinh), khớp đúng ca biên "rơi về mặc định" đã có.
  const ngayLichTrinhIdMacDinh = lichTrinh[0]?.id ?? "";
  if (noiList.length === 0) {
    return [{ id: "khoi-hanh", thu: thuMacDinh, noi: diemKhoiHanh || "", gio: gioMacDinh, ngayLichTrinhId: ngayLichTrinhIdMacDinh }];
  }
  return noiList.map((noi, i) => {
    const ngayKhop = lichTrinh.find((ngay) => ngay.tieuDe.toUpperCase().includes(noi.toUpperCase()));
    const thu = nhanNgayNgan(ngayKhop, thuMacDinh);
    const gio = ngayKhop ? ngayKhop.mocGio[0]?.gio ?? gioMacDinh : gioMacDinh;
    return { id: `${i}-${noi}`, thu, noi, gio, ngayLichTrinhId: ngayKhop?.id ?? ngayLichTrinhIdMacDinh };
  });
}

function CreateTourCard({
  diemKhoiHanh,
  diemThamGia,
  lichTrinh,
  thuMacDinh,
  gioMacDinh,
  diem,
  onDiemChange,
  ngay,
  onNgayChange,
  khach,
  onKhachChange,
}: {
  diemKhoiHanh?: string;
  diemThamGia?: string | null;
  lichTrinh: NgayLichTrinh[];
  thuMacDinh: string;
  gioMacDinh: string;
  diem: DiemThamGia;
  onDiemChange: (diem: DiemThamGia) => void;
  ngay: Dayjs;
  onNgayChange: (ngay: Dayjs) => void;
  khach: Khach;
  onKhachChange: (khach: Khach) => void;
}) {
  const { t } = useTranslate();
  // diem (điểm tham gia) nâng lên OpenTourDetailPage (vòng 6) — TripColumn cần đúng
  // lựa chọn này để gửi ngayLichTrinhId khi tạo đơn hàng (POST /api/don-hang), vốn
  // trước đó chỉ là state nội bộ của riêng CreateTourCard.
  const diemThamGiaOptions = toDiemThamGiaOptions(diemThamGia, diemKhoiHanh, lichTrinh, thuMacDinh, gioMacDinh);
  const [diemOpen, setDiemOpen] = useState(false);
  const [diemWidth, setDiemWidth] = useState<number>();
  const diemTriggerRef = useRef<HTMLDivElement>(null);

  const [thang, setThang] = useState<Dayjs>(() => ngay.startOf("month"));
  const [ngayOpen, setNgayOpen] = useState(false);
  const [ngayWidth, setNgayWidth] = useState<number>();
  const ngayTriggerRef = useRef<HTMLButtonElement>(null);

  const POPOVER_PADDING_DIEM = 28;
  const POPOVER_PADDING_NGAY = 0;

  const handleDiemOpenChange = (next: boolean) => {
    if (next) {
      setDiemWidth(diemTriggerRef.current ? diemTriggerRef.current.offsetWidth - POPOVER_PADDING_DIEM : undefined);
    }
    setDiemOpen(next);
  };

  const handleNgayOpenChange = (next: boolean) => {
    if (next) {
      setNgayWidth(ngayTriggerRef.current ? ngayTriggerRef.current.offsetWidth - POPOVER_PADDING_NGAY : undefined);
    }
    setNgayOpen(next);
  };

  const diemOptions = diemThamGiaOptions.filter((option) => option.id !== diem.id);

  const diemPopoverContent = (
    <ul className="customize-options open-tour-detail-popover-diem" style={{ width: diemWidth }}>
      {diemOptions.map((option) => (
        <li key={option.id}>
          <button
            type="button"
            className="customize-point"
            onClick={() => {
              onDiemChange(option);
              setDiemOpen(false);
            }}
          >
            <span className="customize-point-weekday">{option.thu}</span>
            <span className="customize-point-city">{option.noi}</span>
            <span className="customize-point-time">{option.gio}</span>
          </button>
        </li>
      ))}
    </ul>
  );

  const ngayPopoverContent = (
    <div className="open-tour-detail-popover-ngay" style={{ width: ngayWidth }}>
      <DatePickerPanel
        month={thang}
        selected={ngay}
        isDeparture={isNgayThamGiaHopLe}
        canPrev={thang.isAfter(dayjs().startOf("month"), "month")}
        canNext={thang.isBefore(dayjs().add(3, "year"), "month")}
        bordered={false}
        selectedColor="#000"
        onSelect={(date) => {
          onNgayChange(date);
          setNgayOpen(false);
        }}
        onMonthChange={setThang}
      />
    </div>
  );

  return (
    <section className="open-tour-detail-create" aria-label="Tạo tour">
      <header className="open-tour-detail-create-head">
        <CalendarDays size={22} aria-hidden="true" />
        <span>{t("s2_taoTour")}</span>
      </header>

      <div className="open-tour-detail-create-body">
        <div className="open-tour-detail-cell">
          <span className="open-tour-detail-label">{t("s2_diemThamGia")}</span>
          <Popover
            content={diemPopoverContent}
            trigger="click"
            open={diemOpen}
            onOpenChange={handleDiemOpenChange}
            placement="bottomLeft"
            arrow={false}
            classNames={{ root: "open-tour-detail-field-popover open-tour-detail-field-popover-diem" }}
            destroyTooltipOnHide
          >
            <div
              ref={diemTriggerRef}
              className="open-tour-detail-pickup"
              role="button"
              tabIndex={0}
              aria-haspopup="true"
              aria-expanded={diemOpen}
            >
              <b>{diem.thu}</b>
              <span className="open-tour-detail-pickup-place">{diem.noi || diemKhoiHanh}</span>
              <span className="open-tour-detail-pickup-time">{diem.gio}</span>
            </div>
          </Popover>
        </div>

        <div className="open-tour-detail-cell">
          <span className="open-tour-detail-label">{t("s2_ngayThamGia")}</span>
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
            <button
              ref={ngayTriggerRef}
              type="button"
              className="open-tour-detail-field"
              aria-haspopup="true"
              aria-expanded={ngayOpen}
            >
              {formatNgayThamGia(ngay)}
            </button>
          </Popover>
        </div>

        <div className="open-tour-detail-cell open-tour-detail-cell-khach">
          <span className="open-tour-detail-label">{t("s2_soHanhKhach")}</span>
          <div className="open-tour-detail-khach">
            {([
              { key: "nguoiLon", nhan: t("s2_nguoiLon"), min: 1, max: TONG_TOI_DA - khach.treEm },
              { key: "treEm", nhan: t("s2_treEm"), min: 0, max: TONG_TOI_DA - khach.nguoiLon },
              { key: "treDuoi2", nhan: t("s2_treDuoi2"), min: 0, max: 99 },
            ] as const).map(({ key, nhan, min, max }) => (
              <div className="open-tour-detail-khach-row" key={key}>
                <span className="open-tour-detail-khach-label">{nhan}</span>
                {/* Vòng 12 (AC-47) — `min`/`max` để antd tự chặn (display khớp state, không
                    lệch khi bấm +/-); `clampKhach` là lưới an toàn cho ca liên trường. */}
                <InputNumber
                  min={min}
                  max={max}
                  value={khach[key]}
                  aria-label={nhan}
                  parser={(displayValue) => {
                    const digits = (displayValue ?? "").replace(/[^\d]/g, "");
                    return digits === "" ? min : Number(digits);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "-" || e.key === "Subtract") e.preventDefault();
                  }}
                  onChange={(val) =>
                    onKhachChange(clampKhach({ ...khach, [key]: typeof val === "number" ? val : min }))
                  }
                  className="open-tour-detail-khach-input"
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/** Popup C30 (AC-34) mở bằng hover trên desktop (≥768px), tap trên điện thoại
 * (<768px, không có hover thật) — cùng một component, chỉ khác trigger theo điểm
 * gãy đã chốt (`DESIGN-SYSTEM.md §2.4`, `DECISIONS.md` 2026-08-28). */
function useIsDesktop(breakpoint = 768) {
  const [isDesktop, setIsDesktop] = useState(
    () => typeof window !== "undefined" && window.innerWidth >= breakpoint,
  );
  useEffect(() => {
    const mql = window.matchMedia(`(min-width: ${breakpoint}px)`);
    const onChange = () => setIsDesktop(mql.matches);
    onChange();
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, [breakpoint]);
  return isDesktop;
}

/** Điểm dừng (`DiemDung`, chỉ có {ten, maQuocGia}) không có FK sang `NgayLichTrinh`
 * — tra chéo theo tên chuỗi con, đúng pattern đã dùng ở `toDiemThamGiaOptions()`
 * (`DECISIONS.md` 2026-08-26: "tra chéo theo tên chuỗi con... lấy ngày đầu tiên khớp").
 * KHÁC `toDiemThamGiaOptions()` ở một chỗ: `diemDung` là một DANH SÁCH THEO THỨ TỰ hành
 * trình (không phải option rời), và tour khứ hồi luôn có tên trùng ở điểm đầu/cuối (vd
 * "Nagoya" mở đầu VÀ kết thúc) — "lấy ngày đầu tiên khớp" cho MỌI điểm trùng tên sẽ luôn
 * gán điểm dừng cuối cùng vào Ngày 1 (sai, dogfood newbie 2026-08-28 bắt được qua browser
 * thật). Sửa bằng con trỏ tiến dần: điểm dừng sau tìm từ vị trí điểm dừng trước đó trở đi
 * trước, hết danh sách mới vòng lại từ đầu — điểm trùng tên đầu tiên vẫn khớp ngày đầu
 * tiên (không đổi hành vi cũ), điểm trùng tên sau đó khớp đúng ngày sau trong hành trình. */
function ganNgayLichTrinhChoDanhSachDiemDung(
  diemDung: { ten: string }[],
  lichTrinh: NgayLichTrinh[],
): (NgayLichTrinh | null)[] {
  let viTriTiep = 0;
  return diemDung.map((diem) => {
    const tenHoa = diem.ten.toUpperCase();
    for (let i = viTriTiep; i < lichTrinh.length; i++) {
      if (lichTrinh[i].tieuDe.toUpperCase().includes(tenHoa)) {
        viTriTiep = i + 1;
        return lichTrinh[i];
      }
    }
    // Không còn ngày nào phía trước chưa dùng — lùi lại tìm ngày GẦN CON TRỎ NHẤT
    // (không phải ngày đầu tiên trong toàn bộ lịch trình) — vd điểm cuối "Nagoya" của
    // tour khứ hồi phải khớp Ngày 4 (gần cuối), không phải Ngày 1 (điểm khởi hành).
    for (let i = viTriTiep - 1; i >= 0; i--) {
      if (lichTrinh[i].tieuDe.toUpperCase().includes(tenHoa)) {
        return lichTrinh[i];
      }
    }
    return null;
  });
}

function StopPopoverContent({ ngay }: { ngay: NgayLichTrinh }) {
  const anh = imageUrl(ngay.anhUrl);
  const mocDauNgay = ngay.mocGio[0];
  return (
    <div className="open-tour-detail-stop-popover">
      {anh && <img src={anh} alt={ngay.tieuDe} />}
      <div className="open-tour-detail-stop-popover-title">{ngay.tieuDe}</div>
      {mocDauNgay && (
        <div className="open-tour-detail-stop-popover-moc">
          <span className="time">{mocDauNgay.gio}</span>
          <span className="activity">{mocDauNgay.hoatDong}</span>
        </div>
      )}
    </div>
  );
}

function StopsColumn({ apiTour }: { apiTour: ApiTourState }) {
  const { t } = useTranslate();
  const isDesktop = useIsDesktop();
  const lichTrinh = apiTour.status === "ok" ? apiTour.data.lichTrinh : EMPTY_LICH_TRINH;
  const diemDung = apiTour.status === "ok" ? apiTour.data.diemDung : [];
  const ganNgayLichTrinh = ganNgayLichTrinhChoDanhSachDiemDung(diemDung, lichTrinh);

  return (
    <section className="open-tour-detail-card open-tour-detail-stops" aria-label="Điểm dừng">
      <header className="open-tour-detail-card-head">
        <Bus size={22} aria-hidden="true" />
        <span>{t("s2_diemDung")}</span>
      </header>
      <div className="open-tour-detail-stops-body">
        <ol
          className={
            apiTour.status === "error" || (apiTour.status === "ok" && apiTour.data.diemDung.length === 0)
              ? "open-tour-detail-stops-list is-empty"
              : "open-tour-detail-stops-list"
          }
        >
          {apiTour.status === "loading" &&
            Array.from({ length: 5 }).map((_, i) => (
              <li className="is-skeleton" aria-hidden="true" key={i} />
            ))}

          {apiTour.status === "error" && (
            <li className="open-tour-detail-stops-empty">{t("s2_khongTheTaiDuLieu")}</li>
          )}

          {apiTour.status === "ok" && apiTour.data.diemDung.length === 0 && (
            <li className="open-tour-detail-stops-empty">{t("s2_chuaCoDiemDung")}</li>
          )}

          {apiTour.status === "ok" &&
            apiTour.data.diemDung.map((diem, i) => {
              const ngayKhop = ganNgayLichTrinh[i] ?? null;
              if (!ngayKhop) {
                return (
                  <li key={`${diem.ten}-${i}`}>
                    {diem.ten}
                  </li>
                );
              }
              return (
                <li key={`${diem.ten}-${i}`} className="open-tour-detail-stop-item">
                  <Popover
                    content={<StopPopoverContent ngay={ngayKhop} />}
                    trigger={isDesktop ? ["hover", "click"] : "click"}
                    placement={isDesktop ? "right" : "bottom"}
                    arrow={false}
                    classNames={{
                      root: isDesktop
                        ? "open-tour-detail-stop-popover-root"
                        : "open-tour-detail-stop-popover-root open-tour-detail-stop-popover-root-sheet",
                    }}
                    destroyTooltipOnHide
                  >
                    <span className="open-tour-detail-stop-name" role="button" tabIndex={0} onKeyDown={moPopupBangBanPhim}>
                      {diem.ten}
                    </span>
                  </Popover>
                </li>
              );
            })}
        </ol>
      </div>
    </section>
  );
}

function TripColumn({
  tourId,
  apiTour,
  diem,
  ngay,
  khach,
}: {
  tourId: string;
  apiTour: ApiTourState;
  diem: DiemThamGia;
  ngay: Dayjs;
  khach: Khach;
}) {
  const navigate = useNavigate();
  const { t } = useTranslate();
  const { formatGia } = useCurrency();
  const isLoading = apiTour.status === "loading";
  const isOk = apiTour.status === "ok";
  const tourData = isOk ? apiTour.data : null;

  const chieu = tourData ? tourData.hanhTrinh : "";
  const coDau = tourData?.diemDung[0]?.maQuocGia;
  const coCuoi = tourData?.diemDung[tourData.diemDung.length - 1]?.maQuocGia;

  const thoiGian = tourData
    ? `${ngay.format("D [tháng] M, YYYY")} - ${ngay.add(tourData.soNgay - 1, "day").format("D [tháng] M, YYYY")}`
    : "";
  const soNgay = tourData ? `${tourData.soNgay} Ngày` : "";
  // Vòng 11 (AC-44) — CHI PHÍ = Σ(số lượng loại × giá loại). Giá hiển thị chỉ để tham
  // khảo — backend luôn tính lại (KhachBreakdown.tongGia).
  const tongTienKhach = tourData
    ? tourData.giaCoBanPerKhach * khach.nguoiLon +
      tourData.giaTreEm * khach.treEm +
      tourData.giaTreDuoi2 * khach.treDuoi2
    : 0;
  const chiPhi = tourData ? formatGia(tongTienKhach) : "";
  const breakdownText = [
    `${khach.nguoiLon} ${t("s2_nguoiLon").toLowerCase()}`,
    khach.treEm > 0 ? `${khach.treEm} ${t("s2_treEm").toLowerCase()}` : null,
    khach.treDuoi2 > 0 ? `${khach.treDuoi2} ${t("s2_treDuoi2").toLowerCase()}` : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const khachHopLe = khach.nguoiLon >= 1 && khach.nguoiLon + khach.treEm <= TONG_TOI_DA;

  return (
    <section className="open-tour-detail-card open-tour-detail-trip" aria-label="Chuyến đi của bạn">
      <div className="open-tour-detail-trip-row">
        <span className="open-tour-detail-label">
          {t("s2_chuyenDiCuaBan")}{" "}
          <span className="open-tour-detail-label-action">
            [ <Link to={`/customize-tour/${tourId}`}>{t("s2_tuyChinh")}</Link> ]
          </span>
        </span>
        <span className="open-tour-detail-trip-route">
          {isLoading ? (
            <span className="open-tour-detail-skeleton-text" style={{ width: 140, height: 18 }} />
          ) : (
            <>
              {coDau && <FlagIcon className="open-tour-detail-flag" code={coDau} />}
              {chieu}
              {coCuoi && <FlagIcon className="open-tour-detail-flag" code={coCuoi} />}
            </>
          )}
        </span>
      </div>

      {[
        { nhan: t("s2_thoiGian"), giaTri: thoiGian, skeletonWidth: 150 },
        { nhan: t("s2_soNgay"), giaTri: soNgay, skeletonWidth: 70 },
        { nhan: t("s2_soHanhKhach"), giaTri: breakdownText, skeletonWidth: 0 },
      ].map((hang) => (
        <div className="open-tour-detail-trip-row open-tour-detail-trip-fact" key={hang.nhan}>
          <span className="open-tour-detail-label">{hang.nhan}</span>
          <span className="open-tour-detail-trip-value">
            {isLoading && hang.skeletonWidth > 0 ? (
              <span className="open-tour-detail-skeleton-text" style={{ width: hang.skeletonWidth, height: 16 }} />
            ) : (
              hang.giaTri
            )}
          </span>
        </div>
      ))}

      <button type="button" className="open-tour-detail-trip-row is-action">
        <ChevronRight size={18} aria-hidden="true" />
        <span className="open-tour-detail-label">{t("s2_tuyenDuong")}</span>
      </button>

      <div className="open-tour-detail-trip-row">
        <span className="open-tour-detail-label">{t("s2_chiPhi")}</span>
        <span className="open-tour-detail-trip-price">
          {isLoading ? (
            <span className="open-tour-detail-skeleton-text" style={{ width: 110, height: 26 }} />
          ) : (
            chiPhi
          )}
        </span>
      </div>

      <div className="open-tour-detail-trip-row is-submit">
        <button
          type="button"
          className="open-tour-detail-pay"
          disabled={!khachHopLe}
          onClick={() => {
            // Vòng 6 — trước đó nút này không có xử lý gì (nút chết trên trang sống,
            // DECISIONS.md 2026-08-27 "Nối lại nút Thanh toán"). Chỉ điều hướng, KHÔNG
            // gọi API ở đây — tạo YeuCauDatTourTuyChinh + DonHang dồn về đúng lúc
            // "Xác nhận thanh toán" ở ThanhToanPage (tránh bản ghi mồ côi nếu khách rời
            // trang giữa chừng).
            const params = new URLSearchParams({
              tourId,
              ngayLichTrinhId: diem.ngayLichTrinhId,
              ngayThamGia: ngay.format("YYYY-MM-DD"),
              soNguoiLon: String(khach.nguoiLon),
              soTreEm: String(khach.treEm),
              soTreDuoi2: String(khach.treDuoi2),
            });
            navigate(`/thanh-toan?${params.toString()}`);
          }}
        >
          {t("s2_thanhToan")}
        </button>
      </div>
    </section>
  );
}

export default function OpenTourDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { t } = useTranslate();
  const TABS = useTabs();
  const [tab, setTab] = useState<TabKey>("lichtrinh");
  const isDesktopTab = useIsDesktop();
  const [apiTour, setApiTour] = useState<ApiTourState>({ status: "loading" });
  const [ngay, setNgay] = useState<Dayjs>(() => NGAY_THAM_GIA_MIN_DATE);
  const [khach, setKhach] = useState<Khach>(KHACH_MAC_DINH);

  function loadApiTour() {
    if (!id) return;
    setApiTour({ status: "loading" });
    fetchTourDetail(id)
      .then((data) => setApiTour({ status: "ok", data }))
      .catch((err) =>
        setApiTour({ status: err instanceof LoiTourApi && (err.status === 404 || err.status === 400) ? "notfound" : "error" }),
      );
  }

  useEffect(loadApiTour, [id]);

  const tenTuyen = apiTour.status === "ok" ? apiTour.data.tenTuyen : "";
  const banner = apiTour.status === "ok" ? imageUrl(apiTour.data.anhHanhTrinhUrl) : undefined;
  const poster = apiTour.status === "ok" ? imageUrl(apiTour.data.anhUrl) : undefined;
  const diemKhoiHanh = apiTour.status === "ok" ? apiTour.data.diemKhoiHanh : undefined;
  const diemThamGia = apiTour.status === "ok" ? apiTour.data.diemThamGia : undefined;
  const lichTrinh = apiTour.status === "ok" ? apiTour.data.lichTrinh : EMPTY_LICH_TRINH;
  const ngayDauTien = apiTour.status === "ok" ? apiTour.data.lichTrinh[0] : undefined;
  const thuMacDinh = nhanNgayNgan(ngayDauTien, "");
  const gioMacDinh = ngayDauTien?.mocGio[0]?.gio ?? "";

  // diem (điểm tham gia) — nâng lên đây (vòng 6) từ chỗ trước đó là state nội bộ của
  // CreateTourCard, vì TripColumn (nút "Thanh toán") cũng cần đúng lựa chọn này để gửi
  // ngayLichTrinhId khi tạo đơn hàng. Reset về option đầu tiên mỗi khi dữ liệu tour đổi,
  // giữ nguyên hành vi cũ.
  const diemThamGiaOptions = toDiemThamGiaOptions(diemThamGia, diemKhoiHanh, lichTrinh, thuMacDinh, gioMacDinh);
  const [diem, setDiem] = useState<DiemThamGia>(diemThamGiaOptions[0]);
  useEffect(() => {
    setDiem(diemThamGiaOptions[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [diemThamGia, diemKhoiHanh, lichTrinh, thuMacDinh, gioMacDinh]);

  // Vòng 12 (AC-48) — tour không tồn tại: khuôn riêng, KHÔNG nút "Thử lại" (vô nghĩa),
  // có link về danh sách. Lỗi tải (mạng/server) vẫn đi nhánh cũ bên dưới.
  if (apiTour.status === "notfound") {
    return (
      <div className="container open-tour-detail-notfound">
        <p>{t("s2_khongTimThayTour")}</p>
        <Link className="open-tour-detail-notfound-back" to="/">
          ← {t("s2_veDanhSachTour")}
        </Link>
      </div>
    );
  }

  return (
    <div className="open-tour-detail-page" style={{ "--route-color": routeColor(tenTuyen) } as React.CSSProperties}>
      <div
        className={
          banner
            ? "open-tour-detail-banner"
            : apiTour.status === "loading"
            ? "open-tour-detail-banner is-skeleton"
            : "open-tour-detail-banner is-empty"
        }
      >
        {banner && <img src={banner} alt={tenTuyen ? `Ảnh ${tenTuyen}` : "Ảnh tour"} />}
      </div>

      <div className="container open-tour-detail-body">
        <CreateTourCard
          diemKhoiHanh={diemKhoiHanh}
          diemThamGia={diemThamGia}
          lichTrinh={lichTrinh}
          thuMacDinh={thuMacDinh}
          gioMacDinh={gioMacDinh}
          diem={diem}
          onDiemChange={setDiem}
          ngay={ngay}
          onNgayChange={setNgay}
          khach={khach}
          onKhachChange={setKhach}
        />

        <div className="open-tour-detail-layout">
          <div className="open-tour-detail-main">
            <div className="open-tour-detail-top-row">
              <StopsColumn apiTour={apiTour} />

              <section
                className={
                  poster
                    ? "open-tour-detail-card open-tour-detail-poster"
                    : apiTour.status === "loading"
                    ? "open-tour-detail-card open-tour-detail-poster is-skeleton"
                    : "open-tour-detail-card open-tour-detail-poster is-empty"
                }
              >
                {poster ? (
                  <img src={poster} alt={tenTuyen ? `Poster ${tenTuyen}` : "Poster tour"} />
                ) : apiTour.status === "loading" ? null : (
                  <span className="open-tour-detail-poster-empty">{t("s2_posterTuyen")}</span>
                )}
              </section>
            </div>

            <div className="open-tour-detail-tabs" role="tablist" aria-label="Nội dung tour">
              {TABS.map(({ ma, nhan, Icon }) => (
                <button
                  key={ma}
                  type="button"
                  role="tab"
                  aria-selected={tab === ma}
                  className={tab === ma ? "open-tour-detail-tab is-active" : "open-tour-detail-tab"}
                  onClick={() => setTab(ma)}
                >
                  <Icon size={20} aria-hidden="true" />
                  {nhan}
                </button>
              ))}
            </div>

            <div className="open-tour-detail-panel" role="tabpanel">
              {tab === "lichtrinh" && (
                <div className="open-tour-detail-itinerary">
                  {apiTour.status === "loading" &&
                    Array.from({ length: 2 }).map((_, i) => (
                      <article className="open-tour-detail-day is-skeleton" aria-hidden="true" key={i}>
                        <div className="open-tour-detail-day-photo" />
                        <div className="open-tour-detail-strip" />
                        <div className="open-tour-detail-day-body">
                          <div className="open-tour-detail-text">
                            <h3 />
                          </div>
                        </div>
                      </article>
                    ))}

                  {apiTour.status === "error" && (
                    <div className="open-tour-detail-state">
                      <p>{t("s2_khongTheTaiLichTrinh")}</p>
                    </div>
                  )}

                  {apiTour.status === "ok" && apiTour.data.lichTrinh.length === 0 && (
                    <div className="open-tour-detail-state">
                      <p>{t("s2_chuaCoLichTrinh")}</p>
                    </div>
                  )}

                  {apiTour.status === "ok" &&
                    apiTour.data.lichTrinh.map((ngay) => {
                      const anh = imageUrl(ngay.anhUrl);
                      return (
                        <article className="open-tour-detail-day" key={ngay.id}>
                          <div className={anh ? "open-tour-detail-day-photo" : "open-tour-detail-day-photo is-empty"}>
                            {anh && <img src={anh} alt={ngay.tieuDe} />}
                          </div>
                          <div className="open-tour-detail-strip">{`Ngày ${ngay.thuTuNgay}`}</div>
                          <div className="open-tour-detail-day-body">
                            <div className="open-tour-detail-text">
                              <Popover
                                content={<StopPopoverContent ngay={ngay} />}
                                trigger={isDesktopTab ? ["hover", "click"] : "click"}
                                placement={isDesktopTab ? "right" : "bottom"}
                                arrow={false}
                                classNames={{
                                  root: isDesktopTab
                                    ? "open-tour-detail-stop-popover-root"
                                    : "open-tour-detail-stop-popover-root open-tour-detail-stop-popover-root-sheet",
                                }}
                                destroyTooltipOnHide
                              >
                                <h3 className="open-tour-detail-day-title" role="button" tabIndex={0} onKeyDown={moPopupBangBanPhim}>
                                  {ngay.tieuDe}
                                </h3>
                              </Popover>
                            </div>
                            <div className="open-tour-detail-timeline">
                              {ngay.mocGio.map((m, idx) => (
                                <div className="open-tour-detail-timeline-item" key={idx}>
                                  <div className="time">{m.gio}</div>
                                  <div className="activity">
                                    {m.hoatDong}
                                    {m.ghiChu && <div className="note">{m.ghiChu}</div>}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </article>
                      );
                    })}
                </div>
              )}

              {tab === "diemthamquan" && (
                <>
                  {apiTour.status === "error" && (
                    <div className="open-tour-detail-state">
                      <p>{t("s2_khongTheTaiDiemThamQuan")}</p>
                    </div>
                  )}

                  {apiTour.status === "ok" && apiTour.data.diemThamQuan.length === 0 && (
                    <div className="open-tour-detail-state">
                      <p>{t("s2_chuaCoDiemThamQuan")}</p>
                    </div>
                  )}

                  {(apiTour.status === "loading" || (apiTour.status === "ok" && apiTour.data.diemThamQuan.length > 0)) && (
                    <div className="open-tour-detail-attraction-grid">
                      {apiTour.status === "loading" &&
                        Array.from({ length: 3 }).map((_, i) => (
                          <article className="open-tour-detail-attraction-card is-skeleton" aria-hidden="true" key={i}>
                            <div className="open-tour-detail-attraction-photo" />
                            <div className="open-tour-detail-attraction-body">
                              <h3 />
                              <p className="open-tour-detail-attraction-desc" />
                              <span className="open-tour-detail-attraction-price" />
                            </div>
                          </article>
                        ))}

                      {apiTour.status === "ok" &&
                        apiTour.data.diemThamQuan.map((diem, idx) => {
                          const anh = imageUrl(diem.anhUrl);
                          return (
                            <article className="open-tour-detail-attraction-card" key={idx}>
                              <div className={anh ? "open-tour-detail-attraction-photo" : "open-tour-detail-attraction-photo is-empty"}>
                                {anh && <img src={anh} alt={diem.ten} />}
                              </div>
                              <div className="open-tour-detail-attraction-body">
                                <h3>{diem.ten}</h3>
                                {diem.moTa && <p className="open-tour-detail-attraction-desc">{diem.moTa}</p>}
                                {diem.thongTin && <p className="open-tour-detail-attraction-info">{diem.thongTin}</p>}
                                {diem.gia && <span className="open-tour-detail-attraction-price">{diem.gia}</span>}
                              </div>
                            </article>
                          );
                        })}
                    </div>
                  )}
                </>
              )}

              {tab === "banggia" && (
                <div className="open-tour-detail-price">
                  {apiTour.status === "loading" &&
                    Array.from({ length: 3 }).map((_, i) => (
                      <section className="open-tour-detail-price-section is-skeleton" aria-hidden="true" key={i}>
                        <div className="open-tour-detail-strip" />
                        <div className="open-tour-detail-price-body">
                          <div className="open-tour-detail-text">
                            <h3 />
                            <p />
                            <p />
                          </div>
                        </div>
                      </section>
                    ))}

                  {apiTour.status === "error" && (
                    <div className="open-tour-detail-state">
                      <p>{t("s2_khongTheTaiBangGia")}</p>
                    </div>
                  )}

                  {apiTour.status === "ok" && apiTour.data.bangGia.length === 0 && (
                    <div className="open-tour-detail-state">
                      <p>{t("s2_chuaCoBangGia")}</p>
                    </div>
                  )}

                  {apiTour.status === "ok" &&
                    apiTour.data.bangGia.map((muc, idx) => (
                      <section className="open-tour-detail-price-section" key={idx}>
                        <div className="open-tour-detail-strip">{muc.tieuDe}</div>
                        <div className="open-tour-detail-price-body">
                          <TextBlock khoi={{ tieuDe: muc.noiDungTieuDe, doanVan: muc.noiDungDoanVan }} />
                        </div>
                      </section>
                    ))}
                </div>
              )}
            </div>
          </div>

          <aside className="open-tour-detail-sidebar">
            <TripColumn tourId={id ?? ""} apiTour={apiTour} diem={diem} ngay={ngay} khach={khach} />
          </aside>
        </div>
      </div>
    </div>
  );
}
