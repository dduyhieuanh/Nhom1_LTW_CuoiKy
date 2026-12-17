import api from './api';

export const recipeService = {
  getAll: async (params = {}, signal) => {
    const { data } = await api.get('/recipes', { params, signal });
    return data;
  },
  getMyRecipes: async (params = {}) => {
    const { data } = await api.get('/recipes/my', { params });
    return data;
  },
  getTopRated: async (limit = 10) => {
    const { data } = await api.get('/recipes/top-rated', { params: { limit } });
    return data;
  },
  getById: async (id) => {
    const { data } = await api.get(`/recipes/${id}`);
    return data;
  },
  create: async (payload) => {
    const { data } = await api.post('/recipes', payload);
    return data;
  },
  update: async (id, payload) => {
    const { data } = await api.put(`/recipes/${id}`, payload);
    return data;
  },
  remove: async (id) => {
    const { data } = await api.delete(`/recipes/${id}`);
    return data;
  },
};
