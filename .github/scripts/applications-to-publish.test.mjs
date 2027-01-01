import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, it } from 'node:test'

describe('applications-to-publish.mjs', () => {
  let repository

  const git = (...args) => execFileSync('git', args, { cwd: repository, encoding: 'utf8' }).trim()

  const write = (file, content) => {
    mkdirSync(path.dirname(path.join(repository, file)), { recursive: true })
    writeFileSync(path.join(repository, file), content)
  }

  const commit = () => {
    git('add', '--all')
    git('-c', 'user.name=test', '-c', 'user.email=test@example.com', 'commit', '--quiet', '--message', 'change')
    return git('rev-parse', 'HEAD')
  }

  const tag = (...names) => names.forEach(name => git('tag', name))

  const run = head => {
    const output = path.join(repository, '.git', 'github-output')
    writeFileSync(output, '')
    const { status } = spawnSync(process.execPath, [path.join(import.meta.dirname, 'applications-to-publish.mjs')], {
      cwd: repository,
      env: { ...process.env, HEAD_SHA: head, GITHUB_OUTPUT: output },
    })
    return { status, outputs: readFileSync(output, 'utf8') }
  }

  const published = (head = git('rev-parse', 'HEAD')) => {
    const { status, outputs } = run(head)
    assert.equal(status, 0)
    return JSON.parse(/^applications=(.*)$/m.exec(outputs)[1])
  }

  beforeEach(() => {
    repository = mkdtempSync(path.join(tmpdir(), 'applications-to-publish-'))
    git('init', '--quiet')
    write('identity-service/Dockerfile', 'FROM node\n')
    write('identity-service/main.ts', 'export default 1\n')
    write('vehicle-service/Dockerfile', 'FROM node\n')
    write('frontend/Dockerfile', 'FROM node\n')
    write('docs/notes.md', 'notes\n')
    write('workspace/package.json', '{}\n')
    commit()
  })

  afterEach(() => rmSync(repository, { recursive: true, force: true }))

  const tagAll = version => tag(...['frontend', 'identity-service', 'vehicle-service'].map(n => `${n}-v${version}`))

  it('publishes every application that has no tag', () => {
    assert.deepEqual(published(), ['frontend', 'identity-service', 'vehicle-service'])
  })

  it('only takes as applications the site and the services that have a Dockerfile', () => {
    write('draft-service/main.ts', 'export {}\n')
    write('tools/Dockerfile', 'FROM node\n')
    commit()

    assert.deepEqual(published(), ['frontend', 'identity-service', 'vehicle-service'])
  })

  it('publishes nothing when nothing changed since the tags', () => {
    tagAll('0.1.1')

    assert.deepEqual(published(), [])
  })

  it('publishes only the application whose folder changed', () => {
    tagAll('0.1.1')
    write('identity-service/main.ts', 'export default 2\n')
    commit()

    assert.deepEqual(published(), ['identity-service'])
  })

  it('publishes nothing for changes outside the applications', () => {
    tagAll('0.1.1')
    write('docs/notes.md', 'new notes\n')
    write('workspace/package.json', '{ "private": true }\n')
    commit()

    assert.deepEqual(published(), [])
  })

  it('does not lose the changes of a run that never happened', () => {
    tagAll('0.1.1')
    write('identity-service/main.ts', 'export default 2\n')
    commit()
    write('frontend/page.tsx', 'export default 1\n')
    commit()

    assert.deepEqual(published(), ['frontend', 'identity-service'])
  })

  it('takes the latest tag in version order, not in alphabetical order', () => {
    tagAll('0.1.9')
    write('identity-service/main.ts', 'export default 2\n')
    commit()
    tag('identity-service-v0.1.10')

    assert.deepEqual(published(), [])
  })

  it('ignores tags that are not a version of that application', () => {
    write('frontend-vin-service/Dockerfile', 'FROM node\n')
    commit()
    tag('frontend-vin-service-v0.1.1', 'identity-service-v0.1.1', 'vehicle-service-v0.1.1', 'frontend-vnext')

    assert.deepEqual(published(), ['frontend'])
  })

  it('does not publish an application that was deleted', () => {
    tagAll('0.1.1')
    rmSync(path.join(repository, 'vehicle-service'), { recursive: true, force: true })
    commit()

    assert.deepEqual(published(), [])
  })

  it('compares with the commit being published, not with what came after it', () => {
    tagAll('0.1.1')
    const head = git('rev-parse', 'HEAD')
    write('identity-service/main.ts', 'export default 2\n')
    commit()

    assert.deepEqual(published(head), [])
  })

  it('fails when the commit was not given', () => {
    assert.notEqual(run('').status, 0)
  })
})
