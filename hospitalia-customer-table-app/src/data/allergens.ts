import { AllergenDefinition, UKAllergen } from "@/types";

export const UK_ALLERGENS: AllergenDefinition[] = [
  {
    id: "celery",
    name: "Celery",
    code: "CEL",
    description: "Includes celery stalks, leaves, seeds and the root called celeriac.",
    iconName: "Salad",
  },
  {
    id: "cereals_gluten",
    name: "Cereals containing gluten",
    code: "GLU",
    description: "Wheat (spelt, Khorasan), rye, barley and oats.",
    iconName: "Wheat",
  },
  {
    id: "crustaceans",
    name: "Crustaceans",
    code: "CRU",
    description: "Crabs, lobster, prawns, scampi and shrimp.",
    iconName: "Shell",
  },
  {
    id: "eggs",
    name: "Eggs",
    code: "EGG",
    description: "Often found in cakes, sauces, pasta, quiche and mayonnaise.",
    iconName: "Egg",
  },
  {
    id: "fish",
    name: "Fish",
    code: "FSH",
    description: "Fish sauces, pizzas, relishes, salad dressings and bouillabaisse.",
    iconName: "Fish",
  },
  {
    id: "lupin",
    name: "Lupin",
    code: "LUP",
    description: "Lupin seeds and flour in pastry, bread and some kinds of pasta.",
    iconName: "Flower",
  },
  {
    id: "milk",
    name: "Milk",
    code: "MLK",
    description: "Butter, cheese, cream, milk powders and foods glazed with milk.",
    iconName: "Milk",
  },
  {
    id: "molluscs",
    name: "Molluscs",
    code: "MOL",
    description: "Mussels, land snails, squid and oysters, oyster sauces.",
    iconName: "Compass",
  },
  {
    id: "mustard",
    name: "Mustard",
    code: "MUS",
    description: "Liquid mustard, mustard powder, mustard seeds, dressings and marinades.",
    iconName: "Flame",
  },
  {
    id: "nuts",
    name: "Tree Nuts",
    code: "NUT",
    description: "Almonds, hazelnuts, walnuts, cashews, pecans, Brazil nuts, pistachios, macadamia.",
    iconName: "Nut",
  },
  {
    id: "peanuts",
    name: "Peanuts",
    code: "PNT",
    description: "Legume grown underground, peanut oil, satay sauces and biscuits.",
    iconName: "Bean",
  },
  {
    id: "sesame",
    name: "Sesame seeds",
    code: "SES",
    description: "Bread buns, tahini paste, hummus, salads and toasted sesame oil.",
    iconName: "Sparkles",
  },
  {
    id: "soya",
    name: "Soya",
    code: "SOY",
    description: "Tofu, edamame, soy milk, soy sauce, miso and vegetarian meat alternatives.",
    iconName: "Leaf",
  },
  {
    id: "sulphites",
    name: "Sulphur dioxide / sulphites",
    code: "SUL",
    description: "Used as preservative in dried fruit, meat products, soft drinks, wine and beer.",
    iconName: "Wine",
  },
];

export const ALLERGEN_MAP: Record<UKAllergen, AllergenDefinition> = UK_ALLERGENS.reduce(
  (acc, curr) => {
    acc[curr.id] = curr;
    return acc;
  },
  {} as Record<UKAllergen, AllergenDefinition>
);
