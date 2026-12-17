import api from './api';

export const favoriteService = {
  getAll: async () => {
    const { data } = await api.get('/favorites');
    return data;
  },
  add: async (recipeId) => {
    const { data } = await api.post('/favorites', { recipeId });
    return data;
  },
  remove: async (recipeId) => {
    const { data } = await api.delete(`/favorites/${recipeId}`);
    return data;
  },
};
