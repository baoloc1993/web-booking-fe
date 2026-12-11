import type { CountryCode } from "../../components/FlagIcon";

export type Flag = CountryCode;

export type DiemDung = { ten: string; co: Flag };

export type KhoiVanBan = { tieuDe: string; doanVan: string[] };

export type NgayLichTrinh = KhoiVanBan & { nhanNgay: string; anhUrl: string };

export type DiemThamQuan = {
  ten: string;
  moTa: string;
  thongTin: string;
  gia: string;
  anhUrl: string;
};

export type MucBangGia = { tieuDe: string; noiDung: KhoiVanBan };

// ngayLichTrinhId (vòng 6) — NgayLichTrinh thật khớp với điểm này, dùng khi tạo đơn hàng
// (POST /api/don-hang cần ngayLichTrinhId là UUID thật, không phải chuỗi tổng hợp `id`
// ở trên vốn chỉ để React key). Rỗng "" nếu tour không có lịch trình nào (ca biên hiếm).
export type DiemThamGia = { id: string; thu: string; noi: string; gio: string; ngayLichTrinhId: string };

export type LichNgayThamGia = { ngayHopLe: string[]; thangNhoNhat: string; thangLonNhat: string };

export type TourDatCho = {
  slug: string;
  tenTuyen: string;
  bannerUrl: string;
  posterUrl: string;
  diemThamGia: { thu: string; noi: string; gio: string };
  ngayThamGia: string;
  soHanhKhach: number;
  diemDung: DiemDung[];
  chuyenDi: {
    chieu: string;
    coDau: Flag;
    coCuoi: Flag;
    thoiGian: string;
    soNgay: string;
    soHanhKhach: string;
    chiPhi: string;
  };
  lichTrinh: NgayLichTrinh[];
  diemThamQuanList: DiemThamQuan[];
  bangGia: MucBangGia[];
};

const ANH_POSTER = "/images/bookingpage/poster.png";
const ANH_MAU = "/images/bookingpage/anh-mau.png";

const DIEM_DUNG: DiemDung[] = [
  { ten: "Frankfurt", co: "de" },
  { ten: "Bonn", co: "de" },
  { ten: "Cologne", co: "de" },
  { ten: "Amsterdam", co: "nl" },
  { ten: "Zaanse Schans", co: "nl" },
  { ten: "Amsterdam", co: "nl" },
  { ten: "Brussels", co: "be" },
  { ten: "Paris", co: "fr" },
  { ten: "Versailles", co: "fr" },
  { ten: "Paris", co: "fr" },
  { ten: "Reims", co: "fr" },
  { ten: "Luxembourg", co: "lu" },
  { ten: "Trier", co: "de" },
  { ten: "Koblenz", co: "de" },
  { ten: "Rudesheim am Rhein", co: "de" },
  { ten: "Frankfurt", co: "de" },
];

