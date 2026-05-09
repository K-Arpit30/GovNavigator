import { create } from 'zustand';
import { supabase } from '@/lib/supabase';

export type AgentStep = {
  id: number;
  name: string;
  label: string;
  status: 'idle' | 'running' | 'completed' | 'failed';
  output?: Record<string, unknown>;
  error?: string;
  executionTimeMs?: number;
};

export type Profile = {
  id: string;
  full_name: string;
  age?: number;
  gender?: string;
  state?: string;
  district?: string;
  occupation?: string;
  annual_income?: number;
  category?: string;
  is_disabled: boolean;
  is_minority: boolean;
  raw_prompt?: string;
  structured_data?: Record<string, unknown>;
  consent_given: boolean;
  is_primary: boolean;
  relationship?: string;
  created_at: string;
};

export type Scheme = {
  id: string;
  name: string;
  description: string;
  category: string;
  ministry?: string;
  eligibility_criteria: Record<string, unknown>;
  benefits: string;
  application_url?: string;
  source_url: string;
  last_verified_date: string;
  deadline?: string;
  state_specific?: string;
  tags: string[];
  eligibility_score?: number;
  eligibility_breakdown?: Record<string, number>;
  match_reason?: string;
  is_best_recommendation?: boolean;
  checklist?: string[];
  positives?: string[];
  hurdles?: string[];
};

export type Application = {
  id: string;
  profile_id: string;
  scheme_id: string;
  eligibility_score: number;
  status: 'draft' | 'submitted' | 'under_review' | 'approved' | 'rejected';
  drafted_content?: string;
  documents_uploaded: string[];
  validator_flags: string[];
  submission_date?: string;
  deadline?: string;
  created_at: string;
};

export type Dispute = {
  id: string;
  scheme_name: string;
  issue: string;
  status: 'pending' | 'in_progress' | 'resolved';
  last_update: string;
  next_follow_up: string;
};

type GovNavigatorState = {
  // Auth
  user: { id: string; email: string } | null;
  setUser: (user: { id: string; email: string } | null) => void;

  // Profiles
  profiles: Profile[];
  activeProfile: Profile | null;
  setProfiles: (profiles: Profile[]) => void;
  setActiveProfile: (profile: Profile | null) => void;

  // Schemes
  schemes: Scheme[];
  filteredSchemes: Scheme[];
  activeCategory: string;
  sortBy: 'eligibility_score' | 'last_verified' | 'alphabetical';
  searchQuery: string;
  setSchemes: (schemes: Scheme[]) => void;
  setFilteredSchemes: (schemes: Scheme[]) => void;
  setActiveCategory: (category: string) => void;
  setSortBy: (sort: 'eligibility_score' | 'last_verified' | 'alphabetical') => void;
  setSearchQuery: (query: string) => void;

  // Agent Pipeline
  agentSteps: AgentStep[];
  currentStep: number;
  pipelineRunning: boolean;
  pipelineSessionId: string | null;
  updateAgentStep: (stepId: number, update: Partial<AgentStep>) => void;
  setCurrentStep: (step: number) => void;
  setPipelineRunning: (running: boolean) => void;
  resetPipeline: () => void;

  // Applications & Disputes
  applications: Application[];
  setApplications: (apps: Application[]) => void;
  addApplication: (app: Application) => void;
  activeDisputes: Dispute[];
  addDispute: (dispute: Dispute) => void;
  resolveDispute: (id: string) => void;

  // UI State
  showProfileModal: boolean;
  showConsentModal: boolean;
  showApplyModal: boolean;
  showAuthModal: boolean;
  selectedScheme: Scheme | null;
  setShowProfileModal: (show: boolean) => void;
  setShowConsentModal: (show: boolean) => void;
  setShowApplyModal: (show: boolean) => void;
  setShowAuthModal: (show: boolean) => void;
  setSelectedScheme: (scheme: Scheme | null) => void;
};

const INITIAL_AGENT_STEPS: AgentStep[] = [
  { id: 1, name: 'ProfilerAgent', label: 'Profile Analysis', status: 'idle' },
  { id: 2, name: 'ResearchAgent', label: 'Scheme Research', status: 'idle' },
  { id: 3, name: 'EligibilityAgent', label: 'Eligibility Scoring', status: 'idle' },
  { id: 4, name: 'DocumentAgent', label: 'Document Extraction', status: 'idle' },
  { id: 5, name: 'DraftingAgent', label: 'Form Drafting', status: 'idle' },
  { id: 6, name: 'ValidatorAgent', label: 'Validation Check', status: 'idle' },
  { id: 7, name: 'TrackerAgent', label: 'Tracking Setup', status: 'idle' },
];

export const useStore = create<GovNavigatorState>((set) => ({
  // Auth
  user: null,
  setUser: (user) => set({ user }),

  // Profiles
  profiles: [],
  activeProfile: null,
  setProfiles: (profiles) => set({ profiles }),
  setActiveProfile: (profile) => set({ activeProfile: profile }),

  // Schemes
  schemes: [],
  filteredSchemes: [],
  activeCategory: 'all',
  sortBy: 'eligibility_score',
  searchQuery: '',
  setSchemes: (schemes) => set({ schemes, filteredSchemes: schemes }),
  setFilteredSchemes: (filteredSchemes) => set({ filteredSchemes }),
  setActiveCategory: (activeCategory) => set({ activeCategory }),
  setSortBy: (sortBy) => set({ sortBy }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),

  // Agent Pipeline
  agentSteps: INITIAL_AGENT_STEPS,
  currentStep: 0,
  pipelineRunning: false,
  pipelineSessionId: null,
  updateAgentStep: (stepId, update) =>
    set((state) => ({
      agentSteps: state.agentSteps.map((step) =>
        step.id === stepId ? { ...step, ...update } : step
      ),
    })),
  setCurrentStep: (currentStep) => set({ currentStep }),
  setPipelineRunning: (pipelineRunning) => set({ pipelineRunning }),
  resetPipeline: () =>
    set({
      agentSteps: INITIAL_AGENT_STEPS,
      currentStep: 0,
      pipelineRunning: false,
      pipelineSessionId: null,
    }),

  // Applications & Disputes
  applications: [],
  setApplications: (applications) => set({ applications }),
  addApplication: (app) => set((state) => ({ applications: [...state.applications, app] })),
  activeDisputes: [],
  addDispute: (dispute) => set((state) => ({ activeDisputes: [...state.activeDisputes, dispute] })),
  resolveDispute: (id) => set((state) => ({
    activeDisputes: state.activeDisputes.map(d => d.id === id ? { ...d, status: 'resolved' as const } : d)
  })),

  // UI State
  showProfileModal: false,
  showConsentModal: false,
  showApplyModal: false,
  showAuthModal: false,
  selectedScheme: null,
  setShowProfileModal: (showProfileModal) => set({ showProfileModal }),
  setShowConsentModal: (showConsentModal) => set({ showConsentModal }),
  setShowApplyModal: (showApplyModal) => set({ showApplyModal }),
  setShowAuthModal: (showAuthModal) => set({ showAuthModal }),
  setSelectedScheme: (selectedScheme) => set({ selectedScheme }),
}));
