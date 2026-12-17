import { configureStore } from '@reduxjs/toolkit';
import favoritesReducer from './slices/favoritesSlice';
import mealPlanReducer from './slices/mealPlanSlice';

const store = configureStore({
  reducer: {
    favorites: favoritesReducer,
    mealPlan: mealPlanReducer,
  },
});

export default store;
