/**
 * Config Plugin
 * 
 * Defines configuration values for the server.
 */

import { plugin } from 'plin';

export default plugin({
  id: 'config',
  doc: 'Server configuration values',
  
  beans: {
    'config/port': 3000,
    'config/host': 'localhost',
    'config/name': 'Plin Server Example'
  }
});
