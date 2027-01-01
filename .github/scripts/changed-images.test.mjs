import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { after, before, describe, it } from 'node:test'
import { changedImages, codeChanged } from './changed-images.mjs'

describe('changedImages', () => {
  it('returns the service that changed', () => {
    assert.deepEqual(changedImages(['identity-service/src/main.ts']), ['identity-service'])
  })

  it('returns the site when frontend changed', () => {
    assert.deepEqual(changedImages(['frontend/package.json']), ['frontend'])
  })

  it('returns each application once, in order', () => {
    const files = ['vehicle-service/a.ts', 'ai-service/Dockerfile', 'vehicle-service/b.ts']

    assert.deepEqual(changedImages(files), ['ai-service', 'vehicle-service'])
  })

  it('returns nothing for changes outside the applications', () => {
    const files = [
      'workspace/package.json',
      'docs/architecture/ADR.md',
      '.github/workflows/ci.yml',
      'infrastructure/docker/compose.yaml',
      'docs/identity-service/notes.md',
      'frontend.md',
    ]

    assert.deepEqual(changedImages(files), [])
  })

  it('ignores a folder name that could not be a safe image name', () => {
    assert.deepEqual(changedImages(['$(id)-service/Dockerfile', 'a b-service/Dockerfile']), [])
  })
})

describe('codeChanged', () => {
  it('is false for documentation, markdown and team files', () => {
    const files = ['docs/brand/preview.html', 'README.md', 'identity-service/README.md', '.claude/agents/coder.md']

    assert.equal(codeChanged(files), false)
  })

  it('is false when nothing changed', () => {
    assert.equal(codeChanged([]), false)
  })

  for (const file of [
    '.github/workflows/ci.yml',
    'workspace/package.json',
    'frontend/src/app/page.tsx',
    '.gitignore',
    '.claude/skills/diagrams/render.mjs',
  ]) {
    it(`is true for ${file}`, () => {
      assert.equal(codeChanged(['README.md', file]), true)
    })
  }
})

describe('changed-images.mjs', () => {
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

  const run = (base, head) => {
    const output = path.join(repository, '.git', 'github-output')
    writeFileSync(output, '')
    const { status, stderr } = spawnSync(process.execPath, [path.join(import.meta.dirname, 'changed-images.mjs')], {
      cwd: repository,
      encoding: 'utf8',
      env: { ...process.env, BASE_SHA: base, HEAD_SHA: head, GITHUB_OUTPUT: output },
    })
    return { status, stderr, outputs: readFileSync(output, 'utf8') }
  }

  let base

  before(() => {
    repository = mkdtempSync(path.join(tmpdir(), 'changed-images-'))
    git('init', '--quiet')
    write('identity-service/Dockerfile', 'FROM node\n')
    write('vehicle-service/Dockerfile', 'FROM node\n')
    write('vehicle-service/package.json', '{}\n')
    write('frontend/Dockerfile', 'FROM node\n')
    write('frontend/page.tsx', 'export default 1\n')
    write('README.md', 'title\n')
    base = commit()
  })

  after(() => rmSync(repository, { recursive: true, force: true }))

  const changesSinceBase = change => {
    git('checkout', '--quiet', '--detach', base)
    change()
    return run(base, commit())
  }

  it('reports a documentation change', () => {
    const { status, outputs } = changesSinceBase(() => write('README.md', 'new title\n'))

    assert.equal(status, 0)
    assert.equal(outputs, 'images=\ncode_changed=false\nimages_changed=false\n')
  })

  it('reports the application that changed', () => {
    const { outputs } = changesSinceBase(() => write('frontend/page.tsx', 'export default 2\n'))

    assert.equal(outputs, 'images=frontend\ncode_changed=true\nimages_changed=true\n')
  })

  it('reports both sides of a file moved between applications', () => {
    const { outputs } = changesSinceBase(() =>
      renameSync(path.join(repository, 'frontend/page.tsx'), path.join(repository, 'identity-service/page.tsx')),
    )

    assert.match(outputs, /^images=frontend identity-service$/m)
  })

  it('does not build an application that was deleted', () => {
    const { outputs } = changesSinceBase(() =>
      rmSync(path.join(repository, 'vehicle-service'), { recursive: true, force: true }),
    )

    assert.equal(outputs, 'images=\ncode_changed=true\nimages_changed=false\n')
  })

  it('fails and names an application that is still there without its Dockerfile', () => {
    const { status, stderr } = changesSinceBase(() => rmSync(path.join(repository, 'vehicle-service/Dockerfile')))

    assert.notEqual(status, 0)
    assert.match(stderr, /without a Dockerfile: vehicle-service/)
  })

  it('ignores what the base branch gained after the pull request started', () => {
    git('checkout', '--quiet', '--detach', base)
    write('identity-service/new.ts', 'export {}\n')
    const newBase = commit()
    git('checkout', '--quiet', '--detach', base)
    write('frontend/page.tsx', 'export default 3\n')

    assert.match(run(newBase, commit()).outputs, /^images=frontend$/m)
  })

  it('fails when a commit of the pull request cannot be found', () => {
    assert.notEqual(run(base, '0'.repeat(40)).status, 0)
  })

  it('fails when a commit was not given', () => {
    assert.notEqual(run('', base).status, 0)
  })
})
