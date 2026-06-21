import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Header } from '../components/Header';
import { SidebarLeft } from '../components/SidebarLeft';
import { SidebarRight } from '../components/SidebarRight';
import { BottomTabBar } from '../components/layout/BottomTabBar';
import { SiteFooter } from '../components/layout/SiteFooter';

interface AppShellProps {
  children?: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const location = useLocation();
  const path = location.pathname;
  const showLeftSidebar = false;
  const showRightSidebar = false;

  return (
    <div className="min-h-screen bg-bg-base text-text-secondary font-sans selection:bg-brand-accent/30">
      <Header />
      <div className="flex h-[calc(100vh-64px)] overflow-hidden">
        {showLeftSidebar && <SidebarLeft />}
        <main className="flex-1 overflow-y-auto custom-scrollbar">
          <div className="max-w-[1600px] mx-auto min-h-full">
            {children || <Outlet />}
            <SiteFooter />
          </div>
        </main>
        {showRightSidebar && <SidebarRight />}
      </div>
      <BottomTabBar />
    </div>
  );
};
