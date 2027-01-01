// Decides whether a pull request can be merged. Anything it does not recognize blocks the merge.

export function evaluateGate({ quick, codeql, images, codeChanged, imagesChanged }) {
  const reasons = []
  const jobs = [
    { name: 'quick', result: quick, needed: true },
    { name: 'codeql', result: codeql, needed: codeChanged },
    { name: 'images', result: images, needed: imagesChanged },
  ]

  for (const { name, result, needed } of jobs) {
    if (typeof needed !== 'boolean') reasons.push(`It is unknown whether ${name} had to run`)
    if (result === 'success' || (result === 'skipped' && needed === false)) continue
    reasons.push(`${name} ended as '${result}'`)
  }

  return { passed: reasons.length === 0, reasons }
}

const flag = value => ({ true: true, false: false })[value]

// Node older than 24.2 has no import.meta.main: there the script runs, instead of passing without doing anything.
if (import.meta.main !== false) {
  const { QUICK_RESULT, CODEQL_RESULT, IMAGES_RESULT, CODE_CHANGED, IMAGES_CHANGED } = process.env
  const { passed, reasons } = evaluateGate({
    quick: QUICK_RESULT,
    codeql: CODEQL_RESULT,
    images: IMAGES_RESULT,
    codeChanged: flag(CODE_CHANGED),
    imagesChanged: flag(IMAGES_CHANGED),
  })

  if (passed) {
    console.log('The pull request passed every check it needed.')
  } else {
    console.error(`The pull request cannot be merged:\n- ${reasons.join('\n- ')}`)
    process.exitCode = 1
  }
}
