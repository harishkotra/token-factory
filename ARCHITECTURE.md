# Token Factory — Architecture

## Memory-first spine

```
┌──────────────────────────────────────────────────────────────────┐
│                         Browser (Next.js)                        │
│  ConnectionGate ──► ConnectionStore (must be connected)          │
│  Memory Vault UI ──► list/search/profile from SM                 │
│  FactoryScene R3F ◄── FactoryStore timeline                      │
│         │                                                        │
│         │  ALWAYS: recall → decode rooms → persist               │
└─────────┼────────────────────────────────────────────────────────┘
          │  /api/health  /api/memory  /api/memory/search
          │  /api/seed    /api/profile
          ▼
┌─────────────────────────────────────────┐
│  MemoryService (src/lib/supermemory)    │
│  Official SDK · no offline primary store│
└──────────────────┬──────────────────────┘
                   │ baseURL http://localhost:6767
                   ▼
         supermemory-server (graph + embeddings)
```

## Per generation

1. **Gate** — refuse if health not ok  
2. **`search.memories` + `profile`** — vault animation, scores  
3. **Context merge** — profile (violet) + memory (amber) + prompt (cyan)  
4. **Educational decode** — tokenizer … sampling … append (local sim)  
5. **`client.add`** — episodic crystal with metadata  
6. **`documents.list`** — refresh vault  

## Failure policy

| Condition | Behavior |
|-----------|----------|
| No API key | `misconfigured` gate |
| SM down | `disconnected` gate; Start Factory disabled |
| Recall fails mid-run | Abort; no fake success |
| Persist fails | Error status; generation tokens shown but vault flagged |

Tour mode: camera only, explicitly non-generative.

## Decoding rooms

Still present for education (logits, softmax, temperature, top-k/p, sampling, KV cache, speculative). They are **not** independent of memory — every run starts and ends in the vault.
