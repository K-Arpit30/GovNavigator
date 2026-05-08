-- GovNavigator Database Schema
-- Run this in your Supabase SQL Editor

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "vector";

-- ============================================
-- PROFILES TABLE (Beneficiary Profiles)
-- ============================================
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  age INTEGER,
  gender TEXT CHECK (gender IN ('male', 'female', 'other', 'prefer_not_to_say')),
  state TEXT,
  district TEXT,
  occupation TEXT,
  annual_income NUMERIC,
  category TEXT CHECK (category IN ('general', 'sc', 'st', 'obc', 'ews')),
  is_disabled BOOLEAN DEFAULT FALSE,
  is_minority BOOLEAN DEFAULT FALSE,
  raw_prompt TEXT,
  structured_data JSONB,
  consent_given BOOLEAN DEFAULT FALSE,
  is_primary BOOLEAN DEFAULT FALSE,
  relationship TEXT, -- self, spouse, child, parent, etc.
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- SCHEMES TABLE (Government Schemes)
-- ============================================
CREATE TABLE IF NOT EXISTS schemes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL, -- welfare, finance, health, agriculture, education, startup
  ministry TEXT,
  eligibility_criteria JSONB DEFAULT '{}',
  benefits TEXT NOT NULL,
  application_url TEXT,
  source_url TEXT NOT NULL,
  last_verified_date DATE NOT NULL,
  deadline DATE,
  state_specific TEXT, -- NULL means central/national scheme
  tags TEXT[] DEFAULT '{}',
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- APPLICATIONS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS applications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  profile_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  scheme_id UUID REFERENCES schemes(id) ON DELETE CASCADE,
  eligibility_score INTEGER DEFAULT 0 CHECK (eligibility_score >= 0 AND eligibility_score <= 100),
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'submitted', 'under_review', 'approved', 'rejected')),
  drafted_content TEXT,
  documents_uploaded TEXT[] DEFAULT '{}',
  validator_flags TEXT[] DEFAULT '{}',
  submission_date TIMESTAMPTZ,
  deadline TIMESTAMPTZ,
  agent_logs JSONB[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- AGENT_LOGS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS agent_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id UUID NOT NULL DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  agent_name TEXT NOT NULL,
  step_number INTEGER NOT NULL,
  input JSONB DEFAULT '{}',
  output JSONB DEFAULT '{}',
  status TEXT DEFAULT 'running' CHECK (status IN ('running', 'completed', 'failed')),
  execution_time_ms INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- DOCUMENTS TABLE (OCR processed docs)
-- ============================================
CREATE TABLE IF NOT EXISTS documents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  profile_id UUID REFERENCES profiles(id),
  doc_type TEXT NOT NULL, -- aadhaar, pan, income_certificate, caste_certificate
  file_path TEXT NOT NULL,
  extracted_data JSONB DEFAULT '{}',
  is_verified BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- SEED DATA: Sample Schemes
-- ============================================
INSERT INTO schemes (name, description, category, ministry, eligibility_criteria, benefits, application_url, source_url, last_verified_date, deadline, state_specific, tags) VALUES
(
  'PM Kisan Samman Nidhi',
  'Direct income support of ₹6,000 per year in three equal installments to small and marginal farmer families.',
  'agriculture',
  'Ministry of Agriculture & Farmers Welfare',
  '{"land_holding": "less than 2 hectares", "occupation": "farmer", "age_min": 18}',
  '₹6,000 per year in 3 installments of ₹2,000 each',
  'https://pmkisan.gov.in',
  'https://pmkisan.gov.in',
  '2025-01-15',
  NULL,
  NULL,
  ARRAY['farmer', 'agriculture', 'income support', 'central scheme']
),
(
  'Ayushman Bharat PM-JAY',
  'Health insurance coverage of ₹5 lakh per family per year for secondary and tertiary hospitalization.',
  'health',
  'Ministry of Health and Family Welfare',
  '{"income_category": ["bpl", "ews"], "family_size": "any"}',
  'Health insurance coverage up to ₹5 lakh per family per year',
  'https://pmjay.gov.in',
  'https://pmjay.gov.in',
  '2025-02-01',
  NULL,
  NULL,
  ARRAY['health', 'insurance', 'bpl', 'hospital', 'central scheme']
),
(
  'Startup India Seed Fund Scheme',
  'Financial assistance to startups for proof of concept, prototype development, product trials, market entry and commercialization.',
  'startup',
  'Department for Promotion of Industry and Internal Trade (DPIIT)',
  '{"entity_type": "startup", "dpiit_recognized": true, "age_max_years": 2}',
  'Up to ₹20 lakh for proof of concept, and up to ₹50 lakh for market entry',
  'https://seedfund.startupindia.gov.in',
  'https://startupindia.gov.in',
  '2025-01-20',
  '2025-12-31',
  NULL,
  ARRAY['startup', 'funding', 'seed fund', 'entrepreneur', 'dpiit']
),
(
  'National Scholarship Portal - Post Matric',
  'Scholarships for students from SC/ST/OBC/Minority communities for post-matriculation studies.',
  'education',
  'Ministry of Social Justice and Empowerment',
  '{"education_level": "post_matric", "category": ["sc", "st", "obc"], "income_max": 250000}',
  'Full course fee and maintenance allowance for the duration of the course',
  'https://scholarships.gov.in',
  'https://scholarships.gov.in',
  '2025-01-10',
  '2025-11-30',
  NULL,
  ARRAY['education', 'scholarship', 'sc', 'st', 'obc', 'student']
),
(
  'PM Mudra Yojana',
  'Collateral-free loans to micro and small enterprises for business development.',
  'finance',
  'Ministry of Finance',
  '{"occupation": ["business", "entrepreneur", "self_employed"], "loan_amount_max": 1000000}',
  'Loans up to ₹10 lakh under Shishu (₹50K), Kishore (₹5L), and Tarun (₹10L) categories',
  'https://mudra.org.in',
  'https://mudra.org.in',
  '2025-01-25',
  NULL,
  NULL,
  ARRAY['business', 'loan', 'mudra', 'msme', 'entrepreneur', 'finance']
),
(
  'Stand-Up India',
  'Bank loans between ₹10 lakh and ₹1 Crore to at least one Scheduled Caste/Scheduled Tribe borrower and one woman borrower per bank branch.',
  'finance',
  'Ministry of Finance',
  '{"category": ["sc", "st"], "gender": "female", "age_min": 18, "purpose": "greenfield_enterprise"}',
  'Bank loan between ₹10 lakh to ₹1 Crore for greenfield enterprise',
  'https://standupmitra.in',
  'https://standupmitra.in',
  '2025-02-10',
  NULL,
  NULL,
  ARRAY['loan', 'sc', 'st', 'women', 'entrepreneur', 'greenfield']
),
(
  'Sukanya Samriddhi Yojana',
  'Small savings scheme for girl children to secure their education and marriage expenses.',
  'welfare',
  'Ministry of Finance',
  '{"gender": "female", "age_max": 10, "relationship": "parent"}',
  'Interest rate of 8.2% per annum with tax benefits under Section 80C',
  'https://india.gov.in/sukanya-samriddhi-account',
  'https://nsiindia.gov.in',
  '2025-01-05',
  NULL,
  NULL,
  ARRAY['girl child', 'savings', 'education', 'welfare', 'tax benefit']
),
(
  'Atal Pension Yojana',
  'Government-backed pension scheme for workers in the unorganized sector with guaranteed monthly pension.',
  'welfare',
  'Ministry of Finance',
  '{"age_min": 18, "age_max": 40, "bank_account": true, "sector": "unorganized"}',
  'Guaranteed minimum pension of ₹1,000 to ₹5,000 per month after age 60',
  'https://jansuraksha.gov.in',
  'https://jansuraksha.gov.in',
  '2025-01-18',
  NULL,
  NULL,
  ARRAY['pension', 'retirement', 'unorganized sector', 'welfare']
),
(
  'PM SVANidhi - Street Vendor Loan',
  'Affordable working capital loans to street vendors to resume their livelihoods affected by COVID-19.',
  'finance',
  'Ministry of Housing and Urban Affairs',
  '{"occupation": "street_vendor", "has_vending_certificate": true}',
  'Working capital loans of ₹10,000, ₹20,000, and ₹50,000 in three tranches',
  'https://pmsvanidhi.mohua.gov.in',
  'https://pmsvanidhi.mohua.gov.in',
  '2025-01-22',
  NULL,
  NULL,
  ARRAY['street vendor', 'loan', 'working capital', 'urban', 'livelihood']
),
(
  'National Food Security Act - PDS',
  'Subsidized food grains to eligible households under the Public Distribution System.',
  'welfare',
  'Ministry of Consumer Affairs, Food and Public Distribution',
  '{"income_category": ["bpl", "aay"], "ration_card": true}',
  '5 kg of food grains per person per month at subsidized rates (₹1-3 per kg)',
  'https://dfpd.gov.in',
  'https://dfpd.gov.in',
  '2025-02-15',
  NULL,
  NULL,
  ARRAY['food', 'ration', 'bpl', 'pds', 'subsidy', 'welfare']
);

-- ============================================
-- ROW LEVEL SECURITY
-- ============================================
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;

-- Profiles: users can only access their own profiles
CREATE POLICY "Users can view own profiles" ON profiles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own profiles" ON profiles FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own profiles" ON profiles FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own profiles" ON profiles FOR DELETE USING (auth.uid() = user_id);

-- Applications: users can only access their own applications
CREATE POLICY "Users can view own applications" ON applications FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own applications" ON applications FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own applications" ON applications FOR UPDATE USING (auth.uid() = user_id);

-- Agent Logs: users can only access their own logs
CREATE POLICY "Users can view own agent logs" ON agent_logs FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own agent logs" ON agent_logs FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Documents: users can only access their own documents
CREATE POLICY "Users can manage own documents" ON documents FOR ALL USING (auth.uid() = user_id);

-- Schemes: publicly readable
CREATE POLICY "Schemes are publicly readable" ON schemes FOR SELECT USING (true);

-- ============================================
-- FUNCTIONS & TRIGGERS
-- ============================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_applications_updated_at BEFORE UPDATE ON applications
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
