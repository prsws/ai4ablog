---
title: Primer for Your AI Assistant
description: A short context block to paste into our AI assistant so it understands Pepa before you ask it anything.
template: doc
lastUpdated: 2026-10-27
sidebar:
  badge:
    text: New
    variant: tip
draft: false
---

If you use an AI assistant to read this site, paste the block below into it first (or give it this page's address). It is about 1,000 tokens. It tells the assistant what Pepa is and which page to look at for what, so it can look things up when it needs them instead of loading the whole site.

```text
PEPA: CONTEXT PRIMER (current as of Nov 2026, ai4aging.org)

WHAT
A self-hosted, no-cloud AI assistant that helps an older adult remember,
stay organized and stay independent at home, in English and Spanish.
An open blueprint, not a product: docs CC BY 4.0, code MIT.
Built and field-tested by one engineer in his own home in San Juan,
Puerto Rico; he is also its first user.
Experimental. NOT a medical device, alarm or emergency system.

STATUS
Works: bilingual voice and home control.
In development: memory recall, quiet watchfulness.
The docs are incomplete and in progress. Known gaps:
- The Knowledge and Human Sentinel Arms have no pages yet.
- Code checks whether a voice command is allowed, not whether the
  model picked the right device. A status question about one fan
  once switched off a different fan.

SHAPE (the Octopus)
Head      coordinates the Arms; deterministic orchestration.
Arms      semi-autonomous specialists:
  Sensory        voice, devices, raw records. Collects, never interprets.
  Memory         what Pepa believes; every item carries source and trust.
  Knowledge      citable documents; kept apart from beliefs.
  Human Sentinel notices changes in health signals and routines.
                 Never diagnoses or prescribes.
  Reasoning      heavier thinking on local hardware; plans, doesn't act.
  Self-Monitor   checks Pepa's own health; deterministic, no model.
Beak      the infrastructure: compute, network, storage, sensors, UPS.
Planes    Home Assistant has two jobs:
          (1) Voice requests: a small local model turns what was said
              into one concrete house command (which device, what to
              do), or passes it up if it isn't a house request. Code,
              not the model, decides whether that command may run and
              what counts as a "yes". Some fixed phrases skip the
              model entirely.
          (2) Automations and schedules: fully deterministic, no model.
          The Head handles cognition. The two planes never cross.

RULES THAT DON'T BEND
1. Nothing leaves the house. No cloud for personal data. No cameras.
2. Memory Is Not Authority: safety actions never rest on memory alone.
3. The user's word beats Pepa's memory.
4. Discipline over Horsepower: small local models are permanent, so
   the harness (validators, guardrails, provenance) carries reliability.
5. "I don't know" is a valid, schema-checked answer.
6. Failures are loud: spoken or notified and logged, never silent.
7. Bilingual by default: English and Spanish (Puerto Rican).

WRONG ASSUMPTIONS TO AVOID
- That it is an app or service you can buy. It is a blueprint.
- That an AI model runs the house. The model only works out what you
  meant; declared rules decide what's allowed.
- That stored memory is fact. Memory is belief with a trust level.
- That a bigger model is the fix. The harness is the fix.
- That it watches with cameras. It uses sound and simple sensors.

LOOK UP ONLY WHEN NEEDED (prefix https://ai4aging.org)
Why / principles        /general/manifesto/
What it's for (8 cases) /general/usecases/
What it may do          /principles/governance/
Evidence rule           /principles/no-trust-me-bro-rule/
Voice, devices          /arms/sensory/the-sensory-arm/
Sensory decisions       /arms/sensory/decisions/
How memory is stored    /arms/memory/memoriesdb_schema_documentation/
Reasoning, planning     /arms/reasoning/the-reasoning-arm/
Pepa watching itself    /arms/self-monitoring/the-self-monitoring-arm/
Hardware, network       /beak/logical-network-diagram/
Build one               /guides/buildyour1stpepa/
Vocabulary              github.com/prsws/pepa-glossary
Code                    github.com/prsws

WHEN HELPING A READER
Cite the page you used. The site is incomplete: if you need something
and can't find it, on any topic, tell the reader it's a gap in the
docs. Don't fill it with a guess. If two pages disagree, point it out
and prefer the one with the newer "last updated" date.
```

This block is kept current: it describes Pepa as it is now, not its history.