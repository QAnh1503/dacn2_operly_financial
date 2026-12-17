export type ForecastHorizon = 0 | 1 | 2

export type MenuDish = {
  sku: string
  name: string
  nameVi: string
  category: 'Appetizers' | 'Noodles & Pho' | 'Rice & Hotpot' | 'Beverages'
  price: number
  dailyForecast: number
  weeklyForecast: number
  monthlyForecast: number
  weekOverWeek: number
  patterns: { label: string; tone: 'green' | 'orange' | 'blue' | 'red' }[]
  recipe: { ingredient: string; quantity: number; unit: string }[]
}

export const menuDishes: MenuDish[] = [
  { sku: 'PB-01', name: 'Special Beef Pho', nameVi: 'Phở Bò Đặc Biệt', category: 'Noodles & Pho', price: 92000, dailyForecast: 45, weeklyForecast: 500, monthlyForecast: 2100, weekOverWeek: 15, patterns: [{ label: '3-Week Uptrend', tone: 'green' }, { label: 'Weekend Peak', tone: 'orange' }], recipe: [{ ingredient: 'Beef', quantity: 0.15, unit: 'kg' }, { ingredient: 'Rice noodles', quantity: 0.18, unit: 'kg' }, { ingredient: 'Fresh herbs', quantity: 0.025, unit: 'kg' }] },
  { sku: 'BB-02', name: 'Spicy Hue Beef Noodle', nameVi: 'Bún Bò Huế Cay', category: 'Noodles & Pho', price: 88000, dailyForecast: 8, weeklyForecast: 54, monthlyForecast: 225, weekOverWeek: 4, patterns: [{ label: 'Steady Demand', tone: 'blue' }], recipe: [{ ingredient: 'Beef', quantity: 0.12, unit: 'kg' }, { ingredient: 'Rice noodles', quantity: 0.2, unit: 'kg' }, { ingredient: 'Fresh herbs', quantity: 0.02, unit: 'kg' }] },
  { sku: 'CG-03', name: 'Crispy Chicken Rice', nameVi: 'Cơm Gà Giòn', category: 'Rice & Hotpot', price: 82000, dailyForecast: 9, weeklyForecast: 65, monthlyForecast: 280, weekOverWeek: -5, patterns: [{ label: 'High Volatility', tone: 'red' }, { label: 'Weekend Peak', tone: 'orange' }], recipe: [{ ingredient: 'Chicken', quantity: 0.22, unit: 'kg' }, { ingredient: 'Jasmine rice', quantity: 0.18, unit: 'kg' }] },
  { sku: 'GC-04', name: 'Fresh Shrimp & Pork Spring Rolls', nameVi: 'Gỏi Cuốn Tôm Thịt', category: 'Appetizers', price: 68000, dailyForecast: 10, weeklyForecast: 70, monthlyForecast: 300, weekOverWeek: 8, patterns: [{ label: 'Lunch Lift', tone: 'blue' }, { label: 'Steady Demand', tone: 'green' }], recipe: [{ ingredient: 'Shrimp', quantity: 0.08, unit: 'kg' }, { ingredient: 'Pork', quantity: 0.06, unit: 'kg' }, { ingredient: 'Fresh herbs', quantity: 0.03, unit: 'kg' }] },
  { sku: 'LT-05', name: 'Thai Seafood Hotpot', nameVi: 'Lẩu Hải Sản Thái', category: 'Rice & Hotpot', price: 398000, dailyForecast: 8, weeklyForecast: 24, monthlyForecast: 100, weekOverWeek: 12, patterns: [{ label: 'Weekend Peak', tone: 'orange' }, { label: '3-Week Uptrend', tone: 'green' }], recipe: [{ ingredient: 'Seafood', quantity: 0.55, unit: 'kg' }, { ingredient: 'Fresh herbs', quantity: 0.06, unit: 'kg' }] },
  { sku: 'BC-06', name: 'Hanoi Grilled Pork Noodles', nameVi: 'Bún Chả Hà Nội', category: 'Noodles & Pho', price: 79000, dailyForecast: 8, weeklyForecast: 55, monthlyForecast: 230, weekOverWeek: 6, patterns: [{ label: 'Steady Demand', tone: 'blue' }, { label: 'Lunch Lift', tone: 'orange' }], recipe: [{ ingredient: 'Pork', quantity: 0.16, unit: 'kg' }, { ingredient: 'Rice noodles', quantity: 0.18, unit: 'kg' }, { ingredient: 'Fresh herbs', quantity: 0.025, unit: 'kg' }] },
  { sku: 'CN-07', name: 'Glazed Fish Sauce Chicken Wings', nameVi: 'Cánh Gà Sốt Nước Mắm', category: 'Appetizers', price: 89000, dailyForecast: 9, weeklyForecast: 60, monthlyForecast: 250, weekOverWeek: 9, patterns: [{ label: 'Evening Lift', tone: 'orange' }, { label: 'Steady Demand', tone: 'blue' }], recipe: [{ ingredient: 'Chicken', quantity: 0.28, unit: 'kg' }, { ingredient: 'Fish sauce', quantity: 0.035, unit: 'L' }] },
  { sku: 'TD-08', name: 'Peach Lemongrass Iced Tea', nameVi: 'Trà Đào Sả', category: 'Beverages', price: 42000, dailyForecast: 12, weeklyForecast: 95, monthlyForecast: 380, weekOverWeek: 11, patterns: [{ label: 'Warm-Weather Lift', tone: 'orange' }, { label: 'Steady Demand', tone: 'blue' }], recipe: [{ ingredient: 'Tea', quantity: 0.012, unit: 'kg' }, { ingredient: 'Peach', quantity: 0.05, unit: 'kg' }, { ingredient: 'Lemongrass', quantity: 0.01, unit: 'kg' }] },
]

export const horizonLabels = [
  { en: 'Tomorrow', vi: 'Ngày mai', periodEn: 'Daily', periodVi: 'Hàng ngày' },
  { en: 'Next Week', vi: 'Tuần tới', periodEn: 'Weekly', periodVi: 'Hàng tuần' },
  { en: 'Next Month', vi: 'Tháng tới', periodEn: 'Monthly', periodVi: 'Hàng tháng' },
]

export function forecastQuantity(dish: MenuDish, horizon: ForecastHorizon) {
  return [dish.dailyForecast, dish.weeklyForecast, dish.monthlyForecast][horizon]
}

export function forecastRevenue(horizon: ForecastHorizon) {
  return menuDishes.reduce((total, dish) => total + forecastQuantity(dish, horizon) * dish.price, 0)
}

export function aggregateIngredients(horizon: ForecastHorizon) {
  const totals = new Map<string, { quantity: number; unit: string }>()
  for (const dish of menuDishes) {
    const portions = forecastQuantity(dish, horizon)
    for (const recipeItem of dish.recipe) {
      const current = totals.get(recipeItem.ingredient) ?? { quantity: 0, unit: recipeItem.unit }
      current.quantity += portions * recipeItem.quantity
      totals.set(recipeItem.ingredient, current)
    }
  }
  return Array.from(totals, ([name, value]) => ({ name, quantity: value.quantity, unit: value.unit }))
}
