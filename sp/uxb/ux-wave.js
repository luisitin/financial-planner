export const meta = {
  name: 'ux-wave',
  description: 'Run a wave of lean usability jobs (build, then an independent check) and return every result together',
  phases: [{ title: 'Wave', detail: 'one build and one check per job' }],
}
phase('Wave')
const keys = args.keys
const res = await parallel(keys.map(k => () => workflow({ scriptPath: args.script }, { key: k })))
return keys.map((k, i) => ({ key: k, result: res[i] }))
