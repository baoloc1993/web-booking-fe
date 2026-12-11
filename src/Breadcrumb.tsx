// Nằm SAU banner (con đầu của .container ở mỗi trang) — Figma không có breadcrumb,
// đây là điều hướng phụ trợ tự thêm, không phải nội dung từ thiết kế.
export default function Breadcrumb() {
  return (
    <div className="breadcrumb">
      <a href="https://example.com" target="_blank" rel="noreferrer">example.com</a> &gt; Tour &gt; DemoTravel
    </div>
  );
}
