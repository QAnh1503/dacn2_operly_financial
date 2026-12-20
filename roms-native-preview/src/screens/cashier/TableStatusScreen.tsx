
import React, { useMemo, useState } from 'react'
import {
  Alert,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigation } from '@react-navigation/native'
import {
  CheckCircle2,
  Menu,
  RefreshCw,
  Search,
  Users,
  X,
} from 'lucide-react-native'

import CashierSidebar from '@/components/cashier/CashierSidebar'

import AppHeader from '@/components/layout/AppHeader'
import AppInput from '@/components/common/AppInput'
import AppButton from '@/components/common/AppButton'
import EmptyState from '@/components/common/EmptyState'
import ErrorState from '@/components/common/ErrorState'
import Loading from '@/components/common/Loading'

import { tableService } from '@/services/modules/tableService'
import { ROUTES } from '@/constants/routes'
import type { Table, TableStatus } from '@/types/table.types'

type StatusFilter = 'ALL' | TableStatus

const DESKTOP_BREAKPOINT = 900
const SIDEBAR_WIDTH = 260

const COLORS = {
  primary: '#F97316',
  primaryDark: '#EA580C',
  primarySoft: '#FFF0E8',

  navy: '#111827',
  background: '#F8FAFC',
  surface: '#FFFFFF',

  text: '#1F2937',
  secondary: '#6B7280',
  muted: '#9CA3AF',

  border: '#E5E7EB',
  divider: '#F1F5F9',

  success: '#15803D',
  successSoft: '#DCFCE7',

  warning: '#A16207',
  warningSoft: '#FEF3C7',

  info: '#1D4ED8',
  infoSoft: '#DBEAFE',

  danger: '#B91C1C',
  dangerSoft: '#FEE2E2',
}

const STATUS_OPTIONS: { label: string; value: StatusFilter }[] = [
  { label: 'All', value: 'ALL' },
  { label: 'Available', value: 'AVAILABLE' },
  { label: 'Occupied', value: 'OCCUPIED' },
  { label: 'Reserved', value: 'RESERVED' },
  { label: 'Needs Cleaning', value: 'CLEANING' },
]

const STATUS_META: Record<
  TableStatus,
  { label: string; color: string; background: string }
> = {
  AVAILABLE: {
    label: 'Available',
    color: COLORS.success,
    background: COLORS.successSoft,
  },
  OCCUPIED: {
    label: 'Occupied',
    color: COLORS.primaryDark,
    background: '#FFEDD5',
  },
  RESERVED: {
    label: 'Reserved',
    color: COLORS.info,
    background: COLORS.infoSoft,
  },
  CLEANING: {
    label: 'Needs Cleaning',
    color: COLORS.warning,
    background: COLORS.warningSoft,
  },
}

function getTableStatus(status: TableStatus) {
  return STATUS_META[status] || {
    label: String(status || 'Unknown'),
    color: COLORS.secondary,
    background: '#F3F4F6',
  }
}

function getTableDisplayName(table: Table) {
  return table.tableNumber || table.name || 'Table'
}

function getTableLocation(table: Table) {
  return table.zone || `Floor ${table.floor ?? 1}`
}

function TableCard({
  table,
  onMarkCleaned,
  isUpdating,
}: {
  table: Table
  onMarkCleaned: (table: Table) => void
  isUpdating: boolean
}) {
  const status = getTableStatus(table.status)

  return (
    <View style={styles.tableCard}>
      <View style={styles.cardTop}>
        <View style={styles.tableIdentity}>
          <View style={styles.tableIcon}>
            <Text style={styles.tableIconText}>T</Text>
          </View>

          <View style={styles.tableHeading}>
            <Text style={styles.tableName} numberOfLines={1}>
              {getTableDisplayName(table)}
            </Text>

            <Text style={styles.tableSubtext} numberOfLines={1}>
              {getTableLocation(table)}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.statusBadge,
            { backgroundColor: status.background },
          ]}
        >
          <View
            style={[
              styles.statusDot,
              { backgroundColor: status.color },
            ]}
          />

          <Text style={[styles.statusText, { color: status.color }]}>
            {status.label}
          </Text>
        </View>
      </View>

      <View style={styles.cardDivider} />

      <View style={styles.cardInfo}>
        <View style={styles.infoItem}>
          <Users size={16} color={COLORS.secondary} />

          <Text style={styles.infoText}>
            {table.capacity ?? 0} seats
          </Text>
        </View>

        <Text style={styles.floorText}>
          {`Floor ${table.floor ?? 1}`}
        </Text>
      </View>

      {table.status === 'CLEANING' ? (
        <AppButton
          label="Mark as Cleaned"
          size="sm"
          fullWidth
          loading={isUpdating}
          disabled={isUpdating}
          leftIcon={
            <CheckCircle2 size={16} color="#FFFFFF" />
          }
          onPress={() => onMarkCleaned(table)}
          style={styles.cleanButton}
        />
      ) : null}
    </View>
  )
}

