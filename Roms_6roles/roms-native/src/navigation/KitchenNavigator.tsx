
import { createNativeStackNavigator } from '@react-navigation/native-stack'

import DashboardScreen from '@/screens/kitchen/DashboardScreen'
import KitchenQueueScreen from '@/screens/kitchen/KitchenQueueScreen'
import MenuInventoryScreen from '@/screens/kitchen/MenuInventoryScreen'

export type KitchenStackParamList = {
  KitchenDashboard: undefined
  KitchenQueue: undefined
  KitchenMenuInventory: undefined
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
        name="KitchenMenuInventory"
        component={MenuInventoryScreen}
      />
    </Stack.Navigator>
  )
}
