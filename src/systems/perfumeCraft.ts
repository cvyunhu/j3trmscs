import perfumeRecipesData from '@/../data/perfumeRecipes.json'
import { getInventoryItemCount, removeInventoryItem, addInventoryItem } from '@/state/gameState'

export interface PerfumeRecipeIngredient {
  itemId: string
  count: number
}

export interface PerfumeRecipe {
  id: string
  name: string
  ingredients: PerfumeRecipeIngredient[]
  outputItemId: string
  outputCount: number
}

const recipes = perfumeRecipesData as PerfumeRecipe[]
const recipeMap = new Map(recipes.map(r => [r.id, r]))

export function getPerfumeRecipes(): PerfumeRecipe[] {
  return recipes
}

export function getPerfumeRecipe(recipeId: string): PerfumeRecipe | undefined {
  return recipeMap.get(recipeId)
}

export function canCraftPerfume(recipeId: string): boolean {
  const recipe = recipeMap.get(recipeId)
  if (!recipe) return false
  return recipe.ingredients.every(
    ({ itemId, count }) => getInventoryItemCount(itemId) >= count
  )
}

export function craftPerfume(recipeId: string): { success: boolean; outputItemId?: string } {
  const recipe = recipeMap.get(recipeId)
  if (!recipe) return { success: false }
  if (!canCraftPerfume(recipeId)) return { success: false }

  for (const { itemId, count } of recipe.ingredients) {
    const ok = removeInventoryItem(itemId, count)
    if (!ok) return { success: false }
  }

  addInventoryItem(recipe.outputItemId, recipe.outputCount)
  return { success: true, outputItemId: recipe.outputItemId }
}
