/**
 * Tests run the Express app in-process (supertest) against a disposable
 * in-memory MongoDB started in globalSetup, so a run never touches a shared
 * database and needs no separate server process.
 */
module.exports = {
  testEnvironment: 'node',
  globalSetup: '<rootDir>/tests/globalSetup.js',
  globalTeardown: '<rootDir>/tests/globalTeardown.js',
  testMatch: ['<rootDir>/tests/**/*.test.js'],
  collectCoverageFrom: ['src/app.js', 'src/controllers/**/*.js', 'src/models/**/*.js'],
  // Surfaces handles (open sockets/connections) that would hang CI.
  detectOpenHandles: true,
  forceExit: true,
  testTimeout: 30000,
};
