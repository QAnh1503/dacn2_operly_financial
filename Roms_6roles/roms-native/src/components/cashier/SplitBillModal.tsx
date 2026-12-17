import React, { useMemo, useState } from 'react';
import { Modal, View, Text, Pressable, ScrollView, TextInput, StyleSheet } from 'react-native';
import { Plus, Trash2, ArrowRight, ArrowLeft, RotateCcw, Check, X } from 'lucide-react-native';

export interface BillItem { id: string; name: string; quantity: number; unitPrice: number }
export interface SubBill { id: string; name: string; items: BillItem[] }
export interface SplitState { unassignedItems: BillItem[]; subBills: SubBill[]; selectedSubBillId: string }
interface Props { visible: boolean; initialItems?: BillItem[]; onClose?: () => void; onSave?: (state: SplitState) => void }
const DEFAULT_ITEMS: BillItem[] = [
  { id: 'pho-bo', name: 'Special Beef Pho', quantity: 2, unitPrice: 65000 },
  { id: 'coffee', name: 'Vietnamese Iced Milk Coffee', quantity: 1, unitPrice: 30000 },
  { id: 'cha-gio', name: 'Shrimp & Pork Spring Rolls', quantity: 1, unitPrice: 45000 },
  { id: 'tra-da', name: 'Iced Tea', quantity: 4, unitPrice: 5000 },
];
const money = (n: number) => `${n.toLocaleString('vi-VN')} VND`;
const total = (items: BillItem[]) => items.reduce((s, x) => s + x.quantity * x.unitPrice, 0);

