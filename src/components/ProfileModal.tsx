'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useState } from 'react';
import { useStore, Profile } from '@/lib/store';
import { supabase } from '@/lib/supabase';
import toast from 'react-hot-toast';
import {
  X,
  User,
  Plus,
  Trash2,
  Save,
  Users,
  UserCheck,
  Edit3,
  Heart,
  Baby,
} from 'lucide-react';

const RELATIONSHIP_OPTIONS = [
  { value: 'self', label: 'Self', icon: User },
  { value: 'spouse', label: 'Spouse', icon: Heart },
  { value: 'child', label: 'Child', icon: Baby },
  { value: 'parent', label: 'Parent', icon: Users },
  { value: 'other', label: 'Other', icon: Users },
];

function ProfileForm({
  onSave,
  onClose,
  initial,
}: {
  onSave: (data: Partial<Profile>) => void;
  onClose: () => void;
  initial?: Partial<Profile>;
}) {
  const [form, setForm] = useState<Partial<Profile>>({
    full_name: initial?.full_name || '',
    age: initial?.age,
    gender: initial?.gender,
    state: initial?.state,
    district: initial?.district,
    occupation: initial?.occupation,
    annual_income: initial?.annual_income,
    category: initial?.category,
    is_disabled: initial?.is_disabled || false,
    is_minority: initial?.is_minority || false,
    relationship: initial?.relationship || 'self',
    consent_given: initial?.consent_given || false,
  });

  const update = (key: keyof Profile, value: unknown) =>
    setForm(prev => ({ ...prev, [key]: value }));

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      style={{ padding: '0' }}
    >
      <h3 style={{ fontFamily: 'var(--font-outfit)', fontSize: '1rem', fontWeight: 700, marginBottom: '20px' }}>
        {initial ? 'Edit Profile' : 'Add New Profile'}
      </h3>

      {/* Relationship */}
      <div style={{ marginBottom: '16px' }}>
        <label className="label-glass">Relationship</label>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {RELATIONSHIP_OPTIONS.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              onClick={() => update('relationship', value)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 14px',
                borderRadius: '100px',
                border: '1px solid',
                fontSize: '0.8rem',
                cursor: 'pointer',
                transition: 'all 0.2s',
                background: form.relationship === value ? 'rgba(99, 102, 241, 0.15)' : 'transparent',
                borderColor: form.relationship === value ? 'rgba(99, 102, 241, 0.4)' : 'rgba(99, 102, 241, 0.1)',
                color: form.relationship === value ? '#818cf8' : 'var(--color-text-muted)',
              }}
            >
              <Icon size={13} />
              {label}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '16px' }}>
        <div>
          <label className="label-glass">Full Name *</label>
          <input
            className="input-glass"
            value={form.full_name || ''}
            onChange={(e) => update('full_name', e.target.value)}
            placeholder="Enter full name"
          />
        </div>
        <div>
          <label className="label-glass">Age</label>
          <input
            className="input-glass"
            type="number"
            value={form.age || ''}
            onChange={(e) => update('age', Number(e.target.value))}
            placeholder="Years"
          />
        </div>
        <div>
          <label className="label-glass">Gender</label>
          <select className="select-glass" value={form.gender || ''} onChange={(e) => update('gender', e.target.value)}>
            <option value="">Select</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="other">Other</option>
          </select>
        </div>
        <div>
          <label className="label-glass">Category</label>
          <select className="select-glass" value={form.category || ''} onChange={(e) => update('category', e.target.value)}>
            <option value="">Select</option>
            <option value="general">General</option>
            <option value="sc">SC (Scheduled Caste)</option>
            <option value="st">ST (Scheduled Tribe)</option>
            <option value="obc">OBC</option>
            <option value="ews">EWS</option>
          </select>
        </div>
        <div>
          <label className="label-glass">State</label>
          <input
            className="input-glass"
            value={form.state || ''}
            onChange={(e) => update('state', e.target.value)}
            placeholder="e.g., Karnataka"
          />
        </div>
        <div>
          <label className="label-glass">District</label>
          <input
            className="input-glass"
            value={form.district || ''}
            onChange={(e) => update('district', e.target.value)}
            placeholder="e.g., Tumkur"
          />
        </div>
        <div>
          <label className="label-glass">Occupation</label>
          <input
            className="input-glass"
            value={form.occupation || ''}
            onChange={(e) => update('occupation', e.target.value)}
            placeholder="e.g., Farmer"
          />
        </div>
        <div>
          <label className="label-glass">Annual Income (₹)</label>
          <input
            className="input-glass"
            type="number"
            value={form.annual_income || ''}
            onChange={(e) => update('annual_income', Number(e.target.value))}
            placeholder="e.g., 80000"
          />
        </div>
      </div>

      {/* Checkboxes */}
      <div style={{ display: 'flex', gap: '20px', marginBottom: '20px', flexWrap: 'wrap' }}>
        {[
          { key: 'is_disabled', label: 'Differently Abled' },
          { key: 'is_minority', label: 'Minority Community' },
          { key: 'consent_given', label: 'Consent Given' },
        ].map(({ key, label }) => (
          <label key={key} style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.85rem' }}>
            <input
              type="checkbox"
              checked={!!form[key as keyof Profile]}
              onChange={(e) => update(key as keyof Profile, e.target.checked)}
              style={{ accentColor: '#6366f1', width: '14px', height: '14px' }}
            />
            {label}
          </label>
        ))}
      </div>

      <div style={{ display: 'flex', gap: '10px' }}>
        <button className="btn-primary" onClick={() => onSave(form)} style={{ flex: 1 }}>
          <Save size={15} />
          Save Profile
        </button>
        <button className="btn-ghost" onClick={onClose}>
          Cancel
        </button>
      </div>
    </motion.div>
  );
}

