
import React, { useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { orderService } from '@/services/modules/orderService'
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native'
import { useNavigation } from '@react-navigation/native'
import {
  Search,
  Bell,
  SlidersHorizontal,
  Flame,
  Printer,
  MessageSquare,
  Check,
  CheckCheck,
  Volume2,
  RefreshCw,
  Filter,
  Pause,
  Play,
  Clock,
  Menu,
  X,
  ChefHat,
} from 'lucide-react-native'

import ChefSidebar from '@/components/kitchen/ChefSidebar'

/* =========================================================
 * TYPES
 * ========================================================= */

export type Station = 'Grill' | 'Sauté' | 'Garde Manger' | 'All'
export type OrderStatus = 'incoming' | 'in_progress' | 'window'

export interface OrderItem {
  id: string
  name: string
  quantity: number
  station: 'Grill' | 'Sauté' | 'Garde Manger'
  status: 'pending' | 'cooking' | 'done'
  modifier?: string
  notes?: string[]
  allergy?: string
  progressPercent?: number
}

export interface TicketOrder {
  id: string
  orderNumber: string
  table: string
  isVIP?: boolean
  server: string
  elapsedTime: string
  isOverdue?: boolean
  status: OrderStatus
  items: OrderItem[]
}

/* =========================================================
 * COLORS
 * ========================================================= */

const COLORS = {
  background: '#F8FAFC',
  white: '#FFFFFF',
  navy: '#111827',
  text: '#1E293B',
  heading: '#0F172A',
  muted: '#64748B',
  lightMuted: '#94A3B8',
  border: '#E2E8F0',
  brown: '#8B5A19',
  brownDark: '#724813',
  amber: '#F59E0B',
  amberLight: '#FEF3C7',
  red: '#DC2626',
  redLight: '#FEF2F2',
  green: '#059669',
  slateLight: '#F1F5F9',
  orange: '#F97316',
}

/* =========================================================
 * SAMPLE DATA
 * ========================================================= */

const INITIAL_ORDERS: TicketOrder[] = [
  {
    id: 't-1',
    orderNumber: '#8492',
    table: 'TABLE 12',
    server: 'Mia',
    elapsedTime: '02:15',
    status: 'incoming',
    items: [
      {
        id: 'i-1',
        name: 'Wagyu Ribeye',
        quantity: 1,
        station: 'Grill',
        status: 'pending',
        modifier: 'MR (Med Rare)',
        notes: ['- No Asparagus', '+ Sub Pommes Frites'],
      },
      {
        id: 'i-2',
        name: 'Scallop Crudo',
        quantity: 1,
        station: 'Garde Manger',
        status: 'pending',
        allergy: 'ALLERGY: Nuts',
      },
    ],
  },
  {
    id: 't-2',
    orderNumber: '#8493',
    table: 'TABLE 4',
    server: 'David',
    elapsedTime: '00:45',
    status: 'incoming',
    items: [
      {
        id: 'i-3',
        name: 'Truffle Risotto',
        quantity: 2,
        station: 'Sauté',
        status: 'pending',
      },
    ],
  },
  {
    id: 't-3',
    orderNumber: '#8488',
    table: 'TABLE 8',
    isVIP: true,
    server: 'Elena',
    elapsedTime: '18:30',
    isOverdue: true,
    status: 'in_progress',
    items: [
      {
        id: 'i-4',
        name: 'Oysters (Dozen)',
        quantity: 1,
        station: 'Garde Manger',
        status: 'done',
      },
      {
        id: 'i-5',
        name: 'Duck Breast',
        quantity: 1,
        station: 'Sauté',
        status: 'cooking',
        progressPercent: 70,
      },
    ],
  },
  {
    id: 't-4',
    orderNumber: '#8490',
    table: 'TABLE 22',
    server: 'James',
    elapsedTime: '08:12',
    status: 'in_progress',
    items: [
      {
        id: 'i-6',
        name: 'Branzino Whole',
        quantity: 2,
        station: 'Grill',
        status: 'cooking',
        progressPercent: 45,
      },
    ],
  },
  {
    id: 't-5',
    orderNumber: '#8485',
    table: 'BAR 3',
    server: 'Alex',
    elapsedTime: '14:20',
    status: 'window',
    items: [
      {
        id: 'i-7',
        name: 'Artisan Cheese Board',
        quantity: 1,
        station: 'Garde Manger',
        status: 'done',
      },
      {
        id: 'i-8',
        name: 'House Focaccia',
        quantity: 1,
        station: 'Garde Manger',
        status: 'done',
      },
    ],
  },
]

const STATIONS: Station[] = [
  'All',
  'Grill',
  'Sauté',
  'Garde Manger',
]

const STATUS_LABELS: Record<OrderStatus, string> = {
  incoming: 'Incoming',
  in_progress: 'In Progress',
  window: 'Window',
}

/* =========================================================
 * MAIN SCREEN
 * ========================================================= */

export default function KitchenQueueScreen() {
  const navigation = useNavigation<any>()
  const { width } = useWindowDimensions()

  const isDesktop = width >= 900
  const isWideDesktop = width >= 1100

  const queueQuery = useQuery({
    queryKey: ['kitchen', 'queue'],
    queryFn: () => orderService.getKitchenQueue(),
    refetchInterval: 10000,
  })

  const [orders, setOrders] = useState<TicketOrder[]>([])

  useEffect(() => {
    if (!Array.isArray(queueQuery.data)) return
    const mapped: TicketOrder[] = queueQuery.data.map((o: any) => {
      const items: OrderItem[] = (o.orderItems ?? []).map((it: any) => {
        const st = it.itemStatus === 'COOKING' ? 'cooking' : it.itemStatus === 'READY' ? 'done' : 'pending'
        return {
          id: it.id,
          name: it.menuItem?.name ?? 'Menu Item',
          quantity: Number(it.quantity ?? 1),
          station: 'Grill',
          status: st,
          notes: it.notes ? [it.notes] : undefined,
          progressPercent: st === 'done' ? 100 : st === 'cooking' ? 50 : 0,
        }
      })
      const allDone = items.length > 0 && items.every((i) => i.status === 'done')
      const anyCooking = items.some((i) => i.status === 'cooking')
      const status: OrderStatus = allDone ? 'window' : anyCooking ? 'in_progress' : 'incoming'
      const elapsedMin = o.createdAt ? Math.max(0, Math.floor((Date.now() - new Date(o.createdAt).getTime()) / 60000)) : 0
      return {
        id: o.id,
        orderNumber: o.orderCode ?? o.id.slice(0, 6),
        table: o.session?.table?.tableNumber ? `TABLE ${o.session.table.tableNumber}` : 'TABLE --',
        server: 'Staff',
        elapsedTime: `${String(elapsedMin).padStart(2, '0')}:00`,
        isOverdue: elapsedMin > 15,
        status,
        items,
      }
    })
    setOrders(mapped)
  }, [queueQuery.data])
  const [selectedStation, setSelectedStation] = useState<Station>('All')
  const [isExpediterActive, setIsExpediterActive] = useState(true)
  const [searchText, setSearchText] = useState('')
  const [activeTab, setActiveTab] = useState<OrderStatus>('incoming')
  const [sidebarVisible, setSidebarVisible] = useState(false)

  /* =======================================================
   * FILTERING
   * ======================================================= */

  const filteredOrders = useMemo(() => {
    const keyword = searchText.trim().toLowerCase()

    return orders.filter((order) => {
      const matchesStation =
        selectedStation === 'All' ||
        order.items.some((item) => item.station === selectedStation)

      const matchesSearch =
        !keyword ||
        order.orderNumber.toLowerCase().includes(keyword) ||
        order.table.toLowerCase().includes(keyword) ||
        order.server.toLowerCase().includes(keyword) ||
        order.items.some((item) =>
          item.name.toLowerCase().includes(keyword),
        )

      return matchesStation && matchesSearch
    })
  }, [orders, selectedStation, searchText])

  const incomingOrders = filteredOrders.filter(
    (order) => order.status === 'incoming',
  )

  const inProgressOrders = filteredOrders.filter(
    (order) => order.status === 'in_progress',
  )

  const windowOrders = filteredOrders.filter(
    (order) => order.status === 'window',
  )

  const counts: Record<OrderStatus, number> = {
    incoming: incomingOrders.length,
    in_progress: inProgressOrders.length,
    window: windowOrders.length,
  }

  const activeOrders =
    activeTab === 'incoming'
      ? incomingOrders
      : activeTab === 'in_progress'
        ? inProgressOrders
        : windowOrders

  /* =======================================================
   * SIDEBAR NAVIGATION
   * ======================================================= */

  const handleSidebarNavigate = (key: string) => {
    setSidebarVisible(false)

    const routes: Record<string, string> = {
      dashboard: 'KitchenDashboard',
      queue: 'KitchenQueue',
      menu: 'ChefMenuManagement',
      inventory: 'KitchenInventory',
      analytics: 'ChefAIAnalytics',
    }

    const routeName = routes[key]

    if (routeName) {
      navigation.navigate(routeName)
    }
  }

  /* =======================================================
   * ORDER ACTIONS
   * ======================================================= */

  const handleFireOrder = async (orderId: string) => {
    const target = orders.find((o) => o.id === orderId)
    setOrders((previous) =>
      previous.map((order) =>
        order.id === orderId
          ? {
              ...order,
              status: 'in_progress',
              items: order.items.map((item) => ({
                ...item,
                status: 'cooking',
                progressPercent: 20,
              })),
            }
          : order,
      ),
    )
    setActiveTab('in_progress')
    if (target) {
      await Promise.allSettled(
        target.items.map((item) => orderService.updateItemStatus(orderId, item.id, 'COOKING')),
      )
      void queueQuery.refetch()
    }
  }

  const handleMarkReady = async (orderId: string) => {
    const target = orders.find((o) => o.id === orderId)
    setOrders((previous) =>
      previous.map((order) =>
        order.id === orderId
          ? {
              ...order,
              status: 'window',
              items: order.items.map((item) => ({
                ...item,
                status: 'done',
                progressPercent: 100,
              })),
            }
          : order,
      ),
    )
    setActiveTab('window')
    if (target) {
      await Promise.allSettled(
        target.items.map((item) => orderService.updateItemStatus(orderId, item.id, 'READY')),
      )
      void queueQuery.refetch()
    }
  }

  const handlePageRunner = (orderId: string) => {
    Alert.alert(
      'Complete order',
      'Confirm that the runner has collected this order?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: () => {
            setOrders((previous) =>
              previous.filter((order) => order.id !== orderId),
            )
          },
        },
      ],
    )
  }

  const handlePrint = (orderNumber: string) => {
    Alert.alert(
      'Print ticket',
      `Printing for order ${orderNumber} is not connected to a printer yet.`,
    )
  }

  const handleChat = (orderNumber: string) => {
    Alert.alert(
      'Order chat',
      `Chat for order ${orderNumber} has not been connected yet.`,
    )
  }

  /* =======================================================
   * HEADER
   * ======================================================= */

  const renderHeader = () => (
    <View style={styles.header}>
      {!isDesktop && (
        <Pressable
          style={styles.menuButton}
          onPress={() => setSidebarVisible(true)}
        >
          <Menu size={21} color={COLORS.text} />
        </Pressable>
      )}

      <View style={styles.headerBrand}>
        <View style={styles.headerLogo}>
          <ChefHat size={19} color={COLORS.orange} />
        </View>

        <View style={styles.headerBrandText}>
          <Text style={styles.brandTitle}>ROMS Kitchen</Text>
          <Text style={styles.brandSubtitle}>KITCHEN OPERATIONS</Text>
        </View>
      </View>

      <View style={styles.searchContainer}>
        <Search size={17} color={COLORS.lightMuted} />

        <TextInput
          value={searchText}
          onChangeText={setSearchText}
          placeholder="Search orders, tables, dishes..."
          placeholderTextColor={COLORS.lightMuted}
          style={styles.searchInput}
          returnKeyType="search"
        />

        {searchText.length > 0 && (
          <Pressable onPress={() => setSearchText('')}>
            <X size={16} color={COLORS.muted} />
          </Pressable>
        )}
      </View>

      <View style={styles.headerActions}>
        <Pressable
          style={styles.iconButton}
          onPress={() =>
            Alert.alert('Notifications', 'No new notifications.')
          }
        >
          <Bell size={19} color={COLORS.text} />
          <View style={styles.notificationDot} />
        </Pressable>

        <Pressable
          style={styles.iconButton}
          onPress={() =>
            Alert.alert(
              'Queue settings',
              'Queue settings are not connected yet.',
            )
          }
        >
          <SlidersHorizontal size={19} color={COLORS.text} />
        </Pressable>
      </View>
    </View>
  )

  /* =======================================================
   * STATION FILTERS
   * ======================================================= */

  const renderStationFilters = () => (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.stationList}
    >
      {STATIONS.map((station) => {
        const active = selectedStation === station

        return (
          <Pressable
            key={station}
            onPress={() => setSelectedStation(station)}
            style={[
              styles.stationButton,
              active && styles.stationButtonActive,
            ]}
          >
            <Text
              style={[
                styles.stationButtonText,
                active && styles.stationButtonTextActive,
              ]}
            >
              {station === 'All' ? 'All Stations' : station}
            </Text>
          </Pressable>
        )
      })}
    </ScrollView>
  )

  /* =======================================================
   * ORDER ITEM
   * ======================================================= */

  const renderItem = (item: OrderItem, mode: OrderStatus) => (
    <View key={item.id} style={styles.itemContainer}>
      <View style={styles.itemTopRow}>
        <View style={styles.itemNameContainer}>
          {mode === 'in_progress' && item.status === 'done' ? (
            <Check size={16} color={COLORS.muted} />
          ) : (
            <View style={styles.quantityBadge}>
              <Text style={styles.quantityText}>{item.quantity}</Text>
            </View>
          )}

          <Text
            style={[
              styles.itemName,
              mode === 'in_progress' &&
                item.status === 'done' &&
                styles.itemDoneText,
            ]}
          >
            {item.name}
          </Text>
        </View>

        <Text style={styles.itemStation}>{item.station}</Text>
      </View>

      {mode === 'incoming' && item.modifier && (
        <View style={styles.itemExtra}>
          <Text style={styles.modifierText}>{item.modifier}</Text>
        </View>
      )}

      {mode === 'incoming' &&
        item.notes?.map((note, index) => (
          <Text
            key={`${item.id}-note-${index}`}
            style={styles.itemNote}
          >
            {note}
          </Text>
        ))}

      {mode === 'incoming' && item.allergy && (
        <View style={styles.allergyBox}>
          <Text style={styles.allergyText}>{item.allergy}</Text>
        </View>
      )}

      {mode === 'in_progress' && item.status === 'cooking' && (
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              { width: `${item.progressPercent ?? 40}%` },
            ]}
          />
        </View>
      )}
    </View>
  )

  /* =======================================================
   * ORDER CARD
   * ======================================================= */

  const renderOrderCard = (
    order: TicketOrder,
    mode: OrderStatus,
  ) => {
    const isIncoming = mode === 'incoming'
    const isProgress = mode === 'in_progress'
    const isWindow = mode === 'window'

    return (
      <View
        key={order.id}
        style={[
          styles.orderCard,
          isIncoming && styles.incomingCard,
          isProgress && styles.progressCard,
          isProgress && order.isOverdue && styles.overdueCard,
        ]}
      >
        <View style={styles.orderCardBody}>
          <View style={styles.orderHeader}>
            <View style={styles.orderHeading}>
              <Text
                style={[
                  styles.tableName,
                  order.isVIP && styles.vipText,
                ]}
              >
                {order.table}
                {order.isVIP ? '  (VIP)' : ''}
              </Text>

              <Text style={styles.orderNumber}>
                Order {order.orderNumber}
              </Text>
            </View>

            <View style={styles.orderMeta}>
              <Text style={styles.serverText}>
                Server: {order.server}
              </Text>

              {!isWindow && (
                <Text
                  style={[
                    styles.elapsedTime,
                    order.isOverdue && styles.overdueText,
                  ]}
                >
                  {order.elapsedTime}
                </Text>
              )}
            </View>
          </View>

          <View style={styles.itemsList}>
            {order.items.map((item) => renderItem(item, mode))}
          </View>
        </View>

        {isIncoming && (
          <View style={styles.cardActions}>
            <Pressable
              style={styles.secondaryAction}
              onPress={() => handlePrint(order.orderNumber)}
            >
              <Printer size={15} color={COLORS.text} />
              <Text style={styles.secondaryActionText}>Print</Text>
            </Pressable>

            <Pressable
              style={styles.primaryAction}
              onPress={() => handleFireOrder(order.id)}
            >
              <Flame size={16} color={COLORS.white} />
              <Text style={styles.primaryActionText}>Fire Order</Text>
            </Pressable>
          </View>
        )}

        {isProgress && (
          <View style={styles.progressActions}>
            <Pressable
              style={styles.chatAction}
              onPress={() => handleChat(order.orderNumber)}
            >
              <MessageSquare size={15} color={COLORS.text} />
              <Text style={styles.secondaryActionText}>Chat</Text>
            </Pressable>

            <Pressable
              style={styles.readyAction}
              onPress={() => handleMarkReady(order.id)}
            >
              <Check size={16} color={COLORS.brown} />
              <Text style={styles.readyActionText}>Mark Ready</Text>
            </Pressable>
          </View>
        )}

        {isWindow && (
          <Pressable
            style={styles.runnerAction}
            onPress={() => handlePageRunner(order.id)}
          >
            <Volume2 size={17} color={COLORS.text} />
            <Text style={styles.runnerActionText}>Page Runner</Text>
          </Pressable>
        )}
      </View>
    )
  }

  /* =======================================================
   * EMPTY STATE
   * ======================================================= */

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <CheckCheck size={30} color={COLORS.lightMuted} />

      <Text style={styles.emptyTitle}>No orders here</Text>

      <Text style={styles.emptyDescription}>
        Orders matching this station and status will appear here.
      </Text>
    </View>
  )

  /* =======================================================
   * QUEUE COLUMN - DESKTOP
   * ======================================================= */

  const renderQueueColumn = (
    status: OrderStatus,
    data: TicketOrder[],
  ) => (
    <View key={status} style={styles.queueColumn}>
      <View style={styles.columnHeader}>
        <View style={styles.columnTitleGroup}>
          <Text style={styles.columnTitle}>
            {STATUS_LABELS[status]}
          </Text>

          <View
            style={[
              styles.countBadge,
              status === 'in_progress' && styles.countBadgeActive,
              status === 'window' && styles.countBadgeWindow,
            ]}
          >
            <Text
              style={[
                styles.countText,
                status === 'in_progress' && styles.countTextActive,
              ]}
            >
              {data.length}
            </Text>
          </View>
        </View>

        {status === 'incoming' && (
          <Filter size={17} color={COLORS.muted} />
        )}

        {status === 'in_progress' && (
          <RefreshCw size={17} color={COLORS.muted} />
        )}

        {status === 'window' && (
          <CheckCheck size={17} color={COLORS.green} />
        )}
      </View>

      <View style={styles.columnCards}>
        {data.length === 0
          ? renderEmptyState()
          : data.map((order) => renderOrderCard(order, status))}
      </View>
    </View>
  )

  /* =======================================================
   * MOBILE TABS
   * ======================================================= */

  const renderMobileTabs = () => {
    const tabs: OrderStatus[] = [
      'incoming',
      'in_progress',
      'window',
    ]

    return (
      <View style={styles.mobileTabs}>
        {tabs.map((tab) => {
          const active = activeTab === tab

          return (
            <Pressable
              key={tab}
              onPress={() => setActiveTab(tab)}
              style={[
                styles.mobileTab,
                active && styles.mobileTabActive,
              ]}
            >
              <Text
                style={[
                  styles.mobileTabText,
                  active && styles.mobileTabTextActive,
                ]}
                numberOfLines={1}
              >
                {STATUS_LABELS[tab]}
              </Text>

              <View
                style={[
                  styles.mobileTabCount,
                  active && styles.mobileTabCountActive,
                ]}
              >
                <Text
                  style={[
                    styles.mobileTabCountText,
                    active && styles.mobileTabCountTextActive,
                  ]}
                >
                  {counts[tab]}
                </Text>
              </View>
            </Pressable>
          )
        })}
      </View>
    )
  }

  /* =======================================================
   * SUMMARY CARDS
   * ======================================================= */

  const renderSummaryCards = () => (
    <View style={styles.summaryRow}>
      <View style={styles.summaryCard}>
        <View style={styles.summaryTop}>
          <Text style={styles.summaryLabel}>Incoming</Text>
          <View style={[styles.summaryIcon, styles.incomingSummaryIcon]}>
            <Clock size={15} color={COLORS.brown} />
          </View>
        </View>
        <Text style={styles.summaryValue}>{incomingOrders.length}</Text>
        <Text style={styles.summaryCaption}>New orders</Text>
      </View>

      <View style={styles.summaryCard}>
        <View style={styles.summaryTop}>
          <Text style={styles.summaryLabel}>In Progress</Text>
          <View style={[styles.summaryIcon, styles.progressSummaryIcon]}>
            <Flame size={15} color="#B45309" />
          </View>
        </View>
        <Text style={styles.summaryValue}>{inProgressOrders.length}</Text>
        <Text style={styles.summaryCaption}>Being prepared</Text>
      </View>

      <View style={styles.summaryCard}>
        <View style={styles.summaryTop}>
          <Text style={styles.summaryLabel}>Window</Text>
          <View style={[styles.summaryIcon, styles.windowSummaryIcon]}>
            <Check size={15} color={COLORS.green} />
          </View>
        </View>
        <Text style={styles.summaryValue}>{windowOrders.length}</Text>
        <Text style={styles.summaryCaption}>Ready to serve</Text>
      </View>
    </View>
  )

  /* =======================================================
   * PAGE CONTENT
   * ======================================================= */

  const renderPageContent = () => (
    <ScrollView
      style={styles.mainScroll}
      contentContainerStyle={[
        styles.mainContent,
        isWideDesktop && styles.mainContentWide,
      ]}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.titleSection}>
        <View style={styles.titleTextGroup}>
          <Text style={styles.pageTitle}>Kitchen Queue</Text>
          <Text style={styles.pageSubtitle}>
            Kitchen service ·{' '}
            <Text style={styles.openOrdersText}>
              {orders.length} Open Orders
            </Text>
          </Text>
        </View>

        <Pressable
          onPress={() =>
            setIsExpediterActive((previous) => !previous)
          }
          style={[
            styles.expediterButton,
            !isExpediterActive && styles.expediterPaused,
          ]}
        >
          {isExpediterActive ? (
            <Pause size={14} color={COLORS.red} />
          ) : (
            <Play size={14} color={COLORS.text} />
          )}

          <View
            style={[
              styles.expediterDot,
              !isExpediterActive && styles.expediterDotPaused,
            ]}
          />

          <Text style={styles.expediterText}>
            Expediter {isExpediterActive ? 'Active' : 'Paused'}
          </Text>
        </Pressable>
      </View>

      {/* STATION FILTER */}
      <View style={styles.filterSection}>
        <View style={styles.filterHeading}>
          <Filter size={15} color={COLORS.muted} />
          <Text style={styles.filterLabel}>Kitchen station</Text>
        </View>

        {renderStationFilters()}
      </View>

      {/* SUMMARY */}
      {renderSummaryCards()}

      {/* DESKTOP: THREE COLUMNS */}
      {isWideDesktop ? (
        <View style={styles.desktopQueueGrid}>
          {renderQueueColumn('incoming', incomingOrders)}
          {renderQueueColumn('in_progress', inProgressOrders)}
          {renderQueueColumn('window', windowOrders)}
        </View>
      ) : (
        <>
          {/* MOBILE / TABLET: TABS */}
          {renderMobileTabs()}

          <View style={styles.activeColumn}>
            <View style={styles.activeColumnHeader}>
              <View style={styles.columnTitleGroup}>
                <Text style={styles.activeColumnTitle}>
                  {STATUS_LABELS[activeTab]}
                </Text>

                <View style={styles.countBadge}>
                  <Text style={styles.countText}>
                    {activeOrders.length}
                  </Text>
                </View>
              </View>

              <View style={styles.liveIndicator}>
                <View style={styles.liveDot} />
                <Clock size={13} color={COLORS.green} />
                <Text style={styles.liveText}>QUEUE</Text>
              </View>
            </View>

            {activeOrders.length === 0
              ? renderEmptyState()
              : activeOrders.map((order) =>
                  renderOrderCard(order, activeTab),
                )}
          </View>
        </>
      )}

      {/* FOOTER */}
      <View style={styles.footer}>
        <ChefHat size={16} color={COLORS.brown} />
        <Text style={styles.footerText}>
          ROMS Kitchen Operations
        </Text>
      </View>
    </ScrollView>
  )

  /* =======================================================
   * RENDER
   * ======================================================= */

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="light-content" />

      <View style={styles.appLayout}>
        {/* DESKTOP SIDEBAR */}
        {isDesktop && (
          <View style={styles.desktopSidebar}>
            <ChefSidebar
              activeKey="queue"
              onNavigate={handleSidebarNavigate}
            />
          </View>
        )}

        {/* MAIN AREA */}
        <View style={styles.mainArea}>
          {renderHeader()}
          {renderPageContent()}
        </View>
      </View>

      {/* MOBILE SIDEBAR DRAWER */}
      {!isDesktop && (
        <Modal
          visible={sidebarVisible}
          transparent
          animationType="fade"
          onRequestClose={() => setSidebarVisible(false)}
        >
          <View style={styles.drawerOverlay}>
            <Pressable
              style={styles.drawerBackdrop}
              onPress={() => setSidebarVisible(false)}
            />

            <View style={styles.mobileSidebar}>
              <View style={styles.drawerHeader}>
                <Text style={styles.drawerTitle}>ROMS Kitchen</Text>

                <Pressable
                  onPress={() => setSidebarVisible(false)}
                  style={styles.drawerCloseButton}
                >
                  <X size={20} color={COLORS.white} />
                </Pressable>
              </View>

              <ChefSidebar
                activeKey="queue"
                onNavigate={handleSidebarNavigate}
                onClose={() => setSidebarVisible(false)}
              />
            </View>
          </View>
        </Modal>
      )}
    </View>
  )
}

