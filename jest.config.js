// URNAV Backend — jest.config.js
'use strict';

module.exports = {
  testEnvironment : 'node',
  testMatch       : ['**/tests/**/*.test.js'],
  collectCoverageFrom: ['src/**/*.js'],
  coveragePathIgnorePatterns: ['/node_modules/', 'src/server.js'],
};
