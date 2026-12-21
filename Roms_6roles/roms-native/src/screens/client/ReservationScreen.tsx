
import React, { useMemo, useState } from 'react'
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native'
import { useNavigation, useRoute } from '@react-navigation/native'
import { useQuery } from '@tanstack/react-query'
import {
  Users,
  Calendar as CalendarIcon,
  Clock,
  Plus,
  Minus,
  ArrowRight,
  UtensilsCrossed,
  AlertCircle,
  ShoppingBag,
  Trash2,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Sparkles,
  X,
} from 'lucide-react-native'

import { useCartStore } from '@/stores/cartStore'
import { useAuth } from '@/hooks/useAuth'
import { useClientLocale } from '@/contexts/ClientLocaleContext'
import { ROUTES } from '@/constants/routes'
import ClientFooter from '@/components/client/ClientFooter'
import { reservationService } from '@/services/modules/reservationService'
import { formatCustomerUSD, parseValidPrice } from '@/utils/formatCustomerUSD'
import {
  DEFAULT_OPERATING_HOURS,
  getDefaultReservationTime,
  getEffectiveTimeBounds,
  minutesToTime,
  validateReservationTimeInput,
} from '@/utils/reservationTime'

interface ReservationDraft {
  partySize?: number
  selectedDate?: number
  selectedMonth?: number
  selectedYear?: number
  selectedTime?: string
  fullName?: string
  phone?: string
  preferredFloor?: number | null
  seatingPreferences?: string[]
  note?: string
}

interface ReservationRouteParams {
  reservationDraft?: ReservationDraft
}

const clamp = (value: number, min: number, max: number) => {
  return Math.min(Math.max(value, min), max)
}

const WEEK_DAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA']

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

