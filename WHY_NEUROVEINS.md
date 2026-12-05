# What the NeuroVeins.AI Network Lab demonstrates

**Proof of Pulse Technologies**

The Network Lab is a working record of a software verification pattern. The pattern connects a result to its evidence, preserves the record across a restart, and checks recovery before resuming service. POP’s planned air-gapped orbital data centre has a separate ground demonstrator in Goa. Record persistence and reconciliation in that programme, including C04 and C05, ask related questions at the physical bench. Each workstream produces its own evidence.

| Scenario | What the current simulation shows | Evidence required from the local prototype |
|---|---|---|
| Verify an answer | A scripted draft value is corrected against a synthetic observation. | A stored event can be independently retrieved by identifier and reproduced with the same source reference. |
| Filter input | A synthetic event with no source is rejected. | Rejection can be reproduced and the rejected event cannot update the evidence store. |
| Recover a worker | A scripted sequence depicts isolation, checkpoint restore, replay, and a health check. | A separate running process is terminated. A replacement reads a persisted checkpoint, reconciles the replay against expected records, and passes a health check. |

## Restore test first

The first evidence work is the local process-failure and verified-restore test described in the [README](README.md#what-will-qualify-as-a-local-prototype). POP’s ground demonstrator retains priority.

On 5 December 2026, the initial single-host check killed a separate worker at a controlled point, removed its working directory, and reconciled a replacement worker’s replay against the expected observation, source and event sequence. A second run rejected a corrupted checkpoint. This was an injected worker-storage loss on one host. It provides no result for physical media loss, host power loss, or the Goa bench.

## Run register

All runs used Node.js **v24.19.0**. The first six identifiers were assigned retrospectively from the locally retained journals. Those runs have recorded source/build hashes and predate Git revision pinning. R-07 through R-09 used private harness commit `195d66c98f9047eaded61d35e41bd51b72a1d2a0`, verified against both source files before launch. The harness and full journals are private and available for controlled reviewer access. This repository publishes the summary.

| Run | Fault or check | Result |
|---|---|---|
| R-01 | Setup under worker permission restrictions | Failed before injection because the restricted worker could not call fsync. Journal retained. |
| R-02 | Worker terminated and working directory removed | Restored and reconciled against expected records. |
| R-03 | Checkpoint with appended corruption | Rejected by SHA-256 before parsing. |
| R-04 | External text and sensor inputs, source filtering, worker storage loss | Restore reconciled and supervisor probe passed. |
| R-05 | Checkpoint with appended corruption | Rejected by SHA-256 before parsing. |
| R-06 | Replay file with appended corruption | Rejected by SHA-256 before parsing. |
| R-07 | Termination after a partial checkpoint write, before close or commit | Recovered from the previous checkpoint and verified replay. |
| R-08 | Single-bit checkpoint mutation that left valid JSON | Rejected by SHA-256 before parsing. |
| R-09 | Single-bit replay mutation that left valid JSON | Rejected by SHA-256 before parsing. |

In R-07, the supervisor had completed the flush of the previous checkpoint and replay copies before instructing the worker to begin the next checkpoint. The worker wrote a partial JSON prefix and signaled a barrier with the new file still open. The supervisor captured and hashed that prefix, terminated the worker, and removed the worker directory. The next checkpoint was never committed. The earlier flush is an observed OS result and has no power-loss validation.

The worker reported a hash in response to a nonce-bearing probe. The supervisor independently read and hashed the restored file and checked the decoded answer, source, request ID, and event sequence against expected values. The reported hash had to match the independently computed hash.

R-07 through R-09 use supervisor-assigned sequence numbers and a Windows host UTC wall clock anchored to the supervisor’s monotonic timer. R-07’s relative wall-clock offset was −0.342 ms immediately before the kill and −0.057 ms when termination was observed. Those are local clock residuals. External synchronization and absolute clock uncertainty were unmeasured. The supervisor and its evidence storage remained available throughout, and failure of either is outside the test scope.

## Evidence to retain

- Record a run identifier, exact tested revision, source and runtime or image hashes, commands, and inputs.
- Retain the fault mechanism, checkpoint commit state, and captured worker files and digests at the fault point.
- Keep checkpoint and replay inputs outside the storage selected for failure. Record the clock reference, offset observations, uncertainty and supervisor-assigned sequence.
- Append events to a supervisor-owned run record and verify that the restricted worker cannot write to it.
- Close each record with expected and actual results, aborts, replay reconciliation, health verdict, and a journal digest. Retain failed and inconclusive runs alongside successful ones.

Any performance ratio requires a named workload, comparable conditions, and published measurements.
