
import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'
import {
  AlertCircle,
  ArrowRight,
  Check,
  CreditCard,
  GitMerge,
  ReceiptText,
  Search,
  Users,
  X,
} from 'lucide-react-native'

/* =========================================================
 * TYPES
 * ======================================================= */

export interface OrderItem {
  id: string
  name: string
  quantity: number
  amount: number
  note?: string
}

export interface TableOrder {
  id: string
  tableCode: string
  guestCount: number
  total: number
  openedAt: string
  items: OrderItem[]
}

export interface MergedOrderItem extends OrderItem {
  sourceTableId: string
  sourceTableCode: string
}

export interface MergedBillSummary {
  tableIds: string[]
  tableCodes: string[]
  items: MergedOrderItem[]
  total: number
}

interface MergeBillModalProps {
  isOpen?: boolean
  tables: TableOrder[]
  onClose?: () => void
  onMerge?: (
    summary: MergedBillSummary,
  ) => void | Promise<void>
  onMergeAndPay?: (
    summary: MergedBillSummary,
  ) => void | Promise<void>
}

/* =========================================================
 * HELPERS
 * ======================================================= */

const formatCurrency = (amount: number) => {
  return `${new Intl.NumberFormat('vi-VN').format(amount)} VND`
}

/* =========================================================
 * COMPONENT
 * ======================================================= */

