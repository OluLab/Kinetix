import type { Allergen, Diet, Macros, Recipe } from '../../types';

/**
 * Curated, offline recipe set. Macros are rough per-serving estimates and
 * allergen tags are best-effort — always check your actual product labels.
 */
const r = (
  id: string, name: string, summary: string, servings: number, timeMin: number,
  ingredients: [string, string][], steps: string[], m: [number, number, number, number],
  allergens: Allergen[], diets: Diet[], keyIngredients: string[], tags: string[],
): Recipe => ({
  id, name, summary, servings, timeMin, steps, allergens, diets, keyIngredients, tags,
  ingredients: ingredients.map(([item, qty]) => ({ item, qty })),
  perServing: { calories: m[0], protein: m[1], carbs: m[2], fat: m[3] },
});

export const RECIPES: Recipe[] = [
  r('garlic-chicken-rice', 'Garlic chicken rice bowl', 'Juicy garlic chicken, fluffy rice and charred broccoli. Meal-prep classic.', 4, 30,
    [['chicken breast', '600 g'], ['rice (dry)', '280 g'], ['broccoli', '1 large head'], ['garlic', '5 cloves'], ['olive oil', '2 tbsp'], ['lemon', '1'], ['salt & pepper', 'to taste']],
    ['Cook the rice per pack instructions.', 'Dice chicken, season with salt, pepper and half the crushed garlic.', 'Fry chicken in 1 tbsp oil over high heat 6–8 min until cooked through (no pink, juices clear).', 'Toss broccoli florets in the rest of the oil and garlic; pan-fry or roast 8 min until charred.', 'Split rice, chicken and broccoli into 4 boxes; squeeze over lemon.'],
    [520, 44, 58, 11], [], [], ['chicken', 'rice', 'broccoli', 'garlic'], ['lunch', 'dinner', 'prep']),

  r('jollof-chicken', 'Jollof rice with grilled chicken', 'Smoky tomato-pepper rice with spiced chicken thighs.', 4, 60,
    [['long-grain rice (dry)', '300 g'], ['chicken thighs, skinless', '600 g'], ['tinned plum tomatoes', '400 g'], ['red peppers', '2'], ['scotch bonnet', '½ (optional)'], ['onions', '2'], ['tomato purée', '2 tbsp'], ['stock cube (check label — often contains celery)', '1'], ['curry powder & thyme', '1 tsp each'], ['bay leaves', '2'], ['vegetable oil', '2 tbsp']],
    ['Blend tomatoes, peppers, 1 onion and scotch bonnet until smooth.', 'Season chicken with curry, thyme, salt; grill or bake at 200°C for 25–30 min until cooked through.', 'Fry the other onion (sliced) in oil, add purée and fry 2 min, then add the blend and cook down 15 min.', 'Wash rice, add to the sauce with crumbled stock cube, bay and 400 ml water. Cover tightly with foil + lid.', 'Cook on low 25–30 min, stirring once, until rice is tender. Serve with the chicken.'],
    [610, 38, 74, 16], ['celery'], [], ['rice', 'chicken', 'tomato', 'pepper', 'onion'], ['dinner', 'prep']),

  r('chicken-stir-fry', 'Chicken & veg noodle stir-fry', 'Fast weeknight wok job — 15 minutes start to finish.', 2, 15,
    [['chicken breast', '300 g'], ['egg noodles', '2 nests'], ['bell pepper', '1'], ['broccoli', '150 g'], ['spring onions', '3'], ['soy sauce', '3 tbsp'], ['garlic', '2 cloves'], ['ginger', '1 thumb'], ['oil', '1 tbsp']],
    ['Cook noodles, drain and rinse in cold water.', 'Slice chicken thin; stir-fry in hot oil 4–5 min until cooked.', 'Add sliced veg, garlic and ginger; fry 3 min.', 'Toss in noodles and soy sauce; heat through and serve.'],
    [540, 42, 56, 14], ['soy', 'gluten', 'egg'], [], ['chicken', 'noodle', 'pepper', 'broccoli'], ['dinner', 'quick']),

  r('turkey-chilli', 'Turkey chilli con carne', 'Lean, high-protein chilli that freezes perfectly.', 4, 40,
    [['turkey mince (5% fat)', '500 g'], ['kidney beans (tin)', '400 g'], ['chopped tomatoes', '400 g'], ['onion', '1'], ['red pepper', '1'], ['garlic', '2 cloves'], ['chilli powder, cumin, paprika', '1 tsp each'], ['rice (dry)', '240 g']],
    ['Fry diced onion and pepper 5 min, add garlic and spices.', 'Add turkey, break it up and brown 5 min.', 'Add tomatoes and drained beans; simmer 20 min.', 'Serve with rice. Keeps 3 days in the fridge or 3 months frozen.'],
    [480, 39, 56, 8], [], [], ['turkey', 'mince', 'bean', 'tomato', 'rice'], ['dinner', 'prep']),

  r('beef-sweet-potato-hash', 'Beef & sweet potato hash', 'One-pan, crispy-edged hash with greens.', 2, 30,
    [['lean beef mince', '300 g'], ['sweet potatoes', '2 medium'], ['onion', '1'], ['spinach', '2 handfuls'], ['smoked paprika', '1 tsp'], ['olive oil', '1 tbsp']],
    ['Dice sweet potato small; fry in oil 12 min, covered, stirring often.', 'Push aside, add onion and mince; brown 6–8 min until no pink remains.', 'Stir in paprika and spinach until wilted. Season and serve.'],
    [560, 35, 46, 24], [], [], ['beef', 'mince', 'sweet potato', 'spinach'], ['dinner', 'lunch']),

  r('salmon-traybake', 'Lemon salmon & potato traybake', 'Everything on one tray, minimal washing up.', 2, 35,
    [['salmon fillets', '2'], ['baby potatoes', '400 g'], ['green beans', '200 g'], ['lemon', '1'], ['olive oil', '1 tbsp'], ['dill or parsley', 'small bunch']],
    ['Heat oven to 200°C. Halve potatoes, toss in oil, roast 20 min.', 'Add beans and salmon, top with lemon slices.', 'Roast 12–15 min more until salmon flakes easily.', 'Finish with herbs and a squeeze of lemon.'],
    [560, 36, 40, 27], ['fish'], ['pescatarian'], ['salmon', 'potato', 'green bean', 'lemon'], ['dinner']),

  r('tuna-pasta-bake', 'Tuna & sweetcorn pasta bake', 'Cheap, filling and great cold the next day.', 4, 35,
    [['pasta (dry)', '320 g'], ['tinned tuna', '2 tins'], ['sweetcorn', '200 g'], ['passata', '500 g'], ['cheddar', '80 g'], ['onion', '1']],
    ['Heat oven to 200°C. Cook pasta 2 min less than pack says.', 'Fry onion, add passata and simmer 5 min.', 'Mix pasta, sauce, drained tuna and sweetcorn in a dish.', 'Top with cheese, bake 15 min until bubbling.'],
    [520, 35, 64, 12], ['fish', 'gluten', 'dairy'], ['pescatarian'], ['tuna', 'pasta', 'sweetcorn', 'cheese'], ['dinner', 'prep']),

  r('egg-fried-rice', 'Egg fried rice with peas', 'Use up leftover rice in 10 minutes.', 2, 10,
    [['cooked rice (cold, from the fridge)', '400 g'], ['eggs', '3'], ['frozen peas', '150 g'], ['spring onions', '3'], ['soy sauce', '2 tbsp'], ['oil', '1 tbsp']],
    ['Heat oil in a wok until very hot.', 'Scramble eggs, then add rice and peas; fry 4 min.', 'Add soy and spring onions. Rice must be steaming hot all the way through.'],
    [480, 18, 70, 14], ['egg', 'soy', 'gluten'], ['vegetarian', 'pescatarian'], ['egg', 'rice', 'pea'], ['lunch', 'quick']),

  r('chickpea-curry', 'Chickpea & spinach curry', 'Creamy coconut curry, vegan and freezer-friendly.', 4, 30,
    [['chickpeas (tin)', '2 × 400 g'], ['spinach', '200 g'], ['chopped tomatoes', '400 g'], ['coconut milk (light)', '400 ml'], ['onion', '1'], ['garlic', '3 cloves'], ['ginger', '1 thumb'], ['curry powder', '2 tbsp'], ['rice (dry)', '240 g']],
    ['Fry onion 5 min, add garlic, ginger and curry powder for 1 min.', 'Add tomatoes, coconut milk and drained chickpeas; simmer 15 min.', 'Stir in spinach until wilted. Serve with rice.'],
    [520, 16, 72, 17], [], ['vegan', 'vegetarian', 'pescatarian'], ['chickpea', 'spinach', 'coconut', 'tomato', 'rice'], ['dinner', 'prep']),

  r('red-lentil-dal', 'Red lentil dal', 'Budget protein. Warming, simple, freezes well.', 4, 30,
    [['red lentils', '300 g'], ['onion', '1'], ['chopped tomatoes', '400 g'], ['garlic', '3 cloves'], ['ginger', '1 thumb'], ['turmeric & cumin', '1 tsp each'], ['oil', '1 tbsp']],
    ['Fry onion, garlic, ginger and spices 5 min.', 'Add rinsed lentils, tomatoes and 800 ml water.', 'Simmer 20 min, stirring, until thick and soft. Season well.'],
    [380, 21, 58, 6], [], ['vegan', 'vegetarian', 'pescatarian'], ['lentil', 'onion', 'tomato'], ['dinner', 'lunch', 'prep']),

  r('black-bean-bowl', 'Black bean burrito bowl', 'Fresh, zingy and packs well for lunch.', 2, 20,
    [['black beans (tin)', '400 g'], ['rice (dry)', '140 g'], ['sweetcorn', '150 g'], ['red pepper', '1'], ['avocado', '1'], ['lime', '1'], ['cumin & smoked paprika', '1 tsp each']],
    ['Cook rice; stir in lime juice and zest.', 'Warm beans with spices and a splash of water.', 'Char sweetcorn and sliced pepper in a dry pan.', 'Build bowls; add avocado just before eating.'],
    [590, 20, 92, 15], [], ['vegan', 'vegetarian', 'pescatarian'], ['black bean', 'rice', 'sweetcorn', 'avocado'], ['lunch', 'prep']),

  r('tofu-teriyaki', 'Tofu & broccoli teriyaki', 'Crispy tofu in a sticky glaze.', 2, 25,
    [['firm tofu', '400 g'], ['broccoli', '200 g'], ['rice (dry)', '140 g'], ['soy sauce', '3 tbsp'], ['maple syrup', '1 tbsp'], ['cornflour', '1 tbsp'], ['garlic & ginger', '1 tsp each']],
    ['Press and cube tofu; toss in cornflour and fry until golden.', 'Steam or fry broccoli 4 min.', 'Mix soy, syrup, garlic, ginger + 3 tbsp water; add to pan and bubble until sticky.', 'Serve over rice.'],
    [500, 27, 64, 14], ['soy', 'gluten'], ['vegan', 'vegetarian', 'pescatarian'], ['tofu', 'broccoli', 'rice'], ['dinner']),

  r('overnight-oats', 'Protein overnight oats', 'Make 4 jars on Sunday, breakfast sorted.', 4, 5,
    [['rolled oats', '200 g'], ['milk', '400 ml'], ['Greek yoghurt', '400 g'], ['berries', '300 g'], ['honey', '2 tbsp']],
    ['Mix oats, milk, yoghurt and honey.', 'Split into 4 jars, top with berries.', 'Refrigerate overnight; eat within 3 days.'],
    [410, 24, 56, 9], ['gluten', 'dairy'], ['vegetarian', 'pescatarian'], ['oat', 'milk', 'yoghurt', 'berries'], ['breakfast', 'prep', 'quick']),

  r('veggie-omelette', 'Loaded veggie omelette', 'High-protein breakfast in 8 minutes.', 1, 8,
    [['eggs', '3'], ['pepper', '½'], ['spinach', '1 handful'], ['cheddar', '20 g'], ['onion', '¼']],
    ['Soften chopped onion and pepper in a non-stick pan.', 'Add beaten eggs, swirl; add spinach and cheese.', 'Fold once set (no runny egg). Serve.'],
    [380, 27, 7, 27], ['egg', 'dairy'], ['vegetarian', 'pescatarian'], ['egg', 'pepper', 'spinach', 'cheese'], ['breakfast', 'quick']),

  r('greek-chicken-wraps', 'Greek chicken wraps', 'Oregano chicken, tzatziki-style yoghurt and crunchy salad.', 2, 20,
    [['chicken breast', '300 g'], ['tortilla wraps', '2 large'], ['Greek yoghurt', '100 g'], ['cucumber', '½'], ['lettuce', '2 handfuls'], ['oregano', '1 tsp'], ['lemon', '½']],
    ['Season chicken with oregano, lemon and salt; grill 6–8 min each side until cooked.', 'Grate cucumber into yoghurt with a pinch of salt.', 'Slice chicken and build wraps with lettuce and yoghurt.'],
    [520, 44, 44, 15], ['gluten', 'dairy'], [], ['chicken', 'wrap', 'yoghurt', 'cucumber'], ['lunch', 'quick']),

  r('suya-beef', 'Suya-spiced beef with salad', 'Nigerian street-food flavours, grilled at home.', 2, 25,
    [['beef steak (sirloin/rump)', '350 g'], ['suya spice (yaji — contains peanut)', '2 tbsp'], ['red onion', '1'], ['tomatoes', '2'], ['cucumber', '½'], ['oil', '1 tbsp']],
    ['Slice beef thin, rub with oil and suya spice; rest 10 min.', 'Thread on skewers or lay on a tray; grill on high 3–4 min each side.', 'Serve with sliced onion, tomato and cucumber.'],
    [450, 40, 12, 26], ['peanut'], [], ['beef', 'steak', 'onion', 'tomato', 'cucumber'], ['dinner']),

  r('beans-plantain', 'Bean & plantain stew', 'Comforting black-eyed bean stew with fried plantain.', 4, 45,
    [['black-eyed beans (tin)', '2 × 400 g'], ['ripe plantains', '2'], ['chopped tomatoes', '400 g'], ['red pepper', '1'], ['onion', '1'], ['scotch bonnet', '¼ (optional)'], ['palm or vegetable oil', '2 tbsp']],
    ['Blend tomatoes, pepper, half the onion and scotch bonnet.', 'Fry remaining sliced onion in oil, add the blend, cook 15 min.', 'Add drained beans and simmer 10 min; season.', 'Slice plantain and fry or air-fry until golden. Serve together.'],
    [560, 18, 84, 16], [], ['vegan', 'vegetarian', 'pescatarian'], ['bean', 'plantain', 'tomato', 'pepper', 'onion'], ['dinner', 'prep']),

  r('garlic-prawn-pasta', 'Garlic prawn spaghetti', 'Restaurant-feel pasta in 15 minutes.', 2, 15,
    [['spaghetti (dry)', '180 g'], ['raw king prawns', '250 g'], ['garlic', '4 cloves'], ['cherry tomatoes', '200 g'], ['chilli flakes', '½ tsp'], ['olive oil', '2 tbsp'], ['parsley', 'handful']],
    ['Cook spaghetti; keep a mug of pasta water.', 'Fry garlic and chilli in oil 1 min, add halved tomatoes 3 min.', 'Add prawns, cook 3 min until pink all over.', 'Toss with pasta and a splash of pasta water; finish with parsley.'],
    [540, 32, 70, 14], ['shellfish', 'gluten'], ['pescatarian'], ['prawn', 'pasta', 'garlic', 'tomato'], ['dinner', 'quick']),

  r('pb-banana-smoothie', 'Peanut butter banana smoothie', 'Post-workout shake from the cupboard.', 1, 5,
    [['banana', '1'], ['milk', '300 ml'], ['peanut butter', '1 tbsp'], ['oats', '30 g']],
    ['Blend everything until smooth. Add ice if you like.'],
    [480, 20, 62, 17], ['dairy', 'peanut', 'gluten'], ['vegetarian', 'pescatarian'], ['banana', 'milk', 'peanut butter', 'oat'], ['breakfast', 'snack', 'quick']),

  r('egg-muffins', 'Egg & spinach breakfast muffins', 'Grab-and-go protein; reheat until piping hot.', 3, 25,
    [['eggs', '6'], ['spinach', '2 handfuls'], ['pepper', '1'], ['cheddar', '50 g']],
    ['Heat oven to 180°C, oil a 6-hole muffin tin.', 'Whisk eggs; stir in chopped spinach, pepper and cheese.', 'Pour into tin, bake 18–20 min until set all the way through.'],
    [260, 20, 4, 18], ['egg', 'dairy'], ['vegetarian', 'pescatarian'], ['egg', 'spinach', 'pepper', 'cheese'], ['breakfast', 'snack', 'prep']),
];

