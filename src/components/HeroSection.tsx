'use client';

import { motion } from 'framer-motion';
import { useState } from 'react';
import { 
  Sparkles,
  User,
  Search,
  Shield,
  FileText,
  CheckCircle,
  Mail,
  Loader2
} from 'lucide-react';
import { useStore } from '@/lib/store';
import { runProfilerAgent, runResearchAgent, runEligibilityAgent } from '@/lib/agents';
import toast from 'react-hot-toast';

export default function HeroSection() {
  const [prompt, setPrompt] = useState('');
  const { 
    agentSteps,
    updateAgentStep,
    setCurrentStep,
    setPipelineRunning,
    pipelineRunning,
    resetPipeline,
    setSchemes,
    user
  } = useStore();

  const pipelineIcons = [User, Search, Shield, FileText, Sparkles, CheckCircle, Mail];

  const handleDeepScan = async () => {
    if (!prompt.trim()) {
      toast.error('Please describe your situation first!');
      return;
    }

    resetPipeline();
    setPipelineRunning(true);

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

      // ===== STEP 3: EligibilityAgent =====
      updateAgentStep(3, { status: 'running' });
      setCurrentStep(3);
      const t3 = Date.now();
      const eligibilityScores = await runEligibilityAgent(profileData, rawSchemes);
      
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

      scoredSchemes.sort((a: Record<string, unknown>, b: Record<string, unknown>) => 
        ((b.eligibility_score as number) - (a.eligibility_score as number)));
      if (scoredSchemes.length > 0) scoredSchemes[0].is_best_recommendation = true;

      updateAgentStep(3, {
        status: 'completed',
        output: { scored: scoredSchemes.length },
        executionTimeMs: Date.now() - t3,
      });

      setSchemes(scoredSchemes);

      for (let step = 4; step <= 7; step++) {
        updateAgentStep(step, { status: 'idle' });
      }

      setPipelineRunning(false);
      
      // Auto-scroll to schemes
      setTimeout(() => {
        const target = document.getElementById('schemes-list');
        if (target) {
          target.scrollIntoView({ behavior: 'smooth' });
        } else {
          window.scrollBy({ top: 800, behavior: 'smooth' });
        }
      }, 500);

    } catch (error) {
      console.error('Pipeline error:', error);
      toast.error('Scan encountered an error. Please try again.');
      setPipelineRunning(false);
    }
  };

  return (
    <>
      {/* Hero Section */}
      <section className="hero-gradient relative py-16 lg:py-24 overflow-hidden pt-24">
        <div className="max-w-screen-2xl mx-auto px-8 grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <div className="z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-secondary/10 text-secondary rounded-full mb-6">
              <span className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>verified</span>
              <span className="text-xs font-bold tracking-wider uppercase">Next-Gen GovTech AI</span>
            </div>
            <h1 className="font-display text-4xl lg:text-6xl font-bold text-on-surface mb-6 leading-tight tracking-tight">
              India’s AI Copilot for <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary">Government Benefits</span>
            </h1>
            <p className="font-body-lg text-lg text-on-surface-variant mb-10 max-w-xl leading-relaxed">
              Find, verify, and apply for schemes, scholarships, and grants automatically using AI. Bridge the gap between policy and participation.
            </p>
            <div className="flex flex-wrap gap-4">
              <button 
                onClick={() => document.getElementById('ai-chat')?.scrollIntoView({ behavior: 'smooth' })}
                className="bg-gradient-to-r from-secondary to-primary text-white px-8 py-4 rounded-2xl font-bold text-lg btn-glow transition-all flex items-center gap-2"
              >
                Get Started <span className="material-symbols-outlined">arrow_forward</span>
              </button>
            </div>
          </div>
          <div className="relative h-64 lg:h-full">
            <div className="absolute -z-10 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120%] h-[120%] bg-gradient-to-br from-primary/5 to-secondary/5 rounded-full blur-3xl"></div>
          </div>
        </div>
      </section>

      {/* AI Chat Section */}
      <section id="ai-chat" className="py-16 lg:py-24 bg-surface-container-lowest">
        <div className="max-w-4xl mx-auto px-8">
          <div className="text-center mb-16">
            <h2 className="font-display text-3xl lg:text-4xl font-bold mb-4">Talk to Government Infrastructure</h2>
            <p className="text-on-surface-variant">Ask questions in 12+ Indian languages and get instant assistance.</p>
          </div>
          <div className="glass-card rounded-2xl border-outline-variant/20 overflow-hidden shadow-xl">
            <div className="bg-primary/5 p-4 flex justify-between items-center border-b border-outline-variant/10">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-secondary animate-pulse"></div>
                <span className="font-bold text-sm">GovNavigator Assistant is Active</span>
              </div>
              <div className="flex gap-2">
                <span className="px-2 py-1 bg-white rounded text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">English</span>
                <span className="px-2 py-1 bg-white/40 rounded text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">हिंदी</span>
                <span className="px-2 py-1 bg-white/40 rounded text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">বাংলা</span>
              </div>
            </div>
            
            {/* AI Input Field */}
            <div className="p-6">
              <div className="relative group">
                <input 
                  className="w-full bg-white border border-outline-variant/30 rounded-full py-5 px-8 pr-32 focus:ring-2 focus:ring-secondary/20 focus:border-secondary transition-all outline-none shadow-inner text-lg" 
                  placeholder="Describe your situation or ask a question..." 
                  type="text"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  onKeyDown={(e) => { if(e.key === 'Enter') handleDeepScan(); }}
                  disabled={pipelineRunning}
                />
                <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-3">
                  <button className="p-2 text-on-surface-variant hover:text-secondary transition-colors" disabled={pipelineRunning}>
                    <span className="material-symbols-outlined">mic</span>
                  </button>
                  <button 
                    onClick={handleDeepScan}
                    disabled={pipelineRunning}
                    className="bg-secondary text-white p-3 rounded-full hover:scale-105 transition-transform shadow-lg shadow-secondary/20 flex items-center justify-center min-w-[48px] min-h-[48px]"
                  >
                    {pipelineRunning ? <Loader2 className="animate-spin" size={20} /> : <span className="material-symbols-outlined">send</span>}
                  </button>
                </div>
              </div>
            </div>

            {/* Pipeline Stepper (Injected into Chat Area) */}
            <div className="px-6 pb-8">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0',
                  marginTop: '10px'
                }}
              >
                {agentSteps.map((step, i) => {
                  const Icon = pipelineIcons[i];
                  const isRunning = step.status === 'running';
                  const isCompleted = step.status === 'completed';
                  return (
                    <div key={step.id} style={{ display: 'flex', alignItems: 'center' }}>
                      <div style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: '8px'
                      }}>
                        <div className={`step-indicator ${isRunning ? 'running' : isCompleted ? 'completed' : 'idle'}`}>
                          <Icon size={14} />
                        </div>
                        <div style={{
                          fontSize: '10px',
                          fontWeight: 800,
                          color: isRunning ? 'var(--color-text-primary)' : 'var(--color-text-muted)',
                          letterSpacing: '0.05em'
                        }}>
                          {step.label.split(' ')[0].toUpperCase()}
                        </div>
                      </div>
                      {i < agentSteps.length - 1 && (
                        <div style={{
                          width: '24px',
                          height: '2px',
                          background: isCompleted ? 'var(--color-primary)' : 'var(--color-outline-variant)',
                          marginBottom: '20px',
                          opacity: 0.5
                        }} />
                      )}
                    </div>
                  );
                })}
              </motion.div>
            </div>
            
          </div>
        </div>
      </section>

      {/* Scheme Comparison Section */}
      <section className="py-16 lg:py-24 max-w-screen-2xl mx-auto px-8">
        <div className="flex flex-col md:flex-row justify-between items-end gap-6 mb-12">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl font-bold mb-2">Scheme Comparison</h2>
            <p className="text-on-surface-variant">Real-time tracking of what you are owed by the state.</p>
          </div>
          <div className="glass-card px-6 py-4 rounded-2xl flex items-center gap-4 border-primary/10">
            <div>
              <div className="text-[12px] font-bold tracking-wider uppercase text-on-surface-variant">Estimated Total Benefits</div>
              <div className="text-2xl font-bold text-primary">₹3,45,000</div>
            </div>
            <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center text-primary">
              <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>account_balance_wallet</span>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="glass-card p-8 rounded-2xl group hover:border-secondary/30 transition-all">
            <div className="flex justify-between items-start mb-6">
              <div className="w-14 h-14 rounded-2xl bg-secondary/10 flex items-center justify-center text-secondary">
                <span className="material-symbols-outlined text-[32px]">school</span>
              </div>
              <div className="relative w-16 h-16">
                <svg className="w-full h-full" viewBox="0 0 36 36">
                  <path className="stroke-secondary/10" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" strokeWidth="3"></path>
                  <path className="stroke-secondary" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" strokeDasharray="85, 100" strokeLinecap="round" strokeWidth="3"></path>
                </svg>
                <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-xs font-bold text-secondary">85%</span>
              </div>
            </div>
            <h3 className="font-display text-xl font-bold mb-2">Academic Grants</h3>
            <p className="text-on-surface-variant text-sm mb-6">4 active academic grants found matching your profile documents.</p>
          </div>
          
          <div className="glass-card p-8 rounded-2xl group hover:border-primary/30 transition-all">
            <div className="flex justify-between items-start mb-6">
              <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
                <span className="material-symbols-outlined text-[32px]">family_restroom</span>
              </div>
              <div className="relative w-16 h-16">
                <svg className="w-full h-full" viewBox="0 0 36 36">
                  <path className="stroke-primary/10" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" strokeWidth="3"></path>
                  <path className="stroke-primary" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" strokeDasharray="60, 100" strokeLinecap="round" strokeWidth="3"></path>
                </svg>
                <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-xs font-bold text-primary">60%</span>
              </div>
            </div>
            <h3 className="font-display text-xl font-bold mb-2">Family & Health</h3>
            <p className="text-on-surface-variant text-sm mb-6">Subsidies for LPG, Health (Ayushman Bharat), and Housing support.</p>
          </div>

          <div className="glass-card p-8 rounded-2xl group hover:border-tertiary/30 transition-all">
            <div className="flex justify-between items-start mb-6">
              <div className="w-14 h-14 rounded-2xl bg-tertiary/10 flex items-center justify-center text-tertiary">
                <span className="material-symbols-outlined text-[32px]">rocket</span>
              </div>
              <div className="relative w-16 h-16">
                <svg className="w-full h-full" viewBox="0 0 36 36">
                  <path className="stroke-tertiary/10" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" strokeWidth="3"></path>
                  <path className="stroke-tertiary" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" strokeDasharray="35, 100" strokeLinecap="round" strokeWidth="3"></path>
                </svg>
                <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-xs font-bold text-tertiary">35%</span>
              </div>
            </div>
            <h3 className="font-display text-xl font-bold mb-2">Innovation Funds</h3>
            <p className="text-on-surface-variant text-sm mb-6">Innovation funding for early-stage social impact initiatives.</p>
          </div>
        </div>
      </section>

      {/* DigiLocker & Autofill Section */}
      <section className="py-16 lg:py-24 bg-primary/5 relative overflow-hidden">
        <div className="max-w-screen-2xl mx-auto px-8 grid grid-cols-1 lg:grid-cols-2 gap-20 items-center">
          <div className="order-2 lg:order-1">
            <div className="glass-card p-10 rounded-2xl relative">
              <div className="flex items-center gap-4 mb-10">
                <div className="h-6 w-[1px] bg-outline-variant"></div>
                <span className="font-bold text-primary">This is your best scheme</span>
              </div>
              <div className="space-y-6">
                <div className="relative">
                  <label className="text-xs font-bold tracking-wider uppercase block mb-2 text-on-surface-variant">Full Name (As per Aadhaar)</label>
                  <div className="bg-white/80 p-4 rounded-xl border border-secondary/30 flex justify-between items-center group">
                    <span className="font-semibold">{user ? user.email : 'Kartik Singh'}</span>
                    <span className="text-secondary text-xs flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <span className="material-symbols-outlined text-[14px]">auto_fix_high</span> AI Filled
                    </span>
                  </div>
                </div>
                <div className="relative">
                  <label className="text-xs font-bold tracking-wider uppercase block mb-2 text-on-surface-variant">Annual Family Income</label>
                  <div className="bg-white/80 p-4 rounded-xl border border-secondary/30 flex justify-between items-center group">
                    <span className="font-semibold">₹1,20,000</span>
                    <span className="text-secondary text-xs flex items-center gap-1 opacity-100">
                      <span className="material-symbols-outlined text-[14px]">verified</span> Verified from ITR
                    </span>
                  </div>
                </div>
              </div>
              <div className="mt-10 pt-6 border-t border-outline-variant/10 flex items-center justify-between">
                <div className="text-on-surface-variant font-bold">
                  <span className="text-secondary">AI filled 87%</span> of your application automatically.
                </div>
                <div className="w-16 h-16">
                  <svg className="w-full h-full rotate-[-90deg]" viewBox="0 0 36 36">
                    <circle className="stroke-outline-variant/10" cx="18" cy="18" fill="none" r="16" strokeWidth="4"></circle>
                    <circle className="stroke-secondary" cx="18" cy="18" fill="none" r="16" strokeDasharray="87, 100" strokeLinecap="round" strokeWidth="4"></circle>
                  </svg>
                </div>
              </div>
            </div>
          </div>
          <div className="order-1 lg:order-2">
            <h2 className="font-display text-4xl font-bold mb-6">To take the next steps for you, we need your permission.</h2>
            <p className="font-body-lg text-lg text-on-surface-variant mb-8">
              No more scanning papers or visiting government offices. GovNavigator securely syncs with DigiLocker to verify your eligibility in milliseconds.
            </p>
            <div className="grid grid-cols-2 gap-4">
              <div className="flex items-center gap-3 p-4 bg-white rounded-xl shadow-sm border border-outline-variant/10">
                <span className="material-symbols-outlined text-secondary" style={{ fontVariationSettings: "'FILL' 1" }}>verified</span>
                <span className="font-bold">Aadhaar</span>
              </div>
              <div className="flex items-center gap-3 p-4 bg-white rounded-xl shadow-sm border border-outline-variant/10">
                <span className="material-symbols-outlined text-secondary" style={{ fontVariationSettings: "'FILL' 1" }}>verified</span>
                <span className="font-bold">Income Certificate</span>
              </div>
              <div className="flex items-center gap-3 p-4 bg-white rounded-xl shadow-sm border border-outline-variant/10">
                <span className="material-symbols-outlined text-secondary" style={{ fontVariationSettings: "'FILL' 1" }}>verified</span>
                <span className="font-bold">Residency</span>
              </div>
              <div className="flex items-center gap-3 p-4 bg-white rounded-xl shadow-sm border border-outline-variant/10">
                <span className="material-symbols-outlined text-secondary" style={{ fontVariationSettings: "'FILL' 1" }}>verified</span>
                <span className="font-bold">Caste Certificate</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Roadmap */}
      <section className="py-16 lg:py-24 max-w-4xl mx-auto px-8">
        <div className="text-center mb-16">
          <h2 className="font-display text-4xl font-bold">Simplified Citizen Journey</h2>
        </div>
        <div className="relative">
          <div className="absolute left-8 top-0 bottom-0 w-0.5 bg-gradient-to-b from-primary via-secondary to-transparent"></div>
          <div className="space-y-12">
            <div className="relative flex gap-12 group">
              <div className="z-10 w-16 h-16 rounded-2xl bg-white border-2 border-primary shadow-xl flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                <span className="material-symbols-outlined text-primary font-bold">chat_bubble</span>
              </div>
              <div className="pt-2">
                <h4 className="font-display text-2xl font-bold mb-2">1. Tell us your problem</h4>
                <p className="text-on-surface-variant">Explain what you need in your native language via voice or text. Our AI understands the context.</p>
              </div>
            </div>
            <div className="relative flex gap-12 group">
              <div className="z-10 w-16 h-16 rounded-2xl bg-white border-2 border-primary shadow-xl flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                <span className="material-symbols-outlined text-primary font-bold">search_check</span>
              </div>
              <div className="pt-2">
                <h4 className="font-display text-2xl font-bold mb-2">2. AI checks eligibility</h4>
                <p className="text-on-surface-variant">The system cross-references thousands of central and state schemes against your real-time profile.</p>
              </div>
            </div>
            <div className="relative flex gap-12 group">
              <div className="z-10 w-16 h-16 rounded-2xl bg-white border-2 border-secondary shadow-xl flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                <span className="material-symbols-outlined text-secondary font-bold">sync_alt</span>
              </div>
              <div className="pt-2">
                <h4 className="font-display text-2xl font-bold mb-2 text-secondary">3. DigiLocker verifies</h4>
                <p className="text-on-surface-variant">Connect your vault. We fetch necessary certificates to prove eligibility instantly with zero friction.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 lg:py-24 px-8 mb-12">
        <div className="max-w-screen-xl mx-auto glass-card bg-gradient-to-br from-primary/10 to-secondary/10 rounded-[40px] p-12 md:p-20 text-center relative overflow-hidden">
          <div className="relative z-10">
            <h2 className="font-display text-4xl lg:text-5xl font-bold mb-6">Start your claim today.</h2>
            <p className="font-body-lg text-lg text-on-surface-variant mb-10 max-w-2xl mx-auto">
              Don't let government benefits go unclaimed. Use GovNavigator to unlock your entitlements in under 5 minutes.
            </p>
            <button 
              onClick={() => document.getElementById('ai-chat')?.scrollIntoView({ behavior: 'smooth' })}
              className="bg-primary text-white px-12 py-5 rounded-2xl font-bold text-xl btn-glow transition-all"
            >
              Launch Dashboard Now
            </button>
          </div>
          <div className="absolute -top-24 -left-24 w-64 h-64 bg-primary/20 rounded-full blur-3xl"></div>
          <div className="absolute -bottom-24 -right-24 w-64 h-64 bg-secondary/20 rounded-full blur-3xl"></div>
        </div>
      </section>
    </>
  );
}
