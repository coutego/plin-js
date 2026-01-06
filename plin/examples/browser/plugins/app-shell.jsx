/**
 * App Shell Plugin
 * 
 * Provides the main application shell with navigation.
 * Exposes an extension point for other plugins to register pages.
 */

import React, { useState } from 'react';
import { plugin, collectAll } from 'plin';

/**
 * Navigation component
 */
function Navigation({ pages, currentPage, onNavigate }) {
  return (
    <nav style={{
      backgroundColor: '#2c3e50',
      padding: '1rem',
      display: 'flex',
      gap: '1rem'
    }}>
      {pages.map(page => (
        <button
          key={page.id}
          onClick={() => onNavigate(page.id)}
          style={{
            padding: '0.5rem 1rem',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            backgroundColor: currentPage === page.id ? '#3498db' : '#34495e',
            color: 'white',
            fontSize: '1rem'
          }}
        >
          {page.label}
        </button>
      ))}
    </nav>
  );
}

/**
 * App Shell component factory
 * Receives the registered pages and renders the shell with navigation
 */
function createAppShell(pages) {
  return function AppShell() {
    const [currentPageId, setCurrentPageId] = useState(pages[0]?.id || null);
    
    const currentPage = pages.find(p => p.id === currentPageId);
    const PageComponent = currentPage?.component;
    
    return (
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        <header>
          <Navigation 
            pages={pages} 
            currentPage={currentPageId} 
            onNavigate={setCurrentPageId} 
          />
        </header>
        
        <main style={{ flex: 1, padding: '2rem' }}>
          {PageComponent ? (
            <PageComponent />
          ) : (
            <p>No page selected</p>
          )}
        </main>
        
        <footer style={{
          backgroundColor: '#ecf0f1',
          padding: '1rem',
          textAlign: 'center',
          color: '#7f8c8d'
        }}>
          Built with Plin Plugin Architecture
        </footer>
      </div>
    );
  };
}

export default plugin({
  id: 'app-shell',
  doc: 'Main application shell with navigation',
  
  extensions: [
    {
      key: 'pages',
      doc: 'Array of page definitions. Each page is { id, label, component }',
      handler: collectAll('all-pages')
    }
  ],
  
  beans: {
    // The App component is created from the collected pages
    'app-shell/App': [createAppShell, '@all-pages']
  }
});
