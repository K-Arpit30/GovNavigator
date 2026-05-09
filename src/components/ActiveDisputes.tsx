'use client';

import { useStore } from '@/lib/store';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertCircle, Clock, CheckCircle2, ChevronRight, Activity, FileText } from 'lucide-react';
import { formatDate } from '@/lib/utils';

export default function ActiveDisputes() {
  const { activeDisputes, applications, resolveDispute, schemes } = useStore();

  if ((!activeDisputes || activeDisputes.length === 0) && (!applications || applications.length === 0)) {
    return (
      <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '0 24px', marginBottom: '40px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
          <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--color-text-muted)' }} />
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem', fontWeight: 800, letterSpacing: '0.05em', textTransform: 'uppercase', color: 'var(--color-text-muted)' }}>
            Currently Tracking
          </h2>
        </div>
        <div className="glass-card" style={{ padding: '32px', textAlign: 'center', color: 'var(--color-text-muted)' }}>
          <Activity size={32} style={{ margin: '0 auto 12px', opacity: 0.5 }} />
          <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '8px', color: 'var(--color-text-primary)' }}>No Active Applications or Grievances</h3>
          <p style={{ fontSize: '0.9rem' }}>When you apply for a scheme or file a grievance, its tracking status will appear here automatically.</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '0 24px', marginBottom: '40px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
        <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--color-accent-blue)', boxShadow: '0 0 10px var(--color-accent-blue)' }} />
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem', fontWeight: 800, letterSpacing: '0.05em', textTransform: 'uppercase' }}>
          Currently Tracking
        </h2>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
        <AnimatePresence>
          {applications.map((app) => {
            const scheme = schemes.find(s => s.id === app.scheme_id);
            return (
              <motion.div
                key={`app-${app.id}`}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="glass-card"
                style={{
                  padding: '24px',
                  border: '1px solid rgba(99, 102, 241, 0.2)',
                  background: 'rgba(99, 102, 241, 0.03)',
                  position: 'relative',
                  overflow: 'hidden'
                }}
              >
                <div style={{
                  position: 'absolute',
                  top: '0',
                  right: '0',
                  padding: '6px 12px',
                  background: 'rgba(99, 102, 241, 0.1)',
                  color: 'var(--color-accent-blue)',
                  fontSize: '0.7rem',
                  fontWeight: 800,
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  borderBottomLeftRadius: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}>
                  <Activity size={12} />
                  {app.status.replace('_', ' ')}
                </div>

                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', marginBottom: '16px', marginTop: '8px' }}>
                  <FileText size={20} color="var(--color-accent-blue)" style={{ flexShrink: 0, marginTop: '2px' }} />
                  <div>
                    <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '4px', color: 'var(--color-text-primary)' }}>
                      {scheme?.name || 'Application Tracking'}
                    </h3>
                    <p style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)', lineHeight: 1.5 }}>
                      Application submitted successfully. Continuously tracking processing status with authorities.
                    </p>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--color-border)', paddingTop: '16px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.75rem', color: 'var(--color-text-muted)', fontWeight: 600 }}>
                    <Clock size={14} />
                    Submitted: {formatDate(app.submission_date || app.created_at)}
                  </div>
                </div>
              </motion.div>
            );
          })}

          {activeDisputes.map((dispute) => (
            <motion.div
              key={`disp-${dispute.id}`}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="glass-card"
              style={{
                padding: '24px',
                border: '1px solid rgba(239, 68, 68, 0.2)',
                background: dispute.status === 'resolved' ? 'rgba(16, 185, 129, 0.05)' : 'rgba(239, 68, 68, 0.03)',
                position: 'relative',
                overflow: 'hidden'
              }}
            >
              {/* Status Indicator */}
              <div style={{
                position: 'absolute',
                top: '0',
                right: '0',
                padding: '6px 12px',
                background: dispute.status === 'resolved' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                color: dispute.status === 'resolved' ? 'var(--color-success)' : '#ef4444',
                fontSize: '0.7rem',
                fontWeight: 800,
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
                borderBottomLeftRadius: '12px',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}>
                {dispute.status === 'resolved' ? <CheckCircle2 size={12} /> : <AlertCircle size={12} />}
                GRIEVANCE: {dispute.status}
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', marginBottom: '16px', marginTop: '8px' }}>
                <AlertCircle size={20} color={dispute.status === 'resolved' ? 'var(--color-success)' : '#ef4444'} style={{ flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '4px', color: 'var(--color-text-primary)' }}>
                    {dispute.scheme_name}
                  </h3>
                  <p style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)', lineHeight: 1.5 }}>
                    {dispute.issue}
                  </p>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--color-border)', paddingTop: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.75rem', color: 'var(--color-text-muted)', fontWeight: 600 }}>
                  <Clock size={14} />
                  Follow-up: {formatDate(dispute.next_follow_up)}
                </div>

                {dispute.status !== 'resolved' && (
                  <button
                    onClick={() => resolveDispute(dispute.id)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--color-accent-blue)',
                      fontSize: '0.75rem',
                      fontWeight: 800,
                      letterSpacing: '0.05em',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}
                  >
                    MARK RESOLVED <ChevronRight size={14} />
                  </button>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
