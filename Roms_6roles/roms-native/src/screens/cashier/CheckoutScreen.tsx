import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import {
  Banknote,
  Bell,
  CheckCircle2,
  Clock3,
  CreditCard,
  History,
  MoreHorizontal,
  QrCode,
  RefreshCw,
  Search,
  Split,
  WalletCards,
  X,
} from 'lucide-react-native';
import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useNavigation } from '@react-navigation/native';

import AppScreen from '@/components/layout/AppScreen';
import AppHeader from '@/components/layout/AppHeader';
import AppButton from '@/components/common/AppButton';
import AppInput from '@/components/common/AppInput';
import AppModal from '@/components/common/AppModal';
import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import Loading from '@/components/common/Loading';
import NotificationBell from '@/components/common/NotificationBell';

import { colors, radius, spacing } from '@/theme';
import { orderService } from '@/services/modules/orderService';
import { useNotificationStore } from '@/stores/notificationStore';
import type {
  Order,
  PaymentMethod as ApiPaymentMethod,
} from '@/types/order.types';

/* =========================================================
 * TYPES
 * ========================================================= */

type CheckoutPaymentOption = 'cash' | 'card' | 'ewallet' | 'qr';

interface CashOption {
  id: string;
  label: string;
  amount: number;
}

type OrderWithBillingSession = Order & {
  sessionId?: string;
  billingSessionId?: string;
};

/* =========================================================
 * CONSTANTS
 * ========================================================= */

const PAYMENT_METHODS: {
  id: CheckoutPaymentOption;
  label: string;
  viLabel: string;
  apiMethod: ApiPaymentMethod;
  Icon: typeof Banknote;
}[] = [
  {
    id: 'cash',
    label: 'Cash',
    viLabel: 'Tiền mặt',
    apiMethod: 'CASH',
    Icon: Banknote,
  },
  {
    id: 'card',
    label: 'Bank Card',
    viLabel: 'Thẻ ngân hàng',
    apiMethod: 'BANK_TRANSFER',
    Icon: CreditCard,
  },
  {
    id: 'ewallet',
    label: 'E-Wallet',
    viLabel: 'Ví điện tử',
    apiMethod: 'E_WALLET',
    Icon: WalletCards,
  },
  {
    id: 'qr',
    label: 'QR Transfer',
    viLabel: 'Chuyển khoản QR',
    apiMethod: 'BANK_TRANSFER',
    Icon: QrCode,
  },
];

/* =========================================================
 * HELPERS
 * ========================================================= */

const formatCurrency = (value: number): string =>
  `${new Intl.NumberFormat('vi-VN').format(Math.round(value || 0))} đ`;

