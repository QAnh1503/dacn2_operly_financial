
import { createNativeStackNavigator } from '@react-navigation/native-stack'

import DashboardScreen from '@/screens/kitchen/DashboardScreen'
import KitchenQueueScreen from '@/screens/kitchen/KitchenQueueScreen'
import MenuManagementScreen from '@/screens/kitchen/MenuManagementScreen'
import InventoryScreen from '@/screens/kitchen/InventoryScreen'
import AIAnalyticsScreen from '@/screens/kitchen/AIAnalyticsScreen'

export type KitchenStackParamList = {
  KitchenDashboard: undefined
  KitchenQueue: undefined
  ChefMenuManagement: undefined
  KitchenInventory: undefined
  ChefAIAnalytics: undefined
}

const Stack = createNativeStackNavigator<KitchenStackParamList>()

export default function KitchenNavigator() {
  return (
    <Stack.Navigator
      initialRouteName="KitchenDashboard"
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        contentStyle: {
          backgroundColor: '#F8FAFC',
        },
      }}
    >
      <Stack.Screen
        name="KitchenDashboard"
        component={DashboardScreen}
      />

      <Stack.Screen
        name="KitchenQueue"
        component={KitchenQueueScreen}
      />

      <Stack.Screen
        name="ChefMenuManagement"
        component={MenuManagementScreen}
      />

      <Stack.Screen
        name="KitchenInventory"
        component={InventoryScreen}
      />

      <Stack.Screen
        name="ChefAIAnalytics"
        component={AIAnalyticsScreen}
      />
    </Stack.Navigator>
  )
}
