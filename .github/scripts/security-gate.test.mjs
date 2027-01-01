import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { describe, it } from 'node:test'
import { evaluateGate } from './security-gate.mjs'

const passing = { quick: 'success', codeql: 'success', images: 'success', codeChanged: true, imagesChanged: true }

describe('evaluateGate', () => {
  for (const [quick, codeql, images, codeChanged, imagesChanged, passed] of [
    ['success', 'success', 'success', true, true, true],
    ['success', 'skipped', 'skipped', false, false, true],
    ['success', 'success', 'skipped', true, false, true],
    ['failure', 'skipped', 'skipped', true, true, false],
    ['success', 'skipped', 'success', true, true, false],
    ['success', 'success', 'cancelled', true, true, false],
  ]) {
    it(`${passed ? 'passes' : 'fails'} with ${quick}, ${codeql}, ${images}, ${codeChanged}, ${imagesChanged}`, () => {
      const verdict = evaluateGate({ quick, codeql, images, codeChanged, imagesChanged })

      assert.equal(verdict.passed, passed)
      assert.equal(verdict.reasons.length === 0, passed)
    })
  }

  it('fails when quick was skipped', () => {
    assert.equal(evaluateGate({ ...passing, quick: 'skipped' }).passed, false)
  })

  it('fails when a job that did not need to run failed anyway', () => {
    assert.equal(evaluateGate({ ...passing, codeql: 'failure', codeChanged: false }).passed, false)
  })

  it('names the job that blocks the merge', () => {
    const { reasons } = evaluateGate({ ...passing, images: 'skipped' })

    assert.equal(reasons.length, 1)
    assert.match(reasons[0], /images.*skipped/)
  })

  for (const field of Object.keys(passing)) {
    it(`fails when ${field} is missing`, () => {
      assert.equal(evaluateGate({ ...passing, [field]: undefined }).passed, false)
    })

    it(`fails when ${field} is not recognized`, () => {
      assert.equal(evaluateGate({ ...passing, [field]: 'neutral' }).passed, false)
    })
  }
})

describe('security-gate.mjs', () => {
  const run = variables =>
    spawnSync(process.execPath, [path.join(import.meta.dirname, 'security-gate.mjs')], {
      encoding: 'utf8',
      env: variables,
    })

  const documentationOnly = {
    QUICK_RESULT: 'success',
    CODEQL_RESULT: 'skipped',
    IMAGES_RESULT: 'skipped',
    CODE_CHANGED: 'false',
    IMAGES_CHANGED: 'false',
  }

  it('exits with 0 when the gate passes', () => {
    assert.equal(run(documentationOnly).status, 0)
  })

  it('exits with 1 and says why when the gate fails', () => {
    const { status, stderr } = run({ ...documentationOnly, QUICK_RESULT: 'failure' })

    assert.equal(status, 1)
    assert.match(stderr, /quick/)
  })

  it('exits with 1 when a flag is empty because quick never set it', () => {
    assert.equal(run({ ...documentationOnly, CODE_CHANGED: '' }).status, 1)
  })

  it('exits with 1 without any variable', () => {
    assert.equal(run({}).status, 1)
  })
})
