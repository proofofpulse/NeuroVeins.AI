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
3. Terminate a separate running worker process during a test.
4. Start a replacement worker from a real persisted checkpoint, verify replay against the expected record, and pass a health check before resuming service.
5. Save the commands, expected results, actual results, and failed runs with the exact revision tested.

The current lab uses scripted events. The next evidence milestone is the local process-failure and verified-restore test above.

[Verification scope and evidence policy](WHY_NEUROVEINS.md)
