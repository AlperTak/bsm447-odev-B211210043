import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

const STORAGE_KEY = 'savedAgents';

const SavedAgentsContext = createContext(null);

// Kaydedilen ajanlar tek bir useState içinde tutulur; ekranlar bu context
// üzerinden aynı state'e erişir. Ajanlar uuid ile ayırt edilir.
// Liste AsyncStorage'a JSON olarak yazılır ve uygulama açılınca okunur.
export function SavedAgentsProvider({ children }) {
  const [savedAgents, setSavedAgents] = useState([]);
  // Depodaki liste okunana kadar false kalır; bu sırada depoya yazılmaz.
  const [hydrated, setHydrated] = useState(false);
  // Yazmalar sırayla çalışsın diye promise zinciri.
  const writeQueue = useRef(Promise.resolve());

  // Açılışta kayıtları oku.
  useEffect(() => {
    let cancelled = false;

    async function load() {
      let stored = [];
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          try {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) {
              stored = parsed.filter((a) => a && a.uuid);
            }
          } catch (parseError) {
            // Bozuk veri: boş liste ile devam edilir, sonraki kayıt üzerine yazar.
            stored = [];
          }
        }
      } catch (readError) {
        // Okuma başarısız: depodaki veri ezilmesin diye yazma kapalı kalır.
        return;
      }

      if (cancelled) {
        return;
      }

      // Okuma sürerken eklenmiş ajan varsa kaybolmasın; uuid ile tekrar eklenmez.
      setSavedAgents((current) => [
        ...stored,
        ...current.filter((c) => !stored.some((s) => s.uuid === c.uuid)),
      ]);
      setHydrated(true);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  // Liste her değiştiğinde (okuma bittikten sonra) son hâlini sakla.
  useEffect(() => {
    if (!hydrated) {
      return;
    }
    const json = JSON.stringify(savedAgents);
    writeQueue.current = writeQueue.current
      .then(() => AsyncStorage.setItem(STORAGE_KEY, json))
      .catch(() => {});
  }, [savedAgents, hydrated]);

  const saveAgent = useCallback((agent) => {
    setSavedAgents((current) =>
      current.some((a) => a.uuid === agent.uuid) ? current : [...current, agent]
    );
  }, []);

  const removeAgent = useCallback((uuid) => {
    setSavedAgents((current) => current.filter((a) => a.uuid !== uuid));
  }, []);

  const isSaved = useCallback(
    (uuid) => savedAgents.some((a) => a.uuid === uuid),
    [savedAgents]
  );

  const value = useMemo(
    () => ({ savedAgents, saveAgent, removeAgent, isSaved }),
    [savedAgents, saveAgent, removeAgent, isSaved]
  );

  return (
    <SavedAgentsContext.Provider value={value}>
      {children}
    </SavedAgentsContext.Provider>
  );
}

export function useSavedAgents() {
  const context = useContext(SavedAgentsContext);
  if (!context) {
    throw new Error('useSavedAgents, SavedAgentsProvider içinde kullanılmalı');
  }
  return context;
}
