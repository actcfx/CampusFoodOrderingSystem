// FR-11–FR-25 | AT-16–AT-19, AT-21, AT-23–AT-24, AT-26–AT-29, AT-32, AT-40, AT-43–AT-45, AT-49.
// Focused agent suite for checkout.ts. It does not discover human tests.
module.exports = {
    rootDir: '..',
    testEnvironment: 'node',
    roots: ['<rootDir>/src', '<rootDir>/test'],
    modulePathIgnorePatterns: ['<rootDir>/test/human', '<rootDir>/test/quality-results', '<rootDir>/test/.stryker-checkout'],
    testMatch: ['<rootDir>/test/checkout-quality.spec.ts'],
    transform: { '^.+\\.tsx?$': ['ts-jest', { tsconfig: '<rootDir>/test/tsconfig.checkout-agent.json' }] },
    maxWorkers: 1,
    testTimeout: 30000,
    collectCoverageFrom: ['src/checkout.ts'],
    coverageDirectory: 'test/quality-results/agent/coverage',
    coverageReporters: ['text', 'json-summary', 'lcov'],
};
