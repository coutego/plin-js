/**
 * Server Example Entry Point
 * 
 * Loads all plugins and calls the boot-fn to start the server.
 */

import { loadPlugins } from 'plin';

import configPlugin from './plugins/config.js';
import routesPlugin from './plugins/routes.js';
import serverPlugin from './plugins/server.js';

// Load all plugins
const container = loadPlugins([
  configPlugin,
  routesPlugin,
  serverPlugin
]);

// Call the boot function to start the server
const bootFn = container['boot-fn'];
if (bootFn) {
  bootFn();
} else {
  console.error('No boot-fn found in container');
}
