import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import MyUseCases from './pages/MyUseCases'
import UseCaseForm from './pages/UseCaseForm'
import Review from './pages/Review'
import Dashboard from './pages/Dashboard'
import NotFound from './pages/NotFound'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<MyUseCases />} />
        <Route path="use-cases/new" element={<UseCaseForm />} />
        <Route path="use-cases/:id/edit" element={<UseCaseForm />} />
        <Route path="review" element={<Review />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
