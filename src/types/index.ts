// ---------- Routes ----------
/** One GPS fix. `t` = epoch ms. Kept tiny because a 1h run is ~1–2k points. */
export interface RoutePoint {
  lat: number;
  lng: number;
  t: number;
  acc?: number; // accuracy in metres
}

export interface Route {
  id?: number;
  name: string;
  date: string; // ISO timestamp of start
  notes?: string;
  points: RoutePoint[];
  distanceM: number;
  durationS: number; // recorded (unpaused) time
  source: 'gps' | 'manual';
}

// ---------- Workouts ----------
export type ExerciseMode = 'reps' | 'time';

export interface Exercise {
  id: string;
  name: string;
  defaultMode: ExerciseMode;
  defaultReps?: number;
  defaultSeconds?: number;
  cue: string; // one-line form tip
  custom?: boolean;
}

export interface WorkoutStep {
  id: string;
  exerciseId: string;
  mode: ExerciseMode;
  reps?: number;
  seconds?: number;
}

/** A "workout route" = a named circuit you play through step by step. */
export interface WorkoutRoute {
  id?: number;
  name: string;
  description?: string;
  steps: WorkoutStep[];
  rounds: number;
  restBetweenStepsS: number;
  restBetweenRoundsS: number;
  builtIn?: boolean;
  updatedAt: number;
}

export interface WorkoutSession {
  id?: number;
  workoutId?: number;
  workoutName: string;
  startedAt: number;
  endedAt: number;
  durationS: number;
  roundsPlanned: number;
  roundsCompleted: number;
  stepsCompleted: number;
  stepsSkipped: number;
  totalReps: number;
}

// ---------- Meals ----------
export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface Macros {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

/** A reusable meal template, used for one-tap quick-add. */
export interface Meal extends Macros {
  id?: number;
  name: string;
  type: MealType;
  uses: number;
  lastUsed: number;
}

/** A logged meal on a given day. */
export interface MealEntry extends Macros {
  id?: number;
  date: string; // YYYY-MM-DD (local)
  name: string;
  type: MealType;
  notes?: string;
  photo?: string; // compressed JPEG data URL
  prepBatchId?: number;
  createdAt: number;
}

// ---------- Meal prep ----------
export interface PrepBatch {
  id?: number;
  name: string;
  recipeId?: string;
  portions: number;
  eaten: number;
  discarded: number;
  prepped: boolean;
  prepDate: string; // YYYY-MM-DD
  consumeBy: string; // YYYY-MM-DD
  containers?: string;
  notes?: string;
  perPortion?: Macros;
  createdAt: number;
}

// ---------- Recipes ----------
export type Allergen =
  | 'gluten' | 'dairy' | 'egg' | 'peanut' | 'treenut'
  | 'soy' | 'fish' | 'shellfish' | 'sesame' | 'mustard' | 'celery';

export type Diet = 'none' | 'vegetarian' | 'vegan' | 'pescatarian';

export interface RecipeIngredient {
  item: string;
  qty: string;
}

export interface Recipe {
  id: string;
  name: string;
  summary: string;
  servings: number;
  timeMin: number;
  ingredients: RecipeIngredient[];
  steps: string[];
  perServing: Macros;
  allergens: Allergen[];
  diets: Diet[]; // diets this recipe satisfies (besides 'none')
  keyIngredients: string[]; // lowercase matching terms
  tags: string[];
  variation?: string; // label of the rule-based flavour twist applied
}

// ---------- Profile / settings ----------
export type FitnessLevel = 'beginner' | 'intermediate' | 'advanced';
export type Theme = 'system' | 'light' | 'dark';

export interface Profile {
  id: 'me';
  name: string;
  fitnessLevel: FitnessLevel;
  goals: Macros; // daily targets; 0 = not set
  diet: Diet;
  allergens: Allergen[];
  dislikes: string[];
  pantry: string[]; // ingredients on hand
  theme: Theme;
  units: 'km' | 'mi';
  disclaimerAccepted: boolean;
}