export default function ProfileModal() {
  const { showProfileModal, setShowProfileModal, profiles, setProfiles, setActiveProfile, user } = useStore();
  const [addingNew, setAddingNew] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const saveProfile = async (data: Partial<Profile>) => {
    if (!data.full_name) {
      toast.error('Name is required');
      return;
    }

    try {
      if (user?.id) {
        const { data: saved, error } = await supabase
          .from('profiles')
          .insert({
            user_id: user.id,
            full_name: data.full_name,
            age: data.age || null,
            gender: data.gender || null,
            state: data.state || null,
            district: data.district || null,
            occupation: data.occupation || null,
            annual_income: data.annual_income || null,
            category: data.category || null,
            is_disabled: data.is_disabled || false,
            is_minority: data.is_minority || false,
            relationship: data.relationship || 'self',
            consent_given: data.consent_given || false,
            is_primary: profiles.length === 0,
          })
          .select()
          .single();

        if (error) {
          console.error('Supabase error:', error);
          toast.error(`Error saving to database: ${error.message}`);
          return;
        }

        if (saved) {
          setProfiles([...profiles, saved as Profile]);
          toast.success('Profile saved to database!');
        }
      } else {
        // Local state only (no auth)
        const newProfile: Profile = {
          id: `local_${Date.now()}`,
          full_name: data.full_name,
          age: data.age,
          gender: data.gender,
          state: data.state,
          occupation: data.occupation,
          annual_income: data.annual_income,
          category: data.category,
          is_disabled: data.is_disabled || false,
          is_minority: data.is_minority || false,
          consent_given: data.consent_given || false,
          is_primary: profiles.length === 0,
          relationship: data.relationship || 'self',
          created_at: new Date().toISOString(),
        };
        setProfiles([...profiles, newProfile]);
        toast.success('Profile saved locally (Sign in to save to database)!');
      }

      setAddingNew(false);
    } catch (err) {
      toast.error('Failed to save profile');
      console.error(err);
    }
  };

  const deleteProfile = (id: string) => {
    setProfiles(profiles.filter(p => p.id !== id));
    toast.success('Profile removed');
  };

  if (!showProfileModal) return null;

  return (
    <AnimatePresence>
      <motion.div
        className="modal-overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={(e) => { if (e.target === e.currentTarget) setShowProfileModal(false); }}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          transition={{ type: 'spring', damping: 25 }}
          style={{
            width: '100%',
            maxWidth: '620px',
            maxHeight: '88vh',
            background: 'var(--color-bg-primary)',
            border: '2px solid var(--color-border)',
            borderRadius: 'var(--radius-md)',
            boxShadow: 'var(--card-shadow)',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {/* Header */}
          <div style={{
            padding: '24px 28px',
            borderBottom: '2px solid var(--color-border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}>
            <div>
              <h2 style={{ fontFamily: 'var(--font-outfit)', fontSize: '1.1rem', fontWeight: 700 }}>
                Beneficiary Profiles
              </h2>
              <div className="flex items-center gap-2 mt-1">
                <div className="flex -space-x-1">
                  {[1,2,3].map(i => <div key={i} className="w-4 h-4 rounded-full bg-[var(--color-bg-secondary)] border border-[var(--color-border)] flex items-center justify-center text-[8px] font-bold">P</div>)}
                </div>
                <p style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
                  {profiles.length} active profiles · Trust Score <span className="text-[var(--color-emerald)] font-bold">7.4</span>
                </p>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                className="btn-secondary"
                onClick={() => setAddingNew(true)}
                style={{ padding: '8px 14px', fontSize: '0.82rem' }}
                id="add-profile-btn"
              >
                <Plus size={14} />
                Add Profile
              </button>
              <button className="btn-ghost" onClick={() => setShowProfileModal(false)} style={{ padding: '8px' }}>
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Content */}
          <div style={{ padding: '24px 28px', overflowY: 'auto', flex: 1 }}>
            <AnimatePresence mode="wait">
              {addingNew ? (
                <ProfileForm
                  key="new"
                  onSave={saveProfile}
                  onClose={() => setAddingNew(false)}
                />
              ) : (
                <motion.div key="list">
                  {profiles.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--color-text-muted)' }}>
                      <Users size={40} style={{ margin: '0 auto 12px', opacity: 0.4 }} />
                      <p>No profiles yet. Add your first beneficiary profile.</p>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      {profiles.map((profile, i) => (
                        <motion.div
                          key={profile.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: i * 0.05 }}
                          className="glass-card"
                          style={{ padding: '16px 20px' }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                            <div style={{
                              width: '42px',
                              height: '42px',
                              borderRadius: '12px',
                              background: 'var(--color-bg-secondary)',
                              border: '2px solid var(--color-border)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                            }}>
                              <UserCheck size={18} color="#818cf8" />
                            </div>
                            <div style={{ flex: 1 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '3px' }}>
                                <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{profile.full_name}</span>
                                {profile.is_primary && <span className="badge badge-indigo">Primary</span>}
                                {profile.relationship && profile.relationship !== 'self' && (
                                  <span className="badge" style={{ background: 'var(--color-bg-secondary)', color: 'var(--color-text-muted)', border: '1px solid var(--color-border)', fontSize: '0.62rem' }}>
                                    {profile.relationship}
                                  </span>
                                )}
                              </div>
                              <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                                {[profile.age && `${profile.age}y`, profile.state, profile.category?.toUpperCase(), profile.occupation]
                                  .filter(Boolean).join(' · ')}
                              </div>
                            </div>
                            <div style={{ display: 'flex', gap: '6px' }}>
                              <button
                                className="btn-ghost"
                                onClick={() => setActiveProfile(profile)}
                                style={{ padding: '6px 10px', fontSize: '0.75rem', color: '#34d399' }}
                              >
                                Use
                              </button>
                              <button
                                className="btn-ghost"
                                onClick={() => deleteProfile(profile.id)}
                                style={{ padding: '6px', color: '#fb7185' }}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
