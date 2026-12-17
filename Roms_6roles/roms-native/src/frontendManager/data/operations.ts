export type OrderStatus = 'CREATED' | 'CONFIRMED' | 'IN_PROGRESS' | 'SERVED' | 'COMPLETED' | 'CANCELLED'
export type OrderItemStatus = 'PENDING' | 'COOKING' | 'READY' | 'SERVED' | 'REJECTED'
export type ReservationStatus = 'PENDING' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED'
export type DepositStatus = 'PENDING' | 'PAID' | 'REFUNDED'
export type TableStatus = 'AVAILABLE' | 'RESERVED' | 'OCCUPIED' | 'CLEANING'
export type MovementType = 'IN_RECEIPT' | 'OUT_COOKING' | 'WASTE_SPOILED' | 'ADJUSTMENT'
export type RoleName = 'MANAGER' | 'CASHIER' | 'CHEF' | 'WAITER'
export type AttendanceStatus = 'ON_TIME' | 'LATE' | 'ABSENT'
export type BillStatus = 'UNPAID' | 'PARTIALLY_PAID' | 'PAID' | 'VOIDED'
export type PaymentMethod = 'CASH' | 'BANK_TRANSFER' | 'VNPAY' | 'MOMO'

export const orders = [
  { order_code: 'ORD-001', table_number: 'T1-B01', session_code: 'SES-20261128-001', source: 'QR Self-Order', total_amount: 276000, status: 'IN_PROGRESS' as OrderStatus, floor: 'Floor 1', customer_count: 3, items: [{ name: 'Special Beef Pho', quantity: 2, unit_price: 92000, notes: 'Less spicy', item_status: 'COOKING' as OrderItemStatus }, { name: 'Peach Lemongrass Iced Tea', quantity: 2, unit_price: 42000, notes: 'No ice', item_status: 'PENDING' as OrderItemStatus }] },
  { order_code: 'ORD-002', table_number: 'T1-B04', session_code: 'SES-20261128-002', source: 'Waiter: Minh Nguyen', total_amount: 224000, status: 'CONFIRMED' as OrderStatus, floor: 'Floor 1', customer_count: 2, items: [{ name: 'Spicy Hue Beef Noodle', quantity: 1, unit_price: 88000, notes: 'No scallions', item_status: 'PENDING' as OrderItemStatus }, { name: 'Fresh Shrimp & Pork Spring Rolls', quantity: 2, unit_price: 68000, notes: '', item_status: 'PENDING' as OrderItemStatus }] },
  { order_code: 'ORD-003', table_number: 'T2-A02', session_code: 'SES-20261128-003', source: 'QR Self-Order', total_amount: 398000, status: 'SERVED' as OrderStatus, floor: 'Floor 2', customer_count: 4, items: [{ name: 'Thai Seafood Hotpot', quantity: 1, unit_price: 398000, notes: 'Mild broth', item_status: 'SERVED' as OrderItemStatus }] },
  { order_code: 'ORD-004', table_number: 'T1-B02', session_code: 'SES-20261128-004', source: 'Waiter: Thu Tran', total_amount: 171000, status: 'CREATED' as OrderStatus, floor: 'Floor 1', customer_count: 2, items: [{ name: 'Crispy Chicken Rice', quantity: 1, unit_price: 82000, notes: '', item_status: 'PENDING' as OrderItemStatus }, { name: 'Glazed Fish Sauce Chicken Wings', quantity: 1, unit_price: 89000, notes: '', item_status: 'PENDING' as OrderItemStatus }, { name: 'Fresh Shrimp & Pork Spring Rolls', quantity: 1, unit_price: 0, notes: '', item_status: 'REJECTED' as OrderItemStatus, rejection_reason: 'Out of stock' }] },
  { order_code: 'ORD-005', table_number: 'T2-A05', session_code: 'SES-20261128-005', source: 'Waiter: Khoa Pham', total_amount: 158000, status: 'COMPLETED' as OrderStatus, floor: 'Floor 2', customer_count: 2, items: [{ name: 'Hanoi Grilled Pork Noodles', quantity: 2, unit_price: 79000, notes: 'Extra herbs', item_status: 'SERVED' as OrderItemStatus }] },
] as const

