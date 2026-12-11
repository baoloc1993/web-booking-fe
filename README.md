# Web Booking — frontend

Web đặt tour cho khách du lịch, kèm trang quản trị (CMS) cho nhân viên: danh mục tour, bảng giá, lịch khởi hành, khách sạn, nhà hàng, khuyến mãi, booking của đại lý. React 19 + TypeScript + Vite, Tailwind.

Backend đi kèm: [web-booking-api](https://github.com/baoloc1993/web-booking-api).

Làm qua 33 vòng liên tục với agent harness của mình (Yêu cầu → Phát triển → Kiểm chứng → Đo → Quyết), mỗi vòng nhận góp ý của BA và bản thiết kế. Mỗi vòng dogfood với nhiều vai, trong đó vai `breaker` thử gọi mọi API quản trị khi chưa đăng nhập.

> **Bản công khai đã làm sạch.** Đây là code của một dự án làm cho khách hàng. Tên thương hiệu, domain, liên hệ, địa chỉ, số tài khoản, logo và ảnh đã được thay bằng dữ liệu demo (`DemoTravel`, `example.com`, ảnh `DEMO`). Repo không kèm lịch sử commit gốc.

## Quy trình làm việc

Mỗi vòng đi qua các pha Yêu cầu, Phát triển, Kiểm chứng và Quyết. Muốn sang pha kế phải qua gate tự động. Sổ quyết định và nhật ký các vòng dùng chung với backend, đặt ở repo API:

- [DECISIONS.md](https://github.com/baoloc1993/web-booking-api/blob/main/docs/DECISIONS.md): bản trích sổ quyết định, có lý do và cách đảo ngược.
- [PHASE-LOG.md](https://github.com/baoloc1993/web-booking-api/blob/main/docs/PHASE-LOG.md): nhật ký 33 vòng theo ngày.
- Comment trong code trỏ về vòng, tiêu chí hoặc quyết định liên quan. Tìm bằng `git grep -nE "dogfood|DECISIONS|AC-[0-9]+"`.

## Chạy

```bash
npm ci
npm run dev        # http://localhost:5173, proxy ảnh về API ở :8080
npm run build
npx vitest run     # 250 test
```

## Cấu trúc

```
src/features/open-tour, open-tour-detail   trang tour công khai, hành trình, bản đồ tuyến
src/features/destination-detail            trang điểm đến
src/features/customize-tour                đặt tour tuỳ chỉnh
src/features/thanh-toan                    thanh toán
src/features/admin, admin-v2               CMS quản trị
src/components, theme, i18n                layout, token màu, đa ngôn ngữ
```
