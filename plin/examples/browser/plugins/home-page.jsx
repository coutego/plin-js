/**
 * Home Page Plugin
 * 
 * Contributes a Home page to the app shell.
 */

import React from 'react';
import { plugin } from 'plin';

function HomePage() {
  return (
    <div>
      <h1>Welcome to Plin</h1>
      <p>
        This is a demonstration of the Plin plugin architecture for React applications.
      </p>
      <h2>Features</h2>
      <ul style={{ marginLeft: '1.5rem', marginTop: '1rem' }}>
        <li>Plugin-based architecture</li>
        <li>Dependency injection</li>
        <li>Extension points for modularity</li>
        <li>Hot-reloadable plugins</li>
      </ul>
      <p style={{ marginTop: '1rem' }}>
        Navigate using the buttons above to see different pages contributed by different plugins.
      </p>
    </div>
  );
}

export default plugin({
  id: 'home-page',
  doc: 'Home page for the application',
  
  contributions: {
    pages: [
      {
        id: 'home',
        label: 'Home',
        component: HomePage
      }
    ]
  }
});
