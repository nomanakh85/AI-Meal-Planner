
import React, { useState, useCallback } from 'react';
import { generateMealPlan } from '../services/geminiService';
import type { MealPlan } from '../types';

const LoadingSpinner: React.FC = () => (
  <div className="flex flex-col items-center justify-center space-y-4">
    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-primary"></div>
    <p className="text-lg text-gray-300">Generating your gourmet plan...</p>
  </div>
);

const MealPlanner: React.FC = () => {
  const [dietaryNeeds, setDietaryNeeds] = useState('');
  const [ingredients, setIngredients] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [mealPlan, setMealPlan] = useState<MealPlan | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleGeneratePlan = useCallback(async () => {
    if (!dietaryNeeds.trim()) {
      setError('Please specify your dietary needs or preferences.');
      return;
    }
    setIsLoading(true);
    setError(null);
    setMealPlan(null);

    try {
      const plan = await generateMealPlan(dietaryNeeds, ingredients);
      setMealPlan(plan);
    } catch (e) {
      console.error(e);
      setError('Failed to generate meal plan. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [dietaryNeeds, ingredients]);

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-base-300 p-6 rounded-xl shadow-2xl mb-8">
        <h2 className="text-3xl font-bold mb-4 text-white">AI Meal Planner</h2>
        <p className="text-gray-400 mb-6">Describe your dietary preferences, list any ingredients you have on hand, and let our AI chef craft a personalized meal plan for you.</p>
        
        <div className="space-y-4">
          <textarea
            value={dietaryNeeds}
            onChange={(e) => setDietaryNeeds(e.target.value)}
            placeholder="e.g., Low-carb, vegetarian, for a family of 4, loves spicy food..."
            className="w-full p-3 bg-base-200 rounded-lg border border-base-100 focus:ring-2 focus:ring-brand-primary focus:outline-none transition-shadow"
            rows={3}
          />
          <textarea
            value={ingredients}
            onChange={(e) => setIngredients(e.target.value)}
            placeholder="Optional: list ingredients you have (e.g., chicken breast, broccoli, quinoa, tomatoes)"
            className="w-full p-3 bg-base-200 rounded-lg border border-base-100 focus:ring-2 focus:ring-brand-primary focus:outline-none transition-shadow"
            rows={3}
          />
          <button
            onClick={handleGeneratePlan}
            disabled={isLoading}
            className="w-full bg-brand-primary text-white font-bold py-3 px-4 rounded-lg hover:bg-green-600 transition-colors disabled:bg-gray-500 disabled:cursor-not-allowed flex items-center justify-center"
          >
            {isLoading ? 'Crafting Your Plan...' : 'Generate Meal Plan'}
          </button>
        </div>
        {error && <p className="text-red-400 mt-4 text-center">{error}</p>}
      </div>

      {isLoading && <LoadingSpinner />}
      
      {mealPlan && (
        <div className="space-y-8">
          {mealPlan.plan.map((dailyPlan) => (
            <div key={dailyPlan.day} className="bg-base-300 p-6 rounded-xl shadow-xl">
              <h3 className="text-2xl font-bold text-brand-secondary mb-4 border-b-2 border-base-100 pb-2">{dailyPlan.day}</h3>
              <div className="space-y-6">
                {dailyPlan.meals.map((meal, mealIndex) => (
                  <div key={mealIndex} className="bg-base-200 p-4 rounded-lg">
                    <h4 className="text-xl font-semibold text-white">{meal.mealType}: <span className="text-gray-300 font-normal">{meal.recipe.recipeName}</span></h4>
                    <p className="text-sm text-gray-400 mb-3">Prep Time: {meal.recipe.prepTime}</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <h5 className="font-bold mb-2 text-gray-300">Ingredients</h5>
                        <ul className="list-disc list-inside text-gray-400 space-y-1">
                          {meal.recipe.ingredients.map((ing, i) => <li key={i}>{ing}</li>)}
                        </ul>
                      </div>
                      <div>
                        <h5 className="font-bold mb-2 text-gray-300">Instructions</h5>
                        <ol className="list-decimal list-inside text-gray-400 space-y-1">
                          {meal.recipe.instructions.map((inst, i) => <li key={i}>{inst}</li>)}
                        </ol>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MealPlanner;
