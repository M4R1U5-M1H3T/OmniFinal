'use strict';
module.exports = {
  testMatch: ['**/tests/**/*.test.js'],
  collectCoverageFrom: [
    'src/**/*.js',
    '!src/server.js'
  ],
  moduleNameMapper: {
    '^@faker-js/faker$': '<rootDir>/tests/__mocks__/fakerMock.js'
  }
};
