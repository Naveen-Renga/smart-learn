import api from './api';

export const reportService = {
  async getReport(type, params = {}) {
    const res = await api.get(`/reports/${type}`, { params });
    return res.data.data;
  },
  async downloadPdf(type, params = {}) {
    const res = await api.get(`/reports/${type}`, {
      params: { ...params, format: 'pdf' },
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `smartlearn-${type}.pdf`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};
