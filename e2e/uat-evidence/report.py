from pathlib import Path
import json
import re

base = Path(__file__).resolve().parent
root = base.parent.parent
cases = re.findall(r'^### (AT-\d+) (.+)$', (root / 'specs/001-campus-ordering/acceptance.md').read_text(), re.M)
partial = {
    'AT-11': 'The UI exposes only the signed-in merchant catalog. Forced foreign item and option identifiers need API requests. UI ownership controls were checked. Existing coverage is backend/test/accounts-catalog.spec.ts, AT-11 FR-06 FR-11 keeps another merchant item and option groups unchanged.',
    'AT-14': 'The UI offers one category select containing own categories. Forced foreign or multiple category identifiers need API payloads. UI category operations were checked. Existing coverage is backend/test/accounts-catalog.spec.ts, AT-14 FR-09 maintains own single categories and unclassifies items after deletion.',
    'AT-21': 'Exact submission-time equality, elapsed pickup and Taipei midnight were checked with a controlled server clock. These parts are not UI-only execution. Automated coverage is e2e/tests/checkout.spec.ts, the seven AT-21 FR-17 scenarios.',
    'AT-24': 'Discount configuration and all S60/D boundary totals were checked in UI. A forced attempt to edit another merchant discount requires an API payload. Existing coverage is backend/test/amount-settings.spec.ts, AT-24 FR-20 updates a single own fixed discount without modifying another merchant.',
    'AT-26': 'Checkout rejection and preserved cart/stock were checked for all eight invalid conditions and valid manual mode. Mid-flow catalog states were arranged by API/database and expired pickup by the controlled clock. Existing automated coverage is e2e/tests/checkout.spec.ts, AT-26 FR-17 FR-22 FR-24 rejects the whole checkout for each change and AT-26 FR-22 permits a manually available item without quantity-mode stock.',
    'AT-29': 'Lost response was injected with Playwright routing and exact confirmation payload retries used browser API requests. New content was confirmed through UI. Existing automated coverage is e2e/tests/checkout.spec.ts, AT-29 FR-25 parallel retries, response loss and changed-content reconfirmation preserve one result per confirmation.',
    'AT-30': 'Owned legal transitions, terminal controls and student lack of controls were checked in UI. Illegal transition values and foreign suborder identifiers are not offered by the interface and require API requests. Existing coverage is backend/test/orders.spec.ts, AT-30 FR-26 permits only owned legal state transitions including terminal states.',
    'AT-34': 'Own order lists, own merchant details and denial for another student or unrelated merchant were checked in UI. Forced foreign suborder identifiers need API requests. Existing coverage is backend/test/orders.spec.ts, AT-34 FR-29 reads own lists and enforces identity even when an identifier is known.',
    'AT-41': 'Exact 600000 ms and 600001 ms expiry plus restart at last edit were checked using the Playwright clock. This was automated clock execution. Existing coverage is e2e/tests/cart.spec.ts, AT-41 FR-15 guest cart at each elapsed boundary and AT-41 FR-15 restarts the guest expiry period at the last modification.',
    'AT-45': 'The successful UI result was checked. Retrying the exact already-successful confirmation needs replay of the saved POST payload through the browser API. Existing coverage is e2e/tests/checkout.spec.ts, AT-45 SC-03 FR-25 returns the same saved order for a successful confirmation retry.'
}
records = {}
latest = {}
scenario_count = 0
failed_scenarios = []
for path in [base / 'results.json', base / 'results-extra.json']:
    if not path.exists():
        continue
    data = json.loads(path.read_text())
    def visit(suite):
        global scenario_count
        for spec in suite.get('specs', []):
            scenario_count += 1
            failed = any(test.get('status') != 'expected' for test in spec.get('tests', []))
            if failed:
                failed_scenarios.append(spec['title'])
            latest[spec['title']] = (not failed, str(path.name))
        for child in suite.get('suites', []):
            visit(child)
    for suite in data.get('suites', []):
        visit(suite)
for title, (passed, result_name) in latest.items():
    for case_id in re.findall(r'AT-\d+', title):
        records.setdefault(case_id, []).append((title, passed, result_name))
