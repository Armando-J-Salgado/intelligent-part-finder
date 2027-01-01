// CodeQL ends green even when it finds a vulnerability, so this reads its report (SARIF) and fails on what blocks.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'

const BLOCKING_SEVERITY = 7

// CodeQL lists its rules in the query packs (extensions of the tool); other scanners list them in the driver.
function ruleOf(run, result) {
  const componentIndex = result.rule?.toolComponent?.index
  const component = componentIndex >= 0 ? run.tool.extensions?.[componentIndex] : run.tool.driver
  const id = result.ruleId ?? result.rule?.id
  const rule = component?.rules?.[result.rule?.index ?? result.ruleIndex] ?? component?.rules?.find(r => r.id === id)
  if (!rule) throw new Error(`The report does not describe the rule '${id}'`)
  return rule
}

function findingOf(run, result) {
  const rule = ruleOf(run, result)
  const severity = rule.properties?.['security-severity']
  const place = result.locations?.[0]?.physicalLocation
  return {
    ruleId: rule.id,
    severity: severity === undefined ? undefined : Number(severity),
    // SARIF: a result without a level takes the default of its rule, and that one is 'warning' when not given.
    level: result.level ?? rule.defaultConfiguration?.level ?? 'warning',
    location: `${place?.artifactLocation?.uri}:${place?.region?.startLine}`,
    message: result.message?.text,
  }
}

export function blockingFindings(sarif) {
  if (!sarif.runs?.length) throw new Error('The report has no analysis')

  return sarif.runs
    .flatMap(run => {
      if (!Array.isArray(run.results)) throw new Error('The analysis has no list of results')
      return run.results.map(result => findingOf(run, result))
    })
    .filter(finding => finding.level === 'error' || finding.severity >= BLOCKING_SEVERITY)
}

function reportsAt(target) {
  if (!statSync(target).isDirectory()) return [target]
  const reports = readdirSync(target).filter(name => name.endsWith('.sarif'))
  if (reports.length === 0) throw new Error(`There is no SARIF report in ${target}`)
  return reports.map(name => path.join(target, name))
}

// Node older than 24.2 has no import.meta.main: there the script runs, instead of passing without doing anything.
if (import.meta.main !== false) {
  const target = process.argv[2]
  if (!target) throw new Error('Usage: node check-sarif.mjs <report or folder>')

  const findings = reportsAt(target).flatMap(file => blockingFindings(JSON.parse(readFileSync(file, 'utf8'))))

  if (findings.length === 0) {
    console.log('CodeQL found nothing that blocks the merge.')
  } else {
    for (const { ruleId, severity, level, location, message } of findings) {
      console.error(`${location} ${ruleId} (severity ${severity ?? 'none'}, level ${level}): ${message}`)
    }
    console.error(`${findings.length} blocking finding(s).`)
    process.exitCode = 1
  }
}
