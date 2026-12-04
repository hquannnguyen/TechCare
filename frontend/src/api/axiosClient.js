import axios from 'axios';

const axiosClient = axios.create({
  timeout: 15000,
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

axiosClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('techcare_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const isAuthRoute = error.config?.url?.includes('/auth/login') || error.config?.url?.includes('/auth/register');

    const token = localStorage.getItem('techcare_token');
    const sentToken = error.config?.headers?.Authorization;
    if (status === 401 && !isAuthRoute && (!token || sentToken === `Bearer ${token}`)) {
      localStorage.removeItem('techcare_token');
      localStorage.removeItem('techcare_user');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login?expired=1';
      }
    }
    return Promise.reject(error);
  }
);

export function extractErrorMessage(error, fallback = 'Thao tác thất bại. Vui lòng thử lại.') {
  if (!error?.response) return 'Không thể kết nối máy chủ. Kiểm tra kết nối rồi thử lại.';
  return error?.response?.data?.message || fallback;
}

export function shouldRefreshRepairDetail(error) {
  const response = error.response;
  return response?.status === 409 || response?.data?.error === 'INVALID_STATE';
}

export default axiosClient;
