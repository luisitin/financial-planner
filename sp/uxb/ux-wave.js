export const meta = {
  name: 'ux-wave',
  description: 'Run a wave of lean usability jobs (build, then an independent check) and return every result together',
  phases: [{ title: 'Wave', detail: 'one build and one check per job' }],
}
// args: {script, keys: [...]} for one batch, or {jobs: [{script, key}, ...]} for jobs of several batches
phase('Wave')
const jobs = args.jobs || args.keys.map(k => ({ script: args.script, key: k }))
const res = await parallel(jobs.map(j => () => workflow({ scriptPath: j.script }, { key: j.key })))
return jobs.map((j, i) => ({ key: j.key, script: j.script.replace(/^.*ux-lean-batch-/, '').replace(/\.js$/, ''), result: res[i] }))
