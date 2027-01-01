// Tells the workflow which jobs a pull request needs, from the files it changes.
import { execFileSync } from 'node:child_process'
import { appendFileSync, existsSync } from 'node:fs'

// Only the characters a folder of this repository uses, because the names reach a shell as image names.
export const APPLICATION = /^(frontend|[a-z]+(?:-[a-z]+)*-service)\//
const DOCUMENTATION = /^(?:docs|\.claude)\/|\.md$/

export function changedImages(files) {
  const applications = files.map(file => APPLICATION.exec(file)?.[1]).filter(Boolean)
  return [...new Set(applications)].sort()
}

export function codeChanged(files) {
  return files.some(file => !DOCUMENTATION.test(file))
}

function changedFiles(base, head) {
  if (!base || !head) throw new Error('BASE_SHA and HEAD_SHA are required')
  // Three dots leave out what the base branch gained meanwhile. Without rename detection, a moved file is listed in
  // both places. NUL separators keep unusual file names whole.
  const diff = execFileSync('git', ['diff', '--name-only', '--no-renames', '-z', `${base}...${head}`, '--'], {
    encoding: 'utf8',
  })
  return diff.split('\0').filter(Boolean)
}

if (import.meta.main) {
  const files = changedFiles(process.env.BASE_SHA, process.env.HEAD_SHA)
  // A deleted application has changed files but nothing left to build.
  const images = changedImages(files).filter(name => existsSync(`${name}/Dockerfile`))
  const outputs = [
    `images=${images.join(' ')}`,
    `code_changed=${codeChanged(files)}`,
    `images_changed=${images.length > 0}`,
  ].join('\n')

  console.log(outputs)
  appendFileSync(process.env.GITHUB_OUTPUT, `${outputs}\n`)
}
