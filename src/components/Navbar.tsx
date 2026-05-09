'use client';

import { useStore } from '@/lib/store';
import Link from 'next/link';

export default function Navbar() {
  const { user, setShowProfileModal } = useStore();

  return (
    <>
      <header className="fixed top-0 w-full z-50 border-b border-outline-variant/20 bg-surface/80 backdrop-blur-2xl shadow-sm">
        <nav className="flex justify-between items-center px-8 py-4 max-w-screen-2xl mx-auto">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-primary to-secondary rounded-lg flex items-center justify-center">
              <span className="material-symbols-outlined text-white text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>rocket_launch</span>
            </div>
            <span className="font-display text-headline-md font-bold tracking-tight text-primary">GovNavigator</span>
          </Link>
          
          <div className="hidden md:flex items-center gap-8">
            <Link className="text-on-surface-variant transition-colors duration-300 hover:text-primary text-sm font-semibold" href="#services">Services</Link>
            <button className="text-on-surface-variant transition-colors duration-300 hover:text-primary text-sm font-semibold" onClick={() => user ? setShowProfileModal(true) : useStore.getState().setShowAuthModal(true)}>My Documents</button>
            <Link className="text-on-surface-variant transition-colors duration-300 hover:text-primary text-sm font-semibold" href="#governance">Governance</Link>
            <Link className="text-on-surface-variant transition-colors duration-300 hover:text-primary text-sm font-semibold" href="#analytics">Analytics</Link>
          </div>
          
          <div className="flex items-center gap-4">
            {user ? (
              <>
                <button
                  onClick={() => setShowProfileModal(true)}
                  className="hidden lg:flex items-center gap-2 text-on-surface-variant hover:text-primary transition-colors font-bold text-sm"
                >
                  <span className="material-symbols-outlined text-[18px]">person</span>
                  My Profile
                </button>
                <button
                  onClick={async () => {
                    await import('@/lib/supabase').then(m => m.supabase.auth.signOut());
                  }}
                  className="hidden lg:flex items-center gap-2 text-error hover:opacity-80 transition-opacity font-bold text-sm"
                >
                  <span className="material-symbols-outlined text-[18px]">logout</span>
                  Sign Out
                </button>
              </>
            ) : (
              <button
                onClick={() => useStore.getState().setShowAuthModal(true)}
                className="hidden lg:block text-on-surface-variant hover:text-primary transition-colors font-bold text-sm"
              >
                Sign In
              </button>
            )}
            

          </div>
        </nav>
      </header>
      <div className="h-20" />
    </>
  );
}
