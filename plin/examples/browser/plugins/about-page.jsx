/**
 * About Page Plugin
 * 
 * Contributes an About page to the app shell.
 */

import React from 'react';
import { plugin } from 'plin';

function AboutPage() {
  return (
    <div>
      <h1>About Plin</h1>
      <p>
        Plin is a data-driven plugin architecture for JavaScript applications.
        It integrates the <code>pluggable</code> and <code>injectable</code> libraries
        to provide a robust plugin system with dependency injection.
      </p>
      
      <h2 style={{ marginTop: '1.5rem' }}>Core Concepts</h2>
      <dl style={{ marginTop: '1rem' }}>
        <dt><strong>Plugin</strong></dt>
        <dd style={{ marginLeft: '1rem', marginBottom: '0.5rem' }}>
          A map defining a unit of functionality with beans, extensions, and contributions.
        </dd>
        
        <dt><strong>Bean</strong></dt>
        <dd style={{ marginLeft: '1rem', marginBottom: '0.5rem' }}>
          A component managed by the dependency injection container.
        </dd>
        
        <dt><strong>Extension</strong></dt>
        <dd style={{ marginLeft: '1rem', marginBottom: '0.5rem' }}>
          A hook that allows other plugins to contribute data or logic.
        </dd>
        
        <dt><strong>Contribution</strong></dt>
        <dd style={{ marginLeft: '1rem', marginBottom: '0.5rem' }}>
          Data provided by a plugin to satisfy an extension defined by another plugin.
        </dd>
      </dl>
    </div>
  );
}

export default plugin({
  id: 'about-page',
  doc: 'About page for the application',
  
  contributions: {
    pages: [
      {
        id: 'about',
        label: 'About',
        component: AboutPage
      }
    ]
  }
});
