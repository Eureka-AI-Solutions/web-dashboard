import axios from 'axios';
import {useAuth} from "../store/auth.ts";


const getApiURL = (env: "local" | "prod") => {
    switch (env) {
        case "local":
            return 'http://localhost:8080/api';
        case "prod":
            return 'https://api.example.com/api';
        default:
            return 'http://localhost:8080/api';
    }
}

export const api = axios.create({
    baseURL: getApiURL(import.meta.env.VITE_ENV as "local" | "prod"),
    withCredentials: true,
});

api.interceptors.request.use((config) => {
    const auth = useAuth.getState();
    if (auth.accessToken) {
        config.headers.Authorization = `Bearer ${auth.accessToken}`;
    }
    return config;
});

api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;
        const auth = useAuth.getState();

        if (
            error.response?.status === 401 &&
            !originalRequest._retry &&
            !originalRequest.url.includes("/v1/login") &&
            !originalRequest.url.includes("/v1/refresh")
        ) {
            originalRequest._retry = true; // prevent infinite loop

            try {
                const {data} = await api.post('/v1/refresh');

                auth.setUserAndToken(data.token, data.user);

                originalRequest.headers.Authorization = `Bearer ${data.token}`;
                return api(originalRequest);

            } catch (refreshError) {
                auth.logout();
                window.location.href = '/login';
                return Promise.reject(refreshError);
            }
        }

        return Promise.reject(error);
    }
);