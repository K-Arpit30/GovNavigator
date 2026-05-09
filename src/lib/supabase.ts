import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          user_id: string;
          full_name: string;
          age: number | null;
          gender: string | null;
          state: string | null;
          district: string | null;
          occupation: string | null;
          annual_income: number | null;
          category: string | null; // SC/ST/OBC/General
          is_disabled: boolean;
          is_minority: boolean;
          raw_prompt: string | null;
          structured_data: Record<string, unknown> | null;
          consent_given: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['profiles']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['profiles']['Insert']>;
      };
      schemes: {
        Row: {
          id: string;
          name: string;
          description: string;
          category: string;
          ministry: string | null;
          eligibility_criteria: Record<string, unknown>;
          benefits: string;
          application_url: string | null;
          source_url: string;
          last_verified_date: string;
          deadline: string | null;
          state_specific: string | null;
          tags: string[];
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['schemes']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['schemes']['Insert']>;
      };
      applications: {
        Row: {
          id: string;
          user_id: string;
          profile_id: string;
          scheme_id: string;
          eligibility_score: number;
          status: 'draft' | 'submitted' | 'under_review' | 'approved' | 'rejected';
          drafted_content: string | null;
          documents_uploaded: string[];
          validator_flags: string[];
          submission_date: string | null;
          deadline: string | null;
          agent_logs: Record<string, unknown>[];
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['applications']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['applications']['Insert']>;
      };
      agent_logs: {
        Row: {
          id: string;
          session_id: string;
          user_id: string;
          agent_name: string;
          step_number: number;
          input: Record<string, unknown>;
          output: Record<string, unknown>;
          status: 'running' | 'completed' | 'failed';
          execution_time_ms: number | null;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['agent_logs']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['agent_logs']['Insert']>;
      };
    };
  };
};
