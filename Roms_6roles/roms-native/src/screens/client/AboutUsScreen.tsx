
import React, { useMemo, useState } from 'react'
import {
  Image,
  ImageBackground,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native'

import {
  ArrowLeft,
  ArrowRight,
  UtensilsCrossed,
  Calendar,
  MessageSquare,
  MapPin,
  Sparkles,
} from 'lucide-react-native'

import { useClientLocale } from '@/contexts/ClientLocaleContext'
import ClientFooter from '@/components/client/ClientFooter'
import { useNavigation } from '@react-navigation/native'

// ======================================================
// ROMS DESIGN SYSTEM
// ======================================================

const COLORS = {
  primary: '#F59E0B',
  primaryDark: '#D97706',
  primaryLight: '#FCD34D',
  primarySoft: '#FEF3C7',

  dark: '#1C1917',
  text: '#292524',
  muted: '#78716C',
  mutedLight: '#A8A29E',

  white: '#FFFFFF',
  background: '#FAFAF9',
  backgroundAlt: '#F5F5F4',
  border: '#E7E5E4',

  overlay: 'rgba(28, 25, 23, 0.58)',
}

const images = {
  hero: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1920&q=85',

  about: 'https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?auto=format&fit=crop&w=1000&q=85',

  pasta: 'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=800&q=85',

  sushi: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=800&q=85',

  chicken: 'https://images.unsplash.com/photo-1626645738196-c2a7c87a8f58?auto=format&fit=crop&w=900&q=85',

  special: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=1100&q=85',
}

const trendingItems = [
  {
    id: 1,
    tag: 'RESTAURANT',
    title: 'NEVER EAT MORE THAN YOU CAN LIVE.',
    image:
      'https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?auto=format&fit=crop&w=900&q=85',
  },
  {
    id: 2,
    tag: 'BAR & LOUNGE',
    title: 'CRAFT COCKTAILS & FINE SPIRITS',
    image:
      'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?auto=format&fit=crop&w=900&q=85',
  },
  {
    id: 3,
    tag: 'DESSERTS',
    title: 'SWEET TREATS FOR EVERY MOMENT',
    image:
      'https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=900&q=85',
  },
  {
    id: 4,
    tag: 'BAKERY',
    title: 'FRESHLY BAKED ARTISAN BREAD',
    image:
      'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=900&q=85',
  },
]

// ======================================================
// REUSABLE COMPONENTS
// ======================================================

type FeatureItemProps = {
  icon: React.ReactNode
  label: string
}

function FeatureItem({ icon, label }: FeatureItemProps) {
  return (
    <View style={styles.featureItem}>
      <View style={styles.featureIcon}>{icon}</View>

      <Text style={styles.featureText}>
        {label}
      </Text>
    </View>
  )
}

type SectionLabelProps = {
  children: React.ReactNode
}

function SectionLabel({ children }: SectionLabelProps) {
  return (
    <View style={styles.sectionLabel}>
      <View style={styles.sectionLabelLine} />

      <Text style={styles.sectionLabelText}>
        {children}
      </Text>
    </View>
  )
}

// ======================================================
// MAIN SCREEN
// ======================================================

export default function AboutUsScreen() {
  const navigation = useNavigation<any>()
  const { t } = useClientLocale()
  const { width } = useWindowDimensions()

  const [currentIndex, setCurrentIndex] = useState(0)

  const isDesktop = width >= 1024
  const isTablet = width >= 600 && width < 1024
  const isSmallMobile = width < 380

  const pageMaxWidth = 1240
  const horizontalPadding = isDesktop ? 32 : isTablet ? 28 : 20

  const visibleCount = isDesktop ? 2 : 1
  const maxIndex = Math.max(0, trendingItems.length - visibleCount)
  const safeIndex = Math.min(currentIndex, maxIndex)

  const visibleTrendingItems = useMemo(
    () =>
      trendingItems.slice(
        safeIndex,
        safeIndex + visibleCount,
      ),
    [safeIndex, visibleCount],
  )

  const pageContainerStyle = {
    width: '100%' as const,
    maxWidth: pageMaxWidth,
    alignSelf: 'center' as const,
    paddingHorizontal: horizontalPadding,
  }

  const handlePrev = () => {
    setCurrentIndex((prev) =>
      prev > 0 ? prev - 1 : maxIndex,
    )
  }

  const handleNext = () => {
    setCurrentIndex((prev) =>
      prev < maxIndex ? prev + 1 : 0,
    )
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      {/* ================================================= */}
      {/* 1. HERO */}
      {/* ================================================= */}

      <ImageBackground
        source={{ uri: images.hero }}
        style={[
          styles.hero,
          {
            minHeight: isDesktop
              ? 570
              : isTablet
                ? 470
                : 420,
          },
        ]}
        imageStyle={styles.heroImage}
        resizeMode="cover"
      >
        <View style={styles.heroOverlay} />

        <View style={styles.heroContent}>
          <View style={styles.heroBadge}>
            <Sparkles
              size={15}
              color={COLORS.primaryLight}
            />

            <Text style={styles.heroEyebrow}>
              {t(
                'CHÀO MỪNG ĐẾN ROMS',
                'WELCOME TO ROMS',
              )}
            </Text>
          </View>

          <Text
            style={[
              styles.heroTitle,
              {
                fontSize: isDesktop
                  ? 58
                  : isTablet
                    ? 46
                    : isSmallMobile
                      ? 32
                      : 37,

                lineHeight: isDesktop
                  ? 70
                  : isTablet
                    ? 57
                    : isSmallMobile
                      ? 42
                      : 48,
              },
            ]}
          >
            {t(
              'Về nhà hàng của chúng tôi',
              'About Our Restaurant',
            )}
          </Text>

          <View style={styles.heroDivider} />

          <Text style={styles.heroDescription}>
            {t(
              'Khám phá niềm đam mê ẩm thực chân thực, nguyên liệu tươi ngon và những khoảnh khắc ăn uống tuyệt vời tại Đà Nẵng.',
              'Discover our passion for authentic culinary experiences, fresh local ingredients, and unforgettable dining moments in Da Nang.',
            )}
          </Text>
        </View>

        <View style={styles.heroBottomDecoration}>
          <Text style={styles.heroBottomText}>
            ROMS RESTAURANT
          </Text>
        </View>
      </ImageBackground>

      {/* ================================================= */}
      {/* 2. ABOUT RESTAURANT */}
      {/* ================================================= */}

      <View style={styles.aboutSection}>
        <View style={pageContainerStyle}>
          <View
            style={[
              styles.aboutLayout,
              isDesktop && styles.aboutLayoutDesktop,
            ]}
          >
            {/* About image */}

            <View
              style={[
                styles.aboutImageColumn,
                isDesktop && styles.aboutImageColumnDesktop,
              ]}
            >
              <View style={styles.aboutImageFrame}>
                <Image
                  source={{ uri: images.about }}
                  style={[
                    styles.aboutImage,
                    {
                      height: isDesktop
                        ? 450
                        : isTablet
                          ? 390
                          : 290,
                    },
                  ]}
                  resizeMode="cover"
                />
              </View>

              <View style={styles.aboutImageCaption}>
                <Text style={styles.aboutImageCaptionNumber}>
                  ROMS
                </Text>

                <Text style={styles.aboutImageCaptionText}>
                  {t(
                    'Hương vị từ sự tận tâm',
                    'A taste of dedication',
                  )}
                </Text>
              </View>
            </View>

            {/* About content */}

            <View
              style={[
                styles.aboutContent,
                isDesktop && styles.aboutContentDesktop,
              ]}
            >
              <Text style={styles.aboutEyebrow}>
                {t('VỀ NHÀ HÀNG', 'ABOUT RESTAURANT')}
              </Text>

              <Text
                style={[
                  styles.aboutTitle,
                  {
                    fontSize: isDesktop
                      ? 36
                      : isTablet
                        ? 32
                        : isSmallMobile
                          ? 25
                          : 29,

                    lineHeight: isDesktop
                      ? 47
                      : isTablet
                        ? 43
                        : isSmallMobile
                          ? 35
                          : 39,
                  },
                ]}
              >
                {t(
                  'Sức khỏe và an toàn, cùng chất lượng, là nền tảng của thương hiệu chúng tôi',
                  'Health and safety, along with quality, are the cornerstones of our brand',
                )}
              </Text>

              <Text style={styles.aboutDescription}>
                {t(
                  'Chào mừng bạn đến với ROMS, nơi đam mê ẩm thực gặp gỡ dịch vụ tuyệt vời. Tọa lạc ngay tại trung tâm Đà Nẵng, chúng tôi cung cấp thực đơn đa dạng, được lấy cảm hứng từ cả hương vị địa phương lẫn quốc tế. Các đầu bếp tài năng của chúng tôi chỉ sử dụng những nguyên liệu tươi ngon nhất.',
                  'Welcome to ROMS, where culinary passion meets exceptional service. Nestled in the heart of Da Nang, we offer a diverse menu inspired by both local flavors and international cuisine. Our talented chefs use only the freshest ingredients to create dishes that delight the senses.',
                )}
              </Text>

              {/* Features */}

              <View style={styles.featureGrid}>
                <FeatureItem
                  icon={
                    <UtensilsCrossed
                      size={19}
                      color={COLORS.primaryDark}
                    />
                  }
                  label={t(
                    'Quản lý thực đơn',
                    'Food Items Management',
                  )}
                />

                <FeatureItem
                  icon={
                    <Calendar
                      size={19}
                      color={COLORS.primaryDark}
                    />
                  }
                  label={t(
                    'Đặt bàn',
                    'Table Reservation',
                  )}
                />

                <FeatureItem
                  icon={
                    <MessageSquare
                      size={19}
                      color={COLORS.primaryDark}
                    />
                  }
                  label={t(
                    'Cổng phản hồi khách hàng',
                    'Customer Feedback Portal',
                  )}
                />

                <FeatureItem
                  icon={
                    <MapPin
                      size={19}
                      color={COLORS.primaryDark}
                    />
                  }
                  label={t(
                    'Dịch vụ dựa trên vị trí',
                    'Location-based Services',
                  )}
                />
              </View>

              <Pressable
                style={({ pressed }) => [
                  styles.primaryButton,
                  pressed && styles.buttonPressed,
                ]}
              >
                <Text style={styles.primaryButtonText}>
                  {t('XEM CHI TIẾT', 'SEE DETAILS')}
                </Text>

                <ArrowRight
                  size={17}
                  color={COLORS.dark}
                />
              </Pressable>
            </View>
          </View>
        </View>
      </View>

      {/* ================================================= */}
      {/* 3. OUR STORY */}
      {/* ================================================= */}

      <View style={styles.storySection}>
        <View style={pageContainerStyle}>
          <View
            style={[
              styles.storyLayout,
              isDesktop && styles.storyLayoutDesktop,
            ]}
          >
            {/* Image collage */}

            <View
              style={[
                styles.storyImages,
                isDesktop && styles.storyImagesDesktop,
              ]}
            >
              <View style={styles.storyImageColumn}>
                <Image
                  source={{ uri: images.pasta }}
                  style={styles.storySmallImage}
                  resizeMode="cover"
                />

                <Image
                  source={{ uri: images.sushi }}
                  style={styles.storySmallImage}
                  resizeMode="cover"
                />
              </View>

              <View style={styles.storyLargeImageColumn}>
                <Image
                  source={{ uri: images.chicken }}
                  style={styles.storyLargeImage}
                  resizeMode="cover"
                />
              </View>

              <View style={styles.storyImageStamp}>
                <Text style={styles.storyImageStampTop}>
                  EST.
                </Text>

                <Text style={styles.storyImageStampMain}>
                  ROMS
                </Text>

                <Text style={styles.storyImageStampBottom}>
                  DA NANG
                </Text>
              </View>
            </View>

            {/* Story content */}

            <View
              style={[
                styles.storyContent,
                isDesktop && styles.storyContentDesktop,
              ]}
            >
              <Text style={styles.storyEyebrow}>
                {t('KHÁM PHÁ', 'DISCOVER')}
              </Text>

              <Text
                style={[
                  styles.storyTitle,
                  {
                    fontSize: isDesktop
                      ? 46
                      : isTablet
                        ? 40
                        : 34,

                    lineHeight: isDesktop
                      ? 57
                      : isTablet
                        ? 50
                        : 43,
                  },
                ]}
              >
                {t(
                  'Câu chuyện của chúng tôi',
                  'Our Story',
                )}
              </Text>

              <Text style={styles.storySubtitle}>
                {t(
                  'Tự hào với hành trình trong ngành nhà hàng',
                  'Proud of our journey in the restaurant business',
                )}
              </Text>

              <Text style={styles.storyDescription}>
                {t(
                  'Tại ROMS, chúng tôi tin rằng mỗi món ăn đều kể một câu chuyện. Từ việc lựa chọn nguyên liệu tươi ngon đến quá trình chế biến tỉ mỉ, mọi chi tiết đều được chăm chút để mang đến trải nghiệm ẩm thực đáng nhớ.',
                  'Welcome to ROMS, where flavor takes center stage. Our menu features exquisite dishes made from fresh, local ingredients. Enjoy a cozy atmosphere and unforgettable dining experiences.',
                )}
              </Text>

              <Text style={styles.storyDescription}>
                {t(
                  'Chúng tôi mong muốn tạo nên một không gian ấm cúng, nơi mọi người có thể kết nối, thưởng thức món ngon và chia sẻ những khoảnh khắc đáng nhớ.',
                  'We aim to create a welcoming space where people can connect, enjoy delicious food, and share meaningful moments.',
                )}
              </Text>

              <Pressable
                style={({ pressed }) => [
                  styles.storyButton,
                  pressed && styles.buttonPressed,
                ]}
              >
                <Text style={styles.storyButtonText}>
                  {t('VỀ CHÚNG TÔI', 'ABOUT US')}
                </Text>

                <ArrowRight
                  size={16}
                  color={COLORS.dark}
                />
              </Pressable>
            </View>
          </View>
        </View>
      </View>

      {/* ================================================= */}
      {/* 4. TRENDING */}
      {/* ================================================= */}

      <View style={styles.trendingSection}>
        <View style={pageContainerStyle}>
          <View
            style={[
              styles.trendingLayout,
              isDesktop && styles.trendingLayoutDesktop,
            ]}
          >
            {/* Trending heading */}

            <View
              style={[
                styles.trendingHeader,
                isDesktop && styles.trendingHeaderDesktop,
              ]}
            >
              <SectionLabel>
                {t('ĐƯỢC YÊU THÍCH', 'OUR TRENDING')}
              </SectionLabel>

              <Text
                style={[
                  styles.trendingTitle,
                  {
                    fontSize: isDesktop
                      ? 37
                      : isTablet
                        ? 34
                        : isSmallMobile
                          ? 27
                          : 30,

                    lineHeight: isDesktop
                      ? 47
                      : isTablet
                        ? 44
                        : isSmallMobile
                          ? 36
                          : 40,
                  },
                ]}
              >
                {t(
                  'Ẩm thực tươi ngon cho bạn',
                  'Fresh & Better Foods For You',
                )}
              </Text>

              <Text style={styles.trendingDescription}>
                {t(
                  'Khám phá những món ăn phổ biến nhất và đồ uống đặc biệt được chế tác bởi các đầu bếp tài năng.',
                  'Explore our most popular culinary creations and signature drinks carefully crafted by our talented chefs.',
                )}
              </Text>

              {/* Slider controls */}

              <View style={styles.sliderControls}>
                <Pressable
                  onPress={handlePrev}
                  accessibilityRole="button"
                  accessibilityLabel="Previous trending item"
                  style={({ pressed }) => [
                    styles.sliderButton,
                    pressed && styles.sliderButtonPressed,
                  ]}
                >
                  <ArrowLeft
                    size={19}
                    color={COLORS.dark}
                  />
                </Pressable>

                <Pressable
                  onPress={handleNext}
                  accessibilityRole="button"
                  accessibilityLabel="Next trending item"
                  style={({ pressed }) => [
                    styles.sliderButton,
                    pressed && styles.sliderButtonPressed,
                  ]}
                >
                  <ArrowRight
                    size={19}
                    color={COLORS.dark}
                  />
                </Pressable>

                <Text style={styles.sliderCounter}>
                  {String(safeIndex + 1).padStart(2, '0')}
                  {' / '}
                  {String(maxIndex + 1).padStart(2, '0')}
                </Text>
              </View>
            </View>

            {/* Trending cards */}

            <View
              style={[
                styles.trendingCards,
                isDesktop && styles.trendingCardsDesktop,
              ]}
            >
              {visibleTrendingItems.map((item) => (
                <View
                  key={item.id}
                  style={[
                    styles.trendingCard,
                    isDesktop && styles.trendingCardDesktop,
                  ]}
                >
                  <Image
                    source={{ uri: item.image }}
                    style={styles.trendingCardImage}
                    resizeMode="cover"
                  />

                  <View style={styles.trendingCardOverlay} />

                  <View style={styles.trendingTagWrapper}>
                    <Text style={styles.trendingTag}>
                      {item.tag}
                    </Text>
                  </View>

                  <View style={styles.trendingCardBottom}>
                    <View style={styles.trendingCardAccent} />

                    <Text style={styles.trendingCardTitle}>
                      {item.title}
                    </Text>

                    <ArrowRight
                      size={20}
                      color={COLORS.white}
                    />
                  </View>
                </View>
              ))}
            </View>
          </View>
        </View>
      </View>

      {/* ================================================= */}
      {/* 5. SPECIAL DISH */}
      {/* ================================================= */}

      <View style={styles.specialSection}>
        <View style={styles.specialContainer}>
          <View
            style={[
              styles.specialCard,
              isDesktop && styles.specialCardDesktop,
            ]}
          >
            {/* Special image */}

            <View
              style={[
                styles.specialImageWrapper,
                isDesktop && styles.specialImageWrapperDesktop,
              ]}
            >
              <Image
                source={{ uri: images.special }}
                style={styles.specialImage}
                resizeMode="cover"
              />

              <View style={styles.specialImageBadge}>
                <Text style={styles.specialImageBadgeText}>
                  {t('MÓN ĐẶC BIỆT', 'CHEF’S SPECIAL')}
                </Text>
              </View>
            </View>

            {/* Special content */}

            <View style={styles.specialContent}>
              <Text style={styles.specialEyebrow}>
                {t(
                  'ĐỀ XUẤT TỪ ĐẦU BẾP',
                  'CHEF RECOMMENDATION',
                )}
              </Text>

              <Text
                style={[
                  styles.specialTitle,
                  {
                    fontSize: isSmallMobile ? 25 : 30,
                    lineHeight: isSmallMobile ? 35 : 41,
                  },
                ]}
              >
                {t(
                  'Bánh Pie Ossetia với thịt',
                  'Ossetian Pie With Meat',
                )}
              </Text>

              <Text style={styles.specialDescription}>
                {t(
                  'Bánh Pie Ossetia là món ăn ngon lành, được làm từ thịt bò thượng hạng gói trong bột bánh thơm phức, tạo nên hương vị khó cưỡng.',
                  'Ossetian pies are delicious, crafted with traditionally seasoned beef wrapped in fragrant baked dough, creating a wonderful flavor.',
                )}
              </Text>

              <Text style={styles.specialDescription}>
                {t(
                  'Nhân bánh tươi với những gia vị được chọn lọc chắc chắn sẽ mang đến cho bạn một bữa ăn tuyệt vời.',
                  'Fresh pastries filled with carefully selected spices are guaranteed to make your meal special.',
                )}
              </Text>

              <View style={styles.priceTag}>
                <UtensilsCrossed
                  size={16}
                  color={COLORS.primaryDark}
                />

                <Text style={styles.priceText}>
                  $18.50 / Large Size Pie
                </Text>
              </View>
            </View>
          </View>
        </View>
      </View>

      {/* FOOTER */}

      <ClientFooter navigation={navigation} />
    </ScrollView>
  )
}

// ======================================================
// STYLES
// ======================================================

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    width: '100%',
    backgroundColor: COLORS.white,
  },

  scrollContent: {
    flexGrow: 1,
    width: '100%',
  },

  // --------------------------------------------------
  // HERO
  // --------------------------------------------------

  hero: {
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 22,
    paddingVertical: 75,
    backgroundColor: COLORS.dark,
    overflow: 'hidden',
  },

  heroImage: {
    width: '100%',
    height: '100%',
  },

  heroOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: COLORS.overlay,
  },

  heroContent: {
    width: '100%',
    maxWidth: 850,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 22,
  },

  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: 'rgba(252, 211, 77, 0.55)',
    backgroundColor: 'rgba(28, 25, 23, 0.45)',
  },

  heroEyebrow: {
    color: COLORS.primaryLight,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 2,
  },

  heroTitle: {
    width: '100%',
    color: COLORS.white,
    fontWeight: '800',
    textAlign: 'center',
    flexShrink: 1,
    includeFontPadding: false,
  },

  heroDivider: {
    width: 62,
    height: 4,
    borderRadius: 5,
    backgroundColor: COLORS.primary,
  },

  heroDescription: {
    width: '100%',
    maxWidth: 660,
    color: '#E7E5E4',
    fontSize: 14,
    lineHeight: 25,
    textAlign: 'center',
    flexShrink: 1,
  },

  heroBottomDecoration: {
    position: 'absolute',
    bottom: 22,
    alignSelf: 'center',
  },

  heroBottomText: {
    color: 'rgba(255,255,255,0.55)',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 3,
  },

  // --------------------------------------------------
  // SHARED SECTION LABEL
  // --------------------------------------------------

  sectionLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  sectionLabelLine: {
    width: 30,
    height: 3,
    borderRadius: 5,
    backgroundColor: COLORS.primary,
  },

  sectionLabelText: {
    color: COLORS.primaryDark,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.6,
  },

  // --------------------------------------------------
  // ABOUT
  // --------------------------------------------------

  aboutSection: {
    width: '100%',
    paddingVertical: 75,
    backgroundColor: COLORS.backgroundAlt,
    overflow: 'hidden',
  },

  aboutLayout: {
    width: '100%',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 42,
  },

  aboutLayoutDesktop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 58,
  },

  aboutImageColumn: {
    width: '100%',
    maxWidth: 600,
    position: 'relative',
    paddingBottom: 18,
    paddingRight: 14,
  },

  aboutImageColumnDesktop: {
    flex: 0.95,
    maxWidth: undefined,
  },

  aboutImageFrame: {
    width: '100%',
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: COLORS.border,
  },

  aboutImage: {
    width: '100%',
  },

  aboutImageCaption: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    minWidth: 175,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 15,
    backgroundColor: COLORS.dark,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
  },

  aboutImageCaptionNumber: {
    color: COLORS.primaryLight,
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 2,
  },

  aboutImageCaptionText: {
    color: '#E7E5E4',
    fontSize: 10,
    marginTop: 4,
  },

  aboutContent: {
    width: '100%',
    minWidth: 0,
    alignItems: 'flex-start',
    gap: 19,
  },

  aboutContentDesktop: {
    flex: 1.05,
  },

  aboutEyebrow: {
    color: COLORS.primaryDark,
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.4,
  },

  aboutTitle: {
    width: '100%',
    color: COLORS.dark,
    fontWeight: '900',
    flexShrink: 1,
    includeFontPadding: false,
  },

  aboutDescription: {
    width: '100%',
    color: COLORS.muted,
    fontSize: 14,
    lineHeight: 26,
    flexShrink: 1,
  },

  featureGrid: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: 12,
    rowGap: 18,
    paddingTop: 5,
  },

  featureItem: {
    width: '47%',
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexShrink: 1,
  },

  featureIcon: {
    width: 39,
    height: 39,
    borderRadius: 13,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },

  featureText: {
    flex: 1,
    minWidth: 0,
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 19,
    flexShrink: 1,
  },

  primaryButton: {
    marginTop: 8,
    minHeight: 50,
    paddingHorizontal: 25,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 15,
    shadowColor: COLORS.primaryDark,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 3,
  },

  primaryButtonText: {
    color: COLORS.dark,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.1,
  },

  buttonPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.98 }],
  },

  // --------------------------------------------------
  // STORY
  // --------------------------------------------------

  storySection: {
    width: '100%',
    paddingVertical: 78,
    backgroundColor: COLORS.white,
    overflow: 'hidden',
  },

  storyLayout: {
    width: '100%',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 42,
  },

  storyLayoutDesktop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 60,
  },

  storyImages: {
    width: '100%',
    maxWidth: 600,
    minWidth: 0,
    flexDirection: 'row',
    gap: 13,
    position: 'relative',
    paddingBottom: 12,
  },

  storyImagesDesktop: {
    flex: 1,
    maxWidth: undefined,
  },

  storyImageColumn: {
    flex: 1,
    minWidth: 0,
    gap: 13,
  },

  storySmallImage: {
    width: '100%',
    height: 175,
    borderRadius: 22,
    backgroundColor: COLORS.border,
  },

  storyLargeImageColumn: {
    flex: 1,
    minWidth: 0,
  },

  storyLargeImage: {
    width: '100%',
    height: 363,
    borderRadius: 22,
    backgroundColor: COLORS.border,
  },

  storyImageStamp: {
    position: 'absolute',
    right: -5,
    bottom: 0,
    width: 105,
    height: 105,
    borderRadius: 55,
    borderWidth: 5,
    borderColor: COLORS.white,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },

  storyImageStampTop: {
    color: COLORS.dark,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 2,
  },

  storyImageStampMain: {
    color: COLORS.dark,
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: 1,
  },

  storyImageStampBottom: {
    color: COLORS.dark,
    fontSize: 7,
    fontWeight: '800',
    letterSpacing: 1.5,
  },

  storyContent: {
    width: '100%',
    minWidth: 0,
    alignItems: 'flex-start',
    gap: 19,
  },

  storyContentDesktop: {
    flex: 1,
  },

  storyEyebrow: {
    color: COLORS.primaryDark,
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 1,
    borderBottomWidth: 2,
    borderBottomColor: COLORS.primary,
    paddingBottom: 6,
  },

  storyTitle: {
    width: '100%',
    color: COLORS.dark,
    fontWeight: '900',
    flexShrink: 1,
    includeFontPadding: false,
  },

  storySubtitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '800',
    lineHeight: 24,
  },

  storyDescription: {
    width: '100%',
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 25,
    flexShrink: 1,
  },

  storyButton: {
    marginTop: 8,
    minHeight: 48,
    paddingHorizontal: 26,
    paddingVertical: 14,
    borderRadius: 30,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 15,
  },

  storyButtonText: {
    color: COLORS.dark,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.3,
  },

  // --------------------------------------------------
  // TRENDING
  // --------------------------------------------------

  trendingSection: {
    width: '100%',
    paddingVertical: 78,
    backgroundColor: COLORS.backgroundAlt,
    overflow: 'hidden',
  },

  trendingLayout: {
    width: '100%',
    flexDirection: 'column',
    gap: 35,
  },

  trendingLayoutDesktop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 38,
  },

  trendingHeader: {
    width: '100%',
    minWidth: 0,
    gap: 19,
  },

  trendingHeaderDesktop: {
    flex: 0.8,
  },

  trendingTitle: {
    width: '100%',
    maxWidth: 560,
    color: COLORS.dark,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    flexShrink: 1,
    includeFontPadding: false,
  },

  trendingDescription: {
    width: '100%',
    maxWidth: 520,
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 24,
    flexShrink: 1,
  },

  sliderControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    paddingTop: 5,
  },

  sliderButton: {
    width: 46,
    height: 46,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },

  sliderButtonPressed: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },

  sliderCounter: {
    marginLeft: 5,
    color: COLORS.muted,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },

  trendingCards: {
    width: '100%',
    minWidth: 0,
    flexDirection: 'column',
    gap: 17,
  },

  trendingCardsDesktop: {
    flex: 1.5,
    flexDirection: 'row',
  },

  trendingCard: {
    width: '100%',
    height: 340,
    minWidth: 0,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: COLORS.dark,
    position: 'relative',
  },

  trendingCardDesktop: {
    flex: 1,
    height: 390,
  },

  trendingCardImage: {
    ...StyleSheet.absoluteFill,
    width: '100%',
    height: '100%',
  },

  trendingCardOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(24, 19, 14, 0.48)',
  },

  trendingTagWrapper: {
    position: 'absolute',
    top: 19,
    left: 18,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.94)',
  },

  trendingTag: {
    color: COLORS.dark,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.2,
  },

  trendingCardBottom: {
    position: 'absolute',
    left: 20,
    right: 20,
    bottom: 23,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  trendingCardAccent: {
    width: 4,
    height: 40,
    borderRadius: 4,
    backgroundColor: COLORS.primary,
  },

  trendingCardTitle: {
    flex: 1,
    color: COLORS.white,
    fontSize: 13,
    lineHeight: 21,
    fontWeight: '900',
    letterSpacing: 0.6,
    flexShrink: 1,
  },

  // --------------------------------------------------
  // SPECIAL DISH
  // --------------------------------------------------

  specialSection: {
    width: '100%',
    paddingVertical: 80,
    paddingHorizontal: 20,
    backgroundColor: COLORS.white,
    overflow: 'hidden',
  },

  specialContainer: {
    width: '100%',
    maxWidth: 1050,
    alignSelf: 'center',
  },

  specialCard: {
    width: '100%',
    minWidth: 0,
    backgroundColor: COLORS.white,
    overflow: 'hidden',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'column',
    shadowColor: COLORS.dark,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 4,
  },

  specialCardDesktop: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },

  specialImageWrapper: {
    width: '100%',
    height: 270,
    minWidth: 0,
    position: 'relative',
    backgroundColor: COLORS.border,
  },

  specialImageWrapperDesktop: {
    flex: 1.05,
    height: 410,
  },

  specialImage: {
    width: '100%',
    height: '100%',
  },

  specialImageBadge: {
    position: 'absolute',
    left: 18,
    bottom: 18,
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 30,
    backgroundColor: COLORS.primary,
  },

  specialImageBadgeText: {
    color: COLORS.dark,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.3,
  },

  specialContent: {
    width: '100%',
    minWidth: 0,
    padding: 30,
    gap: 17,
    justifyContent: 'center',
    flexShrink: 1,
  },

  specialEyebrow: {
    color: COLORS.primaryDark,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.3,
  },

  specialTitle: {
    width: '100%',
    color: COLORS.dark,
    fontWeight: '900',
    flexShrink: 1,
    includeFontPadding: false,
  },

  specialDescription: {
    width: '100%',
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 24,
    flexShrink: 1,
  },

  priceTag: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 3,
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FDE68A',
    backgroundColor: COLORS.background,
    flexWrap: 'wrap',
  },

  priceText: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '900',
    flexShrink: 1,
  },
})
