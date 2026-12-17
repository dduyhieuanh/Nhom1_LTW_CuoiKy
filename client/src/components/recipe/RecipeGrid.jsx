import RecipeCard from './RecipeCard';

const RecipeGrid = ({ recipes = [], favoriteIds = [], onToggleFavorite = null }) => (
  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
    {recipes.map((recipe) => (
      <RecipeCard
        key={recipe._id}
        recipe={recipe}
        isFavorite={favoriteIds.includes(recipe._id)}
        onToggleFavorite={onToggleFavorite}
      />
    ))}
  </div>
);

export default RecipeGrid;
