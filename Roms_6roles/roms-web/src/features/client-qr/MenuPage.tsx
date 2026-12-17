import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Star, ShoppingCart, Sparkles, SlidersHorizontal } from 'lucide-react'
import { useCartStore } from '@/stores/cartStore'
import Footer from '@/components/Footer'
import type { MenuCategory } from '@/types/menu.types'
import { menuService } from '@/services/modules/menuService'
import { queryKeys } from '@/constants/queryKeys'
import { useClientLocale } from '@/contexts/ClientLocaleContext'

interface Feedback {
  id: number
  name: string
  title?: string
  text: string
  rating: number
  dishName?: string
  date?: string
  avatar?: string
  dishImage?: string
}

const feedbacks: Feedback[] = [
  {
    id: 1,
    name: 'Paul K. Selden',
    title: 'Food Critic',
    dishName: 'Barbecue Sauce Ribs',
    date: '20/08/2026',
    text: 'Tellus ultrices egestas justo duis. Leo sit quam ultrices turpis libero facilisis faucibus. Nulla elementum sed senectus nunc dolor augue.',
    rating: 5,
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
  },
  {
    id: 2,
    name: 'Sarah M. Jenkins',
    title: 'Regular Customer',
    dishName: 'Chicken Creamy Pasta',
    date: '18/08/2026',
    text: 'Chất lượng món ăn vô cùng tuyệt vời, dịch vụ chu đáo và không gian nhà hàng tạo cảm giác vô cùng ấm cúng tuyệt hảo!',
    rating: 5,
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80',
  },
]

