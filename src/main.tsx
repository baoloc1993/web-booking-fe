import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import './sentry'
import './index.css'
import App from './App.tsx'

// Data router TỐI THIỂU (vòng 19, AC-81a): chỉ để dùng useBlocker chặn Back/link khi form đang dơ.
// App vẫn tự khai <Routes> bên trong nên cây route của khách (v1) và admin không đổi.
const router = createBrowserRouter([{ path: '*', element: <App /> }])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
