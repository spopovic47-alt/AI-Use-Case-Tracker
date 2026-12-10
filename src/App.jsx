import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import { RequireAuth, RequireManager } from './components/Protected'
import Login from './pages/Login'
import Signup from './pages/Signup'
import Onboarding from './pages/Onboarding'
import MyUseCases from './pages/MyUseCases'
import UseCaseForm from './pages/UseCaseForm'
import Review from './pages/Review'
import Dashboard from './pages/Dashboard'
import NotFound from './pages/NotFound'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />

      <Route
        element={
          <RequireAuth>
            <Layout />
          </RequireAuth>
        }
      >
        <Route index element={<MyUseCases />} />
        <Route path="onboarding" element={<Onboarding />} />
        <Route path="use-cases/new" element={<UseCaseForm />} />
        <Route path="use-cases/:id/edit" element={<UseCaseForm />} />
        <Route
          path="review"
          element={
            <RequireManager>
              <Review />
            </RequireManager>
          }
        />
        <Route
          path="dashboard"
          element={
            <RequireManager>
              <Dashboard />
            </RequireManager>
          }
        />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
