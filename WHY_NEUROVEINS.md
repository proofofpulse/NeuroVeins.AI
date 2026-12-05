# Why build NeuroVeins.AI?

**Public statement from POP — Proof of Pulse Technologies**

> We’re building NeuroVeins.AI for work that needs an answer, a record of the evidence behind it, and a way to recover when the system fails. Our design brings brain-inspired memory, verified actions, durable storage and automatic recovery together across software and enrolled devices. We’ll compare it with systems built using DeepSeek, Anthropic’s Claude, and OpenAI models. We’ll publish where NeuroVeins.AI wins, where it trails, and what it took to run each test.

## The comparison we intend to run

![Diagram showing the four systems entering shared quality, speed, energy and recovery tests, with public results as the output](assets/comparison.svg)

DeepSeek documents tool calls, Anthropic documents client and server tools for Claude, and OpenAI documents tools in its Responses API. The comparison will give each baseline the data, retrieval and tool integration appropriate to the same task and will disclose those configurations. [DeepSeek Tool Calls](https://api-docs.deepseek.com/guides/tool_calls/) · [Anthropic Tool Use](https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview) · [OpenAI Responses API](https://developers.openai.com/api/reference/responses/overview)

| Workload | Why the design could help | Evidence needed |
|---|---|---|
| Repeated questions over a changing evidence store | Indexed memory and a lightweight route could avoid repeated inference | Faster p95 at comparable answer correctness, source freshness and citation accuracy |
| Telemetry bursts with a defined deadline | Early filtering and prioritization could preserve capacity | More verified events completed by deadline at equivalent miss and false alarm rates |
| Worker or data replica failure | Independent supervision and verified restore could shorten disruption | Lower recovery time and data loss with comparable failure domain and redundancy |
| Extended edge operation | Local routing, energy-aware scheduling and stored solar power could increase runtime | More successful work per watt-hour at comparable quality, availability and load |

Run separate model comparisons and end-to-end system comparisons. Freeze tasks, match permissions and data, disclose all tool integrations, exact versions, hardware, hosted calls, caching, concurrency, costs and measurement methods. Report failed trials, uncertainty and unavailable metrics. A 100× result means a verified ratio on a named workload under published conditions. An energy comparison must state whether it covers node-only draw or includes upstream inference.

**In active development.** The [Network Lab](README.md#run-the-network-lab) demonstrates evidence verification, filtering, and recovery with simulated events. The next milestone is a reproducible comparison on a running prototype.
