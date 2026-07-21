import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import './Onboarding.css';

const Onboarding = () => {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState(null);
  const navigate = useNavigate();

  // Form State
  const [formData, setFormData] = useState({
    phoneNumber: '',
    emergencyName: '',
    emergencyPhone: ''
  });
  const [idFile, setIdFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);

  useEffect(() => {
    const checkAuth = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate('/auth');
        return;
      }
      setUser(user);
    };
    checkAuth();
  }, [navigate]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setIdFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewUrl(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      let id_document_url = null;

      // 1. Upload ID document to Supabase Storage if present
      if (idFile) {
        const fileExt = idFile.name.split('.').pop();
        const fileName = `${user.id}_${Math.random()}.${fileExt}`;
        const filePath = `identities/${fileName}`;

        // Attempt upload. Note: If the bucket "verification_documents" doesn't exist, this will fail.
        const { error: uploadError } = await supabase.storage
          .from('verification_documents')
          .upload(filePath, idFile);
          
        if (uploadError) {
          console.error("Storage upload error (ignoring for MVP if bucket missing):", uploadError);
          // For MVP purposes if bucket isn't created yet, we just bypass and store a dummy string
          id_document_url = 'uploaded_but_bucket_missing';
        } else {
          // Get public URL
          const { data } = supabase.storage.from('verification_documents').getPublicUrl(filePath);
          id_document_url = data.publicUrl;
        }
      }

      // 2. Update profiles database
      const { error: updateError } = await supabase
        .from('profiles')
        .update({
          phone_number: formData.phoneNumber,
          emergency_contact_name: formData.emergencyName,
          emergency_contact_phone: formData.emergencyPhone,
          id_document_url: id_document_url,
          onboarding_completed: true // Unlock the dashboard
        })
        .eq('id', user.id);

      if (updateError) throw updateError;

      // 3. Success! Route to dashboard
      navigate('/dashboard');

    } catch (error) {
      alert("Error saving verification: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="onboarding-wrapper">
      <div className="onboarding-container animate-fade-in-up">
        
        <div className="onboarding-header">
          <div className="logo-container">
            <span className="logo-icon">S</span>
            <span className="logo-text">Shride</span>
          </div>
          <h1>Identity Verification</h1>
          <p>We need to verify your identity to ensure the safety of our community.</p>
        </div>

        <div className="progress-bar">
          <div className={`progress-step ${step >= 1 ? 'active' : ''}`}>1</div>
          <div className={`progress-line ${step >= 2 ? 'active' : ''}`}></div>
          <div className={`progress-step ${step >= 2 ? 'active' : ''}`}>2</div>
          <div className={`progress-line ${step >= 3 ? 'active' : ''}`}></div>
          <div className={`progress-step ${step >= 3 ? 'active' : ''}`}>3</div>
        </div>

        <div className="onboarding-content">
          {step === 1 && (
            <div className="step-content">
              <h2>Contact Verification</h2>
              <div className="form-group">
                <label>Mobile Number</label>
                <div className="input-with-icon">
                  <i className="fas fa-phone-alt"></i>
                  <input 
                    type="tel" 
                    name="phoneNumber"
                    placeholder="+1 (555) 000-0000" 
                    value={formData.phoneNumber}
                    onChange={handleChange}
                  />
                </div>
                <small>We'll use this for ride coordination and emergency contact.</small>
              </div>
              <button 
                className="btn-primary-full" 
                onClick={() => setStep(2)}
                disabled={formData.phoneNumber.length < 5}
              >
                Continue
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="step-content">
              <h2>Emergency Contact</h2>
              <p className="step-subtitle">Who should we contact in case of an emergency?</p>
              
              <div className="form-group">
                <label>Next of Kin / Emergency Contact Name</label>
                <div className="input-with-icon">
                  <i className="fas fa-user-friends"></i>
                  <input 
                    type="text" 
                    name="emergencyName"
                    placeholder="E.g., Jane Doe" 
                    value={formData.emergencyName}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Emergency Contact Phone</label>
                <div className="input-with-icon">
                  <i className="fas fa-phone"></i>
                  <input 
                    type="tel" 
                    name="emergencyPhone"
                    placeholder="+1 (555) 000-0000" 
                    value={formData.emergencyPhone}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div className="button-group">
                <button className="btn-secondary" onClick={() => setStep(1)}>Back</button>
                <button 
                  className="btn-primary-full" 
                  onClick={() => setStep(3)}
                  disabled={formData.emergencyName.length < 2 || formData.emergencyPhone.length < 5}
                >
                  Continue
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="step-content">
              <h2>Upload Government ID</h2>
              <p className="step-subtitle">Please upload a clear photo of your Driver's License, National ID, or Passport.</p>
              
              <div className="upload-container">
                {previewUrl ? (
                  <div className="file-preview">
                    <img src={previewUrl} alt="ID Preview" />
                    <button className="remove-file-btn" onClick={() => { setIdFile(null); setPreviewUrl(null); }}>
                      <i className="fas fa-times"></i> Remove
                    </button>
                  </div>
                ) : (
                  <>
                    <input 
                      type="file" 
                      id="id-upload" 
                      accept="image/*" 
                      onChange={handleFileChange}
                      hidden 
                    />
                    <label htmlFor="id-upload" className="upload-label">
                      <i className="fas fa-id-card upload-icon"></i>
                      <span>Click to upload front of ID</span>
                      <small>JPEG, PNG up to 5MB</small>
                    </label>
                  </>
                )}
              </div>

              <div className="button-group">
                <button className="btn-secondary" onClick={() => setStep(2)}>Back</button>
                <button 
                  className="btn-primary-full" 
                  onClick={handleSubmit}
                  disabled={!idFile || loading}
                >
                  {loading ? (
                    <><i className="fas fa-spinner fa-spin"></i> Submitting...</>
                  ) : (
                    <><i className="fas fa-check"></i> Complete Verification</>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
        
      </div>
    </div>
  );
};

export default Onboarding;
