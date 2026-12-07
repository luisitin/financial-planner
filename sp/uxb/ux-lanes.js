export const meta = {
  name: 'ux-lanes',
  description: 'Run lean usability jobs in lanes: the jobs of a lane one after another in one worktree, the lanes side by side',
  phases: [{ title: 'Lanes', detail: 'one build and one check per job' }],
}
// args: {script, lanes: [[key, key...], [key], ...]}: a later key of a lane builds on what the earlier one committed in the same worktree
phase('Lanes')
const tag = args.script.replace(/^.*ux-lean-batch-/, '').replace(/\.js$/, '')
const res = await parallel(args.lanes.map(lane => async () => {
  const out = []
  for (const k of lane) {
    let r = null
    try { r = await workflow({ scriptPath: args.script }, { key: k }) } catch (e) { log(`job ${k} did not finish: ${String(e).slice(0, 200)}`) }
    out.push({ key: k, script: tag, result: r })
  }
  return out
}))
return res.filter(Boolean).flat()
