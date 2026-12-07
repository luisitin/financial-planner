export const meta = {
  name: 'ux-seq',
  description: 'Run lean usability jobs one after another (each a build, then an independent check) and return every result together',
  phases: [{ title: 'Sequence', detail: 'one job at a time, in the order given' }],
}
// args: {script, keys: [...]}: the jobs of one batch, in order; a later job builds on what the earlier one committed in the same worktree
phase('Sequence')
const out = []
for (const k of args.keys) {
  let r = null
  try { r = await workflow({ scriptPath: args.script }, { key: k }) } catch (e) { log(`job ${k} did not finish: ${String(e).slice(0, 200)}`) }
  out.push({ key: k, script: args.script.replace(/^.*ux-lean-batch-/, '').replace(/\.js$/, ''), result: r })
}
return out
