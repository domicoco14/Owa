import React from 'react';

const PlaceholderPage = ({ title, icon }) => {
  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center',
      height: '60vh',
      textAlign: 'center',
      color: 'var(--text-secondary)'
    }}>
      <i className={icon} style={{ fontSize: '4rem', color: 'var(--sidebar-active-border)', marginBottom: '20px' }}></i>
      <h2 style={{ color: 'var(--text-primary)', fontSize: '2rem', marginBottom: '10px' }}>{title}</h2>
      <p>This module is currently under construction. Check back soon!</p>
    </div>
  );
};

export default PlaceholderPage;
