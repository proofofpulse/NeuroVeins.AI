# NeuroVeins.AI

**A software verification working record by Proof of Pulse Technologies**

![Animated simulation of an evidence check in the NeuroVeins.AI Network Lab](assets/network-replay.gif)

*Simulation replay using synthetic data.*

The [Network Lab](https://proofofpulse.github.io/NeuroVeins.AI/) illustrates three checks: where an answer came from, what record would survive a process restart, and what evidence would justify bringing a recovered worker back into service. The same verification questions apply to the record-persistence and reconciliation work planned for POP’s ground demonstrator in Goa. The lab is a software simulation. The physical demonstrator has its own tests and evidence.

## Run the simulation

Choose **Verify an answer**, **Filter input**, or **Recover a worker**. The animated fibers show the active stages. Use **Pause motion** to hold the view. To run offline, download the repository and open `index.html` in a browser.

## What will qualify as a local prototype

1. Ingest a text request and a synthetic sensor event, with source identifiers.
2. Persist an observation and retrieve it with its source to verify a reply.
3. Capture the worker’s on-disk state at a controlled fault point, terminate the process, and inject loss of its working storage.
4. Restore from a checkpoint held outside the failed storage. Reconcile replay against expected records and verify the resulting state before admitting work.
5. Close each run under a separate identifier. Keep the commands, artifact hashes, clock basis, disk capture, and outcomes, including failed and aborted runs, in a supervisor-owned record the worker cannot write.

The public lab uses scripted events. The first evidence work is the local process-failure and verified-restore test. An initial single-host check passed for injected loss of the worker’s working directory, and a corrupted checkpoint was rejected. A host or physical media failure remains outside that result.

[Verification scope and evidence policy](WHY_NEUROVEINS.md)
