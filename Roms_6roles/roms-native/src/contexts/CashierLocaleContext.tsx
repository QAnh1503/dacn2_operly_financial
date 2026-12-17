
import React, {
    createContext,
    useContext,
    useEffect,
    useState,
    type ReactNode,
  } from 'react'
  import AsyncStorage from '@react-native-async-storage/async-storage'

  export type CashierLocale = 'en' | 'vi'

  interface CashierLocaleContextType {
    locale: CashierLocale
    setLocale: (locale: CashierLocale) => void
    toggleLocale: () => void
    isEnglish: boolean
    t: (vi: string, en: string) => string
  }

  const STORAGE_KEY = 'roms-cashier-locale'

  const CashierLocaleContext = createContext<CashierLocaleContextType>({
    locale: 'en',
    setLocale: () => {},
    toggleLocale: () => {},
    isEnglish: true,
    t: (_vi, en) => en,
  })

  export function CashierLocaleProvider({
    children,
  }: {
    children: ReactNode
  }) {
    const [locale, setLocaleState] = useState<CashierLocale>('en')

    useEffect(() => {
      let mounted = true

      const loadLocale = async () => {
        try {
          const saved = await AsyncStorage.getItem(STORAGE_KEY)

          if (mounted && (saved === 'vi' || saved === 'en')) {
            setLocaleState(saved)
          }
        } catch (error) {
          console.warn('Failed to load cashier locale:', error)
        }
      }

      loadLocale()

      return () => {
        mounted = false
      }
    }, [])

    const setLocale = (value: CashierLocale) => {
      setLocaleState(value)

      AsyncStorage.setItem(STORAGE_KEY, value).catch((error) => {
        console.warn('Failed to save cashier locale:', error)
      })
    }

    const toggleLocale = () => {
      setLocaleState((current) => {
        const next = current === 'en' ? 'vi' : 'en'

        AsyncStorage.setItem(STORAGE_KEY, next).catch((error) => {
          console.warn('Failed to save cashier locale:', error)
        })

        return next
      })
    }

    const value: CashierLocaleContextType = {
      locale,
      setLocale,
      toggleLocale,
      isEnglish: locale === 'en',
      t: (vi, en) => (locale === 'en' ? en : vi),
    }

    return (
      <CashierLocaleContext.Provider value={value}>
        {children}
      </CashierLocaleContext.Provider>
    )
  }

  export function useCashierLocale() {
    return useContext(CashierLocaleContext)
  }
