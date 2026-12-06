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
| R-05 | R-03’s appended-corruption test rerun on the revised harness | Rejected by SHA-256 before parsing. The revised harness ingested external fixtures, tested source filtering, verified the replay digest, and added an independent health probe on the success path. |
| R-06 | Replay file with appended corruption | Rejected by SHA-256 before parsing. |
| R-07 | Termination after a partial checkpoint write, before close or commit | Recovered from the previous checkpoint and verified replay. |
| R-08 | Single-bit checkpoint mutation that left valid JSON | Rejected by SHA-256 before parsing. |
| R-09 | Single-bit replay mutation that left valid JSON | Rejected by SHA-256 before parsing. |
| R-10 | Mid-write repeat with direct I/O observations and a separately recorded health comparison | Recovered and reconciled. Both supervisor flush calls returned normally, the worker journal append was denied, and the independently computed output hash matched the worker response. |
| R-11 | Valid checkpoint with required replay file removed | Restore blocked on `ENOENT`. No restored output was created and no health pass was issued. |
| R-12 | Valid checkpoint and present replay cut within its first event | Restore blocked with `REPLAY_INCOMPLETE_OR_INVALID`, exit 2. |
| R-13 | Mid-write kill with complete two-event replay | Restored through sequence 3. The worker’s in-memory reconstruction hash matched the supervisor’s on-disk hash. |
| R-14 | Digest-valid replay starts at sequence 3 after checkpoint sequence 1 | Restore blocked with `REPLAY_GAP`, exit 2. |
| R-15 | Repeat of missing replay with an explicit closure verdict | `restore-blocked`, `ENOENT`, exit 2. Operator message: “Required replay file is missing.” |
| R-16 | Digest-valid replay reaches sequence 2 when sequence 3 is required | Restore blocked with `REPLAY_SHORT`, exit 2. |

### R-07 through R-09

R-07 tested recovery during an uncommitted checkpoint write. R-08 and R-09 tested one-bit changes to the checkpoint and replay files, respectively. Both changed files remained valid JSON and failed SHA-256 verification before parsing.

**Expected record in R-07.** The supervisor-flushed checkpoint covered `sensor-01` (event sequence 1, 32.4 °C from T17). Its separately flushed replay file contained `request-01` (event sequence 2). Both had to survive and reconcile, producing a reply linked to that observation and request. The new checkpoint was uncommitted and could be discarded. It contained no additional accepted event. No answer or work-completion acknowledgment was sent to a caller before the kill. The worker’s internal barrier message only reported its write position. This run therefore does not measure loss of acknowledged work.

**Commitment and acknowledgment rule.** The protocol must never acknowledge to a caller that an event was recorded until the supervisor has flushed the checkpoint and replay data covering that event and committed the accepted sequence and corresponding digests in its own flushed journal. Once acknowledged, the event must be present after recovery and reconcile against that record. If reconciliation fails, recovery must stop and report the failure instead of resuming with missing work. R-07 shows that the earlier supervisor-persisted records survived and the uncommitted write produced no caller acknowledgment. The harness has no caller-facing acknowledgment path. Preservation of a caller-acknowledged event needs a separate test.

- **Receipt.** Every successful acknowledgment returns the committed sequence number and the SHA-256 digest of the committed journal entry. A retry with the same request ID and payload returns the original receipt without appending a duplicate. A retry with the same ID and a different payload is rejected.
- **Recovery selection.** Recovery uses only the latest committed journal entry and verifies the checkpoint and replay it names. If either digest fails, recovery stops and reports that the latest committed state cannot be verified. Earlier entries are never a fallback once a later entry has been acknowledged. This protocol also blocks fallback when a later committed entry exists and its receipt has yet to be delivered.
- **Torn journal tail.** Ignore only an incomplete trailing frame and treat it as uncommitted. The acknowledgment gate requires a complete, flushed entry, so that tail could not have produced a receipt under the protocol. A complete entry that fails integrity validation, a break inside the journal, or a caller receipt whose sequence or digest cannot be reconciled blocks recovery.

### Acknowledgment-path acceptance tests

