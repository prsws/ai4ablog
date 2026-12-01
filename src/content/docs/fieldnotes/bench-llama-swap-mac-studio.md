---
title: Pepa Bench Notes - One Door for the Mac Studio's Models (llama-swap)
description: How llama-swap puts three model slots behind one port on the Mac Studio, with measured speeds and memory use.
sidebar:
  label: Bench- llama-swap on the Mac Studio
  badge:
    text: New
    variant: tip
draft: false
---

<p>
  <span class="a4a-badge ai-generated">AI Generated</span>&nbsp;
  <span class="a4a-badge human-curated">Human Curated</span>
</p>

23-Nov-2026

*A working session setting up llama-swap in front of rapid-mlx on the Mac Studio and measuring what it does, for Pepa, an AI aging-in-place cognitive assistant described at AI4Aging.org.*

rapid-mlx runs one model per process, so I put llama-swap in front of it: one port, three slots, and models that load when a request asks for them. This note shows how the setup works and what I measured on the Mac Studio on 23 November 2026.

## Why a switcher at all

[rapid-mlx](https://github.com/raullenchai/Rapid-MLX) is an inference runner for Apple's MLX machine-learning framework. We use it because Pepa's main workload is its [Sensory Arm](/arms/sensory/the-sensory-arm) -- a ReAct agent that requires a large prompt with the house devices -- and its prefix caching is invaluable to keep latency low. We standardized on it for all macOS inference to reduce the number of 
 Pepa's parts. However, it serves exactly one model per running process and cannot unload one model and load another by itself. On my Mac Studio (M1 Ultra, 64 GB of unified memory) that meant starting and stopping servers by hand in a terminal, and every client needed to know which port held which model.

I wrote my own switcher, [mlxsw](https://github.com/prsws/mlxsw). Then I tried [llama-swap](https://github.com/mostlygeek/llama-swap), an open-source proxy that starts a model server when a request names that model and routes the request to it. Each model worked alone on the Studio and memory held up, so llama-swap replaced the plan, and I no longer have a switcher to maintain.

## The setup: one door, three slots

Clients talk to a single port, 7999, using the OpenAI-compatible application programming interface (API). They are OpenCode (my coding agent), Open WebUI, the Pepa Sensory Arm - House and anything else on the local network. Behind the door, llama-swap starts one rapid-mlx process per model. Each process listens on the Studio's loopback address only, so no client can bypass the door. llama-swap hands out their ports starting at 5800.

![Diagram of llama-swap on the Mac Studio: four kinds of clients reach one llama-swap door on port 7999, which routes to the LARGE, MIDDLE and SMALL slots. In each slot, one model is loaded and the others are configured but not loaded.](../../../assets/macstudio_llama_swap_three_slots_v4.png)

*Figure 1. The three slots with all three models loaded, as measured on 23 November 2026.*

The models sit in three slots, each a llama-swap group. Within a slot only one model runs at a time. The slots do not affect each other, so all three can be loaded together.

| Slot | Size class | Models it can hold |
| --- | --- | --- |
| LARGE | about 30 billion parameters | qwen3.8-27b-4bit, muse-glimmer-30b-4bit, gemma-4-31b-4bit |
| MIDDLE | about 12 billion parameters | gemma-4-12b-qat-4bit, Qwen2.5-VL-7B-Instruct-8bit |
| SMALL | about 2 to 4 billion parameters | gemma-4-e2b-4bit (a second model is still to be chosen) |

Clients can ask for a model by its real name, which is named after the weights so the provenance is visible. They can also ask for `large`, `middle` or `small`. Those three names are selectors with a "warm" strategy: the request goes to whichever model in that slot is already loaded, and only if none is loaded does llama-swap start the first one on the list. A request for `large` never forces a swap just because the other large model happens to be up.

A few settings are worth knowing:

- **TTL (time to live) of 0.** A model is never unloaded on a timer. It stays until something swaps it out.
- **Unload timeout of 15 seconds.** llama-swap asks a model server to stop, then force-kills it after 15 seconds.
- **Health check timeout of 300 seconds.** A cold load of a roughly 30-billion-parameter model from disk takes a while, and the 120-second default was too short.
- **Loading messages off.** llama-swap can inject progress text into a model's reasoning stream. That rewrites what the model said, and OpenCode would take it for real reasoning, so I turned it off.
- **Capabilities set by hand.** llama-swap can't discover context size or tool support from rapid-mlx, so the config states them for each model.
- **An activity log.** llama-swap records every request to a local database file, which shows who actually uses the Studio.

## What I measured

Prompt length is the real cost: a 17,000-token prompt took 108 seconds to reach its first word, and the same prompt sent a second time took half a second. These numbers are from Qwen3.8 27B (4-bit, with MTP, multi-token prediction, a form of speculative decoding) running alone on the Studio, one request at a time. Each row is a single run, so read them as what the machine does in daily use, not as a controlled benchmark.

| Test | Prompt size (tokens) | Time to first token | Generation speed (tokens per second) |
| --- | --- | --- | --- |
| `rapid-mlx bench --tier speed`, attached directly to the model's server | short | not reported | 19.5 |
| Short prompt through the llama-swap door | 29 | 1.3 seconds | 16.3 |
| Long prompt, first time (a synthetic sensor log of non-repeating lines) | 16,936 | 107.9 seconds | 24.6 |
| The same long prompt, sent again | 16,936 | 0.46 seconds | 26.0 |

Three readings from the table:

- **The door adds nothing I can measure.** The built-in bench and my short prompt through llama-swap agree to within normal variation, at roughly 16 to 20 tokens per second.
- **Prompt processing is the bottleneck.** The 17k-token prompt was processed at about 157 tokens per second. That is why the first request in a long agent session feels slow.
- **The prefix cache rescues repeat work.** rapid-mlx remembers prompts it has already processed, so a repeated prompt skipped almost all of that work. Coding agents like OpenCode resend mostly the same conversation on every turn, so they hit that cache constantly.

Generation was faster on the summary (about 25 tokens per second) than on free writing (about 16). My guess is that speculative decoding guesses better on predictable text. I haven't tested that.

### Memory

I measured memory per model with macOS's `footprint` tool, which counts the memory MLX uses on the graphics processor (GPU).

| Slot | Model | Idle (GB) | After the 17k-token prompt (GB) | Peak since the process started (GB) |
| --- | --- | --- | --- | --- |
| LARGE | qwen3.8-27b-4bit | 15 | 21 | 28 |
| MIDDLE | gemma-4-12b-qat-4bit | 15 | 15 | 16 |
| SMALL | gemma-4-e2b-4bit | 5 | 4.5 | 5.1 |

With all three loaded and idle, the models together used about 35 GB of the 64 GB. The long prompt added about 6 GB to the large model, and its 28 GB peak is probably from that prompt. Afterwards macOS reported 55 GB used and 8 GB unused, and its memory compressor had grown from 0.25 GB to 17 GB. Swap (the disk overflow area) stayed at about 2 MB. So the machine was squeezing memory hard but not yet spilling to disk.

## What surprised me

The usual memory readouts misled me twice, and one of my own tests was worthless until I fixed it.

- **"Percent free" is not a usable number.** The `memory_pressure` command reported 69% free, then 96% free a few minutes later with the same models loaded. It counts memory that macOS can reclaim as free. `ps` is no better, because it doesn't see the GPU memory MLX holds. `footprint -p <process id>` is the reading to trust, and `top` gives the system-wide used and unused totals.
- **Idle numbers hide the real cost.** The 35 GB figure is what the models take sitting still. A long prompt grows the large model by several gigabytes and pushes the compressor hard. Any plan for what fits in 64 GB has to include a long prompt.
- **My first long-prompt test was meaningless.** I built it by repeating one paragraph, and the server chewed through it at about 10,800 tokens per second, dozens of times faster than the 157 it managed on real, varied text. I threw that result away and reran with non-repeating lines. If you benchmark prompt processing, don't repeat text.
- **Ports don't follow slot order.** llama-swap assigns each model server the next free port, so the large model landed on 5805 and the small one on 5802. Clients never see this, but it matters when you go looking for a process.

## Still open

The setup works for daily use, but several questions are unanswered:

- **The worst case for memory.** My test plan calls for the biggest model in each slot loaded at once, which means gemma-4-31b-4bit in LARGE, plus a long prompt. I measured only the 27B so far.
- **Longer contexts.** The large model is configured for 96,000 tokens, and a 17,000-token prompt already filled the memory compressor to 17 GB.
- **Concurrent requests.** Every number above is one request at a time. I haven't tested several clients hitting the Studio at once.
- **A second small model,** to test swapping inside a slot.
- **A peer server.** The Mac mini's rapid-mlx could sit behind the same door as a second host. The config has a commented-out placeholder for it.
- **A non-Apple backend.** Nothing in the door assumes MLX, so a computer with NVIDIA's CUDA graphics platform could be added later, but I haven't tried it.

My own reading of the numbers is that prompt processing, not memory capacity, is the first limit I hit. That is an impression from one afternoon of measurements, not a tested conclusion.