const LICH_TRINH: NgayLichTrinh[] = [
  {
    nhanNgay: "Thứ hai",
    tieuDe: "Frankfurt - Bonn - Cologne - Amsterdam (500 km)",
    doanVan: [
      "Xe đón đoàn tại điểm tập trung ở Frankfurt lúc 08:30, khởi hành dọc thung lũng sông Rhine về hướng Bonn — thành phố quê hương của Beethoven.",
      "Dừng chân tại Cologne tham quan nhà thờ chính toà Kölner Dom, công trình Gothic cao 157 m đã mất hơn sáu thế kỷ để hoàn thành.",
      "Buổi chiều tiếp tục hành trình qua biên giới Hà Lan, nhận phòng khách sạn tại Amsterdam và tự do khám phá khu phố cổ ven kênh đào.",
    ],
    anhUrl: ANH_MAU,
  },
  {
    nhanNgay: "Thứ ba",
    tieuDe: "Amsterdam - Zaanse Schans - Brussels (250 km)",
    doanVan: [
      "Sáng khởi hành đi Zaanse Schans, làng cối xay gió truyền thống bên bờ sông Zaan với các xưởng làm guốc gỗ và phô mai còn hoạt động.",
      "Quay lại Amsterdam cho hành trình thuyền kênh đào một giờ, đi qua những dãy nhà nghiêng đặc trưng thế kỷ 17.",
      "Chiều di chuyển sang Brussels, dạo Grand Place và ghé tượng Manneken Pis trước khi nhận phòng.",
    ],
    anhUrl: ANH_MAU,
  },
  {
    nhanNgay: "Thứ tư",
    tieuDe: "Brussels - Paris - Versailles (320 km)",
    doanVan: [
      "Rời Brussels đi Paris, trên đường dừng nghỉ tại Reims — kinh đô của vùng rượu vang Champagne.",
      "Đến Paris đầu giờ chiều, tham quan bên ngoài tháp Eiffel và đại lộ Champs-Élysées.",
      "Ngày hôm sau dành trọn cho cung điện Versailles cùng khu vườn Pháp rộng 800 hecta.",
    ],
    anhUrl: ANH_MAU,
  },
];

const DIEM_THAM_QUAN: DiemThamQuan[] = [
  {
    ten: "Chateau de Versailles",
    moTa: "Cung điện hoàng gia Pháp cùng Phòng Gương và khu vườn kiểu Pháp rộng 800 hecta.",
    thongTin: [
      "from 1st April to 31 October:35€",
      "from 1st November to 31st March:25€",
      "https://billetterie.chateauversailles.fr/palace-ticket-visite-chateau-css5-chateauversailles-lgen-pg51-ei755927.html",
      "Visit time: 14:00 – 14:30pm",
    ].join("\n"),
    gia: "€25",
    anhUrl: ANH_MAU,
  },
  {
    ten: "Kölner Dom",
    moTa: "Nhà thờ chính toà Gothic của Cologne, di sản UNESCO, tháp cao 157 m.",
    thongTin: ["Vào cửa chính: miễn phí", "Leo tháp Nam: 8€", "Visit time: 10:00 – 11:30am"].join("\n"),
    gia: "€8",
    anhUrl: ANH_MAU,
  },
  {
    ten: "Rijksmuseum",
    moTa: "Bảo tàng quốc gia Hà Lan, nơi trưng bày Đêm tuần tra của Rembrandt.",
    thongTin: ["Người lớn: 25€", "Dưới 18 tuổi: miễn phí", "Visit time: 09:00 – 12:00am"].join("\n"),
    gia: "€25",
    anhUrl: ANH_MAU,
  },
  {
    ten: "Zaanse Schans",
    moTa: "Làng cối xay gió bên sông Zaan với xưởng guốc gỗ và phô mai còn hoạt động.",
    thongTin: ["Vào làng: miễn phí", "Vé tổ hợp cối xay gió: 18€", "Visit time: 09:30 – 11:30am"].join("\n"),
    gia: "€18",
    anhUrl: ANH_MAU,
  },
  {
    ten: "Grand Place Brussels",
    moTa: "Quảng trường trung tâm Brussels, được UNESCO công nhận năm 1998.",
    thongTin: ["Tham quan quảng trường: miễn phí", "Bảo tàng Thành phố: 10€", "Visit time: 16:00 – 17:00pm"].join("\n"),
    gia: "€10",
    anhUrl: ANH_MAU,
  },
  {
    ten: "Tour Eiffel",
    moTa: "Biểu tượng của Paris, cao 330 m, ba tầng quan sát toàn cảnh thành phố.",
    thongTin: ["Thang máy lên đỉnh: 29,40€", "Thang bộ tầng 2: 11,80€", "Visit time: 15:00 – 17:00pm"].join("\n"),
    gia: "€29",
    anhUrl: ANH_MAU,
  },
  {
    ten: "Cathédrale de Reims",
    moTa: "Nơi đăng quang của các vị vua Pháp suốt hơn một nghìn năm.",
    thongTin: ["Vào cửa: miễn phí", "Tháp chuông: 8€", "Visit time: 11:00 – 12:00am"].join("\n"),
    gia: "€8",
    anhUrl: ANH_MAU,
  },
  {
    ten: "Casemates du Bock",
    moTa: "Hệ thống hầm phòng thủ trong lòng đá của thành phố Luxembourg.",
    thongTin: ["Người lớn: 8€", "Trẻ em 4-12 tuổi: 4€", "Visit time: 10:00 – 11:00am"].join("\n"),
    gia: "€8",
    anhUrl: ANH_MAU,
  },
  {
    ten: "Porta Nigra",
    moTa: "Cổng thành La Mã bằng đá sa thạch tại Trier, xây từ thế kỷ thứ 2.",
    thongTin: ["Người lớn: 4€", "Vé gia đình: 10€", "Visit time: 13:30 – 14:30pm"].join("\n"),
    gia: "€4",
    anhUrl: ANH_MAU,
  },
];

