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

A follow-up run ingested an external text question and sensor observation, rejected an event with no source before storage, and checked the restored answer, source and request identifiers. The replacement process answered a supervisor health probe using the hash of its restored output. Separate negative runs blocked recovery for a corrupted checkpoint and for corrupted replay data. The test used a restricted Node worker on one host and the host clock. The public animation remains a simulation.

## Evidence to retain

Capture the worker-owned files immediately before termination at the controlled fault point. Keep a verified checkpoint and replay inputs outside the storage selected for failure. The supervisor appends events to a separate run record and verifies that the restricted worker cannot write to it. Close each run under its own identifier, retaining the code and runtime or image hashes, clock basis, commands, test inputs, expected and actual records, aborts, replay result, and final health verdict. Keep failed and inconclusive runs with the successful ones. Any performance ratio requires a named workload, comparable conditions, and published measurements.
