import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { favoriteService } from '../../services/favoriteService';
import { extractErrorMessage } from '../../utils/formatters';

export const fetchFavorites = createAsyncThunk(
  'favorites/fetchAll',
  async (_, { rejectWithValue }) => {
    try {
      const res = await favoriteService.getAll();
      return res.data || [];
    } catch (err) {
      return rejectWithValue(extractErrorMessage(err));
    }
  }
);

export const toggleFavorite = createAsyncThunk(
  'favorites/toggle',
  async (recipe, { getState, rejectWithValue }) => {
    try {
      const { ids } = getState().favorites;
      const recipeId = recipe._id;
      const isFav = ids.includes(recipeId);
      if (isFav) {
        await favoriteService.remove(recipeId);
        return { action: 'removed', recipeId };
      }
      const res = await favoriteService.add(recipeId);
      return { action: 'added', recipe: res.data || recipe };
    } catch (err) {
      return rejectWithValue(extractErrorMessage(err));
    }
  }
);

const initialState = {
  items: [],
  ids: [],
  loading: false,
  error: '',
};

const favoritesSlice = createSlice({
  name: 'favorites',
  initialState,
  reducers: {
    clearFavorites: () => initialState,
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchFavorites.pending, (state) => ({
        ...state,
        loading: true,
        error: '',
      }))
      .addCase(fetchFavorites.fulfilled, (state, action) => ({
        ...state,
        loading: false,
        items: action.payload,
        ids: action.payload.map((item) => item._id),
      }))
      .addCase(fetchFavorites.rejected, (state, action) => ({
        ...state,
        loading: false,
        error: action.payload || 'Không tải được danh sách yêu thích',
      }))
      .addCase(toggleFavorite.fulfilled, (state, action) => {
        if (action.payload.action === 'removed') {
          const nextItems = state.items.filter((item) => item._id !== action.payload.recipeId);
          return {
            ...state,
            items: nextItems,
            ids: state.ids.filter((id) => id !== action.payload.recipeId),
          };
        }
        const added = action.payload.recipe;
        const alreadyExists = state.ids.includes(added._id);
        return {
          ...state,
          items: alreadyExists ? state.items : [added, ...state.items],
          ids: alreadyExists ? state.ids : [...state.ids, added._id],
        };
      });
  },
});

export const { clearFavorites } = favoritesSlice.actions;
export default favoritesSlice.reducer;
