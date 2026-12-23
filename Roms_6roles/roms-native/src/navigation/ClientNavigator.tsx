
import { createNativeStackNavigator } from '@react-navigation/native-stack'

import HomeScreen from '@/screens/client/HomeScreen'
import AboutUsScreen from '@/screens/client/AboutUsScreen'
import CartScreen from '@/screens/client/CartScreen'
import CustomerProfileScreen from '@/screens/client/CustomerProfileScreen'
import DepositScreen from '@/screens/client/DepositScreen'
import DishDetailScreen from '@/screens/client/DishDetailScreen'
import MenuScreen from '@/screens/client/MenuScreen'
import MyReservationsScreen from '@/screens/client/MyReservationsScreen'
import ReservationScreen from '@/screens/client/ReservationScreen'
import ReservationDetailScreen from '@/screens/client/ReservationDetailScreen'
import ReservationPaymentScreen from '@/screens/client/ReservationPaymentScreen'
import OrderStatusScreen from '@/screens/client/OrderStatusScreen'

import ClientNavbar from '@/components/client/ClientNavbar'
import { ROUTES } from '@/constants/routes'
import { ClientLocaleProvider } from '@/contexts/ClientLocaleContext'

const Stack = createNativeStackNavigator()

export default function ClientNavigator() {
  return (
    <ClientLocaleProvider>
      <Stack.Navigator
        initialRouteName="Home"
        screenOptions={{
          headerShown: true,
          header: (props) => (
            <ClientNavbar navigation={props.navigation} />
          ),
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen
          name="Home"
          component={HomeScreen}
        />

        <Stack.Screen
          name="About"
          component={AboutUsScreen}
        />

        <Stack.Screen
          name={ROUTES.CLIENT.MENU}
          component={MenuScreen}
        />

        <Stack.Screen
          name="DishDetail"
          component={DishDetailScreen}
        />

        <Stack.Screen
          name={ROUTES.CLIENT.CART}
          component={CartScreen}
        />

        <Stack.Screen
          name={ROUTES.RESERVATION}
          component={ReservationScreen}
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
          name="Deposit"
          component={DepositScreen}
        />

        <Stack.Screen
          name="ReservationPayment"
          component={ReservationPaymentScreen}
        />

        <Stack.Screen
          name={ROUTES.CLIENT.ORDER_STATUS}
          component={OrderStatusScreen}
        />
      </Stack.Navigator>
    </ClientLocaleProvider>
  )
}
