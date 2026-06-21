import React from 'react';
import { Navigate } from 'react-router-dom';

// This page has been replaced by the Rivalry Intelligence page at /rivalries
export const TensionIndexPage: React.FC = () => {
  return <Navigate to="/rivalries" replace />;
};
