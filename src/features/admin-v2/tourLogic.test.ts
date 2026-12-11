import { describe, expect, it } from "vitest";
import type { Tour, Tuyen } from "../../services/adminV2Api";
import {
  buocCoLoi, buocCuaTruong, canhBaoSoNgay, changConThieu, formRong, formTuTour, goTuyen, ngayDem, sapXepChang, taoReq, themLaiChang, themTuyen,
} from "./tourLogic";

const ch = (id: string, thuTu: number, trangThai: "hoat_dong" | "ngung" = "hoat_dong") => ({
  thuTu, id, ten: `Chặng ${id}`, trangThai, diemDiId: "a", diemDiTen: "A", diemDenId: "b", diemDenTen: "B", giaNl: 1, giaTe: 1, giaEb: 1, soTour: 0,
});
const tuyen = (id: string, changs: ReturnType<typeof ch>[]): Tuyen => ({
  version: 0, id, ten: `Tuyến ${id}`, mau: "do", dieuChinhGia: 0, trangThai: "hoat_dong", soChang: changs.length, soNot: 0,
  tongNl: 0, tongTe: 0, tongEb: 0, changs, nots: [], tourDung: [],
});

describe("tourLogic (vòng 17)", () => {
  const t1 = tuyen("t1", [ch("c1", 1), ch("c2", 2)]);
  const t2 = tuyen("t2", [ch("c2", 1), ch("c3", 2)]); // c2 nằm ở CẢ HAI tuyến
  const tat = [t1, t2];

  it("themTuyen: mỗi chặng sinh một khối theo thứ tự chặng trong tuyến; cùng chặng ở hai tuyến là hai khối riêng", () => {
    let f = themTuyen(formRong(), t1, tat);
    f = themTuyen(f, t2, tat);
    expect(f.changs.map((c) => `${c.tuyenId}/${c.changId}`)).toEqual(["t1/c1", "t1/c2", "t2/c2", "t2/c3"]);
    expect(f.changs.every((c) => c.thu === "t2")).toBe(true);
  });

  it("themTuyen: thêm hai lần không nhân đôi; goTuyen gỡ chặng đi theo, tuyến còn lại nguyên", () => {
    let f = themTuyen(themTuyen(formRong(), t1, tat), t1, tat);
    expect(f.changs).toHaveLength(2);
    f = goTuyen(themTuyen(f, t2, tat), "t1");
    expect(f.tuyenIds).toEqual(["t2"]);
    expect(f.changs.map((c) => c.changId)).toEqual(["c2", "c3"]);
  });

  it("changConThieu / themLaiChang: chặng đã ✕ Xoá thêm lại được, về đúng vị trí", () => {
    let f = themTuyen(formRong(), t1, tat);
    f = { ...f, changs: f.changs.filter((c) => c.changId !== "c1") };
    const thieu = changConThieu(f, tat);
    expect(thieu.map((x) => x.chang.id)).toEqual(["c1"]);
    f = themLaiChang(f, thieu[0].tuyen, thieu[0].chang, tat);
    expect(f.changs.map((c) => c.changId)).toEqual(["c1", "c2"]);
    expect(changConThieu(f, tat)).toHaveLength(0);
  });

  it("sapXepChang: theo thứ tự tuyến trong tour rồi chặng trong tuyến", () => {
    const f = themTuyen(themTuyen(formRong(), t2, tat), t1, tat); // t2 vào tour trước
    expect(sapXepChang([...f.changs].reverse(), f.tuyenIds, tat).map((c) => `${c.tuyenId}/${c.changId}`)).toEqual(["t2/c2", "t2/c3", "t1/c1", "t1/c2"]);
  });

  it("canhBaoSoNgay: khai 5 ngày, dùng 2 thứ → nhắc (T2, T3); khớp thì im; chưa có lịch trình/số ngày thì im", () => {
    const c = (thu: "t2" | "t3" | "t4") => ({ thu });
    expect(canhBaoSoNgay("5", [c("t2"), c("t3"), c("t3")])).toBe("Tour khai 5 ngày nhưng lịch trình chỉ dùng 2 thứ (T2, T3).");
    expect(canhBaoSoNgay("2", [c("t2"), c("t3")])).toBeNull();
    expect(canhBaoSoNgay("5", [])).toBeNull();
    expect(canhBaoSoNgay("", [c("t2")])).toBeNull();
    expect(canhBaoSoNgay("abc", [c("t2")])).toBeNull();
  });

  it("ngayDem: 5N4Đ; thiếu số ngày → —", () => {
    expect(ngayDem(5, 4)).toBe("5N4Đ");
    expect(ngayDem(1, 0)).toBe("1N0Đ");
    expect(ngayDem(null, null)).toBe("—");
  });

  it("buocCuaTruong: trường lỗi → đúng bước; lỗi lồng nhau cũng vậy", () => {
    expect(buocCuaTruong("ten")).toBe(1);
    expect(buocCuaTruong("linkYoutube")).toBe(1);
    expect(buocCuaTruong("soNgay")).toBe(2);
    expect(buocCuaTruong("gios")).toBe(2);
    expect(buocCuaTruong("changs[2].mocGios[0].gio")).toBe(3);
    expect(buocCuaTruong("bangGiaNoiDung[0].tieuDe")).toBe(3);
    expect(buocCuaTruong("bangGiaId")).toBe(4);
    expect(buocCuaTruong("addons[1].bangGiaId")).toBe(5);
    expect([...buocCoLoi({ ten: "x", soNgay: "y", "changs[0].thu": "z" })].sort()).toEqual([1, 2, 3]);
  });

  it("taoReq: chỉ tên vẫn gửi được (lưu dở ở bước ①); số sai định dạng bị chặn đúng ô", () => {
    const r = taoReq({ ...formRong(), ten: " Tour A " });
    expect(r.req?.ten).toBe("Tour A");
    expect(r.req?.soNgay).toBeNull();
    expect(r.req?.trangThai).toBe("nhap");
    expect(taoReq(formRong()).loi).toEqual({ ten: "Tên tour là bắt buộc" });
    const xau = taoReq({ ...formRong(), ten: "T", soNgay: "5.5", mocGioBatDau: "25:99" });
    expect(Object.keys(xau.loi ?? {}).sort()).toEqual(["mocGioBatDau", "soNgay"]);
  });

  it("taoReq: mốc giờ lỗi chỉ ra đúng chỉ số; phụ thu gõ '300.000' hiểu là 300000", () => {
    let f = themTuyen({ ...formRong(), ten: "T", phuThuPhongDon: "300.000" }, t1, tat);
    f = { ...f, changs: f.changs.map((c, i) => (i === 1 ? { ...c, mocGios: [{ gio: "9h", hoatDong: "x", ghiChu: "" }] } : c)) };
    expect(taoReq(f).loi).toEqual({ "changs[1].mocGios[0].gio": "Giờ phải có dạng HH:MM, vd 07:30" });
    f = { ...f, changs: f.changs.map((c) => ({ ...c, mocGios: [] })) };
    expect(taoReq(f).req?.phuThuPhongDon).toBe(300000);
  });
});

