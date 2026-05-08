'use client';

import { motion } from 'framer-motion';
import { Shield, Github, Twitter, ExternalLink } from 'lucide-react';

export default function Footer() {
  return (
    <footer style={{
      borderTop: '1px solid rgba(99, 102, 241, 0.08)',
      background: 'rgba(6, 11, 20, 0.8)',
      backdropFilter: 'blur(20px)',
      padding: '40px 0 28px',
    }}>
      <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '0 24px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '32px', marginBottom: '36px' }}>
          {/* Brand */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
              <div style={{
                width: '32px', height: '32px', borderRadius: '9px',
                background: 'linear-gradient(135deg, #6366f1, #7c3aed)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <Shield size={16} color="white" />
              </div>
              <span style={{ fontFamily: 'var(--font-outfit)', fontWeight: 700, fontSize: '1rem' }}>GovNavigator</span>
            </div>
            <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', lineHeight: 1.6, maxWidth: '220px' }}>
              Bridging citizens with government welfare through AI precision. 7-step pipeline. 100% transparent.
            </p>
          </div>

          {/* Links */}
          {[
            {
              title: 'Platform',
              links: ['Dashboard', 'AI Pipeline', 'Scheme Browser', 'Applications', 'Document Vault'],
            },
            {
              title: 'Resources',
              links: ['myScheme.gov.in', 'Startup India', 'DPIIT Portal', 'Scholarship Portal', 'Mudra Yojana'],
            },
            {
              title: 'Legal',
              links: ['Privacy Policy', 'Terms of Service', 'Data Processing', 'Cookie Policy'],
            },
          ].map(({ title, links }) => (
            <div key={title}>
              <h4 style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '12px' }}>
                {title}
              </h4>
              {links.map(link => (
                <a
                  key={link}
                  href="#"
                  style={{
                    display: 'block',
                    fontSize: '0.82rem',
                    color: 'var(--color-text-muted)',
                    textDecoration: 'none',
                    marginBottom: '8px',
                    transition: 'color 0.2s',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.color = '#818cf8')}
                  onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--color-text-muted)')}
                >
                  {link}
                </a>
              ))}
            </div>
          ))}
        </div>

        <div className="divider" style={{ marginBottom: '20px' }} />

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <p style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
            © 2025 GovNavigator. Built with ❤️ for India's citizens.
          </p>
          <div style={{ display: 'flex', gap: '8px' }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '5px 12px',
              borderRadius: '100px',
              background: 'rgba(99, 102, 241, 0.08)',
              border: '1px solid rgba(99, 102, 241, 0.15)',
              fontSize: '0.72rem',
              color: '#818cf8',
            }}>
              <motion.div
                animate={{ opacity: [1, 0.4, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
                style={{ width: '5px', height: '5px', borderRadius: '50%', background: '#818cf8' }}
              />
              Powered by Gemini 2.0 Flash
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
