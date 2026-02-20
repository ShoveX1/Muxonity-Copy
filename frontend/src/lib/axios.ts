import axios from 'axios';


// 1. Creamos una instancia de Axios (recomendado para no ensuciar el global)
export const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000/api',
});


// 2. Configuramos el interceptor
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('access');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// aqui se puede interceptar errores 401 (token vencido) automaticamente
api.interceptors.response.use(
    (response) => response,
    (error) => {
        // si la API dice "No autorizado", mandar al login
        // Pero NO si el error viene de los endpoints de autenticación (login/refresh)
        const isAuthRequest = error.config?.url?.includes('token/') || error.config?.url?.includes('register/');
        
        if (error.response?.status === 401 && !isAuthRequest) {
            localStorage.removeItem('access');
            localStorage.removeItem('refresh');
            window.location.href = '/';
        }
        return Promise.reject(error);
    }
);