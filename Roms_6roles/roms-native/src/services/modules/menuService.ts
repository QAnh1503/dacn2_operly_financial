import apiClient from '@/services/api.client'
import type { MenuItem, MenuCategory, RecommendedItem, CreateMenuItemPayload } from '@/types/menu.types'

function toList<T>(payload: unknown): T[] {
  if (Array.isArray(payload)) return payload as T[]
  if (payload && typeof payload === 'object' && 'data' in payload && Array.isArray((payload as { data: unknown }).data)) {
    return (payload as { data: T[] }).data
  }
  if (payload && typeof payload === 'object' && 'items' in payload && Array.isArray((payload as { items: unknown }).items)) {
    return (payload as { items: T[] }).items
  }
  return []
}

export const menuService = {
  getKitchenPage: (params?: { page?: number; pageSize?: number; search?: string; categoryId?: string }) =>
    apiClient.get<{
      data: Array<{
        id: string
        name: string
        description: string | null
        price: number | string
        imageUrl: string | null
        isAvailable: boolean
        updatedAt: string
        category: { id: string; name: string; isActive: boolean }
      }>
      pagination: { page: number; pageSize: number; total: number; pageCount: number }
    }>('/catalog/staff/menu-items', { params }).then((r) => r.data),

  getAll: () =>
    apiClient.get<unknown>('/catalog/menu-items?pageSize=100').then((r) => toList<MenuItem>(r.data)),

  getAllManage: () =>
    apiClient.get<unknown>('/catalog/manage/menu-items').then((r) => toList<MenuItem>(r.data)),

  getByCategory: (categoryId: string) =>
    apiClient.get<unknown>(`/catalog/menu-items?categoryId=${categoryId}&pageSize=100`).then((r) => toList<MenuItem>(r.data)),

  getById: (id: string) =>
    apiClient.get<MenuItem>(`/catalog/menu-items/${id}`).then((r) => r.data),

  create: (payload: CreateMenuItemPayload) =>
    apiClient.post<MenuItem>('/catalog/manage/menu-items', payload).then((r) => r.data),

  update: (id: string, payload: Partial<CreateMenuItemPayload>) =>
    apiClient.patch<MenuItem>(`/catalog/manage/menu-items/${id}`, payload).then((r) => r.data),

  delete: (id: string) =>
    apiClient.delete(`/catalog/manage/menu-items/${id}`).then((r) => r.data),

  toggleAvailability: (id: string, isAvailable: boolean) =>
    apiClient
      .patch<MenuItem>(`/catalog/manage/menu-items/${id}/availability`, { isAvailable })
      .then((r) => r.data),

  // Recipes (BOM)
  updateRecipes: (
    id: string,
    recipes: { inventoryItemId: string; quantityRequired: number }[]
  ) =>
    apiClient
      .put<MenuItem>(`/catalog/manage/menu-items/${id}/recipes`, { recipes })
      .then((r) => r.data),

  // Categories
  getCategories: () =>
    apiClient.get<unknown>('/catalog/categories').then((r) => toList<MenuCategory>(r.data)),

  getCategoriesManage: () =>
    apiClient.get<unknown>('/catalog/manage/categories').then((r) => toList<MenuCategory>(r.data)),

  createCategory: (payload: { name: string; displayOrder?: number; isActive?: boolean }) =>
    apiClient.post<MenuCategory>('/catalog/manage/categories', payload).then((r) => r.data),

  // AI Recommendation
  getRecommendations: (menuItemIds: string[]) =>
    apiClient
      .get<RecommendedItem[]>('/customer/recommendations', { params: { menuItemIds: menuItemIds.join(',') } })
      .then((r) => r.data),
}
