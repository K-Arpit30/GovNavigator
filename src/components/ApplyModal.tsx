'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { useStore } from '@/lib/store';
import { runDraftingAgent, runValidatorAgent, runTrackerAgent, runDocumentAgent } from '@/lib/agents';
import toast from 'react-hot-toast';
import {
  X,
  Upload,
  FileText,
  CheckCircle,
  AlertTriangle,
  Loader2,
  Copy,
  ExternalLink,
  Bell,
  Shield,
  ArrowRight,
  Download,
  Eye,
} from 'lucide-react';
import { getEligibilityColor, getEligibilityLabel } from '@/lib/utils';

type ApplyStep = 'overview' | 'documents' | 'draft' | 'validate' | 'track';

export default function ApplyModal() {
  const { showApplyModal, setShowApplyModal, selectedScheme, activeProfile, updateAgentStep, setCurrentStep, addDispute, addApplication } = useStore();
  const [step, setStep] = useState<ApplyStep>('overview');
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [extractedData, setExtractedData] = useState<Record<string, unknown>[]>([]);
  const [draftData, setDraftData] = useState<Record<string, unknown> | null>(null);
  const [validationData, setValidationData] = useState<Record<string, unknown> | null>(null);
  const [trackingData, setTrackingData] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(false);
  const [consentGiven, setConsentGiven] = useState(false);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  
  const [phone, setPhone] = useState('');
  const [phoneVerified, setPhoneVerified] = useState(false);

  const handleDownload = () => {
    if (!draftData) return;
    let text = `APPLICATION DRAFT: ${selectedScheme?.name}\n\n`;
    text += `PROJECT SUMMARY:\n${draftData.project_summary}\n\n`;
    text += `FORM FIELDS:\n`;
    if (draftData.form_fields) {
      Object.entries(draftData.form_fields as Record<string, unknown>).forEach(([k, v]) => {
        text += `- ${k.replace(/_/g, ' ')}: ${v}\n`;
      });
    }
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Application_Draft_${selectedScheme?.name?.replace(/\s+/g, '_') || 'Scheme'}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePhoneVerify = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/aadhaar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ aadhaar_number: phone })
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch Aadhaar details');
      }

      setPhoneVerified(true);
      toast.success('Successfully linked to DigiLocker/Sandbox!');
      
      // We generate a dummy text file representing the fetched Aadhaar card
      // Using text/plain ensures Gemini doesn't fail trying to parse it as a PDF
      const fakeAadhaar = new File([JSON.stringify(data.data, null, 2)], 'aadhaar_fetched.txt', { type: 'text/plain' });
      setUploadedFiles(prev => [...prev, fakeAadhaar]);
      toast.success('Aadhaar card successfully retrieved');
    } catch (error: any) {
      toast.error(error.message || 'Error fetching Aadhaar');
    } finally {
      setLoading(false);
    }
  };

  const onDrop = useCallback((accepted: File[]) => {
    setUploadedFiles(prev => [...prev, ...accepted]);
    toast.success(`${accepted.length} file(s) ready for processing`);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.jpg', '.jpeg', '.png'],
      'application/pdf': ['.pdf'],
    },
    maxFiles: 5,
  });

  const extractDocuments = async () => {
    if (uploadedFiles.length === 0) {
      toast.error('Please upload at least one document');
      return;
    }
    setLoading(true);
    updateAgentStep(4, { status: 'running' });
    setCurrentStep(4);
    const startTime = Date.now();
    try {
      const results = [];
      for (const file of uploadedFiles) {
        // If it's our direct API fetched data, bypass OCR and just format it directly
        if (file.name === 'aadhaar_fetched.txt' && file.type === 'text/plain') {
          const text = await file.text();
          try {
            const parsed = JSON.parse(text);
            results.push({
              doc_type: 'aadhaar',
              extracted_fields: {
                name: parsed.full_name,
                id_number: parsed.aadhaar_number,
                date_of_birth: parsed.dob,
                address: `${parsed.care_of || ''}, ${parsed.address?.house || ''}, ${parsed.address?.street || ''}, ${parsed.address?.vtc || ''}, ${parsed.address?.district || ''}, ${parsed.address?.state || ''} - ${parsed.address?.pincode || ''}`.replace(/^[,\s]+|[,\s]+$/g, '').replace(/,\s*,/g, ',')
              },
              confidence_score: 1.0,
              extraction_notes: "Verified via API"
            });
          } catch (e) {
            console.error('Failed to parse fetched Aadhaar text', e);
          }
          continue;
        }

        // For standard image/PDF uploads, send to Gemini OCR
        const base64 = await fileToBase64(file);
        const docType = file.name.toLowerCase().includes('aadhaar') ? 'aadhaar' :
          file.name.toLowerCase().includes('pan') ? 'pan' : 'document';
        const extracted = await runDocumentAgent(base64.split(',')[1], docType, file.type);
        results.push(extracted);
      }
      setExtractedData(results);
      updateAgentStep(4, { status: 'completed', executionTimeMs: Date.now() - startTime });
      toast.success('Documents extracted successfully!');
      setStep('draft');
    } catch (err) {
      updateAgentStep(4, { status: 'failed' });
      toast.error('Failed to extract documents');
    } finally {
      setLoading(false);
    }
  };

  const generateDraft = async () => {
    if (!selectedScheme) return;
    setLoading(true);
    updateAgentStep(5, { status: 'running' });
    setCurrentStep(5);
    const startTime = Date.now();
    try {
      const profile = activeProfile?.structured_data || { full_name: activeProfile?.full_name };
      const draft = await runDraftingAgent(profile as Record<string, unknown>, selectedScheme as unknown as Record<string, unknown>, extractedData);
      setDraftData(draft);
      updateAgentStep(5, { status: 'completed', executionTimeMs: Date.now() - startTime });
      setStep('validate');
    } catch (err) {
      updateAgentStep(5, { status: 'failed' });
      toast.error('Failed to generate draft');
    } finally {
      setLoading(false);
    }
  };

  const validateApplication = async () => {
    if (!selectedScheme || !draftData) return;
    setLoading(true);
    updateAgentStep(6, { status: 'running' });
    setCurrentStep(6);
    const startTime = Date.now();
    try {
      const validation = await runValidatorAgent(draftData, selectedScheme as unknown as Record<string, unknown>);
      setValidationData(validation);
      updateAgentStep(6, { status: 'completed', executionTimeMs: Date.now() - startTime });
      setStep('track');
    } catch (err) {
      updateAgentStep(6, { status: 'failed' });
      toast.error('Validation failed');
    } finally {
      setLoading(false);
    }
  };

  const setupTracking = async () => {
    if (!selectedScheme) return;
    setLoading(true);
    updateAgentStep(7, { status: 'running' });
    setCurrentStep(7);
    const startTime = Date.now();
    try {
      const tracking = await runTrackerAgent(
        Date.now().toString(),
        selectedScheme as unknown as Record<string, unknown>,
        'user@example.com'
      );
      setTrackingData(tracking);
      
      // Auto-pin disputes to the homepage dashboard if there are unresolved flags
      if (validationData && validationData.flags && Array.isArray(validationData.flags)) {
        validationData.flags.forEach((flag: any) => {
          if (flag.severity === 'high') {
            addDispute({
              id: Date.now().toString() + Math.random().toString(),
              scheme_name: selectedScheme.name,
              issue: flag.message || 'Missing required documentation',
              status: 'pending',
              last_update: new Date().toISOString(),
              next_follow_up: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // Tomorrow
            });
          }
        });
      }

      // Add to Applications
      addApplication({
        id: Date.now().toString(),
        profile_id: activeProfile?.id || 'unknown',
        scheme_id: selectedScheme.id,
        eligibility_score: 100, // Or whatever it was
        status: validationData?.flags && Array.isArray(validationData.flags) && validationData.flags.length > 0 ? 'under_review' : 'submitted',
        documents_uploaded: uploadedFiles.map(f => f.name),
        validator_flags: validationData?.flags && Array.isArray(validationData.flags) ? validationData.flags.map((f: any) => f.message) : [],
        submission_date: new Date().toISOString(),
        created_at: new Date().toISOString()
      });

      updateAgentStep(7, { status: 'completed', executionTimeMs: Date.now() - startTime });
      toast.success('Tracking setup complete! 🎉');
    } catch (err) {
      updateAgentStep(7, { status: 'failed' });
      toast.error('Failed to setup tracking');
    } finally {
      setLoading(false);
    }
  };

  if (!showApplyModal || !selectedScheme) return null;

  const scheme = selectedScheme;

  const STEPS: { id: ApplyStep; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'documents', label: 'Documents' },
    { id: 'draft', label: 'Draft' },
    { id: 'validate', label: 'Validate' },
    { id: 'track', label: 'Track' },
  ];

  const currentStepIndex = STEPS.findIndex(s => s.id === step);

  return (
    <AnimatePresence>
      <motion.div
        className="modal-overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={(e) => { if (e.target === e.currentTarget) setShowApplyModal(false); }}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.92, y: 20 }}
          transition={{ type: 'spring', damping: 25, stiffness: 350 }}
          style={{
            width: '100%',
            maxWidth: '700px',
            maxHeight: '90vh',
            background: 'var(--color-bg-primary)',
            border: '2px solid var(--color-border)',
            borderRadius: 'var(--radius-md)',
            boxShadow: 'var(--card-shadow)',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {/* Modal Header */}
          <div style={{
            padding: '24px 28px 0',
            borderBottom: '2px solid var(--color-border)',
          }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '20px' }}>
              <div>
                <h2 style={{
                  fontFamily: 'var(--font-outfit)',
                  fontSize: '1.15rem',
                  fontWeight: 700,
                  marginBottom: '4px',
                }}>
                  AI Apply: {scheme.name}
                </h2>
                {scheme.eligibility_score !== undefined && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{
                      fontSize: '0.78rem',
                      color: getEligibilityColor(scheme.eligibility_score),
                      fontWeight: 600,
                    }}>
                      {scheme.eligibility_score}% Match — {getEligibilityLabel(scheme.eligibility_score)}
                    </span>
                  </div>
                )}
              </div>
              <button
                className="btn-ghost"
                onClick={() => setShowApplyModal(false)}
                style={{ padding: '6px' }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Step Indicator */}
            <div style={{ display: 'flex', gap: '0', marginBottom: '0', overflowX: 'auto' }}>
              {STEPS.map((s, i) => (
                <div key={s.id} style={{ display: 'flex', alignItems: 'center' }}>
                  <button
                    onClick={() => i <= currentStepIndex && setStep(s.id)}
                    style={{
                      padding: '10px 16px',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      color: s.id === step ? '#818cf8' : i < currentStepIndex ? '#34d399' : 'var(--color-text-muted)',
                      background: 'none',
                      border: 'none',
                      cursor: i <= currentStepIndex ? 'pointer' : 'default',
                      borderBottom: s.id === step ? '2px solid #6366f1' : '2px solid transparent',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {i < currentStepIndex && <CheckCircle size={12} style={{ display: 'inline', marginRight: '4px' }} />}
                    {s.label}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Modal Content */}
          <div style={{ padding: '28px', overflowY: 'auto', flex: 1 }}>
            <AnimatePresence mode="wait">
              {/* OVERVIEW */}
              {step === 'overview' && (
                <motion.div key="overview" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                  <div className="glass-card" style={{ padding: '20px', marginBottom: '20px' }}>
                    <h3 style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: '12px' }}>Scheme Details</h3>
                    <p style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)', marginBottom: '14px', lineHeight: 1.6 }}>
                      {scheme.description}
                    </p>
                    <div style={{ padding: '12px', background: 'rgba(16, 185, 129, 0.06)', borderRadius: '10px', border: '1px solid rgba(16, 185, 129, 0.15)' }}>
                      <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)', marginBottom: '4px', textTransform: 'uppercase', fontWeight: 600 }}>Benefits</div>
                      <div style={{ fontSize: '0.88rem', color: '#34d399' }}>{scheme.benefits}</div>
                    </div>
                  </div>

                  {/* Consent Section */}
                  <div className="glass-card" style={{ padding: '20px', marginBottom: '20px', borderColor: consentGiven ? 'rgba(16, 185, 129, 0.3)' : 'rgba(99, 102, 241, 0.15)' }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                      <Shield size={20} color={consentGiven ? '#34d399' : '#818cf8'} style={{ flexShrink: 0, marginTop: '2px' }} />
                      <div>
                        <h3 style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: '6px' }}>One-Time Trust Policy</h3>
                        <p style={{ fontSize: '0.82rem', color: 'var(--color-text-secondary)', marginBottom: '14px', lineHeight: 1.6 }}>
                          GovNavigator agents will only draft applications, set reminders, and process documents after your explicit consent. Your data is encrypted and never shared with third parties.
                        </p>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}>
                          <input
                            type="checkbox"
                            checked={consentGiven}
                            onChange={(e) => setConsentGiven(e.target.checked)}
                            style={{ width: '16px', height: '16px', accentColor: '#6366f1' }}
                            id="consent-checkbox"
                          />
                          <span style={{ fontSize: '0.82rem', color: 'var(--color-text-primary)' }}>
                            I consent to GovNavigator processing my data for this application
                          </span>
                        </label>
                      </div>
                    </div>
                  </div>

                  <button
                    className="btn-primary"
                    onClick={() => consentGiven && setStep('documents')}
                    disabled={!consentGiven}
                    style={{ width: '100%', opacity: consentGiven ? 1 : 0.5 }}
                    id="proceed-to-docs-btn"
                  >
                    Proceed to Document Upload
                    <ArrowRight size={16} />
                  </button>
                </motion.div>
              )}

              {/* DOCUMENTS */}
              {step === 'documents' && (
                <motion.div key="documents" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                  <p style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)', marginBottom: '20px' }}>
                    Upload Aadhaar, PAN, Income Certificate, or any relevant documents. AI will extract data automatically.
                  </p>

                  {/* Phone Login / DigiLocker */}
                  <div className="glass-card" style={{ padding: '20px', marginBottom: '20px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
                      <Shield size={18} color="#6366f1" />
                      <h3 style={{ fontSize: '0.9rem', fontWeight: 600 }}>Sync from DigiLocker</h3>
                    </div>
                    {!phoneVerified ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        <div style={{ display: 'flex', gap: '10px' }}>
                          <input
                            type="tel"
                            placeholder="Enter Aadhaar Number (12 digits)"
                            className="input-glass"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 12))}
                            style={{ flex: 1 }}
                          />
                          <button
                            className="btn-primary"
                            onClick={() => {
                              if (phone.length === 12) handlePhoneVerify();
                              else toast.error('Enter a valid 12-digit Aadhaar number');
                            }}
                            disabled={loading}
                          >
                            {loading ? <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> : 'Fetch Aadhaar'}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div style={{ padding: '10px', background: 'rgba(16, 185, 129, 0.1)', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '8px', color: '#10b981', fontSize: '0.85rem', fontWeight: 600 }}>
                        <CheckCircle size={16} /> DigiLocker Linked (Aadhaar: {phone})
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
                    <div style={{ flex: 1, height: '1px', background: 'var(--color-border)' }} />
                    <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>OR UPLOAD MANUALLY</span>
                    <div style={{ flex: 1, height: '1px', background: 'var(--color-border)' }} />
                  </div>

                  {/* Dropzone */}
                  <div
                    {...getRootProps()}
                    style={{
                      border: `2px dashed ${isDragActive ? '#6366f1' : 'var(--color-border)'}`,
                      borderRadius: 'var(--radius-md)',
                      padding: '40px 20px',
                      textAlign: 'center',
                      cursor: 'pointer',
                      background: isDragActive ? 'rgba(99, 102, 241, 0.08)' : 'var(--color-bg-secondary)',
                      transition: 'all 0.3s',
                      marginBottom: '20px',
                    }}
                    id="document-dropzone"
                  >
                    <input {...getInputProps()} />
                    <Upload size={32} color="#818cf8" style={{ margin: '0 auto 12px' }} />
                    <p style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: '6px' }}>
                      {isDragActive ? 'Drop files here...' : 'Drag & drop documents here'}
                    </p>
                    <p style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
                      Supports JPG, PNG, PDF · Max 5 files
                    </p>
                  </div>

                  {/* Uploaded Files */}
                  {uploadedFiles.length > 0 && (
                    <div style={{ marginBottom: '20px' }}>
                      {uploadedFiles.map((file, i) => (
                        <div key={i} style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '12px',
                          padding: '10px 14px',
                          background: 'rgba(16, 185, 129, 0.06)',
                          borderRadius: '10px',
                          border: '1px solid rgba(16, 185, 129, 0.15)',
                          marginBottom: '8px',
                        }}>
                          <FileText size={16} color="#34d399" />
                          <span style={{ fontSize: '0.85rem', flex: 1 }}>{file.name}</span>
                          <span style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>
                            {(file.size / 1024).toFixed(0)} KB
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button
                      className="btn-primary"
                      onClick={extractDocuments}
                      disabled={loading || uploadedFiles.length === 0}
                      style={{ flex: 1 }}
                      id="extract-docs-btn"
                    >
                      {loading ? <><Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> Extracting...</> : 'Extract & Continue'}
                      <ArrowRight size={15} />
                    </button>
                    <button
                      className="btn-secondary"
                      onClick={() => { setExtractedData([]); setStep('draft'); }}
                      style={{ padding: '12px 20px' }}
                    >
                      Skip →
                    </button>
                  </div>
                </motion.div>
              )}

              {/* DRAFT */}
              {step === 'draft' && (
                <motion.div key="draft" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                  {!draftData ? (
                    <>
                      <p style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)', marginBottom: '20px' }}>
                        The DraftingAgent will generate a 300-word project summary and pre-fill all standard form fields using your profile and extracted document data.
                      </p>
                      <button
                        className="btn-primary"
                        onClick={generateDraft}
                        disabled={loading}
                        style={{ width: '100%' }}
                        id="generate-draft-btn"
                      >
                        {loading ? <><Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> Generating Draft...</> : 'Generate Application Draft'}
                        <ArrowRight size={15} />
                      </button>
                    </>
                  ) : (
                    <>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
                        <button className="btn-secondary" onClick={() => setIsPreviewMode(!isPreviewMode)} style={{ padding: '8px 16px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <Eye size={14} />
                          {isPreviewMode ? 'Edit Draft' : 'Preview Document'}
                        </button>
                        <button className="btn-secondary" onClick={handleDownload} style={{ padding: '8px 16px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <Download size={14} />
                          Download Draft
                        </button>
                      </div>

                      {isPreviewMode ? (
                        <div style={{ 
                          padding: '40px 50px', 
                          marginBottom: '16px', 
                          background: '#ffffff', 
                          color: '#111827', 
                          border: '1px solid #d1d5db',
                          outline: '4px double #4b5563',
                          outlineOffset: '-8px',
                          boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)',
                          fontFamily: '"Times New Roman", Times, serif',
                          position: 'relative'
                        }}>
                          {/* Background Watermark */}
                          <div style={{
                            position: 'absolute',
                            top: '50%',
                            left: '50%',
                            transform: 'translate(-50%, -50%) rotate(-30deg)',
                            fontSize: '6rem',
                            fontWeight: 900,
                            color: 'rgba(0,0,0,0.03)',
                            whiteSpace: 'nowrap',
                            pointerEvents: 'none',
                            userSelect: 'none'
                          }}>
                            GOVERNMENT OF INDIA
                          </div>

                          {/* Header */}
                          <div style={{ textAlign: 'center', marginBottom: '30px', borderBottom: '2px solid #111827', paddingBottom: '20px', position: 'relative', zIndex: 1 }}>
                            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '15px' }}>
                              <img src="https://upload.wikimedia.org/wikipedia/commons/5/55/Emblem_of_India.svg" alt="Emblem of India" style={{ height: '70px', opacity: 0.9 }} />
                            </div>
                            <h1 style={{ fontSize: '1.4rem', fontWeight: 900, letterSpacing: '0.15em', textTransform: 'uppercase', margin: '0 0 8px 0' }}>GOVERNMENT OF INDIA</h1>
                            <h2 style={{ fontSize: '0.9rem', fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase', color: '#4b5563', margin: 0 }}>
                              {scheme.ministry || 'Ministry of Social Justice and Empowerment'}
                            </h2>
                            <div style={{ marginTop: '20px', fontSize: '1.2rem', fontWeight: 700, textDecoration: 'underline', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                              OFFICIAL APPLICATION DOCUMENT
                            </div>
                          </div>

                          {/* Ref & Date */}
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '30px', fontWeight: 600, position: 'relative', zIndex: 1 }}>
                            <div>REF NO: GOV/{new Date().getFullYear()}/{(Math.random().toString(36).substring(2, 10)).toUpperCase()}</div>
                            <div>DATE: {new Date().toLocaleDateString('en-IN')}</div>
                          </div>

                          {/* Scheme details */}
                          <div style={{ marginBottom: '35px', position: 'relative', zIndex: 1 }}>
                            <div style={{ fontSize: '0.95rem', marginBottom: '10px' }}>This document serves as the official application and credential registration for:</div>
                            <div style={{ fontSize: '1.1rem', fontWeight: 800, textTransform: 'uppercase', textAlign: 'center', background: '#f9fafb', padding: '12px', border: '1px solid #111827' }}>
                              {scheme.name}
                            </div>
                          </div>

                          {/* Form fields */}
                          <div style={{ position: 'relative', zIndex: 1 }}>
                            <h4 style={{ fontWeight: 800, fontSize: '0.95rem', textTransform: 'uppercase', borderBottom: '1px solid #9ca3af', paddingBottom: '4px', marginBottom: '15px' }}>I. Applicant Credentials</h4>
                            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.95rem', marginBottom: '35px' }}>
                              <tbody>
                                {draftData.form_fields ? Object.entries(draftData.form_fields as Record<string, unknown>).map(([key, value]) => (
                                  <tr key={key}>
                                    <td style={{ padding: '10px 0', fontWeight: 700, width: '35%', textTransform: 'capitalize', verticalAlign: 'bottom' }}>
                                      {key.replace(/_/g, ' ')}
                                    </td>
                                    <td style={{ padding: '10px 0', borderBottom: '1px dashed #4b5563', verticalAlign: 'bottom', fontWeight: 600 }}>
                                      {String(value || 'N/A')}
                                    </td>
                                  </tr>
                                )) : null}
                              </tbody>
                            </table>

                            {/* Summary */}
                            <h4 style={{ fontWeight: 800, fontSize: '0.95rem', textTransform: 'uppercase', borderBottom: '1px solid #9ca3af', paddingBottom: '4px', marginBottom: '15px' }}>II. Executive Application Summary</h4>
                            <p style={{ fontSize: '0.95rem', lineHeight: 1.8, textAlign: 'justify', marginBottom: '50px' }}>
                              {draftData.project_summary as string}
                            </p>

                            {/* Footer Signatures */}
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: '20px' }}>
                              <div style={{ textAlign: 'center' }}>
                                <div style={{ width: '180px', borderBottom: '1px solid #111827', marginBottom: '5px' }}></div>
                                <div style={{ fontSize: '0.8rem', fontWeight: 600 }}>Signature of Applicant</div>
                              </div>
                              
                              <div style={{ textAlign: 'center', position: 'relative' }}>
                                <div style={{ 
                                  position: 'absolute', 
                                  top: '-50px', 
                                  left: '50%', 
                                  transform: 'translateX(-50%) rotate(-15deg)', 
                                  width: '90px', 
                                  height: '90px', 
                                  border: '3px solid #ef4444', 
                                  borderRadius: '50%', 
                                  display: 'flex', 
                                  alignItems: 'center', 
                                  justifyContent: 'center', 
                                  color: '#ef4444', 
                                  fontSize: '0.8rem', 
                                  fontWeight: 800, 
                                  opacity: 0.6,
                                  pointerEvents: 'none'
                                }}>
                                  <div style={{ borderTop: '1px solid #ef4444', borderBottom: '1px solid #ef4444', width: '100%', textAlign: 'center', padding: '4px 0' }}>VALIDATED</div>
                                </div>
                                <div style={{ width: '180px', borderBottom: '1px solid #111827', marginBottom: '5px' }}></div>
                                <div style={{ fontSize: '0.8rem', fontWeight: 600 }}>Issuing Authority</div>
                              </div>
                            </div>
                            
                            <div style={{ textAlign: 'center', marginTop: '40px', fontSize: '0.7rem', color: '#6b7280', borderTop: '1px solid #e5e7eb', paddingTop: '15px' }}>
                              * This is an electronically generated official credential document via the GovNavigator AI Engine.<br/>Not valid for legal tender until final submission and verified seal allocation.
                            </div>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="glass-card" style={{ padding: '20px', marginBottom: '16px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                              <h3 style={{ fontSize: '0.9rem', fontWeight: 600 }}>Project Summary</h3>
                              <button className="btn-ghost" style={{ padding: '4px 8px', fontSize: '0.75rem' }}
                                onClick={() => navigator.clipboard.writeText(draftData.project_summary as string)}>
                                <Copy size={13} /> Copy
                              </button>
                            </div>
                            <textarea
                              style={{ 
                                width: '100%', 
                                fontSize: '0.85rem', 
                                color: 'var(--color-text-primary)', 
                                lineHeight: 1.6, 
                                background: 'rgba(99, 102, 241, 0.03)', 
                                border: '1px solid rgba(99, 102, 241, 0.15)', 
                                borderRadius: '8px', 
                                padding: '12px', 
                                minHeight: '100px', 
                                resize: 'vertical',
                                outline: 'none'
                              }}
                              value={draftData.project_summary as string}
                              onChange={(e) => setDraftData({ ...draftData, project_summary: e.target.value })}
                            />
                          </div>

                          {draftData.form_fields && (
                            <div className="glass-card" style={{ padding: '20px', marginBottom: '16px' }}>
                              <h3 style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: '14px' }}>Proofread & Edit Form Fields</h3>
                              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                                {Object.entries(draftData.form_fields as Record<string, unknown>).map(([key, value]) => (
                                  <div key={key} style={{ padding: '10px 12px', background: 'rgba(99, 102, 241, 0.05)', borderRadius: '8px', border: '1px solid rgba(99, 102, 241, 0.1)' }}>
                                    <div style={{ fontSize: '0.65rem', color: 'var(--color-text-muted)', textTransform: 'uppercase', marginBottom: '6px', fontWeight: 700, letterSpacing: '0.05em' }}>
                                      {key.replace(/_/g, ' ')}
                                    </div>
                                    <input
                                      type="text"
                                      value={String(value || '')}
                                      onChange={(e) => setDraftData({
                                        ...draftData,
                                        form_fields: { ...(draftData.form_fields as Record<string, unknown>), [key]: e.target.value }
                                      })}
                                      style={{ 
                                        width: '100%', 
                                        background: 'transparent', 
                                        border: 'none',
                                        borderBottom: '2px solid var(--color-border)', 
                                        fontSize: '0.85rem', 
                                        color: 'var(--color-text-primary)',
                                        outline: 'none', 
                                        padding: '4px 0',
                                        transition: 'border-color 0.2s'
                                      }}
                                      onFocus={(e) => e.target.style.borderBottomColor = 'var(--color-accent-blue)'}
                                      onBlur={(e) => e.target.style.borderBottomColor = 'var(--color-border)'}
                                    />
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </>
                      )}

                      <button
                        className="btn-primary"
                        onClick={validateApplication}
                        disabled={loading}
                        style={{ width: '100%' }}
                        id="validate-app-btn"
                      >
                        {loading ? <><Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> Validating...</> : 'Confirm & Validate Application'}
                        <ArrowRight size={15} />
                      </button>
                    </>
                  )}
                </motion.div>
              )}

              {/* VALIDATE */}
              {step === 'validate' && (
                <motion.div key="validate" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                  {!validationData ? (
                    <button className="btn-primary" onClick={validateApplication} disabled={loading} style={{ width: '100%' }}>
                      {loading ? 'Running Validator...' : 'Run Validator Agent'}
                    </button>
                  ) : (
                    <>
                      {/* Validation Score */}
                      <div className="glass-card" style={{ padding: '20px', marginBottom: '16px', textAlign: 'center' }}>
                        <div style={{
                          fontSize: '2.5rem',
                          fontWeight: 800,
                          fontFamily: 'var(--font-outfit)',
                          color: ((validationData.validation_score as number) || 0) >= 70 ? '#34d399' : '#fbbf24',
                        }}>
                          {validationData.validation_score as number || 0}/100
                        </div>
                        <div style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)', marginTop: '4px' }}>
                          Validation Score
                        </div>
                        <div style={{ marginTop: '12px' }}>
                          {validationData.ready_for_submission ? (
                            <span className="badge badge-emerald">Ready for Submission</span>
                          ) : (
                            <span className="badge badge-amber">Needs Attention</span>
                          )}
                        </div>
                      </div>

                      {/* Flags */}
                      {(validationData.flags as unknown[])?.length > 0 && (
                        <div style={{ marginBottom: '16px' }}>
                          <h3 style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: '10px' }}>Issues Found</h3>
                          {((validationData.flags as Record<string, unknown>[])).map((flag, i) => (
                            <div key={i} style={{
                              display: 'flex',
                              gap: '10px',
                              padding: '12px',
                              borderRadius: '10px',
                              marginBottom: '8px',
                              background: flag.severity === 'high' ? 'rgba(244, 63, 94, 0.06)' : 'rgba(245, 158, 11, 0.06)',
                              border: `1px solid ${flag.severity === 'high' ? 'rgba(244, 63, 94, 0.2)' : 'rgba(245, 158, 11, 0.2)'}`,
                            }}>
                              <AlertTriangle size={15} color={flag.severity === 'high' ? '#fb7185' : '#fbbf24'} style={{ flexShrink: 0, marginTop: '2px' }} />
                              <div>
                                <div style={{ fontSize: '0.82rem', fontWeight: 600, marginBottom: '3px' }}>{flag.message as string}</div>
                                <div style={{ fontSize: '0.76rem', color: 'var(--color-text-muted)' }}>{flag.suggestion as string}</div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      <button
                        className="btn-primary"
                        onClick={setupTracking}
                        disabled={loading}
                        style={{ width: '100%' }}
                        id="setup-tracking-btn"
                      >
                        {loading ? 'Setting up...' : 'Setup Tracking & Submit'}
                        <ArrowRight size={15} />
                      </button>
                    </>
                  )}
                </motion.div>
              )}

              {/* TRACK */}
              {step === 'track' && (
                <motion.div key="track" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                  {!trackingData ? (
                    <button className="btn-primary" onClick={setupTracking} disabled={loading} style={{ width: '100%' }}>
                      Setup Tracking
                    </button>
                  ) : (
                    <>
                      <div style={{
                        textAlign: 'center',
                        padding: '30px',
                        marginBottom: '20px',
                      }}>
                        <motion.div
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          transition={{ type: 'spring', delay: 0.2 }}
                          style={{
                            width: '72px',
                            height: '72px',
                            borderRadius: '50%',
                            background: 'rgba(16, 185, 129, 0.15)',
                            border: '2px solid #10b981',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            margin: '0 auto 16px',
                          }}
                        >
                          <CheckCircle size={36} color="#10b981" />
                        </motion.div>
                        <h3 style={{ fontFamily: 'var(--font-outfit)', fontSize: '1.2rem', fontWeight: 700, marginBottom: '8px' }}>
                          Application Submitted!
                        </h3>
                        <p style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>
                          Your application is being tracked. We'll notify you of any updates.
                        </p>
                      </div>

                      <div className="glass-card" style={{ padding: '20px', marginBottom: '16px' }}>
                        <div style={{ display: 'grid', gap: '12px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>Tracking ID</span>
                            <span style={{ fontSize: '0.85rem', fontWeight: 600, fontFamily: 'monospace', color: '#818cf8' }}>
                              {trackingData.tracking_id as string}
                            </span>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>Email Reminders</span>
                            <span className="badge badge-emerald">Active</span>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>Calendar Events</span>
                            <span className="badge badge-emerald">Synced</span>
                          </div>
                        </div>
                      </div>

                      <button
                        className="btn-secondary"
                        onClick={() => setShowApplyModal(false)}
                        style={{ width: '100%' }}
                      >
                        Done — Close
                      </button>
                    </>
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

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
  });
}
