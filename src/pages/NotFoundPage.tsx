import React from 'react';
import { Link } from 'react-router-dom';

export const NotFoundPage: React.FC = () => {
  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'center', height: '100vh', background: '#0A0A0A',
      gap: 16,
    }}>
      <div style={{
        fontSize: 11, letterSpacing: '0.12em',
        textTransform: 'uppercase', color: '#444',
      }}>
        404
      </div>
      <div style={{
        fontFamily: "'Cabinet Grotesk', sans-serif", fontSize: 24, fontWeight: 700,
        color: '#F2F0EB',
      }}>
        Page not found
      </div>
      <Link to="/home" style={{
        color: '#00E5FF', fontSize: 13, fontFamily: "'Cabinet Grotesk', sans-serif",
        textDecoration: 'none',
      }}>
        Return to home
      </Link>
    </div>
  );
};
