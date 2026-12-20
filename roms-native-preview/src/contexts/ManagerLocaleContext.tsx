
import React, {
    createContext,
    useContext,
    useEffect,
    useState,
    type ReactNode,
  } from 'react'
  import AsyncStorage from '@react-native-async-storage/async-storage'
  
  export type AppLocale = 'en' | 'vi'
  
  interface ManagerLocaleContextType {
    locale: AppLocale
    setLocale: (locale: AppLocale) => void
    toggleLocale: () => void
    isEn: boolean
    t: (vi: string, en: string) => string
  }
  
  const STORAGE_KEY = 'roms-manager-locale'
  
  const ManagerLocaleContext = createContext<ManagerLocaleContextType>({
    locale: 'en',
    setLocale: () => {},
    toggleLocale: () => {},
    isEn: true,
    t: (_vi, en) => en,
  })
  
  export function ManagerLocaleProvider({
    children,
  }: {
    children: ReactNode
  }) {
    const [locale, setLocaleState] = useState<AppLocale>('en')
  
    useEffect(() => {
      let mounted = true
  
      const loadLocale = async () => {
        try {
          const saved = await AsyncStorage.getItem(STORAGE_KEY)
  
          if (mounted && (saved === 'vi' || saved === 'en')) {
            setLocaleState(saved)
          }
        } catch (error) {
          console.warn('Failed to load manager locale:', error)
        }
      }
  
      loadLocale()
  
      return () => {
        mounted = false
      }
    }, [])
  
    const setLocale = (value: AppLocale) => {
      setLocaleState(value)
  
      AsyncStorage.setItem(STORAGE_KEY, value).catch((error) => {
        console.warn('Failed to save manager locale:', error)
      })
    }
  
    const toggleLocale = () => {
      setLocaleState((current) => {
        const next = current === 'en' ? 'vi' : 'en'
  
        AsyncStorage.setItem(STORAGE_KEY, next).catch((error) => {
          console.warn('Failed to save manager locale:', error)
        })
  
        return next
      })
    }
  
    const value: ManagerLocaleContextType = {
      locale,
      setLocale,
      toggleLocale,
      isEn: locale === 'en',
      t: (vi, en) => (locale === 'en' ? en : vi),
    }
  
    return (
      <ManagerLocaleContext.Provider value={value}>
        {children}
      </ManagerLocaleContext.Provider>
    )
  }
  
  export function useManagerLocale() {
    return useContext(ManagerLocaleContext)
  }
  