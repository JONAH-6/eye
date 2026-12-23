import { BrowserRouter, Route, Routes as RouterRoutes } from 'react-router-dom'

import AdminLayout from './components/AdminLayout'
import RouteTracker from './components/RouteTracker'
import { AuthProvider } from './context/authcontext'
import AdminHelp from './pages/admin/help'
import AdminOrders from './pages/admin/orders'
import AdminOverview from './pages/admin/overview'
import AdminFailedPayments from './pages/admin/failed-payments'
import AdminProducts from './pages/admin/products'
import AdminSettings from './pages/admin/settings'
import AdminUsers from './pages/admin/users'
import Course from './pages/course'
import Login from './pages/login'
import Marketplace from './pages/marketplace'
import NotFoundPage from './pages/NotFoundPage/NotFoundPage'

const Routes = () => (
  <AuthProvider>
    <BrowserRouter>
      <RouteTracker />
      <RouterRoutes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<Marketplace />} />
        <Route path="/course/:id" element={<Course />} />
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminOverview />} />
          <Route path="products" element={<AdminProducts />} />
          <Route path="orders" element={<AdminOrders />} />
          <Route path="failed-payments" element={<AdminFailedPayments />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="help" element={<AdminHelp />} />
          <Route path="settings" element={<AdminSettings />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </RouterRoutes>
    </BrowserRouter>
  </AuthProvider>
)

export default Routes