export default function MenuPage() {
  const { t } = useClientLocale()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const addItem = useCartStore((state) => state.addItem)
  const cartItems = useCartStore((state) => state.items)
  const { data: menuItems = [], isLoading: isMenuLoading, isError: menuError } = useQuery({
    queryKey: queryKeys.menu.all(),
    queryFn: menuService.getAll,
  })
  const { data: menuCategories = [], isLoading: isCategoriesLoading } = useQuery({
    queryKey: queryKeys.menu.categories(),
    queryFn: menuService.getCategories,
  })

  const [selectedCategory, setSelectedCategory] = useState<string>('All')
  const [maxPrice, setMaxPrice] = useState<number>(30)
  const [selectedTag, setSelectedTag] = useState<string>('')
  const searchQuery = searchParams.get('search') ?? ''

  const categories: (MenuCategory | 'All')[] = ['All', ...menuCategories.filter((category) => category.isActive)]
  const popularTags = ['Barbecue', 'Beef Burger', 'Beef Pizza', 'Sea Foods', 'Drinks']

  // Lọc danh sách món ăn
  const filteredDishes = useMemo(() => {
    return menuItems.filter((dish) => {
      const matchCategory = selectedCategory === 'All' || dish.categoryId === selectedCategory
      const matchPrice = dish.price <= maxPrice
      const matchSearch = !searchQuery.trim() || `${dish.name} ${dish.description ?? ''} ${dish.category.name}`
        .toLocaleLowerCase()
        .includes(searchQuery.trim().toLocaleLowerCase())
      const matchTag =
        !selectedTag ||
        dish.name.toLowerCase().includes(selectedTag.toLowerCase()) ||
        dish.category.name.toLowerCase().includes(selectedTag.toLowerCase())
      return matchCategory && matchPrice && matchTag && matchSearch
    })
  }, [menuItems, selectedCategory, maxPrice, selectedTag, searchQuery])

  const cartCategoryIds = new Set(cartItems.map(({ menuItem }) => menuItem.categoryId))
  const cartDishIds = new Set(cartItems.map(({ menuItem }) => menuItem.id))
  const recommendations = menuItems
    .filter((dish) => dish.isAvailable && !dish.isLowStock && !cartDishIds.has(dish.id))
    .sort((a, b) => {
      const aScore = (a.isRecommendable ? 2 : 0) + (cartCategoryIds.has(a.categoryId) ? 1 : 0)
      const bScore = (b.isRecommendable ? 2 : 0) + (cartCategoryIds.has(b.categoryId) ? 1 : 0)
      return bScore - aScore
    })
    .slice(0, 3)

  return (
    <div className="bg-[#fffaf2] min-h-screen text-stone-900">
      {/* HEADER BANNER */}
      <div className="relative overflow-hidden bg-stone-950 py-36 text-center text-white">
        {/* Ảnh nền */}
        <img
          src="/Home/header7.jpg"
          alt="Restaurant Banner"
          className="absolute inset-0 h-full w-full object-cover opacity-100"
        />
        {/* Lớp phủ dải màu mờ tạo chiều sâu */}
        <div className="absolute inset-0 bg-gradient-to-t from-stone-950 via-transparent to-stone-950/60" />

        {/* Nội dung chính */}
        <div className="relative z-10 mx-auto max-w-xl px-4">
          <h1 className="font-serif text-4xl !text-white   font-bold tracking-wide sm:text-5xl drop-shadow-md">
            {t('Thực Đơn', 'Food Menu')}
          </h1>
          <p className="mt-3 text-sm font-medium text-orange-400 sm:text-base drop-shadow">
            {t('Trải nghiệm hương vị độc đáo và sáng tạo từ ROMS', 'Experience the unique and creative flavors from ROMS')}
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-10 py-8">
        {/* RECOMMENDED SECTION */}
        {/* <div className="mb-12 rounded-3xl border border-orange-200 bg-orange-500/5 p-6 sm:p-8 backdrop-blur">
          <div className="flex items-center gap-2 mb-6">
            <Sparkles className="text-orange-500 fill-orange-500" size={22} />
            <h2 className="text-xl font-bold text-stone-900 sm:text-2xl">{cartItems.length ? t('Thêm món phù hợp', 'Add a pairing') : t('Món ăn gợi ý cho bạn', 'Recommended Dishes for You')}</h2>
            <span className="ml-2 rounded-full bg-orange-500 px-3 py-0.5 text-xs font-semibold text-white">
              {cartItems.length ? t('Phù hợp với giỏ hàng', 'Pairs well with your cart') : t('Lựa chọn phổ biến', 'Popular picks')}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {recommendations.map((dish) => (
              <div
                key={`rec-${dish.id}`}
                onClick={() => navigate(`/dish/${dish.id}`)}
                className="flex items-center gap-4 rounded-2xl bg-white p-3 shadow-sm hover:shadow-md transition cursor-pointer border border-stone-100"
              >
                <img src={dish.imageUrl || '/Home/default-dish.jpg'} alt={dish.name} className="h-20 w-20 rounded-xl object-cover" />
                <div className="flex-1 min-w-0">
                  <h4 className="font-bold text-sm text-stone-900 truncate">{dish.name}</h4>
                  <p className="text-xs text-stone-500 mt-1 line-clamp-1">{dish.description}</p>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-sm font-bold text-orange-500">${dish.price.toFixed(2)}</span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        addItem(dish, 1)
                      }}
                      className="rounded-full bg-orange-500 p-1.5 text-white hover:bg-orange-600 active:scale-95 transition"
                    >
                      <ShoppingCart size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div> */}

        {/* MAIN MENU CONTENT GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* LEFT SIDEBAR */}
          <div className="space-y-6">
            {/* CATEGORIES */}
            <div className="rounded-2xl bg-white p-6 shadow-sm border border-stone-100">
              <h3 className="font-bold text-base text-stone-900 mb-4 border-b border-stone-100 pb-3">{t('Danh mục', 'Categories')}</h3>
              <div className="space-y-1.5">
                {categories.map((cat) => {
                  const categoryId = cat === 'All' ? 'All' : cat.id
                  const categoryName = cat === 'All' ? 'All' : cat.name
                  const categoryCount = cat === 'All'
                    ? menuItems.length
                    : menuItems.filter((dish) => dish.categoryId === cat.id).length
                  return (
                  <button
                    key={categoryId}
                    onClick={() => setSelectedCategory(categoryId)}
                    className={`flex w-full items-center justify-between rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                      selectedCategory === categoryId
                        ? 'bg-orange-500 text-white shadow-md shadow-orange-500/20'
                        : 'text-stone-600 hover:bg-orange-50 hover:text-orange-500'
                    }`}
                  >
                    <span>{categoryName === 'All' ? t('Tất cả', 'All') : categoryName}</span>
                    <span className="text-xs opacity-75">
                      ({categoryCount})
                    </span>
                  </button>
                  )
                })}
              </div>
            </div>

            {/* PRICE FILTER */}
            <div className="rounded-2xl bg-white p-6 shadow-sm border border-stone-100">
              <input
                type="search"
                aria-label={t('Tìm kiếm thực đơn', 'Search menu')}
                value={searchQuery}
                onChange={(event) => {
                  const value = event.target.value
                  setSearchParams((current) => {
                    if (value.trim()) current.set('search', value)
                    else current.delete('search')
                    return current
                  }, { replace: true })
                }}
                placeholder={t('Tìm món ăn', 'Search dishes')}
                className="mb-5 w-full rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm outline-none focus:border-orange-500"
              />
              <h3 className="font-bold text-base text-stone-900 mb-4 border-b border-stone-100 pb-3 flex items-center gap-2">
                <SlidersHorizontal size={16} className="text-orange-500" />
                {t('Lọc theo giá', 'Price Filter')}
              </h3>
              <input
                type="range"
                min="5"
                max="50"
                step="1"
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="w-full accent-orange-500 cursor-pointer"
              />
              <div className="mt-4 flex items-center justify-between text-sm">
                <span className="font-semibold text-stone-600">$5 - ${maxPrice}</span>
                <button
                  onClick={() => setMaxPrice(50)}
                  className="rounded-lg bg-orange-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-orange-600 transition"
                >
                  Reset
                </button>
              </div>
            </div>

            {/* FOODS COLLECTIONS BANNER */}
            <div className="relative overflow-hidden rounded-2xl bg-stone-950 p-6 text-white shadow-lg">
              <img
                src="https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=600&q=80"
                alt="Foods Collection"
                className="absolute inset-0 h-full w-full object-cover opacity-40"
              />
              <div className="relative z-10">
                <span className="text-xs uppercase tracking-widest text-orange-400 font-bold">Special Offer</span>
                <h4 className="mt-2 font-serif text-2xl font-bold">Foods Collections</h4>
                <p className="mt-2 text-xs text-stone-300">Get up to 30% off family party combo packages.</p>
              </div>
            </div>

            {/* POPULAR TAGS */}
            <div className="rounded-2xl bg-white p-6 shadow-sm border border-stone-100">
              <h3 className="font-bold text-base text-stone-900 mb-4 border-b border-stone-100 pb-3">{t('Tags phổ biến', 'Popular Tags')}</h3>
              <div className="flex flex-wrap gap-2">
                {popularTags.map((tag) => (
                  <button
                    key={tag}
                    onClick={() => setSelectedTag(selectedTag === tag ? '' : tag)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      selectedTag === tag
                        ? 'bg-orange-500 text-white'
                        : 'bg-stone-100 text-stone-600 hover:bg-orange-100 hover:text-orange-600'
                    }`}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT DISHES GRID */}
          <div className="lg:col-span-3">
            {isMenuLoading || isCategoriesLoading ? (
              <div className="rounded-2xl bg-white p-12 text-center text-stone-500">{t('Đang tải thực đơn…', 'Loading menu…')}</div>
            ) : menuError ? (
              <div className="rounded-2xl bg-white p-12 text-center text-red-600">{t('Không thể tải thực đơn. Vui lòng thử lại.', 'Unable to load the menu. Please try again later.')}</div>
            ) : filteredDishes.length === 0 ? (
              <div className="rounded-2xl bg-white p-12 text-center text-stone-500">
                {t('Không có món ăn phù hợp với bộ lọc.', 'No dishes match your selected filters.')}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredDishes.map((dish) => (
                  <div
                    key={dish.id}
                    onClick={() => navigate(`/dish/${dish.id}`)}
                    className="group relative flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl border border-stone-100 cursor-pointer"
                  >
                    {/* Ảnh món ăn */}
                    <div className="relative h-48 w-full overflow-hidden">
                      <img
                        src={dish.imageUrl || '/Home/default-dish.jpg'}
                        alt={dish.name}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                      {dish.tags?.length ? (
                        <span className="absolute left-3 top-3 rounded-md bg-orange-500 px-2.5 py-1 text-xs font-bold text-white shadow-md">
                          {dish.tags[0] }
                        </span>
                      ): null} 
                    </div>

                    {/* Thông tin món ăn */}
                    <div className="p-4 pb-2">
                      <h3 className="font-bold text-stone-900 text-lg group-hover:text-orange-500 transition">
                        {dish.name}
                      </h3>
                      <p className="mt-1 text-xs text-stone-500 line-clamp-2">{dish.description}</p>
                    </div>

                    {/* Phần Giá & Giỏ hàng */}
                    <div className="px-4 pb-3 pt-2 flex items-center justify-between border-t border-stone-100 mt-2">
                      <span className="text-xl font-bold text-orange-500">${dish.price.toFixed(2)}</span>
                        <button
                          disabled={!dish.isAvailable || dish.isLowStock}
                        onClick={(e) => {
                          e.stopPropagation()
                          addItem(dish, 1)
                        }}
                          className="grid h-10 w-10 place-items-center rounded-full bg-orange-500 text-white shadow-md hover:bg-orange-600 active:scale-95 transition disabled:cursor-not-allowed disabled:bg-stone-300"
                        title="Add to Cart"
                      >
                        <ShoppingCart size={18} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* FOOTER SECTION */}
      <Footer />
    </div>
  )
}
