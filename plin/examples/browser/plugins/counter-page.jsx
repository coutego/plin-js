/**
 * Counter Page Plugin
 * 
 * Contributes an interactive Counter page to demonstrate React state.
 */

import React, { useState } from 'react';
import { plugin } from 'plin';

function CounterPage() {
  const [count, setCount] = useState(0);
  
  return (
    <div>
      <h1>Counter Example</h1>
      <p>
        This page demonstrates that React components work correctly within the Plin architecture,
        including local state management.
      </p>
      
      <div style={{
        marginTop: '2rem',
        padding: '2rem',
        backgroundColor: '#f8f9fa',
        borderRadius: '8px',
        textAlign: 'center'
      }}>
        <p style={{ fontSize: '3rem', fontWeight: 'bold', color: '#2c3e50' }}>
          {count}
        </p>
        
        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', marginTop: '1rem' }}>
          <button
            onClick={() => setCount(c => c - 1)}
            style={{
              padding: '0.75rem 1.5rem',
              fontSize: '1.25rem',
              border: 'none',
              borderRadius: '4px',
              backgroundColor: '#e74c3c',
              color: 'white',
              cursor: 'pointer'
            }}
          >
            -
          </button>
          
          <button
            onClick={() => setCount(0)}
            style={{
              padding: '0.75rem 1.5rem',
              fontSize: '1rem',
              border: '2px solid #95a5a6',
              borderRadius: '4px',
              backgroundColor: 'white',
              color: '#95a5a6',
              cursor: 'pointer'
            }}
          >
            Reset
          </button>
          
          <button
            onClick={() => setCount(c => c + 1)}
            style={{
              padding: '0.75rem 1.5rem',
              fontSize: '1.25rem',
              border: 'none',
              borderRadius: '4px',
              backgroundColor: '#27ae60',
              color: 'white',
              cursor: 'pointer'
            }}
          >
            +
          </button>
        </div>
      </div>
    </div>
  );
}

export default plugin({
  id: 'counter-page',
  doc: 'Interactive counter page',
  
  contributions: {
    pages: [
      {
        id: 'counter',
        label: 'Counter',
        component: CounterPage
      }
    ]
  }
});
