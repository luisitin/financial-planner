// qa/fixtures/cpu-ms.mjs -- the clock of a speed check: the processor time this process has used, in ms.
// A wall clock also counts the time the process stood waiting on a busy machine: a full test run beside other work
// failed "200 settles in under 600 ms" and "the scan is fast" with nothing slower in the code. Processor time counts
// only the work done here (every thread of this process: the collector's and the compiler's too, so it reads a little
// above a wall clock on a quiet machine, never below what the code costs). The limits stay what they were.
export function cpuMs() { const u = process.cpuUsage(); return (u.user + u.system) / 1000; }