| Kill window | Required recovery result |
|---|---|
| After data flush, before journal commit | Recover the previous committed record. The caller has no receipt for the new event and that event is excluded from the committed state. |
| After journal commit, before receipt delivery | Preserve the new event. Retrying its request ID with the same payload returns the original receipt and produces no duplicate. |
| After receipt delivery | Recover the acknowledged event and reconcile the caller-held sequence and journal digest against the restored record. Any mismatch blocks recovery. |

R-07 through R-16 did not exercise these three windows. R-17 through R-19 exercised them in the separate single-writer receipt prototype described below.

Separate storage-loss tests require a block when the replay file is missing or present but incomplete. R-11 and R-15 cover the missing file. R-12 covers a successful read of a truncated replay document. Retry admission after any such fault remains part of the future acknowledgment-path implementation.

**Write protocol.** The restricted worker wrote and closed the original files in its own directory. The supervisor read those bytes and wrote the checkpoint copy and the replay file to separate supervisor-owned storage on the same host with Node’s synchronous `flush: true` option. On Windows the underlying libuv fsync path uses `FlushFileBuffers`. In this harness, the previous pair was eligible for recovery after both writes and flushes returned. There was no atomic rename, atomic replacement, or crash-atomic two-file transaction. Recovery verifies the expected checkpoint and replay digests recorded in the supervisor’s pre-kill entry. R-07 had no acknowledged-path commit entry and did not exercise the proposed committed-entry rule. R-08 and R-09 exercised both digest checks. The earlier flush is an observed OS result and has no power-loss validation. R-07 demonstrates recovery from supervisor-persisted data after worker storage is removed. [Node v24.19.0 Windows filesystem implementation](https://github.com/nodejs/node/blob/v24.19.0/deps/uv/src/win/fs.c)

**Barrier and termination.** The supervisor sent `begin-checkpoint` over stdin. The worker created the next file exclusively, wrote one prefix, reported that its handle remained open, and parked indefinitely without a continuation path. The supervisor captured the quiescent file while the worker was parked. The capture ended at byte offset 27 (zero-based, exclusive), immediately before the observation value, with no expected final byte length implied. All 27 original bytes were retained in the sealed journal and extracted to a private binary-identical file. Prefix SHA-256: `1ad39847d95313b4d61148c892953096645e02426b83e805bbd6b69e8873e31d`.

The supervisor invoked Node `child.kill("SIGKILL")`. The tested Node version’s Windows libuv implementation uses `TerminateProcess` for this signal, bypassing a graceful worker shutdown. The journal recorded termination when the child’s Node `close` event resolved the supervisor’s wait. No polling was involved. [Node v24.19.0 Windows process implementation](https://github.com/nodejs/node/blob/v24.19.0/deps/uv/src/win/process.c#L1212-L1223)

The 27-byte prefix was captured as visible through the Windows OS cache while the file handle remained open. The restricted worker could not flush it. The capture establishes what the supervisor could read at the barrier and provides no evidence that those bytes had reached durable media or would survive a crash.

| Supervisor sequence | Elapsed monotonic ms | Recorded event |
|---|---:|---|
| 1 | 1,031.736 | Run opened and expected record pinned. |
| 2 | 1,039.245 | Original worker launch requested. |
| 3 | 1,282.342 | Pre-kill entry: previous checkpoint through event 1 and replay through event 2 already flushed; open-file barrier observed; 27-byte capture complete. Kill requested immediately after this journal entry. |
| 4 | 1,296.057 | Child `close` wait resolved and supervisor recorded termination. |
| 5 | 1,300.251 | Removal of the worker directory verified. |
| 6 | 1,307.417 | Replacement worker launch requested, the first logged restore event. |
| 7 | 1,468.287 | Verified replay and independent health comparison recorded at closure. |

Sequence 3 groups the flush, barrier, and capture. The journal did not timestamp those substeps separately or sample the kernel kill instant. Every interval derived from this table includes harness overhead and cannot be used as a recovery-time measurement.

**Harness identity.** The private annotated tag `restore-r07-r09-v1` (tag object `b29e25ddf959bb3869e0559db19682140966d32d`) resolves to the tested commit above. Combined source SHA-256: `3e17db3b3ad5726b83433a67847709188368504cfd48158531469261e1f96e7f`. Native Node executable SHA-256: `3602f2bb1a10f2cbab4c36886218a33c1ab3db87290e73b033c46c77147d0237`. R-07 journal SHA-256: `a6cdb48d4e09b646b14592cd9391098c2af76cffcb7f6b8fb18fe2f489bdc34d`. The private tag is unsigned. Signing with a POP-authorized identity remains pending.

To reproduce the combined digest, SHA-256 hash the exact tested bytes of `worker.mjs` and `run.mjs` separately. The manifest's `harnessSha256` is the standalone hash of `run.mjs`. To produce `buildSha256`, take the lowercase 64-character hexadecimal hashes in worker-then-supervisor order, concatenate them with no separator or trailing newline, encode the resulting text as UTF-8, and SHA-256 hash it. The extracted 27-byte prefix has the same SHA-256 as the capture digest published above. Verify it as raw bytes without changing line endings or adding a newline.

### Direct observations in R-10 and R-11

These follow-up runs used Node.js v24.19.0 and private harness commit `468514c0657749b10e4a98bd3955f391204f1209`, pinned by the unsigned tag `restore-r10-r11-v1`. Both `worker.mjs` and `run.mjs` changed from the R-07 revision. The worker added direct partial-write and permission observations and explicit missing-replay handling. The supervisor logged explicit flush returns, captured the rejection details, and recorded its own read and hash. R-10 repeated the scenario on a changed build. The original R-07 journal remains sealed. Its entry 3 contains booleans, and entry 7 retains the worker-returned hash without a separate supervisor hash field. R-10 records those observations directly:

- The supervisor wrote 103 checkpoint bytes and 220 replay bytes. Both explicit `fsyncSync` calls returned `undefined` without throwing. These are Node API observations, with no power-loss validation.
- The worker’s attempted `appendFileSync` to the supervisor journal produced `ERR_ACCESS_DENIED`. The journal records the attempted path, permission and resource. The worker’s partial-checkpoint `writeSync` returned 27 bytes, and the captured file was still open at the barrier. This records a partial write, with no close, flush, or commit for that file.
- The input record includes the complete rejected synthetic event `rejected-01`, the absent source field, and the rejection reason. Only the accepted observation and question appear in the worker event file.
- The R-10 worker hashed its own re-read of `restored.json`. The supervisor independently read the same file, logged its path and hash, and checked the match. This established agreement between two reads. R-13 compares the worker’s in-memory reconstruction with the supervisor’s disk read.

The checkpoint's `lastSeq` is its base sequence. The verified pair determines the recovered sequence: replay must extend the checkpoint contiguously to event 2. In the future acknowledgment path, the latest committed journal entry sets the required final sequence. R-11 confirmed that the current harness did not construct a restored record from a valid sequence-1 checkpoint alone when the sequence-2 replay file was absent. The negative run verified the checkpoint digest and recorded the replay read failing with `ENOENT`.

### Follow-up on replay completeness and sequence

R-11's sealed journal contains exit code 2, a structured `restore-blocked` error with `ENOENT` and the attempted path, and the historical closure label `restore-rejected-as-expected`. R-15 repeats the case and closes the new journal under `restore-blocked` with the exit code and operator-facing message in the same entry. R-12, R-14 and R-16 use the same closure format.

R-12 through R-16 used Node.js v24.19.0 at private commit `37dd4dbcdc4b52f22fa0cd8cc0f4b23241da803f`, pinned by unsigned tag `restore-r12-r16-v1`. The worker in that revision increments the expected sequence from the checkpoint's `lastSeq`, rejects a gap or duplicate, and requires equality with a sequence supplied by the supervisor. That rule applies to the older single-document fixture. The receipt prototype below takes the upper boundary from the latest complete commit entry and excludes uncommitted frames above it. The worker’s separate expected-output assertion remains a test oracle.

R-12 opened the required replay file successfully, then rejected its incomplete JSON document before writing any restored output. That harness had one JSON document as its replay format. R-14 and R-16 used digest-valid inputs to verify that a gap or a short replay is blocked even when its digest matches.

R-13’s worker hashed the UTF-8 bytes it reconstructed in memory. The supervisor independently reopened `replacement-disk/restored.json`, hashed the on-disk bytes, and checked both the hash and the recovered values. All four blocked runs exited with code 2 and produced no restored output. These runs did not test retry admission, caller receipts, or the three acknowledgment windows.

### Committed boundary and retry receipts

The separate single-writer prototype appends one newline-terminated JSON frame per replay event. A commit entry binds the sequence and request ID to the exact replay frame digest and ending byte offset. It also carries the preceding journal entry digest. A receipt is returned only after the journal append and flush return. It includes the committed sequence and the digest of that journal entry.

Recovery validates the complete committed chain and all replay frames it names. Missing, mismatched, or incomplete bytes inside that boundary block recovery. Extra complete frames beyond the boundary are excluded and logged with their sequence and digest as unacknowledged. An incomplete suffix beyond the verified prefix is logged by byte count and digest. Before a new submission, the prototype flushes the exclusion record before trimming the uncommitted suffix. A retry of a committed request with the same payload returns the original receipt. A changed payload under that request ID is rejected.

| Run | Injection | Verified result |
|---|---|---|
| R-17 | Terminate writer after event 3 replay flush, before its journal commit | Recover through sequence 2. Log and exclude event 3. Caller had no receipt. The retry resubmits the same request ID and payload, creates the first receipt, and commits the event once. |
| R-18 | Terminate writer after journal flush, before receipt delivery | Recover through sequence 3. Caller had no receipt. Retrying returns the previously committed receipt without adding an event. |
| R-19 | Terminate writer after caller receives the receipt over IPC | Recover event 3 and reconcile the caller-held receipt. Retrying returns that receipt. |
| R-20 | Inject incomplete final frames in both replay and journal | Recover the verified sequence-2 prefix, record both tails, and commit event 3 once on retry. |

All four runs used Node.js v24.19.0 at private commit `ab9dd5b0c9d84648ce4fbd4e362d968b8bb47643`, pinned by unsigned tag `receipt-r17-r20-v1`. Every run also retried the same request twice and checked that it occurred once, then verified that reusing the ID with a different payload was rejected. The receipt recipient was the local test caller on IPC. These were single-host tests with a single writer. R-20 injected partial bytes at a controlled point. The runs provide no evidence of concurrent-writer safety, storage-device failure, or power-loss durability.

### External receipt anchor and exclusion restart

R-21 and R-22 used private commit `e2831490d28d5442006aca2b0f837c50647ec138` on Node.js v24.19.0, pinned by unsigned tag `receipt-r21-r22-v1`.

| Run | Injection | Verified result |
|---|---|---|
| R-21 | The caller received and flushed the sequence-3 receipt to a sibling directory outside the writer data directory. After termination, the harness replaced replay and journal with their earlier, internally valid sequence-2 copies. | With the caller receipt supplied, both recovery and submission blocked on `RECEIPT_ANCHOR_MISMATCH`; the rolled-back files were left unmodified. Without that receipt, the same files verified as sequence 2. |
| R-22 | Kill the writer after flushing the exclusion for the uncommitted sequence-3 frame, before trimming it. | Restart recognized the existing exclusion and recorded it only once. The retry committed one event and recorded the matching exclusion ID and exact frame digest in the commit entry. |

The R-21 receipt is an external anchor relative to the rollback target. The test uses a separate directory on the same host. Recovery must be supplied with the trusted receipt location for this check to apply. It cannot detect a consistent rollback without an anchor, and the test does not establish survival of the anchor under whole-host loss, physical media loss, or simultaneous rollback of the caller and writer stores.

The R-22 exclusion identity includes the preceding committed entry digest and the excluded frame's sequence, request ID and digest. This makes the same exclusion identifiable when restart encounters the same tail. The retry links the exclusion only if the request ID, preceding commit and exact bytes match. The test covers one crash window between exclusion flush and trim.

### Anchor direction, mismatch handling, and changed retries

The supplied receipt is a **lower bound plus a chain-membership check**. Its request ID and sequence must appear in the verified chain with the same entry digest. The journal may be ahead of the caller receipt. In these tests the caller harness owns the external receipt file in a sibling directory and supplies it to recovery. The receipt store is a property of the test rig on the same host, outside the writer directory selected for rollback. It is not a deployed bench trust service or an observed result from Goa.

On `RECEIPT_ANCHOR_MISMATCH`, anchored recovery returns no state, and anchored submission returns no receipt, issues no sequence, and leaves the files unmodified. There is no clear or override command in the harness. The mismatch blocks further anchored calls while the supplied receipt and journal disagree. Resolution requires a reviewer to reconcile the trusted receipt against verified restored data before trying recovery again. The harness has no service endpoint, persistent quarantine latch, or operator authorization workflow. Unanchored calls are diagnostic in these experiments and would have to be excluded from an anchored deployment path.

| Run | Check | Verified result |
|---|---|---|
| R-23 | Caller retains sequence-2 receipt when writer is killed after committing sequence 3, before delivering its receipt | Sequence 2 matched inside the chain, recovery reached 3, and retry returned the original committed sequence-3 receipt. Event 3 occurred once. |
| R-24 | After the exclusion flush and before trim, kill the writer and retry with the same request ID but a different payload | Rejected with `EXCLUDED_REQUEST_PAYLOAD_MISMATCH`. Replay, commit journal and exclusion record stayed byte-identical on rejection. A subsequent exact retry linked the original exclusion and committed once. |
| R-25 | Restore a consistent sequence-2 prefix while supplying the caller's sequence-3 receipt | Anchored recovery and submission both failed with `RECEIPT_ANCHOR_MISMATCH`, issued no receipt, and left the prefix untouched. |

R-23 through R-25 ran on Node.js v24.19.0 at private commit `0ed3295b0eb65535feec1247faf56815ad68cc9f`, pinned by unsigned tag `receipt-r23-r25-v1`.

### Required and authenticated anchors

The anchored entry points require a caller-store location and a trusted verification key. A missing or unreadable store, or a store with no complete authenticated receipt, blocks recovery and submission. An unanchored reader remains available as a test diagnostic. It does not serve as a fallback from either anchored entry point.

Each complete newline-framed receipt carries an HMAC-SHA-256 and the previous receipt's authenticator. The verifier checks the receipt fields, increasing sequences, and chain before comparing the latest verified receipt against the writer journal. A complete receipt that fails verification returns `ANCHOR_INVALID`. That classifies the caller evidence as invalid without declaring the writer journal corrupt or mutating it. A final incomplete frame is ignored if a complete authenticated predecessor remains. With no such predecessor, the required-anchor path blocks.

| Run | Input or fault | Verified result |
|---|---|---|
| R-26 | Remove the expected receipt store and replace writer files with a valid sequence-2 prefix | Recovery and submission blocked with `ANCHOR_UNAVAILABLE`. The diagnostic reader accepted the prefix. |
| R-27 | Change a receipt digest while keeping the frame valid JSON | Authentication failed with `ANCHOR_INVALID`. Writer files were untouched and the separate diagnostic check still verified sequence 3. |
| R-28 | Append a torn newest receipt after a verified sequence-2 receipt | Ignore the incomplete bytes, verify sequence 2 within the journal, recover through sequence 3 and return the existing receipt on retry. |
| R-29 | Supply only a torn receipt with no verified predecessor | Block recovery and submission with `ANCHOR_UNAVAILABLE`. |
| R-30 | Supply a directory at the expected receipt file path | The file read failed and both anchored entry points blocked with `ANCHOR_UNAVAILABLE`. |
| R-31 | Invoke the anchored path without its required policy | Both entry points blocked with `ANCHOR_REQUIRED`. |

R-26 through R-31 ran on Node.js v24.19.0 at private commit `fb622f09eedd2f63e22de5409db35f6dd7313626`. The caller harness holds the verification key in memory and the receipt file outside the writer rollback target. The authenticated chain detects changes to complete records. A consistent truncation of the caller store to an older authenticated prefix remains undetectable without a separately trusted latest-head reference. These tests do not establish production key custody, independent physical durability, or an operator process for remediating invalid anchors.

### Caller signatures and a reviewer-held head

The bench design assigns the Ed25519 private signing key to the caller only. Writer-side verification receives the caller public key and an independently supplied reviewer-held head. The HMAC runs above remain historical tests. The separate signed prototype checks each signature and predecessor link, then requires the reviewer-held sequence and frame digest to appear in the signed chain. The proposed bench reviewer holds a periodic head outside the tested storage. The latest verified caller receipt must also reconcile against the writer journal.

An invalid complete anchor returns `ANCHOR_INVALID` and leaves writer state untouched. Anchored read and write entry points require a verified session issued by that store and recheck the evidence on each operation. The diagnostic path returns only a marked sequence summary. The read and write entry points reject that object. This is an interface-level check in the harness. It does not establish OS-level isolation from direct file access or from internal test functions.

| Run | Check | Verified result |
|---|---|---|
| R-32 | Append a receipt signed by an unrelated Ed25519 key | `ANCHOR_INVALID`. The writer files remained byte-identical. |
| R-33 | Roll back the writer and caller receipt store to a genuinely signed sequence-2 prefix while the reviewer retains head 3 | `REVIEWER_HEAD_MISMATCH`. The older valid signature did not satisfy the independently held head. |
| R-34 | Pass the diagnostic summary of a rolled-back writer to ordinary read and write operations | Both returned `VERIFIED_SESSION_REQUIRED`. Anchored verification independently reported the receipt mismatch. |
| R-35 | Tear a newer receipt after the last complete signed frame, with the reviewer’s held head still present | Ignore the incomplete tail, verify the retained head, recover through sequence 3 and return the existing receipt on retry. |

R-32 through R-35 used Node.js v24.19.0 at private commit `d74229ac3e8750b86895a093455d3958447c4d2b`. The prototype used distinct caller, writer and reviewer roles within one test harness on one host. The check detects truncation behind the independently held head. Rollback confined to entries newer than the last reviewer-held head cannot be detected by that head alone. Production key custody and reviewer-controlled physical storage remain bench design and assessment work.

### Head freshness and key custody acceptance criteria

These are proposed C04 and C05 criteria. The physical gate stays closed until the assessor verifies them on the bench.

- **Pass condition at failure: head age upper bound ≤ 60 seconds.** Use the snapshot time of the newest head durably confirmed before failure. On a named reference clock, add (1) elapsed time from durable confirmation to failure, (2) latency from snapshot to durable confirmation, and (3) the conservative timing uncertainty for the combined interval. That sum is the upper bound on head age at failure. For the bench verdict, pass when the full age interval is at or below 60 seconds and fail when its lower bound is above 60 seconds. If the interval straddles the limit, or timing or custody evidence is missing, record inconclusive. The runtime still blocks when the upper bound exceeds 60 seconds. For an otherwise valid boundary run, C04/C05 read the enforcement and exposure verdicts. A bounded-only exposure finding is acceptable if the enforced ceiling is verified and within the run budget. For a 60-second boundary run with a qualifying straddle, the budget is 243 commits, computed at the conservative 60.100-second endpoint. A witnessed defensive block with a timing interval that straddles 60 seconds can satisfy enforcement if the assessor places the refusal at the crossing within a maximum 100 ms bracket agreed with the assessor before freeze. Record both endpoints and width. If observed operation exceeds the limit, fail and rerun after correction. Rerun with sufficient resolution if the bracket exceeds 100 ms, the conservative endpoint exceeds 60.100 seconds, or the assessor cannot place the refusal at the crossing. Before any acceptance run, the assessor and POP must sign and date the frozen baseline containing both thresholds and record its revision in the run record. Later changes require a newly agreed baseline and apply only to future runs. Preserve the original verdict against the baseline used. Missing custody or other required evidence still holds the gate closed. The 10 ms used in R-36 was injected software uncertainty. The assessor uses the measured physical bracket, which may be wider. The operational target is to obtain a confirmation within 30 seconds of the previous confirmation, including while idle. This cadence provides margin for latency and uncertainty and does not create another exposure allowance. Each snapshot must cover all commits issued before its capture.
- **Pause and block thresholds.** At the first missed 30-second confirmation deadline, stop accepting new writes and issuing receipts, including retry receipts. Ordinary reads continue during a pause while the holder remains reachable and the prior verified head is within the age limit. Enter the blocked state immediately on confirmed holder unavailability, an unreadable or unverifiable required head, or an unknown age bound. Otherwise enter it as soon as the retained snapshot's upper-bound age exceeds 60 seconds. The time between pause and block is the remaining head-age budget, which can be zero. While blocked, stop accepting writes, issuing receipts, restoring into service, and returning existing records through normal reads or queries. Leave writer files untouched. Resume after a fresh authenticated confirmation reconciles with the independent retained history and the verified writer chain. A later confirmation cannot change the verdict recorded at failure.
- **Independent custody.** The caller holds the Ed25519 private key on a separate physical host from the writer. The writer gets the pinned public key. The holder appends confirmations to write-once or enforced append-only storage on a third host. The reviewer independently retains a copy of every confirmation outside all three hosts and reconciles the latest copy during recovery. The holder's copy alone cannot establish freshness.
- **Key incidents.** Key loss stops receipt issuance and blocks recovery until an approved replacement key is enrolled against a reconciled trusted head. Suspected compromise also requires revocation, re-keying and an incident and transition statement signed by a separate trusted POP authority and countersigned by the assessor. Preserve and flag receipts from the earliest plausible compromise time through revocation, even when the signatures verify. Re-examine them against the independent confirmation record. Any run that relies on receipts in that window is inconclusive. Preserve the original evidence and reconcile before reopening.
- **Run record.** For every fault or abort, record the firmware hash, head sequence and digest, snapshot and confirmation timestamps, fault or abort timestamp and observation method, reference clock, offsets, uncertainty, all three terms of the age calculation, lower and upper age bounds, caller count, independent upper bound, boundary observation, and separate timing and exposure verdicts. If fault time is bracketed, record both endpoints and use the upper endpoint for the runtime safety decision. Record boundary observation separately as DEFENSIVE_BLOCK, OBSERVED_BEYOND_LIMIT, WITHIN_LIMIT, or UNKNOWN. DEFENSIVE_BLOCK records a witnessed refusal when the upper bound exceeds 60 seconds. OBSERVED_BEYOND_LIMIT requires witnessed ordinary operation with a lower bound above 60 seconds. If both occur, retain both observations and fail the run. A defensive block can pass enforcement while a straddle leaves timing inconclusive. Exercise the 60-second boundary from both sides and at equality, a delayed confirmation with the holder reachable, holder loss, and truncation of the holder's copy. Verify the operation gates and reconciliation before resuming.
- **Pause record and disposition.** Log every pause with its start, end, duration, cause, whether a run was open and its ID, and whether the pause escalated to a block. Annotate pauses outside an open run or deliberately injected by its test plan. An unexpected pause that interrupts a required operation or changes the fault or measurement window makes that run inconclusive and requires a rerun. Annotate other pauses with the reason they did not affect the result. Preserve any independently observed failure.

R-32 through R-35 remain same-host software evidence. The physical timing, holder availability, retention and key custody criteria are assessed separately.

- **Operation-boundary enforcement.** Bind each verified session to the earlier applicable deadline. Check a monotonic clock at operation entry and again before releasing records or receipts. At a missed 30-second confirmation deadline, writes and receipt issuance pause, including retry receipts. Ordinary reads continue while the pause conditions hold. When the upper-bound age exceeds 60 seconds, ordinary reads, writes, receipt issuance and recovery into service are blocked. No background timer is needed. A commit completed before an expired response boundary can be reconciled and retried for its original receipt after fresh verification.
- **Exposure after the held head.** A rollback confined to entries newer than the reviewer-held head is the remaining exposure bounded in time by the 60-second criterion. Count distinct acknowledged commit sequences beyond the last confirmed head at the fault or abort, using the POP caller-side receipt-delivery record. Count each sequence once, exclude undelivered receipts, and retain the baseline head and counted sequences or their evidence reference. The assessor independently bounds exposure from the last confirmed snapshot through the conservative fault or abort endpoint. The physical bench requires one writer-wide admission cap of 4 new commits per second with a burst capacity of 2. Every new commit must consume a permit before admission. Bind the head to admission state and reconcile any admitted but uncommitted work at capture. Charge pending work against the same two-permit burst allowance, including across restart and failover. Retries returning an existing receipt consume no new permit. If the cap cannot be verified or restored, block admission. The assessor verifies the configured cap and tests saturation, concurrent admission, pending work at capture, restart and failover. Record the independently witnessed window, cap, burst and evidence references. Compute the ceiling as ceil(2 + 4 × upper-bound seconds). The physical limiter and its enforcement must be verified before using this ceiling as evidence. If delivery evidence is incomplete, mark the exact count unknown and retain a bounded-only finding when the independent ceiling is valid. If neither can be established, mark exposure inconclusive. A count above the independent ceiling requires reconciliation.
- **Reviewer retention and fixed fee.** A 30-second cadence entails 2,880 confirmations per day and 241,920 over 12 continuous weeks. Size the fixed fee for that baseline, plus incident and rerun capacity. Include independent storage, ingestion, integrity checks, retrieval and outage procedures. Retain the complete bench confirmation history for at least 12 months after final acceptance or closure, and through any longer open review. Loss of the independent copy stops the bench until the assessor verifies complete restoration and reconciliation. If evidence cannot be restored, affected runs are inconclusive.
- **Independent measurement and transition signing.** The assessor supplies or verifies the reference clock and witnesses each fault or abort, including the uncertainty bracket. The proposed POP security officer holds the transition-signing key on a dedicated hardware token in offline custody. The role must be assigned to a different person from the caller-key custodian before freeze. The assessor countersigns to attest that POP made and dated the statement and that the transition was reconciled against the independent confirmation record. That attestation covers the statement and reconciliation. POP remains responsible for the incident account. Named appointments and custody evidence are pending.

**R-36, software expiry check.** The same-host harness used a controlled monotonic clock and advanced it without running a timer callback. At 30,500 ms the original session refused a write while reads still worked. At 59,990 ms the read succeeded (60,000 ms upper bound including 10 ms uncertainty). At 59,991 ms the original session refused reads and writes, and verification could not mint a replacement. The writer files were byte-identical. Tested on Node.js v24.19.0 at private revision `6767aac99d8ce29c5c4e7b4e9e54046f694e7198`. This exercised software entry points with injected time, with physical stalls, independent clock mapping and custody still subject to bench assessment.

The worker reported a hash in response to a nonce-bearing probe. The supervisor independently read and hashed the restored file and checked the decoded answer, source, request ID, and event sequence against expected values. The reported hash had to match the independently computed hash.

R-07 through R-09 use supervisor-assigned sequence numbers and a Windows host UTC wall clock anchored to the supervisor’s monotonic timer. R-07’s relative wall-clock offset was −0.342 ms immediately before the kill and −0.057 ms when termination was observed. Those are local clock residuals. External synchronization and absolute clock uncertainty were unmeasured. The supervisor and its evidence storage remained available throughout, and failure of either is outside the test scope.

## Evidence to retain

- Record a run identifier, exact tested revision, source and runtime or image hashes, commands, and inputs.
- Retain the fault mechanism, checkpoint commit state, and captured worker files and digests at the fault point.
- Keep checkpoint and replay inputs outside the storage selected for failure. Record the clock reference, offset observations, uncertainty and supervisor-assigned sequence.
- Append events to a supervisor-owned run record and verify that the restricted worker cannot write to it.
- Close each record with expected and actual results, aborts, replay reconciliation, health verdict, and a journal digest. Retain failed and inconclusive runs alongside successful ones.

Any performance ratio requires a named workload, comparable conditions, and published measurements.
