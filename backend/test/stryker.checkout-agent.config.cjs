// FR-11–FR-25 | AT-16–AT-19, AT-21, AT-23–AT-24, AT-26–AT-29, AT-32, AT-40, AT-43–AT-45, AT-49 | S11.
// Run from backend. Mutations are restricted to the designated core module.
module.exports = {
    mutate: ['src/checkout.ts'],
    testRunner: 'jest',
    jest: { configFile: 'test/jest.checkout-agent.config.cjs', enableFindRelatedTests: false },
    coverageAnalysis: 'perTest',
    concurrency: 2,
    ignorePatterns: ['/test/human', '/test/quality-results'],
    tempDirName: 'test/.stryker-checkout-agent',
    reporters: ['clear-text', 'json', 'html'],
    jsonReporter: { fileName: 'test/quality-results/agent/mutation.json' },
    htmlReporter: { fileName: 'test/quality-results/agent/mutation.html' },
};
