# What the NeuroVeins.AI Network Lab demonstrates

**Proof of Pulse Technologies**

The Network Lab is a working record of a software verification pattern. The pattern connects a result to its evidence, preserves the record across a restart, and checks recovery before resuming service. POP’s planned air-gapped orbital data centre has a separate ground demonstrator in Goa. Record persistence and reconciliation in that programme, including C04 and C05, ask related questions at the physical bench. Each workstream produces its own evidence.

| Scenario | What the current simulation shows | Evidence required from the local prototype |
|---|---|---|
| Verify an answer | A scripted draft value is corrected against a synthetic observation. | A stored event can be independently retrieved by identifier and reproduced with the same source reference. |
| Filter input | A synthetic event with no source is rejected. | Rejection can be reproduced and the rejected event cannot update the evidence store. |
| Recover a worker | A scripted sequence depicts isolation, checkpoint restore, replay, and a health check. | A separate running process is terminated. A replacement reads a persisted checkpoint, reconciles the replay against expected records, and passes a health check. |

## Evidence to retain

For each test run, retain the exact code revision, test inputs, checkpoint identifier, expected and actual records, replay result, and final health verdict. Keep failed and inconclusive runs with the successful ones. Any performance ratio requires a named workload, comparable conditions, and published measurements. Ground-demonstrator evidence has priority over broader software comparisons.
