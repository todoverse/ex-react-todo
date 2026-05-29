import { create } from 'zustand'
import axios from 'axios'

const useAuthStore = create((set, get) => ({
  token: localStorage.getItem('token') || '',
  user: JSON.parse(localStorage.getItem('user') || 'null'),
  
  isLoggedIn: () => !!get().token,
  isAdmin: () => get().user?.is_admin === 1,
  
  login: async (username, password) => {
    const { data } = await axios.post('/api/login', { username, password })
    set({ token: data.token, user: data.user })
    localStorage.setItem('token', data.token)
    localStorage.setItem('user', JSON.stringify(data.user))
    axios.defaults.headers.common['Authorization'] = `Bearer ${data.token}`
    return data
  },
  
  register: async (username, email, password) => {
    const { data } = await axios.post('/api/register', { username, email, password })
    set({ token: data.token, user: data.user })
    localStorage.setItem('token', data.token)
    localStorage.setItem('user', JSON.stringify(data.user))
    axios.defaults.headers.common['Authorization'] = `Bearer ${data.token}`
    return data
  },
  
  logout: () => {
    set({ token: '', user: null })
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    delete axios.defaults.headers.common['Authorization']
  }
}))

// Initialize axios header
const token = localStorage.getItem('token')
if (token) {
  axios.defaults.headers.common['Authorization'] = `Bearer ${token}`
}

export default useAuthStore
