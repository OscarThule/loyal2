/** @type {import('ts-jest').JestConfigWithTsJest} */
module.exports = {
  preset: 'jest-expo',
  transform: {
    '^.+\\.(js|jsx|ts|tsx|mjs)$': 'babel-jest',
  },
  moduleNameMapper: {
    // Escaped regex: ^@\\/(.*)$ to fix Windows path delimiter issue
    '^@\\/(.*)$': '<rootDir>/app/$1',
    // Mock NativeAnimatedHelper globally (from previous fix)
    '^react-native/Libraries/Animated/NativeAnimatedHelper$': '{}',
    // Mock all image assets to avoid resolution errors (standard RN/Expo pattern)
    '\\.(png|jpg|jpeg|gif|bmp|webp)$': '<rootDir>/__mocks__/fileMock.js',
  },
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?/.*|@react-native(js-polyfills)?/.*|expo(nent)?|@expo(nent)?/.*|react-navigation|@react-navigation/.*|@unimodules/.*|unimodules|sentry-expo|native-base|react-native-svg|expo-modules-core|react-native-gesture-handler|node-fetch)/)',
  ],
  setupFiles: [
    '<rootDir>/jest.setup.js',
  ],
  setupFilesAfterEnv: [
    '@testing-library/jest-native/extend-expect',
    '<rootDir>/jest.setupAfterEnv.js',
  ],
  testMatch: [
    '**/__tests__/**/*.test.(ts|tsx|js|jsx)',
    '**/*.test.(ts|tsx|js|jsx)',
  ],
};