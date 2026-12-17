'use client'

import { useState } from 'react'
import { Modal, Platform, Pressable, StyleSheet, Text, TextInput, View, type ViewStyle } from 'react-native'
import { X } from 'lucide-react-native'
import { ingredientTranslations, type Locale } from '../../../i18n/translations'
import { inventoryItems, stockMovements, type MovementType } from '../../../data/operations'
import { copy, Panel, ScreenFrame, Stat, styles, Tag } from '../ai/shared'

const viMovement: Record<string, string> = {
  IN_RECEIPT: 'Nhập kho',
  OUT_COOKING: 'Xuất chế biến',
  WASTE_SPOILED: 'Hao hụt / hư hỏng',
  ADJUSTMENT: 'Điều chỉnh',
}

const movementTone = (type: string) =>
  type === 'IN_RECEIPT' ? 'green' : type === 'WASTE_SPOILED' ? 'red' : type === 'ADJUSTMENT' ? 'blue' : 'orange'

const modalShadow: ViewStyle =
  Platform.select<ViewStyle>({
    web: { boxShadow: '0 20px 60px rgba(15, 15, 18, 0.18)' } as ViewStyle,
    default: {
      shadowColor: '#0F0F12',
      shadowOffset: { width: 0, height: 20 },
      shadowOpacity: 0.18,
      shadowRadius: 30,
      elevation: 12,
    },
  }) ?? {}

type StockItem = {
  inventory_item_id: string
  name: string
  unit: string
  current_stock: number
  min_alert_threshold: number
}

type LedgerEntry = {
  movement_type: MovementType
  quantity: number
  balance_after: number
  note: string
  created_at: string
}

