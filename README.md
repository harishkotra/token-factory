# Token Factory

**Watch language models generate text — and remember it.**

Token Factory is an interactive, visual-first educational web app that turns LLM inference and long-term memory into a **futuristic factory**. Every token is a glowing cube. Every decoding step is a room. Every finished conversation can become a **Memory Crystal** stored in [Supermemory](https://supermemory.ai) on `localhost:6767`.

You don’t only *read* about logits, softmax, temperature, top-k/p, KV cache, or agent memory.

You **see them happen**.

---

## Elevator pitch

Instead of invisible mathematics, generation becomes a pipeline:

```
Prompt
  → Supermemory recall (Memory Vault)
  → Enriched context window
  → Tokenizer → Embedding → Transformer
  → Logits → Softmax → Temperature → Top-K → Top-P → Sampling
  → Append (repeat)
  → Persist crystal back to Supermemory
```

Built for hackathons, demos, workshops, and anyone who wants intuition for modern inference + memory layers.

**Design north star:** *Can someone understand this concept without reading documentation?*

---

## Features

### Visual factory (React Three Fiber)

| Room | What you learn |
|------|----------------|
| **Memory Vault** | Supermemory search; crystals join context before generation |
| **Tokenizer** | Text splits into token cubes |
| **Embedding** | Tokens “charge” into meaning vectors (visual only) |
| **Transformer** | Attention / computation atmosphere (gears, beams) |
| **Logits** | Raw scores for next-token candidates |
| **Softmax** | Scores → probabilities (cube height / glow) |
| **Temperature** | Low = focused; high = creative chaos |
| **Top-K** | Laser gate keeps only K survivors |
| **Top-P** | Nucleus sampling as a probability bucket |
| **Sampling** | Lottery / claw selects one token |
| **Append** | Winner joins the answer; loop continues |
| **Context window** | Conveyor; oldest tokens fall off when full |
| **KV Cache** | Cached stamps skip full recompute |
| **Speculative** | Small draft factory vs large verifier |

### Supermemory as core (not optional)

- **Required** local server at `http://localhost:6767`
- Connection gate if offline or missing API key
- Health check, seed crystals, search, profile, persist
- Memory Vault UI + 3D crystals
- Every run: **recall → generate → store**

### Product UX

- Contained 3D stage (doesn’t fight the HUD)
- **Response** panel for the streaming answer
- Zoom (scroll + +/− + reset)
- Mode labels per room
- Levels 1–8 and Playground decoding sliders
- Help panel (what / why / how)
- Chaos mode, cinematic fly-through

### Educational answer simulator

Token Factory does **not** call a hosted chat model by default. Generation is an **educational simulator** that:

1. Recalls memories from Supermemory  
2. Builds a memory-grounded answer plan (so “Tell me about Phaser” isn’t random soup)  
3. Animates the full decoding path while selecting planned tokens  

This keeps demos reliable offline (except for Supermemory itself) and focuses the lesson on *mechanics*, not chat quality.

---

## Tech stack

| Layer | Choice |
|-------|--------|
| App | Next.js (App Router), TypeScript, Tailwind CSS v4 |
| 3D | Three.js, React Three Fiber, Drei |
| Motion / state | Framer Motion, Zustand |
| UI | Radix primitives, Lucide icons |
| Memory | Supermemory JS SDK → local server |

---

## Quick start

### 1. Supermemory Local (required)

```bash
npx supermemory local
# or
supermemory-server
```

On first boot, note:

- URL: `http://localhost:6767`
- API key: `sm_...`

Docs: [Self-hosting quickstart](https://supermemory.ai/docs/self-hosting/quickstart) · [docs index (llms.txt)](https://supermemory.ai/docs/llms.txt)

### 2. App setup

```bash
git clone https://github.com/harishkotra/token-factory.git
cd token-factory
npm install
cp .env.example .env.local
```

Edit `.env.local`:

```env
SUPERMEMORY_BASE_URL=http://localhost:6767
SUPERMEMORY_API_KEY=sm_your_key_here
SUPERMEMORY_CONTAINER_TAG=token_factory
```

### 3. Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Optional preflight:

```bash
npm run memory:check
npm run memory:up    # prints how to start Supermemory
```

---

## Demo path (5 minutes)

1. Confirm badge: **Supermemory · live**  
2. Seeds auto-write (Phaser, tokens, temperature, KV cache) if missing  
3. Prompt: **`Tell me about Phaser`** → **Start**  
4. Watch: Vault → context merge → factory rooms → **Answer** panel  
5. Open **Vault** — new episodic crystal persisted on Supermemory  
6. Use room rail / Help / Decode drawers; scroll or **+/−** to zoom the stage  

Other good prompts: `Hello`, `What are tokens`, `Why does temperature matter`, `Explain softmax simply`.

---

## Project structure

```
token-factory/
├── ARCHITECTURE.md          # Memory spine + pipeline diagram
├── .env.example             # Required Supermemory env vars
├── scripts/
│   └── check-supermemory.mjs
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── health/      # Supermemory health
│   │   │   ├── memory/      # list + persist
│   │   │   ├── memory/search/
│   │   │   ├── seed/
│   │   │   └── profile/
│   │   ├── page.tsx
│   │   └── layout.tsx
│   ├── components/
│   │   ├── factory/         # R3F scene, rooms, cubes, camera
│   │   └── hud/             # Top bar, stage chrome, response, help, vault
│   ├── lib/
│   │   ├── supermemory/     # SDK client + MemoryService
│   │   ├── llm-simulator.ts # Educational decoding
│   │   ├── answer-planner.ts# Memory-grounded answer tokens
│   │   ├── rooms.ts
│   │   └── levels.ts
│   └── store/               # Zustand: factory + connection
└── package.json
```

See [ARCHITECTURE.md](./ARCHITECTURE.md) for the system diagram and failure policy.

---

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run start` | Serve production build |
| `npm run lint` | ESLint |
| `npm run memory:check` | Ping local Supermemory |
| `npm run memory:up` | Print Supermemory start instructions |

---

## Environment variables

| Variable | Required | Default | Purpose |
|----------|----------|---------|---------|
| `SUPERMEMORY_BASE_URL` | Yes* | `http://localhost:6767` | Local Supermemory API |
| `SUPERMEMORY_API_KEY` | Yes | — | Key from first server boot |
| `SUPERMEMORY_CONTAINER_TAG` | No | `token_factory` | Memory isolation space |

\* URL can fall back to localhost, but the app will not generate without a healthy server + key.

**Never commit `.env.local`.** Only `.env.example` is tracked.

---

## Levels (guided)

1. **First Recall** — vault → one token  
2. **Temperature** — creativity dial  
3. **Top-K Gate** — laser survivors  
4. **Nucleus (Top-P)** — probability bucket  
5. **Context Window** — conveyor overflow  
6. **KV Cache** — cached stamps  
7. **Speculative** — draft vs verify  
8. **Crystal Forge** — full recall → generate → persist  

All levels keep Supermemory on; decoding knobs change per level.

---

## Design philosophy

- **Visual-first** — short blurbs, long animations  
- **Memory-first product** — Supermemory is infrastructure, not a toggle  
- **Honest failures** — offline SM blocks generation (optional tour mode only for camera)  
- **Demo-safe answers** — planned tokens from recall/heuristics so vault content stays coherent  

---

## Security notes

- Do not commit API keys or `.supermemory/` data directories  
- Local Supermemory keys are powerful for that machine’s graph — treat like secrets  
- The educational simulator is not a production chat backend  

---

## License

MIT — built for hackathon demos and education.

---

## Credits

- [Supermemory](https://supermemory.ai) — local memory API  
- Next.js, React Three Fiber, Three.js, Zustand, Framer Motion  

---

## Contributing

Issues and PRs welcome. Prefer small, visual-focused changes and keep Supermemory as the durable store for memories.
