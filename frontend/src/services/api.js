
import axios from 'axios'
import { supabase } from '../supabase'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'
})

api.interceptors.request.use(async (config) => {
  const { data: { session }, error } = await supabase.auth.getSession()

  if (error) {
    throw error
  }

  if (session?.access_token) {
    config.headers.Authorization = `Bearer ${session.access_token}`
  }

  return config
})

export default api