const BANG_GIA: MucBangGia[] = [
  {
    tieuDe: "Chi tiết giá",
    noiDung: {
      tieuDe: "Giá trọn gói cho 7 ngày, tính trên mỗi khách",
      doanVan: [
        "Khách ghép phòng đôi: €1163/khách. Phụ thu phòng đơn: €245 cho toàn hành trình.",
        "Trẻ em từ 4 đến 11 tuổi ngủ ghép cùng bố mẹ: €820/khách, không kèm giường phụ.",
        "Trẻ dưới 4 tuổi miễn phí phần dịch vụ xe, phụ huynh tự chi trả vé tham quan nếu có.",
      ],
    },
  },
  {
    tieuDe: "Giá bao gồm",
    noiDung: {
      tieuDe: "Những khoản đã nằm trong €1163",
      doanVan: [
        "Xe du lịch đời mới máy lạnh suốt hành trình, tài xế và nhiên liệu, phí cầu đường, phí vào thành phố.",
        "Sáu đêm khách sạn 3-4 sao ở trung tâm hoặc gần ga tàu điện, kèm bữa sáng.",
        "Hướng dẫn viên tiếng Việt đi cùng đoàn từ Frankfurt đến khi kết thúc tại Frankfurt.",
      ],
    },
  },
  {
    tieuDe: "Giá không bao gồm",
    noiDung: {
      tieuDe: "Các khoản khách tự chi trả",
      doanVan: [
        "Vé máy bay quốc tế, phí xin visa Schengen và bảo hiểm du lịch.",
        "Vé vào cửa các điểm tham quan liệt kê ở tab Điểm tham quan, bữa trưa và bữa tối.",
        "Chi tiêu cá nhân, hành lý quá cước và tiền tip cho tài xế, hướng dẫn viên.",
      ],
    },
  },
  {
    tieuDe: "Ghi chú",
    noiDung: {
      tieuDe: "Điều khoản cần đọc trước khi đặt",
      doanVan: [
        "Thứ tự điểm dừng có thể đổi tuỳ tình hình giao thông và giờ mở cửa, nhưng không cắt bớt điểm nào.",
        "Đặt cọc 30% khi xác nhận chỗ, thanh toán phần còn lại chậm nhất 21 ngày trước ngày khởi hành.",
        "Huỷ trước 30 ngày hoàn 100% tiền cọc; huỷ trong vòng 14 ngày không hoàn cọc.",
      ],
    },
  },
];

