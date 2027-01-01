// Tells the release workflow which applications changed since the latest version each one published.
import { execFileSync } from 'node:child_process'
import { appendFileSync, existsSync, readdirSync } from 'node:fs'
import { APPLICATION } from './changed-images.mjs'

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' })

function applications() {
  return readdirSync('.', { withFileTypes: true })
    .filter(entry => entry.isDirectory() && APPLICATION.test(`${entry.name}/`))
    .map(entry => entry.name)
    .filter(name => existsSync(`${name}/Dockerfile`))
    .sort()
}

function latestTag(application) {
  // The pattern of git also matches the tags of an application whose name starts with this one and "-v".
  const version = new RegExp(`^${application}-v\\d+\\.\\d+\\.\\d+$`)
  return git('tag', '--list', `${application}-v*`, '--sort=-version:refname')
    .split('\n')
    .find(tag => version.test(tag))
}

function changedSinceLatestVersion(application, head) {
  const tag = latestTag(application)
  return !tag || git('diff', '--name-only', `refs/tags/${tag}`, head, '--', application) !== ''
}

// Node older than 24.2 has no import.meta.main: there the script runs, instead of passing without doing anything.
if (import.meta.main !== false) {
  const head = process.env.HEAD_SHA
  if (!head) throw new Error('HEAD_SHA is required')

  const changed = applications().filter(application => changedSinceLatestVersion(application, head))
  const output = `applications=${JSON.stringify(changed)}`

  console.log(output)
  appendFileSync(process.env.GITHUB_OUTPUT, `${output}\n`)
}
