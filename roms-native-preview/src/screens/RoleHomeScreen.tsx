
// import React from 'react'
// import {
//   Pressable,
//   StyleSheet,
//   Text,
//   View,
// } from 'react-native'
// import { SafeAreaView } from 'react-native-safe-area-context'
// import {
//   ClipboardList,
//   LogOut,
//   FileBarChart,
//   ChevronRight,
// } from 'lucide-react-native'

// import { useAuth } from '@/hooks/useAuth'
// import { ROLE_LABELS, type UserRole } from '@/constants/roles'
// import { ROUTES } from '@/constants/routes'

// interface Props {
//   role: UserRole
//   navigation: {
//     navigate: (routeName: string) => void
//   }
// }

// export default function RoleHomeScreen({
//   role,
//   navigation,
// }: Props) {
//   const { user, logout } = useAuth()

//   const displayName =
//     user?.fullName || user?.name || 'User'

//   const handleOpenEndOfDay = () => {
//     navigation.navigate(ROUTES.CASHIER.END_OF_DAY)
//   }

//   const handleLogout = async () => {
//     try {
//       await logout()
//     } catch (error) {
//       console.error('Logout failed:', error)
//     }
//   }

//   return (
//     <SafeAreaView style={styles.container}>
//       <View style={styles.content}>
//         {/* Brand */}
//         <View style={styles.brandContainer}>
//           <View style={styles.brandIcon}>
//             <Text style={styles.brandIconText}>R</Text>
//           </View>

//           <Text style={styles.brand}>ROMS</Text>
//           <Text style={styles.brandSubtitle}>
//             RESTAURANT OPERATION MANAGEMENT
//           </Text>
//         </View>

//         {/* Welcome */}
//         <View style={styles.welcomeContainer}>
//           <Text style={styles.welcomeLabel}>
//             WELCOME BACK
//           </Text>

//           <Text style={styles.title}>
//             {ROLE_LABELS[role]}
//           </Text>

//           <Text style={styles.description}>
//             Hello, {displayName}.
//           </Text>
//         </View>

//         {/* Workspace notice */}
//         <View style={styles.noticeCard}>
//           <View style={styles.noticeIcon}>
//             <ClipboardList size={21} color="#EA580C" />
//           </View>

//           <View style={styles.noticeContent}>
//             <Text style={styles.noticeTitle}>
//               Your workspace
//             </Text>

//             <Text style={styles.notice}>
//               This workspace is being migrated from the
//               original ROMS web application. Business
//               features will be added while preserving the
//               existing backend integration.
//             </Text>
//           </View>
//         </View>

//         {/* Cashier actions */}
//         {role === 'CASHIER' && (
//           <View style={styles.actionsContainer}>
//             <Text style={styles.sectionTitle}>
//               CASHIER WORKSPACE
//             </Text>

//             <Pressable
//               onPress={handleOpenEndOfDay}
//               style={({ pressed }) => [
//                 styles.actionCard,
//                 pressed && styles.actionCardPressed,
//               ]}
//             >
//               <View style={styles.actionIcon}>
//                 <FileBarChart
//                   size={23}
//                   color="#EA580C"
//                 />
//               </View>

//               <View style={styles.actionContent}>
//                 <Text style={styles.actionTitle}>
//                   End of Day Report
//                 </Text>

//                 <Text style={styles.actionDescription}>
//                   View transaction history and payment details
//                 </Text>
//               </View>

//               <ChevronRight
//                 size={21}
//                 color="#94A3B8"
//               />
//             </Pressable>
//           </View>
//         )}

//         {/* Logout */}
//         <Pressable
//           onPress={() => void handleLogout()}
//           style={({ pressed }) => [
//             styles.logoutButton,
//             pressed && styles.logoutButtonPressed,
//           ]}
//         >
//           <LogOut size={18} color="#DC2626" />

//           <Text style={styles.logoutText}>
//             Log out
//           </Text>
//         </Pressable>

//         {/* Footer */}
//         <Text style={styles.footer}>
//           ROMS · Restaurant Management System
//         </Text>
//       </View>
//     </SafeAreaView>
//   )
// }

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//     backgroundColor: '#F8FAFC',
//   },

//   content: {
//     flex: 1,
//     width: '100%',
//     maxWidth: 560,
//     alignSelf: 'center',
//     justifyContent: 'center',
//     paddingHorizontal: 24,
//     paddingVertical: 32,
//   },

//   /* Brand */

//   brandContainer: {
//     alignItems: 'center',
//     marginBottom: 38,
//   },

