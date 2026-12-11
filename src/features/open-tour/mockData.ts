const ANH_CHICAGO = "/images/opentour/chicago.png";
const ANH_DIEM_DEN_MAU = ANH_CHICAGO;
const ANH_HERO = "/images/opentour/background.png";

export type MockDestination = {
  id: string;
  thanhPho: string;
  soTour: string;
  vung: VungDiemDen;
  anhUrl: string;
};

export type VungDiemDen = "Hoa Kỳ" | "Châu Âu" | "Châu Á" | "Châu Úc" | "Châu Phi";

export const CAC_VUNG: VungDiemDen[] = ["Hoa Kỳ", "Châu Âu", "Châu Á", "Châu Úc", "Châu Phi"];

export type MockHeroSlide = {
  id?: string;
  ten: string;
  moTa: string;
  lichKhoiHanh: string;
  giaCapDoi: string;
  giaCaNhan: string;
  giaTreEm: string;
  ghiChu: string;
  anhUrl: string;
};

export const MOCK_HERO: MockHeroSlide[] = [
  {
    ten: "ITALIA",
    moTa: "Tour tham quan đất nước hình chiếc ủng 6 ngày",
    lichKhoiHanh: "Khởi hành thường xuyên trong năm 2026-2027 (thứ tư và thứ 6 hàng tuần)",
    giaCapDoi: "$658",
    giaCaNhan: "$298",
    giaTreEm: "$120",
    ghiChu: "Trước khi đăng ký vui lòng liên hệ chúng tôi contact@example.com để thêm thông tin và các điều kiện bổ xung",
    anhUrl: ANH_HERO,
  },
  {
    ten: "DemoTravel",
    moTa: "Hành trình 9 tuyến cố định xuyên châu Âu, khởi hành hằng tuần",
    lichKhoiHanh: "Khởi hành từ 28/3 đến 2/10/2026",
    giaCapDoi: "$658",
    giaCaNhan: "$298",
    giaTreEm: "$120",
    ghiChu: "Liên hệ 1900 0000 để được tư vấn lộ trình riêng",
    anhUrl: ANH_HERO,
  },

  {
    ten: "STour",
    moTa: "Tuyến ngắn 3-5 ngày, phù hợp nhóm nhỏ và gia đình",
    lichKhoiHanh: "Khởi hành thứ 4 và thứ 7 hằng tuần",
    giaCapDoi: "$420",
    giaCaNhan: "$210",
    giaTreEm: "$95",
    ghiChu: "Đặt trước 30 ngày giảm thêm 5%",
    anhUrl: "/tours/brand-hero.jpg",
  },
  {
    ten: "MiniTour",
    moTa: "Tour trong ngày quanh các thành phố lớn, có hướng dẫn viên tiếng Việt",
    lichKhoiHanh: "Khởi hành hằng ngày",
    giaCapDoi: "$180",
    giaCaNhan: "$95",
    giaTreEm: "$45",
    ghiChu: "Miễn phí trẻ dưới 5 tuổi đi cùng bố mẹ",
    anhUrl: "/tours/brand-hero.jpg",
  },
];

