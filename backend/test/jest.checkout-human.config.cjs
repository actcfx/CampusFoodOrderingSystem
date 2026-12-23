// FR-11–FR-25 | Human comparison suite for checkout.ts (S11).
// Configuration only. Human tests are maintained and executed by humans.
module.exports = {
    rootDir: '..',
    testEnvironment: 'node',
    roots: ['<rootDir>/test/human'],
    testMatch: ['<rootDir>/test/human/**/*.spec.ts', '<rootDir>/test/human/**/*.test.ts'],
    transform: { '^.+\\.tsx?$': ['ts-jest', { tsconfig: '<rootDir>/test/tsconfig.json' }] },
    maxWorkers: 1,
    testTimeout: 30000,
    collectCoverageFrom: ['src/checkout.ts'],
    coverageDirectory: 'test/quality-results/human/coverage',
    coverageReporters: ['text', 'json-summary', 'lcov'],
};
