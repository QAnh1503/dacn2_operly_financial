import {
  ActivityIndicator,
  StyleSheet,
  View,
} from 'react-native'
import { useAuthStore } from '@/stores/authStore'
import { UserRole } from '@/constants/roles'
import AuthNavigator from '@/navigation/AuthNavigator'
import AdminNavigator from '@/navigation/AdminNavigator'
import ManagerNavigator from '@/navigation/ManagerNavigator'
import CashierNavigator from '@/navigation/CashierNavigator'
import KitchenNavigator from '@/navigation/KitchenNavigator'
import WaiterNavigator from '@/navigation/WaiterNavigator'
import ClientNavigator from '@/navigation/ClientNavigator'

export default function RootNavigator() {
  const hasHydrated = useAuthStore((state) => state.hasHydrated)
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const user = useAuthStore((state) => state.user)

  // Chờ AsyncStorage khôi phục phiên đăng nhập trước khi điều hướng.
  if (!hasHydrated) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#f97316" />
      </View>
    )
  }

  if (!isAuthenticated || !user) {
    return <AuthNavigator />
  }

  if (user.role === UserRole.ADMIN) {
    return <AdminNavigator />
  }

  if (user.role === UserRole.MANAGER) {
    return <ManagerNavigator />
  }

  switch (user.role) {
    case UserRole.CASHIER:
      return <CashierNavigator />

    case UserRole.CHEF:
      return <KitchenNavigator />

    case UserRole.WAITER:
      return <WaiterNavigator />

    case UserRole.CUSTOMER:
      return <ClientNavigator />

    default:
      return <AuthNavigator />
  }
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
  },
})