/* =========================================================
 * STYLES
 * ========================================================= */

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  appLayout: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: COLORS.background,
  },

  desktopSidebar: {
    width: 256,
    backgroundColor: COLORS.navy,
    borderRightWidth: 1,
    borderRightColor: '#273449',
  },

  mainArea: {
    flex: 1,
    minWidth: 0,
    backgroundColor: COLORS.background,
  },

  /* HEADER */

  header: {
    minHeight: 70,
    paddingHorizontal: 22,
    paddingVertical: 12,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    zIndex: 2,
  },

  menuButton: {
    width: 39,
    height: 39,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 11,
    backgroundColor: COLORS.slateLight,
  },

  headerBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },

  headerLogo: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF7ED',
  },

  headerBrandText: {
    minWidth: 0,
  },

  brandTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.heading,
  },

  brandSubtitle: {
    marginTop: 3,
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 0.9,
    color: COLORS.muted,
  },

  searchContainer: {
    flex: 1,
    minWidth: 80,
    maxWidth: 520,
    minHeight: 42,
    marginLeft: 'auto',
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
  },

  searchInput: {
    flex: 1,
    minWidth: 0,
    marginLeft: 8,
    paddingVertical: 8,
    fontSize: 12,
    color: COLORS.text,
  },

  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },

  iconButton: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    position: 'relative',
  },

  notificationDot: {
    position: 'absolute',
    top: 7,
    right: 7,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.red,
  },

  /* MAIN SCROLL */

  mainScroll: {
    flex: 1,
  },

  mainContent: {
    padding: 18,
    paddingBottom: 35,
  },

  mainContentWide: {
    paddingHorizontal: 24,
    paddingTop: 23,
    paddingBottom: 40,
  },

  /* PAGE TITLE */

  titleSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 14,
    marginBottom: 22,
  },

  titleTextGroup: {
    flex: 1,
    minWidth: 180,
  },

  pageTitle: {
    fontSize: 27,
    fontWeight: '900',
    color: COLORS.heading,
    letterSpacing: -0.6,
  },

  pageSubtitle: {
    marginTop: 5,
    fontSize: 11,
    color: COLORS.muted,
  },

  openOrdersText: {
    color: COLORS.text,
    fontWeight: '800',
  },

  expediterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 13,
    paddingVertical: 10,
    backgroundColor: '#FFF1F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 22,
  },

  expediterPaused: {
    backgroundColor: COLORS.slateLight,
    borderColor: COLORS.border,
  },

  expediterDot: {
    width: 8,
    height: 8,
    borderRadius: 5,
    backgroundColor: COLORS.red,
  },

  expediterDotPaused: {
    backgroundColor: COLORS.lightMuted,
  },

  expediterText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.text,
  },

  /* STATION FILTER */

  filterSection: {
    marginBottom: 19,
  },

  filterHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 10,
  },

  filterLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.muted,
  },

  stationList: {
    gap: 8,
    paddingRight: 8,
  },

  stationButton: {
    paddingHorizontal: 15,
    paddingVertical: 10,
    backgroundColor: '#EDECE8',
    borderRadius: 11,
  },

  stationButtonActive: {
    backgroundColor: COLORS.brown,
  },

  stationButtonText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },

  stationButtonTextActive: {
    color: COLORS.white,
  },

  /* SUMMARY */

  summaryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 11,
    marginBottom: 21,
  },

  summaryCard: {
    flex: 1,
    minWidth: 90,
    padding: 14,
    backgroundColor: COLORS.white,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  summaryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 5,
  },

  summaryLabel: {
    flexShrink: 1,
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.muted,
  },

  summaryIcon: {
    width: 29,
    height: 29,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },

  incomingSummaryIcon: {
    backgroundColor: '#F5EFE5',
  },

  progressSummaryIcon: {
    backgroundColor: '#FEF3C7',
  },

  windowSummaryIcon: {
    backgroundColor: '#D1FAE5',
  },

  summaryValue: {
    marginTop: 8,
    fontSize: 25,
    fontWeight: '900',
    color: COLORS.heading,
  },

  summaryCaption: {
    marginTop: 2,
    fontSize: 9,
    color: COLORS.lightMuted,
  },

  /* MOBILE TABS */

  mobileTabs: {
    flexDirection: 'row',
    padding: 4,
    backgroundColor: '#EDECE8',
    borderRadius: 13,
    marginBottom: 17,
    gap: 3,
  },

  mobileTab: {
    flex: 1,
    minWidth: 0,
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 3,
    borderRadius: 10,
  },

  mobileTabActive: {
    backgroundColor: COLORS.brown,
  },

  mobileTabText: {
    flexShrink: 1,
    fontSize: 10,
    fontWeight: '800',
    color: '#475569',
  },

  mobileTabTextActive: {
    color: COLORS.white,
  },

  mobileTabCount: {
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 9,
    backgroundColor: '#D6D3D1',
  },

  mobileTabCountActive: {
    backgroundColor: '#FFFFFF40',
  },

  mobileTabCountText: {
    fontSize: 9,
    fontWeight: '900',
    color: COLORS.text,
  },

  mobileTabCountTextActive: {
    color: COLORS.white,
  },

  /* ACTIVE COLUMN */

  activeColumn: {
    gap: 12,
  },

  activeColumnHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 3,
  },

  activeColumnTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: COLORS.heading,
  },

  columnTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    minWidth: 0,
  },

  liveIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },

  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.green,
  },

  liveText: {
    fontSize: 9,
    fontWeight: '900',
    color: COLORS.green,
    letterSpacing: 0.5,
  },

  /* DESKTOP QUEUE */

  desktopQueueGrid: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 15,
  },

  queueColumn: {
    flex: 1,
    minWidth: 0,
  },

  columnHeader: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    paddingHorizontal: 2,
  },

  columnTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: COLORS.heading,
  },

  columnCards: {
    gap: 12,
  },

  /* BADGES */

  countBadge: {
    minWidth: 23,
    height: 23,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E2E8F0',
    borderRadius: 12,
  },

  countBadgeActive: {
    backgroundColor: COLORS.amber,
  },

  countBadgeWindow: {
    backgroundColor: '#CBD5E1',
  },

  countText: {
    fontSize: 10,
    fontWeight: '900',
    color: COLORS.text,
  },

  countTextActive: {
    color: COLORS.white,
  },

  /* ORDER CARD */

  orderCard: {
    backgroundColor: COLORS.white,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    marginBottom: 12,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.035,
    shadowRadius: 5,
    elevation: 1,
  },

  incomingCard: {
    borderWidth: 1.5,
    borderColor: '#A87935',
  },

  progressCard: {
    borderLeftWidth: 4,
    borderLeftColor: COLORS.amber,
  },

  overdueCard: {
    borderLeftColor: COLORS.red,
  },

  orderCardBody: {
    padding: 14,
  },

  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 15,
  },

  orderHeading: {
    flex: 1,
    minWidth: 0,
  },

  tableName: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.5,
    color: '#475569',
  },

  vipText: {
    color: COLORS.red,
  },

  orderNumber: {
    marginTop: 4,
    fontSize: 17,
    fontWeight: '900',
    color: COLORS.heading,
  },

  orderMeta: {
    alignItems: 'flex-end',
    flexShrink: 0,
  },

  serverText: {
    fontSize: 9,
    color: COLORS.muted,
  },

  elapsedTime: {
    marginTop: 5,
    fontSize: 13,
    fontWeight: '900',
    color: COLORS.text,
  },

  overdueText: {
    color: COLORS.red,
  },

  /* ORDER ITEMS */

  itemsList: {
    gap: 13,
  },

  itemContainer: {
    gap: 7,
  },

  itemTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 7,
  },

  itemNameContainer: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  quantityBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },

  quantityText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#475569',
  },

  itemName: {
    flex: 1,
    minWidth: 0,
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.text,
  },

  itemDoneText: {
    color: COLORS.muted,
    textDecorationLine: 'line-through',
  },

  itemStation: {
    flexShrink: 0,
    fontSize: 8,
    fontWeight: '900',
    color: '#475569',
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 7,
    paddingVertical: 5,
    borderRadius: 5,
    overflow: 'hidden',
  },

  itemExtra: {
    paddingLeft: 30,
  },

  modifierText: {
    alignSelf: 'flex-start',
    color: COLORS.red,
    backgroundColor: COLORS.redLight,
    fontSize: 9,
    fontWeight: '900',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 5,
  },

  itemNote: {
    paddingLeft: 30,
    fontSize: 9,
    color: COLORS.muted,
    fontWeight: '600',
  },

  allergyBox: {
    alignSelf: 'flex-start',
    marginLeft: 30,
    backgroundColor: COLORS.amberLight,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 5,
  },

  allergyText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#92400E',
  },

  progressTrack: {
    height: 6,
    marginLeft: 30,
    backgroundColor: '#F1F5F9',
    borderRadius: 4,
    overflow: 'hidden',
  },

  progressFill: {
    height: '100%',
    backgroundColor: COLORS.brown,
    borderRadius: 4,
  },

  /* CARD ACTIONS */

  cardActions: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: '#F8FAFC',
  },

  secondaryAction: {
    flex: 1,
    minWidth: 0,
    minHeight: 43,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    borderRightWidth: 1,
    borderRightColor: COLORS.border,
  },

  secondaryActionText: {
    fontSize: 10,
    fontWeight: '900',
    color: COLORS.text,
  },

  primaryAction: {
    flex: 1,
    minWidth: 0,
    minHeight: 43,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: COLORS.brown,
  },

  primaryActionText: {
    fontSize: 10,
    fontWeight: '900',
    color: COLORS.white,
  },

  progressActions: {
    flexDirection: 'row',
    backgroundColor: '#FFFBEB',
    borderTopWidth: 1,
    borderTopColor: '#FDE68A',
  },

  chatAction: {
    flex: 1,
    minWidth: 0,
    minHeight: 43,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    borderRightWidth: 1,
    borderRightColor: '#FDE68A',
  },

  readyAction: {
    flex: 1,
    minWidth: 0,
    minHeight: 43,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: '#FEF3C7',
  },

  readyActionText: {
    fontSize: 10,
    fontWeight: '900',
    color: COLORS.brown,
  },

  runnerAction: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#F1F5F9',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },

  runnerActionText: {
    fontSize: 10,
    fontWeight: '900',
    color: COLORS.text,
  },

  /* EMPTY STATE */

  emptyState: {
    minHeight: 150,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
  },

  emptyTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: COLORS.text,
  },

  emptyDescription: {
    maxWidth: 230,
    textAlign: 'center',
    fontSize: 10,
    lineHeight: 16,
    color: COLORS.muted,
  },

  /* FOOTER */

  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 22,
  },

  footerText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.muted,
  },

  /* MOBILE DRAWER */

  drawerOverlay: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },

  drawerBackdrop: {
    ...StyleSheet.absoluteFill,
  },

  mobileSidebar: {
    width: 280,
    maxWidth: '85%',
    height: '100%',
    backgroundColor: COLORS.navy,
    overflow: 'hidden',
  },

  drawerHeader: {
    minHeight: 62,
    paddingHorizontal: 17,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.navy,
    borderBottomWidth: 1,
    borderBottomColor: '#273449',
  },

  drawerTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.white,
  },

  drawerCloseButton: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 9,
    backgroundColor: '#273449',
  },
})
