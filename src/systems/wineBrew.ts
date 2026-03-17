import wineRecipesData from '@/../data/wineRecipes.json'
import { getInventoryItemCount, removeInventoryItem, addInventoryItem } from '@/state/gameState'

export interface WineRecipeIngredient {
  itemId: string
  count: number
}

export interface WineRecipe {
  id: string
  name: string
  ingredients: WineRecipeIngredient[]
  outputItemId: string
  outputCount: number
}

const recipes = wineRecipesData as WineRecipe[]
const recipeMap = new Map(recipes.map(r => [r.id, r]))

export function getWineRecipes(): WineRecipe[] {
  return recipes
}

export function getWineRecipe(recipeId: string): WineRecipe | undefined {
  return recipeMap.get(recipeId)
}

export function canBrewWine(recipeId: string): boolean {
  const recipe = recipeMap.get(recipeId)
  if (!recipe) return false
  return recipe.ingredients.every(
    ({ itemId, count }) => getInventoryItemCount(itemId) >= count
  )
}

export function brewWine(recipeId: string): { success: boolean; outputItemId?: string } {
  const recipe = recipeMap.get(recipeId)
  if (!recipe) return { success: false }
  if (!canBrewWine(recipeId)) return { success: false }

  for (const { itemId, count } of recipe.ingredients) {
    const ok = removeInventoryItem(itemId, count)
    if (!ok) return { success: false }
  }

  addInventoryItem(recipe.outputItemId, recipe.outputCount)
  return { success: true, outputItemId: recipe.outputItemId }
}
