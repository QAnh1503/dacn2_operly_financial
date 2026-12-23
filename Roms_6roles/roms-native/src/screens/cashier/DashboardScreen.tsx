import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useNavigation } from '@react-navigation/native'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlertCircle,
  Banknote,
  BarChart3,
  Bell,
  Check,
  CheckCircle2,
  Clock3,
  CreditCard,
  Globe,
  History,
  LogIn,
  LogOut,
  Menu,
  QrCode,
  Receipt,
  RefreshCw,
  Scissors,
  Search,
  Send,
  Tag,
  UserRound,
  WalletCards,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react-native'

import QrMatrixSvg from '@/components/common/QrMatrixSvg'
import { ROUTES } from '@/constants/routes'
import { useCashierLocale } from '@/contexts/CashierLocaleContext'
import { useAuth } from '@/hooks/useAuth'
import { useSocketMultiple } from '@/hooks/useSocket'
import { getSocket } from '@/lib/socket'
import { API_BASE_URL } from '@/services/api.client'
import { attendanceService, type MyAttendanceRecord } from '@/services/modules/attendanceService'
import {
  billingService,
  type BillingBillDetail,
  type CashierSessionRecord,
} from '@/services/modules/billingService'
import { tableService } from '@/services/modules/tableService'
import { formatCustomerUSD } from '@/utils/formatCustomerUSD'

interface ReceiptDisplayItem {
  id: string
  name: string
  quantity: number
  unitPrice: number
}

const C = {
  headerBg: '#171717',
  headerSurface: '#262626',
  headerBorder: '#404040',
  white: '#FFFFFF',
  bg: '#F8F7F5',
  surfaceMuted: '#F3F4F6',
  ink: '#171717',
  textSecondary: '#57534E',
  muted: '#6B7280',
  border: '#E5E7E8',
  borderStrong: '#D1D5DB',
  orange: '#D95D16',
  orangeDark: '#B9470C',
  orangeSoft: '#FFF7ED',
  orangeBorder: '#FDBA74',
  red: '#DC2626',
  redSoft: '#FEF2F2',
  redBorder: '#FECACA',
  success: '#15803D',
  successSoft: '#F0FDF4',
  successBorder: '#BBF7D0',
  warn: '#B45309',
  warnSoft: '#FFFBEB',
  warnBorder: '#FDE68A',
}

type PaymentTab = 'CASH' | 'CARD' | 'BANK_TRANSFER' | 'E_WALLET'
type SplitTab = 'EQUAL' | 'BY_ITEM'
type QueueFilterTab = 'ALL_OPEN' | 'PAYMENT_REQUESTED' | 'ACTIVE' | 'PAID'

function billRemainingDue(bill: { finalAmount: number | string; payments?: { amountPaid: number | string; changeAmount: number | string; status: string }[] }): number {
  const finalAmt = Number(bill.finalAmount) || 0
  const collected = (bill.payments ?? []).reduce((sum, p) => {
    const paid = Number(p.amountPaid) || 0
    const change = Number(p.changeAmount) || 0
    if (p.status === 'SUCCESS') return sum + Math.max(0, paid - change)
    if (p.status === 'PENDING') return sum + paid
    return sum
  }, 0)
  return Math.max(0, Number((finalAmt - collected).toFixed(2)))
}

function extractApiError(err: unknown, fallback: string): string {
  if (!err || typeof err !== 'object') return fallback
  const e = err as {
    code?: string
    friendlyMessage?: string
    response?: { status?: number; data?: { message?: string | string[] } }
    message?: string
  }
  if (e.friendlyMessage) return e.friendlyMessage
  const msg = e.response?.data?.message
  if (Array.isArray(msg) && msg.length) return msg.join(', ')
  if (typeof msg === 'string' && msg.trim()) return msg.trim()
  if (!e.response && (e.code === 'ERR_NETWORK' || e.message === 'Network Error')) {
    return `Không kết nối được tới máy chủ backend (${API_BASE_URL}) hoặc yêu cầu bị chặn CORS.`
  }
  if (typeof e.message === 'string' && e.message.trim()) return e.message.trim()
  return fallback
}

function generateUuidV4(): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID()
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    const v = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

