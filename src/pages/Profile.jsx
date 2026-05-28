import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { Link, useNavigate } from 'react-router-dom';
import './Profile.css';

const Profile = () => {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [website, setWebsite] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    getProfile();
  }, []);

  async function getProfile() {
    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        navigate('/auth');
        return;
      }
      setUser(user);

      const { data, error, status } = await supabase
        .from('profiles')
        .select(`username, website, avatar_url, full_name`)
        .eq('id', user.id)
        .single();

      if (error && status !== 406) {
        throw error;
      }

      if (data) {
        setFullName(data.full_name || '');
        setUsername(data.username || '');
        setWebsite(data.website || '');
        setAvatarUrl(data.avatar_url || '');
      }
    } catch (error) {
      alert(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function updateProfile(e) {
    e.preventDefault();
    try {
      setLoading(true);

      const updates = {
        id: user.id,
        full_name: fullName,
        username,
        website,
        avatar_url: avatarUrl,
        updated_at: new Date(),
      };

      const { error } = await supabase.from('profiles').upsert(updates);

      if (error) throw error;
      alert('Profile updated successfully!');
    } catch (error) {
      alert(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function uploadAvatar(event) {
    try {
      setUploading(true);
      
      if (!event.target.files || event.target.files.length === 0) {
        throw new Error('You must select an image to upload.');
      }

      const file = event.target.files[0];
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}-${Math.random()}.${fileExt}`;
      const filePath = `${fileName}`;

      let { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data } = supabase.storage.from('avatars').getPublicUrl(filePath);
      
      setAvatarUrl(data.publicUrl);
      
      // Auto save after upload
      const updates = {
        id: user.id,
        avatar_url: data.publicUrl,
        updated_at: new Date(),
      };
      await supabase.from('profiles').upsert(updates);
      
    } catch (error) {
      alert(error.message);
    } finally {
      setUploading(false);
    }
  }

  if (loading && !user) return <div className="loading-screen">Loading profile...</div>;

  return (
    <div className="profile-wrapper">
      <nav className="dashboard-nav">
        <Link to="/dashboard" className="logo" style={{ textDecoration: 'none' }}>ShareRide</Link>
        <div className="nav-right">
          <Link to="/dashboard" className="back-btn-simple">Back to Dashboard</Link>
        </div>
      </nav>

      <main className="profile-content">
        <div className="profile-card">
          <h2>Trust & Verification</h2>
          <p className="subtitle">Complete your profile to build trust with other commuters.</p>

          <div className="avatar-section">
            <div className="avatar-preview">
              {avatarUrl ? (
                <img src={avatarUrl} alt="Avatar" className="avatar-image" />
              ) : (
                <div className="avatar-placeholder">{fullName ? fullName[0] : '?'}</div>
              )}
            </div>
            <div className="avatar-upload">
              <label className="btn btn-outline-primary" htmlFor="single">
                {uploading ? 'Uploading...' : 'Upload Profile Picture'}
              </label>
              <input
                style={{
                  visibility: 'hidden',
                  position: 'absolute',
                }}
                type="file"
                id="single"
                accept="image/*"
                onChange={uploadAvatar}
                disabled={uploading}
              />
              <p className="help-text">A clear photo of your face increases ride matches by 80%.</p>
            </div>
          </div>

          <form onSubmit={updateProfile} className="profile-form">
            <div className="form-group">
              <label>Email Address</label>
              <input type="text" value={user?.email} disabled className="disabled-input" />
            </div>

            <div className="form-group">
              <label>Full Name</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="John Doe"
              />
            </div>

            <div className="form-group">
              <label>Phone Number (Optional for now)</label>
              <input
                type="text"
                value={website} // Repurposing 'website' column for phone/social for now to save DB migrations
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="+1 234 567 8900"
              />
            </div>

            <button type="submit" className="btn btn-gold submit-btn" disabled={loading}>
              {loading ? 'Saving...' : 'Save Profile'}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
};

export default Profile;
