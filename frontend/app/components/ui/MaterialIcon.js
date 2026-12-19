'use client';

export default function M({ icon, className = '' }) {
  return (
    <span 
      className={`material-symbols-rounded ${className}`} 
      style={{ 
        fontSize: 'inherit',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        verticalAlign: 'middle'
      }}
    >
      {icon}
    </span>
  );
}
