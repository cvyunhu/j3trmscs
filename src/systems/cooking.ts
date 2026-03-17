import recipesData from '@/../data/recipes.json'
import { getInventoryItemCount, removeInventoryItem, addInventoryItem } from '@/state/gameState'

export interface RecipeIngredient {
  itemId: string
  count: number
}

export interface RecipeResult {
  quality: string
  dishItemId: string
  weight: number
}

export interface Recipe {
  id: string
  name: string
  ingredients: RecipeIngredient[]
  results: RecipeResult[]
}

const recipes = recipesData as Recipe[]
const recipeMap = new Map(recipes.map(r => [r.id, r]))

export function getRecipes(): Recipe[] {
  return recipes
}

export function getRecipe(recipeId: string): Recipe | undefined {
  return recipeMap.get(recipeId)
}

export function canCook(recipeId: string): boolean {
  const recipe = recipeMap.get(recipeId)
  if (!recipe) return false
  return recipe.ingredients.every(
    ({ itemId, count }) => getInventoryItemCount(itemId) >= count
  )
}

/**
 * Consumes ingredients and returns a random dish by weight.
 * Caller should add the returned dishItemId to inventory.
 */
export function cook(recipeId: string): { success: boolean; dishItemId?: string } {
  const recipe = recipeMap.get(recipeId)
  if (!recipe) return { success: false }
  if (!canCook(recipeId)) return { success: false }

  for (const { itemId, count } of recipe.ingredients) {
    const ok = removeInventoryItem(itemId, count)
    if (!ok) return { success: false }
  }

  const totalWeight = recipe.results.reduce((s, r) => s + r.weight, 0)
  let rnd = Math.random() * totalWeight
  for (const result of recipe.results) {
    rnd -= result.weight
    if (rnd <= 0) {
      addInventoryItem(result.dishItemId, 1)
      return { success: true, dishItemId: result.dishItemId }
    }
  }
  const last = recipe.results[recipe.results.length - 1]
  addInventoryItem(last.dishItemId, 1)
  return { success: true, dishItemId: last.dishItemId }
}
