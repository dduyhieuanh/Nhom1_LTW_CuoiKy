import api from './api';

const buildProgressHandler = (onProgress) => {
  if (typeof onProgress !== 'function') return undefined;
  return (progressEvent) => {
    if (!progressEvent.total) return;
    const percent = Math.min(
      100,
      Math.round((progressEvent.loaded * 100) / progressEvent.total)
    );
    onProgress(percent);
  };
};

export const uploadService = {
  getConfig: async () => {
    const { data } = await api.get('/uploads/config');
    return data;
  },

  uploadImage: async (file, { onProgress } = {}) => {
    const formData = new FormData();
    formData.append('image', file);
    const { data } = await api.post('/uploads', formData, {
      onUploadProgress: buildProgressHandler(onProgress),
    });
    return data;
  },

  uploadMultipleImages: async (files, { onProgress } = {}) => {
    const formData = new FormData();
    Array.from(files || []).forEach((file) => {
      formData.append('images', file);
    });
    const { data } = await api.post('/uploads/multiple', formData, {
      onUploadProgress: buildProgressHandler(onProgress),
    });
    return data;
  },
};
