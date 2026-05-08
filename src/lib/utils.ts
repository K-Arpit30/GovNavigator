import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number): string {
  if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(1)}Cr`;
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(1)}L`;
  if (amount >= 1000) return `₹${(amount / 1000).toFixed(0)}K`;
  return `₹${amount}`;
}

export function formatDate(date: string | Date): string {
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date));
}

export function getEligibilityColor(score: number): string {
  if (score >= 80) return '#10b981'; // green
  if (score >= 60) return '#f59e0b'; // yellow
  if (score >= 40) return '#f97316'; // orange
  return '#ef4444'; // red
}

export function getEligibilityLabel(score: number): string {
  if (score >= 80) return 'Highly Eligible';
  if (score >= 60) return 'Likely Eligible';
  if (score >= 40) return 'Partially Eligible';
  return 'Low Eligibility';
}

export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength) + '...';
}

export function generateSessionId(): string {
  return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

export const CATEGORIES = [
  { id: 'all', label: 'All Schemes', icon: '🏛️' },
  { id: 'welfare', label: 'Welfare', icon: '🤝' },
  { id: 'finance', label: 'Finance', icon: '💰' },
  { id: 'health', label: 'Health', icon: '🏥' },
  { id: 'agriculture', label: 'Agriculture', icon: '🌾' },
  { id: 'education', label: 'Education', icon: '📚' },
  { id: 'startup', label: 'Startup', icon: '🚀' },
];

export const AGENT_STEPS = [
  { id: 1, name: 'ProfilerAgent', label: 'Profile Analysis', description: 'Converting your information into structured demographic data' },
  { id: 2, name: 'ResearchAgent', label: 'Scheme Research', description: 'Searching official portals for matching schemes' },
  { id: 3, name: 'EligibilityAgent', label: 'Eligibility Scoring', description: 'Scoring each scheme against your profile (0-100)' },
  { id: 4, name: 'DocumentAgent', label: 'Document Extraction', description: 'OCR extraction from your uploaded documents' },
  { id: 5, name: 'DraftingAgent', label: 'Form Drafting', description: 'Generating pre-filled application forms' },
  { id: 6, name: 'ValidatorAgent', label: 'Validation Check', description: 'Auditing for missing documents or inconsistencies' },
  { id: 7, name: 'TrackerAgent', label: 'Tracking Setup', description: 'Setting up deadline reminders and submission tracking' },
];
