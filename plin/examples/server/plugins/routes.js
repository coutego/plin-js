/**
 * Routes Plugin
 * 
 * Defines the routes extension point and contributes some default routes.
 */

import { plugin, collectAll } from 'plin';

export default plugin({
  id: 'routes',
  doc: 'Route definitions for the server',
  
  extensions: [
    {
      key: 'routes',
      doc: 'Array of route definitions. Each route is { method, path, handler }',
      handler: collectAll('all-routes')
    }
  ],
  
  contributions: {
    routes: [
      {
        method: 'GET',
        path: '/',
        handler: (req, res) => {
          res.writeHead(200, { 'Content-Type': 'text/html' });
          res.end('<h1>Welcome to Plin Server</h1><p>Try <a href="/api/hello">/api/hello</a> or <a href="/api/time">/api/time</a></p>');
        }
      },
      {
        method: 'GET',
        path: '/api/hello',
        handler: (req, res) => {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ message: 'Hello from Plin!' }));
        }
      },
      {
        method: 'GET',
        path: '/api/time',
        handler: (req, res) => {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ time: new Date().toISOString() }));
        }
      }
    ]
  }
});