function formatTimeShort(iso: string | null | undefined, isEnglish: boolean): string {
  if (!iso) return '--:--'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '--:--'
  return d.toLocaleTimeString(isEnglish ? 'en-US' : 'vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatDateTimeShort(iso: string | null | undefined, isEnglish: boolean): string {
  if (!iso) return '--'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '--'
  return d.toLocaleString(isEnglish ? 'en-US' : 'vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function DashboardScreen() {
  const navigation = useNavigation<any>()
  const { width } = useWindowDimensions()
  const { user, logout } = useAuth()
  const { locale, toggleLocale, isEnglish, t } = useCashierLocale()
  const queryClient = useQueryClient()

  const isDesktop = width >= 1024

  const [nowClock, setNowClock] = useState(() => new Date())
  const [socketConnected, setSocketConnected] = useState(() => getSocket().connected)
  const [queueFilter, setQueueFilter] = useState<QueueFilterTab>('ALL_OPEN')
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedFloor, setSelectedFloor] = useState<number | null>(null)
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null)
  const [selectionCleared, setSelectionCleared] = useState(false)
  const [selectedBillId, setSelectedBillId] = useState<string | null>(null)

  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)
  const [paymentAlertBanner, setPaymentAlertBanner] = useState<{ sessionId: string; tableNumber: string } | null>(null)

  // Member lookup
  const [memberPhone, setMemberPhone] = useState('')
  const [memberResult, setMemberResult] = useState<{
    checkedPhone: string
    found: boolean
    member: {
      id: string
      fullName: string
      phone: string
      email: string | null
      orderCount: number
      reservationCount: number
      isVip: boolean
    } | null
  } | null>(null)

  // Promotion input
  const [promoCodeInput, setPromoCodeInput] = useState('')

  // Modals
  const [mobileMenuVisible, setMobileMenuVisible] = useState(false)
  const [historyVisible, setHistoryVisible] = useState(false)
  const [discountModalVisible, setDiscountModalVisible] = useState(false)
  const [discountType, setDiscountType] = useState<'CANCEL_ITEM' | 'DISCOUNT_OVERRIDE'>('DISCOUNT_OVERRIDE')
  const [discountPct, setDiscountPct] = useState('20')
  const [discountReasonPreset, setDiscountReasonPreset] = useState('Khách mời VIP của Chủ nhà hàng')
  const [discountUrgency, setDiscountUrgency] = useState<'MEDIUM' | 'HIGH' | 'URGENT'>('HIGH')
  const [discountContextNote, setDiscountContextNote] = useState('')

  const [splitModalVisible, setSplitModalVisible] = useState(false)
  const [splitTab, setSplitTab] = useState<SplitTab>('EQUAL')
  const [splitGuestCount, setSplitGuestCount] = useState('2')
  const [splitItemQtys, setSplitItemQtys] = useState<Record<string, string>>({})

  const [paymentModalVisible, setPaymentModalVisible] = useState(false)
  const [paymentTab, setPaymentTab] = useState<PaymentTab>('CASH')
  const [cashTenderInput, setCashTenderInput] = useState('')
  const [transferRefInput, setTransferRefInput] = useState('')
  const [receivingAccInput, setReceivingAccInput] = useState('ROMS-COUNTER-01')
  const [walletProvider, setWalletProvider] = useState<'MOMO' | 'ZALOPAY' | 'VNPAY'>('MOMO')
  const idempotencyKeyRef = useRef('')

  const [receiptData, setReceiptData] = useState<{
    bill: BillingBillDetail
    sessionId: string
    sessionCode: string
    orderCodes: string
    tableLabel: string
    customerName: string
    cashierName: string
    paidAtIso: string
    paymentMethodLabel: string
    paymentStatusLabel: string
    amountPaid: number
    changeAmount: number
    closed: boolean
    items: ReceiptDisplayItem[]
    qrValue: string
  } | null>(null)

  useEffect(() => {
    const id = setInterval(() => setNowClock(new Date()), 30_000)
    return () => clearInterval(id)
  }, [])

  // Backend Queries
  const sessionsQuery = useQuery({
    queryKey: ['cashier', 'sessions'],
    queryFn: () => billingService.getCashierSessions(true),
    refetchInterval: socketConnected ? 15_000 : 8_000,
    retry: 1,
  })
  const billsQuery = useQuery({
    queryKey: ['cashier', 'bills-history'],
    queryFn: billingService.getHistory,
    refetchInterval: 15_000,
    retry: 1,
  })
  const attendanceQuery = useQuery({
    queryKey: ['cashier', 'attendance-me'],
    queryFn: attendanceService.getMine,
    refetchInterval: 60_000,
    retry: 1,
  })

  const refreshAll = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ['cashier', 'sessions'] }),
      queryClient.invalidateQueries({ queryKey: ['cashier', 'bills-history'] }),
      queryClient.invalidateQueries({ queryKey: ['cashier', 'attendance-me'] }),
      queryClient.invalidateQueries({ queryKey: ['cashier', 'bill-detail'] }),
      queryClient.invalidateQueries({ queryKey: ['cashier', 'eligible-promotions'] }),
    ])

  useEffect(() => {
    const sock = getSocket()
    const onConnect = () => {
      setSocketConnected(true)
      void refreshAll()
    }
    const onDisconnect = () => setSocketConnected(false)
    const onConnectError = () => setSocketConnected(false)
    sock.on('connect', onConnect)
    sock.on('disconnect', onDisconnect)
    sock.on('connect_error', onConnectError)
    return () => {
      sock.off('connect', onConnect)
      sock.off('disconnect', onDisconnect)
      sock.off('connect_error', onConnectError)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useSocketMultiple([
    { name: 'tables:updated', handler: () => void refreshAll() },
    { name: 'order:new', handler: () => void refreshAll() },
    { name: 'order:item-updated', handler: () => void refreshAll() },
    { name: 'order:ready', handler: () => void refreshAll() },
    { name: 'order:served', handler: () => void refreshAll() },
    {
      name: 'waiter:payment-requested',
      handler: (payload: any) => {
        void refreshAll()
        if (payload?.sessionId) {
          setPaymentAlertBanner({
            sessionId: String(payload.sessionId),
            tableNumber: String(payload.tableNumber || '—'),
          })
        }
      },
    },
    { name: 'waiter:assistance-acknowledged', handler: () => void refreshAll() },
    { name: 'bill:updated', handler: () => void refreshAll() },
    { name: 'bill:paid', handler: () => void refreshAll() },
    { name: 'connect', handler: () => void refreshAll() },
  ])

  const allSessions = useMemo<CashierSessionRecord[]>(
    () => (Array.isArray(sessionsQuery.data) ? sessionsQuery.data : []),
    [sessionsQuery.data],
  )
  const allBills = useMemo(
    () => (Array.isArray(billsQuery.data) ? billsQuery.data : []),
    [billsQuery.data],
  )

  const openSessionsCount = useMemo(
    () => allSessions.filter((s) => s.queueState !== 'PAID').length,
    [allSessions],
  )
  const paymentRequestedList = useMemo(
    () => allSessions.filter((s) => s.queueState === 'PAYMENT_REQUESTED'),
    [allSessions],
  )
  const activeServingList = useMemo(
    () => allSessions.filter((s) => s.queueState === 'ACTIVE'),
    [allSessions],
  )
  const paidSessionsList = useMemo(
    () => allSessions.filter((s) => s.queueState === 'PAID'),
    [allSessions],
  )

  const availableFloors = useMemo(
    () =>
      [...new Set(allSessions.map((s) => s.table?.floor).filter((f): f is number => Number.isFinite(f)))].sort(
        (a, b) => a - b,
      ),
    [allSessions],
  )

  const filteredQueue = useMemo(() => {
    const q = searchTerm.trim().toLowerCase()
    const base =
      queueFilter === 'PAYMENT_REQUESTED'
        ? paymentRequestedList
        : queueFilter === 'ACTIVE'
          ? activeServingList
          : queueFilter === 'PAID'
            ? paidSessionsList
            : allSessions.filter((s) => s.queueState !== 'PAID')

    return base
      .filter((s) => {
        const matchFloor = selectedFloor === null || s.table?.floor === selectedFloor
        const matchSearch =
          !q ||
          (s.table?.tableNumber ?? '').toLowerCase().includes(q) ||
          s.sessionCode.toLowerCase().includes(q) ||
          (s.customerName ?? '').toLowerCase().includes(q) ||
          s.orders.some((o) => o.orderCode.toLowerCase().includes(q))
        return matchFloor && matchSearch
      })
      .sort((a, b) => {
        // Prioritize payment requests first, then newest session
        if (a.paymentRequested !== b.paymentRequested) return a.paymentRequested ? -1 : 1
        return new Date(b.startTime).getTime() - new Date(a.startTime).getTime()
      })
  }, [activeServingList, allSessions, paidSessionsList, paymentRequestedList, queueFilter, searchTerm, selectedFloor])

  const activeSession = useMemo(() => {
    if (selectionCleared) return null
    if (selectedSessionId) {
      const preserved = allSessions.find((s) => s.sessionId === selectedSessionId)
      if (preserved && (queueFilter === 'PAID' || preserved.queueState !== 'PAID')) {
        return preserved
      }
    }
    return filteredQueue[0] ?? null
  }, [allSessions, filteredQueue, queueFilter, selectedSessionId, selectionCleared])

  const targetBillSummary = useMemo(() => {
    if (!activeSession || !activeSession.bills.length) return null
    if (selectedBillId) {
      const exact = activeSession.bills.find((b) => b.id === selectedBillId)
      if (exact) return exact
    }
    return (
      activeSession.bills.find((b) => b.status === 'UNPAID' || b.status === 'PARTIALLY_PAID') ??
      activeSession.bills[0]
    )
  }, [activeSession, selectedBillId])

  const billDetailQuery = useQuery({
    queryKey: ['cashier', 'bill-detail', targetBillSummary?.id ?? null],
    queryFn: () => billingService.getBillDetail(targetBillSummary!.id),
    enabled: Boolean(targetBillSummary?.id),
    refetchInterval: 15_000,
  })

  const eligiblePromosQuery = useQuery({
    queryKey: ['cashier', 'eligible-promotions', activeSession?.sessionId ?? null],
    queryFn: () => billingService.getEligiblePromotions(activeSession!.sessionId),
    enabled: Boolean(activeSession?.sessionId) && activeSession?.queueState !== 'PAID',
    staleTime: 20_000,
  })

  const activeBill = billDetailQuery.data ?? null

  // Attendance & shift revenue
  const attendanceRecords = useMemo(
    () => (Array.isArray(attendanceQuery.data) ? attendanceQuery.data : []),
    [attendanceQuery.data],
  )
  const activeShift = attendanceRecords.find(
    (r: MyAttendanceRecord) => Boolean(r.checkInTime) && !r.checkOutTime,
  )

  const paidBillsToday = useMemo(() => {
    const today = new Date()
    return allBills.filter((b) => {
      if (b.status !== 'PAID') return false
      const d = new Date(b.updatedAt || b.createdAt)
      return (
        d.getFullYear() === today.getFullYear() &&
        d.getMonth() === today.getMonth() &&
        d.getDate() === today.getDate()
      )
    })
  }, [allBills])

  const todayRevenue = useMemo(
    () => paidBillsToday.reduce((sum, b) => sum + (Number(b.finalAmount) || 0), 0),
    [paidBillsToday],
  )

  // Summary numbers for active selection
  const displaySubtotal = activeBill
    ? Number(activeBill.subtotalAmount || 0)
    : (activeSession?.subtotal ?? 0)
  const displayDiscount = activeBill ? Number(activeBill.discountAmount || 0) : 0
  const displayFinalAmount = activeBill ? Number(activeBill.finalAmount || 0) : displaySubtotal
  const displayRemainingDue = activeBill ? billRemainingDue(activeBill) : displayFinalAmount

  // Mutations
  const checkInMutation = useMutation({
    mutationFn: attendanceService.checkIn,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['cashier', 'attendance-me'] })
      setNotice({ type: 'ok', text: t('Đã ghi nhận vào ca thu ngân.', 'Shift check-in recorded.') })
    },
    onError: (e) => setNotice({ type: 'err', text: extractApiError(e, t('Không thể check-in ca.', 'Could not check in.')) }),
  })

  const checkOutMutation = useMutation({
    mutationFn: (id: string) => attendanceService.checkOut(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['cashier', 'attendance-me'] })
      setNotice({ type: 'ok', text: t('Đã kết thúc ca làm việc.', 'Shift check-out recorded.') })
    },
    onError: (e) => setNotice({ type: 'err', text: extractApiError(e, t('Không thể kết ca.', 'Could not check out.')) }),
  })

  const lookupMemberMutation = useMutation({
    mutationFn: (phone: string) => tableService.lookupMemberByPhone(phone),
    onSuccess: (res, phone) => {
      setMemberResult({ checkedPhone: phone, found: res.found, member: res.member })
    },
    onError: (e) => setNotice({ type: 'err', text: extractApiError(e, t('Không thể tra cứu thành viên.', 'Member lookup failed.')) }),
  })

  const ensureActiveBill = async (): Promise<BillingBillDetail> => {
    if (activeBill && activeBill.status !== 'PAID' && activeBill.status !== 'VOIDED') {
      return activeBill
    }
    if (!activeSession) throw new Error(t('Vui lòng chọn phiên bàn để thanh toán.', 'Please select a session.'))
    if (activeSession.queueState === 'PAID') {
      throw new Error(t('Phiên bàn này đã được thanh toán và đóng.', 'This session is already paid and closed.'))
    }
    const ensured = await billingService.ensureForSession(activeSession.sessionId)
    setSelectedBillId(ensured.id)
    await refreshAll()
    return ensured
  }

  const formatPaymentMethodLabel = (method: string, txCode?: string | null) => {
    if (method === 'CASH') return t('Tiền mặt (CASH)', 'Cash (CASH)')
    const upperCode = (txCode || '').toUpperCase()
    if (method === 'CARD' || upperCode.startsWith('POS-')) return t('Thẻ / Máy quẹt POS', 'Card / POS')
    if (upperCode.startsWith('QR-')) return t('Chuyển khoản QR', 'QR Bank Transfer')
    if (upperCode.startsWith('ZALOPAY')) return 'ZaloPay (E-Wallet)'
    if (method === 'MOMO' || upperCode.startsWith('MOMO')) return 'Ví MoMo (MOMO)'
    if (method === 'VNPAY' || upperCode.startsWith('VNPAY')) return 'VNPay (VNPAY)'
    return method
  }

  const buildReceiptState = (
    bill: BillingBillDetail,
    session: CashierSessionRecord | null,
    override?: { methodLabel?: string; amountPaid?: number; changeAmount?: number; paidAtIso?: string },
  ) => {
    const latestSuccess =
      [...(bill.payments ?? [])].reverse().find((p) => p.status === 'SUCCESS') ?? bill.payments?.[0]
    const tableNum = String(session?.table?.tableNumber ?? bill.session?.table?.tableNumber ?? '—')
    const tableLabel = session?.mergeGroup
      ? `${tableNum} (${t('Ghép:', 'Merged:')} ${session.mergeGroup.tableNumbers.join('+')})`
      : tableNum
    const sessionCode = session?.sessionCode || bill.session?.sessionCode || '—'
    const orderCodes = session?.orders?.length ? session.orders.map((o) => o.orderCode).join(', ') : '—'
    const items: ReceiptDisplayItem[] = Array.isArray(bill.receiptLines)
      ? bill.receiptLines.map((line, idx) => ({
          id: `${bill.id}-line-${idx}`,
          name: line.menuItem?.name || '—',
          quantity: Number(line.quantity || 0),
          unitPrice: Number(line.unitPrice || 0),
        }))
      : bill.receiptLines === null
        ? []
        : (session?.items ?? []).map((it) => ({
            id: it.id,
            name: it.name,
            quantity: it.quantity,
            unitPrice: it.unitPrice,
          }))
    const paidTotal =
      override?.amountPaid ??
      (bill.payments?.length
        ? bill.payments.reduce((s, p) => (p.status === 'SUCCESS' ? s + Number(p.amountPaid || 0) : s), 0)
        : Number(bill.finalAmount || 0))
    const changeTotal =
      override?.changeAmount ??
      (bill.payments?.length
        ? bill.payments.reduce((s, p) => (p.status === 'SUCCESS' ? s + Number(p.changeAmount || 0) : s), 0)
        : 0)
    const methodLabel =
      override?.methodLabel ??
      formatPaymentMethodLabel(latestSuccess?.paymentMethod || 'CASH', latestSuccess?.transactionCode)
    const paidAtIso = override?.paidAtIso ?? latestSuccess?.createdAt ?? bill.updatedAt ?? bill.createdAt
    const qrValue = `ROMS-EINVOICE|BILL:${bill.billCode}|SESSION:${sessionCode}|AMT:${Number(bill.finalAmount || 0).toFixed(2)}|USD`

    return {
      bill,
      sessionId: bill.sessionId || session?.sessionId || '',
      sessionCode,
      orderCodes,
      tableLabel,
      customerName: session?.customerName || t('Khách tại bàn', 'Walk-in guest'),
      cashierName: bill.cashier?.fullName || user?.fullName || '—',
      paidAtIso,
      paymentMethodLabel: methodLabel,
      paymentStatusLabel: t('ĐÃ THANH TOÁN THÀNH CÔNG', 'PAID SUCCESSFULLY'),
      amountPaid: paidTotal,
      changeAmount: changeTotal,
      closed: session?.sessionStatus === 'CLOSED',
      items,
      qrValue,
    }
  }

  const applyPromoMutation = useMutation({
    mutationFn: async (code: string) => {
      const bill = await ensureActiveBill()
      return billingService.applyPromotion(bill.id, code.trim())
    },
    onSuccess: async (_bill, code) => {
      setPromoCodeInput('')
      await refreshAll()
      setNotice({ type: 'ok', text: t(`Đã áp dụng mã khuyến mãi ${code.toUpperCase()}.`, `Applied promo ${code.toUpperCase()}.`) })
    },
    onError: (e) => setNotice({ type: 'err', text: extractApiError(e, t('Không thể áp dụng mã khuyến mãi.', 'Promotion cannot be applied.')) }),
  })

  const requestDiscountMutation = useMutation({
    mutationFn: async () => {
      const bill = await ensureActiveBill()
      const pct = Number(discountPct)
      if (!Number.isFinite(pct) || pct <= 0 || pct > 100) {
        throw new Error(t('Mức giảm giá phải từ 1% đến 100%.', 'Discount percentage must be 1-100%.'))
      }
      const prefix = discountType === 'CANCEL_ITEM' ? '[HỦY MÓN]' : `[VƯỢT HẠN MỨC · ${discountUrgency}]`
      const reason = `${prefix} ${discountReasonPreset}${discountContextNote.trim() ? ` — ${discountContextNote.trim()}` : ''}`
      return billingService.requestDiscount(bill.id, pct, reason)
    },
    onSuccess: async () => {
      setDiscountModalVisible(false)
      setDiscountContextNote('')
      await refreshAll()
      setNotice({
        type: 'ok',
        text: t('Đã gửi yêu cầu tới hàng đợi Quản lý phê duyệt.', 'Discount approval request sent to Manager.'),
      })
    },
    onError: (e) => setNotice({ type: 'err', text: extractApiError(e, t('Không gửi được yêu cầu.', 'Could not submit request.')) }),
  })

  const applyApprovedDiscountMutation = useMutation({
    mutationFn: async ({ billId, requestId }: { billId: string; requestId: string }) =>
      billingService.applyDiscountRequest(billId, requestId),
    onSuccess: async () => {
      await refreshAll()
      setNotice({ type: 'ok', text: t('Đã áp dụng mức giảm giá đã được Quản lý duyệt.', 'Applied Manager-approved discount.') })
    },
    onError: (e) => setNotice({ type: 'err', text: extractApiError(e, t('Không thể áp dụng mức giảm.', 'Could not apply discount.')) }),
  })

  const splitBillMutation = useMutation({
    mutationFn: async () => {
      const bill = await ensureActiveBill()
      const rem = billRemainingDue(bill)
      if (rem <= 0) throw new Error(t('Hóa đơn không còn số dư để tách.', 'No remaining balance to split.'))
      if (splitTab === 'EQUAL') {
        const count = Number(splitGuestCount)
        if (!Number.isInteger(count) || count < 2 || count > 20) {
          throw new Error(t('Số lượng khách chia đều phải từ 2 đến 20.', 'Guest count must be 2 to 20.'))
        }
        const totalCents = Math.round(rem * 100)
        const base = Math.floor(totalCents / count)
        const parts = Array.from({ length: count }, (_, idx) => {
          const cents = idx === 0 ? totalCents - base * (count - 1) : base
          return { amount: Number((cents / 100).toFixed(2)), discountAmount: 0 }
        })
        return billingService.splitBill(bill.id, parts)
      }

      if (!activeSession) throw new Error('Không tìm thấy phiên bàn.')
      let chosenTotal = 0
      for (const line of activeSession.items) {
        const raw = (splitItemQtys[line.id] ?? '').trim()
        if (!raw || raw === '0') continue
        const q = Number(raw)
        if (!Number.isInteger(q) || q < 1 || q > line.quantity) {
          throw new Error(t(`Số lượng tách của ${line.name} không hợp lệ (tối đa ${line.quantity}).`, `Invalid split quantity for ${line.name}.`))
        }
        chosenTotal += q * line.unitPrice
      }
      const part1 = Number(chosenTotal.toFixed(2))
      const part2 = Number((rem - part1).toFixed(2))
      if (part1 <= 0 || part2 <= 0) {
        throw new Error(t('Phần tách và phần còn lại đều phải lớn hơn $0.00.', 'Split amount and remaining balance must both exceed $0.00.'))
      }
      return billingService.splitBill(bill.id, [
        { amount: part1, discountAmount: 0 },
        { amount: part2, discountAmount: 0 },
      ])
    },
    onSuccess: async (res) => {
      setSplitModalVisible(false)
      const firstChild = res.children?.[0]
      if (firstChild) {
        setSelectedBillId(firstChild.id)
      }
      await refreshAll()
      if (firstChild) {
        setCashTenderInput(Number(firstChild.finalAmount).toFixed(2))
        idempotencyKeyRef.current = generateUuidV4()
        setPaymentTab('CASH')
        setPaymentModalVisible(true)
      }
      setNotice({ type: 'ok', text: t('Đã tách hóa đơn trên hệ thống thành công.', 'Bill split successfully.') })
    },
    onError: (e) => setNotice({ type: 'err', text: extractApiError(e, t('Không thể tách hóa đơn.', 'Split failed.')) }),
  })

  const confirmPaymentMutation = useMutation({
    mutationFn: async () => {
      const bill = await ensureActiveBill()
      const due = billRemainingDue(bill)
      if (bill.status === 'PAID' || due <= 0) {
        throw new Error(t('Hóa đơn này đã thanh toán đủ, không thể thanh toán lại.', 'This bill is already paid.'))
      }

      const key = idempotencyKeyRef.current || generateUuidV4()

      if (paymentTab === 'CASH') {
        const tender = Number(cashTenderInput)
        if (!Number.isFinite(tender) || tender < due) {
          throw new Error(
            t(
              `Số tiền khách đưa phải >= ${formatCustomerUSD(due)}.`,
              `Tendered cash must be >= ${formatCustomerUSD(due)}.`,
            ),
          )
        }
        const payment = await billingService.recordCashPayment(bill.id, Number(tender.toFixed(2)), key)
        if (payment.status !== 'SUCCESS') {
          throw new Error(t('Backend chưa xác nhận giao dịch tiền mặt thành công.', 'Cash payment was not confirmed.'))
        }
        const latestBill = await billingService.getBillDetail(bill.id)
        return {
          bill: latestBill,
          payment,
          methodLabel: formatPaymentMethodLabel('CASH'),
          amountPaid: Number(payment.amountPaid ?? tender),
          changeAmount: Number(payment.changeAmount ?? 0),
        }
      }

      const channelPrefix =
        paymentTab === 'E_WALLET' ? walletProvider : paymentTab === 'CARD' ? 'POS' : 'QR'
      const txRef =
        transferRefInput.trim() ||
        `${channelPrefix}-${bill.billCode.slice(-6)}-${Date.now().toString().slice(-4)}`
      const acc =
        receivingAccInput.trim() ||
        (paymentTab === 'E_WALLET'
          ? `ROMS-${walletProvider}`
          : paymentTab === 'CARD'
            ? 'ROMS-POS-01'
            : 'ROMS-QR-01')
      const backendMethod: 'VNPAY' | 'MOMO' =
        paymentTab === 'E_WALLET' && walletProvider !== 'VNPAY' ? 'MOMO' : 'VNPAY'

      const payment = await billingService.recordDirectPayment(
        bill.id,
        {
          paymentMethod: backendMethod,
          amountPaid: Number(due.toFixed(2)),
          transactionCode: txRef,
          receivingAccount: acc,
        },
        key,
      )
      if (payment.status !== 'SUCCESS') {
        throw new Error(
          t('Giao dịch chưa được backend xác nhận thành công.', 'Payment was not confirmed by backend.'),
        )
      }
      const latestBill = await billingService.getBillDetail(bill.id)
      return {
        bill: latestBill,
        payment,
        methodLabel: formatPaymentMethodLabel(backendMethod, txRef),
        amountPaid: Number(payment.amountPaid ?? due),
        changeAmount: Number(payment.changeAmount ?? 0),
      }
    },
    onSuccess: async (res) => {
      idempotencyKeyRef.current = ''
      setPaymentModalVisible(false)
      await refreshAll()
      const matchedSession =
        allSessions.find((s) => s.sessionId === res.bill.sessionId) ?? activeSession ?? null
      setReceiptData(
        buildReceiptState(res.bill, matchedSession, {
          methodLabel: res.methodLabel,
          amountPaid: res.amountPaid,
          changeAmount: res.changeAmount,
          paidAtIso: res.payment.createdAt,
        }),
      )
      setNotice({
        type: 'ok',
        text:
          res.bill.status === 'PAID'
            ? t(
                'Thanh toán thành công! Vui lòng kiểm tra hóa đơn điện tử và nhấn "Hoàn tất & Chọn bàn khác" để kết thúc phiên bàn.',
                'Payment confirmed! Review the electronic receipt and tap "Complete & Pick Next Table" to finish session.',
              )
            : t('Đã ghi nhận thanh toán thành công.', 'Payment recorded successfully.'),
      })
    },
    onError: (e) => setNotice({ type: 'err', text: extractApiError(e, t('Thanh toán thất bại.', 'Payment failed.')) }),
  })

  const completeSessionMutation = useMutation({
    mutationFn: async (billId: string) => {
      const latestBill = await billingService.getBillDetail(billId)
      if (latestBill.status !== 'PAID' || billRemainingDue(latestBill) > 0) {
        throw new Error(
          t('Hóa đơn chưa thanh toán đủ nên chưa thể kết thúc phiên bàn.', 'Bill must be fully paid before closing session.'),
        )
      }
      if (latestBill.session?.status !== 'CLOSED') {
        await billingService.closeBill(billId)
      }
      return latestBill
    },
    onSuccess: async (closedBill) => {
      setReceiptData(null)
      if (paymentAlertBanner?.sessionId === closedBill.sessionId) {
        setPaymentAlertBanner(null)
      }
      setSelectedBillId(null)
      setSelectedSessionId(null)
      setSelectionCleared(true)
      await refreshAll()
      setNotice({
        type: 'ok',
        text: t(
          'Đã hoàn tất thanh toán, giải phóng bàn và gửi thông báo cho khách hàng. Mời chọn bàn tiếp theo.',
          'Session completed, table released, and customer notified. Select the next table.',
        ),
      })
    },
    onError: async (e) => {
      await refreshAll()
      setReceiptData(null)
      setNotice({
        type: 'err',
        text: extractApiError(
          e,
          t(
            'Chưa thể kết thúc phiên bàn (kiểm tra các hóa đơn tách còn lại nếu có).',
            'Could not complete session (check remaining split bills if any).',
          ),
        ),
      })
    },
  })

  const openPaymentModal = async () => {
    if (!activeSession || activeSession.queueState === 'PAID') return
    try {
      const bill = await ensureActiveBill()
      const rem = billRemainingDue(bill)
      setCashTenderInput(rem.toFixed(2))
      setTransferRefInput('')
      idempotencyKeyRef.current = generateUuidV4()
      setPaymentTab('CASH')
      setPaymentModalVisible(true)
    } catch (e) {
      setNotice({
        type: 'err',
        text: extractApiError(
          e,
          t('Chưa thể tạo hóa đơn (cần toàn bộ món đã phục vụ xong trước khi chốt bill).', 'Cannot create bill until all items are served.'),
        ),
      })
    }
  }

  const parsedCash = Number(cashTenderInput)
  const cashChange = Number.isFinite(parsedCash) ? Math.max(0, parsedCash - displayRemainingDue) : 0
  const hasApiError = sessionsQuery.isError || billsQuery.isError
  const isPaidView = activeSession?.queueState === 'PAID'

  const alertAndNoticeBanners = (
    <>
      {/* REALTIME PAYMENT CALL BANNER */}
      {paymentAlertBanner ? (
        <View style={styles.paymentCallAlertBar}>
          <Pressable
            style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 }}
            onPress={() => {
              setSelectionCleared(false)
              setQueueFilter('PAYMENT_REQUESTED')
              setSelectedSessionId(paymentAlertBanner.sessionId)
              setSelectedBillId(null)
              setPaymentAlertBanner(null)
            }}
          >
            <Bell size={15} color="#FFFFFF" />
            <Text style={styles.paymentCallAlertText}>
              {t(
                `Bàn ${paymentAlertBanner.tableNumber} vừa gửi yêu cầu thanh toán! Nhấn để mở hóa đơn.`,
                `Table ${paymentAlertBanner.tableNumber} just requested payment! Tap to open.`,
              )}
            </Text>
          </Pressable>
          <Pressable onPress={() => setPaymentAlertBanner(null)}>
            <X size={16} color="#FFFFFF" />
          </Pressable>
        </View>
      ) : null}

      {/* API ERROR BANNER */}
      {hasApiError ? (
        <View style={[styles.noticeBar, styles.noticeBarErr]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
            <AlertCircle size={16} color={C.red} />
            <Text style={[styles.noticeBarText, { color: C.red }]}>
              {t('Lỗi tải dữ liệu từ backend:', 'Backend data error:')}{' '}
              {extractApiError(sessionsQuery.error ?? billsQuery.error, t('Không thể kết nối máy chủ.', 'Server unreachable.'))}
            </Text>
          </View>
          <Pressable onPress={() => void refreshAll()} style={styles.retryPillBtn}>
            <Text style={styles.retryPillText}>{t('Tải lại', 'Retry')}</Text>
          </Pressable>
        </View>
      ) : null}

      {notice ? (
        <View style={[styles.noticeBar, notice.type === 'err' && styles.noticeBarErr]}>
          <Text style={[styles.noticeBarText, notice.type === 'err' && { color: C.red }]}>{notice.text}</Text>
          <Pressable onPress={() => setNotice(null)}>
            <X size={16} color={notice.type === 'err' ? C.red : C.success} />
          </Pressable>
        </View>
      ) : null}
    </>
  )

  const queueListContent = sessionsQuery.isLoading ? (
    <ActivityIndicator color={C.orange} style={{ marginTop: 24 }} />
  ) : sessionsQuery.isError ? (
    <View style={[styles.emptyCard, { backgroundColor: C.redSoft }]}>
      <Text style={[styles.emptyText, { color: C.red, fontWeight: '700' }]}>
        {t('Không tải được danh sách phiên bàn từ backend.', 'Failed to load sessions from backend.')}
      </Text>
      <Pressable onPress={() => void refreshAll()} style={[styles.retryPillBtn, { marginTop: 8 }]}>
        <Text style={styles.retryPillText}>{t('Tải lại', 'Retry')}</Text>
      </Pressable>
    </View>
  ) : filteredQueue.length === 0 ? (
    <View style={styles.emptyCard}>
      <Text style={styles.emptyText}>
        {queueFilter === 'PAYMENT_REQUESTED'
          ? t('Hiện chưa có bàn nào đang yêu cầu thanh toán.', 'No tables requesting payment right now.')
          : queueFilter === 'PAID'
            ? t('Chưa có phiên bàn đã thanh toán gần đây.', 'No recently paid sessions.')
            : t('Hiện không có phiên bàn nào đang hoạt động.', 'No active dining sessions.')}
      </Text>
    </View>
  ) : (
    filteredQueue.map((sess) => {
      const selected = activeSession?.sessionId === sess.sessionId
      const firstOrder = sess.orders[0]
      return (
        <Pressable
          key={sess.sessionId}
          onPress={() => {
            setSelectionCleared(false)
            setSelectedSessionId(sess.sessionId)
            setSelectedBillId(null)
            setPromoCodeInput('')
          }}
          style={[
            styles.queueCard,
            sess.paymentRequested && styles.queueCardPayRequested,
            selected && styles.queueCardSelected,
          ]}
        >
          <View style={styles.queueCardTop}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
              <Text style={styles.queueTableName}>
                {t('Bàn', 'Table')} {sess.table?.tableNumber || '—'}
              </Text>
              <View style={styles.floorTag}>
                <Text style={styles.floorTagText}>
                  {t(`Tầng ${sess.table?.floor ?? 1}`, `F${sess.table?.floor ?? 1}`)}
                </Text>
              </View>
            </View>
            <Text style={styles.queueItemCount}>
              {sess.totalItemCount} {t('món', 'items')} · {formatTimeShort(sess.startTime, isEnglish)}
            </Text>
          </View>

          <Text style={styles.queueOrderCode} numberOfLines={1}>
            {sess.sessionCode}
            {firstOrder ? ` · ${firstOrder.orderCode}` : ''}
            {sess.customerName ? ` · ${sess.customerName}` : ''}
          </Text>

          <View style={styles.queueCardBottom}>
            <Text style={styles.queueAmount}>{formatCustomerUSD(sess.subtotal)}</Text>
            {sess.queueState === 'PAID' ? (
              <View style={styles.servedPill}>
                <Text style={styles.servedPillText}>{t('Đã thanh toán', 'Paid')}</Text>
              </View>
            ) : sess.paymentStatus === 'PAID' ? (
              <View style={styles.servedPill}>
                <Text style={styles.servedPillText}>{t('Đã thu · Chờ hoàn tất', 'Paid · Ready to close')}</Text>
              </View>
            ) : sess.paymentRequested ? (
              <View style={styles.payCallPill}>
                <Text style={styles.payCallPillText}>
                  {t('Đang yêu cầu thanh toán', 'Payment requested')}
                </Text>
              </View>
            ) : (
              <View style={[styles.servedPill, !sess.allServed && styles.servingPill]}>
                <Text style={[styles.servedPillText, !sess.allServed && { color: C.orangeDark }]}>
                  {sess.allServed
                    ? t('✓ Đã lên đủ món', '✓ All served')
                    : t('Đang phục vụ', 'Serving')}
                </Text>
              </View>
            )}
          </View>

          {sess.paymentRequested && sess.queueState !== 'PAID' && sess.waiterAcknowledged ? (
            <Text style={styles.ackMetaText}>
              {t('✓ Phục vụ đã tiếp nhận yêu cầu', '✓ Waiter acknowledged')}
            </Text>
          ) : null}
        </Pressable>
      )
    })
  )

  const sessionItemsContent = (activeSession?.items ?? []).map((line) => (
    <View key={line.id} style={styles.itemRow}>
      <View style={{ flex: 1, gap: 4, paddingRight: 10 }}>
        <Text style={styles.itemName}>{line.name}</Text>
        <View style={styles.itemBadgeRow}>
          <View style={[styles.itemStatusPill, line.itemStatus !== 'SERVED' && { backgroundColor: C.orangeSoft, borderColor: C.orangeBorder }]}>
            <Text style={[styles.itemStatusText, line.itemStatus !== 'SERVED' && { color: C.orangeDark }]}>
              {line.itemStatus === 'SERVED'
                ? t('Đã phục vụ', 'Served')
                : line.itemStatus === 'READY'
                  ? t('Sẵn sàng', 'Ready')
                  : line.itemStatus === 'COOKING'
                    ? t('Đang nấu', 'Cooking')
                    : t('Đang chờ', 'Pending')}
            </Text>
          </View>
          <Text style={styles.itemOrderTime}>
            {line.orderCode} · {formatTimeShort(line.orderCreatedAt, isEnglish)}
          </Text>
          {line.notes ? <Text style={styles.itemNotes}>{line.notes}</Text> : null}
        </View>
      </View>
      <Text style={[styles.tdCell, { width: 50, textAlign: 'center', fontWeight: '800' }]}>{line.quantity}</Text>
      <Text style={[styles.tdCell, { width: 92, textAlign: 'right' }]}>{formatCustomerUSD(line.unitPrice)}</Text>
      <Text style={[styles.tdCellStrong, { width: 98, textAlign: 'right' }]}>
        {formatCustomerUSD(line.unitPrice * line.quantity)}
      </Text>
    </View>
  ))

  return (
    <SafeAreaView edges={isDesktop ? ['top'] : ['top', 'bottom']} style={styles.safeArea}>
      {/* HEADER ĐEN ROMS */}
      <View style={[styles.topHeader, !isDesktop && styles.mobileTopHeader]}>
        {isDesktop ? (
          <>
            <View style={styles.headerTopRow}>
              <View style={styles.headerBrandCluster}>
                <View style={styles.brandIconWrap}>
                  <Receipt size={18} color={C.orange} />
                </View>
                <Text style={styles.brandTitle}>{t('QUẦY THU NGÂN ROMS', 'ROMS CASHIER POS')}</Text>
                <View style={styles.counterTag}>
                  <Text style={styles.counterTagText}>{t('MÁY QUẦY 01', 'COUNTER 01')}</Text>
                </View>
              </View>

              <View style={styles.headerRightCluster}>
                <View style={styles.staffBadge}>
                  <UserRound size={13} color={C.orangeBorder} />
                  <Text style={styles.staffBadgeText}>
                    {t('Thu ngân:', 'Cashier:')} {user?.fullName || '—'}
                  </Text>
                  <Text style={styles.clockText}>
                    · {nowClock.toLocaleTimeString(isEnglish ? 'en-US' : 'vi-VN', { hour: '2-digit', minute: '2-digit' })}
                  </Text>
                </View>

                {activeShift ? (
                  <Pressable
                    disabled={checkOutMutation.isPending}
                    onPress={() => checkOutMutation.mutate(activeShift.id)}
                    style={styles.shiftActiveBtn}
                  >
                    <Clock3 size={13} color="#FDE68A" />
                    <Text style={styles.shiftActiveText}>
                      {activeShift.shiftAssignment?.shift?.name || t('Trong ca', 'On Shift')} · {t('Kết ca', 'Check Out')}
                    </Text>
                    <LogOut size={12} color="#FFFFFF" />
                  </Pressable>
                ) : (
                  <Pressable
                    disabled={checkInMutation.isPending}
                    onPress={() => checkInMutation.mutate()}
                    style={styles.shiftCheckInBtn}
                  >
                    <LogIn size={13} color="#FFFFFF" />
                    <Text style={styles.shiftCheckInText}>{t('Vào ca', 'Check In')}</Text>
                  </Pressable>
                )}

                <View style={[styles.socketBadge, !socketConnected && styles.socketBadgeOff]}>
                  {socketConnected ? <Wifi size={12} color="#86EFAC" /> : <WifiOff size={12} color="#FCA5A5" />}
                  <Text style={[styles.socketBadgeText, !socketConnected && { color: '#FCA5A5' }]}>
                    {socketConnected ? t('Realtime', 'Live') : t('Mất kết nối WS', 'WS Offline')}
                  </Text>
                </View>

                <Pressable onPress={() => void refreshAll()} style={styles.iconPillBtn} accessibilityLabel={t('Làm mới', 'Refresh')}>
                  <RefreshCw size={15} color="#FFFFFF" />
                </Pressable>

                <Pressable onPress={toggleLocale} style={styles.iconPillBtn}>
                  <Globe size={14} color={C.orangeBorder} />
                  <Text style={styles.iconPillText}>{locale.toUpperCase()}</Text>
                </Pressable>

                <Pressable onPress={() => void logout()} style={styles.logoutBtn}>
                  <LogOut size={14} color="#FCA5A5" />
                  <Text style={styles.logoutText}>{t('Đăng xuất', 'Sign Out')}</Text>
                </Pressable>
              </View>
            </View>

            <View style={styles.headerSubRow}>
              <Pressable
                onPress={() => setQueueFilter('PAYMENT_REQUESTED')}
                style={[styles.kpiDarkPill, paymentRequestedList.length > 0 && { borderColor: C.orange }]}
              >
                <Bell size={13} color={C.orangeBorder} />
                <Text style={styles.kpiDarkText}>
                  {paymentRequestedList.length} {t('Bàn chờ thanh toán', 'Payment requests')} · {openSessionsCount}{' '}
                  {t('Phiên mở', 'Open')}
                </Text>
              </Pressable>
              <View style={styles.kpiDarkPill}>
                <Text style={styles.kpiDarkLabel}>{t('DOANH THU CA HIỆN TẠI:', 'SHIFT REVENUE:')}</Text>
                <Text style={styles.kpiDarkValue}>{formatCustomerUSD(todayRevenue)}</Text>
              </View>
              <Pressable onPress={() => setHistoryVisible(true)} style={styles.historyBtn}>
                <History size={14} color="#FFFFFF" />
                <Text style={styles.historyBtnText}>
                  {t('Lịch sử đã thu', 'Paid History')} ({paidBillsToday.length})
                </Text>
              </Pressable>
              <Pressable onPress={() => navigation.navigate(ROUTES.CASHIER.END_OF_DAY)} style={styles.historyBtn}>
                <Text style={styles.historyBtnText}>{t('Báo cáo cuối ngày', 'EOD Report')}</Text>
              </Pressable>
            </View>
          </>
        ) : (
          <>
            <View style={styles.mobileHeaderRow}>
              <View style={styles.mobileBrandCluster}>
                <View style={styles.mobileBrandIcon}>
                  <Receipt size={16} color={C.orange} />
                </View>
                <View style={{ flexShrink: 1 }}>
                  <Text style={styles.mobileBrandTitle} numberOfLines={1}>
                    {t('THU NGÂN ROMS', 'ROMS CASHIER')}
                  </Text>
                  <Text style={styles.mobileBrandSub} numberOfLines={1}>
                    {user?.fullName || '—'} ·{' '}
                    {socketConnected ? t('Realtime', 'Live') : t('Offline', 'Offline')}
                  </Text>
                </View>
              </View>

              <View style={styles.mobileHeaderActions}>
                <Pressable
                  disabled={activeShift ? checkOutMutation.isPending : checkInMutation.isPending}
                  onPress={() => (activeShift ? checkOutMutation.mutate(activeShift.id) : checkInMutation.mutate())}
                  style={styles.mobileShiftBtn}
                  accessibilityRole="button"
                >
                  {activeShift ? <Clock3 size={13} color="#FFFFFF" /> : <LogIn size={13} color="#FFFFFF" />}
                  <Text style={styles.mobileShiftBtnText}>
                    {activeShift ? t('Kết ca', 'Check Out') : t('Vào ca', 'Check In')}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => void refreshAll()}
                  style={styles.mobileIconBtn}
                  accessibilityRole="button"
                  accessibilityLabel={t('Làm mới', 'Refresh')}
                >
                  <RefreshCw size={16} color="#FFFFFF" />
                </Pressable>

                <Pressable
                  onPress={() => setMobileMenuVisible(true)}
                  style={styles.mobileIconBtn}
                  accessibilityRole="button"
                  accessibilityLabel={t('Mở menu', 'Open menu')}
                >
                  <Menu size={18} color="#FFFFFF" />
                </Pressable>
              </View>
            </View>

            <View style={styles.mobileSummaryStrip}>
              <Pressable
                onPress={() => {
                  setSelectionCleared(false)
                  setQueueFilter('PAYMENT_REQUESTED')
                }}
                style={[styles.mobileKpiChip, paymentRequestedList.length > 0 && { borderColor: C.orange }]}
              >
                <Bell size={12} color={C.orangeBorder} />
                <Text style={styles.mobileKpiChipText} numberOfLines={1}>
                  {paymentRequestedList.length} {t('Chờ TT', 'Paying')} · {openSessionsCount} {t('Mở', 'Open')}
                </Text>
              </Pressable>

              <View style={styles.mobileRevenueChip}>
                <Text style={styles.mobileRevenueLabel}>{t('Ca:', 'Shift:')}</Text>
                <Text style={styles.mobileRevenueVal}>{formatCustomerUSD(todayRevenue)}</Text>
              </View>
            </View>
          </>
        )}
      </View>

      {(() => {
        const workspaceColumns = (
          <>
            {/* COLUMN 1: HÀNG ĐỢI THANH TOÁN */}
            <View style={[styles.leftCol, !isDesktop && styles.fullWidthCol]}>
              <View style={styles.colHeaderRow}>
                <Text style={styles.colHeading}>{t('HÀNG ĐỢI THANH TOÁN', 'PAYMENT QUEUE')}</Text>
                <View style={styles.openBadge}>
                  <Text style={styles.openBadgeText}>
                    {filteredQueue.length} {t('Phiên', 'Sessions')}
                  </Text>
                </View>
              </View>

              <View style={styles.searchBox}>
                <Search size={14} color={C.muted} />
                <TextInput
                  value={searchTerm}
                  onChangeText={setSearchTerm}
                  placeholder={t('Tìm bàn, mã đơn, tên khách...', 'Search table, order, guest...')}
                  placeholderTextColor={C.muted}
                  style={styles.searchInput}
                />
              </View>

              {/* QUEUE STATUS TABS */}
              <ScrollView
                horizontal
                nestedScrollEnabled
                showsHorizontalScrollIndicator={false}
                style={styles.filterScroll}
                contentContainerStyle={styles.floorTabsRow}
              >
                {(
                  [
                    { id: 'ALL_OPEN', label: `${t('Đang mở', 'Open')} (${openSessionsCount})` },
                    { id: 'PAYMENT_REQUESTED', label: `${t('Chờ thanh toán', 'Paying')} (${paymentRequestedList.length})` },
                    { id: 'ACTIVE', label: `${t('Đang phục vụ', 'Serving')} (${activeServingList.length})` },
                    { id: 'PAID', label: `${t('Đã thanh toán', 'Paid')} (${paidSessionsList.length})` },
                  ] as const
                ).map((tab) => (
                  <Pressable
                    key={tab.id}
                    onPress={() => {
                      setSelectionCleared(false)
                      setQueueFilter(tab.id)
                    }}
                    style={[styles.floorTab, queueFilter === tab.id && styles.floorTabActive]}
                  >
                    <Text style={[styles.floorTabText, queueFilter === tab.id && styles.floorTabTextActive]}>
                      {tab.label}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>

              {/* FLOOR TABS */}
              {availableFloors.length > 0 ? (
                <ScrollView
                  horizontal
                  nestedScrollEnabled
                  showsHorizontalScrollIndicator={false}
                  style={styles.filterScroll}
                  contentContainerStyle={styles.floorTabsRow}
                >
                  <Pressable
                    onPress={() => {
                      setSelectionCleared(false)
                      setSelectedFloor(null)
                    }}
                    style={[styles.floorSubChip, selectedFloor === null && styles.floorSubChipActive]}
                  >
                    <Text style={[styles.floorSubText, selectedFloor === null && styles.floorSubTextActive]}>
                      {t('Tất cả tầng', 'All floors')}
                    </Text>
                  </Pressable>
                  {availableFloors.map((fl) => (
                    <Pressable
                      key={fl}
                      onPress={() => {
                        setSelectionCleared(false)
                        setSelectedFloor(fl)
                      }}
                      style={[styles.floorSubChip, selectedFloor === fl && styles.floorSubChipActive]}
                    >
                      <Text style={[styles.floorSubText, selectedFloor === fl && styles.floorSubTextActive]}>
                        {t(`Tầng ${fl}`, `Floor ${fl}`)}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
              ) : null}

              {isDesktop ? (
                <ScrollView
                  style={styles.queueScroll}
                  contentContainerStyle={{ gap: 8, paddingBottom: 12 }}
                  refreshControl={<RefreshControl refreshing={sessionsQuery.isRefetching} onRefresh={() => void refreshAll()} tintColor={C.orange} />}
                >
                  {queueListContent}
                </ScrollView>
              ) : (
                <View style={styles.mobileInnerList}>{queueListContent}</View>
              )}
            </View>

            {/* COLUMN 2: CHI TIẾT MÓN & THAO TÁC */}
            <View style={[styles.centerCol, !isDesktop && styles.fullWidthCol]}>
              {sessionsQuery.isLoading ? (
                <ActivityIndicator color={C.orange} style={{ marginTop: 32 }} />
              ) : !activeSession ? (
                <View style={styles.emptyCard}>
                  <Text style={styles.emptyText}>
                    {t('Chọn một phiên bàn từ Hàng đợi thanh toán bên trái để xem chi tiết.', 'Select a session from the queue to inspect dishes and checkout.')}
                  </Text>
                </View>
              ) : (
                <>
                  <View style={styles.centerTopBar}>
                    <View style={{ flex: 1, gap: 4 }}>
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                        <Text style={styles.centerTableTitle}>
                          {t('Bàn', 'Table')} {activeSession.table?.tableNumber || '—'}
                        </Text>
                        <View style={styles.floorTag}>
                          <Text style={styles.floorTagText}>
                            {t(`Tầng ${activeSession.table?.floor ?? 1}`, `Floor ${activeSession.table?.floor ?? 1}`)}
                          </Text>
                        </View>
                        <View style={styles.orderCodeBadge}>
                          <Text style={styles.orderCodeBadgeText}>
                            {activeSession.sessionCode}
                            {activeSession.orders[0] ? ` · #${activeSession.orders[0].orderCode}` : ''}
                          </Text>
                        </View>
                        {activeSession.paymentRequested && !isPaidView ? (
                          <View style={styles.payCallPill}>
                            <Text style={styles.payCallPillText}>
                              {t('Đang yêu cầu thanh toán', 'Payment requested')}
                            </Text>
                          </View>
                        ) : null}
                      </View>
                      <Text style={styles.centerTableSub}>
                        {t('Khách hàng:', 'Customer:')}{' '}
                        <Text style={{ fontWeight: '800', color: C.ink }}>
                          {activeSession.customerName || t('Khách tại bàn', 'Walk-in guest')}
                        </Text>
                        {' · '}
                        {activeSession.customerCount} {t('khách', 'guests')} ·{' '}
                        {t('Bắt đầu:', 'Started:')} {formatTimeShort(activeSession.startTime, isEnglish)}
                        {activeSession.mergeGroup
                          ? ` · ${t('Ghép:', 'Merged:')} ${activeSession.mergeGroup.tableNumbers.join('+')}`
                          : ''}
                      </Text>
                    </View>

                    {!isPaidView ? (
                      <Pressable
                        onPress={() => {
                          setDiscountType('DISCOUNT_OVERRIDE')
                          setDiscountModalVisible(true)
                        }}
                        style={styles.approvalReqBtn}
                      >
                        <Tag size={13} color={C.warn} />
                        <Text style={styles.approvalReqBtnText}>
                          {t('Yêu cầu duyệt vượt mức giảm', 'Request Discount Approval')}
                        </Text>
                      </Pressable>
                    ) : null}
                  </View>

                  <View style={styles.tableHeadRow}>
                    <Text style={[styles.thCell, { flex: 1, paddingRight: 10 }]}>{t('MÓN ĂN & TÙY CHỌN', 'DISH & NOTES')}</Text>
                    <Text style={[styles.thCell, { width: 50, textAlign: 'center' }]}>{t('SL', 'QTY')}</Text>
                    <Text style={[styles.thCell, { width: 92, textAlign: 'right' }]}>{t('ĐƠN GIÁ', 'PRICE')}</Text>
                    <Text style={[styles.thCell, { width: 98, textAlign: 'right' }]}>{t('THÀNH TIỀN', 'TOTAL')}</Text>
                  </View>

                  {isDesktop ? (
                    <ScrollView style={styles.itemsScroll} contentContainerStyle={{ paddingBottom: 8 }}>
                      {sessionItemsContent}
                    </ScrollView>
                  ) : (
                    <View style={styles.mobileItemsList}>{sessionItemsContent}</View>
                  )}

                  <View style={styles.centerFooter}>
                    <Text style={styles.footerMuted}>
                      {t('Tổng số lượng món:', 'Total qty:')}{' '}
                      <Text style={{ color: C.ink, fontWeight: '800' }}>{activeSession.totalItemCount}</Text> (
                      {activeSession.itemLineCount} {t('dòng', 'lines')})
                    </Text>
                    <Text style={styles.footerMuted}>
                      {t('Tạm tính hóa đơn:', 'Bill subtotal:')}{' '}
                      <Text style={styles.footerTotal}>{formatCustomerUSD(activeSession.subtotal)}</Text>
                    </Text>
                  </View>
                </>
              )}
            </View>

            {/* COLUMN 3: QUYẾT TOÁN & ƯU ĐÃI */}
            <View style={[styles.rightCol, !isDesktop && styles.fullWidthCol]}>
          <Text style={styles.colHeading}>{t('QUYẾT TOÁN & ƯU ĐÃI', 'SETTLEMENT & PROMOTIONS')}</Text>

          {/* KHÁCH HÀNG THÀNH VIÊN */}
          <View style={styles.sideCard}>
            <Text style={styles.sideCardTitle}>{t('KHÁCH HÀNG THÀNH VIÊN', 'LOYALTY MEMBER')}</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TextInput
                value={memberPhone}
                onChangeText={setMemberPhone}
                placeholder={t('Nhập SĐT (vd: 0901000001)', 'Enter phone number...')}
                placeholderTextColor={C.muted}
                keyboardType="phone-pad"
                style={[styles.sideInput, { flex: 1 }]}
              />
              <Pressable
                disabled={!memberPhone.trim() || lookupMemberMutation.isPending}
                onPress={() => lookupMemberMutation.mutate(memberPhone.trim())}
                style={[styles.checkBtn, (!memberPhone.trim() || lookupMemberMutation.isPending) && { opacity: 0.5 }]}
              >
                <Text style={styles.checkBtnText}>{t('Kiểm tra', 'Check')}</Text>
              </Pressable>
            </View>
            {memberResult ? (
              memberResult.found && memberResult.member ? (
                <View style={styles.memberFoundBox}>
                  <Text style={styles.memberName}>
                    {memberResult.member.fullName} · {memberResult.member.isVip ? 'VIP' : t('Thành viên', 'Member')}
                  </Text>
                  <Text style={styles.memberMeta}>
                    {memberResult.member.phone} · {memberResult.member.orderCount} {t('đơn hàng', 'orders')}
                  </Text>
                </View>
              ) : (
                <Text style={styles.memberNotFound}>
                  {t(`Chưa tìm thấy tài khoản với SĐT ${memberResult.checkedPhone}.`, `No member found for ${memberResult.checkedPhone}.`)}
                </Text>
              )
            ) : null}
          </View>

          {/* MÃ KHUYẾN MÃI */}
          <View style={styles.sideCard}>
            <Text style={styles.sideCardTitle}>{t('MÃ KHUYẾN MÃI', 'PROMOTION CODE')}</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TextInput
                value={promoCodeInput}
                onChangeText={setPromoCodeInput}
                placeholder={t('Nhập mã khuyến mãi...', 'Enter promo code...')}
                placeholderTextColor={C.muted}
                autoCapitalize="characters"
                editable={!isPaidView}
                style={[styles.sideInput, { flex: 1 }]}
              />
              <Pressable
                disabled={!activeSession || isPaidView || !promoCodeInput.trim() || applyPromoMutation.isPending}
                onPress={() => applyPromoMutation.mutate(promoCodeInput)}
                style={[styles.checkBtn, (!activeSession || isPaidView || !promoCodeInput.trim()) && { opacity: 0.5 }]}
              >
                <Text style={styles.checkBtnText}>{t('Áp dụng', 'Apply')}</Text>
              </Pressable>
            </View>

            {(eligiblePromosQuery.data?.promotions ?? []).length > 0 ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                {(eligiblePromosQuery.data?.promotions ?? []).map((p) => (
                  <Pressable
                    key={p.id}
                    disabled={isPaidView}
                    onPress={() => applyPromoMutation.mutate(p.code)}
                    style={styles.promoChip}
                  >
                    <Text style={styles.promoChipText}>
                      {p.code} (-{formatCustomerUSD(Number(p.discountAmount))})
                    </Text>
                  </Pressable>
                ))}
              </View>
            ) : null}

            {(activeBill?.discounts ?? []).map((d) => (
              <View key={d.id} style={styles.discountReqRow}>
                <Text style={{ flex: 1, fontSize: 11, color: C.ink }}>
                  {d.terms?.percentage ? `${d.terms.percentage}%` : formatCustomerUSD(Number(d.terms?.amount ?? 0))} · {d.status}
                </Text>
                {d.status === 'APPROVED' && activeBill && !isPaidView ? (
                  <Pressable
                    onPress={() => applyApprovedDiscountMutation.mutate({ billId: activeBill.id, requestId: d.id })}
                    style={styles.applySmallBtn}
                  >
                    <Text style={styles.applySmallBtnText}>{t('Áp dụng', 'Apply')}</Text>
                  </Pressable>
                ) : null}
              </View>
            ))}
          </View>

          {/* SPLIT BILLS SELECTOR IF ALREADY SPLIT */}
          {activeSession && activeSession.bills.length > 1 ? (
            <View style={styles.sideCard}>
              <Text style={styles.sideCardTitle}>{t('CÁC PHẦN HÓA ĐƠN ĐÃ TÁCH', 'SPLIT BILL PARTS')}</Text>
              <View style={{ gap: 6 }}>
                {activeSession.bills.map((b, idx) => {
                  const chosen = targetBillSummary?.id === b.id
                  const paid = b.status === 'PAID'
                  return (
                    <Pressable
                      key={b.id}
                      onPress={() => setSelectedBillId(b.id)}
                      style={[styles.splitBillChip, chosen && styles.splitBillChipActive, paid && styles.splitBillChipPaid]}
                    >
                      <Text style={styles.splitBillChipText}>
                        {t(`Phần ${idx + 1}`, `Part ${idx + 1}`)} · {formatCustomerUSD(Number(b.finalAmount))}
                      </Text>
                      <Text style={[styles.splitBillChipStatus, { color: paid ? C.success : C.orangeDark }]}>
                        {paid ? t('Đã thu', 'Paid') : t('Chưa thu', 'Due')}
                      </Text>
                    </Pressable>
                  )
                })}
              </View>
            </View>
          ) : null}

          {/* SUMMARY TOTALS */}
          <View style={styles.sideCard}>
            <View style={styles.summaryLine}>
              <Text style={styles.summaryLabel}>{t('Tổng tiền món:', 'Subtotal:')}</Text>
              <Text style={styles.summaryVal}>{formatCustomerUSD(displaySubtotal)}</Text>
            </View>
            <View style={styles.summaryLine}>
              <Text style={styles.summaryLabel}>{t('Giảm giá / Khuyến mãi:', 'Discount:')}</Text>
              <Text style={[styles.summaryVal, { color: C.orangeDark }]}>-{formatCustomerUSD(displayDiscount)}</Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryLine}>
              <View style={{ flex: 1 }}>
                <Text style={styles.totalMainLabel}>{t('TỔNG CẦN THANH TOÁN', 'TOTAL DUE')}</Text>
                <Text style={styles.totalSubHint}>
                  {activeBill
                    ? `${activeBill.billCode} · ${activeBill.status}`
                    : t('Chưa xuất hóa đơn chính thức (tạm tính từ phiên)', 'Calculated from open session')}
                </Text>
              </View>
              <Text style={styles.totalMainVal}>{formatCustomerUSD(displayRemainingDue)}</Text>
            </View>
          </View>

          {isPaidView && activeBill ? (
            <Pressable
              onPress={() => setReceiptData(buildReceiptState(activeBill, activeSession))}
              style={styles.payPrimaryBtn}
            >
              <Receipt size={16} color="#FFFFFF" />
              <Text style={styles.payPrimaryText}>{t('XEM HÓA ĐƠN ĐIỆN TỬ', 'VIEW E-RECEIPT')}</Text>
            </Pressable>
          ) : activeBill?.status === 'PAID' && displayRemainingDue <= 0 ? (
            <>
              <Pressable
                onPress={() => setReceiptData(buildReceiptState(activeBill, activeSession))}
                style={styles.splitActionBtn}
              >
                <Receipt size={15} color={C.orangeDark} />
                <Text style={styles.splitActionText}>{t('Xem hóa đơn điện tử đã thanh toán', 'View Paid E-Receipt')}</Text>
              </Pressable>
              <Pressable
                disabled={completeSessionMutation.isPending}
                onPress={() => completeSessionMutation.mutate(activeBill.id)}
                style={[styles.payPrimaryBtn, completeSessionMutation.isPending && { opacity: 0.6 }]}
              >
                {completeSessionMutation.isPending ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <CheckCircle2 size={16} color="#FFFFFF" />
                    <Text style={styles.payPrimaryText}>{t('HOÀN TẤT & CHỌN BÀN KHÁC', 'COMPLETE & PICK NEXT TABLE')}</Text>
                  </>
                )}
              </Pressable>
            </>
          ) : (
            <>
              <Pressable
                disabled={!activeSession || isPaidView}
                onPress={() => {
                  setSplitItemQtys({})
                  setSplitGuestCount('2')
                  setSplitTab('EQUAL')
                  setSplitModalVisible(true)
                }}
                style={[styles.splitActionBtn, (!activeSession || isPaidView) && { opacity: 0.5 }]}
              >
                <Scissors size={15} color={C.orangeDark} />
                <Text style={styles.splitActionText}>
                  {t('Tách hóa đơn · theo món / số khách', 'Split bill · by dish / guest')}
                </Text>
              </Pressable>

              <Pressable
                disabled={!activeSession || displayRemainingDue <= 0}
                onPress={() => void openPaymentModal()}
                style={[styles.payPrimaryBtn, (!activeSession || displayRemainingDue <= 0) && { opacity: 0.5 }]}
              >
                <CreditCard size={16} color="#FFFFFF" />
                <Text style={styles.payPrimaryText}>{t('TIẾN HÀNH THANH TOÁN', 'PROCEED TO PAYMENT')}</Text>
              </Pressable>
            </>
          )}

          <View style={styles.methodsCaption}>
            <Text style={styles.methodsCaptionText}>
              {t('Tiền mặt • Thẻ / POS • Chuyển khoản QR • Ví điện tử', 'Cash • Card • QR Transfer • E-Wallet')}
            </Text>
          </View>
        </View>
          </>
        )

        return isDesktop ? (
          <>
            {alertAndNoticeBanners}
            <View style={styles.workspace}>{workspaceColumns}</View>
          </>
        ) : (
          <ScrollView
            style={styles.mobileWorkspaceScroll}
            contentContainerStyle={styles.mobileWorkspaceContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator
            refreshControl={
              <RefreshControl
                refreshing={sessionsQuery.isRefetching}
                onRefresh={() => void refreshAll()}
                tintColor={C.orange}
              />
            }
          >
            {alertAndNoticeBanners}
            <View style={[styles.workspace, styles.workspaceStack]}>{workspaceColumns}</View>
          </ScrollView>
        )
      })()}

      {/* MODAL 1: TÁCH HÓA ĐƠN (THEO SỐ KHÁCH / THEO TỪNG MÓN) */}
      <Modal visible={splitModalVisible} transparent animationType="fade" onRequestClose={() => setSplitModalVisible(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHead}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>{t('Tách hóa đơn · theo món / số khách', 'Split Bill · by dish / guest')}</Text>
                <Text style={styles.modalSubtitle}>
                  {t('Mỗi phần chia được ghi nhận thành một hóa đơn con riêng. Phần còn lại giữ nguyên công nợ tại bàn.', 'Each split creates a separate sub-bill while remaining balance stays open.')}
                </Text>
              </View>
              <Pressable onPress={() => setSplitModalVisible(false)} style={styles.closeIconBtn}>
                <X size={18} color={C.ink} />
              </Pressable>
            </View>

            <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ gap: 12 }} keyboardShouldPersistTaps="handled">
              <View style={styles.balanceBanner}>
                <Text style={styles.balanceBannerText}>
                  {t('Số dư còn lại:', 'Remaining balance:')} {formatCustomerUSD(displayRemainingDue)}
                </Text>
              </View>

              <View style={styles.splitTabRow}>
                <Pressable
                  onPress={() => setSplitTab('EQUAL')}
                  style={[styles.splitTabBtn, splitTab === 'EQUAL' && styles.splitTabBtnActive]}
                >
                  <Text style={[styles.splitTabText, splitTab === 'EQUAL' && styles.splitTabTextActive]}>
                    {t('Chia đều theo số khách', 'Split evenly by guests')}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setSplitTab('BY_ITEM')}
                  style={[styles.splitTabBtn, splitTab === 'BY_ITEM' && styles.splitTabBtnActive]}
                >
                  <Text style={[styles.splitTabText, splitTab === 'BY_ITEM' && styles.splitTabTextActive]}>
                    {t('Tách theo từng món', 'Split by items')}
                  </Text>
                </Pressable>
              </View>

              {splitTab === 'EQUAL' ? (
                <View style={{ gap: 8 }}>
                  <Text style={styles.fieldLabel}>{t('Số lượng khách', 'Number of guests')}</Text>
                  <TextInput
                    value={splitGuestCount}
                    onChangeText={setSplitGuestCount}
                    keyboardType="number-pad"
                    style={styles.modalInput}
                  />
                  {Number(splitGuestCount) >= 2 ? (
                    <Text style={styles.helperText}>
                      {t('Mỗi khách dự kiến:', 'Per guest approx:')}{' '}
                      {formatCustomerUSD(displayRemainingDue / Number(splitGuestCount))}
                    </Text>
                  ) : null}
                </View>
              ) : (
                <View style={{ gap: 8 }}>
                  {(activeSession?.items ?? []).map((line) => (
                    <View key={line.id} style={styles.splitItemRow}>
                      <Text style={{ flex: 1, fontSize: 13, fontWeight: '700', color: C.ink }}>
                        {line.name} · {formatCustomerUSD(line.unitPrice)} × {line.quantity}
                      </Text>
                      <TextInput
                        value={splitItemQtys[line.id] ?? ''}
                        onChangeText={(val) => setSplitItemQtys((prev) => ({ ...prev, [line.id]: val }))}
                        keyboardType="number-pad"
                        placeholder="0"
                        style={styles.splitQtyInput}
                      />
                    </View>
                  ))}
                </View>
              )}
            </ScrollView>

            <View style={styles.modalActionsRow}>
              <Pressable onPress={() => setSplitModalVisible(false)} style={styles.modalCancelBtn}>
                <Text style={styles.modalCancelText}>{t('Hủy bỏ', 'Cancel')}</Text>
              </Pressable>
              <Pressable
                disabled={splitBillMutation.isPending}
                onPress={() => splitBillMutation.mutate()}
                style={[styles.modalPrimaryBtn, splitBillMutation.isPending && { opacity: 0.55 }]}
              >
                {splitBillMutation.isPending ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.modalPrimaryText}>{t('Thanh toán phần này', 'Pay this part')}</Text>
                )}
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* MODAL 2: CHUYỂN QUẢN LÝ PHÊ DUYỆT (GIẢM GIÁ / HỦY MÓN) */}
      <Modal visible={discountModalVisible} transparent animationType="fade" onRequestClose={() => setDiscountModalVisible(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.modalBackdrop}>
          <View style={styles.modalCardNoPad}>
            <View style={styles.modalDarkHeader}>
              <Text style={styles.modalDarkTitle}>{t('CHUYỂN QUẢN LÝ PHÊ DUYỆT', 'MANAGER APPROVAL REQUEST')}</Text>
              <Pressable onPress={() => setDiscountModalVisible(false)}>
                <X size={18} color="#FFFFFF" />
              </Pressable>
            </View>
            <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ padding: 18, gap: 12 }} keyboardShouldPersistTaps="handled">
              <Text style={styles.fieldLabel}>{t('LOẠI YÊU CẦU PHÊ DUYỆT:', 'REQUEST TYPE:')}</Text>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Pressable
                  onPress={() => setDiscountType('CANCEL_ITEM')}
                  style={[styles.splitTabBtn, discountType === 'CANCEL_ITEM' && styles.splitTabBtnActive]}
                >
                  <Text style={[styles.splitTabText, discountType === 'CANCEL_ITEM' && styles.splitTabTextActive]}>
                    {t('Hủy món', 'Void dish')}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setDiscountType('DISCOUNT_OVERRIDE')}
                  style={[styles.splitTabBtn, discountType === 'DISCOUNT_OVERRIDE' && styles.splitTabBtnActive]}
                >
                  <Text style={[styles.splitTabText, discountType === 'DISCOUNT_OVERRIDE' && styles.splitTabTextActive]}>
                    {t('Vượt hạn mức giảm giá', 'Discount override')}
                  </Text>
                </Pressable>
              </View>

              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={styles.fieldLabel}>{t('Bàn / Phiên:', 'Table:')}</Text>
                  <Text style={styles.readOnlyBox}>{activeSession?.table?.tableNumber || '—'}</Text>
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={styles.fieldLabel}>{t('Giá trị ảnh hưởng (USD):', 'Affected value (USD):')}</Text>
                  <Text style={styles.readOnlyBox}>{formatCustomerUSD(displaySubtotal)}</Text>
                </View>
              </View>

              <View style={{ gap: 4 }}>
                <Text style={styles.fieldLabel}>{t('Mức giảm giá đề xuất (%)', 'Proposed discount (%)')}</Text>
                <TextInput
                  value={discountPct}
                  onChangeText={setDiscountPct}
                  keyboardType="numeric"
                  style={styles.modalInput}
                />
              </View>

              <View style={{ gap: 4 }}>
                <Text style={styles.fieldLabel}>{t('Lý do tiêu chuẩn:', 'Standard reason:')}</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {[
                    'Khách mời VIP của Chủ nhà hàng',
                    'Sự cố chất lượng món / chờ lâu',
                    'Chính sách tri ân đối tác',
                  ].map((r) => (
                    <Pressable
                      key={r}
                      onPress={() => setDiscountReasonPreset(r)}
                      style={[styles.promoChip, discountReasonPreset === r && { borderColor: C.orange, backgroundColor: C.orangeSoft }]}
                    >
                      <Text style={[styles.promoChipText, discountReasonPreset === r && { color: C.orangeDark }]}>{r}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              <View style={{ gap: 4 }}>
                <Text style={styles.fieldLabel}>{t('Mức độ khẩn cấp:', 'Urgency:')}</Text>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {(['MEDIUM', 'HIGH', 'URGENT'] as const).map((u) => (
                    <Pressable
                      key={u}
                      onPress={() => setDiscountUrgency(u)}
                      style={[
                        styles.urgencyChip,
                        discountUrgency === u && { borderColor: C.orange, backgroundColor: C.orangeSoft },
                      ]}
                    >
                      <Text style={[styles.urgencyText, discountUrgency === u && { color: C.orangeDark }]}>
                        {u === 'MEDIUM' ? t('Trung bình', 'Medium') : u === 'HIGH' ? t('Cao', 'High') : t('Khẩn cấp', 'Urgent')}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              <View style={{ gap: 4 }}>
                <Text style={styles.fieldLabel}>{t('Bối cảnh / Giải trình bổ sung:', 'Additional notes:')}</Text>
                <TextInput
                  value={discountContextNote}
                  onChangeText={setDiscountContextNote}
                  placeholder={t('Nhập lý do vận hành hoặc chi tiết...', 'Enter justification...')}
                  placeholderTextColor={C.muted}
                  style={styles.modalInput}
                />
              </View>
            </ScrollView>

            <View style={[styles.modalActionsRow, { paddingHorizontal: 18, paddingBottom: 16 }]}>
              <Pressable onPress={() => setDiscountModalVisible(false)} style={styles.modalCancelBtn}>
                <Text style={styles.modalCancelText}>{t('Hủy bỏ', 'Cancel')}</Text>
              </Pressable>
              <Pressable
                disabled={requestDiscountMutation.isPending}
                onPress={() => requestDiscountMutation.mutate()}
                style={[styles.modalPrimaryBtn, requestDiscountMutation.isPending && { opacity: 0.55 }]}
              >
                <Send size={14} color="#FFFFFF" />
                <Text style={styles.modalPrimaryText}>{t('Gửi tới Hàng đợi Quản lý', 'Send to Manager Queue')}</Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* MODAL 3: CHỌN PHƯƠNG THỨC THANH TOÁN */}
      <Modal visible={paymentModalVisible} transparent animationType="fade" onRequestClose={() => setPaymentModalVisible(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.modalBackdrop}>
          <View style={styles.modalCardNoPad}>
            <View style={styles.modalDarkHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalDarkTitle}>
                  {t('CHỌN PHƯƠNG THỨC THANH TOÁN', 'PAYMENT METHOD')} — {t('Bàn', 'Table')} {activeSession?.table?.tableNumber || '—'}
                </Text>
                <Text style={{ color: '#D4D4D4', fontSize: 12, marginTop: 2 }}>
                  {activeBill?.billCode || activeSession?.orders[0]?.orderCode || ''} · {t('Cần thanh toán:', 'Due:')}{' '}
                  <Text style={{ color: C.orangeBorder, fontWeight: '800' }}>{formatCustomerUSD(displayRemainingDue)}</Text>
                </Text>
              </View>
              <Pressable onPress={() => setPaymentModalVisible(false)}>
                <X size={18} color="#FFFFFF" />
              </Pressable>
            </View>

            <View style={styles.payTabsBar}>
              {[
                { id: 'CASH' as const, label: t('Tiền mặt', 'Cash'), Icon: Banknote },
                { id: 'CARD' as const, label: t('Thẻ / Máy quẹt', 'Card POS'), Icon: CreditCard },
                { id: 'BANK_TRANSFER' as const, label: t('Chuyển khoản QR', 'QR Transfer'), Icon: QrCode },
                { id: 'E_WALLET' as const, label: t('Ví điện tử', 'E-Wallet'), Icon: WalletCards },
              ].map(({ id, label, Icon }) => {
                const active = paymentTab === id
                return (
                  <Pressable
                    key={id}
                    onPress={() => setPaymentTab(id)}
                    style={[styles.payMethodTab, active && styles.payMethodTabActive]}
                  >
                    <Icon size={15} color={active ? C.orangeDark : C.muted} />
                    <Text style={[styles.payMethodTabText, active && styles.payMethodTabTextActive]}>{label}</Text>
                  </Pressable>
                )
              })}
            </View>

            <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ padding: 18, gap: 14 }} keyboardShouldPersistTaps="handled">
              {paymentTab === 'CASH' ? (
                <>
                  <View style={styles.dueBox}>
                    <View>
                      <Text style={styles.dueCaption}>{t('SỐ TIỀN PHẢI THU', 'AMOUNT DUE')}</Text>
                      <Text style={styles.dueVal}>{formatCustomerUSD(displayRemainingDue)}</Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={styles.dueCaption}>{t('ĐƠN VỊ TÍNH', 'CURRENCY')}</Text>
                      <Text style={{ fontSize: 12, fontWeight: '700', color: C.orangeDark }}>USD ($)</Text>
                    </View>
                  </View>

                  <View style={{ gap: 6 }}>
                    <Text style={styles.fieldLabel}>{t('TIỀN MẶT KHÁCH ĐƯA (USD):', 'CASH RECEIVED (USD):')}</Text>
                    <TextInput
                      value={cashTenderInput}
                      onChangeText={setCashTenderInput}
                      keyboardType="decimal-pad"
                      style={[styles.modalInput, { fontSize: 18, fontWeight: '900' }]}
                    />
                  </View>

                  <View style={{ gap: 6 }}>
                    <Text style={styles.fieldLabel}>{t('GỢI Ý MỆNH GIÁ NHANH:', 'QUICK AMOUNTS:')}</Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                      <Pressable
                        onPress={() => setCashTenderInput(displayRemainingDue.toFixed(2))}
                        style={styles.quickChip}
                      >
                        <Text style={styles.quickChipText}>{t('Đủ tiền', 'Exact')}</Text>
                      </Pressable>
                      {[5, 10, 20, 50].map((add) => (
                        <Pressable
                          key={`add-${add}`}
                          onPress={() => setCashTenderInput((displayRemainingDue + add).toFixed(2))}
                          style={styles.quickChip}
                        >
                          <Text style={styles.quickChipText}>+${add}</Text>
                        </Pressable>
                      ))}
                      {[50, 100, 200].map((preset) => (
                        <Pressable
                          key={`pre-${preset}`}
                          onPress={() => setCashTenderInput(preset.toFixed(2))}
                          style={styles.quickChip}
                        >
                          <Text style={styles.quickChipText}>${preset}</Text>
                        </Pressable>
                      ))}
                    </View>
                  </View>

                  <View style={styles.changeBox}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.changeTitle}>{t('TIỀN THỪA TRẢ LẠI KHÁCH:', 'CHANGE DUE:')}</Text>
                      <Text style={styles.changeSub}>
                        {t('Vui lòng trả đủ tiền thừa trước khi in hóa đơn cuối cùng.', 'Return exact change before printing receipt.')}
                      </Text>
                    </View>
                    <Text style={styles.changeVal}>{formatCustomerUSD(cashChange)}</Text>
                  </View>
                </>
              ) : (
                <>
                  {paymentTab === 'E_WALLET' ? (
                    <View style={{ gap: 6 }}>
                      <Text style={styles.fieldLabel}>{t('CHỌN NHÀ CUNG CẤP VÍ ĐIỆN TỬ:', 'E-WALLET PROVIDER:')}</Text>
                      <View style={{ flexDirection: 'row', gap: 8 }}>
                        {(['MOMO', 'ZALOPAY', 'VNPAY'] as const).map((w) => (
                          <Pressable
                            key={w}
                            onPress={() => setWalletProvider(w)}
                            style={[styles.splitTabBtn, walletProvider === w && styles.splitTabBtnActive]}
                          >
                            <Text style={[styles.splitTabText, walletProvider === w && styles.splitTabTextActive]}>{w}</Text>
                          </Pressable>
                        ))}
                      </View>
                    </View>
                  ) : null}

                  <View style={styles.qrPanel}>
                    <Text style={styles.qrPanelTitle}>
                      {paymentTab === 'CARD'
                        ? t('THANH TOÁN THẺ / MÁY QUẸT POS ROMS', 'ROMS CARD / POS TERMINAL')
                        : paymentTab === 'E_WALLET'
                          ? t(`QUÉT MÃ VÍ ${walletProvider} ROMS`, `ROMS ${walletProvider} QR`)
                          : t('CHUYỂN KHOẢN QR NGÂN HÀNG ROMS', 'ROMS BANK TRANSFER QR')}
                    </Text>
                    <View style={styles.qrBoxWrap}>
                      <QrMatrixSvg
                        value={`ROMS|BILL:${activeBill?.billCode || activeSession?.sessionCode}|TABLE:${activeSession?.table?.tableNumber}|METHOD:${paymentTab === 'E_WALLET' ? walletProvider : paymentTab}|AMT:${displayRemainingDue.toFixed(2)}|USD`}
                        size={170}
                        color={C.ink}
                      />
                    </View>
                    <Text style={styles.qrAmountText}>{formatCustomerUSD(displayRemainingDue)}</Text>
                    <Text style={styles.qrRefCaption}>
                      {t('Nội dung:', 'Reference:')} {activeBill?.billCode || activeSession?.orders[0]?.orderCode} · {t('Bàn', 'Table')} {activeSession?.table?.tableNumber}
                    </Text>
                  </View>

                  <View style={{ gap: 6 }}>
                    <Text style={styles.fieldLabel}>{t('MÃ GIAO DỊCH / MÃ THAM CHIẾU ĐỐI SOÁT:', 'TRANSACTION REFERENCE:')}</Text>
                    <TextInput
                      value={transferRefInput}
                      onChangeText={setTransferRefInput}
                      placeholder={`ROMS-${activeBill?.billCode.slice(-6) || 'TX'}`}
                      placeholderTextColor={C.muted}
                      style={styles.modalInput}
                    />
                  </View>
                  <View style={{ gap: 6 }}>
                    <Text style={styles.fieldLabel}>{t('TÀI KHOẢN / QUẦY NHẬN:', 'RECEIVING ACCOUNT / TERMINAL:')}</Text>
                    <TextInput
                      value={receivingAccInput}
                      onChangeText={setReceivingAccInput}
                      style={styles.modalInput}
                    />
                  </View>
                  <Text style={styles.helperText}>
                    {t(
                      'Thu ngân kiểm tra xác nhận giao dịch trực tiếp và xuất hóa đơn ngay cho khách (không cần chờ Quản lý duyệt).',
                      'Cashier directly confirms payment and issues the receipt immediately without Manager approval.',
                    )}
                  </Text>
                </>
              )}
            </ScrollView>

            <View style={[styles.modalActionsRow, { paddingHorizontal: 18, paddingBottom: 16 }]}>
              <Pressable onPress={() => setPaymentModalVisible(false)} style={styles.modalCancelBtn}>
                <Text style={styles.modalCancelText}>{t('Hủy bỏ', 'Cancel')}</Text>
              </Pressable>
              <Pressable
                disabled={confirmPaymentMutation.isPending}
                onPress={() => confirmPaymentMutation.mutate()}
                style={[styles.modalPrimaryBtn, confirmPaymentMutation.isPending && { opacity: 0.55 }]}
              >
                {confirmPaymentMutation.isPending ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <Check size={15} color="#FFFFFF" />
                    <Text style={styles.modalPrimaryText}>
                      {t('XÁC NHẬN THANH TOÁN', 'CONFIRM PAYMENT')}
                    </Text>
                  </>
                )}
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* MODAL 4: BIÊN LAI ĐÃ THANH TOÁN, QR TRA CỨU & IN HÓA ĐƠN */}
      <Modal visible={Boolean(receiptData)} transparent animationType="fade" onRequestClose={() => setReceiptData(null)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { maxWidth: 520, maxHeight: '92%' }]}>
            <View style={styles.modalHead}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                <View style={styles.receiptLogoBadge}>
                  <Text style={styles.receiptLogoText}>ROMS</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalTitle}>{t('HÓA ĐƠN THANH TOÁN ROMS', 'ROMS OFFICIAL RECEIPT')}</Text>
                  {receiptData ? (
                    <Text style={{ fontSize: 11, fontWeight: '800', color: C.success }}>
                      ✓ {receiptData.paymentStatusLabel}
                    </Text>
                  ) : null}
                </View>
              </View>
              <Pressable onPress={() => setReceiptData(null)} style={styles.closeIconBtn}>
                <X size={18} color={C.ink} />
              </Pressable>
            </View>
            {receiptData ? (
              <ScrollView style={{ flexShrink: 1 }} showsVerticalScrollIndicator contentContainerStyle={{ gap: 10, paddingBottom: 4 }}>
                <View style={styles.receiptMetaCard}>
                  <View style={styles.receiptMetaRow}>
                    <Text style={styles.receiptMetaLabel}>{t('Mã hóa đơn:', 'Bill Code:')}</Text>
                    <Text style={styles.receiptMetaVal}>{receiptData.bill.billCode}</Text>
                  </View>
                  <View style={styles.receiptMetaRow}>
                    <Text style={styles.receiptMetaLabel}>{t('Mã đơn hàng:', 'Order Code:')}</Text>
                    <Text style={styles.receiptMetaVal}>{receiptData.orderCodes}</Text>
                  </View>
                  <View style={styles.receiptMetaRow}>
                    <Text style={styles.receiptMetaLabel}>{t('Mã phiên:', 'Session:')}</Text>
                    <Text style={styles.receiptMetaVal}>{receiptData.sessionCode}</Text>
                  </View>
                  <View style={styles.receiptMetaRow}>
                    <Text style={styles.receiptMetaLabel}>{t('Bàn:', 'Table:')}</Text>
                    <Text style={styles.receiptMetaVal}>{receiptData.tableLabel}</Text>
                  </View>
                  <View style={styles.receiptMetaRow}>
                    <Text style={styles.receiptMetaLabel}>{t('Khách hàng:', 'Customer:')}</Text>
                    <Text style={styles.receiptMetaVal}>{receiptData.customerName}</Text>
                  </View>
                  <View style={styles.receiptMetaRow}>
                    <Text style={styles.receiptMetaLabel}>{t('Thu ngân:', 'Cashier:')}</Text>
                    <Text style={styles.receiptMetaVal}>{receiptData.cashierName}</Text>
                  </View>
                  <View style={styles.receiptMetaRow}>
                    <Text style={styles.receiptMetaLabel}>{t('Ngày giờ TT:', 'Paid at:')}</Text>
                    <Text style={styles.receiptMetaVal}>{formatDateTimeShort(receiptData.paidAtIso, isEnglish)}</Text>
                  </View>
                </View>

                <View style={styles.receiptItemsTable}>
                  <View style={styles.receiptTableHead}>
                    <Text style={[styles.thCell, { flex: 1 }]}>{t('MÓN ĂN', 'DISH')}</Text>
                    <Text style={[styles.thCell, { width: 34, textAlign: 'center' }]}>{t('SL', 'QTY')}</Text>
                    <Text style={[styles.thCell, { width: 68, textAlign: 'right' }]}>{t('Đ.GIÁ', 'PRICE')}</Text>
                    <Text style={[styles.thCell, { width: 74, textAlign: 'right' }]}>{t('TH.TIỀN', 'TOTAL')}</Text>
                  </View>
                  {receiptData.items.length === 0 ? (
                    <Text style={[styles.emptyText, { paddingVertical: 8 }]}>
                      {t('Hóa đơn tách phần theo số tiền', 'Amount-split bill receipt')}
                    </Text>
                  ) : (
                    receiptData.items.map((it) => (
                      <View key={it.id} style={styles.receiptItemLine}>
                        <Text style={{ flex: 1, fontSize: 12, color: C.ink, fontWeight: '600', paddingRight: 6 }}>
                          {it.name}
                        </Text>
                        <Text style={{ width: 34, fontSize: 12, textAlign: 'center', color: C.ink }}>{it.quantity}</Text>
                        <Text style={{ width: 68, fontSize: 12, textAlign: 'right', color: C.textSecondary }}>
                          {formatCustomerUSD(it.unitPrice)}
                        </Text>
                        <Text style={{ width: 74, fontSize: 12, textAlign: 'right', fontWeight: '800', color: C.ink }}>
                          {formatCustomerUSD(it.quantity * it.unitPrice)}
                        </Text>
                      </View>
                    ))
                  )}
                </View>

                <View style={styles.receiptTotalsBox}>
                  <View style={styles.summaryLine}>
                    <Text style={styles.summaryLabel}>{t('Tổng tiền hàng:', 'Subtotal:')}</Text>
                    <Text style={styles.summaryVal}>{formatCustomerUSD(Number(receiptData.bill.subtotalAmount || 0))}</Text>
                  </View>
                  <View style={styles.summaryLine}>
                    <Text style={styles.summaryLabel}>
                      {t('Giảm giá / KM:', 'Discount:')}{' '}
                      {receiptData.bill.promotion?.code ? `(${receiptData.bill.promotion.code})` : ''}
                    </Text>
                    <Text style={[styles.summaryVal, { color: C.orangeDark }]}>
                      -{formatCustomerUSD(Number(receiptData.bill.discountAmount || 0))}
                    </Text>
                  </View>
                  <View style={styles.summaryLine}>
                    <Text style={styles.summaryLabel}>{t('Thuế / Phí:', 'Tax / Fee:')}</Text>
                    <Text style={styles.summaryVal}>{t('$0.00 (Đã bao gồm)', '$0.00 (Included)')}</Text>
                  </View>
                  <View style={styles.summaryDivider} />
                  <View style={styles.summaryLine}>
                    <Text style={[styles.summaryLabel, { fontWeight: '900', color: C.ink }]}>
                      {t('TỔNG PHẢI THANH TOÁN:', 'TOTAL DUE:')}
                    </Text>
                    <Text style={[styles.summaryVal, { fontSize: 16, fontWeight: '900', color: C.orangeDark }]}>
                      {formatCustomerUSD(Number(receiptData.bill.finalAmount || 0))}
                    </Text>
                  </View>
                  <View style={styles.summaryLine}>
                    <Text style={styles.summaryLabel}>{t('Khách đã thanh toán:', 'Paid amount:')}</Text>
                    <Text style={styles.summaryVal}>{formatCustomerUSD(receiptData.amountPaid)}</Text>
                  </View>
                  <View style={styles.summaryLine}>
                    <Text style={styles.summaryLabel}>{t('Tiền thừa:', 'Change:')}</Text>
                    <Text style={styles.summaryVal}>{formatCustomerUSD(receiptData.changeAmount)}</Text>
                  </View>
                  <View style={styles.summaryLine}>
                    <Text style={styles.summaryLabel}>{t('Phương thức:', 'Payment method:')}</Text>
                    <Text style={[styles.summaryVal, { fontWeight: '800' }]}>{receiptData.paymentMethodLabel}</Text>
                  </View>
                </View>

                <View style={styles.receiptQrBox}>
                  <QrMatrixSvg value={receiptData.qrValue} size={136} color={C.ink} />
                  <Text style={styles.receiptQrTitle}>
                    {t('Mã QR tra cứu hóa đơn điện tử ROMS', 'QR Code for ROMS E-Invoice Lookup')}
                  </Text>
                  <Text style={styles.receiptQrSub}>{receiptData.qrValue}</Text>
                </View>

                <View style={styles.modalActionsRow}>
                  {receiptData.closed ? (
                    <Pressable
                      onPress={() => setReceiptData(null)}
                      style={styles.modalPrimaryBtn}
                    >
                      <Check size={15} color="#FFFFFF" />
                      <Text style={styles.modalPrimaryText}>{t('Đóng hóa đơn', 'Close Receipt')}</Text>
                    </Pressable>
                  ) : (
                    <>
                      <Pressable onPress={() => setReceiptData(null)} style={styles.modalCancelBtn}>
                        <Text style={styles.modalCancelText}>{t('Đóng xem trước', 'Close Preview')}</Text>
                      </Pressable>
                      <Pressable
                        disabled={completeSessionMutation.isPending}
                        onPress={() => completeSessionMutation.mutate(receiptData.bill.id)}
                        style={[styles.modalPrimaryBtn, completeSessionMutation.isPending && { opacity: 0.6 }]}
                      >
                        {completeSessionMutation.isPending ? (
                          <ActivityIndicator size="small" color="#FFFFFF" />
                        ) : (
                          <>
                            <CheckCircle2 size={15} color="#FFFFFF" />
                            <Text style={styles.modalPrimaryText}>
                              {t('Hoàn tất & Chọn bàn khác', 'Complete & Next Table')}
                            </Text>
                          </>
                        )}
                      </Pressable>
                    </>
                  )}
                </View>
              </ScrollView>
            ) : null}
          </View>
        </View>
      </Modal>

      {/* MODAL 5: LỊCH SỬ ĐÃ THU */}
      <Modal visible={historyVisible} transparent animationType="fade" onRequestClose={() => setHistoryVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle}>
                {t('Lịch sử hóa đơn đã thu hôm nay', 'Paid Bills Today')} ({paidBillsToday.length})
              </Text>
              <Pressable onPress={() => setHistoryVisible(false)} style={styles.closeIconBtn}>
                <X size={18} color={C.ink} />
              </Pressable>
            </View>
            <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ gap: 8 }}>
              {paidBillsToday.length === 0 ? (
                <Text style={styles.emptyText}>{t('Chưa có hóa đơn đã thu nào trong hôm nay.', 'No paid bills recorded today.')}</Text>
              ) : (
                paidBillsToday.map((b) => (
                  <View key={b.id} style={styles.historyItemRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 13, fontWeight: '800', color: C.ink }}>
                        {b.billCode} · {t('Bàn', 'Table')} {b.session?.table?.tableNumber || '—'}
                      </Text>
                      <Text style={{ fontSize: 11, color: C.muted }}>
                        {new Date(b.updatedAt || b.createdAt).toLocaleString(isEnglish ? 'en-US' : 'vi-VN')}
                      </Text>
                    </View>
                    <Text style={{ fontSize: 14, fontWeight: '900', color: C.orangeDark }}>
                      {formatCustomerUSD(Number(b.finalAmount))}
                    </Text>
                  </View>
                ))
              )}
            </ScrollView>
            <Pressable
              onPress={() => {
                setHistoryVisible(false)
                navigation.navigate(ROUTES.CASHIER.REVENUE_AUDIT)
              }}
              style={styles.modalPrimaryBtn}
            >
              <Text style={styles.modalPrimaryText}>{t('Xem nhật ký doanh thu đầy đủ', 'Open Full Revenue Audit')}</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* MOBILE MENU SHEET (IOS / COMPACT HEADER OVERFLOW) */}
      <Modal
        visible={!isDesktop && mobileMenuVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setMobileMenuVisible(false)}
      >
        <Pressable style={styles.mobileMenuBackdrop} onPress={() => setMobileMenuVisible(false)}>
          <Pressable style={styles.mobileMenuCard} onPress={() => undefined}>
            <View style={styles.mobileMenuHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.mobileMenuTitle}>{t('Menu Thu ngân ROMS', 'ROMS Cashier Menu')}</Text>
                <Text style={styles.mobileMenuSub}>
                  {t('Máy quầy 01', 'Counter 01')} ·{' '}
                  {nowClock.toLocaleTimeString(isEnglish ? 'en-US' : 'vi-VN', { hour: '2-digit', minute: '2-digit' })}
                </Text>
              </View>
              <Pressable onPress={() => setMobileMenuVisible(false)} style={styles.closeIconBtn}>
                <X size={18} color={C.ink} />
              </Pressable>
            </View>

            <View style={styles.mobileMenuInfoBox}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <UserRound size={15} color={C.orangeDark} />
                <Text style={styles.mobileMenuInfoText}>{user?.fullName || '—'}</Text>
              </View>
              <View style={[styles.mobileMenuStatusPill, !socketConnected && { backgroundColor: C.redSoft, borderColor: C.redBorder }]}>
                {socketConnected ? <Wifi size={12} color={C.success} /> : <WifiOff size={12} color={C.red} />}
                <Text style={[styles.mobileMenuStatusText, !socketConnected && { color: C.red }]}>
                  {socketConnected ? t('Realtime', 'Live') : t('Mất kết nối WS', 'WS Offline')}
                </Text>
              </View>
            </View>

            <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ gap: 8 }}>
              <Pressable
                onPress={() => {
                  setMobileMenuVisible(false)
                  setHistoryVisible(true)
                }}
                style={styles.mobileMenuItem}
              >
                <History size={17} color={C.ink} />
                <Text style={styles.mobileMenuItemText}>
                  {t('Lịch sử đã thu', 'Paid History')} ({paidBillsToday.length})
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  setMobileMenuVisible(false)
                  navigation.navigate(ROUTES.CASHIER.END_OF_DAY)
                }}
                style={styles.mobileMenuItem}
              >
                <BarChart3 size={17} color={C.ink} />
                <Text style={styles.mobileMenuItemText}>{t('Báo cáo cuối ngày', 'End-of-Day Report')}</Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  toggleLocale()
                }}
                style={styles.mobileMenuItem}
              >
                <Globe size={17} color={C.orangeDark} />
                <Text style={styles.mobileMenuItemText}>
                  {t('Ngôn ngữ:', 'Language:')} {locale.toUpperCase()}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  setMobileMenuVisible(false)
                  void logout()
                }}
                style={[styles.mobileMenuItem, styles.mobileMenuItemDanger]}
              >
                <LogOut size={17} color={C.red} />
                <Text style={[styles.mobileMenuItemText, { color: C.red }]}>
                  {t('Đăng xuất tài khoản', 'Sign Out')}
                </Text>
              </Pressable>
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: C.bg },
  topHeader: {
    backgroundColor: C.headerBg,
    borderBottomWidth: 1,
    borderBottomColor: C.headerBorder,
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
  },
  headerTopRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  headerBrandCluster: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 9,
    backgroundColor: C.headerSurface,
    borderWidth: 1,
    borderColor: C.headerBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: { color: '#FFFFFF', fontSize: 16, fontWeight: '900', letterSpacing: 0.3 },
  counterTag: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: C.headerSurface,
    borderWidth: 1,
    borderColor: C.headerBorder,
  },
  counterTagText: { color: '#D4D4D8', fontSize: 10, fontWeight: '800' },
  headerRightCluster: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  staffBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: C.headerSurface,
  },
  staffBadgeText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  clockText: { color: '#A1A1AA', fontSize: 11, fontWeight: '600' },
  shiftActiveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: C.orange,
  },
  shiftActiveText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  shiftCheckInBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: C.orange,
  },
  shiftCheckInText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  socketBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: '#14291D',
    borderWidth: 1,
    borderColor: '#245235',
  },
  socketBadgeOff: {
    backgroundColor: '#2A1818',
    borderColor: '#5C2626',
  },
  socketBadgeText: { color: '#86EFAC', fontSize: 10, fontWeight: '800' },
  iconPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: C.headerSurface,
    borderWidth: 1,
    borderColor: C.headerBorder,
  },
  iconPillText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#2A1818',
    borderWidth: 1,
    borderColor: '#5C2626',
  },
  logoutText: { color: '#FCA5A5', fontSize: 11, fontWeight: '800' },
  headerSubRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 },
  kpiDarkPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: C.headerSurface,
    borderWidth: 1,
    borderColor: C.headerBorder,
  },
  kpiDarkText: { color: C.orangeBorder, fontSize: 11, fontWeight: '800' },
  kpiDarkLabel: { color: '#A1A1AA', fontSize: 10, fontWeight: '800' },
  kpiDarkValue: { color: '#FFFFFF', fontSize: 13, fontWeight: '900' },
  historyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: C.headerSurface,
    borderWidth: 1,
    borderColor: C.headerBorder,
  },
  historyBtnText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },

  mobileTopHeader: { paddingHorizontal: 12, paddingVertical: 8, gap: 7 },
  mobileHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  mobileBrandCluster: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1, minWidth: 0 },
  mobileBrandIcon: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: C.headerSurface,
    borderWidth: 1,
    borderColor: C.headerBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mobileBrandTitle: { color: '#FFFFFF', fontSize: 14, fontWeight: '900', letterSpacing: 0.2 },
  mobileBrandSub: { color: '#A1A1AA', fontSize: 11, fontWeight: '600' },
  mobileHeaderActions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  mobileShiftBtn: {
    height: 34,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: C.orange,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  mobileShiftBtnText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  mobileIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: C.headerSurface,
    borderWidth: 1,
    borderColor: C.headerBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mobileSummaryStrip: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  mobileKpiChip: {
    flex: 1,
    minHeight: 30,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: C.headerSurface,
    borderWidth: 1,
    borderColor: C.headerBorder,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  mobileKpiChipText: { color: C.orangeBorder, fontSize: 11, fontWeight: '800', flexShrink: 1 },
  mobileRevenueChip: {
    minHeight: 30,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: C.headerSurface,
    borderWidth: 1,
    borderColor: C.headerBorder,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  mobileRevenueLabel: { color: '#A1A1AA', fontSize: 10, fontWeight: '800' },
  mobileRevenueVal: { color: '#FFFFFF', fontSize: 12, fontWeight: '900' },
  mobileMenuBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(23,23,23,0.55)',
    justifyContent: 'flex-start',
    alignItems: 'flex-end',
    paddingTop: 64,
    paddingHorizontal: 14,
  },
  mobileMenuCard: {
    width: '100%',
    maxWidth: 340,
    maxHeight: '80%',
    backgroundColor: C.white,
    borderRadius: 16,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: C.border,
  },
  mobileMenuHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  mobileMenuTitle: { fontSize: 15, fontWeight: '900', color: C.ink },
  mobileMenuSub: { fontSize: 11, color: C.muted, fontWeight: '600', marginTop: 1 },
  mobileMenuInfoBox: {
    padding: 11,
    borderRadius: 10,
    backgroundColor: C.bg,
    borderWidth: 1,
    borderColor: C.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  mobileMenuInfoText: { fontSize: 13, fontWeight: '800', color: C.ink },
  mobileMenuStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: C.successSoft,
    borderWidth: 1,
    borderColor: C.successBorder,
  },
  mobileMenuStatusText: { fontSize: 10, fontWeight: '800', color: C.success },
  mobileMenuItem: {
    minHeight: 46,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.white,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  mobileMenuItemDanger: {
    backgroundColor: C.redSoft,
    borderColor: C.redBorder,
  },
  mobileMenuItemText: { fontSize: 13, fontWeight: '800', color: C.ink },

  paymentCallAlertBar: {
    backgroundColor: C.orange,
    paddingHorizontal: 16,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  paymentCallAlertText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800', flex: 1 },

  noticeBar: {
    marginHorizontal: 14,
    marginTop: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: C.successBorder,
    backgroundColor: C.successSoft,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  noticeBarErr: { backgroundColor: C.redSoft, borderColor: C.redBorder },
  noticeBarText: { flex: 1, fontSize: 12, fontWeight: '700', color: C.success },
  retryPillBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 7,
    backgroundColor: C.ink,
  },
  retryPillText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },

  workspace: { flex: 1, flexDirection: 'row', padding: 12, gap: 12 },
  mobileWorkspaceScroll: { flex: 1 },
  mobileWorkspaceContent: { paddingBottom: 32 },
  workspaceStack: { flex: undefined, flexDirection: 'column' },
  fullWidthCol: { width: '100%', flex: undefined },
  mobileInnerList: { gap: 8, paddingBottom: 4 },
  mobileItemsList: { paddingBottom: 4 },

  leftCol: {
    width: 300,
    backgroundColor: C.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    padding: 12,
    gap: 8,
  },
  colHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  colHeading: { fontSize: 12, fontWeight: '900', color: C.ink, letterSpacing: 0.4 },
  openBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: C.orangeSoft,
    borderWidth: 1,
    borderColor: C.orangeBorder,
  },
  openBadgeText: { fontSize: 10, fontWeight: '800', color: C.orangeDark },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 36,
    paddingHorizontal: 10,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.bg,
  },
  searchInput: { flex: 1, fontSize: 12, color: C.ink },
  filterScroll: { flexGrow: 0, flexShrink: 0 },
  floorTabsRow: { gap: 6, alignItems: 'center', paddingVertical: 1 },
  floorTab: {
    height: 30,
    paddingHorizontal: 10,
    borderRadius: 7,
    backgroundColor: C.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floorTabActive: { backgroundColor: C.ink },
  floorTabText: { fontSize: 11, fontWeight: '700', color: C.textSecondary },
  floorTabTextActive: { color: '#FFFFFF' },
  floorSubChip: {
    height: 26,
    paddingHorizontal: 9,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floorSubChipActive: { borderColor: C.orange, backgroundColor: C.orangeSoft },
  floorSubText: { fontSize: 10.5, fontWeight: '700', color: C.muted },
  floorSubTextActive: { color: C.orangeDark },
  queueScroll: { flex: 1 },
  queueCard: {
    padding: 11,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.white,
    gap: 4,
  },
  queueCardPayRequested: { borderColor: C.orangeBorder, backgroundColor: '#FFFDF9' },
  queueCardSelected: { borderWidth: 1.8, borderColor: C.orange, backgroundColor: C.orangeSoft },
  queueCardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  queueTableName: { fontSize: 14, fontWeight: '900', color: C.ink },
  floorTag: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6, backgroundColor: C.surfaceMuted },
  floorTagText: { fontSize: 10, fontWeight: '700', color: C.textSecondary },
  queueItemCount: { fontSize: 11, fontWeight: '600', color: C.muted },
  queueOrderCode: { fontSize: 11, fontWeight: '600', color: C.textSecondary },
  queueCardBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
  queueAmount: { fontSize: 14, fontWeight: '900', color: C.orangeDark },
  payCallPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: C.orange,
  },
  payCallPillText: { fontSize: 10, fontWeight: '800', color: '#FFFFFF' },
  servedPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: C.successSoft,
    borderWidth: 1,
    borderColor: C.successBorder,
  },
  servingPill: { backgroundColor: C.orangeSoft, borderColor: C.orangeBorder },
  servedPillText: { fontSize: 10, fontWeight: '800', color: C.success },
  ackMetaText: { fontSize: 10, fontWeight: '700', color: C.orangeDark, marginTop: 2 },

  centerCol: {
    flex: 1,
    backgroundColor: C.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    padding: 14,
    gap: 10,
  },
  centerTopBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  centerTableTitle: { fontSize: 18, fontWeight: '900', color: C.ink },
  orderCodeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: C.surfaceMuted,
  },
  orderCodeBadgeText: { fontSize: 11, fontWeight: '700', color: C.textSecondary },
  centerTableSub: { fontSize: 12, color: C.textSecondary },
  approvalReqBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: C.warnBorder,
    backgroundColor: C.warnSoft,
  },
  approvalReqBtnText: { fontSize: 11, fontWeight: '800', color: C.warn },
  tableHeadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  thCell: { fontSize: 10, fontWeight: '800', color: C.muted },
  itemsScroll: { flex: 1 },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  itemName: { fontSize: 13, fontWeight: '800', color: C.ink },
  itemBadgeRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  itemStatusPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 5,
    backgroundColor: C.successSoft,
    borderWidth: 1,
    borderColor: C.successBorder,
  },
  itemStatusText: { fontSize: 10, fontWeight: '700', color: C.success },
  itemOrderTime: { fontSize: 10, color: C.muted },
  itemNotes: { fontSize: 11, color: C.muted },
  tdCell: { fontSize: 12, color: C.ink },
  tdCellStrong: { fontSize: 13, fontWeight: '900', color: C.ink },
  centerFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: C.border,
  },
  footerMuted: { fontSize: 12, color: C.muted },
  footerTotal: { fontSize: 15, fontWeight: '900', color: C.ink },

  rightCol: {
    width: 340,
    backgroundColor: C.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    padding: 14,
    gap: 10,
  },
  sideCard: {
    padding: 11,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.bg,
    gap: 7,
  },
  sideCardTitle: { fontSize: 10, fontWeight: '900', color: C.ink, letterSpacing: 0.4 },
  sideInput: {
    height: 36,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: C.borderStrong,
    backgroundColor: C.white,
    fontSize: 12,
    color: C.ink,
  },
  checkBtn: {
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: C.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBtnText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  memberFoundBox: { padding: 8, borderRadius: 8, backgroundColor: C.orangeSoft, borderWidth: 1, borderColor: C.orangeBorder },
  memberName: { fontSize: 12, fontWeight: '800', color: C.ink },
  memberMeta: { fontSize: 11, color: C.orangeDark },
  memberNotFound: { fontSize: 11, color: C.muted },
  promoChip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: C.borderStrong,
    backgroundColor: C.white,
  },
  promoChipText: { fontSize: 10, fontWeight: '700', color: C.ink },
  discountReqRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: 4 },
  applySmallBtn: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, backgroundColor: C.orange },
  applySmallBtnText: { color: '#FFFFFF', fontSize: 10, fontWeight: '800' },
  splitBillChip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: C.borderStrong,
    backgroundColor: C.white,
  },
  splitBillChipActive: { borderColor: C.orange, backgroundColor: C.orangeSoft },
  splitBillChipPaid: { opacity: 0.65 },
  splitBillChipText: { fontSize: 12, fontWeight: '700', color: C.ink },
  splitBillChipStatus: { fontSize: 11, fontWeight: '800' },
  summaryLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  summaryLabel: { fontSize: 12, color: C.textSecondary },
  summaryVal: { fontSize: 12, fontWeight: '800', color: C.ink },
  summaryDivider: { height: 1, backgroundColor: C.border, marginVertical: 3 },
  totalMainLabel: { fontSize: 12, fontWeight: '900', color: C.ink },
  totalSubHint: { fontSize: 10, color: C.muted },
  totalMainVal: { fontSize: 20, fontWeight: '900', color: C.orange },
  splitActionBtn: {
    height: 40,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: C.orangeBorder,
    backgroundColor: C.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  splitActionText: { fontSize: 12, fontWeight: '800', color: C.orangeDark },
  payPrimaryBtn: {
    height: 46,
    borderRadius: 10,
    backgroundColor: C.orange,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  payPrimaryText: { color: '#FFFFFF', fontSize: 13, fontWeight: '900', letterSpacing: 0.3 },
  methodsCaption: { alignItems: 'center' },
  methodsCaptionText: { fontSize: 10, color: C.muted },

  emptyCard: { padding: 24, borderRadius: 12, backgroundColor: C.surfaceMuted, alignItems: 'center' },
  emptyText: { fontSize: 12, color: C.muted, textAlign: 'center' },

  modalBackdrop: { flex: 1, backgroundColor: 'rgba(23,23,23,0.55)', alignItems: 'center', justifyContent: 'center', padding: 14 },
  modalCard: { width: '100%', maxWidth: 520, maxHeight: '90%', backgroundColor: C.white, borderRadius: 16, padding: 18, gap: 14 },
  modalCardNoPad: { width: '100%', maxWidth: 560, maxHeight: '90%', backgroundColor: C.white, borderRadius: 16, overflow: 'hidden' },
  modalHead: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 },
  modalTitle: { fontSize: 16, fontWeight: '900', color: C.ink },
  modalSubtitle: { fontSize: 12, color: C.textSecondary, marginTop: 2 },
  closeIconBtn: { width: 32, height: 32, borderRadius: 8, backgroundColor: C.surfaceMuted, alignItems: 'center', justifyContent: 'center' },
  modalDarkHeader: {
    backgroundColor: C.headerBg,
    paddingHorizontal: 18,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  modalDarkTitle: { color: '#FFFFFF', fontSize: 14, fontWeight: '900' },

  balanceBanner: {
    padding: 12,
    borderRadius: 10,
    backgroundColor: C.orangeSoft,
    borderWidth: 1,
    borderColor: C.orangeBorder,
  },
  balanceBannerText: { fontSize: 13, fontWeight: '800', color: C.orangeDark },
  splitTabRow: { flexDirection: 'row', gap: 8 },
  splitTabBtn: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: C.borderStrong,
    backgroundColor: C.surfaceMuted,
    alignItems: 'center',
  },
  splitTabBtnActive: { backgroundColor: C.orange, borderColor: C.orange },
  splitTabText: { fontSize: 12, fontWeight: '800', color: C.textSecondary },
  splitTabTextActive: { color: '#FFFFFF' },
  fieldLabel: { fontSize: 11, fontWeight: '800', color: C.ink },
  modalInput: {
    height: 40,
    paddingHorizontal: 12,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: C.borderStrong,
    backgroundColor: C.white,
    fontSize: 13,
    color: C.ink,
  },
  readOnlyBox: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.surfaceMuted,
    fontSize: 13,
    fontWeight: '700',
    color: C.ink,
  },
  helperText: { fontSize: 12, color: C.textSecondary },
  splitItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: C.border,
  },
  splitQtyInput: {
    width: 64,
    height: 36,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: C.borderStrong,
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '800',
    color: C.ink,
  },
  urgencyChip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: C.borderStrong,
    alignItems: 'center',
  },
  urgencyText: { fontSize: 11, fontWeight: '700', color: C.ink },

  payTabsBar: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: C.border },
  payMethodTab: {
    flex: 1,
    paddingVertical: 11,
    paddingHorizontal: 6,
    alignItems: 'center',
    gap: 4,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  payMethodTabActive: { borderBottomColor: C.orange, backgroundColor: C.orangeSoft },
  payMethodTabText: { fontSize: 11, fontWeight: '700', color: C.muted, textAlign: 'center' },
  payMethodTabTextActive: { color: C.orangeDark, fontWeight: '900' },
  dueBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    backgroundColor: C.bg,
    borderWidth: 1,
    borderColor: C.border,
  },
  dueCaption: { fontSize: 10, fontWeight: '800', color: C.muted },
  dueVal: { fontSize: 22, fontWeight: '900', color: C.ink },
  quickChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: C.borderStrong,
    backgroundColor: C.bg,
  },
  quickChipText: { fontSize: 12, fontWeight: '700', color: C.ink },
  changeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    padding: 12,
    borderRadius: 10,
    backgroundColor: C.orangeSoft,
    borderWidth: 1,
    borderColor: C.orangeBorder,
  },
  changeTitle: { fontSize: 12, fontWeight: '800', color: C.orangeDark },
  changeSub: { fontSize: 11, color: C.textSecondary },
  changeVal: { fontSize: 18, fontWeight: '900', color: C.orangeDark },

  qrPanel: {
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.orangeBorder,
    backgroundColor: C.white,
    alignItems: 'center',
    gap: 8,
  },
  qrPanelTitle: { fontSize: 12, fontWeight: '900', color: C.ink },
  qrBoxWrap: { padding: 10, borderRadius: 10, borderWidth: 1, borderColor: C.border, backgroundColor: C.white },
  qrAmountText: { fontSize: 18, fontWeight: '900', color: C.orange },
  qrRefCaption: { fontSize: 11, color: C.textSecondary, fontWeight: '600' },

  receiptLogoBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: C.headerBg,
  },
  receiptLogoText: { fontSize: 12, fontWeight: '900', color: C.orange, letterSpacing: 0.8 },
  receiptMetaCard: {
    padding: 10,
    borderRadius: 9,
    backgroundColor: C.bg,
    borderWidth: 1,
    borderColor: C.border,
    gap: 4,
  },
  receiptMetaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  receiptMetaLabel: { fontSize: 11, color: C.muted, fontWeight: '600' },
  receiptMetaVal: { fontSize: 11, color: C.ink, fontWeight: '800', flexShrink: 1, textAlign: 'right' },
  receiptItemsTable: {
    borderRadius: 9,
    borderWidth: 1,
    borderColor: C.border,
    padding: 8,
    backgroundColor: C.white,
  },
  receiptTableHead: {
    flexDirection: 'row',
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  receiptItemLine: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 5,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  receiptTotalsBox: {
    padding: 10,
    borderRadius: 9,
    backgroundColor: C.bg,
    borderWidth: 1,
    borderColor: C.border,
    gap: 5,
  },
  receiptQrBox: {
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.white,
    alignItems: 'center',
    gap: 6,
  },
  receiptQrTitle: { fontSize: 11, fontWeight: '800', color: C.ink, textAlign: 'center' },
  receiptQrSub: { fontSize: 10, color: C.muted, textAlign: 'center' },

  modalActionsRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
  modalCancelBtn: {
    flex: 1,
    minHeight: 42,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: C.borderStrong,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  modalCancelText: { fontSize: 12, fontWeight: '800', color: C.ink },
  modalPrimaryBtn: {
    flex: 1.5,
    minHeight: 42,
    borderRadius: 9,
    backgroundColor: C.orange,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 12,
  },
  modalPrimaryText: { fontSize: 12, fontWeight: '900', color: '#FFFFFF', textAlign: 'center' },
  historyItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 11,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: C.border,
  },
})
