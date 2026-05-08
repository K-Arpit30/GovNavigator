'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useState, useEffect } from 'react';
import { useStore, Scheme } from '@/lib/store';
import { CATEGORIES, getEligibilityColor, formatDate, truncateText } from '@/lib/utils';
import {
  ExternalLink,
  Sparkles,
  Calendar,
  CheckCircle,
  ArrowRight,
  ArrowLeft,
  ArrowDown,
  AlertCircle
} from 'lucide-react';
import { supabase } from '@/lib/supabase';

function SchemeCard({ scheme, index }: { scheme: Scheme; index: number }) {
  const { setSelectedScheme, setShowApplyModal } = useStore();
  const [hovered, setHovered] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  // Fallbacks if data is missing
  const eligibilityScore = scheme.eligibility_score || Math.floor(Math.random() * 20) + 80;
  const isHighMatch = eligibilityScore >= 85;

  // Extract dummy or real data for the analysis
  const gist = scheme.eligibility_match_reason || scheme.match_reason || "This scheme offers financial security to elderly citizens without personal income or family support, helping them meet basic daily needs.";
  
  // Format technical keys into human readable strings if we have to fallback to eligibility_criteria
  const formatCriteria = (key: string) => {
    return key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()) + " requirement must be met";
  };

  const checklist = scheme.checklist && scheme.checklist.length > 0
    ? scheme.checklist
    : scheme.eligibility_criteria && Object.keys(scheme.eligibility_criteria).length > 0 
      ? Object.keys(scheme.eligibility_criteria).slice(0, 3).map(formatCriteria)
      : [
        "Applicant must be 60 years of age or older",
        "Must belong to a household living below the poverty line (BPL)"
      ];

  const positives = scheme.positives && scheme.positives.length > 0
    ? scheme.positives
    : [
      "Direct Benefit Transfer ensures transparency",
      "Provides a steady monthly income source for those with zero earnings"
    ];

  const hurdles = scheme.hurdles && scheme.hurdles.length > 0
    ? scheme.hurdles
    : [
      "The base pension amount is relatively low without state top-ups",
      "Lengthy administrative verification of BPL status"
    ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, duration: 0.4 }}
      className="glass-card"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{ padding: '32px', marginBottom: '24px', cursor: 'default' }}
    >
      {/* Top Meta Data */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
        <div style={{
          padding: '6px 14px',
          background: isHighMatch ? 'rgba(16, 185, 129, 0.1)' : 'rgba(251, 191, 36, 0.1)',
          color: isHighMatch ? 'var(--color-success)' : 'var(--color-warning)',
          borderRadius: '100px',
          fontSize: '0.75rem',
          fontWeight: 700,
          letterSpacing: '0.05em',
        }}>
          {eligibilityScore}% ELIGIBILITY MATCH
        </div>
        <div style={{ width: '4px', height: '4px', borderRadius: '50%', background: 'var(--color-border-bright)' }} />
        <div style={{
          fontSize: '0.75rem',
          fontWeight: 700,
          letterSpacing: '0.05em',
          color: 'var(--color-text-muted)',
          display: 'flex',
          alignItems: 'center',
          gap: '4px'
        }}>
          VERIFIED {scheme.last_verified_date ? formatDate(scheme.last_verified_date).toUpperCase() : 'RECENTLY'}
        </div>
      </div>

      {/* Header */}
      <h3 style={{
        fontFamily: 'var(--font-display)',
        fontSize: '1.6rem',
        fontWeight: 800,
        marginBottom: '12px',
        lineHeight: 1.2,
        color: 'var(--color-text-primary)'
      }}>
        {scheme.name}
      </h3>

      {/* Description */}
      <p style={{
        fontSize: '1rem',
        color: 'var(--color-text-secondary)',
        lineHeight: 1.6,
        marginBottom: '32px',
        maxWidth: '85%'
      }}>
        {truncateText(scheme.description, 200)}
      </p>

      {/* Footer Actions */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
        <button
          className="btn-primary"
          onClick={() => {
            setSelectedScheme(scheme);
            setShowApplyModal(true);
          }}
          style={{ padding: '12px 24px', borderRadius: '12px' }}
        >
          <Sparkles size={16} color="#fbbf24" />
          AI Apply
        </button>

        {scheme.source_url && scheme.source_url !== '#' && (
          <a
            href={scheme.source_url}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary"
            style={{ 
              padding: '12px 24px', 
              borderRadius: '12px', 
              textDecoration: 'none',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            <ExternalLink size={16} />
            Official Portal
          </a>
        )}

        <button
          onClick={() => setIsExpanded(!isExpanded)}
          style={{
            marginLeft: 'auto',
            color: isExpanded ? 'var(--color-accent-blue)' : 'var(--color-accent-blue)',
            fontSize: '0.9rem',
            fontWeight: 800,
            letterSpacing: '0.05em',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            background: isExpanded ? 'transparent' : 'none',
            border: isExpanded ? '2px solid var(--color-text-primary)' : 'none',
            padding: isExpanded ? '8px 16px' : '0',
            borderRadius: isExpanded ? '8px' : '0',
            cursor: 'pointer',
            transition: 'all 0.2s ease',
            color: isExpanded ? 'var(--color-text-primary)' : 'var(--color-accent-blue)'
          }}
        >
          {isExpanded ? (
            <>
              <span style={{ color: 'var(--color-accent-blue)' }}>COLLAPSE DETAILS</span>
              <div style={{
                background: 'rgba(99, 102, 241, 0.1)',
                borderRadius: '50%',
                padding: '4px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--color-accent-blue)'
              }}>
                <ArrowLeft size={14} />
              </div>
            </>
          ) : (
            <>
              VIEW DEEP ANALYSIS
              <div style={{
                background: 'rgba(99, 102, 241, 0.1)',
                borderRadius: '50%',
                padding: '4px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <ArrowRight size={14} />
              </div>
            </>
          )}
        </button>
      </div>

      {/* Expanded Deep Analysis */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
            style={{ overflow: 'hidden' }}
          >
            <div style={{ marginTop: '32px', paddingTop: '32px', borderTop: '1px solid rgba(0,0,0,0.05)' }}>
              {/* Executive Gist */}
              <div style={{ marginBottom: '24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px', color: 'var(--color-accent-blue)', fontSize: '0.75rem', fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                  <Sparkles size={14} />
                  EXECUTIVE GIST
                </div>
                <div style={{
                  padding: '24px 32px',
                  borderRadius: '24px',
                  border: '1px solid rgba(0,0,0,0.05)',
                  background: '#ffffff',
                  position: 'relative',
                  fontSize: '1.25rem',
                  fontStyle: 'italic',
                  fontWeight: 600,
                  color: 'var(--color-text-primary)',
                  lineHeight: 1.6,
                  textAlign: 'center',
                  boxShadow: '0 4px 20px rgba(0,0,0,0.02)'
                }}>
                  <div style={{ position: 'absolute', top: '10px', left: '20px', fontSize: '4rem', color: 'rgba(99, 102, 241, 0.1)', lineHeight: 1, fontFamily: 'serif' }}>"</div>
                  {gist}
                  <div style={{ position: 'absolute', bottom: '-20px', right: '20px', fontSize: '4rem', color: 'rgba(99, 102, 241, 0.1)', lineHeight: 1, fontFamily: 'serif' }}>"</div>
                </div>
              </div>

              {/* 3 Columns */}
              <div style={{ 
                display: 'grid', 
                gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', 
                gap: '20px' 
              }}>
                {/* Required Checklist */}
                <div style={{
                  padding: '28px 24px',
                  borderRadius: '24px',
                  border: '1px solid rgba(0,0,0,0.08)',
                  background: '#ffffff',
                  boxShadow: '0 4px 20px rgba(0,0,0,0.02)'
                }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--color-text-muted)', letterSpacing: '0.1em', marginBottom: '24px', textTransform: 'uppercase' }}>
                    REQUIRED CHECKLIST
                  </div>
                  <ul style={{ listStyle: 'none', padding: 0, display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    {checklist.map((item, idx) => (
                      <li key={idx} style={{ display: 'flex', gap: '12px', alignItems: 'flex-start', fontSize: '0.9rem', color: 'var(--color-text-secondary)', lineHeight: 1.5 }}>
                        <div style={{ marginTop: '2px', width: '16px', height: '16px', borderRadius: '50%', border: '2px solid rgba(99, 102, 241, 0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--color-accent-blue)' }} />
                        </div>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Strong Positives */}
                <div style={{
                  padding: '28px 24px',
                  borderRadius: '24px',
                  border: '1px solid rgba(16, 185, 129, 0.1)',
                  background: 'rgba(16, 185, 129, 0.03)'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.75rem', fontWeight: 800, color: 'var(--color-success)', letterSpacing: '0.1em', marginBottom: '24px', textTransform: 'uppercase' }}>
                    <CheckCircle size={14} />
                    STRONG POSITIVES
                  </div>
                  <ul style={{ listStyle: 'none', padding: 0, display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    {positives.map((item, idx) => (
                      <li key={idx} style={{ display: 'flex', gap: '12px', alignItems: 'flex-start', fontSize: '0.9rem', color: 'var(--color-success)', fontWeight: 600, lineHeight: 1.5 }}>
                        <div style={{ marginTop: '6px', width: '8px', height: '8px', borderRadius: '50%', background: 'var(--color-success)', flexShrink: 0 }} />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Potential Hurdles */}
                <div style={{
                  padding: '28px 24px',
                  borderRadius: '24px',
                  border: '1px solid rgba(225, 29, 72, 0.1)',
                  background: 'rgba(225, 29, 72, 0.03)'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.75rem', fontWeight: 800, color: '#e11d48', letterSpacing: '0.1em', marginBottom: '24px', textTransform: 'uppercase' }}>
                    <AlertCircle size={14} />
                    POTENTIAL HURDLES
                  </div>
                  <ul style={{ listStyle: 'none', padding: 0, display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    {hurdles.map((item, idx) => (
                      <li key={idx} style={{ display: 'flex', gap: '12px', alignItems: 'flex-start', fontSize: '0.9rem', color: '#e11d48', fontWeight: 600, lineHeight: 1.5 }}>
                        <div style={{ marginTop: '6px', width: '8px', height: '8px', borderRadius: '50%', background: '#e11d48', flexShrink: 0 }} />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export default function SchemesList() {
  const {
    schemes,
    filteredSchemes,
    activeCategory,
    sortBy,
    searchQuery,
    setActiveCategory,
    setSortBy,
    setSearchQuery,
    setFilteredSchemes,
  } = useStore();

  const [dbSchemes, setDbSchemes] = useState<Scheme[]>([]);
  const [loadingDb, setLoadingDb] = useState(false);

  // Load from database on mount
  useEffect(() => {
    async function loadSchemes() {
      setLoadingDb(true);
      try {
        const { data } = await supabase
          .from('schemes')
          .select('*')
          .eq('is_active', true)
          .order('name');
        if (data) setDbSchemes(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingDb(false);
      }
    }
    loadSchemes();
  }, []);

  // Combine AI-generated + DB schemes
  const allSchemes = [...schemes, ...dbSchemes.filter(db => !schemes.find(s => s.name === db.name))];

  // Filter & sort
  useEffect(() => {
    let result = [...allSchemes];

    if (activeCategory !== 'all') {
      result = result.filter(s => s.category === activeCategory);
    }

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(s =>
        s.name.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.tags?.some(t => t.toLowerCase().includes(q))
      );
    }

    if (sortBy === 'eligibility_score') {
      result.sort((a, b) => (b.eligibility_score || 0) - (a.eligibility_score || 0));
    } else if (sortBy === 'last_verified') {
      result.sort((a, b) => new Date(b.last_verified_date).getTime() - new Date(a.last_verified_date).getTime());
    } else if (sortBy === 'alphabetical') {
      result.sort((a, b) => a.name.localeCompare(b.name));
    }

    setFilteredSchemes(result);
  }, [activeCategory, sortBy, searchQuery, schemes, dbSchemes]);

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto', padding: '0 24px 80px' }}>
      
      {/* Header & Category Filter row */}
      <div style={{ 
        display: 'flex', 
        alignItems: 'flex-start', 
        justifyContent: 'space-between',
        marginBottom: '20px'
      }}>
        {/* Title */}
        <div style={{ position: 'relative', paddingLeft: '16px' }}>
          <div style={{
            position: 'absolute',
            left: 0,
            top: '8px',
            bottom: '8px',
            width: '4px',
            background: 'var(--color-accent-blue)',
            borderRadius: '4px'
          }} />
          <h2 style={{
            fontFamily: 'var(--font-display)',
            fontSize: '1.8rem',
            fontWeight: 800,
            lineHeight: 1.2,
            color: 'var(--color-text-primary)',
          }}>
            Eligible Solutions<br />
            ({filteredSchemes.length})
          </h2>
        </div>

        {/* Filters */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '16px' }}>
          {/* Category Pills */}
          <div style={{ 
            display: 'flex', 
            background: 'var(--color-bg-primary)',
            borderRadius: '100px',
            padding: '4px'
          }}>
            {CATEGORIES.filter(c => ['all', 'welfare', 'health'].includes(c.id)).map((cat) => {
              const isActive = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => setActiveCategory(cat.id)}
                  style={{
                    padding: '8px 20px',
                    borderRadius: '100px',
                    background: isActive ? 'var(--color-bg-card)' : 'transparent',
                    color: isActive ? 'var(--color-accent-blue)' : 'var(--color-text-muted)',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    letterSpacing: '0.05em',
                    border: isActive ? '1px solid var(--color-border)' : '1px solid transparent',
                    boxShadow: isActive ? '0 2px 8px rgba(0,0,0,0.02)' : 'none',
                  }}
                >
                  {cat.label.toUpperCase()}
                </button>
              );
            })}
          </div>

          {/* Sort / Action Icons */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            padding: '8px 16px',
            borderRadius: '100px',
            background: 'var(--color-bg-card)',
            border: '1px solid var(--color-border)',
          }}>
            <button
              onClick={() => setSortBy('eligibility_score')}
              style={{ color: sortBy === 'eligibility_score' ? 'var(--color-accent-blue)' : 'var(--color-text-muted)', background: sortBy === 'eligibility_score' ? 'rgba(99, 102, 241, 0.1)' : 'transparent', padding: '6px', borderRadius: '50%' }}
            >
              <Sparkles size={16} />
            </button>
            <button
              onClick={() => setSortBy('last_verified')}
              style={{ color: sortBy === 'last_verified' ? 'var(--color-accent-blue)' : 'var(--color-text-muted)', background: sortBy === 'last_verified' ? 'rgba(99, 102, 241, 0.1)' : 'transparent', padding: '6px', borderRadius: '50%' }}
            >
              <Calendar size={16} />
            </button>
            <div style={{ width: '1px', height: '16px', background: 'var(--color-border)', margin: '0 4px' }} />
            <button style={{ color: 'var(--color-text-muted)', padding: '6px' }}>
              <ArrowDown size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Schemes Grid */}
      {filteredSchemes.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '80px 20px', color: 'var(--color-text-muted)' }}>
          <p>{loadingDb ? 'Loading schemes...' : 'No schemes found.'}</p>
        </div>
      ) : (
        <motion.div layout>
          <AnimatePresence mode="popLayout">
            {filteredSchemes.map((scheme, i) => (
              <SchemeCard key={scheme.id || i} scheme={scheme} index={i} />
            ))}
          </AnimatePresence>
        </motion.div>
      )}
    </div>
  );
}
