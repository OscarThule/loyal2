// jest.setup.js

// Mock for react-native-gesture-handler (use require to avoid ESM import issues)
require('react-native-gesture-handler/jestSetup');

// Polyfill fetch using cross-fetch (CommonJS-compatible; install with: npm install --save-dev cross-fetch)
global.fetch = require('cross-fetch');