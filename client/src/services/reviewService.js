import api from './api';

export const reviewService = {
  getByRecipe: async (recipeId, includeHidden = false) => {
    const { data } = await api.get(`/recipes/${recipeId}/reviews`, {
      params: includeHidden ? { includeHidden: 'true' } : {},
    });
    return data;
  },
  create: async (recipeId, payload) => {
    const { data } = await api.post(`/recipes/${recipeId}/reviews`, payload);
    return data;
  },
  update: async (reviewId, payload) => {
    const { data } = await api.put(`/reviews/${reviewId}`, payload);
    return data;
  },
  remove: async (reviewId) => {
    const { data } = await api.delete(`/reviews/${reviewId}`);
    return data;
  },
  getAllAdmin: async (params = {}) => {
    const { data } = await api.get('/reviews', { params });
    return data;
  },
  toggleVisibility: async (reviewId, payload) => {
    const { data } = await api.patch(`/reviews/${reviewId}/visibility`, payload);
    return data;
  },
};