export const reservations = [
  { reservation_code: 'RSV-101', guest_name: 'Nguyen Minh', guest_phone: '+84 903 111 222', party_size: 4, reservation_time: '18:30', table_number: 'T1-B03', special_request: 'Birthday setup', deposit_amount: 300000, deposit_status: 'PAID' as DepositStatus, status: 'CONFIRMED' as ReservationStatus },
  { reservation_code: 'RSV-102', guest_name: 'Tran Thu Ha', guest_phone: '+84 908 222 333', party_size: 2, reservation_time: '19:00', table_number: 'T1-B05', special_request: 'Window seat', deposit_amount: 200000, deposit_status: 'PENDING' as DepositStatus, status: 'PENDING' as ReservationStatus },
  { reservation_code: 'RSV-103', guest_name: 'David Pham', guest_phone: '+84 912 333 444', party_size: 6, reservation_time: '19:30', table_number: 'T2-A03', special_request: 'High chair needed', deposit_amount: 400000, deposit_status: 'PAID' as DepositStatus, status: 'CONFIRMED' as ReservationStatus },
  { reservation_code: 'RSV-104', guest_name: 'Le Anh', guest_phone: '+84 917 444 555', party_size: 3, reservation_time: '20:00', table_number: 'T2-A01', special_request: 'No special request', deposit_amount: 0, deposit_status: 'PENDING' as DepositStatus, status: 'PENDING' as ReservationStatus },
] as const

export const diningTables = [
  { table_number: 'T1-B01', floor: 'Floor 1', capacity: 2, qr_code_token: 'qr-t1b01-v2', status: 'OCCUPIED' as TableStatus, session_code: 'SES-20261128-001', customer_count: 2, opened_at: '17:42', reservation_at: '19:00' },
  { table_number: 'T1-B02', floor: 'Floor 1', capacity: 4, qr_code_token: 'qr-t1b02-v2', status: 'AVAILABLE' as TableStatus, session_code: '', customer_count: 0, opened_at: '', reservation_at: '' },
  { table_number: 'T1-B03', floor: 'Floor 1', capacity: 4, qr_code_token: 'qr-t1b03-v2', status: 'RESERVED' as TableStatus, session_code: '', customer_count: 0, opened_at: '', reservation_at: '18:30' },
  { table_number: 'T1-B04', floor: 'Floor 1', capacity: 2, qr_code_token: 'qr-t1b04-v2', status: 'CLEANING' as TableStatus, session_code: '', customer_count: 0, opened_at: '', reservation_at: '' },
  { table_number: 'T2-A01', floor: 'Floor 2', capacity: 6, qr_code_token: 'qr-t2a01-v2', status: 'AVAILABLE' as TableStatus, session_code: '', customer_count: 0, opened_at: '', reservation_at: '' },
  { table_number: 'T2-A02', floor: 'Floor 2', capacity: 4, qr_code_token: 'qr-t2a02-v2', status: 'OCCUPIED' as TableStatus, session_code: 'SES-20261128-003', customer_count: 4, opened_at: '17:15', reservation_at: '19:30' },
  { table_number: 'T2-A03', floor: 'Floor 2', capacity: 8, qr_code_token: 'qr-t2a03-v2', status: 'RESERVED' as TableStatus, session_code: '', customer_count: 0, opened_at: '', reservation_at: '19:30' },
  { table_number: 'T2-A04', floor: 'Floor 2', capacity: 4, qr_code_token: 'qr-t2a04-v2', status: 'AVAILABLE' as TableStatus, session_code: '', customer_count: 0, opened_at: '', reservation_at: '' },
] as const

