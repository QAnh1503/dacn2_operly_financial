
import { createNativeStackNavigator } from '@react-navigation/native-stack'

import RoleHomeScreen from '@/screens/RoleHomeScreen'

// Cashier
import DashboardScreen from '@/screens/cashier/DashboardScreen'
import EndOfDayReportScreen from '@/screens/cashier/EndOfDayReportScreen'
import PendingTableCheckoutScreen from '@/screens/cashier/PendingTableCheckoutScreen'
import TableStatusScreen from '@/screens/cashier/TableStatusScreen'
import RevenueAuditLogScreen from '@/screens/cashier/RevenueAuditLogScreen'
import WaiterFloorScreen from '@/screens/waiter/WaiterFloorScreen'

// Customer
import ReservationDetailScreen from '@/screens/client/ReservationDetailScreen'
import ReservationPaymentScreen from '@/screens/client/ReservationPaymentScreen'
import HomeScreen from '@/screens/client/HomeScreen'
import MenuScreen from '@/screens/client/MenuScreen'
import MyReservationsScreen from '@/screens/client/MyReservationsScreen'
import OrderStatusScreen from '@/screens/client/OrderStatusScreen'
import ReservationScreen from '@/screens/client/ReservationScreen'
import CustomerProfileScreen from '@/screens/client/CustomerProfileScreen'
import DepositScreen from '@/screens/client/DepositScreen'

// Chef / Kitchen
import AIAnalyticsScreen from '@/screens/kitchen/AIAnalyticsScreen'
import KitchenDashboardScreen from '@/screens/kitchen/DashboardScreen'
import InventoryScreen from '@/screens/kitchen/InventoryScreen'
import KitchenQueueScreen from '@/screens/kitchen/KitchenQueueScreen'
import ChefMenuManagementScreen from '@/screens/kitchen/MenuManagementScreen'

// Constants
import { ROUTES } from '@/constants/routes'
import type { UserRole } from '@/constants/roles'

interface Props {
  role: UserRole
}

const Stack = createNativeStackNavigator()

export default function RoleNavigator({ role }: Props) {
  return (
    <Stack.Navigator
      initialRouteName="Home"
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        gestureEnabled: true,
      }}
    >
      {/* =====================================================
          ROLE HOME
      ===================================================== */}

      <Stack.Screen name="Home">
        {(props) => {
          switch (role) {
            case 'CASHIER':
              return <DashboardScreen />

            case 'CHEF':
              return <KitchenDashboardScreen />

            case 'CUSTOMER':
              return <HomeScreen />

            case 'WAITER':
              return <WaiterFloorScreen />

            default:
              return <RoleHomeScreen {...props} role={role} />
          }
        }}
      </Stack.Screen>

      {/* =====================================================
          CASHIER NAVIGATION
      ===================================================== */}

      {role === 'CASHIER' && (
        <Stack.Group>
          <Stack.Screen
            name={ROUTES.CASHIER.BILL}
            component={PendingTableCheckoutScreen}
          />

          <Stack.Screen
            name={ROUTES.CASHIER.TABLE_STATUS}
            component={TableStatusScreen}
          />

          <Stack.Screen
            name={ROUTES.CASHIER.REVENUE_AUDIT}
            component={RevenueAuditLogScreen}
          />

          <Stack.Screen
            name={ROUTES.CASHIER.END_OF_DAY}
            component={EndOfDayReportScreen}
          />
        </Stack.Group>
      )}

      {/* =====================================================
          CUSTOMER NAVIGATION
      ===================================================== */}

      {role === 'CUSTOMER' && (
        <Stack.Group>
          <Stack.Screen
            name={ROUTES.RESERVATION}
            component={ReservationScreen}
          />

          <Stack.Screen
            name="Deposit"
            component={DepositScreen}
          />

          <Stack.Screen
            name={ROUTES.CLIENT.MENU}
            component={MenuScreen}
          />

          <Stack.Screen
            name="MyReservations"
            component={MyReservationsScreen}
          />

          <Stack.Screen
            name="CustomerProfile"
            component={CustomerProfileScreen}
          />

          <Stack.Screen
            name="ReservationDetail"
            component={ReservationDetailScreen}
          />

          <Stack.Screen
            name="ReservationPayment"
            component={ReservationPaymentScreen}
          />

          <Stack.Screen
            name={ROUTES.CLIENT.ORDER_STATUS}
            component={OrderStatusScreen}
          />
        </Stack.Group>
      )}

      {/* =====================================================
          CHEF / KITCHEN NAVIGATION
      ===================================================== */}

      {role === 'CHEF' && (
        <Stack.Group>
          <Stack.Screen
            name="ChefAIAnalytics"
            component={AIAnalyticsScreen}
          />

          <Stack.Screen
            name="KitchenInventory"
            component={InventoryScreen}
          />

          <Stack.Screen
            name="KitchenQueue"
            component={KitchenQueueScreen}
          />

          <Stack.Screen
            name="ChefMenuManagement"
            component={ChefMenuManagementScreen}
          />
        </Stack.Group>
      )}
    </Stack.Navigator>
  )
}