export default function TableStatusScreen() {
  const navigation = useNavigation<any>()
  const queryClient = useQueryClient()
  const { width } = useWindowDimensions()

  const isDesktop = width >= DESKTOP_BREAKPOINT

  const [drawerVisible, setDrawerVisible] = useState(false)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] =
    useState<StatusFilter>('ALL')

  const tablesQuery = useQuery({
    queryKey: ['tables'],
    queryFn: tableService.getAll,
  })

  const updateStatusMutation = useMutation({
    mutationFn: (tableId: string) =>
      tableService.updateStatus(tableId, 'AVAILABLE'),

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['tables'],
      })

      Alert.alert(
        'Success',
        'The table status has been updated to Available.',
      )
    },

    onError: (error: any) => {
      const message =
        error?.response?.data?.message ||
        error?.message ||
        'Unable to update the table status.'

      Alert.alert('Something Went Wrong', message)
    },
  })

  const tables = Array.isArray(tablesQuery.data)
    ? tablesQuery.data
    : []

  const counts = useMemo(() => {
    return {
      total: tables.length,

      available: tables.filter(
        (item) => item.status === 'AVAILABLE',
      ).length,

      occupied: tables.filter(
        (item) => item.status === 'OCCUPIED',
      ).length,

      reserved: tables.filter(
        (item) => item.status === 'RESERVED',
      ).length,

      cleaning: tables.filter(
        (item) => item.status === 'CLEANING',
      ).length,
    }
  }, [tables])

  const filteredTables = useMemo(() => {
    const keyword = search.trim().toLowerCase()

    return tables.filter((table) => {
      const matchesStatus =
        statusFilter === 'ALL' ||
        table.status === statusFilter

      const tableName = String(
        table.tableNumber || table.name || '',
      ).toLowerCase()

      const matchesSearch =
        !keyword ||
        tableName.includes(keyword) ||
        String(table.zone || '').toLowerCase().includes(keyword) ||
        String(table.floor ?? '').includes(keyword)

      return matchesStatus && matchesSearch
    })
  }, [tables, search, statusFilter])

  const handleMarkCleaned = (table: Table) => {
    Alert.alert(
      'Confirm Table Cleaning',
      `Are you sure table ${getTableDisplayName(table)} has been cleaned and is ready for service?`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Confirm',
          onPress: () => updateStatusMutation.mutate(table.id),
        },
      ],
    )
  }

  const handleSidebarNavigate = (key: string) => {
    setDrawerVisible(false)

    switch (key) {
      case 'dashboard':
        navigation.navigate('Home')
        break

      case 'tables':
        navigation.navigate(ROUTES.CASHIER.TABLE_STATUS)
        break

      case 'checkout':
        navigation.navigate(ROUTES.CASHIER.BILL)
        break

      case 'revenue':
        navigation.navigate(ROUTES.CASHIER.REVENUE_AUDIT)
        break

      case 'end-of-day':
        navigation.navigate(ROUTES.CASHIER.END_OF_DAY)
        break

      default:
        break
    }
  }

  const handleRefresh = async () => {
    await tablesQuery.refetch()
  }

  const renderSidebar = (mobile = false) => (
    <CashierSidebar
      activeKey="tables"
      onNavigate={handleSidebarNavigate}
      onClose={() => setDrawerVisible(false)}
      showCloseButton={mobile}
    />
  )

  const renderLoading = () => (
    <View style={styles.stateContainer}>
      <Loading label="Loading tables..." />
    </View>
  )

  const renderError = () => (
    <View style={styles.stateContainer}>
      <ErrorState
        title="Unable to Load Tables"
        message="Please check your connection and try again."
        onRetry={handleRefresh}
      />
    </View>
  )

  return (
    <SafeAreaView
      style={styles.root}
      edges={['top', 'bottom']}
    >
      <View style={styles.appContainer}>
        {/* DESKTOP SIDEBAR */}
        {isDesktop ? (
          <View style={styles.desktopSidebar}>
            {renderSidebar()}
          </View>
        ) : null}

        {/* MAIN CONTENT */}
        <View style={styles.main}>
          {/* MOBILE TOP BAR */}
          {!isDesktop ? (
            <View style={styles.mobileTopBar}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Open menu"
                onPress={() => setDrawerVisible(true)}
                style={styles.mobileMenuButton}
              >
                <Menu size={23} color="#FFFFFF" />
              </Pressable>

              <View style={styles.mobileBrand}>
                <Text style={styles.mobileBrandTitle}>
                  ROMS
                </Text>

                <Text style={styles.mobileBrandSubtitle}>
                  CASHIER MANAGEMENT
                </Text>
              </View>

              <View style={styles.mobileTopBarRight}>
                <View style={styles.onlineDot} />
              </View>
            </View>
          ) : null}

          {/* PAGE CONTENT */}
          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={[
              styles.scrollContent,
              isDesktop && styles.scrollContentDesktop,
            ]}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={tablesQuery.isRefetching}
                onRefresh={handleRefresh}
                tintColor={COLORS.primaryDark}
                colors={[COLORS.primaryDark]}
              />
            }
          >
            <View style={styles.contentInner}>
              <AppHeader
                eyebrow="SERVICE MANAGEMENT"
                title="Table Status"
                subtitle="Monitor and manage restaurant table availability"
                rightActions={
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Refresh table list"
                    onPress={handleRefresh}
                    style={({ pressed }) => [
                      styles.refreshButton,
                      pressed && styles.pressed,
                    ]}
                  >
                    <RefreshCw
                      size={19}
                      color={COLORS.text}
                    />
                  </Pressable>
                }
              />

              {tablesQuery.isLoading ? (
                renderLoading()
              ) : tablesQuery.isError ? (
                renderError()
              ) : (
                <>
                  {/* SUMMARY */}
                  <View style={styles.summarySection}>
                    <View style={styles.sectionHeading}>
                      <View>
                        <Text style={styles.sectionTitle}>
                          Table Overview
                        </Text>

                        <Text style={styles.sectionSubtitle}>
                          Current table status summary
                        </Text>
                      </View>
                    </View>

                    <View
                      style={[
                        styles.summaryGrid,
                        isDesktop && styles.summaryGridDesktop,
                      ]}
                    >
                      <SummaryCard
                        label="Total Tables"
                        value={counts.total}
                        description="Total tables in the restaurant"
                        color={COLORS.text}
                      />

                      <SummaryCard
                        label="Available"
                        value={counts.available}
                        description="Ready for service"
                        color={COLORS.success}
                      />

                      <SummaryCard
                        label="Occupied"
                        value={counts.occupied}
                        description="Currently in use by guests"
                        color={COLORS.primaryDark}
                      />

                      <SummaryCard
                        label="Needs Cleaning"
                        value={counts.cleaning}
                        description="Waiting for cleaning confirmation"
                        color={COLORS.warning}
                      />
                    </View>
                  </View>

                  {/* TABLE LIST */}
                  <View style={styles.section}>
                    <View style={styles.sectionHeading}>
                      <View>
                        <Text style={styles.sectionTitle}>
                          Table List
                        </Text>

                        <Text style={styles.sectionSubtitle}>
                          Search and manage individual table statuses
                        </Text>
                      </View>

                      <View style={styles.totalBadge}>
                        <Text style={styles.totalBadgeText}>
                          {filteredTables.length} tables
                        </Text>
                      </View>
                    </View>

                    {/* SEARCH */}
                    <AppInput
                      value={search}
                      onChangeText={setSearch}
                      placeholder="Search by table, zone or floor..."
                      leftElement={
                        <Search
                          size={18}
                          color={COLORS.muted}
                        />
                      }
                      containerStyle={styles.searchInput}
                    />

                    {/* STATUS FILTER */}
                    <View style={styles.filterList}>
                      {STATUS_OPTIONS.map((option) => {
                        const selected =
                          statusFilter === option.value

                        return (
                          <Pressable
                            key={option.value}
                            accessibilityRole="button"
                            accessibilityState={{ selected }}
                            onPress={() =>
                              setStatusFilter(option.value)
                            }
                            style={[
                              styles.filterChip,
                              selected && styles.filterChipActive,
                            ]}
                          >
                            <Text
                              style={[
                                styles.filterText,
                                selected && styles.filterTextActive,
                              ]}
                            >
                              {option.label}
                            </Text>
                          </Pressable>
                        )
                      })}
                    </View>

                    <View style={styles.resultRow}>
                      <Text style={styles.resultCount}>
                        Showing {filteredTables.length} of {tables.length} tables
                      </Text>

                      {search.trim() || statusFilter !== 'ALL' ? (
                        <Pressable
                          onPress={() => {
                            setSearch('')
                            setStatusFilter('ALL')
                          }}
                        >
                          <Text style={styles.clearFilterText}>
                            Clear Filters
                          </Text>
                        </Pressable>
                      ) : null}
                    </View>

                    {/* TABLE CARDS */}
                    {filteredTables.length === 0 ? (
                      <EmptyState
                        title="No Tables Found"
                        description="Try changing your search keyword or status filter."
                        icon={
                          <Search
                            size={28}
                            color={COLORS.primaryDark}
                          />
                        }
                        containerStyle={styles.emptyState}
                      />
                    ) : (
                      <View
                        style={[
                          styles.tableList,
                          isDesktop && styles.tableListDesktop,
                        ]}
                      >
                        {filteredTables.map((table) => (
                          <View
                            key={table.id}
                            style={[
                              styles.tableGridItem,
                              isDesktop && styles.tableGridItemDesktop,
                            ]}
                          >
                            <TableCard
                              table={table}
                              onMarkCleaned={handleMarkCleaned}
                              isUpdating={
                                updateStatusMutation.isPending &&
                                updateStatusMutation.variables === table.id
                              }
                            />
                          </View>
                        ))}
                      </View>
                    )}
                  </View>
                </>
              )}

              <Text style={styles.footerText}>
                ROMS • Cashier Management
              </Text>
            </View>
          </ScrollView>
        </View>
      </View>

      {/* MOBILE DRAWER */}
      {!isDesktop ? (
        <Modal
          visible={drawerVisible}
          transparent
          animationType="fade"
          statusBarTranslucent
          onRequestClose={() => setDrawerVisible(false)}
        >
          <View style={styles.drawerContainer}>
            <Pressable
              style={styles.drawerBackdrop}
              onPress={() => setDrawerVisible(false)}
            />

            <View style={styles.drawer}>
              <View style={styles.drawerHeader}>
                <View>
                  <Text style={styles.drawerBrand}>
                    ROMS
                  </Text>

                  <Text style={styles.drawerSubtitle}>
                    CASHIER MANAGEMENT
                  </Text>
                </View>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Close menu"
                  onPress={() => setDrawerVisible(false)}
                  style={styles.drawerCloseButton}
                >
                  <X size={21} color="#FFFFFF" />
                </Pressable>
              </View>

              <View style={styles.drawerContent}>
                {renderSidebar(true)}
              </View>
            </View>
          </View>
        </Modal>
      ) : null}
    </SafeAreaView>
  )
}

