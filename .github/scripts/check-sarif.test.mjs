import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { after, before, describe, it } from 'node:test'
import { blockingFindings } from './check-sarif.mjs'

const rule = (id, { severity, level } = {}) => ({
  id,
  ...(level && { defaultConfiguration: { level } }),
  properties: severity === undefined ? {} : { 'security-severity': severity },
})

const resultOf = (ruleId, extra = {}) => ({
  ruleId,
  message: { text: `problem found by ${ruleId}` },
  locations: [{ physicalLocation: { artifactLocation: { uri: 'src/main.ts' }, region: { startLine: 7 } } }],
  ...extra,
})

// The shape CodeQL writes: the rules come from a query pack, listed as an extension of the tool.
const codeqlReport = (rules, results) => ({
  version: '2.1.0',
  runs: [
    {
      tool: { driver: { name: 'CodeQL' }, extensions: [{ name: 'other-pack' }, { name: 'query-pack', rules }] },
      results: results.map(result => ({
        ...result,
        rule: {
          id: result.ruleId,
          index: rules.findIndex(({ id }) => id === result.ruleId),
          toolComponent: { index: 1 },
        },
      })),
    },
  ],
})

const driverReport = (rules, results) => ({
  version: '2.1.0',
  runs: [{ tool: { driver: { name: 'scanner', rules } }, results }],
})

const ruleIds = report => blockingFindings(report).map(finding => finding.ruleId)

describe('blockingFindings', () => {
  it('finds nothing in a clean report', () => {
    assert.deepEqual(blockingFindings(codeqlReport([rule('a', { severity: '9.8' })], [])), [])
  })

  for (const report of [codeqlReport, driverReport]) {
    it(`blocks a severity of 7.0 or more with rules as in ${report.name}`, () => {
      const rules = [rule('high', { severity: '7.0' }), rule('medium', { severity: '6.9' })]

      assert.deepEqual(ruleIds(report(rules, [resultOf('medium'), resultOf('high')])), ['high'])
    })
  }

  it('blocks a rule that is an error by default, even without a security severity', () => {
    const rules = [rule('broken', { level: 'error' }), rule('style', { level: 'warning' }), rule('silent')]

    assert.deepEqual(
      ruleIds(
        codeqlReport(
          rules,
          rules.map(({ id }) => resultOf(id)),
        ),
      ),
      ['broken'],
    )
  })

  it('lets the level of the result replace the default of its rule', () => {
    const rules = [rule('raised', { level: 'note' }), rule('lowered', { level: 'error' })]
    const results = [resultOf('raised', { level: 'error' }), resultOf('lowered', { level: 'warning' })]

    assert.deepEqual(ruleIds(codeqlReport(rules, results)), ['raised'])
  })

  it('finds a rule referenced only by its index', () => {
    const report = driverReport([rule('high', { severity: '8.1' })], [resultOf('high', { ruleId: undefined })])
    report.runs[0].results[0].ruleIndex = 0

    assert.deepEqual(ruleIds(report), ['high'])
  })

  it('reads every run', () => {
    const report = driverReport([rule('high', { severity: '8.1' })], [resultOf('high')])
    report.runs.push(...report.runs)

    assert.equal(blockingFindings(report).length, 2)
  })

  it('says what was found and where', () => {
    const [finding] = blockingFindings(driverReport([rule('high', { severity: '8.1' })], [resultOf('high')]))

    assert.deepEqual(finding, {
      ruleId: 'high',
      severity: 8.1,
      level: 'warning',
      location: 'src/main.ts:7',
      message: 'problem found by high',
    })
  })

  for (const report of [{}, { runs: [] }, { runs: [{ tool: { driver: {} } }] }]) {
    it(`rejects ${JSON.stringify(report)}, which is not an analysis`, () => {
      assert.throws(() => blockingFindings(report))
    })
  }

  it('rejects a result whose rule is not described, because it cannot be judged', () => {
    assert.throws(() => blockingFindings(driverReport([], [resultOf('unknown')])), /unknown/)
  })
})

describe('check-sarif.mjs', () => {
  let folder

  before(() => {
    folder = mkdtempSync(path.join(tmpdir(), 'check-sarif-'))
  })

  after(() => rmSync(folder, { recursive: true, force: true }))

  const run = (...args) =>
    spawnSync(process.execPath, [path.join(import.meta.dirname, 'check-sarif.mjs'), ...args], { encoding: 'utf8' })

  const reportsIn = (name, content) => {
    const reports = mkdtempSync(path.join(folder, 'reports-'))
    writeFileSync(path.join(reports, name), content)
    return reports
  }

  const withSeverity = severity => JSON.stringify(codeqlReport([rule('x', { severity })], [resultOf('x')]))

  it('exits with 0 when nothing blocks', () => {
    assert.equal(run(reportsIn('javascript.sarif', withSeverity('5.0'))).status, 0)
  })

  it('exits with 1 and lists the findings of a folder', () => {
    const { status, stderr } = run(reportsIn('javascript.sarif', withSeverity('7.5')))

    assert.equal(status, 1)
    assert.match(stderr, /src\/main\.ts:7/)
  })

  it('reads a single file', () => {
    const reports = reportsIn('javascript.sarif', withSeverity('7.5'))

    assert.equal(run(path.join(reports, 'javascript.sarif')).status, 1)
  })

  it('fails when the file does not exist', () => {
    assert.notEqual(run(path.join(folder, 'missing.sarif')).status, 0)
  })

  it('fails when the folder has no report', () => {
    assert.notEqual(run(reportsIn('notes.txt', '')).status, 0)
  })

  it('fails when the report cannot be read', () => {
    assert.notEqual(run(reportsIn('javascript.sarif', '{ "runs":')).status, 0)
  })

  it('fails without a path', () => {
    assert.notEqual(run().status, 0)
  })
})
