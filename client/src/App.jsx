import { Routes, Route, Navigate } from 'react-router-dom'
import { useEffect } from 'react'
import useAuthStore from './stores/auth'
import Login from './pages/Login'
import Register from './pages/Register'
import Home from './pages/Home'
import NoteEditor from './pages/NoteEditor'
import Users from './pages/Users'

function PrivateRoute({ children, adminOnly = false }) {
  const { isLoggedIn, isAdmin } = useAuthStore()
  
  if (!isLoggedIn()) return <Navigate to="/login" />
  if (adminOnly && !isAdmin()) return <Navigate to="/" />
  
  return children
}

function GuestRoute({ children }) {
  const { isLoggedIn } = useAuthStore()
  return isLoggedIn() ? <Navigate to="/" /> : children
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<GuestRoute><Login /></GuestRoute>} />
      <Route path="/register" element={<GuestRoute><Register /></GuestRoute>} />
      <Route path="/" element={<PrivateRoute><Home /></PrivateRoute>} />
      <Route path="/note/new" element={<PrivateRoute><NoteEditor /></PrivateRoute>} />
      <Route path="/note/:id" element={<PrivateRoute><NoteEditor /></PrivateRoute>} />
      <Route path="/users" element={<PrivateRoute adminOnly><Users /></PrivateRoute>} />
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  )
}
