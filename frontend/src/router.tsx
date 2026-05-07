import { createBrowserRouter, Navigate } from 'react-router-dom'
import { LoginPage } from './pages/login'
import { MainLayout } from './components/layout/MainLayout'
import { DashboardPage } from './pages/dashboard'
import { CategoriesPage } from './pages/categories'
import { SkusPage } from './pages/skus'
import { DealersPage } from './pages/dealers'
import { InventoryPage } from './pages/inventory'
import { SpecificationsPage } from './pages/specifications'
import { PurchasesPage } from './pages/purchases'
import { ProtectedRoute } from './components/ProtectedRoute'

export const router = createBrowserRouter([
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <MainLayout />
      </ProtectedRoute>
    ),
    children: [
      {
        index: true,
        element: <Navigate to="/dashboard" replace />,
      },
      {
        path: 'dashboard',
        element: <DashboardPage />,
      },
      {
        path: 'categories',
        element: <CategoriesPage />,
      },
      {
        path: 'skus',
        element: <SkusPage />,
      },
      {
        path: 'dealers',
        element: <DealersPage />,
      },
      {
        path: 'inventory',
        element: <InventoryPage />,
      },
      {
        path: 'specifications',
        element: <SpecificationsPage />,
      },
      {
        path: 'purchase',
        element: <PurchasesPage />,
      },
    ],
  },
])
