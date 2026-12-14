import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Navbar from './Navbar';

const TITLES = {
  '/': 'Dashboard',
  '/endpoints': 'API Endpoints',
  '/history': 'Monitoring History',
};

function titleFor(pathname) {
  if (pathname === '/endpoints/new') return 'Add Endpoint';
  if (pathname.endsWith('/edit')) return 'Edit Endpoint';
  if (pathname.startsWith('/endpoints/')) return 'Endpoint Details';
  return TITLES[pathname] || 'API Sentinel';
}

export default function DashboardLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();
  return (
    <div className="flex min-h-screen">
      <Sidebar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Navbar title={titleFor(pathname)} onOpenMobile={() => setMobileOpen(true)} />
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