export function InventoryManagementScreen({ locale }: { locale: Locale }) {
  const [items, setItems] = useState<StockItem[]>(inventoryItems.map((item) => ({ ...item })))
  const [ledger, setLedger] = useState<LedgerEntry[]>(stockMovements.map((item) => ({ ...item })))
  const [tab, setTab] = useState<'stock' | 'ledger'>('stock')
  const [receiptOpen, setReceiptOpen] = useState(false)
  const [target, setTarget] = useState(items[0]?.inventory_item_id ?? '')
  const [quantity, setQuantity] = useState('')

  const belowThreshold = items.filter((item) => item.current_stock < item.min_alert_threshold).length

  const saveReceipt = () => {
    const amount = Number(quantity)
    if (!Number.isFinite(amount) || amount <= 0) return
    const now = new Date().toLocaleTimeString(locale === 'VI' ? 'vi-VN' : 'en-US', {
      hour: '2-digit',
      minute: '2-digit',
    })
    const selected = items.find((item) => item.inventory_item_id === target)
    if (!selected) return
    const balance = selected.current_stock + amount
    setItems((previous) =>
      previous.map((item) => (item.inventory_item_id === target ? { ...item, current_stock: balance } : item)),
    )
    setLedger((previous) => [
      {
        movement_type: 'IN_RECEIPT',
        quantity: amount,
        balance_after: balance,
        note: `Receipt NK-20261128-${String(previous.length + 1).padStart(2, '0')}`,
        created_at: now,
      },
      ...previous,
    ])
    setQuantity('')
    setReceiptOpen(false)
  }

  const amount = (value: number) => value.toFixed(3)
  const labelMovement = (value: string) => (locale === 'VI' ? (viMovement[value] ?? value) : value.replaceAll('_', ' '))

  return (
    <ScreenFrame
      locale={locale}
      title={copy(locale, 'Inventory Management', 'Quản lý kho')}
      subtitle={copy(
        locale,
        'Current stock, receipt ledger, and stock movement records.',
        'Tồn kho hiện tại, sổ nhập hàng và biến động kho.',
      )}
    >
      <View style={styles.statGrid}>
        <Stat
          label={copy(locale, 'Tracked ingredients', 'Nguyên liệu theo dõi')}
          value={`${items.length}`}
          detail={copy(locale, 'Inventory items', 'Mặt hàng tồn kho')}
        />
        <Stat
          label={copy(locale, 'Below minimum', 'Dưới ngưỡng tối thiểu')}
          value={`${belowThreshold}`}
          detail={copy(locale, 'Replenishment needed', 'Cần nhập thêm')}
          tone={belowThreshold ? 'red' : 'green'}
        />
        <Stat
          label={copy(locale, 'Open receipts', 'Phiếu nhập mới')}
          value="1"
          detail={copy(locale, 'Stock receipt workflow', 'Quy trình nhập kho')}
        />
      </View>

      <Panel
        title={copy(locale, 'Inventory ledger', 'Sổ kho')}
        description={copy(
          locale,
          'Tracked using inventory_items, stock_receipts, and stock_movements.',
          'Theo dõi theo inventory_items, stock_receipts và stock_movements.',
        )}
      >
        <View style={inventoryStyles.toolbar}>
          <View style={inventoryStyles.tabs}>
            {(['stock', 'ledger'] as const).map((value) => (
              <Pressable
                key={value}
                accessibilityRole="button"
                accessibilityState={{ selected: tab === value }}
                onPress={() => setTab(value)}
                style={[inventoryStyles.tab, tab === value ? inventoryStyles.activeTab : null]}
              >
                <Text style={[inventoryStyles.tabText, tab === value ? inventoryStyles.activeTabText : null]}>
                  {value === 'stock' ? copy(locale, 'Current Stock', 'Tồn kho hiện tại') : copy(locale, 'Stock Ledger', 'Sổ biến động')}
                </Text>
              </Pressable>
            ))}
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => setReceiptOpen(true)}
            style={({ pressed }: { pressed: boolean }) => [
              inventoryStyles.receiptButton,
              { transform: [{ scale: pressed ? 0.98 : 1 }] },
            ]}
          >
            <Text style={inventoryStyles.receiptText}>+ {copy(locale, 'Create Stock Receipt', 'Tạo phiếu nhập kho')}</Text>
          </Pressable>
        </View>

        {tab === 'stock' ? (
          <>
            {items.map((item) => {
              const percent = Math.min(100, (item.current_stock / item.min_alert_threshold) * 100)
              const low = item.current_stock < item.min_alert_threshold
              return (
                <View key={item.inventory_item_id} style={inventoryStyles.stockRow}>
                  <View style={inventoryStyles.stockTop}>
                    <View style={{ flex: 1 }}>
                      <Text style={inventoryStyles.name}>{ingredientTranslations[locale][item.name] ?? item.name}</Text>
                      <Text style={inventoryStyles.meta}>
                        {item.inventory_item_id} · {copy(locale, 'Unit', 'Đơn vị')}: {item.unit}
                      </Text>
                    </View>
                    <Text style={[inventoryStyles.quantity, { color: low ? '#DC2626' : '#1F2937' }]}>
                      {amount(item.current_stock)} {item.unit}
                    </Text>
                  </View>
                  <View style={inventoryStyles.track}>
                    <View
                      style={[
                        inventoryStyles.fill,
                        { width: `${percent}%` as any, backgroundColor: low ? '#DC2626' : '#16A34A' },
                      ]}
                    />
                  </View>
                  <View style={inventoryStyles.threshold}>
                    <Text style={inventoryStyles.meta}>
                      {copy(locale, 'Minimum alert threshold', 'Ngưỡng cảnh báo tối thiểu')}: {amount(item.min_alert_threshold)} {item.unit}
                    </Text>
                    <Tag tone={low ? 'red' : 'green'}>{low ? copy(locale, 'Reorder', 'Cần nhập') : copy(locale, 'Healthy', 'Đủ hàng')}</Tag>
                  </View>
                </View>
              )
            })}
          </>
        ) : (
          <>
            {ledger.map((entry, index) => (
              <View key={`${entry.note}-${index}`} style={inventoryStyles.ledgerRow}>
                <View style={{ flex: 1 }}>
                  <View style={inventoryStyles.ledgerHead}>
                    <Tag tone={movementTone(entry.movement_type) as any}>{labelMovement(entry.movement_type)}</Tag>
                    <Text style={inventoryStyles.meta}>{entry.created_at}</Text>
                  </View>
                  <Text style={inventoryStyles.name}>
                    {locale === 'VI'
                      ? ({
                          'Trim and spoilage': 'Phần cắt bỏ và hư hỏng',
                          'Kitchen order batch': 'Phiếu xuất cho bếp',
                          'Cycle count correction': 'Điều chỉnh kiểm kê',
                        } as Record<string, string>)[entry.note] ?? entry.note.replace('Receipt', 'Phiếu nhập')
                      : entry.note}
                  </Text>
                  <Text style={inventoryStyles.meta}>
                    {copy(locale, 'Balance after', 'Tồn sau giao dịch')}: {amount(entry.balance_after)} kg
                  </Text>
                </View>
                <Text style={[inventoryStyles.quantity, { color: entry.quantity >= 0 ? '#16A34A' : '#DC2626' }]}>
                  {entry.quantity >= 0 ? '+' : ''}
                  {amount(entry.quantity)}
                </Text>
              </View>
            ))}
          </>
        )}
      </Panel>

      <Modal visible={receiptOpen} transparent animationType="fade" onRequestClose={() => setReceiptOpen(false)}>
        <View style={inventoryStyles.overlay}>
          <Pressable
            accessibilityLabel={copy(locale, 'Close stock receipt', 'Đóng phiếu nhập kho')}
            onPress={() => setReceiptOpen(false)}
            style={inventoryStyles.backdrop}
          />
          <View style={[inventoryStyles.modal, modalShadow]}>
            <View style={inventoryStyles.modalHead}>
              <Text style={inventoryStyles.modalTitle}>{copy(locale, 'Create Stock Receipt', 'Tạo phiếu nhập kho')}</Text>
              <Pressable accessibilityLabel={copy(locale, 'Close', 'Đóng')} onPress={() => setReceiptOpen(false)}>
                <X size={18} color="#68707D" />
              </Pressable>
            </View>

            <Text style={inventoryStyles.label}>{copy(locale, 'Inventory item', 'Nguyên liệu')}</Text>
            <View style={inventoryStyles.options}>
              {items.map((item) => (
                <Pressable
                  key={item.inventory_item_id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: target === item.inventory_item_id }}
                  onPress={() => setTarget(item.inventory_item_id)}
                  style={[inventoryStyles.option, target === item.inventory_item_id ? inventoryStyles.optionActive : null]}
                >
                  <Text style={inventoryStyles.optionText}>{ingredientTranslations[locale][item.name] ?? item.name}</Text>
                </Pressable>
              ))}
            </View>

            <Text style={inventoryStyles.label}>{copy(locale, 'Quantity', 'Số lượng')}</Text>
            <TextInput
              accessibilityLabel={copy(locale, 'Quantity', 'Số lượng')}
              keyboardType="decimal-pad"
              value={quantity}
              onChangeText={setQuantity}
              placeholder="0.000"
              style={inventoryStyles.input}
            />

            <Text style={inventoryStyles.meta}>{copy(locale, 'Receipt reference', 'Mã phiếu')}: NK-20261128-XX</Text>

            <Pressable accessibilityRole="button" onPress={saveReceipt} style={inventoryStyles.submit}>
              <Text style={inventoryStyles.submitText}>{copy(locale, 'Save Receipt', 'Lưu phiếu nhập')}</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </ScreenFrame>
  )
}

