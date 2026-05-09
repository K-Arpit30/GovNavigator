'use client';

import { motion } from 'framer-motion';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { 
  Shield, 
  Menu, 
  X, 
  User, 
  ChevronDown,
  Cpu,
  LogOut,
  FileText,
  Bell
} from 'lucide-react';

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileDropdown, setProfileDropdown] = useState(false);
  const { user, profiles, setShowProfileModal } = useStore();

  return (
    <>
      <motion.nav
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="fixed top-0 left-0 right-0 z-50"
        style={{
          background: 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          borderBottom: '1px solid var(--color-border)',
        }}
      >
        <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '0 24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '68px' }}>
            {/* Logo */}
            <motion.div
              whileHover={{ scale: 1.02 }}
              style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}
            >
              <div style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                background: 'linear-gradient(135deg, #6366f1, #7c3aed)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 0 20px rgba(99, 102, 241, 0.4)',
              }}>
                <Shield size={18} color="white" />
              </div>
              <div>
                <div style={{
                  fontFamily: 'var(--font-display)',
                  fontWeight: 800,
                  fontSize: '1.25rem',
                  color: 'var(--color-text-primary)',
                  letterSpacing: '-0.02em',
                }}>
                  GovNavigator
                </div>

              </div>
            </motion.div>

            {/* Desktop Nav Links */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }} className="hidden-mobile">
              {['Dashboard', 'My Schemes', 'Applications', 'Documents'].map((item) => (
                <button key={item} className="btn-ghost" style={{ fontSize: '0.875rem' }}>
                  {item}
                </button>
              ))}
            </div>

              {/* Profile / Sign In Buttons */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <button
                  className="btn-ghost"
                  onClick={() => setShowProfileModal(true)}
                  style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--color-text-secondary)' }}
                >
                  <User size={16} />
                  <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>My Profile</span>
                </button>
                
                {user ? (
                  <button
                    className="btn-ghost"
                    onClick={async () => {
                      await import('@/lib/supabase').then(m => m.supabase.auth.signOut());
                    }}
                    style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#ef4444' }}
                  >
                    <LogOut size={16} />
                    <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>Sign Out</span>
                  </button>
                ) : (
                  <button
                    className="btn-primary"
                    onClick={() => useStore.getState().setShowAuthModal(true)}
                    style={{ padding: '10px 20px', borderRadius: '12px' }}
                  >
                    Sign In
                  </button>
                )}
              </div>


          </div>
        </div>
      </motion.nav>

      {/* Spacer */}
      <div style={{ height: '68px' }} />

      <style jsx>{`
        @media (max-width: 768px) {
          .hidden-mobile { display: none !important; }
          #mobile-menu-btn { display: flex !important; }
        }
      `}</style>
    </>
  );
}