export const MOCK_DESTINATIONS: MockDestination[] = [
  { id: "chicago", thanhPho: "CHICAGO", soTour: "HIỆN CÓ 1 TOUR", vung: "Hoa Kỳ", anhUrl: ANH_DIEM_DEN_MAU },
  { id: "new-york", thanhPho: "NEW YORK", soTour: "HIỆN CÓ 4 TOUR", vung: "Hoa Kỳ", anhUrl: ANH_DIEM_DEN_MAU },
  { id: "los-angeles", thanhPho: "LOS ANGELES", soTour: "HIỆN CÓ 3 TOUR", vung: "Hoa Kỳ", anhUrl: ANH_DIEM_DEN_MAU },
  { id: "san-francisco", thanhPho: "SAN FRANCISCO", soTour: "HIỆN CÓ 2 TOUR", vung: "Hoa Kỳ", anhUrl: ANH_DIEM_DEN_MAU },
  { id: "las-vegas", thanhPho: "LAS VEGAS", soTour: "HIỆN CÓ 2 TOUR", vung: "Hoa Kỳ", anhUrl: ANH_DIEM_DEN_MAU },
  { id: "seattle", thanhPho: "SEATTLE", soTour: "HIỆN CÓ 1 TOUR", vung: "Hoa Kỳ", anhUrl: ANH_DIEM_DEN_MAU },

  { id: "paris", thanhPho: "PARIS", soTour: "HIỆN CÓ 6 TOUR", vung: "Châu Âu", anhUrl: ANH_DIEM_DEN_MAU },
  { id: "roma", thanhPho: "ROMA", soTour: "HIỆN CÓ 5 TOUR", vung: "Châu Âu", anhUrl: ANH_DIEM_DEN_MAU },
  { id: "amsterdam", thanhPho: "AMSTERDAM", soTour: "HIỆN CÓ 3 TOUR", vung: "Châu Âu", anhUrl: ANH_DIEM_DEN_MAU },
  { id: "praha", thanhPho: "PRAHA", soTour: "HIỆN CÓ 3 TOUR", vung: "Châu Âu", anhUrl: ANH_DIEM_DEN_MAU },
  { id: "barcelona", thanhPho: "BARCELONA", soTour: "HIỆN CÓ 4 TOUR", vung: "Châu Âu", anhUrl: ANH_DIEM_DEN_MAU },
  { id: "london", thanhPho: "LONDON", soTour: "HIỆN CÓ 4 TOUR", vung: "Châu Âu", anhUrl: ANH_DIEM_DEN_MAU },

  { id: "tokyo", thanhPho: "TOKYO", soTour: "HIỆN CÓ 5 TOUR", vung: "Châu Á", anhUrl: ANH_DIEM_DEN_MAU },
  { id: "seoul", thanhPho: "SEOUL", soTour: "HIỆN CÓ 4 TOUR", vung: "Châu Á", anhUrl: ANH_DIEM_DEN_MAU },
  { id: "bangkok", thanhPho: "BANGKOK", soTour: "HIỆN CÓ 3 TOUR", vung: "Châu Á", anhUrl: ANH_DIEM_DEN_MAU },
  { id: "singapore", thanhPho: "SINGAPORE", soTour: "HIỆN CÓ 3 TOUR", vung: "Châu Á", anhUrl: ANH_DIEM_DEN_MAU },
  { id: "osaka", thanhPho: "OSAKA", soTour: "HIỆN CÓ 2 TOUR", vung: "Châu Á", anhUrl: ANH_DIEM_DEN_MAU },
  { id: "dubai", thanhPho: "DUBAI", soTour: "HIỆN CÓ 2 TOUR", vung: "Châu Á", anhUrl: ANH_DIEM_DEN_MAU },

  { id: "sydney", thanhPho: "SYDNEY", soTour: "HIỆN CÓ 3 TOUR", vung: "Châu Úc", anhUrl: ANH_DIEM_DEN_MAU },
  { id: "melbourne", thanhPho: "MELBOURNE", soTour: "HIỆN CÓ 2 TOUR", vung: "Châu Úc", anhUrl: ANH_DIEM_DEN_MAU },
  { id: "brisbane", thanhPho: "BRISBANE", soTour: "HIỆN CÓ 1 TOUR", vung: "Châu Úc", anhUrl: ANH_DIEM_DEN_MAU },
  { id: "perth", thanhPho: "PERTH", soTour: "HIỆN CÓ 1 TOUR", vung: "Châu Úc", anhUrl: ANH_DIEM_DEN_MAU },
  { id: "auckland", thanhPho: "AUCKLAND", soTour: "HIỆN CÓ 2 TOUR", vung: "Châu Úc", anhUrl: ANH_DIEM_DEN_MAU },
  { id: "queenstown", thanhPho: "QUEENSTOWN", soTour: "HIỆN CÓ 1 TOUR", vung: "Châu Úc", anhUrl: ANH_DIEM_DEN_MAU },

  { id: "cairo", thanhPho: "CAIRO", soTour: "HIỆN CÓ 2 TOUR", vung: "Châu Phi", anhUrl: ANH_DIEM_DEN_MAU },
  { id: "cape-town", thanhPho: "CAPE TOWN", soTour: "HIỆN CÓ 2 TOUR", vung: "Châu Phi", anhUrl: ANH_DIEM_DEN_MAU },
  { id: "marrakech", thanhPho: "MARRAKECH", soTour: "HIỆN CÓ 1 TOUR", vung: "Châu Phi", anhUrl: ANH_DIEM_DEN_MAU },
  { id: "nairobi", thanhPho: "NAIROBI", soTour: "HIỆN CÓ 1 TOUR", vung: "Châu Phi", anhUrl: ANH_DIEM_DEN_MAU },
  { id: "zanzibar", thanhPho: "ZANZIBAR", soTour: "HIỆN CÓ 1 TOUR", vung: "Châu Phi", anhUrl: ANH_DIEM_DEN_MAU },
  { id: "victoria-falls", thanhPho: "VICTORIA FALLS", soTour: "HIỆN CÓ 1 TOUR", vung: "Châu Phi", anhUrl: ANH_DIEM_DEN_MAU },
];

