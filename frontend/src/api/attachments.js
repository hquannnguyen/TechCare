import axiosClient from './axiosClient';

export const attachmentApi = {
  createRequest: (request, files, onUploadProgress) => {
    const body = new FormData();
    body.append('request', new Blob([JSON.stringify(request)], { type: 'application/json' }));
    files.forEach(file => body.append('files', file));
    return axiosClient.post('/repair-requests', body, {
      headers: { 'Content-Type': undefined }, timeout: 120000, onUploadProgress,
    });
  },
  list: (requestId, signal) => axiosClient.get(`/repair-requests/${requestId}/attachments`, { signal }),
  content: async (requestId, id, signal) => {
    try {
      return await axiosClient.get(`/repair-requests/${requestId}/attachments/${id}/content`, {
        responseType: 'blob', timeout: 120000, signal,
      });
    } catch (error) {
      // Blob responses also wrap Spring's JSON error; preserve its original message.
      if (error.response?.data instanceof Blob) {
        try { error.response.data = JSON.parse(await error.response.data.text()); } catch { /* use fallback */ }
      }
      throw error;
    }
  },
};
