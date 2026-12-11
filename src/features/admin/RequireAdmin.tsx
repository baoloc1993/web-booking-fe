import { Navigate } from "react-router-dom";
import { getStoredAuth } from "../../services/adminApi";
import AdminLayout from "./AdminLayout";

// Chặn mọi route /admin/** khi chưa đăng nhập và bọc trang trong layout menu admin.
export default function RequireAdmin({ children }: { children: React.ReactNode }) {
  if (!getStoredAuth()) {
    return <Navigate to="/admin" replace />;
  }
  return <AdminLayout>{children}</AdminLayout>;
}
