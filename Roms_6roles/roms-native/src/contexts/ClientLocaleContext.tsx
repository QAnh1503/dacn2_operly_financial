
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type AppLocale = 'en' | 'vi';

interface ClientLocaleContextType {
  locale: AppLocale;
  setLocale: (locale: AppLocale) => void;
  toggleLocale: () => void;
  isEn: boolean;
  t: (vi: string, en: string) => string;
}

const STORAGE_KEY = 'roms-client-locale';

const defaultContext: ClientLocaleContextType = {
  locale: 'en',
  setLocale: () => {},
  toggleLocale: () => {},
  isEn: true,
  t: (_vi, en) => en,
};

const ClientLocaleContext =
  createContext<ClientLocaleContextType>(defaultContext);

interface ClientLocaleProviderProps {
  children: ReactNode;
}

export function ClientLocaleProvider({
  children,
}: ClientLocaleProviderProps) {
  const [locale, setLocaleState] = useState<AppLocale>('en');
  const [isInitialized, setIsInitialized] = useState(false);

  // Restore saved language when the app starts.
  useEffect(() => {
    let mounted = true;

    const loadLocale = async () => {
      try {
        const savedLocale = await AsyncStorage.getItem(STORAGE_KEY);

        if (
          mounted &&
          (savedLocale === 'vi' || savedLocale === 'en')
        ) {
          setLocaleState(savedLocale);
        }
      } catch (error) {
        console.warn(
          '[ClientLocaleContext] Failed to load locale:',
          error,
        );
      } finally {
        if (mounted) {
          setIsInitialized(true);
        }
      }
    };

    loadLocale();

    return () => {
      mounted = false;
    };
  }, []);

  // Persist language whenever the user changes it.
  useEffect(() => {
    if (!isInitialized) return;

    const saveLocale = async () => {
      try {
        await AsyncStorage.setItem(STORAGE_KEY, locale);
      } catch (error) {
        console.warn(
          '[ClientLocaleContext] Failed to save locale:',
          error,
        );
      }
    };

    saveLocale();
  }, [locale, isInitialized]);

  const setLocale = (nextLocale: AppLocale) => {
    setLocaleState(nextLocale);
  };

  const toggleLocale = () => {
    setLocaleState((previous) =>
      previous === 'en' ? 'vi' : 'en',
    );
  };

  const t = (vi: string, en: string): string => {
    return locale === 'en' ? en : vi;
  };

  const value: ClientLocaleContextType = {
    locale,
    setLocale,
    toggleLocale,
    isEn: locale === 'en',
    t,
  };

  return (
    <ClientLocaleContext.Provider value={value}>
      {children}
    </ClientLocaleContext.Provider>
  );
}

export function useClientLocale(): ClientLocaleContextType {
  return useContext(ClientLocaleContext);
}
