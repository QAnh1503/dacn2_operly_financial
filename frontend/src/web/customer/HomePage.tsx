import { useState, useEffect } from 'react'
import { ArrowRight, CalendarDays, ChefHat, Clock3, Sparkles, Star, UtensilsCrossed } from 'lucide-react'
import {useClientLocale} from './ClientLocaleContext'
const heroImages = [
 '/web-images/header0.jfif',
 '/web-images/header1.jpg',
 '/web-images/header2.jpg',
 '/web-images/header3.jpg',
 '/web-images/header4.jpg',
 '/web-images/header5.jpg',
]

const featureItems = [
  { icon: UtensilsCrossed, title: 'Fresh Ingredients', detail: 'Carefully selected every day' },
  { icon: ChefHat, title: 'Dedicated Chefs', detail: 'Over 10 years of experience' },
  { icon: Star, title: 'Cozy Atmosphere', detail: 'Perfect for every gathering' },
]
export default function Home({about=false}:{about?:boolean}){
  const {t}=useClientLocale()
  const [currentSlide,setCurrentSlide]=useState(0)
  const navigate=(path:string)=>{location.hash=path.slice(1)}
  useEffect(()=>{const timer=setInterval(()=>setCurrentSlide(i=>(i+1)%heroImages.length),6000)
    return ()=>clearInterval(timer)},[])
  return <>
      {!about && <section className="relative isolate overflow-hidden bg-stone-950 text-white">
        {/* Render danh sách ảnh background với hiệu ứng transition mượt mà */}
        {heroImages.map((image, index) => (
          <div
            key={index}
            className={`absolute inset-0 -z-20 transition-opacity duration-1000 ease-in-out ${
              index === currentSlide ? 'opacity-70' : 'opacity-0'
            }`}
          >
            <img
              src={image}
              alt={`Slide món ăn ROMS Restaurant ${index + 1}`}
              className="h-full w-full object-cover object-center"
            />
          </div>
        ))}

        {/* Lớp phủ Gradient mờ tối để chữ hiển thị rõ nét hơn */}
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-black/60 via-black/30 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-stone-950 to-transparent" />

        <div className="mx-auto flex min-h-[660px] max-w-7xl items-center px-6 py-24 sm:px-10 lg:px-16">
          <div className="max-w-2xl">
            <p className="mb-5 flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.22em] text-orange-400">
              <Sparkles size={16} /> {t('Nơi lưu giữ những câu chuyện', 'A table full of stories')}
            </p>
            <h1 className="font-serif text-2xl !text-white font-semibold leading-[1.02] tracking-tight sm:text-6xl lg:text-7xl">
              {t('Ẩm thực tuyệt hảo,', 'Delicious food,')}
              <span className="font-['Dancing_Script'] block text-orange-400 italic">{t('làm bằng cả tấm lòng.', 'made with love.')}</span>
            </h1>
            <p className="mt-6 max-w-lg text-base leading-7 text-stone-300 sm:text-lg">
              {t('Mỗi món ăn tại ROMS kết hợp nguyên liệu tươi ngon, cảm hứng sáng tạo và niềm vui khi cùng nhau thưởng thức.', 'Every dish at ROMS combines fresh ingredients, creative inspiration, and the joy of dining together.')}
            </p>

            <div className="mt-9 flex flex-wrap gap-4">
              <button
                onClick={() => navigate('/menu')}
                className="inline-flex items-center gap-2 rounded-full bg-orange-500 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-orange-950/60 transition hover:bg-orange-400"
              >
                <UtensilsCrossed size={18} /> {t('Khám phá thực đơn', 'Explore Our Menu')}
              </button>
              <button
                onClick={() => navigate('/reservation')}
                className="inline-flex items-center gap-2 rounded-full border border-white/50 bg-white/5 px-6 py-3.5 text-sm font-bold text-white backdrop-blur transition hover:bg-white/15"
              >
                <CalendarDays size={18} /> {t('Đặt bàn ngay', 'Book a Table now')}
              </button>
            </div>

            <div className="mt-14 grid gap-5 border-t border-white/20 pt-6 sm:grid-cols-3">
              {featureItems.map(({ icon: Icon, title, detail }) => (
                <div key={title} className="flex items-center gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-full border border-orange-400/50 text-orange-400">
                    <Icon size={19} />
                  </span>
                  <span>
                    <strong className="block text-sm">{title}</strong>
                    <small className="text-xs text-stone-400">{detail}</small>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Nút chỉ số Dots hiển thị vị trí Slide hiện tại */}
        <div className="absolute bottom-6 right-6 z-10 flex gap-2 sm:right-16">
          {heroImages.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentSlide(index)}
              className={`h-2 rounded-full transition-all duration-300 ${
                index === currentSlide ? 'w-8 bg-orange-500' : 'w-2 bg-white/50 hover:bg-white'
              }`}
              aria-label={`Chuyển tới slide ${index + 1}`}
            />
          ))}
        </div>
      </section>}

      {/* ABOUT SECTION */}
      <section id="about" className="bg-[#fffaf2] px-6 py-20 text-stone-900 sm:px-10 lg:px-16 lg:py-28">
        <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-2 lg:gap-20">
          <div>
            <p className="font-serif text-sm font-bold uppercase tracking-[0.2em] text-orange-500">{t('Về nhà hàng ROMS', 'About ROMS Restaurant')}</p>
            <h2 className="mt-4 max-w-md font-serif text-4xl font-semibold leading-tight sm:text-5xl">
              {t('Chúng tôi phục vụ', 'We serve')}<span className="text-orange-500 italic"> {t('Hạnh phúc.', 'Happiness.')}</span>
            </h2>
            <p className="mt-6 max-w-lg leading-7 text-stone-600">
              {t('ROMS là nơi những bữa ăn ngon gắn kết mọi người lại với nhau. Chúng tôi chú ý đến từng chi tiết, từ hương vị đến không gian, tạo nên những khoảnh khắc đáng nhớ cho bạn và những người thân yêu.', 'ROMS is a place where delicious meals bring people closer together. We pay attention to every detail, from flavors to atmosphere, creating memorable moments for you and your loved ones.')}
            </p>
            <a
              href={about?"#menu":"#about"}
              className="mt-8 inline-flex items-center gap-2 rounded-full bg-stone-950 px-6 py-3 text-sm font-bold text-white transition hover:bg-orange-500"
            >
              {about?t('Thực đơn','Explore Our Menu'):t('Tìm hiểu thêm về chúng tôi', 'Learn More About Us')} <ArrowRight size={17} />
            </a>
          </div>

          <div className="relative mx-auto w-full max-w-xl">
            <img
              src="/web-images/img7.jpg"
              alt="Không gian ấm cúng tại nhà hàng ROMS"
              className="h-[360px] w-full rounded-[2rem] object-cover shadow-2xl shadow-stone-900/15 sm:h-[420px]"
            />
            <div className="absolute -bottom-7 -left-3 flex items-center gap-4 rounded-2xl bg-white px-5 py-4 shadow-xl sm:-left-10 sm:px-7">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-orange-100 text-orange-500"><ChefHat size={25} /></span>
              <span>
                <strong className="block text-2xl leading-none text-orange-500">10+</strong>
                <small className="mt-1 block text-xs font-semibold text-stone-500">{t('Năm kinh nghiệm ẩm thực', 'Years of Culinary Excellence')}</small>
              </span>
            </div>
            <div className="absolute -right-3 top-8 hidden items-center gap-2 rounded-full bg-stone-950 px-4 py-2 text-xs font-semibold text-white shadow-lg sm:flex">
              <Clock3 size={15} className="text-orange-400" /> {t('Mở cửa mỗi ngày', 'Open every day')}
            </div>
          </div>
        </div>
      </section>

  </>
}
