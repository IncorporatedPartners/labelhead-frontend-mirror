import React, { createContext, useContext, useState, useCallback } from 'react';
import { AuthGateModal } from '../components/AuthGateModal';

interface AuthGateContextValue {
  openAuthGate: () => void;
}

const AuthGateContext = createContext<AuthGateContextValue>({ openAuthGate: () => {} });

export const useAuthGate = () => useContext(AuthGateContext);

export const AuthGateProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isOpen, setIsOpen] = useState(false);

  const openAuthGate = useCallback(() => setIsOpen(true), []);

  return (
    <AuthGateContext.Provider value={{ openAuthGate }}>
      {children}
      <AuthGateModal isOpen={isOpen} onClose={() => setIsOpen(false)} dismissable />
    </AuthGateContext.Provider>
  );
};
