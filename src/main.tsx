import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import { ThemeProvider } from './context/ThemeContext.tsx';
import { AuthProvider } from './context/AuthContext.tsx';
import { RosterProvider } from './context/RosterContext.tsx';
import { ArtistImageProvider } from './context/ArtistImageContext.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <AuthProvider>
        <RosterProvider>
          <ArtistImageProvider>
            <App />
          </ArtistImageProvider>
        </RosterProvider>
      </AuthProvider>
    </ThemeProvider>
  </StrictMode>,
);