const inventoryStyles = StyleSheet.create({
  toolbar: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 12 },
  tabs: { flexDirection: 'row', gap: 4, padding: 3, borderRadius: 9, backgroundColor: '#F4F5F6' },
  tab: { paddingHorizontal: 10, paddingVertical: 8, borderRadius: 7 },
  activeTab: { backgroundColor: '#FFFFFF' },
  tabText: { fontSize: 9, fontWeight: '700', color: '#727985' },
  activeTabText: { color: '#0F0F12' },
  receiptButton: { paddingHorizontal: 10, paddingVertical: 8, borderRadius: 8, backgroundColor: '#FF6B00' },
  receiptText: { fontSize: 9, color: '#FFFFFF', fontWeight: '800' },
  stockRow: { paddingVertical: 12, borderTopWidth: 1, borderColor: '#F0F1F3' },
  stockTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  name: { fontSize: 10, fontWeight: '800', color: '#20242B' },
  meta: { fontSize: 8, color: '#9298A3', marginTop: 4 },
  quantity: { fontSize: 11, fontWeight: '800' },
  track: { height: 6, borderRadius: 5, backgroundColor: '#F0F1F3', overflow: 'hidden', marginTop: 8 },
  fill: { height: '100%', borderRadius: 5 },
  threshold: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginTop: 6 },
  ledgerRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 11, borderTopWidth: 1, borderColor: '#F0F1F3' },
  ledgerHead: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16, backgroundColor: 'rgba(15,15,18,.4)' },
  backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  modal: { width: '100%', maxWidth: 450, padding: 18, borderRadius: 16, backgroundColor: '#FFFFFF' },
  modalHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  modalTitle: { fontSize: 15, fontWeight: '800', color: '#0F0F12' },
  label: { fontSize: 9, fontWeight: '700', color: '#535B66', marginBottom: 6 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 13 },
  option: { paddingHorizontal: 8, paddingVertical: 7, borderRadius: 7, borderWidth: 1, borderColor: '#E8EAEE' },
  optionActive: { borderColor: '#FF6B00', backgroundColor: '#FFF3E8' },
  optionText: { fontSize: 9, color: '#454C56' },
  input: {
    height: 38,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    paddingHorizontal: 10,
    marginBottom: 8,
    color: '#111827',
    backgroundColor: '#FFFFFF',
  },
  submit: { marginTop: 13, padding: 11, alignItems: 'center', borderRadius: 9, backgroundColor: '#FF6B00' },
  submitText: { color: '#FFFFFF', fontSize: 10, fontWeight: '800' },
})