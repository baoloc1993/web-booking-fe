import { Link } from "react-router-dom";
import { Mail, Phone, MapPin } from "lucide-react";
import {
  CardMastercard,
  CardVisa,
  IconFacebook,
  IconTiktok,
} from "./icons";

function IconZalo() {
  return (
    <svg width="24" height="24" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path fillRule="evenodd" clipRule="evenodd" d="M14.5223 0.106604H17.3586C21.2539 0.106604 23.5303 0.678739 25.551 1.76214C27.5717 2.84554 29.1664 4.42804 30.2376 6.44879C31.3209 8.46951 31.8931 10.7459 31.8931 14.6412V17.4654C31.8931 21.3607 31.3209 23.6371 30.2376 25.6578C29.1542 27.6785 27.5717 29.2733 25.551 30.3445C23.5303 31.4279 21.2539 32 17.3586 32H14.5345C10.6391 32 8.36279 31.4279 6.34208 30.3445C4.32139 29.2611 2.72674 27.6785 1.65552 25.6578C0.572125 23.6371 0 21.3607 0 17.4654V14.6412C0 10.7459 0.572125 8.46951 1.65552 6.44879C2.73891 4.42804 4.32139 2.83337 6.34208 1.76214C8.35066 0.678739 10.6391 0.106604 14.5223 0.106604Z" fill="#0068FF" />
      <path fillRule="evenodd" clipRule="evenodd" d="M31.8929 16.9995L31.8931 17.4654C31.8931 21.3607 31.3209 23.6371 30.2376 25.6578C29.1542 27.6785 27.5717 29.2733 25.551 30.3445C23.5303 31.4279 21.2539 32 17.3586 32H14.5345C11.3471 32 9.24353 31.6171 7.47717 30.8843L4.56512 27.8856L31.8929 16.9995Z" fill="#005EE6" />
      <path fillRule="evenodd" clipRule="evenodd" d="M4.8885 27.99C6.3801 28.1549 8.24496 27.7295 9.56909 27.0867C15.3189 30.2648 24.3069 30.113 29.7474 26.6312C29.9584 26.3147 30.1555 25.9855 30.3384 25.6443C31.4258 23.6162 32 21.3316 32 17.422V14.5876C32 10.678 31.4258 8.39335 30.3384 6.36527C29.2633 4.33718 27.6629 2.74892 25.6348 1.66156C23.6067 0.574218 21.3221 0 17.4125 0H14.5659C11.2362 0 9.07466 0.419153 7.25853 1.21936C7.15926 1.30826 7.06184 1.39868 6.96649 1.49061C1.63827 6.62698 1.23325 17.7609 5.75139 23.8091C5.75643 23.818 5.76201 23.827 5.76815 23.8361C6.46454 24.8623 5.79258 26.6583 4.74189 27.709C4.57085 27.8678 4.63193 27.9656 4.8885 27.99Z" fill="white" />
      <path d="M13.0976 10.9162H6.8529V12.2553H11.1864L6.91371 17.5505C6.77982 17.7453 6.68248 17.9279 6.68248 18.3418V18.6826H12.5741C12.8663 18.6826 13.1098 18.4392 13.1098 18.147V17.4288H8.5571L12.5741 12.3891C12.635 12.3161 12.7445 12.1822 12.7933 12.1214L12.8176 12.0848C13.0489 11.744 13.0976 11.4518 13.0976 11.0988V10.9162Z" fill="#0068FF" />
      <path d="M21.0461 18.6826H21.9347V10.9162H20.5957V18.2322C20.5957 18.4757 20.7905 18.6826 21.0461 18.6826Z" fill="#0068FF" />
      <path d="M25.891 12.5962C24.1989 12.5962 22.8234 13.9717 22.8234 15.6637C22.8234 17.3558 24.1989 18.7314 25.891 18.7314C27.583 18.7314 28.9586 17.3558 28.9586 15.6637C28.9586 13.9717 27.583 12.5962 25.891 12.5962ZM25.891 17.4776C24.8928 17.4776 24.0894 16.6741 24.0894 15.6759C24.0894 14.6778 24.8928 13.8743 25.891 13.8743C26.8892 13.8743 27.6926 14.6778 27.6926 15.6759C27.6926 16.6741 26.8892 17.4776 25.891 17.4776Z" fill="#0068FF" />
      <path fillRule="evenodd" clipRule="evenodd" d="M13.4265 15.6881C13.4265 14.0082 14.7899 12.6448 16.4697 12.6448C17.145 12.6448 17.7679 12.862 18.272 13.2297V12.8153H19.5258V18.6827H18.8076C18.5154 18.6827 18.272 18.4393 18.272 18.1593V18.14C17.7674 18.5116 17.1441 18.7313 16.4697 18.7313C14.7899 18.7313 13.4265 17.3679 13.4265 15.6881ZM14.6803 15.6881C14.6803 16.6741 15.4837 17.4775 16.4697 17.4775C17.4679 17.4775 18.2592 16.6741 18.2592 15.6881C18.2592 14.7021 17.4557 13.8986 16.4697 13.8986C15.4837 13.8986 14.6803 14.7021 14.6803 15.6881Z" fill="#0068FF" />
    </svg>
  );
}

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container site-footer-inner">
        {/* Cột 1: Thông tin công ty & Văn phòng */}
        <div className="site-footer-col site-footer-company">
          <Link to="/" className="site-footer-brand">
            <img src="/images/logo.svg" alt="DemoTravel" className="site-footer-logo" />
            <div className="site-footer-slogan">Khám Phá Thế Giới, Kết Nối Nụ Cười</div>
          </Link>
          <h3 className="site-company-name">Công ty TNHH DemoTravel</h3>

          <ul className="site-contact-list">
            <li className="site-contact-item">
              <Mail size={15} className="site-contact-icon icon-yellow" />
              <a href="mailto:airticket@example.com" className="site-contact-link is-bold">
                airticket@example.com
              </a>
            </li>
            <li className="site-contact-item">
              <Phone size={15} className="site-contact-icon icon-yellow" />
              <span className="site-hotline-highlight">(+84) 24 0000 0002, (+84) 24 0000 0003</span>
            </li>

            {/* VP Hà Nội */}
            <li className="site-office-header">
              <span>Văn phòng DemoTravel tại Hà Nội</span>
              <a href="https://maps.google.com" target="_blank" rel="noreferrer" className="site-map-link">
                Xem bản đồ
              </a>
            </li>
            <li className="site-contact-item">
              <MapPin size={15} className="site-contact-icon icon-yellow" />
              <span>Tầng 5, số 1 Phố Demo, Hà Nội</span>
            </li>
            <li className="site-contact-item">
              <Phone size={15} className="site-contact-icon icon-yellow" />
              <span>Tel (+84) 900 000 001</span>
            </li>

            {/* VP HCM */}
            <li className="site-office-header">
              <span>Văn phòng DemoTravel tại Hồ Chí Minh</span>
            </li>
            <li className="site-contact-item">
              <MapPin size={15} className="site-contact-icon icon-yellow" />
              <span>số 2 Đường Demo, TP.HCM</span>
            </li>
            <li className="site-contact-item">
              <Phone size={15} className="site-contact-icon icon-yellow" />
              <span>Tel 0700-000-004</span>
            </li>

            {/* VP Osaka */}
            <li className="site-office-header">
              <span>DemoTravel tại Osaka, Nhật Bản</span>
              <a href="https://maps.google.com" target="_blank" rel="noreferrer" className="site-map-link">
                Xem bản đồ
              </a>
            </li>
            <li className="site-contact-item">
              <MapPin size={15} className="site-contact-icon icon-yellow" />
              <span>〒000-0000 Osaka (địa chỉ demo)</span>
            </li>
            <li className="site-contact-item">
              <Phone size={15} className="site-contact-icon icon-yellow" />
              <span>Tel 06-0000-0005</span>
            </li>
            <li className="site-contact-item">
              <Mail size={15} className="site-contact-icon icon-yellow" />
              <span>airticket@example.com</span>
            </li>

            {/* VP Paris */}
            <li className="site-office-header">
              <span>Văn phòng DemoTravel tại Paris, Pháp</span>
              <a href="https://maps.google.com" target="_blank" rel="noreferrer" className="site-map-link">
                Xem bản đồ
              </a>
            </li>
            <li className="site-contact-item">
              <MapPin size={15} className="site-contact-icon icon-yellow" />
              <span>1 Rue Demo, 75000 Paris</span>
            </li>
            <li className="site-contact-item">
              <Phone size={15} className="site-contact-icon icon-yellow" />
              <span>Tel (+33) 100 000 007</span>
            </li>
          </ul>
        </div>

        {/* Cột 2: Về DemoTravel & Dịch vụ */}
        <div className="site-footer-col">
          <h3 className="site-footer-heading">Về DemoTravel</h3>
          <ul className="site-footer-links">
            <li><a href="#">Giới thiệu về chúng tôi</a></li>
            <li><a href="#">Liên hệ</a></li>
            <li><a href="#">Tuyển dụng</a></li>
            <li><a href="#">Câu hỏi thường gặp</a></li>
            <li><a href="#">Bản đồ trang</a></li>
          </ul>

          <h3 className="site-footer-heading site-heading-spacer">Dịch vụ DemoTravel</h3>
          <ul className="site-footer-links">
            <li><a href="#">Vé máy bay</a></li>
            <li><Link to="/">Tour du lịch</Link></li>
            <li><a href="#">Thuê ô tô</a></li>
          </ul>

          <div className="site-bct-badge">
            <img
              src="/images/placeholder.png"
              alt="Đã thông báo Bộ Công Thương"
              width="140"
            />
          </div>
        </div>

        {/* Cột 3: Điều khoản & Hướng dẫn */}
        <div className="site-footer-col">
          <h3 className="site-footer-heading">Điều khoản &amp; Quy định</h3>
          <ul className="site-footer-links">
            <li><a href="#">Điều khoản chung</a></li>
            <li><a href="#">Quy định chung</a></li>
            <li><a href="#">Quy định về thanh toán</a></li>
            <li><a href="#">Chính sách vận chuyển &amp; giao nhận</a></li>
            <li><a href="#">Chính sách đổi trả &amp; hoàn tiền</a></li>
            <li><a href="#">Chính sách xử lý khiếu nại</a></li>
          </ul>

          <h3 className="site-footer-heading site-heading-spacer">Hướng dẫn</h3>
          <ul className="site-footer-links">
            <li><a href="#">Hướng dẫn đặt vé</a></li>
            <li><a href="#">Hướng dẫn lấy hóa đơn</a></li>
            <li><a href="#">Quy định xuất hóa đơn</a></li>
            <li><a href="#">Hỏi đáp chung</a></li>
            <li><a href="#">Hướng dẫn chung</a></li>
          </ul>
        </div>

        {/* Cột 4: Kết nối & Đối tác thanh toán */}
        <div className="site-footer-col">
          <h3 className="site-footer-heading">Kết nối với chúng tôi</h3>

          <div className="site-social-group">
            <div className="site-social-title">
              <IconFacebook />
              <span>Kênh Facebook chính thức</span>
            </div>
            <ul className="site-social-list">
              <li>
                <a href="https://www.facebook.com/" target="_blank" rel="noreferrer">
                  <IconFacebook /> <span>DemoTravel Japan</span>
                </a>
              </li>
              <li>
                <a href="https://www.facebook.com/" target="_blank" rel="noreferrer">
                  <IconFacebook /> <span>DemoTravel Japan Go</span>
                </a>
              </li>
              <li>
                <a href="https://www.facebook.com/" target="_blank" rel="noreferrer">
                  <IconFacebook /> <span>DemoTravel France</span>
                </a>
              </li>
            </ul>
          </div>

          <div className="site-social-group">
            <div className="site-social-title">
              <IconTiktok />
              <span>Kênh Tiktok chính thức</span>
            </div>
            <ul className="site-social-list">
              <li>
                <a href="https://www.tiktok.com/" target="_blank" rel="noreferrer">
                  <IconTiktok /> <span>DemoTravel France</span>
                </a>
              </li>
              <li>
                <a href="https://www.tiktok.com/" target="_blank" rel="noreferrer">
                  <IconTiktok /> <span>DemoTravel Việt Nam</span>
                </a>
              </li>
              <li>
                <a href="https://www.tiktok.com/" target="_blank" rel="noreferrer">
                  <IconTiktok /> <span>DemoTravel Japan</span>
                </a>
              </li>
            </ul>
          </div>

          <a href="https://zalo.me/" target="_blank" rel="noreferrer" className="site-zalo-btn">
            <IconZalo />
            <span>Chat Zalo tư vấn ngay</span>
          </a>

          <h3 className="site-footer-heading site-heading-spacer">Kênh thanh toán</h3>
          <div className="site-pay-cards">
            <span className="site-pay-card" title="Mastercard">
              <CardMastercard />
            </span>
            <span className="site-pay-card" title="Visa">
              <CardVisa />
            </span>
          </div>
        </div>
      </div>

      <div className="site-copyright">
        <div className="container site-copyright-inner">
          <small className="site-copyright-text">
            Copyright © 2022 example.com. All rights reserved | GPKD số 0000000000 (demo)
          </small>
        </div>
      </div>
    </footer>
  );
}