// ---------- rule-based flavour twists ----------
export interface Variation {
  id: string;
  label: string;
  add: [string, string][];
  step: string;
  allergens: Allergen[];
  notFor: Diet[]; // diets this twist would break
  delta: Partial<Macros>;
  fits: (r: Recipe) => boolean;
}

const SWEET = new Set(['overnight-oats', 'pb-banana-smoothie']);
const savoury = (x: Recipe) => !SWEET.has(x.id);

export const VARIATIONS: Variation[] = [
  { id: 'classic', label: 'Classic', add: [], step: '', allergens: [], notFor: [], delta: {}, fits: () => true },
  { id: 'chilli-lime', label: 'Chilli-lime twist', add: [['lime', '1'], ['chilli flakes', '½ tsp']], step: 'Finish with lime zest, a squeeze of juice and chilli flakes.', allergens: [], notFor: [], delta: { calories: 5 }, fits: savoury },
  { id: 'smoky', label: 'Smoky paprika twist', add: [['smoked paprika', '1 tsp'], ['cumin', '½ tsp']], step: 'Add the smoked paprika and cumin with the main protein or veg.', allergens: [], notFor: [], delta: {}, fits: savoury },
  { id: 'garlic-herb', label: 'Garlic & herb twist', add: [['garlic', '2 extra cloves'], ['fresh parsley', 'handful']], step: 'Stir through extra crushed garlic in the last minute, then the herbs.', allergens: [], notFor: [], delta: { calories: 10 }, fits: savoury },
  { id: 'ginger-soy', label: 'Ginger-soy twist', add: [['soy sauce (or tamari for gluten-free)', '1 tbsp'], ['fresh ginger', '1 tsp grated']], step: 'Splash in the soy and ginger at the end of cooking.', allergens: ['soy', 'gluten'], notFor: [], delta: { calories: 10 }, fits: savoury },
  { id: 'suya', label: 'Suya-spice twist', add: [['suya spice (yaji — contains peanut)', '1 tbsp']], step: 'Dust the protein with suya spice before cooking.', allergens: ['peanut'], notFor: [], delta: { calories: 30, fat: 2 }, fits: (x) => savoury(x) && !x.diets.includes('vegan') },
  { id: 'yoghurt', label: 'Herby yoghurt drizzle', add: [['Greek yoghurt', '2 tbsp per serving'], ['mint or dill', 'small handful']], step: 'Serve with a dollop of yoghurt mixed with chopped herbs.', allergens: ['dairy'], notFor: ['vegan'], delta: { calories: 35, protein: 3 }, fits: savoury },
  { id: 'cinnamon-seeds', label: 'Cinnamon & seeds', add: [['cinnamon', '½ tsp'], ['pumpkin seeds', '1 tbsp']], step: 'Top with cinnamon and pumpkin seeds.', allergens: [], notFor: [], delta: { calories: 40, protein: 2, fat: 3 }, fits: (x) => SWEET.has(x.id) },
];

export const ALLERGENS: { id: Allergen; label: string }[] = [
  { id: 'gluten', label: 'Gluten' }, { id: 'dairy', label: 'Dairy' }, { id: 'egg', label: 'Egg' },
  { id: 'peanut', label: 'Peanut' }, { id: 'treenut', label: 'Tree nuts' }, { id: 'soy', label: 'Soy' },
  { id: 'fish', label: 'Fish' }, { id: 'shellfish', label: 'Shellfish' }, { id: 'sesame', label: 'Sesame' },
  { id: 'mustard', label: 'Mustard' }, { id: 'celery', label: 'Celery' },
];