export const MOCK_TOUR_DO: TourDatCho = {
  slug: "tuyen-do",
  tenTuyen: "Tuyến Đỏ",
  bannerUrl: ANH_MAU,
  posterUrl: ANH_POSTER,
  diemThamGia: { thu: "Thứ tư", noi: "Warsaw", gio: "08:30" },
  ngayThamGia: "Thứ tư ngày 12 tháng 8, 2026",
  soHanhKhach: 1,
  diemDung: DIEM_DUNG,
  chuyenDi: {
    chieu: "Frankfurt - Frankfurt",
    coDau: "de",
    coCuoi: "de",
    thoiGian: "12 tháng 8, 2026 - 19 tháng 8, 2026",
    soNgay: "7 Ngày",
    soHanhKhach: "1",
    chiPhi: "€1163",
  },
  lichTrinh: LICH_TRINH,
  diemThamQuanList: DIEM_THAM_QUAN,
  bangGia: BANG_GIA,
};

/* ── Popover "Điểm tham gia" / "Ngày tham gia" trên OpenTourDetailPage ──────────
   Dữ liệu riêng cho open tour detail, KHÔNG dùng chung với customize-tour/mockCustomizeTour.ts
   — giá trị mặc định đang hiển thị (Warsaw / Thứ tư / 08:30 và ngày 12/8/2026) phải
   giữ nguyên y hệt hiện tại. */

/** Giá trị mặc định đang hiển thị — không đổi. */
export const SELECTED_DIEM_THAM_GIA: DiemThamGia = {
  id: "warsaw",
  thu: "Thứ tư",
  noi: "Warsaw",
  gio: "08:30",
  ngayLichTrinhId: "",
};

/** Các điểm khởi hành thay thế, lấy từ những thành phố đã có trong DIEM_DUNG (bỏ trùng). */
export const DIEM_THAM_GIA_OPTIONS: DiemThamGia[] = [
  { id: "frankfurt", thu: "Thứ hai", noi: "Frankfurt", gio: "07:00", ngayLichTrinhId: "" },
  { id: "bonn", thu: "Thứ hai", noi: "Bonn", gio: "09:15", ngayLichTrinhId: "" },
  { id: "cologne", thu: "Thứ hai", noi: "Cologne", gio: "10:30", ngayLichTrinhId: "" },
  { id: "amsterdam", thu: "Thứ ba", noi: "Amsterdam", gio: "08:00", ngayLichTrinhId: "" },
  { id: "brussels", thu: "Thứ tư", noi: "Brussels", gio: "09:15", ngayLichTrinhId: "" },
  { id: "paris", thu: "Thứ tư", noi: "Paris", gio: "14:00", ngayLichTrinhId: "" },
  { id: "versailles", thu: "Thứ năm", noi: "Versailles", gio: "09:00", ngayLichTrinhId: "" },
  { id: "reims", thu: "Thứ sáu", noi: "Reims", gio: "08:45", ngayLichTrinhId: "" },
  { id: "luxembourg", thu: "Thứ sáu", noi: "Luxembourg", gio: "13:20", ngayLichTrinhId: "" },
  { id: "trier", thu: "Thứ bảy", noi: "Trier", gio: "09:30", ngayLichTrinhId: "" },
  { id: "koblenz", thu: "Thứ bảy", noi: "Koblenz", gio: "11:00", ngayLichTrinhId: "" },
  { id: "rudesheim", thu: "Chủ nhật", noi: "Rudesheim am Rhein", gio: "08:30", ngayLichTrinhId: "" },
];

/** Ngày đang chọn mặc định — khớp tour.ngayThamGia hiện tại (12/8/2026), không đổi. */
export const NGAY_THAM_GIA_MAC_DINH = "2026-08-12";

/** Vài ngày khởi hành hợp lệ khác trong khoảng tháng 7-9/2026 để lịch không chỉ có 1 ngày chọn được. */
export const NGAY_THAM_GIA_CALENDAR: LichNgayThamGia = {
  ngayHopLe: ["2026-07-15", NGAY_THAM_GIA_MAC_DINH, "2026-08-19", "2026-09-02"],
  thangNhoNhat: "2026-07",
  thangLonNhat: "2026-09",
};
