import { createNativeStackNavigator } from '@react-navigation/native-stack'
import AdminWorkspaceScreen from '@/screens/admin/AdminWorkspaceScreen'

const Stack = createNativeStackNavigator()

export default function AdminNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, animation: 'fade', contentStyle: { backgroundColor: '#F7F3E7' } }}>
      <Stack.Screen name="AdminWorkspace" component={AdminWorkspaceScreen} />
    </Stack.Navigator>
  )
}
