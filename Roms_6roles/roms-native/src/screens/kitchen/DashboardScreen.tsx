import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlertTriangle,
  Ban,
  Bell,
  BellOff,
  Check,
  CheckCircle2,
  ChefHat,
  Clock,
  Flame,
  Globe,
  Layers,
  LogOut,
  Play,
  RefreshCw,
  Search,
  Volume2,
  X,
  Zap,
} from 'lucide-react-native'

import { useAuth } from '@/hooks/useAuth'
import { useSocketMultiple } from '@/hooks/useSocket'
import { attendanceService, type MyAttendanceRecord } from '@/services/modules/attendanceService'
import { menuService } from '@/services/modules/menuService'
import { orderService } from '@/services/modules/orderService'

const C = {
  headerBg: '#171717',
  headerBorder: '#2D2D2D',
  headerPill: '#262626',
  bg: '#F7F5F2',
  surface: '#FFFFFF',
  surfaceAlt: '#FAFAF9',
  ink: '#171717',
  muted: '#6B6660',
  border: '#E5E7E8',
  orange: '#D95D16',
  orangeBright: '#F97316',
  orangeSoft: '#FFF3EC',
  orangeBorder: '#F5C4A7',
  red: '#DC2626',
  redSoft: '#FEF2F2',
  redBorder: '#FECACA',
  successText: '#047857',
  successBg: '#ECFDF5',
  successBorder: '#A7F3D0',
}

type StatusFilter = 'ALL' | 'PENDING' | 'COOKING' | 'READY'
type KdsLocale = 'vi' | 'en'

interface QueueDishLine {
  id: string
  menuItemId: string
  quantity: number
  notes?: string | null
  itemStatus: 'PENDING' | 'COOKING' | 'READY'
  priority: boolean
  wasteReported?: boolean
  wasteReason?: string | null
  createdAt: string
  menuItem: {
    id: string
    name: string
    category?: { id: string; name: string } | null
  }
}

interface QueueTicket {
  id: string
  orderCode: string
  status: string
  createdAt: string
  priority: boolean
  session: {
    id: string
    sessionCode: string
    customerCount?: number | null
    table: { id: string; tableNumber: string; floor: number }
  }
  orderItems: QueueDishLine[]
}

function playChefChime() {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return
  try {
    const AudioCtx = (window as any).AudioContext || (window as any).webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(880, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(1174.66, ctx.currentTime + 0.14)
    gain.gain.setValueAtTime(0.16, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.46)
  } catch {
    // Ignore autoplay restriction errors.
  }
}

function formatTimeHHMM(iso: string) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '--:--'
  return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', hour12: false })
}

