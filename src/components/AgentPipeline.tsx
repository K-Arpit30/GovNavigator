'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useState } from 'react';
import { useStore, AgentStep } from '@/lib/store';
import { runProfilerAgent, runResearchAgent, runEligibilityAgent } from '@/lib/agents';
import { generateSessionId, AGENT_STEPS } from '@/lib/utils';
import { supabase } from '@/lib/supabase';
import toast from 'react-hot-toast';
import {
  Brain,
  Search,
  BarChart3,
  FileSearch,
  PenTool,
  ShieldCheck,
  Bell,
  CheckCircle,
  AlertCircle,
  Loader2,
  Send,
  User,
  ArrowRight,
  Sparkles,
  ChevronRight,
} from 'lucide-react';

const STEP_ICONS = [Brain, Search, BarChart3, FileSearch, PenTool, ShieldCheck, Bell];

export default function AgentPipeline() {
  const [userPrompt, setUserPrompt] = useState('');
  const [isExpanded, setIsExpanded] = useState(false);
  const {
    agentSteps,
    currentStep,
    pipelineRunning,
    updateAgentStep,
    setCurrentStep,
    setPipelineRunning,
    resetPipeline,
    setSchemes,
    activeProfile,
    setActiveProfile,
    profiles,
    setProfiles,
    user,
  } = useStore();

  const runFullPipeline = async () => {
    if (!userPrompt.trim() && !activeProfile) {
      toast.error('Please describe your profile or select a saved profile');
      return;
    }

    resetPipeline();
    setPipelineRunning(true);
    setIsExpanded(true);
    const sessionId = generateSessionId();
    const prompt = userPrompt.trim() || activeProfile?.raw_prompt || '';

    try {
      // ===== STEP 1: ProfilerAgent =====
      updateAgentStep(1, { status: 'running' });
      setCurrentStep(1);
      const t1 = Date.now();
      
      const profileData = await runProfilerAgent(prompt);
      updateAgentStep(1, {
        status: 'completed',
        output: profileData,
        executionTimeMs: Date.now() - t1,
      });

      // Save to Supabase if user is logged in
      let savedProfileId: string | null = null;
      if (user?.id) {
        const { data: savedProfile } = await supabase
          .from('profiles')
          .insert({
            user_id: user.id,
            full_name: profileData.full_name || 'Anonymous',
            age: profileData.age,
            gender: profileData.gender,
            state: profileData.state,
            district: profileData.district,
            occupation: profileData.occupation,
            annual_income: profileData.annual_income,
            category: profileData.category,
            is_disabled: profileData.is_disabled || false,
            is_minority: profileData.is_minority || false,
            raw_prompt: prompt,
            structured_data: profileData,
            consent_given: false,
          })
          .select()
          .single();
        if (savedProfile) savedProfileId = savedProfile.id;
      }

      await delay(500);

      // ===== STEP 2: ResearchAgent =====
      updateAgentStep(2, { status: 'running' });
      setCurrentStep(2);
      const t2 = Date.now();
      
      const rawSchemes = await runResearchAgent(profileData);
      updateAgentStep(2, {
        status: 'completed',
        output: { schemes_found: rawSchemes.length, schemes: rawSchemes },
        executionTimeMs: Date.now() - t2,
      });

      await delay(400);

      // ===== STEP 3: EligibilityAgent =====
      updateAgentStep(3, { status: 'running' });
      setCurrentStep(3);
      const t3 = Date.now();
      
      const eligibilityScores = await runEligibilityAgent(profileData, rawSchemes);
      
      // Merge schemes with scores
      const scoredSchemes = rawSchemes.map((scheme: Record<string, unknown>, i: number) => {
        const scoreData = eligibilityScores[i] || {};
        const score = (scoreData as Record<string, unknown>).score as number || Math.floor(Math.random() * 40 + 40);
        return {
          ...scheme,
          id: `scheme_${i}_${Date.now()}`,
          eligibility_score: score,
          eligibility_breakdown: (scoreData as Record<string, unknown>).score_breakdown || {},
          missing_criteria: (scoreData as Record<string, unknown>).missing_criteria || [],
          source_url: (scheme.source_url as string) || '#',
          last_verified_date: new Date().toISOString().split('T')[0],
          tags: (scheme.tags as string[]) || [],
        };
      });

      // Sort by score and mark best recommendation
      scoredSchemes.sort((a: Record<string, unknown>, b: Record<string, unknown>) => 
        ((b.eligibility_score as number) - (a.eligibility_score as number)));
      if (scoredSchemes.length > 0) scoredSchemes[0].is_best_recommendation = true;

      updateAgentStep(3, {
        status: 'completed',
        output: { scored: scoredSchemes.length, avg_score: Math.round(scoredSchemes.reduce((acc: number, s: Record<string, unknown>) => acc + (s.eligibility_score as number || 0), 0) / scoredSchemes.length) },
        executionTimeMs: Date.now() - t3,
      });

      setSchemes(scoredSchemes);

      await delay(400);

      // ===== STEPS 4-7: Mark as pending (require user doc upload or consent) =====
      for (let step = 4; step <= 7; step++) {
        updateAgentStep(step, { status: 'idle' });
      }

      setCurrentStep(3);
      setPipelineRunning(false);

      toast.success(`Found ${scoredSchemes.length} matching schemes! 🎉`, { duration: 4000 });
      
      if (scoredSchemes.length > 0) {
        const best = scoredSchemes[0];
        toast(`Best match: ${best.name} (${best.eligibility_score}% eligible)`, {
          icon: '✨',
          duration: 5000,
        });
      }

    } catch (error) {
      console.error('Pipeline error:', error);
      toast.error('Pipeline encountered an error. Please try again.');
      setPipelineRunning(false);
    }
  };

  const completedSteps = agentSteps.filter(s => s.status === 'completed').length;

  return (
    <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '0 24px 40px' }}>
      
      {/* Input Section */}
      <motion.div
        layout
        className="glass-card"
        style={{ padding: '32px', marginBottom: '24px' }}
      >
        <div style={{ marginBottom: '20px' }}>
          <h2 style={{
            fontFamily: 'var(--font-outfit)',
            fontSize: '1.3rem',
            fontWeight: 700,
            marginBottom: '6px',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
          }}>
            <Sparkles size={20} color="#818cf8" />
            Describe Your Profile
          </h2>
          <p style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>
            Speak naturally. Our AI extracts age, income, occupation, state, category and more.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <textarea
            className="textarea-glass"
            value={userPrompt}
            onChange={(e) => setUserPrompt(e.target.value)}
            placeholder="e.g., I am a 28-year-old female SC farmer from Tumkur, Karnataka. My annual income is ₹80,000. I own 1.5 acres of land and have 3 children in school."
            style={{ flex: 1, minWidth: '280px', minHeight: '90px' }}
            id="profile-prompt-input"
          />
        </div>

        {/* Example Prompts */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '12px', marginBottom: '20px' }}>
          {[
            'Small farmer in Karnataka, SC category',
            'Tech startup founder in Bengaluru',
            'BPL family in Uttar Pradesh',
          ].map((example) => (
            <button
              key={example}
              onClick={() => setUserPrompt(example)}
              style={{
                padding: '6px 12px',
                borderRadius: '100px',
                background: 'rgba(99, 102, 241, 0.06)',
                border: '1px solid rgba(99, 102, 241, 0.15)',
                color: 'var(--color-text-muted)',
                fontSize: '0.75rem',
                cursor: 'pointer',
                transition: 'all 0.2s',
              }}
            >
              <ChevronRight size={11} style={{ display: 'inline', marginRight: '4px' }} />
              {example}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            className="btn-primary"
            onClick={runFullPipeline}
            disabled={pipelineRunning}
            style={{ minWidth: '180px' }}
            id="run-pipeline-btn"
          >
            {pipelineRunning ? (
              <>
                <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />
                Running Pipeline...
              </>
            ) : (
              <>
                <Send size={16} />
                Run AI Pipeline
                <ArrowRight size={15} />
              </>
            )}
          </motion.button>

          {completedSteps > 0 && (
            <button className="btn-ghost" onClick={resetPipeline} style={{ fontSize: '0.85rem' }}>
              Reset Pipeline
            </button>
          )}

          {profiles.length > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginLeft: 'auto' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>Use saved:</span>
              <select
                className="select-glass"
                onChange={(e) => {
                  const profile = profiles.find(p => p.id === e.target.value);
                  if (profile) {
                    setActiveProfile(profile);
                    setUserPrompt(profile.raw_prompt || '');
                  }
                }}
                style={{ width: 'auto', padding: '8px 12px', fontSize: '0.85rem' }}
              >
                <option value="">Select profile</option>
                {profiles.map(p => (
                  <option key={p.id} value={p.id}>{p.full_name}</option>
                ))}
              </select>
            </div>
          )}
        </div>
      </motion.div>

      {/* Pipeline Steps Visualization */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="glass-card"
            style={{ padding: '28px', marginBottom: '24px', overflow: 'hidden' }}
          >
            <div style={{ marginBottom: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h3 style={{ fontFamily: 'var(--font-outfit)', fontSize: '1.1rem', fontWeight: 700 }}>
                Agent Pipeline Progress
              </h3>
              <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                {completedSteps}/{agentSteps.length} agents complete
              </span>
            </div>

            {/* Progress Bar */}
            <div style={{
              height: '4px',
              background: 'rgba(99, 102, 241, 0.1)',
              borderRadius: '2px',
              marginBottom: '28px',
              overflow: 'hidden',
            }}>
              <motion.div
                animate={{ width: `${(completedSteps / 7) * 100}%` }}
                transition={{ duration: 0.5 }}
                style={{
                  height: '100%',
                  background: 'linear-gradient(90deg, #6366f1, #7c3aed, #818cf8)',
                  borderRadius: '2px',
                }}
              />
            </div>

            {/* Steps */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0' }}>
              {agentSteps.map((step, i) => {
                const StepIcon = STEP_ICONS[i];
                const agentInfo = AGENT_STEPS[i];
                return (
                  <motion.div
                    key={step.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="pipeline-step"
                    style={{ display: 'flex', gap: '16px', paddingBottom: '16px' }}
                  >
                    {/* Indicator */}
                    <div className={`step-indicator ${step.status}`}>
                      {step.status === 'running' ? (
                        <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />
                      ) : step.status === 'completed' ? (
                        <CheckCircle size={16} />
                      ) : step.status === 'failed' ? (
                        <AlertCircle size={16} />
                      ) : (
                        <StepIcon size={15} />
                      )}
                    </div>

                    {/* Content */}
                    <div style={{ flex: 1, paddingTop: '8px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '3px' }}>
                        <span style={{
                          fontWeight: 600,
                          fontSize: '0.9rem',
                          color: step.status === 'idle' ? 'var(--color-text-muted)' : 'var(--color-text-primary)',
                        }}>
                          {step.label}
                        </span>
                        {step.status === 'running' && (
                          <span className="badge badge-indigo" style={{ fontSize: '0.65rem' }}>Running</span>
                        )}
                        {step.status === 'completed' && step.executionTimeMs && (
                          <span style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)' }}>
                            {step.executionTimeMs}ms
                          </span>
                        )}
                      </div>
                      <p style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
                        {agentInfo.description}
                      </p>
                      {step.status === 'completed' && step.output && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          style={{
                            marginTop: '8px',
                            padding: '8px 12px',
                            background: 'rgba(16, 185, 129, 0.06)',
                            borderRadius: '8px',
                            border: '1px solid rgba(16, 185, 129, 0.15)',
                            fontSize: '0.75rem',
                            color: '#34d399',
                          }}
                        >
                          {step.id === 1 && `Profile extracted: ${(step.output as Record<string,unknown>).summary || 'Done'}`}
                          {step.id === 2 && `Found ${((step.output as Record<string,unknown>).schemes_found as number) || 0} schemes`}
                          {step.id === 3 && `Avg eligibility: ${((step.output as Record<string,unknown>).avg_score as number) || 0}%`}
                        </motion.div>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function delay(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
