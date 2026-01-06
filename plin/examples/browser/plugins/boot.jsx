/**
 * Boot Plugin
 * 
 * Provides the boot-fn that mounts the React application to the DOM.
 */

import React from 'react';
import { createRoot } from 'react-dom/client';
import { plugin } from 'plin';

/**
 * Creates the boot function that mounts the React app
 */
function createBootFn(AppComponent) {
  return () => {
    const rootElement = document.getElementById('app');
    
    if (!rootElement) {
      console.error('Could not find #app element to mount React application');
      return;
    }
    
    const root = createRoot(rootElement);
    root.render(
      <React.StrictMode>
        <AppComponent />
      </React.StrictMode>
    );
    
    console.log('Plin React application mounted successfully');
    
    return root;
  };
}

export default plugin({
  id: 'boot',
  doc: 'Mounts the React application to the DOM',
  
  beans: {
    'boot-fn': [createBootFn, '@app-shell/App']
  }
});
