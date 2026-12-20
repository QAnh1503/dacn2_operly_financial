
import { createNativeStackNavigator } from '@react-navigation/native-stack'

import { ROUTES } from '@/constants/routes'

// Manager screens
import OverviewScreen from '@/screens/manager/OverviewScreen'
import FloorMapScreen from '@/screens/manager/FloorMapScreen'
import MenuManagementScreen from '@/screens/manager/MenuManagementScreen'
import OrdersScreen from '@/screens/manager/OrdersScreen'

import PeopleScreen from '@/screens/manager/PeopleScreen'
import EmployeesScreen from '@/screens/manager/EmployeesScreen'
import AttendanceScreen from '@/screens/manager/AttendanceScreen'
import LeaveRequestScreen from '@/screens/manager/LeaveRequestScreen'
import ScheduleScreen from '@/screens/manager/ScheduleScreen'

import InventoryScreen from '@/screens/manager/InventoryScreen'
import SuppliersScreen from '@/screens/manager/SuppliersScreen'

import PromotionsScreen from '@/screens/manager/PromotionsScreen'
import AnalyticsScreen from '@/screens/manager/AnalyticsScreen'
import AuditLogsScreen from '@/screens/manager/AuditLogsScreen'

const Stack = createNativeStackNavigator()

export default function ManagerNavigator() {
  return (
    <Stack.Navigator
      initialRouteName={ROUTES.MANAGER.OVERVIEW}
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        contentStyle: {
          backgroundColor: '#f7f5f2',
        },
      }}
    >
      {/* MAIN DASHBOARD */}
      <Stack.Screen
        name={ROUTES.MANAGER.OVERVIEW}
        component={OverviewScreen}
      />

      {/* RESTAURANT OPERATIONS */}
      <Stack.Screen
        name={ROUTES.MANAGER.FLOOR_MAP}
        component={FloorMapScreen}
      />

      <Stack.Screen
        name={ROUTES.MANAGER.MENU}
        component={MenuManagementScreen}
      />

      <Stack.Screen
        name={ROUTES.MANAGER.ORDERS}
        component={OrdersScreen}
      />

      {/* HUMAN RESOURCES */}
      <Stack.Screen
        name={ROUTES.MANAGER.HR}
        component={PeopleScreen}
      />

      <Stack.Screen
        name={ROUTES.MANAGER.EMPLOYEE_RECORDS}
        component={EmployeesScreen}
      />

      <Stack.Screen
        name={ROUTES.MANAGER.ATTENDANCE}
        component={AttendanceScreen}
      />

      <Stack.Screen
        name={ROUTES.MANAGER.LEAVE_REQUESTS}
        component={LeaveRequestScreen}
      />

      <Stack.Screen
        name={ROUTES.MANAGER.SCHEDULING}
        component={ScheduleScreen}
      />

      {/* INVENTORY */}
      <Stack.Screen
        name={ROUTES.MANAGER.INVENTORY}
        component={InventoryScreen}
      />

      <Stack.Screen
        name={ROUTES.MANAGER.SUPPLIERS}
        component={SuppliersScreen}
      />

      {/* BUSINESS */}
      <Stack.Screen
        name={ROUTES.MANAGER.PROMOTIONS}
        component={PromotionsScreen}
      />

      {/* ANALYTICS */}
      <Stack.Screen
        name={ROUTES.MANAGER.ANALYTICS}
        component={AnalyticsScreen}
      />

      {/* ADMINISTRATION */}
      <Stack.Screen
        name={ROUTES.MANAGER.AUDIT_LOGS}
        component={AuditLogsScreen}
      />
    </Stack.Navigator>
  )
}
