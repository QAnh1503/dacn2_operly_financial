
import RoleNavigator from '@/navigation/RoleNavigator'
import { CashierLocaleProvider } from '@/contexts/CashierLocaleContext'

export default function CashierNavigator() {
  return (
    <CashierLocaleProvider>
      <RoleNavigator role="CASHIER" />
    </CashierLocaleProvider>
  )
}
