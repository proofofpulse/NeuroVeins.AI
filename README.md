# NeuroVeins.AI

**An active research and development project at Proof of Pulse Technologies**

NeuroVeins.AI explores how an AI system can trace an answer to its evidence, carry the right context across a task, and verify its state before resuming work after an interruption.

![Synthetic replay of the NeuroVeins.AI Network Lab](assets/network-replay.gif)

## Explore the Network Lab

Open the [interactive Network Lab](https://proofofpulse.github.io/NeuroVeins.AI/) and choose **Verify an answer**, **Filter input**, or **Recover a worker**. Each scenario uses synthetic data to illustrate a design goal. You can also run the lab offline by downloading the repository and opening `index.html`.

## What POP is working on

| Workstream | Focus |
|---|---|
| Evidence-grounded answers | Retrieve an observation with its source, check the candidate answer, and return a traceable result. |
| Brain-inspired information flow | Prioritize relevant inputs, retain a bounded working context, and draw on a separate evidence store. |
| Recovery and continuity | Verify recovered state before reopening ordinary work. |
| Live model evaluation | Prepare a consistent task suite and capture versioned outputs for scoring. |

The public lab is a simulation. POP has also recorded scoped software recovery trials. The [verification register](WHY_NEUROVEINS.md) describes those observations and the evidence needed for the separate physical bench.

## Public repository scope

This repository contains the Network Lab, synthetic demo assets, and public project documentation. POP keeps model weights, training data, private implementation, internal engineering documents, and credentials outside the public release.
