import React, { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { orderService } from '@/services/modules/orderService'
import { inventoryService } from '@/services/modules/inventoryService'
import {
  Alert,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native'

import {
  Search,
  Bell,
  SlidersHorizontal,
  Clock,
  ChefHat,
  AlertTriangle,
  Package,
  CheckCircle2,
  ChevronRight,
  Activity,
  Menu,
  X,
  LayoutDashboard,
} from 'lucide-react-native'

import { useNavigation } from '@react-navigation/native'

import ChefSidebar from '@/components/kitchen/ChefSidebar'

/* =========================================================
 * TYPES
 * ========================================================= */

interface TicketItem {
  id: string
  name: string
  quantity: number
  status: 'completed' | 'in_progress' | 'pending'
  note?: string
}

interface Ticket {
  id: string
  table: string
  elapsed: string
  priority: 'urgent' | 'normal' | 'low'
  items: TicketItem[]
  allergy?: string
}

/* =========================================================
 * COLORS
 * ========================================================= */

const COLORS = {
  background: '#F8FAFC',
  white: '#FFFFFF',
  navy: '#111827',
  navyLight: '#1F2937',
  orange: '#F97316',
  orangeLight: '#FFF7ED',
  text: '#1E293B',
  heading: '#0F172A',
  muted: '#64748B',
  border: '#E2E8F0',
  red: '#DC2626',
  redDark: '#991B1B',
  redLight: '#FEF2F2',
  amber: '#D97706',
  amberLight: '#FFFBEB',
  green: '#059669',
  greenLight: '#ECFDF5',
  slateLight: '#F1F5F9',
}

/* =========================================================
 * HELPERS
 * ========================================================= */

interface SectionTitleProps {
  title: string
  subtitle: string
  icon: React.ComponentType<{ size?: number; color?: string }>
  action?: React.ReactNode
}

function SectionTitle({ title, subtitle, icon: Icon, action }: SectionTitleProps) {
  return (
    <View style={styles.sectionHeading}>
      <View style={styles.sectionTitleGroup}>
        <View style={styles.sectionIcon}><Icon size={19} color={COLORS.orange} /></View>
        <View style={styles.sectionTitleText}>
          <Text style={styles.sectionTitle}>{title}</Text>
          <Text style={styles.sectionSubtitle}>{subtitle}</Text>
        </View>
      </View>
      {action}
    </View>
  )
}

const getTicketColor = (priority: Ticket['priority']) => {
  if (priority === 'urgent') return COLORS.red
  if (priority === 'normal') return COLORS.amber
  return COLORS.green
}

interface StatusBadgeProps {
  label: string
  background: string
  color: string
}

function StatusBadge({
  label,
  background,
  color,
}: StatusBadgeProps) {
  return (
    <View style={[styles.statusBadge, { backgroundColor: background }]}>
      <Text style={[styles.statusBadgeText, { color }]}>
        {label}
      </Text>
    </View>
  )
}

/* =========================================================
 * MAIN SCREEN
 * ========================================================= */

export default function DashboardScreen() {
  const navigation = useNavigation<any>()
  const { width } = useWindowDimensions()

  const isDesktop = width >= 1024
  const isTablet = width >= 700 && width < 1024

  const [search, setSearch] = useState('')
  const [drawerVisible, setDrawerVisible] = useState(false)

  /* -------------------------------------------------------
   * RESPONSIVE
   * ------------------------------------------------------- */

  const contentMaxWidth = isDesktop ? 1440 : undefined

  const queueQuery = useQuery({
    queryKey: ['kitchen', 'dashboard-queue'],
    queryFn: () => orderService.getKitchenQueue(),
    refetchInterval: 10000,
  })

  const lowStockQuery = useQuery({
    queryKey: ['kitchen', 'dashboard-low-stock'],
    queryFn: () => inventoryService.getLowStock(),
    refetchInterval: 30_000,
  })

  const liveTickets = useMemo<Ticket[]>(() => {
    const rows = Array.isArray(queueQuery.data) ? queueQuery.data : []
    return rows.map((o: any) => {
      const elapsedMin = o.createdAt
        ? Math.max(0, Math.floor((queueQuery.dataUpdatedAt - new Date(o.createdAt).getTime()) / 60000))
        : 0
      return {
        id: o.orderCode ?? o.id.slice(0, 6),
        table: o.session?.table?.tableNumber ? `Table ${o.session.table.tableNumber}` : 'Table --',
        elapsed: `${elapsedMin}m`,
        priority: elapsedMin > 15 ? 'urgent' : elapsedMin > 5 ? 'normal' : 'low',
        items: (o.orderItems ?? []).map((it: any) => ({
          id: it.id,
          name: it.menuItem?.name ?? 'Menu Item',
          quantity: Number(it.quantity ?? 1),
          status: it.itemStatus === 'READY' || it.itemStatus === 'SERVED'
            ? 'completed'
            : it.itemStatus === 'COOKING' ? 'in_progress' : 'pending',
          note: it.notes ?? undefined,
        })),
      }
    })
  }, [queueQuery.data, queueQuery.dataUpdatedAt])

  const filteredTickets = useMemo(() => {
    const keyword = search.trim().toLowerCase()

    if (!keyword) return liveTickets

    return liveTickets.filter((ticket) => {
      const matchesTable = ticket.table.toLowerCase().includes(keyword)
      const matchesId = ticket.id.includes(keyword)

      const matchesItem = ticket.items.some((item) =>
        item.name.toLowerCase().includes(keyword),
      )

      return matchesTable || matchesId || matchesItem
    })
  }, [liveTickets, search])

  const queueMetrics = useMemo(() => {
    const items = liveTickets.flatMap(ticket => ticket.items)
    const elapsed = liveTickets.map(ticket => Number.parseInt(ticket.elapsed, 10)).filter(Number.isFinite)
    return {
      activeTickets: liveTickets.length,
      cookingItems: items.filter(item => item.status === 'in_progress').length,
      readyItems: items.filter(item => item.status === 'completed').length,
      pendingItems: items.filter(item => item.status === 'pending').length,
      averageMinutes: elapsed.length ? Math.round(elapsed.reduce((sum, value) => sum + value, 0) / elapsed.length) : 0,
    }
  }, [liveTickets])

  const lowStockItems = Array.isArray(lowStockQuery.data) ? lowStockQuery.data : []
  const overdueTickets = liveTickets.filter(ticket => ticket.priority === 'urgent')

  /* -------------------------------------------------------
   * NAVIGATION
   * ------------------------------------------------------- */

  const handleNavigation = (key: string) => {
    setDrawerVisible(false)

    const routes: Record<string, string> = {
      dashboard: 'KitchenDashboard',
      queue: 'KitchenQueue',
      menuInventory: 'KitchenMenuInventory',
    }

    const routeName = routes[key]

    if (routeName) {
      navigation.navigate(routeName)
    }
  }

  /* -------------------------------------------------------
   * ACTIONS
   * ------------------------------------------------------- */

  const handleNotifications = () => {
    Alert.alert(
      'Notifications',
      'Chức năng thông báo sẽ được tích hợp khi kết nối backend.',
    )
  }

  const handleSettings = () => {
    Alert.alert(
      'Kitchen Settings',
      'Chức năng cài đặt bếp hiện chưa được kết nối.',
    )
  }

  /* -------------------------------------------------------
   * HEADER
   * ------------------------------------------------------- */

  const renderHeader = () => (
    <View style={styles.header}>
      <View style={styles.headerLeft}>
        {!isDesktop && (
          <Pressable
            style={styles.menuButton}
            onPress={() => setDrawerVisible(true)}
          >
            <Menu size={21} color={COLORS.navy} />
          </Pressable>
        )}

        <View style={styles.headerBrandIcon}>
          <ChefHat size={21} color={COLORS.orange} />
        </View>

        <View style={styles.headerBrandText}>
          <Text style={styles.brandTitle}>ROMS Kitchen</Text>
          <Text style={styles.brandSubtitle}>
            KITCHEN MANAGEMENT
          </Text>
        </View>
      </View>

      <View style={styles.headerRight}>
        <View style={styles.headerServiceStatus}>
          <View style={styles.headerStatusDot} />
          <Text style={styles.headerStatusText}>Service Active</Text>
        </View>

        <Pressable
          style={styles.headerIconButton}
          onPress={handleNotifications}
        >
          <Bell size={19} color={COLORS.muted} />
          <View style={styles.notificationDot} />
        </Pressable>

        <Pressable
          style={styles.headerIconButton}
          onPress={handleSettings}
        >
          <SlidersHorizontal size={19} color={COLORS.muted} />
        </Pressable>
      </View>
    </View>
  )

  /* -------------------------------------------------------
   * KPI
   * ------------------------------------------------------- */

  const renderKPI = () => (
    <View style={[styles.kpiContainer, isDesktop && styles.kpiContainerDesktop]}>
      <View style={styles.kpiCard}>
        <View style={styles.kpiTop}>
          <View style={styles.kpiIcon}><Clock size={19} color={COLORS.orange} /></View>
          <Text style={styles.kpiLabel}>AVERAGE QUEUE AGE</Text>
        </View>
        <Text style={styles.kpiValue}>{queueMetrics.averageMinutes}m</Text>
        <View style={styles.kpiBottom}>
          <Text style={styles.kpiDescription}>Based on active kitchen orders</Text>
          <StatusBadge
            label={queueQuery.isError ? 'Unavailable' : 'Live data'}
            background={queueQuery.isError ? COLORS.redLight : COLORS.greenLight}
            color={queueQuery.isError ? COLORS.red : COLORS.green}
          />
        </View>
      </View>
      <View style={[styles.kpiCard, styles.kpiCardDark]}>
        <View style={styles.kpiTop}>
          <View style={styles.kpiIconDark}><Activity size={19} color="#FDBA74" /></View>
          <Text style={styles.kpiLabelDark}>ACTIVE TICKETS</Text>
        </View>
        <Text style={styles.kpiValueDark}>{queueMetrics.activeTickets}</Text>
        <View style={styles.kpiBottom}>
          <Text style={styles.kpiDescriptionDark}>From the kitchen queue</Text>
          <View style={styles.kpiLiveBadge}>
            <View style={styles.kpiLiveDot} />
            <Text style={styles.kpiLiveText}>{queueQuery.isError ? 'RETRYING' : 'LIVE'}</Text>
          </View>
        </View>
      </View>
    </View>
  )

  const renderQueueSummary = () => {
    const metrics = [
      { id: 'cooking', label: 'Cooking', value: queueMetrics.cookingItems },
      { id: 'ready', label: 'Ready to serve', value: queueMetrics.readyItems },
      { id: 'pending', label: 'Waiting to start', value: queueMetrics.pendingItems },
    ]
    return (
      <View style={styles.section}>
        <SectionTitle
          title="Kitchen Queue"
          subtitle="Order item status from the live API"
          icon={Activity}
          action={<Text style={styles.sectionCount}>{queueMetrics.activeTickets} active tickets</Text>}
        />
        <View style={[styles.stationList, isDesktop && styles.stationListDesktop, isTablet && styles.stationListTablet]}>
          {metrics.map(metric => (
            <View key={metric.id} style={[styles.stationCard, (isDesktop || isTablet) && styles.stationCardGrid]}>
              <Text style={styles.stationName}>{metric.label}</Text>
              <Text style={styles.stationMetricValue}>{metric.value}</Text>
              <Text style={styles.stationMetricLabel}>Current items</Text>
            </View>
          ))}
        </View>
      </View>
    )
  }

  const renderAlerts = () => {
    const alertCount = overdueTickets.length + lowStockItems.length
    return (
      <View style={styles.section}>
        <SectionTitle
          title="Operational Alerts"
          subtitle="Overdue tickets and inventory below its configured threshold"
          icon={AlertTriangle}
          action={
            <StatusBadge
              label={lowStockQuery.isError ? 'Stock unavailable' : `${alertCount} alerts`}
              background={lowStockQuery.isError ? COLORS.amberLight : alertCount ? COLORS.redLight : COLORS.greenLight}
              color={lowStockQuery.isError ? COLORS.amber : alertCount ? COLORS.red : COLORS.green}
            />
          }
        />
        <View style={styles.alertList}>
          {overdueTickets.map(ticket => (
            <View key={`overdue-${ticket.id}`} style={styles.overdueCard}>
              <View style={styles.alertContent}>
                <View style={styles.overdueIcon}><Clock size={20} color={COLORS.white} /></View>
                <View style={styles.alertTextContainer}>
                  <Text style={styles.overdueTitle}>{ticket.table} overdue</Text>
                  <Text style={styles.overdueDescription}>
                    Active for {ticket.elapsed}; {ticket.items.filter(item => item.status !== 'completed').length} items are not ready.
                  </Text>
                </View>
              </View>
              <Pressable style={styles.expediteButton} onPress={() => navigation.navigate('KitchenQueue')}>
                <Text style={styles.expediteButtonText}>Open queue</Text>
                <ChevronRight size={15} color={COLORS.white} />
              </Pressable>
            </View>
          ))}
          {lowStockQuery.isLoading ? (
            <Text style={styles.stockDescription}>Loading inventory alerts…</Text>
          ) : null}
          {lowStockQuery.isError ? (
            <View style={styles.stockAlertCard}>
              <Text style={styles.stockTitle}>Inventory alerts unavailable</Text>
              <Text style={styles.stockDescription}>Could not load current stock levels from the backend.</Text>
            </View>
          ) : lowStockItems.map(item => (
            <View key={`stock-${item.id}`} style={styles.stockAlertCard}>
              <View style={styles.alertContent}>
                <View style={styles.stockIcon}><Package size={20} color={COLORS.muted} /></View>
                <View style={styles.alertTextContainer}>
                  <Text style={styles.stockTitle}>{item.itemName}</Text>
                  <Text style={styles.stockDescription}>
                    {item.currentStock} {item.unit} remaining; threshold {item.minAlertThreshold} {item.unit}.
                  </Text>
                </View>
              </View>
              <Pressable style={styles.reorderButton} onPress={() => navigation.navigate('KitchenMenuInventory')}>
                <Text style={styles.reorderButtonText}>Open inventory</Text>
                <ChevronRight size={15} color={COLORS.text} />
              </Pressable>
            </View>
          ))}
          {!lowStockQuery.isLoading && !lowStockQuery.isError && alertCount === 0 ? (
            <Text style={styles.stockDescription}>No current operational alerts.</Text>
          ) : null}
        </View>
      </View>
    )
  }

  /* -------------------------------------------------------
   * EXPEDITOR LIVE
   * ------------------------------------------------------- */
  const renderTickets = () => (
    <View style={styles.section}>
      <View style={styles.expeditorHeader}>
        <View style={styles.expeditorTitleGroup}>
          <View style={styles.expeditorIcon}>
            <LayoutDashboard size={19} color={COLORS.orange} />
          </View>

          <View>
            <Text style={styles.expeditorTitle}>
              Expeditor Live
            </Text>

            <Text style={styles.sectionSubtitle}>
              Current kitchen tickets
            </Text>
          </View>
        </View>

        <View style={styles.liveIndicator}>
          <View style={styles.liveDot} />
          <Text style={styles.liveText}>LIVE</Text>
        </View>
      </View>

      {filteredTickets.length === 0 ? (
        <View style={styles.emptyState}>
          <View style={styles.emptyIcon}>
            <Search size={27} color="#94A3B8" />
          </View>

          <Text style={styles.emptyTitle}>
            No tickets found
          </Text>

          <Text style={styles.emptyDescription}>
            Try another order, table or dish name.
          </Text>

          <Pressable
            style={styles.resetSearchButton}
            onPress={() => setSearch('')}
          >
            <Text style={styles.resetSearchText}>
              Clear search
            </Text>
          </Pressable>
        </View>
      ) : (
        <View
          style={[
            styles.ticketList,
            isDesktop && styles.ticketListDesktop,
          ]}
        >
          {filteredTickets.map((ticket) => {
            const completedItems = ticket.items.filter(
              (item) => item.status === 'completed',
            ).length

            const priorityColor = getTicketColor(ticket.priority)

            return (
              <View
                key={ticket.id}
                style={[
                  styles.ticketCard,
                  { borderLeftColor: priorityColor },
                  isDesktop && styles.ticketCardDesktop,
                ]}
              >
                <View style={styles.ticketHeader}>
                  <View>
                    <Text style={styles.ticketNumber}>
                      TICKET #{ticket.id}
                    </Text>

                    <Text style={styles.ticketTable}>
                      {ticket.table}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.ticketTime,
                      { backgroundColor: `${priorityColor}12` },
                    ]}
                  >
                    <Clock size={14} color={priorityColor} />

                    <Text
                      style={[
                        styles.ticketElapsed,
                        { color: priorityColor },
                      ]}
                    >
                      {ticket.elapsed}
                    </Text>
                  </View>
                </View>

                <View style={styles.ticketPriorityRow}>
                  <StatusBadge
                    label={
                      ticket.priority === 'urgent'
                        ? 'Urgent'
                        : ticket.priority === 'normal'
                          ? 'Normal'
                          : 'Low Priority'
                    }
                    background={
                      ticket.priority === 'urgent'
                        ? COLORS.redLight
                        : ticket.priority === 'normal'
                          ? COLORS.amberLight
                          : COLORS.slateLight
                    }
                    color={priorityColor}
                  />

                  <Text style={styles.ticketProgressText}>
                    {completedItems}/{ticket.items.length} ready
                  </Text>
                </View>

                <View style={styles.ticketDivider} />

                <View style={styles.ticketItems}>
                  {ticket.items.map((item) => (
                    <View key={item.id} style={styles.ticketItem}>
                      <View style={styles.ticketItemInfo}>
                        <Text style={styles.ticketItemName}>
                          {item.quantity}x {item.name}
                        </Text>

                        {item.note && (
                          <View style={styles.itemNote}>
                            <Text style={styles.itemNoteText}>
                              {item.note}
                            </Text>
                          </View>
                        )}
                      </View>

                      <View
                        style={[
                          styles.itemStatus,
                          {
                            backgroundColor: item.status === 'completed'
                              ? COLORS.greenLight
                              : item.status === 'in_progress' ? '#DBEAFE' : COLORS.amberLight,
                          },
                        ]}
                      >
                        {item.status === 'completed' ? (
                          <CheckCircle2
                            size={16}
                            color={COLORS.green}
                          />
                        ) : item.status === 'in_progress' ? (
                          <Activity size={16} color="#2563EB" />
                        ) : (
                          <Clock
                            size={16}
                            color={COLORS.amber}
                          />
                        )}

                        <Text
                          style={[
                            styles.itemStatusText,
                            {
                              color: item.status === 'completed'
                                ? COLORS.green
                                : item.status === 'in_progress' ? '#2563EB' : COLORS.amber,
                            },
                          ]}
                        >
                          {item.status === 'completed'
                            ? 'Ready'
                            : item.status === 'in_progress' ? 'Cooking' : 'Pending'}
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>

                {ticket.allergy && (
                  <View style={styles.allergyBox}>
                    <AlertTriangle
                      size={16}
                      color={COLORS.red}
                    />

                    <Text style={styles.allergyText}>
                      Allergy: {ticket.allergy}
                    </Text>
                  </View>
                )}

                <View style={styles.ticketFooter}>
                  <Text style={styles.ticketFooterText}>
                    {completedItems} of {ticket.items.length} items completed
                  </Text>

                  <ChevronRight
                    size={17}
                    color="#94A3B8"
                  />
                </View>
              </View>
            )
          })}
        </View>
      )}
    </View>
  )

  /* -------------------------------------------------------
   * MAIN CONTENT
   * ------------------------------------------------------- */

  const renderContent = () => (
    <ScrollView
      style={styles.scrollView}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <View
        style={[
          styles.contentInner,
          contentMaxWidth ? { maxWidth: contentMaxWidth } : undefined,
        ]}
      >
        {/* SEARCH */}

        <View style={styles.searchContainer}>
          <Search size={19} color="#94A3B8" />

          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Search orders, recipes, or stock..."
            placeholderTextColor="#94A3B8"
            returnKeyType="search"
          />

          {search.length > 0 && (
            <Pressable
              onPress={() => setSearch('')}
              hitSlop={10}
            >
              <Text style={styles.clearSearch}>
                Clear
              </Text>
            </Pressable>
          )}
        </View>

        {/* PAGE HEADING */}

        <View style={styles.pageHeading}>
          <View style={styles.headingTextContainer}>
            <View style={styles.breadcrumb}>
              <Text style={styles.breadcrumbText}>
                Kitchen
              </Text>

              <ChevronRight size={13} color="#94A3B8" />

              <Text style={styles.breadcrumbActive}>
                Dashboard
              </Text>
            </View>

            <Text style={styles.pageTitle}>
              Service Overview
            </Text>

            <Text style={styles.pageSubtitle}>
              {queueQuery.isLoading
                ? 'Loading live kitchen data...'
                : queueQuery.isError
                  ? 'Kitchen API is unavailable; retrying automatically.'
                  : `${queueMetrics.activeTickets} active kitchen tickets`}
            </Text>
          </View>

          <View style={styles.serviceBadge}>
            <View style={styles.serviceDot} />
            <Text style={styles.serviceBadgeText}>
              {queueQuery.isError ? 'API UNAVAILABLE' : 'LIVE QUEUE'}
            </Text>
          </View>
        </View>

        {/* KPI */}

        {renderKPI()}

        {/* LIVE QUEUE SUMMARY */}

        {renderQueueSummary()}

        {/* ALERTS */}

        {renderAlerts()}

        {/* TICKETS */}

        {renderTickets()}

        {/* FOOTER */}

        <View style={styles.footer}>
          <ChefHat size={17} color={COLORS.orange} />

          <Text style={styles.footerText}>
            ROMS Kitchen Management
          </Text>

          <View style={styles.footerDivider} />

          <Text style={styles.footerVersion}>
            Kitchen Operations
          </Text>
        </View>
      </View>
    </ScrollView>
  )

  /* -------------------------------------------------------
   * RENDER
   * ------------------------------------------------------- */

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="light-content" />

      <View style={styles.appContainer}>
        {isDesktop && (
          <View style={styles.sidebarContainer}>
            <ChefSidebar
              activeKey="dashboard"
              chefName="Chef One"
              chefRole="Executive Chef"
              onNavigate={handleNavigation}
            />
          </View>
        )}

        <View style={styles.mainContainer}>
          {renderHeader()}
          {renderContent()}
        </View>
      </View>

      {/* MOBILE DRAWER */}

      {drawerVisible && !isDesktop && (
        <View style={styles.drawerOverlay}>
          <Pressable
            style={styles.drawerBackdrop}
            onPress={() => setDrawerVisible(false)}
          />

          <View style={styles.drawerPanel}>
            <View style={styles.drawerHeader}>
              <View style={styles.drawerBrand}>
                <View style={styles.drawerLogo}>
                  <ChefHat size={20} color={COLORS.white} />
                </View>

                <View>
                  <Text style={styles.drawerBrandTitle}>
                    ROMS Kitchen
                  </Text>

                  <Text style={styles.drawerBrandSubtitle}>
                    KITCHEN MANAGEMENT
                  </Text>
                </View>
              </View>

              <Pressable
                style={styles.drawerCloseButton}
                onPress={() => setDrawerVisible(false)}
              >
                <X size={20} color={COLORS.muted} />
              </Pressable>
            </View>

            <View style={styles.drawerSidebar}>
              <ChefSidebar
                activeKey="dashboard"
                chefName="Chef One"
                chefRole="Executive Chef"
                onNavigate={handleNavigation}
              />
            </View>
          </View>
        </View>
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

  appContainer: {
    flex: 1,
    flexDirection: 'row',
    minWidth: 0,
  },

  sidebarContainer: {
    width: 256,
    flexShrink: 0,
    backgroundColor: COLORS.navy,
  },

  mainContainer: {
    flex: 1,
    minWidth: 0,
    backgroundColor: COLORS.background,
  },

  /* HEADER */

  header: {
    minHeight: 70,
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },

  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    flexShrink: 1,
    minWidth: 0,
  },

  menuButton: {
    width: 39,
    height: 39,
    borderRadius: 11,
    backgroundColor: COLORS.slateLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  headerBrandIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.orangeLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  headerBrandText: {
    minWidth: 0,
  },

  brandTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.heading,
  },

  brandSubtitle: {
    fontSize: 9,
    fontWeight: '700',
    color: COLORS.muted,
    letterSpacing: 1.1,
    marginTop: 3,
  },

  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    flexShrink: 0,
  },

  headerServiceStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    backgroundColor: COLORS.greenLight,
    borderRadius: 20,
    marginRight: 3,
  },

  headerStatusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.green,
  },

  headerStatusText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.green,
  },

  headerIconButton: {
    width: 39,
    height: 39,
    borderRadius: 11,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },

  notificationDot: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.red,
    top: 8,
    right: 8,
    borderWidth: 1,
    borderColor: COLORS.white,
  },

  /* CONTENT */

  scrollView: {
    flex: 1,
  },

  content: {
    paddingHorizontal: 24,
    paddingTop: 23,
    paddingBottom: 35,
    alignItems: 'center',
  },

  contentInner: {
    width: '100%',
    gap: 0,
  },

  searchContainer: {
    minHeight: 46,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 25,
  },

  searchInput: {
    flex: 1,
    minWidth: 0,
    fontSize: 13,
    color: COLORS.text,
    paddingVertical: 10,
    outlineStyle: 'none',
  } as any,

  clearSearch: {
    fontSize: 12,
    color: COLORS.orange,
    fontWeight: '700',
  },

  /* PAGE HEADING */

  pageHeading: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 13,
    marginBottom: 22,
  },

  headingTextContainer: {
    flex: 1,
    minWidth: 190,
  },

  breadcrumb: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 9,
  },

  breadcrumbText: {
    fontSize: 11,
    color: COLORS.muted,
    fontWeight: '500',
  },

  breadcrumbActive: {
    fontSize: 11,
    color: COLORS.orange,
    fontWeight: '700',
  },

  pageTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: COLORS.heading,
    letterSpacing: -0.7,
  },

  pageSubtitle: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 5,
    lineHeight: 18,
  },

  serviceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: COLORS.greenLight,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 20,
  },

  serviceDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.green,
  },

  serviceBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.green,
    letterSpacing: 0.4,
  },

  /* KPI */

  kpiContainer: {
    flexDirection: 'row',
    gap: 13,
    marginBottom: 29,
  },

  kpiContainerDesktop: {
    gap: 17,
  },

  kpiCard: {
    flex: 1,
    minWidth: 0,
    minHeight: 145,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 17,
    justifyContent: 'space-between',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.035,
    shadowRadius: 8,
    elevation: 2,
  },

  kpiCardDark: {
    backgroundColor: COLORS.navy,
    borderColor: COLORS.navy,
  },

  kpiTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    flexWrap: 'wrap',
  },

  kpiIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.orangeLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  kpiIconDark: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#374151',
    alignItems: 'center',
    justifyContent: 'center',
  },

  kpiLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: COLORS.muted,
    letterSpacing: 0.6,
  },

  kpiLabelDark: {
    fontSize: 9,
    fontWeight: '800',
    color: '#CBD5E1',
    letterSpacing: 0.6,
  },

  kpiValue: {
    fontSize: 33,
    fontWeight: '900',
    color: COLORS.heading,
    marginTop: 9,
  },

  kpiValueDark: {
    fontSize: 33,
    fontWeight: '900',
    color: COLORS.white,
    marginTop: 9,
  },

  kpiBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 7,
    marginTop: 5,
  },

  kpiDescription: {
    fontSize: 10,
    color: COLORS.muted,
  },

  kpiDescriptionDark: {
    fontSize: 10,
    color: '#CBD5E1',
  },

  kpiLiveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },

  kpiLiveDot: {
    width: 6,
    height: 6,
    borderRadius: 4,
    backgroundColor: '#34D399',
  },

  kpiLiveText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#6EE7B7',
  },

  /* SECTION */

  section: {
    marginBottom: 29,
    width: '100%',
  },

  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 14,
  },

  sectionTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },

  sectionIcon: {
    width: 37,
    height: 37,
    borderRadius: 11,
    backgroundColor: COLORS.orangeLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  sectionTitleText: {
    flex: 1,
    minWidth: 0,
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.heading,
  },

  sectionSubtitle: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 4,
  },

  sectionCount: {
    fontSize: 10,
    color: COLORS.muted,
    fontWeight: '700',
    backgroundColor: COLORS.white,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  /* BADGE */

  statusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 20,
  },

  statusBadgeText: {
    fontSize: 9,
    fontWeight: '800',
  },

  /* STATIONS */

  stationList: {
    gap: 12,
  },

  stationListDesktop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },

  stationListTablet: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },

  stationCard: {
    backgroundColor: COLORS.white,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.025,
    shadowRadius: 6,
    elevation: 1,
  },

  stationCardGrid: {
    flex: 1,
    minWidth: 190,
  },

  stationTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 15,
  },

  stationIcon: {
    width: 40,
    height: 40,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },

  stationName: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
  },

  stationMetrics: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginTop: 15,
  },

  stationMetricValue: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.heading,
  },

  stationMetricLabel: {
    fontSize: 10,
    color: COLORS.muted,
    marginTop: 3,
  },

  stationMetricDivider: {
    width: 1,
    height: 29,
    backgroundColor: COLORS.border,
  },

  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 17,
    marginBottom: 8,
  },

  progressLabel: {
    fontSize: 10,
    color: COLORS.muted,
    fontWeight: '600',
  },

  progressValue: {
    fontSize: 11,
    fontWeight: '800',
  },

  progressBackground: {
    height: 7,
    borderRadius: 5,
    backgroundColor: COLORS.slateLight,
    overflow: 'hidden',
  },

  progressFill: {
    height: '100%',
    borderRadius: 5,
  },

  /* ALERTS */

  alertList: {
    gap: 12,
  },

  overdueCard: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: '#FECACA',
    borderLeftWidth: 4,
    borderLeftColor: COLORS.red,
    borderRadius: 14,
    padding: 14,
    gap: 14,
  },

  alertContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    minWidth: 0,
  },

  overdueIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.red,
    alignItems: 'center',
    justifyContent: 'center',
  },

  alertTextContainer: {
    flex: 1,
    minWidth: 0,
  },

  alertTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 7,
  },

  overdueTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#7F1D1D',
    flexShrink: 1,
  },

  overdueDescription: {
    fontSize: 11,
    color: '#991B1B',
    marginTop: 6,
    lineHeight: 17,
  },

  expediteButton: {
    minHeight: 39,
    backgroundColor: COLORS.redDark,
    borderRadius: 9,
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    alignSelf: 'flex-start',
  },

  expediteButtonText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: '800',
  },

  stockAlertCard: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.amber,
    borderRadius: 14,
    padding: 14,
    gap: 14,
  },

  stockIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.slateLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  stockTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.text,
    flexShrink: 1,
  },

  stockDescription: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 6,
    lineHeight: 17,
  },

  reorderButton: {
    minHeight: 39,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 9,
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    alignSelf: 'flex-start',
  },

  reorderButtonText: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '800',
  },

  /* EXPEDITOR */

  expeditorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    marginBottom: 14,
  },

  expeditorTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  expeditorIcon: {
    width: 39,
    height: 39,
    borderRadius: 11,
    backgroundColor: COLORS.orangeLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  expeditorTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.heading,
  },

  liveIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.greenLight,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 20,
  },

  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.green,
  },

  liveText: {
    fontSize: 9,
    fontWeight: '800',
    color: COLORS.green,
    letterSpacing: 0.5,
  },

  ticketList: {
    gap: 13,
  },

  ticketListDesktop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },

  ticketCard: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderLeftWidth: 4,
    borderRadius: 14,
    padding: 15,
    gap: 13,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.025,
    shadowRadius: 6,
    elevation: 1,
  },

  ticketCardDesktop: {
    flex: 1,
    minWidth: 270,
  },

  ticketHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },

  ticketNumber: {
    fontSize: 10,
    color: COLORS.muted,
    fontWeight: '800',
    letterSpacing: 0.5,
  },

  ticketTable: {
    fontSize: 21,
    fontWeight: '900',
    color: COLORS.heading,
    marginTop: 5,
  },

  ticketTime: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderRadius: 9,
  },

  ticketElapsed: {
    fontSize: 11,
    fontWeight: '800',
  },

  ticketPriorityRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },

  ticketProgressText: {
    fontSize: 10,
    color: COLORS.muted,
    fontWeight: '600',
  },

  ticketDivider: {
    height: 1,
    backgroundColor: COLORS.border,
  },

  ticketItems: {
    gap: 13,
  },

  ticketItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 9,
  },

  ticketItemInfo: {
    flex: 1,
    minWidth: 0,
  },

  ticketItemName: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
    lineHeight: 18,
  },

  itemNote: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.amberLight,
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 5,
    marginTop: 5,
  },

  itemNoteText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#92400E',
  },

  itemStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 6,
    borderRadius: 7,
  },

  itemStatusText: {
    fontSize: 9,
    fontWeight: '800',
  },

  allergyBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 10,
    backgroundColor: COLORS.redLight,
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 9,
  },

  allergyText: {
    flex: 1,
    fontSize: 10,
    fontWeight: '700',
    color: '#991B1B',
    lineHeight: 16,
  },

  ticketFooter: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 11,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  ticketFooterText: {
    fontSize: 10,
    color: COLORS.muted,
    fontWeight: '600',
  },

  /* EMPTY STATE */

  emptyState: {
    backgroundColor: COLORS.white,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 30,
    alignItems: 'center',
    gap: 10,
  },

  emptyIcon: {
    width: 55,
    height: 55,
    borderRadius: 17,
    backgroundColor: COLORS.slateLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
  },

  emptyDescription: {
    fontSize: 11,
    color: COLORS.muted,
    textAlign: 'center',
    lineHeight: 17,
  },

  resetSearchButton: {
    marginTop: 5,
    paddingHorizontal: 15,
    paddingVertical: 9,
    backgroundColor: COLORS.orangeLight,
    borderRadius: 9,
  },

  resetSearchText: {
    color: COLORS.orange,
    fontSize: 11,
    fontWeight: '800',
  },

  /* FOOTER */

  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 8,
    paddingVertical: 18,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },

  footerText: {
    fontSize: 10,
    color: COLORS.text,
    fontWeight: '700',
  },

  footerDivider: {
    width: 1,
    height: 13,
    backgroundColor: COLORS.border,
  },

  footerVersion: {
    fontSize: 10,
    color: COLORS.muted,
  },

  /* MOBILE DRAWER */

  drawerOverlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 100,
    flexDirection: 'row',
  },

  drawerBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },

  drawerPanel: {
    width: 280,
    maxWidth: '85%',
    height: '100%',
    backgroundColor: COLORS.white,
    shadowColor: '#000000',
    shadowOffset: { width: 4, height: 0 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 15,
  },

  drawerHeader: {
    minHeight: 75,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },

  drawerBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  drawerLogo: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: COLORS.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },

  drawerBrandTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: COLORS.heading,
  },

  drawerBrandSubtitle: {
    fontSize: 8,
    color: COLORS.muted,
    fontWeight: '700',
    letterSpacing: 0.7,
    marginTop: 3,
  },

  drawerCloseButton: {
    width: 35,
    height: 35,
    borderRadius: 9,
    backgroundColor: COLORS.slateLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  drawerSidebar: {
    flex: 1,
  },
})
