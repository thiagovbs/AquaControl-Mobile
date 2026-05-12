import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const api = axios.create({
  // Coloque AQUI a URL pública do seu Render (a mesma que você colocou na Vercel)
  baseURL: 'https://aquacrontrol-backend.onrender.com' 
});

// Interceptor para injetar o token em todas as requisições
api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;