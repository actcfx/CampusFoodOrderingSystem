// FR-01–FR-33, NFR-01 | AT-01–AT-50 | UML: Ordering System acceptance boundary.
module.exports = {
  rootDir: '..',
  testEnvironment: 'node',
  testMatch: ['<rootDir>/test/**/*.spec.ts'],
  transform: { '^.+\\.tsx?$': ['ts-jest', { tsconfig: '<rootDir>/test/tsconfig.json' }] },
  maxWorkers: 1,
  testTimeout: 30000,
};
