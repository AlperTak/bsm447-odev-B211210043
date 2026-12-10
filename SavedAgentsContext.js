import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const SavedAgentsContext = createContext(null);

// Kaydedilen ajanlar tek bir useState içinde tutulur; ekranlar bu context
// üzerinden aynı state'e erişir. Ajanlar uuid ile ayırt edilir.
export function SavedAgentsProvider({ children }) {
  const [savedAgents, setSavedAgents] = useState([]);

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
