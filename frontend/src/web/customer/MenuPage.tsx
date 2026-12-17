import {useState} from 'react'
import {ShoppingCart,SlidersHorizontal,Sparkles} from 'lucide-react'
import {useClientLocale} from './ClientLocaleContext'
import {api, money, useData, type Dish} from '../api'
import {Photo,Modal,Feedback} from '../Common'

export default function MenuPage({menuItems,menuCategories,addItem,loggedIn}:{
  menuItems:Dish[]; menuCategories:{id:string;name:string}[]; addItem:(dish:Dish,qty:number)=>void;loggedIn:boolean
}){
  const {t}=useClientLocale()
  const [selectedCategory,setSelectedCategory]=useState('All')
  const [searchQuery,setSearchQuery]=useState('')
  const [detail,show]=useState<Dish>()
  const [selectedTag,setSelectedTag]=useState('')
  const highest=menuItems.reduce((n,d)=>Math.max(n,Number(d.price)),0)
  const [maxPrice,setMaxPrice]=useState(highest)
  const categories=['All' as const,...menuCategories]
  const popularTags=menuCategories.map(c=>c.name)
  const filteredDishes=menuItems.filter(d=>(selectedCategory==='All'||selectedCategory===d.category.id) &&
    Number(d.price)<=maxPrice && (!selectedTag||selectedTag===d.category.name) &&
    [d.name,d.description,d.category.name].join(' ').toLowerCase().includes(searchQuery.toLowerCase().trim()))
  const ranked=useData(loggedIn?'customer/recommendations':'',()=>api<{id:string}[]>('customer/recommendations'))
  const recommendations=(ranked.data??[]).flatMap(r=>menuItems.filter(d=>d.id===r.id)).slice(0,3)
  return (
    <div className="bg-[#fffaf2] min-h-screen text-stone-900">
      {/* HEADER BANNER */}
      <div className="relative overflow-hidden bg-stone-950 py-36 text-center text-white">
        {/* Ảnh nền */}
        <img
          src="/web-images/header7.jpg"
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
        <Feedback error={ranked.error}/>
        {recommendations.length>0 && <div className="mb-12 rounded-3xl border border-orange-200 bg-orange-500/5 p-6 sm:p-8 backdrop-blur">
          <div className="flex items-center gap-2 mb-6">
            <Sparkles className="text-orange-500 fill-orange-500" size={22} />
            <h2 className="text-xl font-bold text-stone-900 sm:text-2xl">{t('Món ăn gợi ý cho bạn','Recommended Dishes for You')}</h2>
            <span className="ml-2 rounded-full bg-orange-500 px-3 py-0.5 text-xs font-semibold text-white">
              {t('Gợi ý AI','AI picks')}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {recommendations.map((dish) => (
              <div
                key={`rec-${dish.id}`}
                onClick={() => show(dish)}
                className="flex items-center gap-4 rounded-2xl bg-white p-3 shadow-sm hover:shadow-md transition cursor-pointer border border-stone-100"
              >
                <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl"><Photo dish={dish}/></div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-bold text-sm text-stone-900 truncate">{dish.name}</h4>
                  <p className="text-xs text-stone-500 mt-1 line-clamp-1">{dish.description}</p>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-sm font-bold text-orange-500">{money(dish.price)}</span>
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
        </div>}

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
                    : menuItems.filter((dish) => dish.category.id === cat.id).length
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
                onChange={e=>setSearchQuery(e.target.value)}
                placeholder={t('Tìm món ăn', 'Search dishes')}
                className="mb-5 w-full rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm outline-none focus:border-orange-500"
              />
              <h3 className="font-bold text-base text-stone-900 mb-4 border-b border-stone-100 pb-3 flex items-center gap-2">
                <SlidersHorizontal size={16} className="text-orange-500" />
                {t('Lọc theo giá', 'Price Filter')}
              </h3>
              <input
                type="range"
                min="0"
                max={highest}
                step="1"
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="w-full accent-orange-500 cursor-pointer"
              />
              <div className="mt-4 flex items-center justify-between text-sm">
                <span className="font-semibold text-stone-600">0 – {money(maxPrice)}</span>
                <button
                  onClick={() => setMaxPrice(highest)}
                  className="rounded-lg bg-orange-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-orange-600 transition"
                >
                  Reset
                </button>
              </div>
            </div>

            {/* FOODS COLLECTIONS BANNER */}
            <div className="relative overflow-hidden rounded-2xl bg-stone-950 p-6 text-white shadow-lg">
              <img
                src="/web-images/header3.jpg"
                alt="Foods Collection"
                className="absolute inset-0 h-full w-full object-cover opacity-40"
              />
              <div className="relative z-10">
                <span className="text-xs uppercase tracking-widest text-orange-400 font-bold">ROMS</span>
                <h4 className="mt-2 font-serif text-2xl font-bold">Foods Collections</h4>
                <p className="mt-2 text-xs text-stone-300">Explore the menu or reserve a table.</p>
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
            {filteredDishes.length === 0 ? (
              <div className="rounded-2xl bg-white p-12 text-center text-stone-500">
                {t('Không có món ăn phù hợp với bộ lọc.', 'No dishes match your selected filters.')}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredDishes.map((dish) => (
                  <div
                    key={dish.id}
                    onClick={() => show(dish)}
                    className="group relative flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl border border-stone-100 cursor-pointer"
                  >
                    {/* Ảnh món ăn */}
                    <div className="relative h-48 w-full overflow-hidden">
                      <Photo dish={dish}/>
                       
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
                      <span className="text-xl font-bold text-orange-500">{money(dish.price)}</span>
                        <button
                          disabled={!dish.isAvailable}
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
      {detail&&<Modal title={detail.name} onClose={()=>show(undefined)}>
        <div className="stack"><div className="h-48 overflow-hidden rounded-xl"><Photo dish={detail}/></div>
        <p>{detail.description}</p><strong>{money(detail.price)}</strong>
        <button className="action" onClick={()=>{addItem(detail,1);show(undefined)}}>Add to cart</button></div>
      </Modal>}
    </div>
  )
}
