/**
 * Browser Example Entry Point
 * 
 * Loads all plugins and calls the boot-fn to mount the React app.
 */

import { loadPlugins } from 'plin';

import appShellPlugin from './plugins/app-shell.jsx';
import homePagePlugin from './plugins/home-page.jsx';
import aboutPagePlugin from './plugins/about-page.jsx';
import counterPagePlugin from './plugins/counter-page.jsx';
import bootPlugin from './plugins/boot.jsx';

// Load all plugins
const container = loadPlugins([
  appShellPlugin,
  homePagePlugin,
  aboutPagePlugin,
  counterPagePlugin,
  bootPlugin
]);

// Call the boot function to mount the app
const bootFn = container['boot-fn'];
if (bootFn) {
  bootFn();
} else {
  console.error('No boot-fn found in container');
}