//   brandIcon: {
//     width: 58,
//     height: 58,
//     borderRadius: 18,
//     backgroundColor: '#FFF7ED',
//     borderWidth: 1,
//     borderColor: '#FED7AA',
//     alignItems: 'center',
//     justifyContent: 'center',
//     marginBottom: 12,
//   },

//   brandIconText: {
//     color: '#EA580C',
//     fontSize: 30,
//     fontWeight: '900',
//   },

//   brand: {
//     color: '#1E293B',
//     fontSize: 25,
//     fontWeight: '900',
//     letterSpacing: 3,
//   },

//   brandSubtitle: {
//     color: '#94A3B8',
//     fontSize: 9,
//     fontWeight: '800',
//     letterSpacing: 1.5,
//     marginTop: 5,
//     textAlign: 'center',
//   },

//   /* Welcome */

//   welcomeContainer: {
//     alignItems: 'center',
//     marginBottom: 26,
//   },

//   welcomeLabel: {
//     color: '#EA580C',
//     fontSize: 11,
//     fontWeight: '900',
//     letterSpacing: 2,
//     marginBottom: 10,
//   },

//   title: {
//     color: '#1E293B',
//     fontSize: 27,
//     fontWeight: '900',
//     textAlign: 'center',
//   },

//   description: {
//     color: '#64748B',
//     fontSize: 15,
//     fontWeight: '500',
//     marginTop: 10,
//   },

//   /* Notice */

//   noticeCard: {
//     flexDirection: 'row',
//     alignItems: 'flex-start',
//     padding: 17,
//     borderRadius: 17,
//     backgroundColor: '#FFFFFF',
//     borderWidth: 1,
//     borderColor: '#E2E8F0',
//     marginBottom: 28,
//   },

//   noticeIcon: {
//     width: 42,
//     height: 42,
//     borderRadius: 12,
//     backgroundColor: '#FFF7ED',
//     alignItems: 'center',
//     justifyContent: 'center',
//     marginRight: 13,
//   },

//   noticeContent: {
//     flex: 1,
//   },

//   noticeTitle: {
//     color: '#334155',
//     fontSize: 14,
//     fontWeight: '800',
//     marginBottom: 6,
//   },

//   notice: {
//     color: '#64748B',
//     fontSize: 12,
//     lineHeight: 19,
//     fontWeight: '500',
//   },

//   /* Cashier actions */

//   actionsContainer: {
//     marginBottom: 26,
//   },

//   sectionTitle: {
//     color: '#94A3B8',
//     fontSize: 11,
//     fontWeight: '900',
//     letterSpacing: 1.2,
//     marginBottom: 12,
//   },

//   actionCard: {
//     minHeight: 82,
//     flexDirection: 'row',
//     alignItems: 'center',
//     padding: 15,
//     borderRadius: 16,
//     backgroundColor: '#FFFFFF',
//     borderWidth: 1,
//     borderColor: '#FED7AA',
//   },

//   actionCardPressed: {
//     backgroundColor: '#FFF7ED',
//     opacity: 0.85,
//   },

//   actionIcon: {
//     width: 46,
//     height: 46,
//     borderRadius: 13,
//     backgroundColor: '#FFF7ED',
//     alignItems: 'center',
//     justifyContent: 'center',
//     marginRight: 13,
//   },

//   actionContent: {
//     flex: 1,
//   },

//   actionTitle: {
//     color: '#1E293B',
//     fontSize: 14,
//     fontWeight: '900',
//   },

//   actionDescription: {
//     color: '#94A3B8',
//     fontSize: 11,
//     lineHeight: 17,
//     marginTop: 5,
//   },

//   /* Logout */

//   logoutButton: {
//     minHeight: 48,
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     gap: 9,
//     borderRadius: 13,
//     borderWidth: 1,
//     borderColor: '#FECACA',
//     backgroundColor: '#FEF2F2',
//     paddingHorizontal: 24,
//   },

//   logoutButtonPressed: {
//     backgroundColor: '#FEE2E2',
//     opacity: 0.8,
//   },

//   logoutText: {
//     color: '#DC2626',
//     fontSize: 14,
//     fontWeight: '800',
//   },

//   /* Footer */

//   footer: {
//     color: '#CBD5E1',
//     fontSize: 10,
//     fontWeight: '600',
//     textAlign: 'center',
//     marginTop: 28,
//   },
// })
import React from 'react'
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import {
  ClipboardList,
  LogOut,
  FileBarChart,
  ChevronRight,
  ShieldCheck,
  ArrowUpRight,
} from 'lucide-react-native'

import { useAuth } from '@/hooks/useAuth'
import { ROLE_LABELS, type UserRole } from '@/constants/roles'
import { ROUTES } from '@/constants/routes'

