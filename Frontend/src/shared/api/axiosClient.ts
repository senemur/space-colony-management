import axios from 'axios';

export const axiosClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

axiosClient.interceptors.request.use(
  (config) => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (typeof window !== 'undefined') {
      let title = 'Bağlantı Hatası';
      let message = error.message || 'Sunucu ile iletişim kurulamadı.';
      const status = error.response?.status;

      if (status === 401) {
        localStorage.removeItem('token');
        title = 'Yetkilendirme Hatası';
        message = 'Oturum süreniz doldu veya yetkiniz bulunmuyor.';
      } else if (error.response?.data) {
        const data = error.response.data;

        // ASP.NET RFC 7807 ProblemDetails / ValidationProblemDetails
        if (data.Title) title = data.Title;
        else if (data.title) title = data.title;

        if (data.Detail) message = data.Detail;
        else if (data.detail) message = data.detail;
        else if (typeof data === 'string') message = data;

        // Validation errors array
        if (Array.isArray(data.Errors) && data.Errors.length > 0) {
          const fieldMsgs: string[] = [];
          data.Errors.forEach((errItem: any) => {
            if (errItem.Errors && Array.isArray(errItem.Errors)) {
              errItem.Errors.forEach((e: any) => {
                if (typeof e === 'string') fieldMsgs.push(e);
                else if (e.Message) fieldMsgs.push(e.Message);
              });
            } else if (errItem.Message) {
              fieldMsgs.push(errItem.Message);
            }
          });
          if (fieldMsgs.length > 0) {
            message = fieldMsgs.slice(0, 3).join(' • ');
          }
        }
      }

      window.dispatchEvent(
        new CustomEvent('scm-toast', {
          detail: {
            type: status && status < 500 ? 'warning' : 'error',
            title,
            message,
          },
        })
      );
    }

    return Promise.reject(error);
  }
);
