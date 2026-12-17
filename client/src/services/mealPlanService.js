import api from './api';

export const mealPlanService = {
  getWeek: async (weekStart) => {
    const { data } = await api.get('/meal-plans', { params: { weekStart } });
    return data;
  },
  setSlot: async (payload) => {
    const { data } = await api.put('/meal-plans/slot', payload);
    return data;
  },
  getShoppingList: async (weekStart) => {
    const { data } = await api.get('/meal-plans/shopping-list', {
      params: { weekStart },
    });
    return data;
  },
  clearWeek: async (weekStart) => {
    const { data } = await api.delete('/meal-plans', { params: { weekStart } });
    return data;
  },
};