export default function DashboardScreen() {
  const { width } = useWindowDimensions()
  const queryClient = useQueryClient()
  const { user, logout } = useAuth()

  const [locale, setLocale] = useState<KdsLocale>('vi')
  const t = useCallback((vi: string, en: string) => (locale === 'vi' ? vi : en), [locale])

  const [filter, setFilter] = useState<StatusFilter>('ALL')
  const [search, setSearch] = useState('')
  const [fifoSort, setFifoSort] = useState(true)
  const [soundEnabled, setSoundEnabled] = useState(true)
  const soundEnabledRef = useRef(true)
  useEffect(() => {
    soundEnabledRef.current = soundEnabled
  }, [soundEnabled])

  const [nowTick, setNowTick] = useState(() => Date.now())
  const [bannerMsg, setBannerMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  // Modals state
  const [outOfStockOpen, setOutOfStockOpen] = useState(false)
  const [menuSearch, setMenuSearch] = useState('')
  const [rejectModalItem, setRejectModalItem] = useState<{
    id: string
    name: string
    tableNumber: string
  } | null>(null)
  const [rejectReason, setRejectReason] = useState('')
  const [wasteModalItem, setWasteModalItem] = useState<{
    id: string
    name: string
    tableNumber: string
  } | null>(null)
  const [wasteReason, setWasteReason] = useState('')
  const [busyKey, setBusyKey] = useState<string | null>(null)

  useEffect(() => {
    const timer = setInterval(() => setNowTick(Date.now()), 30000)
    return () => clearInterval(timer)
  }, [])

  const queueQuery = useQuery({
    queryKey: ['kitchen-queue'],
    queryFn: () => orderService.getKitchenQueue(),
    refetchInterval: 10000,
  })

  const attendanceQuery = useQuery({
    queryKey: ['chef-attendance-mine'],
    queryFn: () => attendanceService.getMine(),
  })

  const kitchenMenuQuery = useQuery({
    queryKey: ['kitchen-availability-menu', menuSearch],
    queryFn: () =>
      menuService.getKitchenPage({
        page: 1,
        pageSize: 100,
        ...(menuSearch.trim() ? { search: menuSearch.trim() } : {}),
      }),
    enabled: outOfStockOpen,
  })

  const invalidateQueue = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: ['kitchen-queue'] })
  }, [queryClient])

  useSocketMultiple([
    {
      name: 'order:new',
      handler: (payload: any) => {
        invalidateQueue()
        if (soundEnabledRef.current) playChefChime()
        const tbl = payload?.tableNumber ? `Bàn ${payload.tableNumber}` : ''
        setBannerMsg({
          type: 'ok',
          text: t(
            `Có đơn mới xuống bếp ${tbl} (${payload?.orderCode ?? ''})`,
            `New kitchen order ${tbl} (${payload?.orderCode ?? ''})`,
          ),
        })
      },
    },
    { name: 'order:item-updated', handler: invalidateQueue },
    { name: 'order:ready', handler: invalidateQueue },
    { name: 'order:served', handler: invalidateQueue },
    {
      name: 'menu:availability-updated',
      handler: () => {
        void queryClient.invalidateQueries({ queryKey: ['kitchen-availability-menu'] })
      },
    },
    { name: 'connect', handler: invalidateQueue },
  ])

  const checkInMutation = useMutation({
    mutationFn: () => attendanceService.checkIn(),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['chef-attendance-mine'] })
      setBannerMsg({ type: 'ok', text: t('Đã điểm danh vào ca.', 'Shift check-in recorded.') })
    },
    onError: (err: any) => {
      setBannerMsg({
        type: 'err',
        text: String(err?.response?.data?.message || t('Không thể check-in lúc này.', 'Check-in failed.')),
      })
    },
  })

  const checkOutMutation = useMutation({
    mutationFn: (attendanceId: string) => attendanceService.checkOut(attendanceId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['chef-attendance-mine'] })
      setBannerMsg({ type: 'ok', text: t('Đã ghi nhận kết thúc ca.', 'Shift check-out recorded.') })
    },
    onError: (err: any) => {
      setBannerMsg({
        type: 'err',
        text: String(err?.response?.data?.message || t('Không thể check-out lúc này.', 'Check-out failed.')),
      })
    },
  })

  const latestAttendance = useMemo(() => {
    const rows = (attendanceQuery.data ?? []) as MyAttendanceRecord[]
    if (!rows.length) return null
    return rows.find((r) => r.checkInTime && !r.checkOutTime) ?? rows[0] ?? null
  }, [attendanceQuery.data])

  const isCheckedIn = Boolean(latestAttendance?.checkInTime && !latestAttendance?.checkOutTime)

  const tickets = useMemo(
    () => (queueQuery.data ?? []) as QueueTicket[],
    [queueQuery.data],
  )

  const kpis = useMemo(() => {
    let cooking = 0
    let pending = 0
    let ready = 0
    let overdueTickets = 0
    for (const ticket of tickets) {
      let hasUnfinished = false
      for (const line of ticket.orderItems) {
        if (line.itemStatus === 'COOKING') {
          cooking += 1
          hasUnfinished = true
        } else if (line.itemStatus === 'PENDING') {
          pending += 1
          hasUnfinished = true
        } else if (line.itemStatus === 'READY') {
          ready += 1
        }
      }
      const mins = Math.floor((nowTick - new Date(ticket.createdAt).getTime()) / 60000)
      if (hasUnfinished && mins > 10) overdueTickets += 1
    }
    return {
      openTickets: tickets.length,
      cooking,
      pending,
      ready,
      overdueTickets,
    }
  }, [nowTick, tickets])

  const visibleTickets = useMemo(() => {
    const q = search.trim().toLowerCase()
    const filtered = tickets
      .map((ticket) => {
        const items = ticket.orderItems.filter((line) => {
          const matchStatus = filter === 'ALL' || line.itemStatus === filter
          const matchQ =
            !q ||
            ticket.orderCode.toLowerCase().includes(q) ||
            ticket.session.table.tableNumber.toLowerCase().includes(q) ||
            line.menuItem.name.toLowerCase().includes(q)
          return matchStatus && matchQ
        })
        return { ...ticket, orderItems: items }
      })
      .filter((ticket) => ticket.orderItems.length > 0)

    return filtered.sort((a, b) => {
      if (!fifoSort) {
        const pDiff = Number(b.priority) - Number(a.priority)
        if (pDiff !== 0) return pDiff
      }
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    })
  }, [fifoSort, filter, search, tickets])

  const runAction = async (key: string, fn: () => Promise<unknown>, okText?: string) => {
    if (busyKey) return
    setBusyKey(key)
    setBannerMsg(null)
    try {
      await fn()
      await queryClient.invalidateQueries({ queryKey: ['kitchen-queue'] })
      if (okText) setBannerMsg({ type: 'ok', text: okText })
    } catch (err: any) {
      const msg =
        err?.response?.data?.message || t('Thao tác bếp thất bại.', 'Kitchen action failed.')
      setBannerMsg({ type: 'err', text: String(msg) })
    } finally {
      setBusyKey(null)
    }
  }

  const handleTogglePriority = (orderId: string, itemId: string) =>
    runAction(`prio-${itemId}`, () => orderService.prioritizeItem(orderId, itemId, true))

  const handleItemTransition = (
    orderId: string,
    itemId: string,
    nextStatus: 'COOKING' | 'READY',
  ) =>
    runAction(`stat-${itemId}`, () => orderService.updateItemStatus(orderId, itemId, nextStatus))

  const handleCookAll = (orderId: string) =>
    runAction(`cookall-${orderId}`, () => orderService.cookAllOrderItems(orderId))

  const handleReadyAll = (orderId: string) =>
    runAction(`readyall-${orderId}`, () => orderService.readyAllOrderItems(orderId))

  const handleConfirmReject = async () => {
    if (!rejectModalItem || !rejectReason.trim()) return
    const target = rejectModalItem
    const reason = rejectReason.trim()
    setRejectModalItem(null)
    setRejectReason('')
    await runAction(
      `reject-${target.id}`,
      () => orderService.updateItemStatus('', target.id, 'REJECTED', reason),
      t(`Đã từ chối món ${target.name}`, `Rejected ${target.name}`),
    )
  }

  const handleConfirmWaste = async () => {
    if (!wasteModalItem || !wasteReason.trim()) return
    const target = wasteModalItem
    const reason = wasteReason.trim()
    setWasteModalItem(null)
    setWasteReason('')
    await runAction(
      `waste-${target.id}`,
      () =>
        orderService.recordKitchenItemWaste(
          target.id,
          reason,
          `waste-${target.id}-${Date.now()}`,
        ),
      t(`Đã ghi nhận hao hụt cho ${target.name}`, `Recorded waste for ${target.name}`),
    )
  }

  const handleToggleMenuAvailability = async (menuItemId: string, nextAvailable: boolean) => {
    setBusyKey(`avail-${menuItemId}`)
    try {
      await menuService.toggleAvailability(menuItemId, nextAvailable)
      await queryClient.invalidateQueries({ queryKey: ['kitchen-availability-menu'] })
    } catch (err: any) {
      setBannerMsg({
        type: 'err',
        text: String(err?.response?.data?.message || t('Không cập nhật được trạng thái món.', 'Failed to update availability.')),
      })
    } finally {
      setBusyKey(null)
    }
  }

  const handleLogoutPress = () => {
    if (Platform.OS === 'web') {
      void logout()
      return
    }
    Alert.alert(t('Đăng xuất', 'Sign out'), t('Đăng xuất khỏi tài khoản Bếp?', 'Sign out of Chef?'), [
      { text: t('Hủy', 'Cancel'), style: 'cancel' },
      { text: t('Đăng xuất', 'Sign out'), style: 'destructive', onPress: () => void logout() },
    ])
  }

  const columnsCount = width >= 1120 ? 3 : width >= 740 ? 2 : 1
  const cardWidthStyle =
    columnsCount === 3
      ? { width: '32.3%' as const }
      : columnsCount === 2
        ? { width: '48.8%' as const }
        : { width: '100%' as const }

  return (
    <View style={styles.root}>
      {/* Top ROMS Black Header */}
      <View style={styles.topHeader}>
        <View style={styles.topHeaderInner}>
          <View style={styles.brandRow}>
            <View style={styles.brandIcon}>
              <ChefHat size={17} color="#FFFFFF" />
            </View>
            <Text style={styles.brandText}>ROMS</Text>
          </View>

          <View style={styles.headerActions}>
            <View style={styles.activeRoleBadge}>
              <ChefHat size={13} color={C.orangeBright} />
              <Text style={styles.activeRoleText}>
                {t('Điều phối Bếp (SCR-KDS-01)', 'Kitchen KDS (SCR-KDS-01)')}
              </Text>
            </View>

            <Pressable
              style={styles.headerPill}
              onPress={() => setLocale((l) => (l === 'vi' ? 'en' : 'vi'))}
            >
              <Globe size={13} color="#D4D4D4" />
              <Text style={styles.headerPillText}>{locale.toUpperCase()}</Text>
            </Pressable>

            <View style={styles.headerPill}>
              <Text style={styles.headerPillText}>
                {user?.fullName || 'Chef'} [{t('ĐẦU BẾP', 'CHEF')}]
              </Text>
            </View>

            <Pressable style={styles.logoutBtn} onPress={handleLogoutPress}>
              <LogOut size={13} color="#FCA5A5" />
              <Text style={styles.logoutBtnText}>{t('Đăng xuất', 'Sign out')}</Text>
            </Pressable>
          </View>
        </View>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.container}>
        {/* Row 1: Shift Attendance Card + KDS Title + 3 Controls */}
        <View style={styles.topMetaRow}>
          <View style={styles.attendanceCard}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.attendanceTitle}>
                {isCheckedIn
                  ? t('Đang trong ca làm việc', 'Shift checked in')
                  : latestAttendance?.checkOutTime
                    ? t('Đã kết thúc ca hôm nay', 'Shift checked out')
                    : t('Hôm nay chưa được xếp ca', 'No shift assigned today')}
              </Text>
              <Text style={styles.attendanceSub}>
                {isCheckedIn && latestAttendance?.checkInTime
                  ? t(
                      `Vào ca lúc ${formatTimeHHMM(latestAttendance.checkInTime)}`,
                      `Checked in at ${formatTimeHHMM(latestAttendance.checkInTime)}`,
                    )
                  : t(
                      'Chưa có lịch ca • Điểm danh ca phát sinh',
                      'No roster • Ad-hoc shift check-in',
                    )}
              </Text>
            </View>
            {isCheckedIn && latestAttendance ? (
              <Pressable
                style={[styles.attendanceBtn, { backgroundColor: C.ink }]}
                disabled={checkOutMutation.isPending}
                onPress={() => checkOutMutation.mutate(latestAttendance.id)}
              >
                <Text style={styles.attendanceBtnText}>{t('Kết thúc ca', 'Check out')}</Text>
              </Pressable>
            ) : (
              <Pressable
                style={styles.attendanceBtn}
                disabled={checkInMutation.isPending}
                onPress={() => checkInMutation.mutate()}
              >
                <Text style={styles.attendanceBtnText}>
                  {t('Điểm danh vào ca', 'Check in')}
                </Text>
              </Pressable>
            )}
          </View>

          <View style={styles.kdsTitleBlock}>
            <View style={styles.kdsTitleRow}>
              <Text style={styles.kdsTitle}>{t('MÀN HÌNH ĐIỀU PHỐI BẾP', 'KITCHEN DISPLAY SYSTEM')}</Text>
              <View style={styles.liveChip}>
                <Text style={styles.liveChipText}>{t('TRỰC TIẾP', 'LIVE')}</Text>
              </View>
            </View>
            <Text style={styles.kdsSubtitle}>
              {t('Hàng đợi trạm bếp • Màn hình cảm ứng bếp', 'Kitchen station queue • Touch KDS')}
            </Text>
          </View>

          <View style={styles.controlButtonsRow}>
            <Pressable
              style={[
                styles.soundBtn,
                !soundEnabled && { backgroundColor: C.surface, borderColor: C.border },
              ]}
              onPress={() => setSoundEnabled((v) => !v)}
            >
              {soundEnabled ? (
                <Volume2 size={15} color="#FFFFFF" />
              ) : (
                <BellOff size={15} color={C.muted} />
              )}
              <Text style={[styles.soundBtnText, !soundEnabled && { color: C.ink }]}>
                {soundEnabled ? t('Đang bật chuông', 'Sound on') : t('Đã tắt chuông', 'Sound muted')}
              </Text>
            </Pressable>

            <Pressable
              style={styles.testSoundBtn}
              onPress={() => {
                playChefChime()
                setBannerMsg({
                  type: 'ok',
                  text: t('Đã phát chuông thử thông báo bếp.', 'Kitchen bell chime triggered.'),
                })
              }}
            >
              <Bell size={14} color={C.ink} />
              <Text style={styles.testSoundText}>{t('Thử chuông', 'Test bell')}</Text>
            </Pressable>

            <Pressable style={styles.outOfStockBtn} onPress={() => setOutOfStockOpen(true)}>
              <Ban size={14} color="#FFFFFF" />
              <Text style={styles.outOfStockBtnText}>{t('Món hết hàng', 'Out of stock')}</Text>
            </Pressable>
          </View>
        </View>

        {bannerMsg && (
          <View
            style={[
              styles.banner,
              bannerMsg.type === 'ok' ? styles.bannerOk : styles.bannerErr,
            ]}
          >
            <Text
              style={[
                styles.bannerText,
                { color: bannerMsg.type === 'ok' ? C.successText : C.red },
              ]}
            >
              {bannerMsg.text}
            </Text>
            <Pressable onPress={() => setBannerMsg(null)}>
              <X size={15} color={C.muted} />
            </Pressable>
          </View>
        )}

        {/* Row 2: Single-Row Filter Pills + Search + FIFO Sort */}
        <View style={styles.filterToolbar}>
          <View style={styles.filterTabsRow}>
            {(
              [
                {
                  key: 'ALL',
                  label: t('Tất cả', 'All'),
                  count: kpis.pending + kpis.cooking + kpis.ready,
                },
                { key: 'PENDING', label: t('Chờ chế biến', 'Pending'), count: kpis.pending },
                { key: 'COOKING', label: t('Đang nấu', 'Cooking'), count: kpis.cooking },
                {
                  key: 'READY',
                  label: t('Sẵn sàng / Chờ bê', 'Ready / Serve'),
                  count: kpis.ready,
                },
              ] as const
            ).map((tab) => {
              const active = filter === tab.key
              return (
                <Pressable
                  key={tab.key}
                  style={[styles.filterTab, active && styles.filterTabActive]}
                  onPress={() => setFilter(tab.key)}
                >
                  <Text style={[styles.filterTabText, active && styles.filterTabTextActive]}>
                    {tab.label}
                  </Text>
                  <View style={[styles.filterCountBadge, active && styles.filterCountBadgeActive]}>
                    <Text
                      style={[
                        styles.filterCountText,
                        active && styles.filterCountTextActive,
                      ]}
                    >
                      {tab.count}
                    </Text>
                  </View>
                </Pressable>
              )
            })}
          </View>

          <View style={styles.searchSortRow}>
            <View style={styles.searchBox}>
              <Search size={15} color={C.muted} />
              <TextInput
                style={styles.searchInput}
                value={search}
                onChangeText={setSearch}
                placeholder={t('Tìm bàn, mã phiếu, tên món...', 'Search table, code, dish...')}
                placeholderTextColor={C.muted}
              />
            </View>
            <Pressable
              style={styles.sortBtn}
              onPress={() => setFifoSort((v) => !v)}
            >
              <Text style={styles.sortBtnText}>
                {fifoSort
                  ? t('Vào trước làm trước (FIFO)', 'First in, first out (FIFO)')
                  : t('Ưu tiên khẩn cấp trước', 'Urgent priority first')}
              </Text>
            </Pressable>
            <Pressable style={styles.refreshIconBtn} onPress={invalidateQueue}>
              <RefreshCw size={15} color={C.ink} />
            </Pressable>
          </View>
        </View>

        {/* Row 3: 5 Horizontal KPI Cards */}
        <View style={styles.kpiRow}>
          <View style={[styles.kpiCard, { borderColor: C.ink }]}>
            <View>
              <Text style={styles.kpiLabel}>{t('PHIẾU ĐANG MỞ', 'OPEN TICKETS')}</Text>
              <Text style={styles.kpiVal}>{kpis.openTickets}</Text>
            </View>
            <View style={[styles.kpiIconBox, { backgroundColor: '#F3F4F6' }]}>
              <Layers size={18} color={C.ink} />
            </View>
          </View>

          <View style={[styles.kpiCard, { borderColor: C.orangeBorder }]}>
            <View>
              <Text style={[styles.kpiLabel, { color: C.orange }]}>
                {t('ĐANG CHẾ BIẾN', 'COOKING')}
              </Text>
              <Text style={styles.kpiVal}>{kpis.cooking}</Text>
            </View>
            <View style={[styles.kpiIconBox, { backgroundColor: C.orangeSoft }]}>
              <Flame size={18} color={C.orange} />
            </View>
          </View>

          <View style={styles.kpiCard}>
            <View>
              <Text style={styles.kpiLabel}>{t('CHỜ CHẾ BIẾN', 'PENDING')}</Text>
              <Text style={styles.kpiVal}>{kpis.pending}</Text>
            </View>
            <View style={[styles.kpiIconBox, { backgroundColor: '#F5F5F4' }]}>
              <Clock size={18} color={C.ink} />
            </View>
          </View>

          <View style={[styles.kpiCard, { borderColor: C.successBorder }]}>
            <View>
              <Text style={[styles.kpiLabel, { color: C.successText }]}>
                {t('ĐÃ XONG / CHỜ BÊ', 'READY / SERVE')}
              </Text>
              <Text style={styles.kpiVal}>{kpis.ready}</Text>
            </View>
            <View style={[styles.kpiIconBox, { backgroundColor: C.successBg }]}>
              <Bell size={18} color={C.successText} />
            </View>
          </View>

          <View style={[styles.kpiCard, { borderColor: C.redBorder }]}>
            <View>
              <Text style={[styles.kpiLabel, { color: C.red }]}>
                {t('TRỄ (>10 PHÚT)', 'LATE (>10 MIN)')}
              </Text>
              <Text style={[styles.kpiVal, kpis.overdueTickets > 0 && { color: C.red }]}>
                {kpis.overdueTickets}
              </Text>
            </View>
            <View style={[styles.kpiIconBox, { backgroundColor: C.redSoft }]}>
              <AlertTriangle size={18} color={C.red} />
            </View>
          </View>
        </View>

        {/* Row 4: Kitchen Tickets Multi-Column Grid */}
        {queueQuery.isLoading ? (
          <View style={styles.emptyBox}>
            <ActivityIndicator size="large" color={C.orange} />
            <Text style={styles.mutedText}>{t('Đang tải hàng đợi bếp...', 'Loading kitchen queue...')}</Text>
          </View>
        ) : visibleTickets.length === 0 ? (
          <View style={styles.emptyBox}>
            <CheckCircle2 size={36} color={C.orange} />
            <Text style={styles.emptyTitle}>
              {t('Không có phiếu bếp phù hợp', 'No kitchen tickets match')}
            </Text>
            <Text style={styles.mutedText}>
              {t(
                'Đơn mới từ bàn hoặc đặt bàn sẽ tự động xuất hiện tại đây theo thời gian thực.',
                'New dine-in orders appear here automatically in real time.',
              )}
            </Text>
          </View>
        ) : (
          <View style={styles.ticketsGrid}>
            {visibleTickets.map((ticket) => {
              const elapsedMins = Math.max(
                0,
                Math.floor((nowTick - new Date(ticket.createdAt).getTime()) / 60000),
              )
              const hasPending = ticket.orderItems.some((i) => i.itemStatus === 'PENDING')
              const hasCooking = ticket.orderItems.some((i) => i.itemStatus === 'COOKING')
              const allReady = ticket.orderItems.every((i) => i.itemStatus === 'READY')
              const isOverdue = (hasPending || hasCooking) && elapsedMins > 10
              const isUrgent = ticket.priority || isOverdue

              return (
                <View
                  key={ticket.id}
                  style={[
                    styles.ticketCard,
                    cardWidthStyle,
                    isUrgent && { borderColor: C.redBorder, borderWidth: 1.5 },
                  ]}
                >
                  {/* Ticket Card Header */}
                  <View
                    style={[
                      styles.ticketHeader,
                      isUrgent && { backgroundColor: '#FFF8F8', borderBottomColor: C.redBorder },
                    ]}
                  >
                    <View style={styles.ticketHeaderTop}>
                      <View style={styles.ticketTitleWrap}>
                        <Text style={styles.ticketCode} numberOfLines={1}>
                          {t(`PHIẾU #${ticket.orderCode}`, `TICKET #${ticket.orderCode}`)}
                        </Text>
                        <View style={styles.tablePill}>
                          <Text style={styles.tablePillText}>
                            {t(`Bàn ${ticket.session.table.tableNumber}`, `Table ${ticket.session.table.tableNumber}`)}
                          </Text>
                        </View>
                      </View>
                      {isUrgent ? (
                        <View style={styles.urgentBadge}>
                          <AlertTriangle size={12} color="#FFFFFF" />
                          <Text style={styles.urgentBadgeText}>
                            {elapsedMins}p ({t('KHẨN CẤP', 'URGENT')})
                          </Text>
                        </View>
                      ) : (
                        <View style={styles.elapsedPill}>
                          <Clock size={12} color={C.muted} />
                          <Text style={styles.elapsedPillText}>{elapsedMins}p</Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.ticketMetaSub}>
                      {t('Đơn', 'Order')} {ticket.orderCode} • {t('Lúc', 'At')}{' '}
                      {formatTimeHHMM(ticket.createdAt)}
                      {ticket.session.customerCount
                        ? ` • ${ticket.session.customerCount} ${t('khách', 'guests')}`
                        : ''}
                    </Text>
                  </View>

                  {/* Ticket Batch Action Row */}
                  <View style={styles.ticketSubBar}>
                    <Text style={styles.ticketCountText}>
                      {ticket.orderItems.length} {t('món', 'items')}
                    </Text>
                    <View style={{ flexDirection: 'row', gap: 6 }}>
                      {hasPending && (
                        <Pressable
                          style={styles.batchCookBtn}
                          disabled={busyKey !== null}
                          onPress={() => handleCookAll(ticket.id)}
                        >
                          <Play size={12} color={C.orange} />
                          <Text style={styles.batchCookBtnText}>
                            {t('Nấu tất cả', 'Cook all')}
                          </Text>
                        </Pressable>
                      )}
                      {hasCooking && (
                        <Pressable
                          style={styles.batchReadyBtn}
                          disabled={busyKey !== null}
                          onPress={() => handleReadyAll(ticket.id)}
                        >
                          <Check size={12} color="#FFFFFF" />
                          <Text style={styles.batchReadyBtnText}>
                            {t('Xong tất cả', 'Ready all')}
                          </Text>
                        </Pressable>
                      )}
                      {!hasPending && !hasCooking && allReady && (
                        <Text style={styles.allReadyHint}>
                          ✓ {t('Đã lên đủ món', 'All items ready')}
                        </Text>
                      )}
                    </View>
                  </View>

                  {/* Dish Cards Inside Ticket */}
                  <View style={styles.ticketBody}>
                    {ticket.orderItems.map((line) => {
                      const isPending = line.itemStatus === 'PENDING'
                      const isCooking = line.itemStatus === 'COOKING'
                      const isReady = line.itemStatus === 'READY'
                      return (
                        <View
                          key={line.id}
                          style={[
                            styles.dishCard,
                            isCooking && { borderColor: C.orangeBorder, backgroundColor: '#FFFDFB' },
                            line.priority && !isReady && { borderColor: C.redBorder },
                          ]}
                        >
                          <View style={styles.dishCardTop}>
                            <View style={{ flex: 1, gap: 2 }}>
                              <Text style={styles.dishName}>
                                {line.quantity}× {line.menuItem.name}
                              </Text>
                              <Text style={styles.dishCategory}>
                                {line.menuItem.category?.name ?? t('Thực đơn', 'Menu')}
                              </Text>
                              {line.notes ? (
                                <Text style={styles.dishNote}>
                                  {t('Ghi chú: ', 'Note: ')}
                                  {line.notes}
                                </Text>
                              ) : null}
                            </View>
                            <View
                              style={[
                                styles.itemStatusPill,
                                isCooking
                                  ? styles.pillCooking
                                  : isReady
                                    ? styles.pillReady
                                    : styles.pillPending,
                              ]}
                            >
                              <Text
                                style={[
                                  styles.itemStatusText,
                                  {
                                    color: isCooking
                                      ? C.orange
                                      : isReady
                                        ? C.successText
                                        : C.ink,
                                  },
                                ]}
                              >
                                {isPending
                                  ? t('ĐANG CHỜ', 'PENDING')
                                  : isCooking
                                    ? t('ĐANG CHẾ BIẾN', 'COOKING')
                                    : t('SẴN SÀNG', 'READY')}
                              </Text>
                            </View>
                          </View>

                          {line.wasteReported && (
                            <Text style={styles.wasteTag}>
                              {t('Đã báo hao hụt', 'Waste recorded')}: {line.wasteReason}
                            </Text>
                          )}

                          {isReady ? (
                            <View style={styles.dishFooterReady}>
                              <Text style={styles.waitingServeText}>
                                ✓ {t('Đang chờ phục vụ nhận món', 'Waiting for waiter pickup')}
                              </Text>
                              {!line.wasteReported && (
                                <Pressable
                                  style={styles.wasteOutlineBtn}
                                  disabled={busyKey !== null}
                                  onPress={() => {
                                    setWasteReason('')
                                    setWasteModalItem({
                                      id: line.id,
                                      name: line.menuItem.name,
                                      tableNumber: ticket.session.table.tableNumber,
                                    })
                                  }}
                                >
                                  <AlertTriangle size={12} color={C.muted} />
                                  <Text style={styles.wasteOutlineText}>
                                    {t('HAO HỤT', 'WASTE')}
                                  </Text>
                                </Pressable>
                              )}
                            </View>
                          ) : (
                            <View style={styles.dishActionsWrap}>
                              <View style={styles.dishSmallRow}>
                                <Pressable
                                  style={[
                                    styles.priorityBtn,
                                    line.priority && styles.priorityBtnActive,
                                  ]}
                                  disabled={busyKey !== null}
                                  onPress={() => handleTogglePriority(ticket.id, line.id)}
                                >
                                  <Zap size={12} color={line.priority ? '#FFFFFF' : C.orange} />
                                  <Text
                                    style={[
                                      styles.priorityBtnText,
                                      line.priority && { color: '#FFFFFF' },
                                    ]}
                                  >
                                    {t('Ưu tiên / Gấp', 'Priority')}
                                  </Text>
                                </Pressable>

                                {isPending && (
                                  <Pressable
                                    style={styles.rejectBtn}
                                    disabled={busyKey !== null}
                                    onPress={() => {
                                      setRejectReason('')
                                      setRejectModalItem({
                                        id: line.id,
                                        name: line.menuItem.name,
                                        tableNumber: ticket.session.table.tableNumber,
                                      })
                                    }}
                                  >
                                    <Ban size={12} color={C.red} />
                                    <Text style={styles.rejectBtnText}>
                                      {t('Từ chối món', 'Reject')}
                                    </Text>
                                  </Pressable>
                                )}
                              </View>

                              <View style={styles.dishPrimaryRow}>
                                {isPending ? (
                                  <Pressable
                                    style={styles.startCookBtn}
                                    disabled={busyKey !== null}
                                    onPress={() =>
                                      handleItemTransition(ticket.id, line.id, 'COOKING')
                                    }
                                  >
                                    <Play size={13} color="#FFFFFF" />
                                    <Text style={styles.startCookText}>
                                      {t('BẮT ĐẦU NẤU', 'START COOKING')}
                                    </Text>
                                  </Pressable>
                                ) : (
                                  <Pressable
                                    style={styles.markReadyBtn}
                                    disabled={busyKey !== null}
                                    onPress={() =>
                                      handleItemTransition(ticket.id, line.id, 'READY')
                                    }
                                  >
                                    <Check size={13} color="#FFFFFF" />
                                    <Text style={styles.markReadyText}>
                                      {t('BÁO ĐÃ XONG', 'MARK READY')}
                                    </Text>
                                  </Pressable>
                                )}

                                {!line.wasteReported && (
                                  <Pressable
                                    style={styles.wasteOutlineBtn}
                                    disabled={busyKey !== null}
                                    onPress={() => {
                                      setWasteReason('')
                                      setWasteModalItem({
                                        id: line.id,
                                        name: line.menuItem.name,
                                        tableNumber: ticket.session.table.tableNumber,
                                      })
                                    }}
                                  >
                                    <AlertTriangle size={12} color={C.muted} />
                                    <Text style={styles.wasteOutlineText}>
                                      {t('HAO HỤT', 'WASTE')}
                                    </Text>
                                  </Pressable>
                                )}
                              </View>
                            </View>
                          )}
                        </View>
                      )
                    })}
                  </View>
                </View>
              )
            })}
          </View>
        )}
      </ScrollView>

      {/* Modal: Món hết hàng (Real Catalog Availability) */}
      <Modal
        visible={outOfStockOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setOutOfStockOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { maxWidth: 560, maxHeight: '85%' }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {t('Quản lý món hết hàng / tạm ngưng', 'Menu Availability Management')}
              </Text>
              <Pressable onPress={() => setOutOfStockOpen(false)}>
                <X size={18} color={C.ink} />
              </Pressable>
            </View>
            <View style={styles.searchBox}>
              <Search size={15} color={C.muted} />
              <TextInput
                style={styles.searchInput}
                value={menuSearch}
                onChangeText={setMenuSearch}
                placeholder={t('Tìm tên món ăn...', 'Search menu items...')}
                placeholderTextColor={C.muted}
              />
            </View>
            <ScrollView style={{ maxHeight: 380 }}>
              {kitchenMenuQuery.isLoading ? (
                <ActivityIndicator size="large" color={C.orange} style={{ marginVertical: 24 }} />
              ) : (
                (kitchenMenuQuery.data?.data ?? []).map((item) => (
                  <View key={item.id} style={styles.stockRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.stockName}>{item.name}</Text>
                      <Text style={styles.stockCat}>{item.category?.name}</Text>
                    </View>
                    <Pressable
                      disabled={busyKey === `avail-${item.id}`}
                      style={[
                        styles.stockToggleBtn,
                        !item.isAvailable && styles.stockToggleOff,
                      ]}
                      onPress={() => handleToggleMenuAvailability(item.id, !item.isAvailable)}
                    >
                      <Text
                        style={[
                          styles.stockToggleText,
                          !item.isAvailable && { color: '#FFFFFF' },
                        ]}
                      >
                        {item.isAvailable
                          ? t('Đang bán (Báo hết)', 'Available (Mark out)')
                          : t('Hết hàng (Mở lại)', 'Sold out (Restore)')}
                      </Text>
                    </Pressable>
                  </View>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Modal: Từ chối món */}
      <Modal
        visible={Boolean(rejectModalItem)}
        transparent
        animationType="fade"
        onRequestClose={() => setRejectModalItem(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {t('Từ chối món ăn', 'Reject Dish')}
            </Text>
            <Text style={styles.modalSub}>
              {rejectModalItem
                ? `${rejectModalItem.name} • Bàn ${rejectModalItem.tableNumber}`
                : ''}
            </Text>
            <TextInput
              style={styles.modalInput}
              value={rejectReason}
              onChangeText={setRejectReason}
              multiline
              placeholder={t('Nhập lý do từ chối (bắt buộc)...', 'Enter rejection reason...')}
              placeholderTextColor={C.muted}
            />
            <View style={styles.modalFooter}>
              <Pressable style={styles.modalCancelBtn} onPress={() => setRejectModalItem(null)}>
                <Text style={styles.modalCancelText}>{t('Hủy', 'Cancel')}</Text>
              </Pressable>
              <Pressable
                disabled={!rejectReason.trim()}
                style={[styles.modalRedBtn, !rejectReason.trim() && { opacity: 0.5 }]}
                onPress={handleConfirmReject}
              >
                <Text style={styles.modalConfirmText}>{t('Xác nhận từ chối', 'Confirm Reject')}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal: Hao hụt nguyên liệu */}
      <Modal
        visible={Boolean(wasteModalItem)}
        transparent
        animationType="fade"
        onRequestClose={() => setWasteModalItem(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {t('Ghi nhận hao hụt (Waste / Spoiled)', 'Record Kitchen Waste')}
            </Text>
            <Text style={styles.modalSub}>
              {wasteModalItem
                ? `${wasteModalItem.name} • Bàn ${wasteModalItem.tableNumber}`
                : ''}
            </Text>
            <TextInput
              style={styles.modalInput}
              value={wasteReason}
              onChangeText={setWasteReason}
              multiline
              placeholder={t('Ví dụ: Cháy khét / Rơi vỡ khi chế biến...', 'e.g. Burnt or spilled during prep...')}
              placeholderTextColor={C.muted}
            />
            <View style={styles.modalFooter}>
              <Pressable style={styles.modalCancelBtn} onPress={() => setWasteModalItem(null)}>
                <Text style={styles.modalCancelText}>{t('Hủy', 'Cancel')}</Text>
              </Pressable>
              <Pressable
                disabled={!wasteReason.trim()}
                style={[styles.modalOrangeBtn, !wasteReason.trim() && { opacity: 0.5 }]}
                onPress={handleConfirmWaste}
              >
                <Text style={styles.modalConfirmText}>{t('Lưu hao hụt', 'Submit Waste')}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  scroll: { flex: 1 },
  container: { maxWidth: 1380, width: '100%', alignSelf: 'center', padding: 16, gap: 14, paddingBottom: 32 },

  // Black ROMS Header
  topHeader: {
    backgroundColor: C.headerBg,
    borderBottomWidth: 1,
    borderBottomColor: C.headerBorder,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  topHeaderInner: {
    maxWidth: 1380,
    width: '100%',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  brandIcon: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: C.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: { fontSize: 17, fontWeight: '900', color: '#FFFFFF', letterSpacing: 0.6 },
  headerActions: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  activeRoleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#292524',
    borderColor: C.orange,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  activeRoleText: { fontSize: 12, fontWeight: '700', color: '#FFFFFF' },
  headerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: C.headerPill,
    borderColor: C.headerBorder,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  headerPillText: { fontSize: 12, fontWeight: '700', color: '#F5F5F4' },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#2A1818',
    borderColor: '#7F1D1D',
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  logoutBtnText: { fontSize: 12, fontWeight: '700', color: '#FECACA' },

  // Row 1: Attendance + Title + Controls
  topMetaRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 14 },
  attendanceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 12,
    padding: 12,
    minWidth: 290,
  },
  attendanceTitle: { fontSize: 13, fontWeight: '800', color: C.ink },
  attendanceSub: { fontSize: 11, color: C.muted },
  attendanceBtn: {
    backgroundColor: C.orange,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  attendanceBtnText: { fontSize: 12, fontWeight: '800', color: '#FFFFFF' },
  kdsTitleBlock: { flex: 1, minWidth: 240, gap: 2 },
  kdsTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  kdsTitle: { fontSize: 21, fontWeight: '900', color: C.ink },
  liveChip: {
    backgroundColor: C.orangeSoft,
    borderColor: C.orangeBorder,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  liveChipText: { fontSize: 11, fontWeight: '800', color: C.orange },
  kdsSubtitle: { fontSize: 12, color: C.muted },
  controlButtonsRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  soundBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: C.orange,
    borderWidth: 1,
    borderColor: C.orange,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  soundBtnText: { fontSize: 12, fontWeight: '800', color: '#FFFFFF' },
  testSoundBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  testSoundText: { fontSize: 12, fontWeight: '700', color: C.ink },
  outOfStockBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: C.red,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  outOfStockBtnText: { fontSize: 12, fontWeight: '800', color: '#FFFFFF' },

  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  bannerOk: { backgroundColor: C.successBg, borderColor: C.successBorder },
  bannerErr: { backgroundColor: C.redSoft, borderColor: C.redBorder },
  bannerText: { flex: 1, fontSize: 13, fontWeight: '700' },

  // Filter Toolbar
  filterToolbar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  filterTabsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 10,
    padding: 4,
  },
  filterTab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  filterTabActive: { backgroundColor: C.orange },
  filterTabText: { fontSize: 12, fontWeight: '700', color: C.ink },
  filterTabTextActive: { color: '#FFFFFF' },
  filterCountBadge: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 999,
  },
  filterCountBadgeActive: { backgroundColor: 'rgba(255,255,255,0.22)' },
  filterCountText: { fontSize: 11, fontWeight: '800', color: C.ink },
  filterCountTextActive: { color: '#FFFFFF' },

  searchSortRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    minWidth: 220,
  },
  searchInput: { flex: 1, fontSize: 12, color: C.ink },
  sortBtn: {
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  sortBtnText: { fontSize: 12, fontWeight: '700', color: C.ink },
  refreshIconBtn: {
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    padding: 8,
    borderRadius: 8,
  },

  // 5 KPI Cards
  kpiRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpiCard: {
    flex: 1,
    minWidth: 185,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 12,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  kpiLabel: { fontSize: 11, fontWeight: '800', color: C.muted, letterSpacing: 0.4 },
  kpiVal: { fontSize: 24, fontWeight: '900', color: C.ink, marginTop: 4 },
  kpiIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Tickets Grid
  ticketsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, alignItems: 'flex-start' },
  ticketCard: {
    backgroundColor: C.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    overflow: 'hidden',
  },
  ticketHeader: {
    backgroundColor: C.surfaceAlt,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
    padding: 12,
    gap: 4,
  },
  ticketHeaderTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  ticketTitleWrap: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  ticketCode: { fontSize: 14, fontWeight: '900', color: C.ink },
  tablePill: { backgroundColor: C.ink, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  tablePillText: { fontSize: 11, fontWeight: '800', color: '#FFFFFF' },
  urgentBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: C.red,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  urgentBadgeText: { fontSize: 11, fontWeight: '800', color: '#FFFFFF' },
  elapsedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  elapsedPillText: { fontSize: 11, fontWeight: '700', color: C.muted },
  ticketMetaSub: { fontSize: 11, color: C.muted },

  ticketSubBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  ticketCountText: { fontSize: 12, fontWeight: '700', color: C.muted },
  batchCookBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: C.orangeSoft,
    borderColor: C.orangeBorder,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 7,
  },
  batchCookBtnText: { fontSize: 11, fontWeight: '800', color: C.orange },
  batchReadyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: C.ink,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 7,
  },
  batchReadyBtnText: { fontSize: 11, fontWeight: '800', color: '#FFFFFF' },
  allReadyHint: { fontSize: 11, fontWeight: '800', color: C.successText },

  ticketBody: { padding: 12, gap: 10 },
  dishCard: {
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 10,
    padding: 12,
    gap: 8,
  },
  dishCardTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 },
  dishName: { fontSize: 14, fontWeight: '800', color: C.ink },
  dishCategory: { fontSize: 11, color: C.muted },
  dishNote: { fontSize: 11, color: C.orange, fontWeight: '700', marginTop: 2 },
  itemStatusPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, borderWidth: 1 },
  pillPending: { backgroundColor: '#F3F4F6', borderColor: '#E5E7EB' },
  pillCooking: { backgroundColor: C.orangeSoft, borderColor: C.orangeBorder },
  pillReady: { backgroundColor: C.successBg, borderColor: C.successBorder },
  itemStatusText: { fontSize: 10, fontWeight: '800' },
  wasteTag: { fontSize: 11, color: C.muted, fontStyle: 'italic' },

  dishFooterReady: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  waitingServeText: { fontSize: 11, fontWeight: '700', color: C.successText },
  dishActionsWrap: { gap: 8 },
  dishSmallRow: { flexDirection: 'row', gap: 8 },
  priorityBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: C.orangeSoft,
    borderColor: C.orangeBorder,
    borderWidth: 1,
    paddingVertical: 7,
    borderRadius: 7,
  },
  priorityBtnActive: { backgroundColor: C.orange, borderColor: C.orange },
  priorityBtnText: { fontSize: 11, fontWeight: '800', color: C.orange },
  rejectBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: C.redSoft,
    borderColor: C.redBorder,
    borderWidth: 1,
    paddingVertical: 7,
    borderRadius: 7,
  },
  rejectBtnText: { fontSize: 11, fontWeight: '800', color: C.red },

  dishPrimaryRow: { flexDirection: 'row', gap: 8 },
  startCookBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: C.orange,
    paddingVertical: 10,
    borderRadius: 8,
  },
  startCookText: { fontSize: 12, fontWeight: '900', color: '#FFFFFF' },
  markReadyBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: C.ink,
    paddingVertical: 10,
    borderRadius: 8,
  },
  markReadyText: { fontSize: 12, fontWeight: '900', color: '#FFFFFF' },
  wasteOutlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: C.surfaceAlt,
    borderColor: C.border,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
  },
  wasteOutlineText: { fontSize: 11, fontWeight: '800', color: C.ink },

  emptyBox: {
    backgroundColor: C.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    padding: 40,
    alignItems: 'center',
    gap: 10,
  },
  emptyTitle: { fontSize: 16, fontWeight: '800', color: C.ink },
  mutedText: { fontSize: 13, color: C.muted, textAlign: 'center' },

  // Modals
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: C.surface,
    borderRadius: 14,
    padding: 18,
    gap: 12,
  },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  modalTitle: { fontSize: 16, fontWeight: '900', color: C.ink },
  modalSub: { fontSize: 12, color: C.muted },
  modalInput: {
    minHeight: 84,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 10,
    padding: 10,
    fontSize: 13,
    color: C.ink,
    textAlignVertical: 'top',
  },
  modalFooter: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8 },
  modalCancelBtn: {
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  modalCancelText: { fontSize: 13, fontWeight: '700', color: C.ink },
  modalRedBtn: { backgroundColor: C.red, borderRadius: 8, paddingHorizontal: 14, paddingVertical: 9 },
  modalOrangeBtn: { backgroundColor: C.orange, borderRadius: 8, paddingHorizontal: 14, paddingVertical: 9 },
  modalConfirmText: { fontSize: 13, fontWeight: '800', color: '#FFFFFF' },
  stockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    gap: 10,
  },
  stockName: { fontSize: 13, fontWeight: '800', color: C.ink },
  stockCat: { fontSize: 11, color: C.muted },
  stockToggleBtn: {
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: '#FAFAFA',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
  },
  stockToggleOff: { backgroundColor: C.red, borderColor: C.red },
  stockToggleText: { fontSize: 11, fontWeight: '800', color: C.ink },
})
