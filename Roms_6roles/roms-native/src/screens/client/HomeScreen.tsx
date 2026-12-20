
import React, { useEffect, useMemo, useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  ImageBackground,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native'
import { useQuery } from '@tanstack/react-query'
import {
  ArrowRight,
  CalendarDays,
  ChefHat,
  Clock3,
  Leaf,
  Lock,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  ShoppingCart,
  Sparkles,
  Star,
  Utensils,
  UtensilsCrossed,
  Users,
} from 'lucide-react-native'
import { useNavigation } from '@react-navigation/native'

import ClientFooter from '@/components/client/ClientFooter'
import { useClientLocale } from '@/contexts/ClientLocaleContext'
import { menuService } from '@/services/modules/menuService'
import { queryKeys } from '@/constants/queryKeys'
import { useCartStore } from '@/stores/cartStore'
import { formatCustomerUSD, parseValidPrice } from '@/utils/formatCustomerUSD'

const COLORS = {
  background: '#FFFAF2',
  white: '#FFFFFF',
  dark: '#1C1917',
  text: '#292524',
  secondary: '#78716C',
  muted: '#A8A29E',
  primary: '#F97316',
  primaryDark: '#EA580C',
  primaryLight: '#FFF0E5',
  border: '#E7E5E4',
  darkBorder: '#44403C',
}

const HERO_IMAGES = [
  'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=1400',
  'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1400',
  'https://images.unsplash.com/photo-1559339352-11d035aa65de?w=1400',
  'https://images.unsplash.com/photo-1515003197210-e0cd7184f8b5?w=1400',
  'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=1400',
  'https://images.unsplash.com/photo-1514933651103-005eec06c04b?w=1400',
]

const ABOUT_IMAGE =
  'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1000'

const SERVICE_IMAGE =
  'https://images.unsplash.com/photo-1556911220-bff31c812dba?w=1000'

const CONTACT_IMAGE =
  'https://images.unsplash.com/photo-1559339352-11d035aa65de?w=1000'

export default function HomeScreen() {
  const navigation = useNavigation<any>()
  const { t } = useClientLocale()
  const addItem = useCartStore((state) => state.addItem)

  const { width } = useWindowDimensions()

  const isMobile = width < 768
  const isTablet = width >= 768 && width < 1024
  const isDesktop = width >= 1024

  const contentMaxWidth = 1200
  const pagePadding = isDesktop ? 40 : isTablet ? 28 : 20

  const [currentSlide, setCurrentSlide] = useState(0)
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [message, setMessage] = useState('')

  const {
    data: popularDishes = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: queryKeys.menu.all(),
    queryFn: menuService.getAll,
  })

  const availableDishes = useMemo(
    () =>
      popularDishes
        .filter((dish: any) => dish.isAvailable && !dish.isLowStock)
        .slice(0, 4),
    [popularDishes],
  )

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((previous) => (previous + 1) % HERO_IMAGES.length)
    }, 4000)

    return () => clearInterval(timer)
  }, [])

  const navigateToMenu = () => {
    navigation.navigate('ClientMenu')
  }

  const navigateToReservation = () => {
    navigation.navigate('Reservation')
  }

  const navigateToDish = (dishId: string) => {
    navigation.navigate('DishDetail', { dishId })
  }

  const navigateToCart = () => {
    navigation.navigate('ClientCart')
  }

  const handleAddToCart = (dish: any) => {
    addItem(dish, 1)

    Alert.alert(
      t('Đã thêm vào giỏ hàng', 'Added to cart'),
      `${dish.name} ${t(
        'đã được thêm vào giỏ hàng.',
        'has been added to your cart.',
      )}`,
      [
        {
          text: t('Tiếp tục mua sắm', 'Continue shopping'),
          style: 'cancel',
        },
        {
          text: t('Xem giỏ hàng', 'View cart'),
          onPress: navigateToCart,
        },
      ],
    )
  }

  const handleContactSubmit = () => {
    if (
      !fullName.trim() ||
      !email.trim() ||
      !phone.trim() ||
      !message.trim()
    ) {
      Alert.alert(
        t('Thiếu thông tin', 'Missing information'),
        t(
          'Vui lòng điền đầy đủ thông tin liên hệ.',
          'Please complete all contact fields.',
        ),
      )
      return
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

    if (!emailRegex.test(email.trim())) {
      Alert.alert(
        t('Email không hợp lệ', 'Invalid email'),
        t(
          'Vui lòng kiểm tra lại địa chỉ email.',
          'Please check your email address.',
        ),
      )
      return
    }

    Alert.alert(
      t('Chưa hỗ trợ gửi tin nhắn', 'Contact form not connected'),
      t(
        'Form liên hệ hiện chưa được kết nối với dịch vụ gửi tin nhắn.',
        'The contact form is not connected to a message service yet.',
      ),
    )
  }

  const openGoogleMaps = async () => {
    const url =
      'https://www.google.com/maps/search/?api=1&query=ROMS+Restaurant+Da+Nang'

    try {
      await Linking.openURL(url)
    } catch {
      Alert.alert(
        t('Không thể mở bản đồ', 'Unable to open maps'),
        t('Vui lòng thử lại sau.', 'Please try again later.'),
      )
    }
  }

  const featureItems = [
    {
      title: t('Nguyên liệu tươi ngon', 'Fresh Ingredients'),
      detail: t('Được tuyển chọn mỗi ngày', 'Carefully selected every day'),
      icon: Leaf,
    },
    {
      title: t('Đầu bếp tận tâm', 'Dedicated Chefs'),
      detail: t('Hơn 10 năm kinh nghiệm', 'Over 10 years of experience'),
      icon: ChefHat,
    },
    {
      title: t('Không gian ấm cúng', 'Cozy Atmosphere'),
      detail: t('Phù hợp cho mọi buổi gặp gỡ', 'Perfect for every gathering'),
      icon: Star,
    },
  ]

  const services = [
    {
      title: t('Nguyên liệu tươi ngon', 'Fresh Ingredients'),
      description: t(
        'Nguyên liệu tươi ngon, chất lượng cao được tuyển chọn mỗi ngày từ các nhà cung cấp đáng tin cậy.',
        'Fresh, high-quality ingredients carefully selected every day from trusted suppliers.',
      ),
      icon: Leaf,
    },
    {
      title: t('Đầu bếp chuyên nghiệp', 'Skilled Chefs'),
      description: t(
        'Đội ngũ đầu bếp giàu kinh nghiệm, luôn tận tâm và sáng tạo trong từng món ăn.',
        'Skilled chefs with over 10 years of experience, bringing passion and expertise to every dish.',
      ),
      icon: ChefHat,
    },
    {
      title: t('Phục vụ nhanh chóng', 'Fast & Friendly Service'),
      description: t(
        'Dịch vụ chuyên nghiệp, nhanh chóng và chu đáo, mang đến trải nghiệm ăn uống tuyệt vời.',
        'Professional, fast, and attentive service that delivers an exceptional dining experience.',
      ),
      icon: Utensils,
    },
    {
      title: t('Khách hàng hài lòng', 'Happy Customers'),
      description: t(
        'Sự hài lòng và nụ cười của khách hàng là thước đo thành công của chúng tôi.',
        'Customer satisfaction and smiles are the ultimate measures of our success.',
      ),
      icon: Users,
    },
  ]

  const sectionStyle = {
    paddingHorizontal: pagePadding,
    paddingVertical: isDesktop ? 75 : isTablet ? 55 : 42,
  }

  const innerStyle = {
    width: '100%' as const,
    maxWidth: contentMaxWidth,
    alignSelf: 'center' as const,
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      {/* HERO */}
      <ImageBackground
        source={{ uri: HERO_IMAGES[currentSlide] }}
        style={[
          styles.hero,
          {
            minHeight: isDesktop ? 720 : isTablet ? 680 : 700,
            paddingHorizontal: pagePadding,
            paddingTop: isDesktop ? 90 : 65,
            paddingBottom: isDesktop ? 90 : 75,
          },
        ]}
        imageStyle={styles.heroImage}
      >
        <View style={styles.heroOverlay} />

        <View
          style={[
            styles.heroContent,
            innerStyle,
            { justifyContent: 'center' },
          ]}
        >
          <View style={styles.heroEyebrow}>
            <Sparkles size={16} color={COLORS.primary} />
            <Text style={styles.heroEyebrowText}>
              {t('Nơi lưu giữ những câu chuyện', 'A table full of stories')}
            </Text>
          </View>

          <Text
            style={[
              styles.heroTitle,
              isDesktop && styles.desktopHeroTitle,
            ]}
          >
            {t('Ẩm thực tuyệt hảo,', 'Delicious food,')}
          </Text>

          <Text
            style={[
              styles.heroTitleAccent,
              isDesktop && styles.desktopHeroTitleAccent,
            ]}
          >
            {t('làm bằng cả tấm lòng.', 'made with love.')}
          </Text>

          <Text
            style={[
              styles.heroDescription,
              isDesktop && styles.desktopHeroDescription,
            ]}
          >
            {t(
              'Mỗi món ăn tại ROMS kết hợp nguyên liệu tươi ngon, cảm hứng sáng tạo và niềm vui khi cùng nhau thưởng thức.',
              'Every dish at ROMS combines fresh ingredients, creative inspiration, and the joy of dining together.',
            )}
          </Text>

          <View
            style={[
              styles.heroActions,
              isDesktop && styles.desktopHeroActions,
            ]}
          >
            <Pressable
              style={[
                styles.primaryHeroButton,
                isDesktop && styles.desktopHeroButton,
              ]}
              onPress={navigateToMenu}
            >
              <UtensilsCrossed size={18} color={COLORS.white} />
              <Text style={styles.primaryHeroButtonText}>
                {t('Khám phá thực đơn', 'Explore Our Menu')}
              </Text>
            </Pressable>

            <Pressable
              style={[
                styles.secondaryHeroButton,
                isDesktop && styles.desktopHeroButton,
              ]}
              onPress={navigateToReservation}
            >
              <CalendarDays size={18} color={COLORS.white} />
              <Text style={styles.secondaryHeroButtonText}>
                {t('Đặt bàn ngay', 'Book a Table')}
              </Text>
            </Pressable>
          </View>

          <View
            style={[
              styles.featureList,
              isDesktop && styles.desktopFeatureList,
            ]}
          >
            {featureItems.map((item, index) => {
              const Icon = item.icon

              return (
                <View
                  key={index}
                  style={[
                    styles.featureItem,
                    isDesktop && styles.desktopFeatureItem,
                  ]}
                >
                  <View style={styles.featureIcon}>
                    <Icon size={19} color={COLORS.primary} />
                  </View>

                  <View style={styles.featureTextContainer}>
                    <Text style={styles.featureTitle}>{item.title}</Text>
                    <Text style={styles.featureDetail}>{item.detail}</Text>
                  </View>
                </View>
              )
            })}
          </View>
        </View>

        <View style={styles.slideIndicators}>
          {HERO_IMAGES.map((_, index) => (
            <Pressable
              key={index}
              onPress={() => setCurrentSlide(index)}
              accessibilityLabel={`Go to slide ${index + 1}`}
              style={[
                styles.slideDot,
                index === currentSlide && styles.activeSlideDot,
              ]}
            />
          ))}
        </View>
      </ImageBackground>

      {/* ABOUT */}
      <View style={[styles.section, sectionStyle]}>
        <View
          style={[
            innerStyle,
            isDesktop && styles.aboutDesktopLayout,
          ]}
        >
          <View
            style={[
              styles.aboutContent,
              isDesktop && styles.aboutDesktopContent,
            ]}
          >
            <Text style={styles.sectionEyebrow}>
              {t('Về nhà hàng ROMS', 'About ROMS Restaurant')}
            </Text>

            <Text
              style={[
                styles.aboutTitle,
                isDesktop && styles.desktopAboutTitle,
              ]}
            >
              {t('Chúng tôi phục vụ', 'We serve')}
              <Text style={styles.highlightText}>
                {' '}{t('Hạnh phúc.', 'Happiness.')}
              </Text>
            </Text>

            <Text
              style={[
                styles.bodyText,
                isDesktop && styles.desktopBodyText,
              ]}
            >
              {t(
                'ROMS là nơi những bữa ăn ngon gắn kết mọi người lại với nhau. Chúng tôi chú ý đến từng chi tiết, từ hương vị đến không gian, tạo nên những khoảnh khắc đáng nhớ cho bạn và những người thân yêu.',
                'ROMS is a place where delicious meals bring people closer together. We pay attention to every detail, from flavors to atmosphere, creating memorable moments for you and your loved ones.',
              )}
            </Text>

            <Pressable
              style={styles.darkButton}
              onPress={() => navigation.navigate('About')}
            >
              <Text style={styles.darkButtonText}>
                {t('Tìm hiểu thêm về chúng tôi', 'Learn More About Us')}
              </Text>
              <ArrowRight size={17} color={COLORS.white} />
            </Pressable>
          </View>

          <View
            style={[
              styles.aboutImageContainer,
              isDesktop && styles.aboutDesktopImageContainer,
            ]}
          >
            <Image
              source={{ uri: ABOUT_IMAGE }}
              style={[
                styles.aboutImage,
                isDesktop && styles.desktopAboutImage,
              ]}
              resizeMode="cover"
            />

            <View style={styles.experienceBadge}>
              <View style={styles.experienceIcon}>
                <ChefHat size={25} color={COLORS.primary} />
              </View>

              <View style={styles.experienceText}>
                <Text style={styles.experienceNumber}>10+</Text>
                <Text style={styles.experienceLabel}>
                  {t('Năm kinh nghiệm ẩm thực', 'Years of Culinary Excellence')}
                </Text>
              </View>
            </View>

            <View style={styles.openBadge}>
              <Clock3 size={14} color={COLORS.primary} />
              <Text style={styles.openBadgeText}>
                {t('Mở cửa mỗi ngày', 'Open every day')}
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* POPULAR DISHES */}
      <View style={[styles.section, sectionStyle]}>
        <View style={innerStyle}>
          <View style={styles.centerHeading}>
            <Text style={styles.sectionEyebrow}>
              {t('Thực đơn của chúng tôi', 'Our Menu')}
            </Text>

            <Text
              style={[
                styles.sectionTitle,
                isDesktop && styles.desktopSectionTitle,
              ]}
            >
              {t('Món ăn phổ biến', 'Popular Dishes')}
            </Text>

            <View style={styles.headingDecoration}>
              <View style={styles.decorationLine} />
              <UtensilsCrossed size={17} color={COLORS.primary} />
              <View style={styles.decorationLine} />
            </View>
          </View>

          {isLoading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={COLORS.primary} />
              <Text style={styles.loadingText}>
                {t('Đang tải thực đơn...', 'Loading menu...')}
              </Text>
            </View>
          ) : isError ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>
                {t('Không thể tải danh sách món ăn.', 'Unable to load dishes.')}
              </Text>

              <Pressable
                style={styles.retryButton}
                onPress={() => refetch()}
              >
                <Text style={styles.retryButtonText}>
                  {t('Thử lại', 'Try again')}
                </Text>
              </Pressable>
            </View>
          ) : availableDishes.length === 0 ? (
            <View style={styles.emptyContainer}>
              <UtensilsCrossed size={32} color={COLORS.muted} />
              <Text style={styles.emptyText}>
                {t(
                  'Hiện chưa có món ăn nổi bật.',
                  'No popular dishes available at the moment.',
                )}
              </Text>
            </View>
          ) : (
            <FlatList
              data={availableDishes}
              keyExtractor={(item: any) => String(item.id)}
              horizontal
              nestedScrollEnabled
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.dishList}
              renderItem={({ item }: { item: any }) => {
                const price = parseValidPrice(item.price)
                return (
                  <Pressable
                    style={[
                      styles.dishCard,
                      isDesktop && styles.desktopDishCard,
                    ]}
                    onPress={() => navigateToDish(item.id)}
                  >
                    <View style={styles.dishImageContainer}>
                      {item.imageUrl ? (
                        <Image
                          source={{ uri: item.imageUrl }}
                          style={styles.dishImage}
                          resizeMode="cover"
                        />
                      ) : (
                        <View style={styles.dishImagePlaceholder}>
                          <UtensilsCrossed size={32} color={COLORS.muted} />
                        </View>
                      )}

                      {item.isRecommendable && (
                        <View style={styles.recommendedBadge}>
                          <Text style={styles.recommendedText}>
                            {t('Được đề xuất', 'Recommended')}
                          </Text>
                        </View>
                      )}
                    </View>

                    <View style={styles.dishInfo}>
                      <Text style={styles.dishName} numberOfLines={2}>
                        {item.name}
                      </Text>

                      <View style={styles.dishBottom}>
                        <Text style={styles.dishPrice}>
                          {price === null
                            ? t('Chưa có giá', 'Price unavailable')
                            : formatCustomerUSD(price)}
                        </Text>

                        <Pressable
                          disabled={price === null}
                          style={[styles.addCartButton, price === null && { opacity: 0.45 }]}
                          onPress={() => handleAddToCart({ ...item, price })}
                          accessibilityRole="button"
                          accessibilityState={{ disabled: price === null }}
                          accessibilityLabel={price === null
                            ? t(`Chưa thể thêm ${item.name}: chưa có giá`, `Cannot add ${item.name}: price unavailable`)
                            : t(`Thêm ${item.name} vào giỏ`, `Add ${item.name} to cart`)}
                        >
                          <ShoppingCart size={18} color={COLORS.white} />
                        </Pressable>
                      </View>
                    </View>
                  </Pressable>
                )
              }}
            />
          )}

          <Pressable
            style={styles.viewMenuButton}
            onPress={navigateToMenu}
          >
            <Text style={styles.viewMenuText}>
              {t('Xem toàn bộ thực đơn', 'View Full Menu')}
            </Text>
            <ArrowRight size={17} color={COLORS.primary} />
          </Pressable>
        </View>
      </View>

      {/* SERVICES */}
      <View style={[styles.section, sectionStyle]}>
        <View style={innerStyle}>
          <View style={styles.centerHeading}>
            <Text style={styles.sectionEyebrow}>
              {t('Dịch vụ của chúng tôi', 'Our Services')}
            </Text>

            <Text
              style={[
                styles.sectionTitle,
                isDesktop && styles.desktopSectionTitle,
              ]}
            >
              {t('Điều chúng tôi tập trung', 'What We Focus On')}
            </Text>

            <View style={styles.headingDecoration}>
              <View style={styles.decorationLine} />
              <View style={styles.decorationCircle} />
              <View style={styles.decorationLine} />
            </View>
          </View>

          <View
            style={[
              styles.serviceGrid,
              isDesktop && styles.desktopServiceGrid,
            ]}
          >
            {services.map((service, index) => {
              const Icon = service.icon

              return (
                <View
                  key={index}
                  style={[
                    styles.serviceCard,
                    isDesktop && styles.desktopServiceCard,
                  ]}
                >
                  <View style={styles.serviceIcon}>
                    <Icon size={28} color={COLORS.primary} />
                  </View>

                  <Text style={styles.serviceTitle}>{service.title}</Text>
                  <Text style={styles.serviceDescription}>
                    {service.description}
                  </Text>
                </View>
              )
            })}
          </View>

          <Image
            source={{ uri: SERVICE_IMAGE }}
            style={[
              styles.serviceImage,
              isDesktop && styles.desktopServiceImage,
            ]}
            resizeMode="cover"
          />
        </View>
      </View>

      {/* OPENING HOURS */}
      <View
        style={[
          styles.hoursSection,
          isDesktop && styles.desktopHoursSection,
        ]}
      >
        <View style={innerStyle}>
          <Text style={styles.hoursEyebrow}>
            {t('Giờ mở cửa', 'Opening Hours')}
          </Text>

          <Text
            style={[
              styles.hoursTitle,
              isDesktop && styles.desktopHoursTitle,
            ]}
          >
            {t('Giờ hoạt động', 'Restaurant')}
            <Text style={styles.hoursTitleAccent}>
              {' '}{t('Nhà hàng', 'Hours')}
            </Text>
          </Text>

          <Text style={styles.hoursDescription}>
            {t(
              'Chúng tôi luôn sẵn sàng chào đón bạn với những món ăn tươi ngon và trải nghiệm ẩm thực tuyệt vời.',
              'We are always ready to welcome you with freshly prepared dishes and an exceptional dining experience.',
            )}
          </Text>

          <View style={styles.hoursList}>
            <View style={styles.hoursRow}>
              <Text style={styles.hoursDay}>
                {t('Thứ Hai - Thứ Sáu', 'Monday - Friday')}
              </Text>
              <Text style={styles.hoursTime}>08:00 AM - 10:00 PM</Text>
            </View>

            <View style={styles.hoursRow}>
              <Text style={styles.hoursDay}>
                {t('Thứ Bảy - Chủ Nhật', 'Saturday - Sunday')}
              </Text>
              <Text style={styles.hoursTime}>07:00 AM - 11:00 PM</Text>
            </View>

            <View style={styles.hoursRow}>
              <Text style={styles.hoursDay}>
                {t('Ngày lễ / Tết', 'Public Holidays / Tet')}
              </Text>
              <Text style={styles.holidayText}>
                {t('Mở cửa bình thường', 'Open as Usual')}
              </Text>
            </View>
          </View>

          <Pressable
            style={styles.primaryButton}
            onPress={navigateToReservation}
          >
            <CalendarDays size={18} color={COLORS.white} />
            <Text style={styles.primaryButtonText}>
              {t('Đặt bàn ngay', 'Make a Reservation')}
            </Text>
          </Pressable>

          <View
            style={[
              styles.videoReplacement,
              isDesktop && styles.desktopVideoReplacement,
            ]}
          >
            <Image
              source={{
                uri: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=1000',
              }}
              style={styles.videoReplacementImage}
              resizeMode="cover"
            />

            <View style={styles.videoOverlay}>
              <UtensilsCrossed size={34} color={COLORS.white} />
              <Text style={styles.videoTitle}>ROMS Restaurant</Text>
              <Text style={styles.videoDescription}>
                {t(
                  'Khám phá không gian và bầu không khí của nhà hàng ROMS.',
                  'Discover the space and atmosphere of ROMS Restaurant.',
                )}
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* CONTACT */}
      <View
        style={[
          styles.contactSection,
          isDesktop && styles.desktopContactSection,
        ]}
      >
        <View
          style={[
            innerStyle,
            isDesktop && styles.contactDesktopLayout,
          ]}
        >
          <Image
            source={{ uri: CONTACT_IMAGE }}
            style={[
              styles.contactImage,
              isDesktop && styles.desktopContactImage,
            ]}
            resizeMode="cover"
          />

          <View
            style={[
              styles.contactFormContainer,
              isDesktop && styles.desktopContactForm,
            ]}
          >
            <Text style={styles.contactEyebrow}>
              {t('Liên hệ', 'Contact Us')}
            </Text>

            <Text
              style={[
                styles.contactTitle,
                isDesktop && styles.desktopContactTitle,
              ]}
            >
              {t('Kết nối với ROMS', 'Get In Touch with ROMS')}
            </Text>

            <View style={styles.contactDivider}>
              <View style={styles.decorationLine} />
              <Text style={styles.contactDecoration}>🍂</Text>
              <View style={styles.decorationLine} />
            </View>

            <Text style={styles.inputLabel}>
              {t('Họ và tên', 'Full Name')}
            </Text>

            <View style={styles.inputWrapper}>
              <Users size={17} color={COLORS.muted} />
              <TextInput
                style={styles.input}
                value={fullName}
                onChangeText={setFullName}
                placeholder={t('Nhập họ và tên', 'Enter your full name')}
                placeholderTextColor={COLORS.muted}
                autoCapitalize="words"
              />
            </View>

            <Text style={styles.inputLabel}>
              {t('Email của bạn', 'Your email')}
            </Text>

            <View style={styles.inputWrapper}>
              <Mail size={17} color={COLORS.muted} />
              <TextInput
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                placeholder={t('Nhập địa chỉ email', 'Enter your email address')}
                placeholderTextColor={COLORS.muted}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>

            <Text style={styles.inputLabel}>
              {t('Số điện thoại', 'Your phone')}
            </Text>

            <View style={styles.inputWrapper}>
              <Phone size={17} color={COLORS.muted} />
              <TextInput
                style={styles.input}
                value={phone}
                onChangeText={setPhone}
                placeholder={t('Nhập số điện thoại', 'Enter your phone number')}
                placeholderTextColor={COLORS.muted}
                keyboardType="phone-pad"
              />
            </View>

            <Text style={styles.inputLabel}>
              {t('Tin nhắn của bạn', 'Your message')}
            </Text>

            <View style={[styles.inputWrapper, styles.messageInputWrapper]}>
              <MessageSquare
                size={17}
                color={COLORS.muted}
                style={styles.messageIcon}
              />
              <TextInput
                style={styles.messageInput}
                value={message}
                onChangeText={setMessage}
                placeholder={t(
                  'Nhập tin nhắn của bạn',
                  'Enter your message here',
                )}
                placeholderTextColor={COLORS.muted}
                multiline
                textAlignVertical="top"
              />
            </View>

            <Pressable
              style={styles.submitButton}
              onPress={handleContactSubmit}
            >
              <Text style={styles.submitButtonText}>
                {t('Gửi tin nhắn', 'Send Message')}
              </Text>
              <ArrowRight size={18} color={COLORS.white} />
            </Pressable>

            <View style={styles.securityNote}>
              <Lock size={13} color={COLORS.secondary} />
              <Text style={styles.securityText}>
                {t(
                  'Thông tin của bạn được bảo mật.',
                  'Your information is secure.',
                )}
              </Text>
            </View>
          </View>
        </View>

        <View style={[innerStyle, styles.mapCardWrapper]}>
          <Pressable
            style={styles.mapCard}
            onPress={openGoogleMaps}
          >
            <View style={styles.mapIcon}>
              <MapPin size={30} color={COLORS.primary} />
            </View>

            <View style={styles.mapTextContainer}>
              <Text style={styles.mapTitle}>ROMS Restaurant</Text>
              <Text style={styles.mapDescription}>
                {t(
                  'Xem vị trí nhà hàng trên Google Maps',
                  'View restaurant location on Google Maps',
                )}
              </Text>
            </View>

            <ArrowRight size={20} color={COLORS.primary} />
          </Pressable>
        </View>
      </View>

      {/* FOOTER */}
      <ClientFooter navigation={navigation} />
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    width: '100%',
  },

  scrollContent: {
    paddingBottom: 0,
    width: '100%',
  },

  // HERO
  hero: {
    minHeight: 700,
    justifyContent: 'center',
    backgroundColor: COLORS.dark,
    paddingHorizontal: 22,
    paddingTop: 65,
    paddingBottom: 75,
    width: '100%',
  },

  heroImage: {
    opacity: 0.75,
  },

  heroOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.62)',
  },

  heroContent: {
    width: '100%',
  },

  heroEyebrow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 20,
  },

  heroEyebrowText: {
    color: '#FDBA74',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.5,
  },

  heroTitle: {
    color: COLORS.white,
    fontSize: 34,
    lineHeight: 43,
    fontWeight: '800',
  },

  desktopHeroTitle: {
    fontSize: 54,
    lineHeight: 65,
  },

  heroTitleAccent: {
    color: '#FB923C',
    fontSize: 31,
    lineHeight: 42,
    fontWeight: '800',
    fontStyle: 'italic',
  },

  desktopHeroTitleAccent: {
    fontSize: 48,
    lineHeight: 60,
  },

  heroDescription: {
    marginTop: 18,
    color: '#E7E5E4',
    fontSize: 14,
    lineHeight: 23,
  },

  desktopHeroDescription: {
    maxWidth: 650,
    fontSize: 17,
    lineHeight: 29,
  },

  heroActions: {
    marginTop: 27,
    gap: 12,
  },

  desktopHeroActions: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 15,
  },

  primaryHeroButton: {
    minHeight: 50,
    backgroundColor: COLORS.primary,
    borderRadius: 30,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },

  desktopHeroButton: {
    minWidth: 190,
    minHeight: 54,
    paddingHorizontal: 24,
  },

  primaryHeroButtonText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '800',
  },

  secondaryHeroButton: {
    minHeight: 50,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.65)',
    backgroundColor: 'rgba(255,255,255,0.10)',
    borderRadius: 30,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },

  secondaryHeroButtonText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '800',
  },

  featureList: {
    marginTop: 30,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.25)',
    paddingTop: 20,
    gap: 17,
  },

  desktopFeatureList: {
    flexDirection: 'row',
    maxWidth: 1000,
    gap: 35,
  },

  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  desktopFeatureItem: {
    flex: 1,
  },

  featureIcon: {
    width: 40,
    height: 40,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#FB923C',
    alignItems: 'center',
    justifyContent: 'center',
  },

  featureTextContainer: {
    flex: 1,
  },

  featureTitle: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '800',
  },

  featureDetail: {
    color: '#D6D3D1',
    fontSize: 11,
    marginTop: 3,
  },

  slideIndicators: {
    position: 'absolute',
    bottom: 22,
    right: 22,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },

  slideDot: {
    width: 8,
    height: 8,
    borderRadius: 5,
    backgroundColor: 'rgba(255,255,255,0.55)',
  },

  activeSlideDot: {
    width: 25,
    backgroundColor: COLORS.primary,
  },

  // COMMON SECTION
  section: {
    width: '100%',
    paddingHorizontal: 20,
    paddingVertical: 42,
    backgroundColor: COLORS.background,
  },

  sectionEyebrow: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: '700',
    fontStyle: 'italic',
    marginBottom: 10,
  },

  sectionTitle: {
    color: COLORS.text,
    fontSize: 27,
    fontWeight: '800',
    textAlign: 'center',
  },

  desktopSectionTitle: {
    fontSize: 36,
  },

  centerHeading: {
    alignItems: 'center',
    marginBottom: 28,
  },

  headingDecoration: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 13,
  },

  decorationLine: {
    width: 38,
    height: 1,
    backgroundColor: '#FB923C',
  },

  decorationCircle: {
    width: 8,
    height: 8,
    borderRadius: 5,
    backgroundColor: COLORS.primary,
  },

  highlightText: {
    color: COLORS.primary,
    fontStyle: 'italic',
  },

  bodyText: {
    color: COLORS.secondary,
    fontSize: 14,
    lineHeight: 24,
    marginTop: 16,
  },

  desktopBodyText: {
    fontSize: 16,
    lineHeight: 29,
  },

  // ABOUT
  aboutDesktopLayout: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 60,
  },

  aboutContent: {
    marginBottom: 28,
  },

  aboutDesktopContent: {
    flex: 1,
    marginBottom: 0,
  },

  aboutTitle: {
    color: COLORS.text,
    fontSize: 31,
    lineHeight: 40,
    fontWeight: '800',
  },

  desktopAboutTitle: {
    fontSize: 43,
    lineHeight: 55,
  },

  darkButton: {
    alignSelf: 'flex-start',
    marginTop: 23,
    backgroundColor: COLORS.dark,
    borderRadius: 25,
    paddingHorizontal: 17,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },

  darkButtonText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '700',
  },

  aboutImageContainer: {
    position: 'relative',
    marginBottom: 25,
  },

  aboutDesktopImageContainer: {
    flex: 1,
    marginBottom: 0,
  },

  aboutImage: {
    width: '100%',
    height: 290,
    borderRadius: 25,
  },

  desktopAboutImage: {
    height: 430,
  },

  experienceBadge: {
    position: 'absolute',
    bottom: -18,
    left: 12,
    right: 25,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    elevation: 5,
  },

  experienceIcon: {
    width: 43,
    height: 43,
    borderRadius: 25,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  experienceText: {
    flex: 1,
  },

  experienceNumber: {
    color: COLORS.primary,
    fontSize: 23,
    fontWeight: '800',
  },

  experienceLabel: {
    color: COLORS.secondary,
    fontSize: 10,
    fontWeight: '600',
    marginTop: 3,
  },

  openBadge: {
    position: 'absolute',
    top: 15,
    right: 12,
    backgroundColor: COLORS.dark,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  openBadgeText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: '700',
  },

  // POPULAR DISHES
  dishList: {
    gap: 14,
    paddingBottom: 8,
  },

  dishCard: {
    width: 245,
    backgroundColor: COLORS.white,
    borderRadius: 17,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
    elevation: 2,
  },

  desktopDishCard: {
    width: 275,
  },

  dishImageContainer: {
    width: '100%',
    height: 175,
    backgroundColor: COLORS.white,
  },

  dishImage: {
    width: '100%',
    height: '100%',
  },

  dishImagePlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  recommendedBadge: {
    position: 'absolute',
    top: 11,
    left: 11,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 6,
  },

  recommendedText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: '700',
  },

  dishInfo: {
    padding: 14,
  },

  dishName: {
    minHeight: 40,
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '800',
  },

  dishBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
  },

  dishPrice: {
    color: COLORS.primary,
    fontSize: 19,
    fontWeight: '800',
  },

  addCartButton: {
    width: 39,
    height: 39,
    borderRadius: 22,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },

  loadingContainer: {
    paddingVertical: 35,
    alignItems: 'center',
    gap: 12,
  },

  loadingText: {
    fontSize: 13,
    color: COLORS.secondary,
  },

  emptyContainer: {
    paddingVertical: 30,
    alignItems: 'center',
    gap: 12,
  },

  emptyText: {
    color: COLORS.secondary,
    fontSize: 13,
    textAlign: 'center',
  },

  retryButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },

  retryButtonText: {
    color: COLORS.white,
    fontWeight: '700',
  },

  viewMenuButton: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 15,
    marginTop: 10,
  },

  viewMenuText: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: '800',
  },

  // SERVICES
  serviceGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },

  desktopServiceGrid: {
    justifyContent: 'space-between',
    gap: 18,
  },

  serviceCard: {
    width: '48%',
    flexGrow: 1,
    flexBasis: '45%',
    minHeight: 205,
    backgroundColor: COLORS.white,
    borderRadius: 19,
    padding: 15,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  desktopServiceCard: {
    width: '23%',
    flexBasis: '23%',
    flexGrow: 0,
    minHeight: 250,
    padding: 24,
  },

  serviceIcon: {
    width: 57,
    height: 57,
    borderRadius: 30,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 15,
  },

  serviceTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 9,
  },

  serviceDescription: {
    color: COLORS.secondary,
    fontSize: 11,
    lineHeight: 18,
    textAlign: 'center',
  },

  serviceImage: {
    width: '100%',
    height: 270,
    borderRadius: 20,
    marginTop: 22,
  },

  desktopServiceImage: {
    height: 350,
    marginTop: 35,
  },

  // OPENING HOURS
  hoursSection: {
    backgroundColor: COLORS.dark,
    paddingHorizontal: 21,
    paddingVertical: 40,
    width: '100%',
  },

  desktopHoursSection: {
    paddingHorizontal: 40,
    paddingVertical: 75,
  },

  hoursEyebrow: {
    color: '#FB923C',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1.5,
  },

  hoursTitle: {
    color: COLORS.white,
    fontSize: 29,
    fontWeight: '800',
    marginTop: 10,
  },

  desktopHoursTitle: {
    fontSize: 42,
  },

  hoursTitleAccent: {
    color: '#FB923C',
    fontStyle: 'italic',
  },

  hoursDescription: {
    color: '#A8A29E',
    fontSize: 13,
    lineHeight: 22,
    marginTop: 14,
    maxWidth: 700,
  },

  hoursList: {
    marginTop: 25,
    borderTopWidth: 1,
    borderTopColor: COLORS.darkBorder,
    width: '100%',
  },

  hoursRow: {
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.darkBorder,
    gap: 7,
  },

  hoursDay: {
    color: '#E7E5E4',
    fontSize: 12,
    fontWeight: '700',
  },

  hoursTime: {
    color: '#FB923C',
    fontSize: 13,
    fontWeight: '700',
  },

  holidayText: {
    color: '#34D399',
    fontSize: 13,
    fontWeight: '700',
  },

  primaryButton: {
    marginTop: 24,
    minHeight: 48,
    alignSelf: 'flex-start',
    backgroundColor: COLORS.primary,
    borderRadius: 25,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },

  primaryButtonText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '800',
  },

  videoReplacement: {
    marginTop: 30,
    height: 220,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#292524',
  },

  desktopVideoReplacement: {
    height: 380,
  },

  videoReplacementImage: {
    width: '100%',
    height: '100%',
    opacity: 0.45,
  },

  videoOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },

  videoTitle: {
    color: COLORS.white,
    fontSize: 21,
    fontWeight: '800',
    marginTop: 12,
  },

  videoDescription: {
    color: '#E7E5E4',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 19,
    maxWidth: 550,
  },

  // CONTACT
  contactSection: {
    backgroundColor: '#F8F5F0',
    paddingHorizontal: 20,
    paddingVertical: 35,
    width: '100%',
  },

  desktopContactSection: {
    paddingHorizontal: 40,
    paddingVertical: 75,
  },

  contactDesktopLayout: {
    width: '100%',
    maxWidth: 1200,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'stretch',
    justifyContent: 'space-between',
    gap: 24,
  },

  contactImage: {
    width: '100%',
    height: 190,
    borderRadius: 18,
    marginBottom: 25,
  },

  desktopContactImage: {
    width: '47.5%',
    flexBasis: '47.5%',
    flexGrow: 0,
    flexShrink: 0,
    minWidth: 0,
    height: 600,
    borderRadius: 18,
    marginBottom: 0,
  },

  contactFormContainer: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  desktopContactForm: {
    width: '47.5%',
    flexBasis: '47.5%',
    flexGrow: 0,
    flexShrink: 0,
    minWidth: 0,
    padding: 30,
  },

  contactEyebrow: {
    color: '#92400E',
    fontSize: 16,
    fontStyle: 'italic',
    textAlign: 'center',
  },

  contactTitle: {
    color: COLORS.text,
    fontSize: 23,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: 6,
  },

  desktopContactTitle: {
    fontSize: 30,
    lineHeight: 40,
  },

  contactDivider: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    marginTop: 13,
    marginBottom: 22,
  },

  contactDecoration: {
    fontSize: 13,
  },

  inputLabel: {
    color: '#44403C',
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 7,
    marginTop: 13,
  },

  inputWrapper: {
    width: '100%',
    minWidth: 0,
    minHeight: 47,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
    backgroundColor: COLORS.white,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    gap: 10,
  },

  input: {
    flex: 1,
    minWidth: 0,
    color: COLORS.text,
    fontSize: 13,
    paddingVertical: 10,
  },

  messageInputWrapper: {
    minHeight: 110,
    alignItems: 'flex-start',
    paddingTop: 12,
  },

  messageIcon: {
    marginTop: 2,
  },

  messageInput: {
    flex: 1,
    minWidth: 0,
    minHeight: 90,
    color: COLORS.text,
    fontSize: 13,
    padding: 0,
  },

  submitButton: {
    width: '100%',
    minHeight: 49,
    marginTop: 20,
    backgroundColor: '#E65100',
    borderRadius: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },

  submitButtonText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '800',
  },

  securityNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 14,
  },

  securityText: {
    color: COLORS.secondary,
    fontSize: 11,
  },

  mapCardWrapper: {
    width: '100%',
    maxWidth: 1200,
    alignSelf: 'center',
    marginTop: 22,
  },

  mapCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 15,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  mapIcon: {
    width: 47,
    height: 47,
    borderRadius: 25,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  mapTextContainer: {
    flex: 1,
    minWidth: 0,
  },

  mapTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '800',
  },

  mapDescription: {
    color: COLORS.secondary,
    fontSize: 11,
    marginTop: 4,
  },
})
