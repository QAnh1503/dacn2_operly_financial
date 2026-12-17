import { createNativeStackNavigator } from '@react-navigation/native-stack'
import FrontendManagerScreen from '@/screens/manager/FrontendManagerScreen'

const Stack = createNativeStackNavigator()

export default function ManagerNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, animation: 'fade', contentStyle: { backgroundColor: '#FFFFFF' } }}>
      <Stack.Screen name="ManagerWorkspace" component={FrontendManagerScreen} />
    </Stack.Navigator>
  )
}