const formatShortCurrency = (value: number): string => {
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(
      value % 1_000_000 === 0 ? 0 : 2,
    )}M`;
  }

  return `${Math.round(value / 1_000)}K`;
};

const getTableLabel = (order: Order): string =>
  order.table?.name ||
  order.table?.tableNumber ||
  order.orderCode ||
  `Order ${order.id.slice(0, 8)}`;

const getOrderLabel = (order: Order): string =>
  order.orderCode || order.id;

const getElapsedLabel = (createdAt: string): string => {
  const timestamp = new Date(createdAt).getTime();

  if (!Number.isFinite(timestamp)) return '—';

  const elapsedMinutes = Math.max(
    0,
    Math.floor((Date.now() - timestamp) / 60_000),
  );

  if (elapsedMinutes < 1) return 'Just now';
  if (elapsedMinutes < 60) return `${elapsedMinutes} minutes ago`;

  const hours = Math.floor(elapsedMinutes / 60);
  const minutes = elapsedMinutes % 60;

  return minutes > 0
    ? `${hours}h ${minutes}m ago`
    : `${hours} hours ago`;
};

const getCashOptions = (total: number): CashOption[] => {
  const roundUp = (value: number, step: number) =>
    Math.ceil(value / step) * step;

  return [
    { id: 'exact', label: 'Exact', amount: total },
    {
      id: 'round-50',
      label: formatShortCurrency(roundUp(total, 50_000)),
      amount: roundUp(total, 50_000),
    },
    {
      id: 'round-100',
      label: formatShortCurrency(roundUp(total, 100_000)),
      amount: roundUp(total, 100_000),
    },
    {
      id: 'round-500',
      label: formatShortCurrency(roundUp(total, 500_000)),
      amount: roundUp(total, 500_000),
    },
  ];
};

const getBillingSessionId = (order: Order): string | null => {
  /*
   * The current Native Order interface does not declare a billing session ID.
   * Support these two explicit response fields if the Backend returns either.
   * Do not substitute order.id: the API endpoint expects a billing session ID.
   */
  const candidate = order as OrderWithBillingSession;
  return candidate.billingSessionId || candidate.sessionId || null;
};

const getApiPaymentMethod = (
  method: CheckoutPaymentOption,
): ApiPaymentMethod =>
  PAYMENT_METHODS.find((item) => item.id === method)?.apiMethod ?? 'CASH';

/* =========================================================
 * SMALL REUSABLE UI
 * ========================================================= */

function Panel({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: import('react-native').StyleProp<import('react-native').ViewStyle>;
}) {
  return <View style={[styles.panel, style]}>{children}</View>;
}

function SectionTitle({
  title,
  trailing,
}: {
  title: string;
  trailing?: React.ReactNode;
}) {
  return (
    <View style={styles.sectionTitleRow}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {trailing}
    </View>
  );
}

function PriceRow({
  label,
  value,
  valueColor,
}: {
  label: string;
  value: string;
  valueColor?: string;
}) {
  return (
    <View style={styles.priceRow}>
      <Text style={styles.priceLabel}>{label}</Text>
      <Text style={[styles.priceValue, valueColor ? { color: valueColor } : null]}>
        {value}
      </Text>
    </View>
  );
}

/* =========================================================
 * SCREEN
 * ========================================================= */

export default function CheckoutScreen() {
  const navigation = useNavigation<any>();
  const queryClient = useQueryClient();
  const { width } = useWindowDimensions();
  const isWideScreen = width >= 1050;

  const [selectedPayment, setSelectedPayment] =
    useState<CheckoutPaymentOption>('cash');
  const [selectedCashId, setSelectedCashId] = useState('exact');
  const [discountCode, setDiscountCode] = useState('');
  const [appliedDiscountCode, setAppliedDiscountCode] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [notificationsVisible, setNotificationsVisible] = useState(false);

  const notifications = useNotificationStore((state) => state.notifications);
  const unreadCount = useNotificationStore((state) => state.unreadCount);
  const markAsRead = useNotificationStore((state) => state.markAsRead);
  const markAllAsRead = useNotificationStore((state) => state.markAllAsRead);

  /* ---------------------------------------------------------
   * PENDING PAYMENT ORDERS
   * --------------------------------------------------------- */

  const pendingOrdersQuery = useQuery({
    queryKey: ['cashier', 'pending-payment'],
    queryFn: orderService.getPendingPayment,
    refetchInterval: 30_000,
  });

  const pendingOrders = pendingOrdersQuery.data ?? [];

  const filteredOrders = useMemo(() => {
    const keyword = searchQuery.trim().toLowerCase();
    if (!keyword) return pendingOrders;

    return pendingOrders.filter((order) => {
      const searchable = [
        order.id,
        order.orderCode ?? '',
        getTableLabel(order),
      ]
        .join(' ')
        .toLowerCase();

      return searchable.includes(keyword);
    });
  }, [pendingOrders, searchQuery]);

  useEffect(() => {
    if (pendingOrders.length === 0) {
      setSelectedOrderId(null);
      return;
    }

    const selectedStillExists = pendingOrders.some(
      (order) => order.id === selectedOrderId,
    );

    if (!selectedStillExists) {
      setSelectedOrderId(pendingOrders[0].id);
    }
  }, [pendingOrders, selectedOrderId]);

  const selectedOrder = useMemo(
    () =>
      pendingOrders.find((order) => order.id === selectedOrderId) ??
      pendingOrders[0] ??
      null,
    [pendingOrders, selectedOrderId],
  );

  /* ---------------------------------------------------------
   * ORDER TOTALS
   * --------------------------------------------------------- */

  const subtotal = selectedOrder?.subtotal ?? 0;
  const orderDiscount = selectedOrder?.discountAmount ?? 0;
  const total = selectedOrder?.totalAmount ?? 0;

  /*
   * The Web mock calculated VAT as 8%.
   * Native uses the actual API totals instead of recalculating
   * a different total locally. This derived row is informational.
   */
  const taxAndFees = Math.max(
    0,
    total - Math.max(0, subtotal - orderDiscount),
  );

  const cashOptions = useMemo(
    () => getCashOptions(total),
    [total],
  );

  const selectedCashAmount =
    cashOptions.find((option) => option.id === selectedCashId)?.amount ??
    total;

  useEffect(() => {
    setSelectedCashId('exact');
    setAppliedDiscountCode('');
    setDiscountCode('');
  }, [selectedOrder?.id]);

  /* ---------------------------------------------------------
   * PAYMENT MUTATION
   * --------------------------------------------------------- */

  const paymentMutation = useMutation({
    mutationFn: ({
      sessionId,
      paymentMethod,
      couponCode,
    }: {
      sessionId: string;
      paymentMethod: ApiPaymentMethod;
      couponCode?: string;
    }) =>
      orderService.processPayment(sessionId, {
        paymentMethod,
        couponCode,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['cashier', 'pending-payment'],
      });
      await queryClient.invalidateQueries({
        queryKey: ['cashier', 'transactions'],
      });

      Alert.alert(
        'Payment completed',
        'The payment request was completed successfully.',
      );
    },
    onError: (error) => {
      const message =
        error instanceof Error
          ? error.message
          : 'Unable to process this payment. Please try again.';

      Alert.alert('Payment failed', message);
    },
  });

  /* ---------------------------------------------------------
   * HANDLERS
   * --------------------------------------------------------- */

  const handleRefresh = () => {
    void pendingOrdersQuery.refetch();
  };

  const handleApplyDiscount = () => {
    const code = discountCode.trim().toUpperCase();

    if (!code) {
      setAppliedDiscountCode('');
      return;
    }

    /*
     * Unlike the Web demo, Native does not hard-code GIAM10/GIAM20.
     * The code is sent to the Backend during payment so the Backend
     * remains the source of truth for coupon validity and discount.
     */
    setAppliedDiscountCode(code);
    Alert.alert(
      'Discount code added',
      'The discount code will be validated by the server when payment is submitted.',
    );
  };

  const handlePayment = () => {
    if (!selectedOrder) {
      Alert.alert('No order selected', 'Select an order awaiting payment.');
      return;
    }

    const sessionId = getBillingSessionId(selectedOrder);

    if (!sessionId) {
      Alert.alert(
        'Billing session ID is missing',
        'The current pending-payment Order type does not include sessionId or billingSessionId. The payment API requires a billing session ID, so this screen will not send the order ID as a substitute. Please expose the billing session ID in the Backend response or confirm its exact location.',
      );
      return;
    }

    Alert.alert(
      'Confirm payment',
      `Submit ${formatCurrency(total)} using ${
        PAYMENT_METHODS.find((item) => item.id === selectedPayment)?.label ??
        'selected method'
      }?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: () => {
            paymentMutation.mutate({
              sessionId,
              paymentMethod: getApiPaymentMethod(selectedPayment),
              couponCode: appliedDiscountCode || undefined,
            });
          },
        },
      ],
    );
  };

  const handleMergeBill = () => {
    navigation.navigate('MergeBill');
  };

  const handleSplitBill = () => {
    navigation.navigate('SplitBill');
  };

  const handleOpenHistory = () => {
    navigation.navigate('HistoryRefund');
  };

  const handleOpenSettings = () => {
    navigation.navigate('ProfileSettings');
  };

  const handleNotificationPress = () => {
    setNotificationsVisible(true);
  };

  /* ---------------------------------------------------------
   * STATES
   * --------------------------------------------------------- */

  if (pendingOrdersQuery.isLoading) {
    return (
      <AppScreen safeArea>
        <AppHeader
          title="Checkout Express"
          subtitle="Cashier payment workspace"
        />
        <Loading label="Loading pending payments..." />
      </AppScreen>
    );
  }

  if (pendingOrdersQuery.isError) {
    return (
      <AppScreen safeArea>
        <AppHeader
          title="Checkout Express"
          subtitle="Cashier payment workspace"
        />
        <ErrorState
          title="Unable to load pending payments"
          message="Please check your connection and try again."
          onRetry={handleRefresh}
          retryLabel="Retry"
        />
      </AppScreen>
    );
  }

  /* ---------------------------------------------------------
   * RENDER
   * --------------------------------------------------------- */

  return (
    <AppScreen
      safeArea
      padding={spacing.base}
      contentStyle={styles.screenContent}
      scrollViewProps={{
        refreshControl: (
          <RefreshControl
            refreshing={pendingOrdersQuery.isRefetching}
            onRefresh={handleRefresh}
            tintColor={colors.brand}
            colors={[colors.brand]}
          />
        ),
      }}
    >
      <AppHeader
        title="Checkout Express"
        subtitle="Review orders and process customer payments"
        eyebrow="Cashier POS"
        rightActions={
          <View style={styles.headerActions}>
            <NotificationBell
              count={unreadCount}
              onPress={handleNotificationPress}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Refresh pending payments"
              onPress={handleRefresh}
              style={styles.iconButton}
            >
              <RefreshCw
                size={18}
                color={pendingOrdersQuery.isRefetching ? colors.brand : colors.textSecondary}
              />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open cashier settings"
              onPress={handleOpenSettings}
              style={styles.avatar}
            >
              <Text style={styles.avatarText}>CA</Text>
            </Pressable>
          </View>
        }
      />

      <View style={styles.toolbar}>
        <View style={styles.searchContainer}>
          <AppInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search orders or tables..."
            leftElement={<Search size={17} color={colors.textMuted} />}
            containerStyle={styles.searchInput}
          />
        </View>

        <View style={styles.toolbarButtons}>
          <AppButton
            label="Merge bill"
            variant="secondary"
            size="sm"
            leftIcon={<WalletCards size={16} color={colors.text} />}
            onPress={handleMergeBill}
          />
          <AppButton
            label="Split bill"
            variant="secondary"
            size="sm"
            leftIcon={<Split size={16} color={colors.text} />}
            onPress={handleSplitBill}
          />
        </View>
      </View>

      <View
        style={[
          styles.workspace,
          isWideScreen && styles.workspaceWide,
        ]}
      >
        {/* =================================================
         * COLUMN 1 — ORDER DETAILS
         * ================================================= */}

        <Panel style={[styles.orderPanel, isWideScreen && styles.wideOrderPanel]}>
          <View style={styles.panelHeader}>
            <View style={styles.flexOne}>
              <Text style={styles.panelEyebrow}>CURRENT ORDER</Text>
              <Text style={styles.orderTableName} numberOfLines={1}>
                {selectedOrder ? getTableLabel(selectedOrder) : 'No order selected'}
              </Text>
              {selectedOrder ? (
                <Text style={styles.mutedText} numberOfLines={1}>
                  Order #{getOrderLabel(selectedOrder)} · Awaiting payment
                </Text>
              ) : null}
            </View>
            <View style={styles.servingBadge}>
              <Text style={styles.servingBadgeText}>PENDING</Text>
            </View>
          </View>

          <View style={styles.itemHeader}>
            <Text style={[styles.itemHeaderText, styles.flexOne]}>ITEM</Text>
            <Text style={[styles.itemHeaderText, styles.quantityColumn]}>QTY</Text>
            <Text style={[styles.itemHeaderText, styles.amountColumn]}>PRICE</Text>
          </View>

          {!selectedOrder ? (
            <EmptyState
              title="No pending order"
              description="There are currently no orders waiting for payment."
            />
          ) : selectedOrder.items.length === 0 ? (
            <EmptyState
              title="Order has no items"
              description="This order does not contain any menu items."
            />
          ) : (
            <View style={styles.orderItems}>
              {selectedOrder.items.map((item) => (
                <View key={item.id} style={styles.orderItemRow}>
                  <View style={styles.flexOne}>
                    <Text style={styles.itemName} numberOfLines={2}>
                      {item.menuItem?.name ?? 'Menu item'}
                    </Text>
                    {item.note ? (
                      <Text style={styles.itemNote} numberOfLines={2}>
                        {item.note}
                      </Text>
                    ) : null}
                  </View>
                  <Text style={styles.quantityText}>{item.quantity}</Text>
                  <Text style={styles.itemPrice}>
                    {formatCurrency(item.unitPrice * item.quantity)}
                  </Text>
                </View>
              ))}
            </View>
          )}

          <View style={styles.orderSummary}>
            <PriceRow label="Subtotal" value={formatCurrency(subtotal)} />
            {orderDiscount > 0 ? (
              <PriceRow
                label="Order discount"
                value={`-${formatCurrency(orderDiscount)}`}
                valueColor={colors.success}
              />
            ) : null}
            {taxAndFees > 0 ? (
              <PriceRow
                label="VAT / fees included"
                value={formatCurrency(taxAndFees)}
              />
            ) : null}

            <View style={styles.discountInputRow}>
              <View style={styles.discountInput}>
                <AppInput
                  value={discountCode}
                  onChangeText={setDiscountCode}
                  placeholder="Discount code..."
                  autoCapitalize="characters"
                  returnKeyType="done"
                  onSubmitEditing={handleApplyDiscount}
                />
              </View>
              <AppButton
                label="Apply"
                size="sm"
                variant="secondary"
                onPress={handleApplyDiscount}
                disabled={!discountCode.trim()}
              />
            </View>

            {appliedDiscountCode ? (
              <View style={styles.appliedCode}>
                <CheckCircle2 size={15} color={colors.success} />
                <Text style={styles.appliedCodeText}>
                  {appliedDiscountCode} will be validated at payment
                </Text>
                <Pressable
                  onPress={() => {
                    setAppliedDiscountCode('');
                    setDiscountCode('');
                  }}
                  hitSlop={8}
                >
                  <X size={15} color={colors.textSecondary} />
                </Pressable>
              </View>
            ) : null}

            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total</Text>
              <Text style={styles.totalValue}>{formatCurrency(total)}</Text>
            </View>
          </View>
        </Panel>

        {/* =================================================
         * COLUMN 2 — PAYMENT
         * ================================================= */}

        <View style={[styles.paymentColumn, isWideScreen && styles.widePaymentColumn]}>
          <Panel>
            <View style={styles.amountHeader}>
              <View style={styles.flexOne}>
                <Text style={styles.mutedText}>Amount received</Text>
                <Text style={styles.receivedAmount}>
                  {formatCurrency(selectedCashAmount)}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Reset received amount"
                onPress={() => setSelectedCashId('exact')}
                style={styles.resetButton}
              >
                <X size={17} color={colors.textSecondary} />
              </Pressable>
            </View>

            <View style={styles.quickCashGrid}>
              {cashOptions.map((option) => {
                const active = selectedCashId === option.id;

                return (
                  <Pressable
                    key={option.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => setSelectedCashId(option.id)}
                    style={[
                      styles.quickCashOption,
                      active && styles.quickCashOptionActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.quickCashText,
                        active && styles.quickCashTextActive,
                      ]}
                    >
                      {option.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={styles.helperText}>
              Cash received/change is a display aid; the current payment API does not accept an amount-received field.
            </Text>
          </Panel>

          <View style={styles.paymentMethodsGrid}>
            {PAYMENT_METHODS.map(({ id, label, viLabel, Icon }) => {
              const active = selectedPayment === id;

              return (
                <Pressable
                  key={id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => setSelectedPayment(id)}
                  style={[
                    styles.paymentMethod,
                    active && styles.paymentMethodActive,
                  ]}
                >
                  {active ? <View style={styles.selectedDot} /> : null}
                  <View
                    style={[
                      styles.paymentIconWrap,
                      active && styles.paymentIconWrapActive,
                    ]}
                  >
                    <Icon size={25} color={colors.brand} strokeWidth={1.8} />
                  </View>
                  <Text
                    style={[
                      styles.paymentMethodLabel,
                      active && styles.paymentMethodLabelActive,
                    ]}
                  >
                    {label}
                  </Text>
                  <Text style={styles.paymentMethodSubLabel}>{viLabel}</Text>
                  {active ? (
                    <Text style={styles.selectedLabel}>Selected</Text>
                  ) : null}
                </Pressable>
              );
            })}
          </View>

          <Panel style={styles.paymentSummaryPanel}>
            <View style={styles.paymentSummaryContent}>
              <View style={styles.flexOne}>
                <Text style={styles.paymentSummaryLabel}>Total amount due</Text>
                <Text style={styles.paymentSummaryTotal}>
                  {formatCurrency(total)}
                </Text>
              </View>
              <AppButton
                label="Pay"
                onPress={handlePayment}
                loading={paymentMutation.isPending}
                disabled={!selectedOrder || paymentMutation.isPending}
                size="lg"
                leftIcon={<CheckCircle2 size={17} color={colors.white} />}
              />
            </View>

            {selectedPayment === 'cash' && selectedCashAmount > total ? (
              <View style={styles.changeRow}>
                <Text style={styles.changeLabel}>Estimated change</Text>
                <Text style={styles.changeValue}>
                  {formatCurrency(selectedCashAmount - total)}
                </Text>
              </View>
            ) : null}
          </Panel>
        </View>

        {/* =================================================
         * COLUMN 3 — PENDING + TRANSACTIONS
         * ================================================= */}

        <View style={[styles.sideColumn, isWideScreen && styles.wideSideColumn]}>
          <Panel style={styles.pendingPanel}>
            <SectionTitle
              title="Pending Payment"
              trailing={
                <View style={styles.countBadge}>
                  <Text style={styles.countBadgeText}>{pendingOrders.length}</Text>
                </View>
              }
            />

            {filteredOrders.length === 0 ? (
              <EmptyState
                title={searchQuery ? 'No matching orders' : 'Nothing pending'}
                description={
                  searchQuery
                    ? 'Try another order code or table name.'
                    : 'All current orders have been paid.'
                }
              />
            ) : (
              <View style={styles.pendingList}>
                {filteredOrders.map((order) => {
                  const active = selectedOrder?.id === order.id;

                  return (
                    <Pressable
                      key={order.id}
                      onPress={() => setSelectedOrderId(order.id)}
                      style={[
                        styles.pendingOrder,
                        active && styles.pendingOrderActive,
                      ]}
                    >
                      <View style={styles.flexOne}>
                        <Text style={styles.pendingTable} numberOfLines={1}>
                          {getTableLabel(order)}
                        </Text>
                        <View style={styles.elapsedRow}>
                          <Clock3 size={11} color={colors.textMuted} />
                          <Text style={styles.elapsedText}>
                            {getElapsedLabel(order.createdAt)}
                          </Text>
                        </View>
                      </View>
                      <Text style={styles.pendingAmount}>
                        {formatShortCurrency(order.totalAmount)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </Panel>

          <Panel style={styles.transactionsPanel}>
            <SectionTitle
              title="Transaction History"
              trailing={
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Open transaction history"
                  onPress={handleOpenHistory}
                  hitSlop={8}
                >
                  <MoreHorizontal size={20} color={colors.textSecondary} />
                </Pressable>
              }
            />
            <EmptyState
              icon={<History size={26} color={colors.brand} />}
              title="View completed payments"
              description="Open History & Refunds to review completed transactions."
              actionLabel="View history"
              onAction={handleOpenHistory}
              containerStyle={styles.transactionEmpty}
            />
          </Panel>
        </View>
      </View>

      {/* =================================================
       * NOTIFICATIONS
       * ================================================= */}

      <AppModal
        visible={notificationsVisible}
        onClose={() => setNotificationsVisible(false)}
        title="Notifications"
        subtitle={`${unreadCount} unread notification(s)`}
        footer={
          <AppButton
            label="Mark all as read"
            variant="outline"
            size="sm"
            onPress={markAllAsRead}
            disabled={unreadCount === 0}
          />
        }
      >
        {notifications.length === 0 ? (
          <EmptyState
            title="No notifications"
            description="You are all caught up."
          />
        ) : (
          notifications.map((notification) => (
            <Pressable
              key={notification.id}
              onPress={() => markAsRead(notification.id)}
              style={[
                styles.notificationItem,
                !notification.isRead && styles.notificationUnread,
              ]}
            >
              <View style={styles.notificationIcon}>
                <Bell size={17} color={colors.brand} />
              </View>
              <View style={styles.flexOne}>
                <Text style={styles.notificationTitle}>
                  {notification.title}
                </Text>
                <Text style={styles.notificationMessage}>
                  {notification.message}
                </Text>
                <Text style={styles.notificationTime}>
                  {new Date(notification.timestamp).toLocaleString()}
                </Text>
              </View>
              {!notification.isRead ? <View style={styles.unreadDot} /> : null}
            </Pressable>
          ))
        )}
      </AppModal>
    </AppScreen>
  );
}

/* =========================================================
 * STYLES
 * ========================================================= */

const styles = StyleSheet.create({
  screenContent: {
    gap: spacing.md,
  },

  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },

  iconButton: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.base,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderWarm,
  },

  avatar: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.ink,
  },

  avatarText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '800',
  },

  toolbar: {
    gap: spacing.sm,
  },

  searchContainer: {
    width: '100%',
  },

  searchInput: {
    flex: 1,
  },

  toolbarButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },

  workspace: {
    gap: spacing.md,
  },

  workspaceWide: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    flexWrap: 'wrap',
  },

  panel: {
    backgroundColor: colors.surface,
    borderRadius: radius['2xl'],
    borderWidth: 1,
    borderColor: colors.borderWarm,
    padding: spacing.base,
    gap: spacing.md,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 1,
  },

  orderPanel: {
    gap: 0,
  },

  wideOrderPanel: {
    width: '34%',
    minWidth: 320,
  },

  panelHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingBottom: spacing.base,
  },

  flexOne: {
    flex: 1,
    minWidth: 0,
  },

  panelEyebrow: {
    color: colors.textMuted,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
  },

  orderTableName: {
    color: colors.foreground,
    fontSize: 19,
    fontWeight: '800',
    marginTop: 4,
  },

  mutedText: {
    color: colors.textSecondary,
    fontSize: 11,
    marginTop: 5,
  },

  servingBadge: {
    borderRadius: radius.full,
    backgroundColor: colors.warningSoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },

  servingBadgeText: {
    color: colors.warningDark,
    fontSize: 9,
    fontWeight: '800',
  },

  itemHeader: {
    minHeight: 35,
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.surfaceMuted,
  },

  itemHeaderText: {
    color: colors.textMuted,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
  },

  quantityColumn: {
    width: 42,
    textAlign: 'center',
  },

  amountColumn: {
    width: 104,
    textAlign: 'right',
  },

  orderItems: {
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceMuted,
  },

  orderItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceMuted,
  },

  itemName: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '700',
  },

  itemNote: {
    color: colors.textMuted,
    fontSize: 10,
    marginTop: 4,
  },

  quantityText: {
    width: 42,
    textAlign: 'center',
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },

  itemPrice: {
    width: 104,
    textAlign: 'right',
    color: colors.text,
    fontSize: 11,
    fontWeight: '700',
  },

  orderSummary: {
    paddingTop: spacing.md,
    gap: spacing.md,
  },

  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },

  priceLabel: {
    color: colors.textSecondary,
    fontSize: 12,
  },

  priceValue: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '700',
  },

  discountInputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
  },

  discountInput: {
    flex: 1,
  },

  appliedCode: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    padding: 10,
    borderRadius: radius.md,
    backgroundColor: colors.successSoft,
  },

  appliedCodeText: {
    flex: 1,
    color: colors.successDark,
    fontSize: 10,
    fontWeight: '600',
  },

  totalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: colors.surfaceMuted,
    paddingTop: spacing.md,
  },

  totalLabel: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '800',
  },

  totalValue: {
    color: colors.brand,
    fontSize: 21,
    fontWeight: '900',
  },

  paymentColumn: {
    gap: spacing.md,
  },

  widePaymentColumn: {
    width: '36%',
    minWidth: 320,
  },

  amountHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },

  receivedAmount: {
    color: colors.foreground,
    fontSize: 25,
    fontWeight: '900',
    marginTop: 5,
  },

  resetButton: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    backgroundColor: colors.surfaceMuted,
  },

  quickCashGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.md,
  },

  quickCashOption: {
    flex: 1,
    minWidth: 64,
    minHeight: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 5,
  },

  quickCashOptionActive: {
    borderColor: colors.brand,
    backgroundColor: colors.brandSoft,
  },

  quickCashText: {
    color: colors.textSecondary,
    fontSize: 10,
    fontWeight: '800',
  },

  quickCashTextActive: {
    color: colors.brand,
  },

  helperText: {
    color: colors.textMuted,
    fontSize: 10,
    lineHeight: 15,
    marginTop: spacing.sm,
  },

  paymentMethodsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },

  paymentMethod: {
    width: '48%',
    minHeight: 138,
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
    borderRadius: radius['2xl'],
    borderWidth: 1,
    borderColor: colors.borderWarm,
    backgroundColor: colors.surface,
    position: 'relative',
  },

  paymentMethodActive: {
    borderColor: colors.brand,
    backgroundColor: '#FFFAF7',
  },

  selectedDot: {
    position: 'absolute',
    top: 13,
    right: 13,
    width: 9,
    height: 9,
    borderRadius: radius.full,
    backgroundColor: colors.brand,
  },

  paymentIconWrap: {
    width: 48,
    height: 48,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceSecondary,
  },

  paymentIconWrapActive: {
    backgroundColor: colors.brandSoft,
  },

  paymentMethodLabel: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '800',
    marginTop: spacing.sm,
    textAlign: 'center',
  },

  paymentMethodLabelActive: {
    color: colors.brand,
  },

  paymentMethodSubLabel: {
    color: colors.textMuted,
    fontSize: 9,
    marginTop: 3,
    textAlign: 'center',
  },

  selectedLabel: {
    color: colors.brand,
    fontSize: 9,
    fontWeight: '700',
    marginTop: 4,
  },

  paymentSummaryPanel: {
    backgroundColor: colors.brandSoft,
    borderColor: '#F4D9CE',
  },

  paymentSummaryContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },

  paymentSummaryLabel: {
    color: colors.brandDark,
    fontSize: 10,
  },

  paymentSummaryTotal: {
    color: colors.brand,
    fontSize: 20,
    fontWeight: '900',
    marginTop: 4,
  },

  changeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#EFD0C3',
    paddingTop: spacing.sm,
  },

  changeLabel: {
    color: colors.brandDark,
    fontSize: 11,
  },

  changeValue: {
    color: colors.brand,
    fontSize: 13,
    fontWeight: '900',
  },

  sideColumn: {
    gap: spacing.md,
  },

  wideSideColumn: {
    flex: 1,
    minWidth: 260,
  },

  pendingPanel: {
    gap: spacing.sm,
  },

  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },

  sectionTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '800',
  },

  countBadge: {
    minWidth: 22,
    height: 22,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    backgroundColor: colors.dangerSoft,
  },

  countBadgeText: {
    color: colors.danger,
    fontSize: 10,
    fontWeight: '900',
  },

  pendingList: {
    gap: 2,
  },

  pendingOrder: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: radius.md,
  },

  pendingOrderActive: {
    backgroundColor: colors.brandSoft,
  },

  pendingTable: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '800',
  },

  elapsedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 5,
  },

  elapsedText: {
    color: colors.textMuted,
    fontSize: 10,
  },

  pendingAmount: {
    color: colors.brand,
    fontSize: 12,
    fontWeight: '900',
  },

  transactionsPanel: {
    flex: 1,
    minHeight: 220,
  },

  transactionEmpty: {
    minHeight: 160,
    paddingHorizontal: 4,
  },

  notificationItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceMuted,
  },

  notificationUnread: {
    backgroundColor: '#FFFAF7',
  },

  notificationIcon: {
    width: 34,
    height: 34,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.brandSoft,
  },

  notificationTitle: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '800',
  },

  notificationMessage: {
    color: colors.textSecondary,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 3,
  },

  notificationTime: {
    color: colors.textMuted,
    fontSize: 9,
    marginTop: 5,
  },

  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: radius.full,
    backgroundColor: colors.brand,
    marginTop: 5,
  },
});
