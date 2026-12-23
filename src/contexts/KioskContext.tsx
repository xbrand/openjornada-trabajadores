import { createContext, useContext } from "react";

interface KioskContextValue {
  isKiosk: boolean;
  isOnline: boolean;
}

const KioskContext = createContext<KioskContextValue>({
  isKiosk: false,
  isOnline: true,
});

export const KioskProvider = KioskContext.Provider;

// eslint-disable-next-line react-refresh/only-export-components
export function useKiosk(): KioskContextValue {
  return useContext(KioskContext);
}