interface Props {
  role: UserRole
  navigation: {
    navigate: (routeName: string) => void
  }
}

export default function RoleHomeScreen({
  role,
  navigation,
}: Props) {
  const { user, logout } = useAuth()
  const { width } = useWindowDimensions()

  const isWideScreen = width >= 768
  const displayName =
    user?.fullName || user?.name || 'User'

  const handleOpenEndOfDay = () => {
    navigation.navigate(ROUTES.CASHIER.END_OF_DAY)
  }

  const handleLogout = async () => {
    try {
      await logout()
    } catch (error) {
      console.error('Logout failed:', error)
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          isWideScreen && styles.scrollContentWide,
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[
            styles.content,
            isWideScreen && styles.contentWide,
          ]}
        >
          {/* Brand */}
          <View style={styles.brandContainer}>
            <View style={styles.brandIcon}>
              <Text style={styles.brandIconText}>R</Text>
            </View>

            <Text style={styles.brand}>ROMS</Text>
            <Text style={styles.brandSubtitle}>
              RESTAURANT OPERATION MANAGEMENT
            </Text>
          </View>

          {/* Welcome */}
          <View style={styles.welcomeContainer}>
            <View style={styles.welcomePill}>
              <View style={styles.statusDot} />
              <Text style={styles.welcomeLabel}>
                WORKSPACE ACCESS
              </Text>
            </View>

            <Text style={styles.title}>
              Welcome back
            </Text>

            <Text style={styles.roleTitle}>
              {ROLE_LABELS[role]}
            </Text>

            <Text style={styles.description}>
              Hello, {displayName}. Your workspace is ready.
            </Text>
          </View>

          {/* Workspace notice */}
          <View style={styles.noticeCard}>
            <View style={styles.noticeIcon}>
              <ClipboardList size={21} color="#EA580C" />
            </View>

            <View style={styles.noticeContent}>
              <Text style={styles.noticeTitle}>
                Your workspace
              </Text>

              <Text style={styles.notice}>
                This workspace is being migrated from the
                original ROMS web application. Business
                features will be added while preserving the
                existing backend integration.
              </Text>
            </View>
          </View>

          {/* Cashier actions */}
          {role === 'CASHIER' && (
            <View style={styles.actionsContainer}>
              <View style={styles.sectionHeading}>
                <View>
                  <Text style={styles.sectionEyebrow}>
                    QUICK ACCESS
                  </Text>
                  <Text style={styles.sectionTitle}>
                    Cashier workspace
                  </Text>
                </View>

                <View style={styles.sectionIcon}>
                  <FileBarChart size={18} color="#EA580C" />
                </View>
              </View>

              <Pressable
                onPress={handleOpenEndOfDay}
                accessibilityRole="button"
                accessibilityLabel="Open End of Day Report"
                style={({ pressed }) => [
                  styles.actionCard,
                  pressed && styles.actionCardPressed,
                ]}
              >
                <View style={styles.actionIcon}>
                  <FileBarChart
                    size={23}
                    color="#EA580C"
                  />
                </View>

                <View style={styles.actionContent}>
                  <Text style={styles.actionTitle}>
                    End of Day Report
                  </Text>

                  <Text style={styles.actionDescription}>
                    View transaction history and payment details
                  </Text>
                </View>

                <View style={styles.actionArrow}>
                  <ArrowUpRight size={18} color="#EA580C" />
                </View>
              </Pressable>
            </View>
          )}

          {/* Account information */}
          <View style={styles.accountCard}>
            <View style={styles.accountIcon}>
              <ShieldCheck size={19} color="#16A34A" />
            </View>

            <View style={styles.accountContent}>
              <Text style={styles.accountTitle}>
                Secure account
              </Text>
              <Text style={styles.accountDescription}>
                You are signed in as {displayName}.
              </Text>
            </View>
            <View style={styles.accountStatus}>
              <View style={styles.accountStatusDot} />
              <Text style={styles.accountStatusText}>
                Active
              </Text>
            </View>
          </View>

          {/* Logout */}
          <Pressable
            onPress={() => void handleLogout()}
            accessibilityRole="button"
            accessibilityLabel="Log out"
            style={({ pressed }) => [
              styles.logoutButton,
              pressed && styles.logoutButtonPressed,
            ]}
          >
            <LogOut size={18} color="#DC2626" />
            <Text style={styles.logoutText}>
              Log out
            </Text>
          </Pressable>

          {/* Footer */}
          <Text style={styles.footer}>
            ROMS · Restaurant Management System
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },

  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 30,
  },

  scrollContentWide: {
    paddingHorizontal: 32,
    paddingVertical: 42,
  },

  content: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
  },

  contentWide: {
    maxWidth: 580,
  },

  /* Brand */

  brandContainer: {
    alignItems: 'center',
    marginBottom: 34,
  },

  brandIcon: {
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FED7AA',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 11,
  },

  brandIconText: {
    color: '#EA580C',
    fontSize: 30,
    fontWeight: '900',
  },

  brand: {
    color: '#111827',
    fontSize: 25,
    fontWeight: '900',
    letterSpacing: 3,
  },

  brandSubtitle: {
    color: '#9CA3AF',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.4,
    marginTop: 5,
    textAlign: 'center',
  },

  /* Welcome */

  welcomeContainer: {
    alignItems: 'center',
    marginBottom: 25,
  },

  welcomePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 30,
    backgroundColor: '#FFF7ED',
    marginBottom: 13,
  },

  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#EA580C',
  },

  welcomeLabel: {
    color: '#C2410C',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.3,
  },

  title: {
    color: '#111827',
    fontSize: 27,
    lineHeight: 34,
    fontWeight: '900',
    textAlign: 'center',
  },

  roleTitle: {
    color: '#EA580C',
    fontSize: 17,
    lineHeight: 24,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: 3,
  },

  description: {
    color: '#6B7280',
    fontSize: 13,
    lineHeight: 20,
    fontWeight: '500',
    textAlign: 'center',
    marginTop: 9,
  },

  /* Notice */

  noticeCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 17,
    borderRadius: 17,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 25,
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.035,
    shadowRadius: 12,
    elevation: 2,
  },

  noticeIcon: {
    width: 42,
    height: 42,
    flexShrink: 0,
    borderRadius: 13,
    backgroundColor: '#FFF7ED',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 13,
  },

  noticeContent: {
    flex: 1,
    minWidth: 0,
  },

  noticeTitle: {
    color: '#1F2937',
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 6,
  },

  notice: {
    color: '#6B7280',
    fontSize: 12,
    lineHeight: 19,
    fontWeight: '500',
  },

  /* Cashier actions */

  actionsContainer: {
    marginBottom: 23,
  },

  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },

  sectionEyebrow: {
    color: '#9CA3AF',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.3,
    marginBottom: 4,
  },

  sectionTitle: {
    color: '#111827',
    fontSize: 17,
    fontWeight: '900',
  },

  sectionIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: '#FFF7ED',
    alignItems: 'center',
    justifyContent: 'center',
  },

  actionCard: {
    minHeight: 82,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FED7AA',
    shadowColor: '#9A3412',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.045,
    shadowRadius: 10,
    elevation: 2,
  },

  actionCardPressed: {
    backgroundColor: '#FFF7ED',
    opacity: 0.82,
  },

  actionIcon: {
    width: 46,
    height: 46,
    flexShrink: 0,
    borderRadius: 13,
    backgroundColor: '#FFF7ED',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 13,
  },

  actionContent: {
    flex: 1,
    minWidth: 0,
  },

  actionTitle: {
    color: '#111827',
    fontSize: 14,
    fontWeight: '900',
  },

  actionDescription: {
    color: '#9CA3AF',
    fontSize: 11,
    lineHeight: 17,
    marginTop: 5,
  },

  actionArrow: {
    width: 32,
    height: 32,
    flexShrink: 0,
    borderRadius: 10,
    backgroundColor: '#FFF7ED',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
  },

  /* Account */

  accountCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 15,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#F3F4F6',
    marginBottom: 20,
  },

  accountIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 11,
  },

  accountContent: {
    flex: 1,
    minWidth: 0,
  },

  accountTitle: {
    color: '#374151',
    fontSize: 12,
    fontWeight: '800',
  },

  accountDescription: {
    color: '#9CA3AF',
    fontSize: 10,
    lineHeight: 15,
    marginTop: 3,
  },

  accountStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginLeft: 8,
  },

  accountStatusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#16A34A',
  },

  accountStatusText: {
    color: '#15803D',
    fontSize: 10,
    fontWeight: '800',
  },

  /* Logout */

  logoutButton: {
    minHeight: 49,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: '#FECACA',
    backgroundColor: '#FEF2F2',
    paddingHorizontal: 24,
  },

  logoutButtonPressed: {
    backgroundColor: '#FEE2E2',
    opacity: 0.8,
  },

  logoutText: {
    color: '#DC2626',
    fontSize: 13,
    fontWeight: '800',
  },

  /* Footer */

  footer: {
    color: '#C4C9D1',
    fontSize: 10,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 25,
  },
})
