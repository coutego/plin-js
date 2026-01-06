/**
 * Server Plugin
 * 
 * Provides the boot-fn that starts the HTTP server.
 */

import { plugin } from 'plin';
import { createServer } from 'http';

/**
 * Creates a simple router from route definitions
 */
function createRouter(routes) {
  return (req, res) => {
    const route = routes.find(r => 
      r.method === req.method && r.path === req.url
    );
    
    if (route) {
      route.handler(req, res);
    } else {
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Not Found' }));
    }
  };
}

/**
 * Creates the boot function that starts the server
 */
function createBootFn(port, host, name, routes) {
  return () => {
    const router = createRouter(routes);
    const server = createServer(router);
    
    server.listen(port, host, () => {
      console.log(`${name} running at http://${host}:${port}/`);
      console.log(`Registered ${routes.length} routes:`);
      routes.forEach(r => console.log(`  ${r.method} ${r.path}`));
    });
    
    return server;
  };
}

export default plugin({
  id: 'server',
  doc: 'HTTP server that uses registered routes',
  
  beans: {
    'boot-fn': [
      createBootFn,
      '@config/port',
      '@config/host',
      '@config/name',
      '@all-routes'
    ]
  }
});
