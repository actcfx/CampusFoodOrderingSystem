// FR-11–FR-25 | Human comparison suite for checkout.ts (S11).
// Run from backend. This command is for a human to execute.
module.exports = {
    mutate: ['src/checkout.ts'],
    testRunner: 'jest',
    jest: { configFile: 'test/jest.checkout-human.config.cjs', enableFindRelatedTests: false },
    coverageAnalysis: 'perTest',
    concurrency: 2,
    ignorePatterns: ['/test/quality-results'],
    tempDirName: 'test/.stryker-checkout-human',
    reporters: ['clear-text', 'json', 'html'],
    jsonReporter: { fileName: 'test/quality-results/human/mutation.json' },
    htmlReporter: { fileName: 'test/quality-results/human/mutation.html' },
};