export const inventoryItems = [
  { inventory_item_id: 'INV-001', name: 'Beef', unit: 'kg', current_stock: 34.125, min_alert_threshold: 48 },
  { inventory_item_id: 'INV-002', name: 'Chicken', unit: 'kg', current_stock: 22.45, min_alert_threshold: 30 },
  { inventory_item_id: 'INV-003', name: 'Rice noodles', unit: 'kg', current_stock: 42.5, min_alert_threshold: 55 },
  { inventory_item_id: 'INV-004', name: 'Fresh herbs', unit: 'kg', current_stock: 6.2, min_alert_threshold: 12 },
  { inventory_item_id: 'INV-005', name: 'Jasmine rice', unit: 'kg', current_stock: 82.0, min_alert_threshold: 25 },
] as const

export const stockMovements = [
  { movement_type: 'IN_RECEIPT' as MovementType, quantity: 25, balance_after: 34.125, note: 'Receipt NK-20261128-01', created_at: '11:35' },
  { movement_type: 'OUT_COOKING' as MovementType, quantity: -6.4, balance_after: 9.125, note: 'Kitchen order batch', created_at: '10:58' },
  { movement_type: 'WASTE_SPOILED' as MovementType, quantity: -0.25, balance_after: 15.525, note: 'Trim and spoilage', created_at: '10:12' },
  { movement_type: 'ADJUSTMENT' as MovementType, quantity: 0.5, balance_after: 15.775, note: 'Cycle count correction', created_at: '09:40' },
] as const

export const staffMembers = [
  { user_id: 'USR-01', full_name: 'Annie Le', phone: '+84 901 100 100', role: 'MANAGER' as RoleName, shift: 'Morning Shift 08:00–16:00', attendance: 'ON_TIME' as AttendanceStatus },
  { user_id: 'USR-02', full_name: 'Minh Nguyen', phone: '+84 902 200 200', role: 'CHEF' as RoleName, shift: 'Morning Shift 08:00–16:00', attendance: 'ON_TIME' as AttendanceStatus },
  { user_id: 'USR-03', full_name: 'Thu Tran', phone: '+84 903 300 300', role: 'WAITER' as RoleName, shift: 'Evening Shift 16:00–23:00', attendance: 'LATE' as AttendanceStatus },
  { user_id: 'USR-04', full_name: 'Khoa Pham', phone: '+84 904 400 400', role: 'CASHIER' as RoleName, shift: 'Evening Shift 16:00–23:00', attendance: 'ABSENT' as AttendanceStatus },
] as const

export const bills = [
  { bill_code: 'BILL-201', table_number: 'T1-B01', subtotal_amount: 276000, discount_amount: 0, final_amount: 276000, status: 'PARTIALLY_PAID' as BillStatus, split_bill: true },
  { bill_code: 'BILL-202', table_number: 'T1-B04', subtotal_amount: 224000, discount_amount: 20000, final_amount: 204000, status: 'PAID' as BillStatus, split_bill: false },
  { bill_code: 'BILL-203', table_number: 'T2-A02', subtotal_amount: 398000, discount_amount: 0, final_amount: 398000, status: 'UNPAID' as BillStatus, split_bill: false },
] as const

export const payments = [
  { payment_code: 'PAY-301', bill_code: 'BILL-201', method: 'VNPAY' as PaymentMethod, amount: 150000, status: 'COMPLETED' },
  { payment_code: 'PAY-302', bill_code: 'BILL-202', method: 'CASH' as PaymentMethod, amount: 204000, status: 'COMPLETED' },
  { payment_code: 'PAY-303', bill_code: 'BILL-203', method: 'MOMO' as PaymentMethod, amount: 100000, status: 'PENDING' },
]

export const refunds = [
  { refund_code: 'REF-401', bill_code: 'BILL-202', reason: 'Duplicate payment', amount: 20000, status: 'PENDING' },
  { refund_code: 'REF-402', bill_code: 'BILL-198', reason: 'Guest canceled item before preparation', amount: 68000, status: 'PENDING' },
]