export default function MergeBillModal({
  isOpen = true,
  tables,
  onClose,
  onMerge,
  onMergeAndPay,
}: MergeBillModalProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedTableIds, setSelectedTableIds] = useState<string[]>([])
  const [isProcessing, setIsProcessing] = useState(false)

  const initializedRef = useRef(false)

  /* =========================================================
   * INITIAL SELECTION
   * Select first two tables when data is available
   * ======================================================= */

  useEffect(() => {
    if (!initializedRef.current && tables.length > 0) {
      setSelectedTableIds(
        tables.slice(0, 2).map((table) => table.id),
      )

      initializedRef.current = true
    }
  }, [tables])

  /* =========================================================
   * FILTER TABLES
   * ======================================================= */

  const filteredTables = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()

    if (!query) {
      return tables
    }

    return tables.filter((table) => {
      return (
        table.tableCode.toLowerCase().includes(query) ||
        String(table.guestCount).includes(query) ||
        formatCurrency(table.total).toLowerCase().includes(query)
      )
    })
  }, [tables, searchQuery])

  /* =========================================================
   * SELECTED TABLES
   * ======================================================= */

  const selectedTables = useMemo(() => {
    return tables.filter((table) =>
      selectedTableIds.includes(table.id),
    )
  }, [tables, selectedTableIds])

  /* =========================================================
   * MERGED ITEMS
   * ======================================================= */

  const mergedItems = useMemo<MergedOrderItem[]>(() => {
    return selectedTables.flatMap((table) =>
      table.items.map((item) => ({
        ...item,
        id: `${table.id}-${item.id}`,
        sourceTableId: table.id,
        sourceTableCode: table.tableCode,
      })),
    )
  }, [selectedTables])

  /* =========================================================
   * TOTAL
   * ======================================================= */

  const mergedTotal = useMemo(() => {
    return selectedTables.reduce(
      (sum, table) => sum + table.total,
      0,
    )
  }, [selectedTables])

  /* =========================================================
   * GUEST COUNT
   * ======================================================= */

  const selectedGuestCount = useMemo(() => {
    return selectedTables.reduce(
      (sum, table) => sum + table.guestCount,
      0,
    )
  }, [selectedTables])

  /* =========================================================
   * SUMMARY
   * ======================================================= */

  const summary = useMemo<MergedBillSummary>(
    () => ({
      tableIds: selectedTables.map((table) => table.id),
      tableCodes: selectedTables.map((table) => table.tableCode),
      items: mergedItems,
      total: mergedTotal,
    }),
    [selectedTables, mergedItems, mergedTotal],
  )

  /* =========================================================
   * TOGGLE TABLE
   * ======================================================= */

  const toggleTable = (tableId: string) => {
    setSelectedTableIds((current) => {
      if (current.includes(tableId)) {
        return current.filter((id) => id !== tableId)
      }

      return [...current, tableId]
    })
  }

  /* =========================================================
   * PROCESS MERGE
   * ======================================================= */

  const handleMerge = async () => {
    if (
      selectedTables.length < 2 ||
      isProcessing ||
      !onMerge
    ) {
      return
    }

    try {
      setIsProcessing(true)
      await onMerge(summary)
    } catch (error) {
      Alert.alert(
        'Merge failed',
        error instanceof Error
          ? error.message
          : 'Unable to merge bills. Please try again.',
      )
    } finally {
      setIsProcessing(false)
    }
  }

  /* =========================================================
   * PROCESS MERGE AND PAY
   * ======================================================= */

  const handleMergeAndPay = async () => {
    if (
      selectedTables.length < 2 ||
      isProcessing ||
      !onMergeAndPay
    ) {
      return
    }

    try {
      setIsProcessing(true)
      await onMergeAndPay(summary)
    } catch (error) {
      Alert.alert(
        'Payment failed',
        error instanceof Error
          ? error.message
          : 'Unable to merge and pay. Please try again.',
      )
    } finally {
      setIsProcessing(false)
    }
  }

  /* =========================================================
   * CLOSE
   * ======================================================= */

  const handleClose = () => {
    if (isProcessing) {
      return
    }

    onClose?.()
  }

  const canMerge = selectedTables.length >= 2

  /* =========================================================
   * RENDER
   * ======================================================= */

  return (
    <Modal
      visible={isOpen}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modalContainer}>
          {/* ================= HEADER ================= */}

          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={styles.headerIcon}>
                <GitMerge size={23} color="#EA580C" />
              </View>

              <View style={styles.headerText}>
                <Text style={styles.headerTitle}>
                  Merge Bills
                </Text>

                <Text style={styles.headerSubtitle}>
                  Combine multiple tables into one bill
                </Text>
              </View>
            </View>

            <Pressable
              onPress={handleClose}
              disabled={isProcessing}
              style={styles.closeButton}
              hitSlop={8}
            >
              <X size={23} color="#64748B" />
            </Pressable>
          </View>

          {/* ================= CONTENT ================= */}

          <ScrollView
            style={styles.content}
            contentContainerStyle={styles.contentContainer}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* ================= TABLE SELECTION ================= */}

            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <View>
                  <Text style={styles.sectionTitle}>
                    Open Tables
                  </Text>

                  <Text style={styles.sectionDescription}>
                    Select at least 2 tables to merge
                  </Text>
                </View>

                <View style={styles.selectedBadge}>
                  <Text style={styles.selectedBadgeText}>
                    {selectedTables.length} selected
                  </Text>
                </View>
              </View>

              {/* Search */}

              <View style={styles.searchContainer}>
                <Search size={19} color="#94A3B8" />

                <TextInput
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  placeholder="Search tables..."
                  placeholderTextColor="#94A3B8"
                  style={styles.searchInput}
                  autoCapitalize="none"
                  returnKeyType="search"
                />

                {searchQuery.length > 0 && (
                  <Pressable
                    onPress={() => setSearchQuery('')}
                    hitSlop={8}
                  >
                    <X size={18} color="#94A3B8" />
                  </Pressable>
                )}
              </View>

              {/* Table list */}

              {filteredTables.length === 0 ? (
                <View style={styles.emptyContainer}>
                  <Search size={30} color="#94A3B8" />

                  <Text style={styles.emptyTitle}>
                    No tables found
                  </Text>

                  <Text style={styles.emptyDescription}>
                    Try searching with a different table number.
                  </Text>
                </View>
              ) : (
                <View style={styles.tableList}>
                  {filteredTables.map((table) => {
                    const isSelected = selectedTableIds.includes(
                      table.id,
                    )

                    return (
                      <Pressable
                        key={table.id}
                        onPress={() => toggleTable(table.id)}
                        disabled={isProcessing}
                        style={[
                          styles.tableCard,
                          isSelected && styles.tableCardSelected,
                        ]}
                      >
                        {/* Selection indicator */}

                        <View
                          style={[
                            styles.checkCircle,
                            isSelected && styles.checkCircleSelected,
                          ]}
                        >
                          {isSelected && (
                            <Check size={15} color="#FFFFFF" strokeWidth={3} />
                          )}
                        </View>

                        {/* Table info */}

                        <Text
                          style={[
                            styles.tableCode,
                            isSelected && styles.tableCodeSelected,
                          ]}
                        >
                          {table.tableCode}
                        </Text>

                        <View style={styles.guestRow}>
                          <Users
                            size={16}
                            color={isSelected ? '#C2410C' : '#64748B'}
                          />

                          <Text
                            style={[
                              styles.guestText,
                              isSelected && styles.guestTextSelected,
                            ]}
                          >
                            {table.guestCount} guests
                          </Text>
                        </View>

                        {isSelected && (
                          <View style={styles.selectedLabel}>
                            <Check size={11} color="#FFFFFF" />

                            <Text style={styles.selectedLabelText}>
                              Selected
                            </Text>
                          </View>
                        )}

                        <View style={styles.tableCardDivider} />

                        <Text style={styles.totalLabel}>
                          TOTAL
                        </Text>

                        <Text
                          style={[
                            styles.tableTotal,
                            isSelected && styles.tableTotalSelected,
                          ]}
                        >
                          {formatCurrency(table.total)}
                        </Text>

                        <Text style={styles.openedTime}>
                          Opened {table.openedAt}
                        </Text>
                      </Pressable>
                    )
                  })}
                </View>
              )}
            </View>

            {/* ================= MERGED BILL PREVIEW ================= */}

            <View style={styles.previewSection}>
              <View style={styles.previewHeader}>
                <View style={styles.previewHeaderLeft}>
                  <View style={styles.previewIcon}>
                    <ReceiptText size={21} color="#C2410C" />
                  </View>

                  <View style={styles.previewHeaderText}>
                    <Text style={styles.previewTitle}>
                      Merged Bill Preview
                    </Text>

                    <Text style={styles.previewSubtitle}>
                      {selectedGuestCount} guests · {mergedItems.length} items
                    </Text>
                  </View>
                </View>
              </View>

              {/* Selected tables */}

              {selectedTables.length === 0 ? (
                <View style={styles.emptyPreview}>
                  <GitMerge size={34} color="#94A3B8" />

                  <Text style={styles.emptyTitle}>
                    No tables selected
                  </Text>

                  <Text style={styles.emptyDescription}>
                    Select tables above to preview the merged bill.
                  </Text>
                </View>
              ) : (
                <View style={styles.previewCard}>
                  {/* Table source groups */}

                  {selectedTables.map((table, tableIndex) => (
                    <View key={table.id}>
                      {/* Source header */}

                      <View style={styles.sourceHeader}>
                        <ArrowRight size={15} color="#2563EB" />

                        <Text style={styles.sourceTitle}>
                          {tableIndex === 0
                            ? `ORIGINAL BILL - ${table.tableCode}`
                            : `MERGED FROM ${table.tableCode}`}
                        </Text>

                        <View style={styles.itemCountBadge}>
                          <Text style={styles.itemCountText}>
                            {table.items.length} items
                          </Text>
                        </View>
                      </View>

                      {/* Items */}

                      {table.items.map((item) => (
                        <View
                          key={`${table.id}-${item.id}`}
                          style={styles.itemRow}
                        >
                          <View style={styles.itemInfo}>
                            <View style={styles.itemDot} />

                            <View style={styles.itemTextContainer}>
                              <Text style={styles.itemName}>
                                {item.name}
                              </Text>

                              <Text style={styles.itemSource}>
                                Source: {table.tableCode}
                              </Text>

                              {item.note ? (
                                <Text style={styles.itemNote}>
                                  {item.note}
                                </Text>
                              ) : null}
                            </View>
                          </View>

                          <View style={styles.quantityContainer}>
                            <Text style={styles.quantityText}>
                              {item.quantity}
                            </Text>
                          </View>

                          <Text style={styles.itemAmount}>
                            {formatCurrency(item.amount)}
                          </Text>
                        </View>
                      ))}

                      {/* Subtotal */}

                      <View style={styles.subtotalRow}>
                        <Text style={styles.subtotalLabel}>
                          Subtotal {table.tableCode}
                        </Text>

                        <Text style={styles.subtotalAmount}>
                          {formatCurrency(table.total)}
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </View>
          </ScrollView>

          {/* ================= FOOTER ================= */}

          <View style={styles.footer}>
            {!canMerge && (
              <View style={styles.warningBox}>
                <AlertCircle size={18} color="#B45309" />

                <Text style={styles.warningText}>
                  Please select at least 2 tables to merge bills.
                </Text>
              </View>
            )}

            <Text style={styles.footerLabel}>
              New Bill Total
            </Text>

            <View style={styles.totalRow}>
              <Text style={styles.footerTotal}>
                {formatCurrency(mergedTotal)}
              </Text>

              <Text style={styles.billCount}>
                ({selectedTables.length} bills)
              </Text>
            </View>

            {/* Merge only */}

            <Pressable
              onPress={handleMerge}
              disabled={!canMerge || isProcessing || !onMerge}
              style={[
                styles.mergeButton,
                (!canMerge || isProcessing || !onMerge) &&
                  styles.buttonDisabled,
              ]}
            >
              {isProcessing ? (
                <ActivityIndicator color="#64748B" />
              ) : (
                <GitMerge size={19} color="#334155" />
              )}

              <Text style={styles.mergeButtonText}>
                Merge Bills Only
              </Text>
            </Pressable>

            {/* Merge and pay */}

            <Pressable
              onPress={handleMergeAndPay}
              disabled={
                !canMerge || isProcessing || !onMergeAndPay
              }
              style={[
                styles.payButton,
                (!canMerge || isProcessing || !onMergeAndPay) &&
                  styles.payButtonDisabled,
              ]}
            >
              {isProcessing ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <CreditCard size={19} color="#FFFFFF" />
              )}

              <Text style={styles.payButtonText}>
                {isProcessing
                  ? 'Processing...'
                  : 'Confirm Merge & Pay'}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  )
}

/* =========================================================
 * STYLES
 * ======================================================= */

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    padding: 10,
  },

  modalContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    overflow: 'hidden',
  },

  /* Header */

  header: {
    minHeight: 76,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  headerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  headerIcon: {
    width: 44,
    height: 44,
    borderRadius: 13,
    backgroundColor: '#FFEDD5',
    alignItems: 'center',
    justifyContent: 'center',
  },

  headerText: {
    flex: 1,
  },

  headerTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: '#1E293B',
  },

  headerSubtitle: {
    marginTop: 3,
    fontSize: 11,
    color: '#64748B',
  },

  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
    marginLeft: 8,
  },

  /* Content */

  content: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },

  contentContainer: {
    padding: 16,
    paddingBottom: 24,
  },

  section: {
    marginBottom: 24,
  },

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1E293B',
  },

  sectionDescription: {
    marginTop: 4,
    fontSize: 12,
    color: '#64748B',
  },

  selectedBadge: {
    backgroundColor: '#FFEDD5',
    borderRadius: 20,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },

  selectedBadgeText: {
    color: '#C2410C',
    fontSize: 12,
    fontWeight: '800',
  },

  /* Search */

  searchContainer: {
    height: 48,
    paddingHorizontal: 13,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 15,
  },

  searchInput: {
    flex: 1,
    height: '100%',
    color: '#1E293B',
    fontSize: 14,
  },

  /* Table cards */

  tableList: {
    gap: 12,
  },

  tableCard: {
    minHeight: 155,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    padding: 15,
    position: 'relative',
  },

  tableCardSelected: {
    borderWidth: 2,
    borderColor: '#F97316',
    backgroundColor: '#FFF7ED',
  },

  checkCircle: {
    position: 'absolute',
    right: 13,
    top: 13,
    width: 27,
    height: 27,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
  },

  checkCircleSelected: {
    borderColor: '#EA580C',
    backgroundColor: '#EA580C',
  },

  tableCode: {
    fontSize: 21,
    fontWeight: '900',
    color: '#0F172A',
    paddingRight: 40,
  },

  tableCodeSelected: {
    color: '#7C2D12',
  },

  guestRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 8,
  },

  guestText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },

  guestTextSelected: {
    color: '#9A3412',
  },

  selectedLabel: {
    alignSelf: 'flex-start',
    marginTop: 7,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EA580C',
    borderRadius: 20,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },

  selectedLabelText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },

  tableCardDivider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginTop: 13,
    marginBottom: 9,
  },

  totalLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    color: '#64748B',
  },

  tableTotal: {
    marginTop: 3,
    fontSize: 17,
    fontWeight: '900',
    color: '#1E293B',
  },

  tableTotalSelected: {
    color: '#EA580C',
  },

  openedTime: {
    marginTop: 5,
    fontSize: 11,
    color: '#94A3B8',
  },

  /* Preview */

  previewSection: {
    marginBottom: 10,
  },

  previewHeader: {
    marginBottom: 14,
  },

  previewHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },

  previewIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#FFEDD5',
    alignItems: 'center',
    justifyContent: 'center',
  },

  previewHeaderText: {
    flex: 1,
  },

  previewTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#7C2D12',
  },

  previewSubtitle: {
    marginTop: 4,
    fontSize: 12,
    color: '#64748B',
  },

  previewCard: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 13,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },

  sourceHeader: {
    minHeight: 42,
    paddingHorizontal: 12,
    paddingVertical: 9,
    backgroundColor: '#EFF6FF',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },

  sourceTitle: {
    flex: 1,
    fontSize: 10,
    fontWeight: '900',
    color: '#1D4ED8',
  },

  itemCountBadge: {
    backgroundColor: '#DBEAFE',
    borderRadius: 20,
    paddingHorizontal: 7,
    paddingVertical: 4,
  },

  itemCountText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#1D4ED8',
  },

  itemRow: {
    paddingHorizontal: 12,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  itemInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },

  itemDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#F97316',
    marginTop: 5,
  },

  itemTextContainer: {
    flex: 1,
  },

  itemName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E293B',
  },

  itemSource: {
    marginTop: 4,
    fontSize: 10,
    color: '#94A3B8',
  },

  itemNote: {
    marginTop: 4,
    fontSize: 10,
    color: '#94A3B8',
    fontStyle: 'italic',
  },

  quantityContainer: {
    minWidth: 30,
    paddingHorizontal: 7,
    paddingVertical: 5,
    borderRadius: 7,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
  },

  quantityText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#334155',
  },

  itemAmount: {
    minWidth: 95,
    textAlign: 'right',
    fontSize: 11,
    fontWeight: '800',
    color: '#1E293B',
  },

  subtotalRow: {
    paddingHorizontal: 12,
    paddingVertical: 11,
    backgroundColor: '#F8FAFC',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  subtotalLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#64748B',
  },

  subtotalAmount: {
    fontSize: 12,
    fontWeight: '900',
    color: '#334155',
  },

  /* Empty states */

  emptyContainer: {
    minHeight: 180,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 20,
  },

  emptyPreview: {
    minHeight: 190,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 20,
  },

  emptyTitle: {
    marginTop: 12,
    fontSize: 15,
    fontWeight: '800',
    color: '#334155',
  },

  emptyDescription: {
    marginTop: 5,
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 19,
  },

  /* Footer */

  footer: {
    paddingHorizontal: 16,
    paddingTop: 13,
    paddingBottom: 16,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },

  warningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 11,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#FDE68A',
    backgroundColor: '#FFFBEB',
    marginBottom: 13,
  },

  warningText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '600',
    color: '#92400E',
  },

  footerLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },

  totalRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    marginTop: 4,
    marginBottom: 13,
    flexWrap: 'wrap',
  },

  footerTotal: {
    fontSize: 23,
    fontWeight: '900',
    color: '#EA580C',
  },

  billCount: {
    fontSize: 11,
    color: '#94A3B8',
  },

  mergeButton: {
    minHeight: 47,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    marginBottom: 9,
  },

  mergeButtonText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#334155',
  },

  payButton: {
    minHeight: 49,
    borderRadius: 11,
    backgroundColor: '#EA580C',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },

  payButtonText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#FFFFFF',
  },

  buttonDisabled: {
    opacity: 0.45,
  },

  payButtonDisabled: {
    backgroundColor: '#CBD5E1',
  },
})