describe("tourLogic (vòng 18) — add-on khách sạn / nhà hàng ở bước ⑤", () => {
  const tourCu = (p: Partial<Tour> = {}): Tour => ({
    version: 0, id: "t", ten: "Tour cũ", diemXuatPhat: null, diemThamGia: null, moTa: null, anhHanhTrinhUrl: null, anhBiaUrl: null, anhBannerUrl: null,
    linkYoutube: null, soNgay: null, soDem: null, tanSuat: null, cheDoGio: "khung_gio", mocGioBatDau: null, buocNhayPhut: null,
    gios: [], gioKhoiHanh: [], bangGia: null, dichVu: null, loaiXe: null, phuThuPhongDon: 0, trangThai: "nhap", tuyens: [],
    tongNl: 0, tongTe: 0, tongEb: 0, changs: [], diemDuLich: [], diemDung: [], bangGiaNoiDung: [],
    addons: [{ dichVuId: "dv1", dichVuTen: "Đưa đón", dichVuTrangThai: "hoat_dong", bangGiaId: "bg1", bangGiaTen: "BG", bangGiaTrangThai: "hoat_dong", giaNl: 1, giaTe: 1, giaEb: 1 }],
    addonLuuTru: [], ...p,
  });

  it("HỒI QUY: tour cũ mở lại rồi lưu — add-on dịch vụ vẫn còn, add-on lưu trú là mảng rỗng (không undefined)", () => {
    const f = formTuTour(tourCu());
    expect(f.addons).toEqual([{ dichVuId: "dv1", bangGiaId: "bg1" }]);
    expect(f.addonLuuTru).toEqual([]);
    const kt = taoReq(f);
    expect(kt.req?.addons).toEqual([{ dichVuId: "dv1", bangGiaId: "bg1" }]);
    expect(kt.req?.addonLuuTru).toEqual([]);
  });

  it("tour từ API cũ không có trường addonLuuTru vẫn mở được", () => {
    const t = tourCu() as Partial<Tour>;
    delete t.addonLuuTru;
    expect(formTuTour(t as Tour).addonLuuTru).toEqual([]);
  });

  it("khách sạn → (khachSanId, phongId); nhà hàng → (nhaHangId, monIds); round-trip qua req", () => {
    const f = formTuTour(tourCu({
      addonLuuTru: [
        { loai: "khach_san", id: "ks1", ten: "KS", trangThai: "hoat_dong", phongId: "p1", phongTen: "Deluxe", sucChua: 2, giaDem: 3, mons: [] },
        { loai: "nha_hang", id: "nh1", ten: "NH", trangThai: "ngung", phongId: null, phongTen: null, sucChua: null, giaDem: null, mons: [{ id: "m1", ten: "A", gia: 1 }, { id: "m2", ten: "B", gia: 2 }] },
      ],
    }));
    expect(f.addonLuuTru).toEqual([{ khachSanId: "ks1", phongId: "p1" }, { nhaHangId: "nh1", monIds: ["m1", "m2"] }]);
    expect(taoReq(f).req?.addonLuuTru).toEqual([{ khachSanId: "ks1", phongId: "p1" }, { nhaHangId: "nh1", monIds: ["m1", "m2"] }]);
  });

  it("tích khách sạn thiếu loại phòng / nhà hàng thiếu món → lỗi đúng dòng, nhảy về bước 5", () => {
    const f = { ...formRong(), ten: "T", addonLuuTru: [{ khachSanId: "ks1", phongId: "" }, { nhaHangId: "nh1", monIds: [] }] };
    const kt = taoReq(f);
    expect(kt.req).toBeNull();
    expect(kt.loi?.["addonLuuTru[0].phongId"]).toBeTruthy();
    expect(kt.loi?.["addonLuuTru[1].monIds"]).toBeTruthy();
    expect([...buocCoLoi(kt.loi!)]).toEqual([5]);
    expect(buocCuaTruong("addonLuuTru[0].khachSanId")).toBe(5);
  });
});
