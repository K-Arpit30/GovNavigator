'use client';

import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell, PieChart, Pie, RadialBarChart, RadialBar, Legend
} from 'recharts';
import { useStore } from '@/lib/store';
import { TrendingUp, ShieldCheck, Activity, Award, CheckCircle2, AlertCircle } from 'lucide-react';

export default function AnalyticsDashboard() {
  const { filteredSchemes, activeProfile } = useStore();
  const [isMounted, setIsMounted] = React.useState(false);

  React.useEffect(() => {
    setIsMounted(true);
  }, []);

  // 1. Mock/Real Data: Application stages
  const stageData = [
    { name: 'Research', value: filteredSchemes.length > 0 ? 100 : 0, fill: 'var(--color-emerald)' },
    { name: 'Eligibility', value: filteredSchemes.length > 0 ? 85 : 0, fill: 'var(--color-accent-blue)' },
    { name: 'Drafting', value: 0, fill: 'var(--color-accent-blue)' },
    { name: 'Submitted', value: 0, fill: 'var(--color-border)' },
  ];

  // 2. Mock/Real Data: Savings Potential
  const savingsData = [
    { month: 'Jan', savings: 0 },
    { month: 'Feb', savings: 1200 },
    { month: 'Mar', savings: 3500 },
    { month: 'Apr', savings: 7800 },
    { month: 'May', savings: 12500 },
  ];

  // 3. Welfare Coverage Score
  const coverageScore = useMemo(() => {
    if (!filteredSchemes.length) return 0;
    const highMatch = filteredSchemes.filter(s => (s.eligibility_score || 0) >= 80).length;
    return Math.min(100, Math.round((highMatch / filteredSchemes.length) * 100));
  }, [filteredSchemes]);

  const scoreData = [{ name: 'Score', value: coverageScore, fill: 'var(--color-emerald)' }];

  if (!isMounted || filteredSchemes.length === 0) return null;

  return (
    <section id="analytics" className="py-20 px-6 bg-[var(--color-bg-secondary)] relative overflow-hidden">
      {/* Decorative background elements */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-[var(--color-emerald)] opacity-[0.03] blur-[120px] rounded-full -translate-y-1/2 translate-x-1/2" />
      <div className="absolute bottom-0 left-0 w-80 h-80 bg-[var(--color-accent-blue)] opacity-[0.03] blur-[100px] rounded-full translate-y-1/2 -translate-x-1/2" />

      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <div className="h-[2px] w-8 bg-[var(--color-emerald)]" />
              <span className="text-[10px] font-bold tracking-[0.2em] text-[var(--color-emerald)] uppercase">Insights & Metrics</span>
            </div>
            <h2 className="text-4xl md:text-5xl font-display font-black text-[var(--color-text-primary)] leading-tight italic">
              GOVERNANCE <span className="text-stroke text-transparent">PULSE</span>
            </h2>
          </div>
          
          <div className="flex items-center gap-4 bg-[var(--color-bg-card)] border border-[var(--color-border)] p-4 rounded-xl backdrop-blur-md">
            <div className="w-12 h-12 rounded-full bg-[var(--color-emerald)] flex items-center justify-center text-[var(--color-bg-primary)]">
              <Award size={24} />
            </div>
            <div>
              <p className="text-[10px] font-bold text-[var(--color-text-muted)] uppercase tracking-wider">Citizen Trust Score</p>
              <p className="text-xl font-display font-black text-[var(--color-text-primary)] tracking-tighter">742 <span className="text-xs text-[var(--color-emerald)] ml-1">Excellent</span></p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Eligibility Coverage Gauge */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="glass-card p-8 flex flex-col items-center justify-center relative min-h-[350px]"
          >
            <h3 className="text-sm font-bold text-[var(--color-text-muted)] uppercase tracking-widest mb-4 flex items-center gap-2">
              <ShieldCheck size={16} /> Eligibility Coverage
            </h3>
            <div className="w-full h-64 relative">
              <ResponsiveContainer width="100%" height="100%">
                <RadialBarChart 
                  cx="50%" cy="50%" innerRadius="70%" outerRadius="100%" 
                  barSize={20} data={scoreData} startAngle={180} endAngle={0}
                >
                  <RadialBar
                    background
                    dataKey="value"
                    cornerRadius={30}
                  />
                </RadialBarChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pt-16">
                <span className="text-6xl font-display font-black text-[var(--color-text-primary)] tracking-tighter">{coverageScore}%</span>
                <span className="text-[10px] font-bold text-[var(--color-emerald)] uppercase tracking-[0.2em]">High Match</span>
              </div>
            </div>
            <p className="text-center text-xs text-[var(--color-text-muted)] mt-2 leading-relaxed">
              Based on your profile, you are eligible for <span className="text-[var(--color-text-primary)] font-bold">{filteredSchemes.length}</span> schemes with an 80%+ match rate.
            </p>
          </motion.div>

          {/* Application stages funnel */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="glass-card p-8 lg:col-span-2 flex flex-col"
          >
            <h3 className="text-sm font-bold text-[var(--color-text-muted)] uppercase tracking-widest mb-8 flex items-center gap-2">
              <Activity size={16} /> Application Lifecycle
            </h3>
            <div className="flex-1 min-h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stageData} layout="vertical" margin={{ left: -20, right: 30 }}>
                  <XAxis type="number" hide />
                  <YAxis 
                    dataKey="name" 
                    type="category" 
                    axisLine={false} 
                    tickLine={false}
                    tick={{ fill: 'var(--color-text-muted)', fontSize: 11, fontWeight: 700 }}
                    width={100}
                  />
                  <Tooltip 
                    cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                    contentStyle={{ background: 'var(--color-bg-card)', border: '1px solid var(--color-border)', borderRadius: '8px' }}
                  />
                  <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={24}>
                    {stageData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-8 pt-8 border-t border-[var(--color-border)]">
              {stageData.map((s, i) => (
                <div key={i}>
                  <p className="text-[9px] font-bold text-[var(--color-text-muted)] uppercase tracking-wider mb-1">{s.name}</p>
                  <p className="text-xl font-display font-black text-[var(--color-text-primary)]">{s.value}%</p>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Savings Potential Chart */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="glass-card p-8 lg:col-span-2 flex flex-col"
          >
            <h3 className="text-sm font-bold text-[var(--color-text-muted)] uppercase tracking-widest mb-8 flex items-center gap-2">
              <TrendingUp size={16} /> Cumulative Savings Potential
            </h3>
            <div className="flex-1 min-h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={savingsData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorSavings" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--color-emerald)" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="var(--color-emerald)" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                  <XAxis 
                    dataKey="month" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: 'var(--color-text-muted)', fontSize: 10, fontWeight: 700 }}
                  />
                  <YAxis 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: 'var(--color-text-muted)', fontSize: 10, fontWeight: 700 }}
                    tickFormatter={(val) => `₹${val/1000}k`}
                  />
                  <Tooltip 
                    contentStyle={{ background: 'var(--color-bg-card)', border: '1px solid var(--color-border)', borderRadius: '8px' }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="savings" 
                    stroke="var(--color-emerald)" 
                    strokeWidth={4}
                    fillOpacity={1} 
                    fill="url(#colorSavings)" 
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </motion.div>

          {/* Action Center - Smart Governance Recommendations */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.3 }}
            className="glass-card p-8 flex flex-col bg-gradient-to-br from-[var(--color-bg-card)] to-[var(--color-bg-secondary)]"
          >
            <h3 className="text-sm font-bold text-[var(--color-text-muted)] uppercase tracking-widest mb-6">Action Center</h3>
            <div className="space-y-4">
              <div className="p-4 bg-[var(--color-bg-secondary)] border border-[var(--color-border)] rounded-xl flex gap-4 hover:border-[var(--color-emerald)] transition-colors cursor-pointer group">
                <div className="w-10 h-10 rounded-full bg-[var(--color-emerald)]/10 flex items-center justify-center text-[var(--color-emerald)] group-hover:bg-[var(--color-emerald)] group-hover:text-[var(--color-bg-primary)] transition-all">
                  <CheckCircle2 size={20} />
                </div>
                <div>
                  <p className="text-xs font-bold text-[var(--color-text-primary)]">Verify Aadhaar</p>
                  <p className="text-[10px] text-[var(--color-text-muted)] leading-relaxed">Unlocks 3 agriculture schemes & direct benefit transfer.</p>
                </div>
              </div>

              <div className="p-4 bg-[var(--color-bg-secondary)] border border-[var(--color-border)] rounded-xl flex gap-4 hover:border-[var(--color-accent-blue)] transition-colors cursor-pointer group">
                <div className="w-10 h-10 rounded-full bg-[var(--color-accent-blue)]/10 flex items-center justify-center text-[var(--color-accent-blue)] group-hover:bg-[var(--color-accent-blue)] group-hover:text-[var(--color-bg-primary)] transition-all">
                  <Activity size={20} />
                </div>
                <div>
                  <p className="text-xs font-bold text-[var(--color-text-primary)]">Update Income Data</p>
                  <p className="text-[10px] text-[var(--color-text-muted)] leading-relaxed">Required for PM-Kisan eligibility verification.</p>
                </div>
              </div>

              <div className="p-4 bg-[var(--color-bg-secondary)] border border-[var(--color-border)] rounded-xl flex gap-4 border-dashed opacity-60 grayscale">
                <div className="w-10 h-10 rounded-full bg-[var(--color-border)] flex items-center justify-center text-[var(--color-text-muted)]">
                  <AlertCircle size={20} />
                </div>
                <div>
                  <p className="text-xs font-bold text-[var(--color-text-muted)]">E-KYC Complete</p>
                  <p className="text-[10px] text-[var(--color-text-muted)] leading-relaxed italic">Completed via Sandbox API.</p>
                </div>
              </div>
            </div>

            <button className="btn-primary w-full mt-auto py-3 text-xs tracking-[0.2em] uppercase font-black">
              Optimize Benefits
            </button>
          </motion.div>

        </div>
      </div>
    </section>
  );
}