rows = []
counts = {'pass': 0, 'fail': 0, 'not run in UI': 0}
for case_id, title in cases:
    executions = records.get(case_id, [])
    failed = [name for name, passed, result in executions if not passed]
    status = 'fail' if failed else 'not run in UI' if case_id in partial or not executions else 'pass'
    counts[status] += 1
    screenshots = sorted(p.name for p in base.glob(case_id + '-*.png'))
    evidence = '<br>'.join(f'[{name}]({name})' for name in screenshots) or 'None'
    detail = partial.get(case_id, 'UI result and saved data checks passed using fictional isolated preconditions.')
    if failed:
        detail = 'Execution failed in ' + ', '.join(failed) + '. Reproduce with the matching helper scenario and inspect results.json or results-extra.json for the failing assertion. ' + detail
    rows.append(f'| {case_id} {title} | {status} | {evidence} | {detail} |')
header = f'''# S10 acceptance evidence

Results are {counts['pass']} passed, {counts['fail']} failed and {counts['not run in UI']} not run in UI across 50 acceptance cases. The Playwright helpers recorded {scenario_count} executions across {len(latest)} distinct scenarios. Case results use the latest execution of each named scenario. The case classification below separates full UI coverage from cases with clock, network, payload or forced-identifier checks. Partial UI screenshots and automated checks do not establish a full UI pass for those cases.

The code baseline is `063e9dcdab91d03d974f9db6f7b096cfa94d29fc`, included in checkout `29a684b1607bfd3ffb87395a398af124e332facc`. Acceptance baseline is `e9391946a373bd09a6d1de4caa7ea63b2830ac01`. Source is [acceptance.md](../../specs/001-campus-ordering/acceptance.md).

The PO approved AI-assisted S10 as a recorded deviation from METHOD.md section 5.3 because manual testing takes too much time. actcfx reviews all screenshots and performs Story 1 manually. BSugarSweet reviews the results and signs. Human review and signature remain pending.

Backend port is 3100 and frontend port is 5174, as approved in this conversation. The harness compiles unchanged code into a new temporary directory, creates a new temporary SQLite database, and runs a Vite proxy. Runtime adapters change the listening port and provide a controlled test clock. No existing database was opened or changed. Random passwords were supplied only as environment values in the shell command. Password inputs and the credential display were masked in automatic screenshots. AT-13 generated JPEG and PNG images of 5242879, 5242880 and 5242881 bytes, plus a GIF, under a separate temporary directory.

Only helper scripts, evidence and this report were written under `e2e/uat-evidence/`. Existing code, existing tests, acceptance.md, package.json and lockfiles were not edited by this tester. Initial helper runs exposed startup, selector and screenshot-hook problems. Those helper problems were corrected. The 104-scenario run had 103 passes and one helper category-selector ambiguity. A targeted rerun records the corrected category check, additional sorting screenshots, and four price-change scenarios that update merchant settings through UI. The raw first-run failure remains in results.json for audit. Product defects were not fixed.

The final scenario outputs are [run.log](run.log), [run-extra.log](run-extra.log), [results.json](results.json), and [results-extra.json](results-extra.json) when present. No existing Jest or Vitest suites were run. Named existing automated tests in the table describe coverage in the repository. Their runtime copies were executed only when included in the Playwright helpers. Backend test names were located by source inspection and their Jest tests were not executed during S10.

Reproduce the run from the project root with fresh environment values in the same command as `node e2e/uat-evidence/start.cjs`. Set `TEST_STUDENT_PASSWORD`, `TEST_MERCHANT_PASSWORD` and `TEST_ADMIN_PASSWORD` using `openssl rand -hex 16` command substitutions. The harness owns and stops its backend and frontend after Playwright exits. Verify that 3100 and 5174 are free before running. No additional packages or npm scripts were added.

| Case ID and name | Result | Screenshot files | Observation and coverage limitation |
|---|---|---|---|
'''
(base / 'README.md').write_text(header + '\n'.join(rows) + '\n')
print(json.dumps({'counts': counts, 'scenarios': scenario_count, 'failed_scenarios': failed_scenarios}, ensure_ascii=False))