function SummaryCard({
  label,
  value,
  description,
  color = COLORS.text,
}: {
  label: string
  value: number
  description: string
  color?: string
}) {
  return (
    <View style={styles.summaryCard}>
      <View style={styles.summaryCardTop}>
        <Text style={styles.summaryLabel}>
          {label}
        </Text>

        <View
          style={[
            styles.summaryIndicator,
            { backgroundColor: color },
          ]}
        />
      </View>

      <Text style={[styles.summaryValue, { color }]}>
        {value}
      </Text>

      <Text style={styles.summaryDescription}>
        {description}
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  appContainer: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: COLORS.background,
  },

  desktopSidebar: {
    width: SIDEBAR_WIDTH,
    backgroundColor: COLORS.navy,
    height: '100%',
  },

  main: {
    flex: 1,
    minWidth: 0,
    backgroundColor: COLORS.background,
  },

  /* MOBILE TOP BAR */
  mobileTopBar: {
    minHeight: 62,
    backgroundColor: COLORS.navy,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 13,
    borderBottomWidth: 1,
    borderBottomColor: '#263244',
  },

  mobileMenuButton: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1F2937',
  },

  mobileBrand: {
    flex: 1,
    gap: 2,
  },

  mobileBrandTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 1,
  },

  mobileBrandSubtitle: {
    color: '#9CA3AF',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1,
  },

  mobileTopBarRight: {
    width: 30,
    alignItems: 'flex-end',
  },

  onlineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#22C55E',
  },

  /* CONTENT */
  scrollView: {
    flex: 1,
  },

  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 32,
  },

  scrollContentDesktop: {
    paddingHorizontal: 28,
    paddingTop: 26,
    paddingBottom: 36,
  },

  contentInner: {
    width: '100%',
    maxWidth: 1280,
    alignSelf: 'center',
    gap: 24,
  },

  stateContainer: {
    minHeight: 260,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 30,
  },

  /* SECTION */
  summarySection: {
    gap: 14,
  },

  section: {
    gap: 14,
  },

  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },

  sectionTitle: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '800',
  },

  sectionSubtitle: {
    color: COLORS.secondary,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 4,
  },

  /* SUMMARY */
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },

  summaryGridDesktop: {
    flexWrap: 'nowrap',
  },

  summaryCard: {
    flex: 1,
    minWidth: '45%',
    minHeight: 116,
    padding: 16,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
    gap: 8,
  },

  summaryCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },

  summaryIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },

  summaryValue: {
    fontSize: 27,
    fontWeight: '900',
  },

  summaryLabel: {
    color: COLORS.secondary,
    fontSize: 12,
    fontWeight: '700',
  },

  summaryDescription: {
    color: COLORS.muted,
    fontSize: 10,
    lineHeight: 15,
  },

  /* SEARCH */
  searchInput: {
    marginTop: 2,
  },

  /* FILTER */
  filterList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },

  filterChip: {
    minHeight: 36,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },

  filterChipActive: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primary,
  },

  filterText: {
    color: COLORS.secondary,
    fontSize: 12,
    fontWeight: '600',
  },

  filterTextActive: {
    color: COLORS.primaryDark,
    fontWeight: '800',
  },

  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },

  resultCount: {
    color: COLORS.secondary,
    fontSize: 12,
    fontWeight: '600',
  },

  clearFilterText: {
    color: COLORS.primaryDark,
    fontSize: 12,
    fontWeight: '700',
  },

  totalBadge: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: COLORS.primarySoft,
  },

  totalBadgeText: {
    color: COLORS.primaryDark,
    fontSize: 11,
    fontWeight: '800',
  },

  /* TABLE LIST */
  tableList: {
    gap: 12,
  },

  tableListDesktop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'stretch',
    marginHorizontal: -6,
  },

  tableGridItem: {
    width: '100%',
  },

  tableGridItemDesktop: {
    width: '50%',
    paddingHorizontal: 6,
  },

  tableCard: {
    height: '100%',
    padding: 16,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 13,
  },

  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },

  tableIdentity: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },

  tableIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },

  tableIconText: {
    color: COLORS.primaryDark,
    fontSize: 17,
    fontWeight: '900',
  },

  tableHeading: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },

  tableName: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '800',
  },

  tableSubtext: {
    color: COLORS.secondary,
    fontSize: 12,
  },

  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 20,
  },

  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },

  statusText: {
    fontSize: 10,
    fontWeight: '800',
  },

  cardDivider: {
    height: 1,
    backgroundColor: COLORS.divider,
  },

  cardInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },

  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },

  infoText: {
    color: COLORS.secondary,
    fontSize: 12,
  },

  floorText: {
    color: COLORS.secondary,
    fontSize: 12,
  },

  cleanButton: {
    marginTop: 2,
    backgroundColor: COLORS.success,
    borderColor: COLORS.success,
  },

  /* ACTIONS */
  refreshButton: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },

  pressed: {
    opacity: 0.65,
  },

  /* EMPTY */
  emptyState: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  /* FOOTER */
  footerText: {
    textAlign: 'center',
    fontSize: 11,
    color: COLORS.muted,
    paddingVertical: 10,
  },

  /* MOBILE DRAWER */
  drawerContainer: {
    flex: 1,
    flexDirection: 'row',
  },

  drawerBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
  },

  drawer: {
    width: 280,
    maxWidth: '86%',
    height: '100%',
    backgroundColor: COLORS.navy,
    elevation: 12,
    shadowColor: '#000000',
    shadowOffset: {
      width: 3,
      height: 0,
    },
    shadowOpacity: 0.2,
    shadowRadius: 12,
  },

  drawerHeader: {
    minHeight: 76,
    paddingHorizontal: 18,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#263244',
  },

  drawerBrand: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 1,
  },

  drawerSubtitle: {
    color: '#9CA3AF',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1,
    marginTop: 3,
  },

  drawerCloseButton: {
    width: 36,
    height: 36,
    borderRadius: 9,
    backgroundColor: '#1F2937',
    alignItems: 'center',
    justifyContent: 'center',
  },

  drawerContent: {
    flex: 1,
  },
})