export default function SplitBillModal({ visible, initialItems = DEFAULT_ITEMS, onClose, onSave }: Props) {
  const [unassigned, setUnassigned] = useState<BillItem[]>(initialItems);
  const [bills, setBills] = useState<SubBill[]>([{ id: 'bill-1', name: 'Bill 1', items: [] }, { id: 'bill-2', name: 'Bill 2', items: [] }]);
  const [selectedId, setSelectedId] = useState('bill-1');
  const [quickCount, setQuickCount] = useState('2');
  const selected = bills.find(b => b.id === selectedId);
  const assignedTotal = useMemo(() => bills.reduce((s, b) => s + total(b.items), 0), [bills]);
  const originalTotal = total(initialItems);
  const assign = (item: BillItem) => {
    if (!selectedId) return;
    setUnassigned(prev => prev.filter(x => x.id !== item.id));
    setBills(prev => prev.map(b => b.id === selectedId ? { ...b, items: [...b.items, item] } : b));
  };
  const unassign = (billId: string, item: BillItem) => {
    setBills(prev => prev.map(b => b.id === billId ? { ...b, items: b.items.filter(x => x.id !== item.id) } : b));
    setUnassigned(prev => [...prev, item]);
  };
  const addBill = () => {
    const id = `bill-${Date.now()}`;
    setBills(prev => [...prev, { id, name: `Bill ${prev.length + 1}`, items: [] }]);
    setSelectedId(id);
  };
  const reset = () => { setUnassigned(initialItems); setBills([{ id: 'bill-1', name: 'Bill 1', items: [] }, { id: 'bill-2', name: 'Bill 2', items: [] }]); setSelectedId('bill-1'); };
  const quickSplit = () => {
    const count = Math.max(2, Math.min(8, Number.parseInt(quickCount, 10) || 2));
    const next = Array.from({ length: count }, (_, i) => ({ id: `quick-${i + 1}`, name: `Bill ${i + 1}`, items: [] as BillItem[] }));
    const pool = [...unassigned, ...bills.flatMap(b => b.items)];
    pool.forEach((item, i) => next[i % count].items.push(item));
    setBills(next); setUnassigned([]); setSelectedId(next[0].id);
  };
  const save = () => onSave?.({ unassignedItems: unassigned, subBills: bills, selectedSubBillId: selectedId });

  return <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
    <View style={styles.overlay}><View style={styles.sheet}>
      <View style={styles.header}><View><Text style={styles.title}>Split Bill</Text><Text style={styles.subtitle}>Assign items to separate bills</Text></View><Pressable onPress={onClose} style={styles.close}><X size={20} color="#57534e" /></Pressable></View>
      <View style={styles.totals}><Text style={styles.muted}>Assigned {money(assignedTotal)}</Text><Text style={styles.muted}>Original {money(originalTotal)}</Text></View>
      <ScrollView style={styles.content} contentContainerStyle={{ padding: 15, gap: 14 }}>
        <View style={styles.quick}><Text style={styles.sectionTitle}>Quick split</Text><View style={styles.quickRow}><TextInput value={quickCount} onChangeText={setQuickCount} keyboardType="number-pad" style={styles.countInput} /><Pressable onPress={quickSplit} style={styles.quickButton}><Text style={styles.quickButtonText}>Split evenly</Text></Pressable><Pressable onPress={reset} style={styles.reset}><RotateCcw size={16} color="#78716c" /></Pressable></View></View>
        <View style={styles.columns}>
          <View style={styles.column}>
            <Text style={styles.sectionTitle}>Unassigned ({unassigned.length})</Text>
            {unassigned.length === 0 ? <Text style={styles.empty}>All items assigned</Text> : unassigned.map(item => <View key={item.id} style={styles.item}><View style={{ flex: 1 }}><Text style={styles.itemName}>{item.name}</Text><Text style={styles.itemMeta}>×{item.quantity} · {money(item.quantity * item.unitPrice)}</Text></View><Pressable onPress={() => assign(item)} style={styles.action}><ArrowRight size={17} color="#c2410c" /></Pressable></View>)}
          </View>
          <View style={styles.column}>
            <View style={styles.billHeader}><Text style={styles.sectionTitle}>Sub-bills</Text><Pressable onPress={addBill}><Plus size={18} color="#ea580c" /></Pressable></View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 7, paddingBottom: 9 }}>
              {bills.map(b => <Pressable key={b.id} onPress={() => setSelectedId(b.id)} style={[styles.billTab, selectedId === b.id && styles.billTabActive]}><Text style={[styles.billTabText, selectedId === b.id && styles.billTabTextActive]}>{b.name}</Text></Pressable>)}
            </ScrollView>
            {selected ? <View style={styles.selectedBill}>
              <Text style={styles.billTotal}>{money(total(selected.items))}</Text>
              {selected.items.length === 0 ? <Text style={styles.empty}>No items in this bill</Text> : selected.items.map(item => <View key={item.id} style={styles.item}><View style={{ flex: 1 }}><Text style={styles.itemName}>{item.name}</Text><Text style={styles.itemMeta}>×{item.quantity} · {money(item.quantity * item.unitPrice)}</Text></View><Pressable onPress={() => unassign(selected.id, item)} style={styles.action}><ArrowLeft size={17} color="#78716c" /></Pressable></View>)}
              {bills.length > 2 && <Pressable onPress={() => { setUnassigned(prev => [...prev, ...selected.items]); setBills(prev => prev.filter(b => b.id !== selected.id)); setSelectedId(bills.find(b => b.id !== selected.id)?.id ?? ''); }} style={styles.delete}><Trash2 size={14} color="#b91c1c" /><Text style={styles.deleteText}>Remove this bill</Text></Pressable>}
            </View> : null}
          </View>
        </View>
      </ScrollView>
      <View style={styles.footer}><Pressable onPress={onClose} style={styles.cancel}><Text style={styles.cancelText}>Cancel</Text></Pressable><Pressable onPress={save} style={styles.save}><Check size={17} color="#fff" /><Text style={styles.saveText}>Save split</Text></Pressable></View>
    </View></View>
  </Modal>;
}
const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: '#0008', justifyContent: 'flex-end' }, sheet: { maxHeight: '95%', backgroundColor: '#fff', borderTopLeftRadius: 22, borderTopRightRadius: 22, overflow: 'hidden' },
  header: { padding: 17, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderColor: '#eee' }, title: { color: '#1c1917', fontSize: 20, fontWeight: '900' }, subtitle: { color: '#78716c', fontSize: 12, marginTop: 3 }, close: { width: 35, height: 35, borderRadius: 10, backgroundColor: '#f5f5f4', alignItems: 'center', justifyContent: 'center' },
  totals: { paddingHorizontal: 16, paddingVertical: 10, flexDirection: 'row', justifyContent: 'space-between', backgroundColor: '#fafaf9' }, muted: { color: '#78716c', fontSize: 11, fontWeight: '700' }, content: { flexGrow: 0 },
  quick: { backgroundColor: '#fff7ed', borderRadius: 13, padding: 12 }, sectionTitle: { color: '#292524', fontSize: 13, fontWeight: '800' }, quickRow: { flexDirection: 'row', gap: 8, alignItems: 'center', marginTop: 9 }, countInput: { width: 54, height: 39, borderWidth: 1, borderColor: '#fed7aa', borderRadius: 9, textAlign: 'center', color: '#292524' }, quickButton: { backgroundColor: '#ea580c', borderRadius: 9, paddingHorizontal: 14, height: 39, justifyContent: 'center' }, quickButtonText: { color: '#fff', fontWeight: '800', fontSize: 12 }, reset: { width: 39, height: 39, borderRadius: 9, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  columns: { gap: 15 }, column: { borderWidth: 1, borderColor: '#e7e5e4', borderRadius: 13, padding: 12, gap: 9 }, item: { flexDirection: 'row', alignItems: 'center', gap: 8, borderBottomWidth: 1, borderBottomColor: '#f5f5f4', paddingVertical: 9 }, itemName: { color: '#292524', fontSize: 12, fontWeight: '700' }, itemMeta: { color: '#a8a29e', fontSize: 10, marginTop: 3 }, action: { width: 32, height: 32, borderRadius: 9, backgroundColor: '#fff7ed', alignItems: 'center', justifyContent: 'center' }, empty: { color: '#a8a29e', fontSize: 11, paddingVertical: 12 }, billHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, billTab: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 9, backgroundColor: '#f5f5f4' }, billTabActive: { backgroundColor: '#ffedd5' }, billTabText: { color: '#78716c', fontSize: 11, fontWeight: '700' }, billTabTextActive: { color: '#c2410c' }, selectedBill: { backgroundColor: '#fafaf9', borderRadius: 10, padding: 10 }, billTotal: { color: '#c2410c', fontWeight: '900', marginBottom: 4 }, delete: { flexDirection: 'row', gap: 6, alignItems: 'center', paddingTop: 10 }, deleteText: { color: '#b91c1c', fontSize: 11, fontWeight: '700' },
  footer: { borderTopWidth: 1, borderColor: '#eee', padding: 13, flexDirection: 'row', justifyContent: 'flex-end', gap: 9 }, cancel: { paddingHorizontal: 15, height: 43, justifyContent: 'center' }, cancelText: { color: '#78716c', fontWeight: '700' }, save: { backgroundColor: '#c2410c', borderRadius: 10, paddingHorizontal: 18, height: 43, flexDirection: 'row', alignItems: 'center', gap: 7 }, saveText: { color: '#fff', fontWeight: '800' },
});
