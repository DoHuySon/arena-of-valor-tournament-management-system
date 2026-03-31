// ...existing code...
import axios from "axios";

const baseURL = (import.meta as any).env?.VITE_API_BASE_URL || "http://localhost:8084";
console.log(baseURL);

const axiosInstance = axios.create({
    baseURL: baseURL,
    // remove global Content-Type to avoid forcing application/json for FormData
    // headers: {
    //     "Content-Type": "application/json",
    // },
});

// Biến để theo dõi trạng thái refresh token
let isRefreshing = false;
let failedQueue: any[] = [];

// Xử lý hàng đợi các request thất bại
const processQueue = (error: any, token: string | null = null) => {
    failedQueue.forEach(prom => {
        if (error) {
            prom.reject(error);
        } else {
            prom.resolve(token);
        }
    });
    failedQueue = [];
};

// DEBUG: Log when token changes
const setAuthToken = (token: string | null) => {
    if (token) {
        console.log('Setting auth token:', token.substring(0, 10) + '...');
        axiosInstance.defaults.headers.common["Authorization"] = `Bearer ${token}`;
        localStorage.setItem("accessToken", token);
    } else {
        console.log('Removing auth token');
        delete axiosInstance.defaults.headers.common["Authorization"];
        localStorage.removeItem("accessToken");
    }
};

// Export function to clear auth token (for logout)
export const clearAuthToken = () => {
    console.log('Clearing all auth data');
    delete axiosInstance.defaults.headers.common["Authorization"];
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
};

// Khởi tạo token từ localStorage nếu có
const token = localStorage.getItem("accessToken");
if (token) {
    setAuthToken(token);
}

// Request interceptor để thêm token vào header
axiosInstance.interceptors.request.use(
    (config) => {
        // Lấy token từ localStorage mỗi lần request để đảm bảo dùng token mới nhất
        const token = localStorage.getItem("accessToken");
        if (token) {
            // Đảm bảo headers object tồn tại
            config.headers = config.headers || {};
            config.headers.Authorization = `Bearer ${token}`;
            console.log('Request to:', config.url, 'with token:', token.substring(0, 10) + '...');
        } else {
            console.log('Request to:', config.url, 'without token');
        }

        // Nếu gửi FormData, xóa Content-Type để browser/axios tự set multipart/form-data với boundary
        if (config.data instanceof FormData) {
            if (config.headers) {
                delete config.headers['Content-Type'];
                delete config.headers['content-type'];
            }
            console.log('Sending FormData to', config.url);
        }

        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Response interceptor để xử lý debug và refresh token
axiosInstance.interceptors.response.use(
    (response) => {
        // Debug thông tin response
        console.log('API Response:', {
            url: response.config.url,
            status: response.status,
            data: response.data?.data || 'N/A'
        });
        return response;
    },
    async (error) => {
        console.error('API Error:', {
            url: error.config?.url,
            status: error.response?.status,
            message: error.message,
            responseData: error.response?.data
        });

        const originalRequest = error.config;

        // Xử lý lỗi 401 Unauthorized - token hết hạn hoặc không hợp lệ
        if (error?.response?.status === 401 && !originalRequest._retry) {
            originalRequest._retry = true;
            const refreshToken = localStorage.getItem("refreshToken");

            if (!refreshToken) {
                console.log("No refresh token available");
                // Chỉ đánh dấu lỗi, không tự chuyển hướng
                error.isAuthError = true;
                return Promise.reject(error);
            }

            if (isRefreshing) {
                console.log("Token refresh already in progress, adding request to queue");
                return new Promise((resolve, reject) => {
                    failedQueue.push({ resolve, reject });
                })
                    .then((token) => {
                        originalRequest.headers = originalRequest.headers || {};
                        originalRequest.headers.Authorization = `Bearer ${token}`;
                        return axiosInstance(originalRequest);
                    })
                    .catch((err) => {
                        return Promise.reject(err);
                    });
            }

            console.log("Starting token refresh process");
            isRefreshing = true;

            return new Promise(async (resolve, reject) => {
                try {
                    // Gọi đúng endpoint backend hiện tại và gửi refresh token theo header 'refresh-token'
                    const response = await axios.post(
                        baseURL + "/api/auth/refresh-token",
                        null,
                        { headers: { 'refresh-token': refreshToken } }
                    );

                    // backend có thể trả { data: { accessToken: ... }} hoặc { accessToken: ... }
                    const newToken = response.data?.data || response.data?.data.accessToken;
                    if (!newToken) throw new Error('No access token in refresh response');

                    console.log("Token refreshed successfully");

                    setAuthToken(newToken);
                    processQueue(null, newToken);

                    originalRequest.headers = originalRequest.headers || {};
                    originalRequest.headers.Authorization = `Bearer ${newToken}`;
                    resolve(axiosInstance(originalRequest));
                } catch (err) {
                    console.log("Token refresh failed:", err);
                    processQueue(err, null);

                    // Đánh dấu lỗi xác thực để component xử lý
                    error.isAuthError = true;
                    reject(error);
                } finally {
                    isRefreshing = false;
                }
            });
        }

        // Đối với lỗi 403 Forbidden
        if (error?.response?.status === 403) {
            console.log("Access forbidden (403)");
            error.isAuthError = true;
        }

        return Promise.reject(error);
    }
);

export default axiosInstance;
