import RoleNavigator from '@/navigation/RoleNavigator'
import { ClientLocaleProvider } from '@/contexts/ClientLocaleContext'

export default function WaiterNavigator() {
  return (
    <ClientLocaleProvider>
      <RoleNavigator role="WAITER" />
    </ClientLocaleProvider>
  )
}
