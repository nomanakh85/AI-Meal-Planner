
export interface Recipe {
  recipeName: string;
  ingredients: string[];
  instructions: string[];
  prepTime: string;
}

export interface Meal {
  mealType: 'Breakfast' | 'Lunch' | 'Dinner' | 'Snack';
  recipe: Recipe;
}

export interface DailyPlan {
  day: string;
  meals: Meal[];
}

export interface MealPlan {
  plan: DailyPlan[];
}