export default function ReservationScreen() {
  const navigation = useNavigation<any>()
  const route = useRoute<any>()
  const { t } = useClientLocale()
  const { user } = useAuth()

  // Responsive layout
  const { width: screenWidth } = useWindowDimensions()
  const isDesktop = screenWidth >= 1024
  const isWideDesktop = screenWidth >= 1440

  const params = (route.params ?? {}) as ReservationRouteParams
  const savedState = params.reservationDraft ?? {}

  // Cart store
  const items = useCartStore((state) => state.items)
  const updateQuantity = useCartStore((state) => state.updateQuantity)
  const removeItem = useCartStore((state) => state.removeItem)

  // Current date
  const today = new Date()
  const currentYear = today.getFullYear()
  const currentMonth = today.getMonth()
  const currentDate = today.getDate()

  // Calendar state
  const [viewYear, setViewYear] = useState(
    savedState.selectedYear ?? currentYear,
  )

  const [viewMonth, setViewMonth] = useState(
    savedState.selectedMonth
      ? savedState.selectedMonth - 1
      : currentMonth,
  )

  const [selectedDate, setSelectedDate] = useState(
    savedState.selectedDate ?? currentDate,
  )

  const daysInMonth = useMemo(
    () => new Date(viewYear, viewMonth + 1, 0).getDate(),
    [viewYear, viewMonth],
  )

  const startDayOfWeek = useMemo(
    () => new Date(viewYear, viewMonth, 1).getDay(),
    [viewYear, viewMonth],
  )

  const monthYearLabel = `${MONTHS[viewMonth]} ${viewYear}`

  const isCurrentMonth =
    viewYear === currentYear && viewMonth === currentMonth

  const isPastMonth =
    viewYear < currentYear ||
    (viewYear === currentYear && viewMonth < currentMonth)

  const { data: operatingHoursConfig } = useQuery({
    queryKey: ['reservations', 'operating-hours'],
    queryFn: reservationService.getOperatingHours,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  })

  const operatingHours = useMemo(
    () => ({
      openMinutes: operatingHoursConfig?.openMinutes ?? DEFAULT_OPERATING_HOURS.openMinutes,
      closeMinutes: operatingHoursConfig?.closeMinutes ?? DEFAULT_OPERATING_HOURS.closeMinutes,
      stepMinutes: operatingHoursConfig?.stepMinutes ?? DEFAULT_OPERATING_HOURS.stepMinutes,
    }),
    [operatingHoursConfig],
  )

  const selectedDayObj = useMemo(
    () => ({ year: viewYear, monthIndex: viewMonth, day: selectedDate }),
    [viewYear, viewMonth, selectedDate],
  )

  const timeBounds = useMemo(() => {
    const bounds = getEffectiveTimeBounds(selectedDayObj, new Date(), operatingHours)
    return {
      min: bounds.minMinutes,
      max: bounds.maxMinutes,
      isToday: bounds.isToday,
      hasSlots: bounds.hasSlots,
      openTime: minutesToTime(operatingHours.openMinutes),
      closeTime: minutesToTime(operatingHours.closeMinutes),
      label: bounds.hasSlots
        ? `${minutesToTime(operatingHours.openMinutes)} – ${minutesToTime(operatingHours.closeMinutes)}`
        : t('Đã hết giờ nhận đặt bàn hôm nay (08:00 – 22:00)', 'No more slots available today (08:00 – 22:00)'),
    }
  }, [selectedDayObj, operatingHours, t])

  // Reservation form state
  const [partySize, setPartySize] = useState(
    savedState.partySize ?? 2,
  )

  const [customTime, setCustomTime] = useState(() =>
    getDefaultReservationTime(
      {
        year: savedState.selectedYear ?? currentYear,
        monthIndex: savedState.selectedMonth ? savedState.selectedMonth - 1 : currentMonth,
        day: savedState.selectedDate ?? currentDate,
      },
      savedState.selectedTime,
      new Date(),
      DEFAULT_OPERATING_HOURS,
    ),
  )

  const timeValidation = useMemo(
    () => validateReservationTimeInput(customTime, selectedDayObj, new Date(), operatingHours),
    [customTime, selectedDayObj, operatingHours],
  )

  const timeErrorMessage = useMemo(() => {
    if (timeValidation.isValid) return ''
    const hoursRange = `${minutesToTime(operatingHours.openMinutes)} – ${minutesToTime(operatingHours.closeMinutes)}`
    switch (timeValidation.code) {
      case 'NO_SLOTS_TODAY':
        return t(
          `Đã qua khung giờ mở cửa hôm nay (${hoursRange}). Vui lòng chọn ngày khác.`,
          `No remaining slots today (${hoursRange}). Please choose another date.`,
        )
      case 'INVALID_FORMAT':
        return t(
          'Vui lòng nhập giờ theo định dạng HH:mm (ví dụ: 18:30).',
          'Enter time in HH:mm format (e.g. 18:30).',
        )
      case 'OUTSIDE_HOURS':
        return t(
          `Giờ "${customTime.trim()}" nằm ngoài giờ mở cửa (${hoursRange}). Vui lòng chọn lại.`,
          `Time "${customTime.trim()}" is outside operating hours (${hoursRange}).`,
        )
      case 'INVALID_STEP':
        return t(
          `Giờ đặt bàn phải theo bước ${operatingHours.stepMinutes} phút (ví dụ: 08:00, 08:15, 08:30).`,
          `Reservation time must be in ${operatingHours.stepMinutes}-minute intervals (e.g. 08:00, 08:15, 08:30).`,
        )
      case 'PAST_TIME':
        return t(
          `Không thể chọn giờ đã qua trong ngày hôm nay. Chọn từ ${minutesToTime(timeValidation.minMinutes)} đến ${minutesToTime(timeValidation.maxMinutes)}.`,
          `Past times are unavailable today. Choose between ${minutesToTime(timeValidation.minMinutes)} and ${minutesToTime(timeValidation.maxMinutes)}.`,
        )
      default:
        return ''
    }
  }, [timeValidation, customTime, operatingHours, t])

  const selectedTime = timeValidation.normalizedTime ?? ''
  const timeMinutes = timeValidation.minutes

  const [fullName, setFullName] = useState<string | null>(savedState.fullName ?? null)
  const [phone, setPhone] = useState<string | null>(savedState.phone ?? null)
  const resolvedFullName = fullName ?? (user as any)?.fullName ?? user?.name ?? ''
  const resolvedPhone = phone ?? user?.phone ?? ''

  const [note, setNote] = useState(savedState.note ?? '')

  const [preferredFloor, setPreferredFloor] = useState<number | null>(
    savedState.preferredFloor ?? null,
  )

  const [seatingPreferences, setSeatingPreferences] = useState<string[]>(
    savedState.seatingPreferences ?? [],
  )

  const preOrderTotal = useMemo(() => {
    return items.reduce(
      (sum, item) =>
        sum + (parseValidPrice(item.menuItem.price) ?? 0) * item.quantity,
      0,
    )
  }, [items])

  // Calendar navigation
  const changeMonth = (direction: -1 | 1) => {
    const nextDate = new Date(viewYear, viewMonth + direction, 1)

    const nextYear = nextDate.getFullYear()
    const nextMonth = nextDate.getMonth()

    if (
      nextYear < currentYear ||
      (nextYear === currentYear && nextMonth < currentMonth)
    ) {
      return
    }

    setViewYear(nextYear)
    setViewMonth(nextMonth)

    const nextDaysInMonth = new Date(
      nextYear,
      nextMonth + 1,
      0,
    ).getDate()

    setSelectedDate((previous) =>
      clamp(previous, 1, nextDaysInMonth),
    )
  }

  const handleSelectDate = (day: number) => {
    if (isCurrentMonth && day < currentDate) return

    setSelectedDate(day)
  }

  // Time controls
  const changeTime = (delta: number) => {
    if (!timeBounds.hasSlots) return
    const step = operatingHours.stepMinutes
    const baseMinutes =
      timeMinutes !== null
        ? timeMinutes
        : delta > 0
          ? timeBounds.min - step
          : timeBounds.max + step
    const nextTime = clamp(baseMinutes + delta, timeBounds.min, timeBounds.max)
    const snapped = Math.round(nextTime / step) * step
    const clampedSnapped = clamp(snapped, timeBounds.min, timeBounds.max)
    setCustomTime(minutesToTime(clampedSnapped))
  }

  const handleCustomTimeChange = (value: string) => {
    setCustomTime(value)
  }

  // Seating preferences
  const togglePreference = (pref: string) => {
    setSeatingPreferences((previous) =>
      previous.includes(pref)
        ? previous.filter((item) => item !== pref)
        : [...previous, pref],
    )
  }

  // Cart controls
  const handleQuantityChange = (
    menuItemId: string,
    currentQuantity: number,
    delta: number,
  ) => {
    const nextQuantity = currentQuantity + delta

    if (nextQuantity <= 0) {
      removeItem(menuItemId)
      return
    }

    updateQuantity(menuItemId, nextQuantity)
  }

  // Save booking draft in navigation params when login is required.
  const createReservationDraft = () => ({
    partySize,
    selectedDate,
    selectedMonth: viewMonth + 1,
    selectedYear: viewYear,
    selectedTime,
    fullName: resolvedFullName.trim(),
    phone: resolvedPhone.trim(),
    preferredFloor,
    seatingPreferences,
    note: note.trim(),
    preOrderTotal,
    items,
  })

  const handleOpenPreOrderMenu = () => {
    navigation.navigate(ROUTES.CLIENT.MENU, {
      reservationDraft: createReservationDraft(),
    })
  }

  const handleLogin = () => {
    const reservationDraft = createReservationDraft()

    navigation.navigate(ROUTES.AUTH.LOGIN, {
      redirectTo: ROUTES.RESERVATION,
      reservationDraft,
      message: t(
        'Vui lòng đăng nhập tài khoản để tiếp tục đặt bàn.',
        'Please log in to your account to proceed with table reservation.',
      ),
    })
  }

  const handleSubmit = () => {
    if (!resolvedFullName.trim()) {
      Alert.alert(
        t('Thiếu thông tin', 'Missing information'),
        t('Vui lòng nhập họ và tên.', 'Please enter your full name.'),
      )
      return
    }

    if (!resolvedPhone.trim()) {
      Alert.alert(
        t('Thiếu thông tin', 'Missing information'),
        t('Vui lòng nhập số điện thoại.', 'Please enter your phone number.'),
      )
      return
    }

    if (!/^[0-9+()\-\s]{8,15}$/.test(resolvedPhone.trim())) {
      Alert.alert(
        t('Số điện thoại không hợp lệ', 'Invalid phone number'),
        t(
          'Vui lòng kiểm tra lại số điện thoại.',
          'Please check your phone number.',
        ),
      )
      return
    }

    const currentValidation = validateReservationTimeInput(
      customTime,
      selectedDayObj,
      new Date(),
      operatingHours,
    )
    if (!currentValidation.isValid || !currentValidation.normalizedTime) {
      Alert.alert(
        t('Giờ đặt bàn không hợp lệ', 'Invalid reservation time'),
        timeErrorMessage ||
          t(
            `Vui lòng chọn giờ từ ${timeBounds.openTime} đến ${timeBounds.closeTime}.`,
            `Please select a time between ${timeBounds.openTime} and ${timeBounds.closeTime}.`,
          ),
      )
      return
    }

    const reservationData = createReservationDraft()

    if (!user) {
      navigation.navigate(ROUTES.AUTH.LOGIN, {
        redirectTo: 'Deposit',
        reservationDraft: reservationData,
        message: t(
          'Vui lòng đăng nhập tài khoản để tiếp tục đặt bàn.',
          'Please log in to your account to proceed with table reservation.',
        ),
      })
      return
    }

    navigation.navigate('Deposit', reservationData)
  }

  const areas = [
    {
      floor: null,
      title: t('Tùy nhà hàng xếp', 'Any Floor'),
      description: t(
        'Bàn trống đẹp nhất bất kỳ tầng nào',
        'Best available table anywhere',
      ),
    },
    {
      floor: 1,
      title: t('Tầng 1 - Sảnh chính', 'Floor 1 - Main Hall'),
      description: t(
        'Ấm cúng, không khí sôi nổi',
        'Cozy, vibrant atmosphere',
      ),
    },
    {
      floor: 2,
      title: t('Tầng 2 - Lầu thoáng', 'Floor 2 - Balcony'),
      description: t(
        'View đường phố, thoáng đãng',
        'Street view, breezy and open',
      ),
    },
    {
      floor: 3,
      title: t('Tầng 3 - VIP Rooftop', 'Floor 3 - VIP Rooftop'),
      description: t(
        'Riêng tư, cao cấp',
        'Private, premium experience',
      ),
    },
  ]

  const preferenceOptions = [
    { id: 'near_window', label: t('🪟 Gần cửa sổ', '🪟 Window View') },
    { id: 'high_chair', label: t('👶 Ghế trẻ em', '👶 Baby High Chair') },
    { id: 'celebration', label: t('🎂 Tiệc / Sinh nhật', '🎂 Celebration / Birthday') },
    { id: 'quiet', label: t('🤫 Góc yên tĩnh', '🤫 Quiet Corner') },
    { id: 'outdoor', label: t('🌿 Gần cây xanh', '🌿 Near Plants / Nature') },
  ]

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          isDesktop && styles.scrollContentDesktop,
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View
          style={[
            styles.header,
            isDesktop && styles.headerDesktop,
          ]}
        >
          <View
            style={[
              styles.headerText,
              isDesktop && styles.headerTextDesktop,
            ]}
          >
            <Text style={styles.stepLabel}>
              {t('BƯỚC 1 / 3', 'STEP 1 OF 3')}
            </Text>

            <Text
              style={[
                styles.pageTitle,
                isDesktop && styles.pageTitleDesktop,
              ]}
            >
              {t('Đặt bàn & Gọi trước', 'Reserve & Pre-Order')}
            </Text>

            <Text
              style={[
                styles.pageDescription,
                isDesktop && styles.pageDescriptionDesktop,
              ]}
            >
              {t(
                'Chọn bàn và đặt trước món ăn cho hành trình ẩm thực của bạn. Yêu cầu đặt cọc 30% cho đơn hàng từ $50 trở lên.',
                'Secure your table and pre-order your culinary journey. A 30% deposit is required for pre-orders of $50 or more.',
              )}
            </Text>
          </View>

          <View
            style={[
              styles.stepIndicator,
              isDesktop && styles.stepIndicatorDesktop,
            ]}
          >
            <View style={styles.stepActive}>
              <CalendarIcon size={18} color="#FBBF24" />
            </View>

            <View style={styles.stepLine} />

            <View style={styles.stepInactive}>
              <UtensilsCrossed size={17} color="#78716C" />
            </View>

            <View style={styles.stepLine} />

            <View style={styles.stepInactive}>
              <Text style={styles.dollarSign}>$</Text>
            </View>
          </View>
        </View>

        {/* Login notice */}
        {!user && (
          <View
            style={[
              styles.loginNotice,
              isDesktop && styles.loginNoticeDesktop,
            ]}
          >
            <View
              style={[
                styles.noticeContent,
                isDesktop && styles.noticeContentDesktop,
              ]}
            >
              <AlertCircle size={21} color="#D97706" />

              <Text style={styles.noticeText}>
                {t(
                  'Chỉ khách hàng đã đăng nhập mới có thể xác nhận đặt bàn. Bạn có thể chọn thông tin trước rồi đăng nhập.',
                  'Only logged-in customers can confirm reservations. You can prepare your booking details first and log in afterward.',
                )}
              </Text>
            </View>

            <Pressable
              onPress={handleLogin}
              style={({ pressed }) => [
                styles.loginButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.loginButtonText}>
                {t('Đăng nhập ngay', 'Log in Now')}
              </Text>
            </Pressable>
          </View>
        )}

        <View
          style={[
            styles.mainLayout,
            isDesktop && styles.mainLayoutDesktop,
          ]}
        >
          {/* LEFT: RESERVATION INFORMATION */}
          <View
            style={[
              styles.leftColumn,
              isDesktop && styles.leftColumnDesktop,
            ]}
          >
            {/* Party size */}
            <View style={styles.card}>
              <View style={styles.sectionHeading}>
                <Users size={19} color="#F97316" />
                <Text style={styles.sectionTitle}>
                  {t('Số người', 'Party Size')}
                </Text>
              </View>

              <View style={styles.partyControl}>
                <Pressable
                  onPress={() =>
                    setPartySize((previous) => Math.max(1, previous - 1))
                  }
                  style={styles.counterButton}
                >
                  <Minus size={19} color="#44403C" />
                </Pressable>

                <View style={styles.partyValue}>
                  <Text style={styles.partyNumber}>{partySize}</Text>
                  <Text style={styles.partyCaption}>
                    {t('KHÁCH', 'GUESTS')}
                  </Text>
                </View>

                <Pressable
                  onPress={() => setPartySize((previous) => previous + 1)}
                  style={styles.counterButton}
                >
                  <Plus size={19} color="#44403C" />
                </Pressable>
              </View>
            </View>

            {/* Date selection */}
            <View style={styles.card}>
              <View style={styles.calendarHeader}>
                <View style={styles.sectionHeading}>
                  <CalendarIcon size={19} color="#F97316" />
                  <Text style={styles.sectionTitle}>
                    {t('Ngày', 'Date')}
                  </Text>
                </View>

                <View style={styles.monthNavigation}>
                  <Pressable
                    onPress={() => changeMonth(-1)}
                    disabled={isPastMonth || isCurrentMonth}
                    style={styles.monthArrow}
                  >
                    <ChevronLeft
                      size={17}
                      color={
                        isPastMonth || isCurrentMonth
                          ? '#D6D3D1'
                          : '#57534E'
                      }
                    />
                  </Pressable>

                  <Text style={styles.monthLabel}>
                    {monthYearLabel}
                  </Text>

                  <Pressable
                    onPress={() => changeMonth(1)}
                    style={styles.monthArrow}
                  >
                    <ChevronRight size={17} color="#57534E" />
                  </Pressable>
                </View>
              </View>

              <View style={styles.calendarGrid}>
                {WEEK_DAYS.map((day) => (
                  <View key={day} style={styles.calendarCell}>
                    <Text style={styles.weekDay}>{day}</Text>
                  </View>
                ))}

                {Array.from({ length: startDayOfWeek }).map((_, index) => (
                  <View
                    key={`empty-${index}`}
                    style={styles.calendarCell}
                  />
                ))}

                {Array.from({ length: daysInMonth }).map((_, index) => {
                  const day = index + 1
                  const isPast = isCurrentMonth && day < currentDate
                  const isSelected = selectedDate === day

                  return (
                    <View key={day} style={styles.calendarCell}>
                      <Pressable
                        disabled={isPast}
                        onPress={() => handleSelectDate(day)}
                        style={[
                          styles.dateButton,
                          isSelected && styles.dateButtonSelected,
                          isPast && styles.dateButtonDisabled,
                        ]}
                      >
                        <Text
                          style={[
                            styles.dateText,
                            isSelected && styles.dateTextSelected,
                            isPast && styles.dateTextDisabled,
                          ]}
                        >
                          {day}
                        </Text>
                      </Pressable>
                    </View>
                  )
                })}
              </View>
            </View>

            {/* Time selection */}
            <View style={styles.card}>
              <View style={styles.calendarHeader}>
                <View style={styles.sectionHeading}>
                  <Clock size={19} color="#F97316" />
                  <Text style={styles.sectionTitle}>
                    {t('Giờ', 'Time')}
                  </Text>
                </View>

                <View style={styles.hoursBadge}>
                  <Text style={styles.hoursBadgeText}>
                    {(() => {
                      const d = new Date(viewYear, viewMonth, selectedDate).getDay()
                      const isWeekend = d === 0 || d === 6
                      return isWeekend ? t('Giờ cuối tuần', 'Weekend Hours') : t('Giờ ngày thường', 'Weekday Hours')
                    })()}
                  </Text>
                </View>
              </View>

              <View style={styles.operatingHours}>
                <AlertCircle size={15} color="#F59E0B" />

                <Text style={styles.operatingHoursText}>
                  {t('Giờ mở cửa cho ngày đã chọn:', 'Operating hours for selected date:')}{' '}
                  <Text style={styles.operatingHoursStrong}>
                    08:00 AM - 10:00 PM ({new Date(viewYear, viewMonth, selectedDate).getDay() === 0 || new Date(viewYear, viewMonth, selectedDate).getDay() === 6 ? t('Cuối tuần', 'Weekend') : t('Ngày thường', 'Weekday')})
                  </Text>
                </Text>
              </View>

              <View style={styles.timePanel}>
                <View style={styles.timeTopRow}>
                  <View>
                    <Text style={styles.inputCaption}>
                      {t('GIỜ ĐÃ CHỌN', 'SELECTED TIME')}
                    </Text>
                    <Text
                      style={[
                        styles.selectedTime,
                        !timeValidation.isValid && styles.selectedTimeInvalid,
                      ]}
                    >
                      {timeValidation.isValid ? selectedTime : '--:--'}
                    </Text>
                  </View>

                  <View style={styles.customTimeContainer}>
                    <Text style={styles.inputCaption}>
                      {t('NHẬP THỦ CÔNG', 'CUSTOM INPUT')}
                    </Text>

                    <View style={styles.customInputPill}>
                      <TextInput
                        value={customTime}
                        onChangeText={handleCustomTimeChange}
                        placeholder="12:00"
                        keyboardType="numbers-and-punctuation"
                        maxLength={5}
                        style={[
                          styles.timeInputInline,
                          !timeValidation.isValid && { color: '#B91C1C' },
                        ]}
                        placeholderTextColor="#A8A29E"
                      />
                      <Text style={styles.ampmText}>
                        {Number((selectedTime || '12:00').split(':')[0]) >= 12 ? 'PM' : 'AM'}
                      </Text>
                      <Clock size={15} color="#44403C" />
                    </View>
                  </View>
                </View>

                {timeErrorMessage !== '' && (
                  <View style={styles.timeErrorBox}>
                    <AlertCircle size={14} color="#DC2626" />
                    <Text style={styles.timeErrorText}>{timeErrorMessage}</Text>
                  </View>
                )}

                <View style={styles.sliderWrap}>
                  {Platform.OS === 'web' ? (
                    <input
                      type="range"
                      min={operatingHours.openMinutes}
                      max={operatingHours.closeMinutes}
                      step={operatingHours.stepMinutes}
                      value={timeMinutes ?? 720}
                      onChange={(e: any) => {
                        const mins = Number(e.target.value)
                        const formatted = minutesToTime(mins)
                        setCustomTime(formatted)
                      }}
                      style={{
                        width: '100%',
                        accentColor: '#F97316',
                        cursor: 'pointer',
                        height: 6,
                      }}
                    />
                  ) : (
                    <View style={styles.sliderTrack}>
                      <View
                        style={[
                          styles.sliderThumb,
                          {
                            left: `${Math.max(
                              0,
                              Math.min(
                                96,
                                (((timeMinutes ?? 720) - operatingHours.openMinutes) /
                                  Math.max(1, operatingHours.closeMinutes - operatingHours.openMinutes)) *
                                  100,
                              ),
                            )}%` as any,
                          },
                        ]}
                      />
                    </View>
                  )}
                  <View style={styles.sliderLabelsRow}>
                    <Text style={styles.sliderLabel}>08:00</Text>
                    <Text style={styles.sliderLabel}>15:00</Text>
                    <Text style={styles.sliderLabel}>22:00</Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Preferred floor */}
            <View style={styles.card}>
              <View style={styles.areaHeading}>
                <View style={styles.sectionHeading}>
                  <MapPin size={19} color="#F97316" />
                  <Text style={styles.sectionTitle}>
                    {t('Khu vực mong muốn', 'Preferred Dining Area')}
                  </Text>
                </View>

                <View style={styles.optionalBadge}>
                  <Text style={styles.optionalText}>
                    {t('Tùy chọn', 'Optional')}
                  </Text>
                </View>
              </View>

              <Text style={styles.areaDescription}>
                {preferredFloor === null
                  ? t(
                      'Bạn đang để nhà hàng tự động chọn bàn trống phù hợp.',
                      'Restaurant will automatically assign the best available table.',
                    )
                  : t(
                      'Nhà hàng sẽ ưu tiên xếp bàn thuộc khu vực bạn chọn.',
                      'We will prioritize assigning a table in your preferred area.',
                    )}
              </Text>

              {preferredFloor !== null && (
                <Pressable
                  onPress={() => setPreferredFloor(null)}
                  style={styles.clearFloorButton}
                >
                  <X size={14} color="#DC2626" />
                  <Text style={styles.clearFloorText}>
                    {t('Hủy chọn tầng', 'Clear Selection')}
                  </Text>
                </Pressable>
              )}

              <View style={styles.areaGrid}>
                {areas.map((area) => {
                  const selected = preferredFloor === area.floor

                  return (
                    <Pressable
                      key={String(area.floor)}
                      onPress={() =>
                        setPreferredFloor((previous) =>
                          previous === area.floor ? null : area.floor,
                        )
                      }
                      style={[
                        styles.areaCard,
                        selected && styles.areaCardSelected,
                      ]}
                    >
                      <View style={styles.areaCardHeader}>
                        <Text
                          style={[
                            styles.areaTitle,
                            selected && styles.areaTitleSelected,
                          ]}
                        >
                          {area.title}
                        </Text>

                        {selected && (
                          <View style={styles.areaSelectedDot} />
                        )}
                      </View>

                      <Text style={styles.areaCardDescription}>
                        {area.description}
                      </Text>
                    </Pressable>
                  )
                })}
              </View>

              {/* Seating preferences */}
              <View style={styles.preferenceSection}>
                <View style={styles.sectionHeading}>
                  <Sparkles size={16} color="#F59E0B" />
                  <Text style={styles.preferenceTitle}>
                    {t(
                      'Sở thích chỗ ngồi (có thể chọn nhiều)',
                      'Seating Preferences (Multiple Choices)',
                    )}
                  </Text>
                </View>

                <View style={styles.preferenceList}>
                  {preferenceOptions.map((option) => {
                    const selected = seatingPreferences.includes(option.label)

                    return (
                      <Pressable
                        key={option.id}
                        onPress={() => togglePreference(option.label)}
                        style={[
                          styles.preferenceChip,
                          selected && styles.preferenceChipSelected,
                        ]}
                      >
                        <Text
                          style={[
                            styles.preferenceChipText,
                            selected && styles.preferenceChipTextSelected,
                          ]}
                        >
                          {option.label}
                        </Text>
                      </Pressable>
                    )
                  })}
                </View>
              </View>
            </View>

            {/* Customer information */}
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>
                {t('Thông tin khách hàng', 'Customer Information')}
              </Text>

              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>
                  {t('Họ và tên', 'Full Name')}
                </Text>

                <TextInput
                  value={resolvedFullName}
                  onChangeText={setFullName}
                  placeholder={t('Nguyễn Văn A', 'Nguyen Van A')}
                  style={styles.textInput}
                  placeholderTextColor="#A8A29E"
                  autoCapitalize="words"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>
                  {t('Số điện thoại', 'Phone Number')}
                </Text>

                <TextInput
                  value={resolvedPhone}
                  onChangeText={setPhone}
                  placeholder="0901234567"
                  keyboardType="phone-pad"
                  style={styles.textInput}
                  placeholderTextColor="#A8A29E"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>
                  {t('Ghi chú', 'Reservation Notes')}
                </Text>

                <TextInput
                  value={note}
                  onChangeText={setNote}
                  placeholder={t(
                    'Yêu cầu bàn gần cửa sổ, ghế cho trẻ em...',
                    'Request a table near the window, child seat...',
                  )}
                  style={[styles.textInput, styles.noteInput]}
                  placeholderTextColor="#A8A29E"
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                />
              </View>
            </View>

            {/* Restaurant banner */}
            <View style={styles.banner}>
              <Image
                source={{
                  uri: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1000&q=80',
                }}
                style={styles.bannerImage}
                resizeMode="cover"
              />

              <View style={styles.bannerOverlay}>
                <Text style={styles.bannerText}>
                  Experience the art of seasonal gastronomy.
                </Text>
              </View>
            </View>
          </View>

          {/* RIGHT: PRE-ORDER CART */}
          <View
            style={[
              styles.cartCard,
              isDesktop && styles.cartCardDesktop,
              isWideDesktop && styles.cartCardWideDesktop,
            ]}
          >
            <View style={styles.cartHeader}>
              <View style={styles.cartHeadingText}>
                <View style={styles.sectionHeading}>
                  <UtensilsCrossed size={21} color="#F97316" />
                  <Text style={styles.cartTitle}>
                    {t('Món đặt trước', 'Pre-Ordered Dishes')}
                  </Text>
                </View>

                <Text style={styles.cartDescription}>
                  {t(
                    'Những món đã thêm vào giỏ hàng cho lần đặt bàn này.',
                    'Dishes added to your cart for this reservation.',
                  )}
                </Text>
              </View>

              {items.length > 0 && (
                <Pressable
                  onPress={handleOpenPreOrderMenu}
                  style={styles.addDishButton}
                >
                  <Text style={styles.addDishText}>
                    {t('+ Thêm món', '+ Add')}
                  </Text>
                </Pressable>
              )}
            </View>

            {/* Cart items */}
            {items.length > 0 ? (
              <View style={styles.cartItems}>
                {items.map(({ menuItem, quantity }) => (
                  <View key={menuItem.id} style={styles.cartItem}>
                    <Image
                      source={{
                        uri:
                          menuItem.imageUrl ||
                          'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=300',
                      }}
                      style={styles.cartItemImage}
                      resizeMode="cover"
                    />

                    <View style={styles.cartItemContent}>
                      <View style={styles.cartItemTop}>
                        <Text
                          style={styles.cartItemName}
                          numberOfLines={1}
                        >
                          {menuItem.name}
                        </Text>

                        <Text style={styles.cartItemTotal}>
                          {(() => {
                            const unitPrice = parseValidPrice(menuItem.price)
                            return unitPrice === null
                              ? t('Chưa có giá', 'Price unavailable')
                              : formatCustomerUSD(unitPrice * quantity)
                          })()}
                        </Text>
                      </View>

                      <Text
                        style={styles.cartItemDescription}
                        numberOfLines={1}
                      >
                        {menuItem.description || ''}
                      </Text>

                      <View style={styles.cartItemBottom}>
                        {(menuItem.tags?.length ?? 0) > 0 ? (
                          <View style={styles.foodTag}>
                            <Text style={styles.foodTagText}>
                              {menuItem.tags?.[0] ?? ''}
                            </Text>
                          </View>
                        ) : (
                          <View />
                        )}

                        <View style={styles.quantityControl}>
                          <Pressable
                            onPress={() =>
                              handleQuantityChange(
                                menuItem.id,
                                quantity,
                                -1,
                              )
                            }
                            style={styles.quantityButton}
                          >
                            {quantity === 1 ? (
                              <Trash2 size={13} color="#DC2626" />
                            ) : (
                              <Minus size={13} color="#57534E" />
                            )}
                          </Pressable>

                          <Text style={styles.quantityText}>
                            {quantity}
                          </Text>

                          <Pressable
                            onPress={() =>
                              handleQuantityChange(
                                menuItem.id,
                                quantity,
                                1,
                              )
                            }
                            style={styles.quantityAddButton}
                          >
                            <Plus size={13} color="#FFFFFF" />
                          </Pressable>
                        </View>
                      </View>
                    </View>
                  </View>
                ))}
              </View>
            ) : (
              <View style={styles.emptyCart}>
                <View style={styles.emptyCartIcon}>
                  <ShoppingBag size={25} color="#F97316" />
                </View>

                <Text style={styles.emptyCartTitle}>
                  {t('Chưa có món nào', 'No Pre-ordered Dishes')}
                </Text>

                <Text style={styles.emptyCartDescription}>
                  {t(
                    'Bạn có thể chọn món trực tiếp tại nhà hàng hoặc thêm món đặt trước.',
                    'You can select your meal directly at the restaurant or add dishes to your pre-order.',
                  )}
                </Text>

                <Pressable
                  onPress={handleOpenPreOrderMenu}
                  style={styles.browseButton}
                >
                  <Text style={styles.browseButtonText}>
                    {t('Xem thực đơn', 'Browse Menu & Add Dishes')}
                  </Text>
                </Pressable>
              </View>
            )}

            {/* Total */}
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>
                {t('Tổng tiền đặt trước', 'Pre-order Total')}
              </Text>

              <Text style={styles.totalAmount}>
                {formatCustomerUSD(preOrderTotal)}
              </Text>
            </View>

            <View style={styles.depositNotice}>
              <AlertCircle size={15} color="#B45309" />

              <Text style={styles.depositNoticeText}>
                {t(
                  'Đơn đặt trước trên $50.00 yêu cầu đặt cọc 30% (từ $50.00 trở xuống không cần đặt cọc).',
                  'Pre-orders over $50.00 require a 30% deposit ($50.00 or less requires no deposit).',
                )}
              </Text>
            </View>

            {/* Submit */}
            <Pressable
              onPress={handleSubmit}
              disabled={!timeValidation.isValid}
              style={({ pressed }) => [
                styles.submitButton,
                !timeValidation.isValid && styles.submitButtonDisabled,
                pressed && timeValidation.isValid && styles.pressed,
              ]}
            >
              <Text style={styles.submitButtonText}>
                {t('Tiếp tục đặt cọc', 'Continue to Deposit')}
              </Text>

              <ArrowRight size={17} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>
        {/* FOOTER */}
        <View style={styles.footerContainer}>
          <ClientFooter navigation={navigation} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#FAF8F5',
    width: '100%',
  },

  scrollContent: {
    padding: 16,
    paddingBottom: 36,
    width: '100%',
  },
  footerContainer: {
    marginTop: 48,
    marginHorizontal: -16, // Bù lại padding: 16 hai bên trái/phải
    marginBottom: -36,     // Bù lại paddingBottom: 36 để sát đáy
  },
  
  // Desktop page container
  scrollContentDesktop: {
    width: '100%',
    maxWidth: 1440,
    alignSelf: 'center',
    paddingHorizontal: 32,
    paddingTop: 28,
    paddingBottom: 48,
  },

  // Header
  header: {
    paddingBottom: 22,
    marginBottom: 22,
    borderBottomWidth: 1,
    borderBottomColor: '#E7E5E4',
    gap: 18,
  },

  headerDesktop: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 32,
    paddingBottom: 28,
    marginBottom: 28,
  },

  headerText: {
    gap: 6,
  },

  headerTextDesktop: {
    flex: 1,
    maxWidth: 850,
    minWidth: 0,
  },

  stepLabel: {
    color: '#F97316',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.5,
  },

  pageTitle: {
    color: '#292524',
    fontSize: 27,
    fontWeight: '800',
  },

  pageTitleDesktop: {
    fontSize: 34,
    lineHeight: 42,
  },

  pageDescription: {
    color: '#78716C',
    fontSize: 12,
    lineHeight: 19,
  },

  pageDescriptionDesktop: {
    maxWidth: 760,
    fontSize: 13,
    lineHeight: 21,
  },

  stepIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
  },

  stepIndicatorDesktop: {
    alignSelf: 'auto',
    flexShrink: 0,
  },

  stepActive: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#292524',
    alignItems: 'center',
    justifyContent: 'center',
  },

  stepInactive: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#E7E5E4',
    alignItems: 'center',
    justifyContent: 'center',
  },

  stepLine: {
    width: 28,
    height: 2,
    backgroundColor: '#D6D3D1',
  },

  dollarSign: {
    color: '#78716C',
    fontSize: 19,
    fontWeight: '800',
  },

  // Login notice
  loginNotice: {
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 16,
    padding: 15,
    marginBottom: 20,
    gap: 12,
  },

  loginNoticeDesktop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 24,
    paddingHorizontal: 20,
    paddingVertical: 18,
  },

  noticeContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },

  noticeContentDesktop: {
    flex: 1,
    minWidth: 0,
  },

  noticeText: {
    flex: 1,
    color: '#92400E',
    fontSize: 12,
    lineHeight: 19,
    fontWeight: '600',
  },

  loginButton: {
    backgroundColor: '#F97316',
    alignSelf: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },

  loginButtonText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },

  // Main layout
  mainLayout: {
    gap: 20,
  },

  mainLayoutDesktop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 24,
  },

  leftColumn: {
    gap: 18,
  },

  leftColumnDesktop: {
    flex: 1,
    minWidth: 0,
    gap: 20,
  },

  // Common card
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 17,
    borderWidth: 1,
    borderColor: '#F5F5F4',
    gap: 16,
    elevation: 1,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
  },

  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },

  sectionTitle: {
    color: '#292524',
    fontSize: 16,
    fontWeight: '800',
  },

  // Party size
  partyControl: {
    backgroundColor: '#F7F5F0',
    borderWidth: 1,
    borderColor: '#E7E5E4',
    borderRadius: 13,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  counterButton: {
    width: 43,
    height: 43,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 1,
  },

  partyValue: {
    alignItems: 'center',
    gap: 2,
  },

  partyNumber: {
    color: '#292524',
    fontSize: 30,
    fontWeight: '800',
  },

  partyCaption: {
    color: '#A8A29E',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
  },

  // Calendar
  calendarHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },

  monthNavigation: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FAFAF9',
    borderWidth: 1,
    borderColor: '#F5F5F4',
    borderRadius: 11,
    paddingHorizontal: 5,
  },

  monthArrow: {
    padding: 7,
  },

  monthLabel: {
    color: '#44403C',
    fontSize: 11,
    fontWeight: '800',
    minWidth: 105,
    textAlign: 'center',
  },

  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    width: '100%',
  },

  calendarCell: {
    width: '14.2857%',
    height: 43,
    alignItems: 'center',
    justifyContent: 'center',
  },

  weekDay: {
    color: '#A8A29E',
    fontSize: 10,
    fontWeight: '800',
  },

  dateButton: {
    width: 37,
    height: 37,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },

  dateButtonSelected: {
    backgroundColor: '#F97316',
    elevation: 2,
  },

  dateButtonDisabled: {
    backgroundColor: '#FAFAF9',
  },

  dateText: {
    color: '#57534E',
    fontSize: 12,
    fontWeight: '700',
  },

  dateTextSelected: {
    color: '#FFFFFF',
  },

  dateTextDisabled: {
    color: '#D6D3D1',
    textDecorationLine: 'line-through',
  },

  // Operating hours
  hoursBadge: {
    backgroundColor: '#F5F5F4',
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 15,
  },

  hoursBadgeText: {
    color: '#57534E',
    fontSize: 9,
    fontWeight: '800',
  },

  operatingHours: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
  },

  operatingHoursText: {
    flex: 1,
    color: '#78716C',
    fontSize: 11,
    lineHeight: 17,
  },

  operatingHoursStrong: {
    color: '#44403C',
    fontWeight: '800',
  },

  // Time
  timePanel: {
    backgroundColor: '#FCFBF9',
    padding: 15,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#F5F5F4',
    gap: 20,
  },

  timeTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    flexWrap: 'wrap',
  },

  inputCaption: {
    color: '#A8A29E',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 5,
  },

  selectedTime: {
    color: '#EA580C',
    fontSize: 29,
    fontWeight: '800',
  },

  selectedTimeInvalid: {
    color: '#DC2626',
  },

  customTimeContainer: {
    alignItems: 'flex-end',
  },

  customInputPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 40,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#E7E5E4',
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
  },

  timeInputInline: {
    width: 48,
    fontSize: 14,
    fontWeight: '700',
    color: '#292524',
    textAlign: 'center',
    padding: 0,
  },

  ampmText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#44403C',
  },

  sliderWrap: {
    paddingTop: 4,
    gap: 8,
  },

  sliderTrack: {
    height: 6,
    borderRadius: 4,
    backgroundColor: '#E5E7EB',
    position: 'relative',
    justifyContent: 'center',
  },

  sliderThumb: {
    position: 'absolute',
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#F97316',
    top: -5,
  },

  sliderLabelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },

  sliderLabel: {
    fontSize: 11,
    color: '#78716C',
    fontWeight: '600',
  },

  timeInput: {
    width: 90,
    height: 38,
    borderWidth: 1,
    borderColor: '#E7E5E4',
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    color: '#292524',
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '800',
    padding: 5,
  },

  timeInputInvalid: {
    borderColor: '#DC2626',
    backgroundColor: '#FEF2F2',
    color: '#B91C1C',
  },

  timeErrorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },

  timeErrorText: {
    flex: 1,
    color: '#B91C1C',
    fontSize: 11,
    fontWeight: '600',
    lineHeight: 16,
  },

  timeStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },

  timeStepButton: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E7E5E4',
    alignItems: 'center',
    justifyContent: 'center',
  },

  timeStepButtonDisabled: {
    opacity: 0.45,
  },

  timeStepInfo: {
    flex: 1,
    alignItems: 'center',
    minWidth: 0,
  },

  timeStepTitle: {
    color: '#57534E',
    fontSize: 10,
    fontWeight: '700',
    textAlign: 'center',
  },

  timeStepRange: {
    color: '#A8A29E',
    fontSize: 10,
    marginTop: 4,
  },

  // Preferred floor
  areaHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },

  optionalBadge: {
    backgroundColor: '#F5F5F4',
    borderWidth: 1,
    borderColor: '#E7E5E4',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },

  optionalText: {
    color: '#57534E',
    fontSize: 9,
    fontWeight: '800',
  },

  areaDescription: {
    color: '#78716C',
    fontSize: 11,
    lineHeight: 17,
  },

  clearFloorButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
  },

  clearFloorText: {
    color: '#DC2626',
    fontSize: 10,
    fontWeight: '800',
  },

  areaGrid: {
    gap: 9,
  },

  areaCard: {
    borderWidth: 1,
    borderColor: '#E7E5E4',
    borderRadius: 13,
    padding: 13,
    gap: 7,
    backgroundColor: '#FFFFFF',
  },

  areaCardSelected: {
    borderColor: '#F97316',
    backgroundColor: '#FFF7ED',
  },

  areaCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  areaTitle: {
    flex: 1,
    color: '#292524',
    fontSize: 12,
    fontWeight: '800',
  },

  areaTitleSelected: {
    color: '#C2410C',
  },

  areaSelectedDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#F97316',
  },

  areaCardDescription: {
    color: '#78716C',
    fontSize: 10,
    lineHeight: 16,
  },

  // Seating preferences
  preferenceSection: {
    borderTopWidth: 1,
    borderTopColor: '#F5F5F4',
    paddingTop: 15,
    gap: 12,
  },

  preferenceTitle: {
    flex: 1,
    color: '#44403C',
    fontSize: 11,
    fontWeight: '800',
  },

  preferenceList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },

  preferenceChip: {
    backgroundColor: '#FAFAF9',
    borderWidth: 1,
    borderColor: '#E7E5E4',
    paddingHorizontal: 11,
    paddingVertical: 9,
    borderRadius: 11,
  },

  preferenceChipSelected: {
    backgroundColor: '#F97316',
    borderColor: '#F97316',
  },

  preferenceChipText: {
    color: '#57534E',
    fontSize: 10,
    fontWeight: '700',
  },

  preferenceChipTextSelected: {
    color: '#FFFFFF',
  },

  // Customer information
  formGroup: {
    gap: 7,
  },

  fieldLabel: {
    color: '#57534E',
    fontSize: 11,
    fontWeight: '700',
  },

  textInput: {
    minHeight: 43,
    borderWidth: 1,
    borderColor: '#E7E5E4',
    borderRadius: 11,
    paddingHorizontal: 13,
    paddingVertical: 10,
    color: '#292524',
    fontSize: 12,
    backgroundColor: '#FFFFFF',
  },

  noteInput: {
    minHeight: 82,
  },

  // Restaurant banner
  banner: {
    height: 155,
    borderRadius: 17,
    overflow: 'hidden',
    position: 'relative',
  },

  bannerImage: {
    width: '100%',
    height: '100%',
  },

  bannerOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(28,25,23,0.48)',
    justifyContent: 'flex-end',
    padding: 16,
  },

  bannerText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
  },

  // Cart
  cartCard: {
    backgroundColor: '#F5F2EB',
    borderRadius: 23,
    padding: 17,
    borderWidth: 1,
    borderColor: '#E7E5E4',
    gap: 19,
    width: '100%',
    minWidth: 0,
  },

  cartCardDesktop: {
    width: 350,
    flexShrink: 0,
    position: 'sticky' as any,
    top: 24,
    alignSelf: 'flex-start',
  },

  cartCardWideDesktop: {
    width: 390,
  },

  cartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },

  cartHeadingText: {
    flex: 1,
    minWidth: 0,
    gap: 7,
  },

  cartTitle: {
    color: '#292524',
    fontSize: 19,
    fontWeight: '800',
    flexShrink: 1,
  },

  cartDescription: {
    color: '#78716C',
    fontSize: 10,
    lineHeight: 16,
  },

  addDishButton: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FED7AA',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    flexShrink: 0,
  },

  addDishText: {
    color: '#EA580C',
    fontSize: 10,
    fontWeight: '800',
  },

  cartItems: {
    gap: 12,
  },

  cartItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    padding: 11,
    borderWidth: 1,
    borderColor: '#F5F5F4',
  },

  cartItemImage: {
    width: 72,
    height: 72,
    borderRadius: 11,
    backgroundColor: '#E7E5E4',
    flexShrink: 0,
  },

  cartItemContent: {
    flex: 1,
    minWidth: 0,
    gap: 6,
  },

  cartItemTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 5,
  },

  cartItemName: {
    flex: 1,
    minWidth: 0,
    color: '#292524',
    fontSize: 12,
    fontWeight: '800',
  },

  cartItemTotal: {
    color: '#292524',
    fontSize: 11,
    fontWeight: '800',
    flexShrink: 0,
  },

  cartItemDescription: {
    color: '#78716C',
    fontSize: 10,
  },

  cartItemBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 5,
  },

  foodTag: {
    backgroundColor: '#FEF3C7',
    borderRadius: 5,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },

  foodTagText: {
    color: '#92400E',
    fontSize: 8,
    fontWeight: '800',
  },

  quantityControl: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F5F4',
    borderRadius: 8,
    padding: 3,
    gap: 8,
    flexShrink: 0,
  },

  quantityButton: {
    width: 25,
    height: 25,
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  quantityText: {
    minWidth: 13,
    color: '#292524',
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '800',
  },

  quantityAddButton: {
    width: 25,
    height: 25,
    borderRadius: 6,
    backgroundColor: '#F97316',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Empty cart
  emptyCart: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#D6D3D1',
    alignItems: 'center',
    padding: 22,
    gap: 9,
  },

  emptyCartIcon: {
    width: 49,
    height: 49,
    borderRadius: 25,
    backgroundColor: '#FFF7ED',
    alignItems: 'center',
    justifyContent: 'center',
  },

  emptyCartTitle: {
    color: '#292524',
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'center',
  },

  emptyCartDescription: {
    color: '#78716C',
    fontSize: 10,
    lineHeight: 17,
    textAlign: 'center',
  },

  browseButton: {
    backgroundColor: '#292524',
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 10,
    marginTop: 5,
  },

  browseButtonText: {
    color: '#FBBF24',
    fontSize: 10,
    fontWeight: '800',
    textAlign: 'center',
  },

  // Total
  totalRow: {
    borderTopWidth: 1,
    borderTopColor: '#D6D3D1',
    paddingTop: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },

  totalLabel: {
    color: '#292524',
    fontSize: 12,
    fontWeight: '800',
    flex: 1,
  },

  totalAmount: {
    color: '#EA580C',
    fontSize: 22,
    fontWeight: '800',
    flexShrink: 0,
  },

  // Deposit notice
  depositNotice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: '#FFFBEB',
    borderRadius: 10,
    padding: 10,
  },

  depositNoticeText: {
    flex: 1,
    color: '#92400E',
    fontSize: 10,
    lineHeight: 16,
  },

  // Submit
  submitButton: {
    minHeight: 51,
    backgroundColor: '#F97316',
    borderRadius: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    elevation: 2,
    paddingHorizontal: 16,
  },

  submitButtonDisabled: {
    backgroundColor: '#D6D3D1',
  },

  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },

  pressed: {
    opacity: 0.75,
  },
})
