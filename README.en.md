# 🌌 Cosmic Devourer (星空吃吃吃：吞噬进化)

A space-themed "eat-or-be-eaten" evolutionary game. Built with **Vite + Matter.js + Canvas**, pure front-end, no backend required.

## Quick Start

```bash
npm install
npm run dev      # Development mode
npx vite build   # Production build
```

## About the Game

You are born in a nebula at the edge of the solar system, no larger than a speck of dust. By devouring celestial bodies smaller than yourself, you grow from an insignificant mote into a cosmic entity that consumes entire galaxies.

- **Devour & Grow**: Eat planets smaller than you to gain CM (Cosmic Mass), growing larger and more powerful
- **Evolution Stages**: 24 stages, from Stardust to the Vortex Core Star, each with unique appearance
- **Venue Transitions**: Auto-advance to the next galaxy at CM thresholds (Solar System → Alpha Centauri → Andromeda → Whirlpool Galaxy)
- **Collection System**: 24 standard cards + 5 hidden star cards, unlockable through special conditions
- **Skin System**: Unlocked collection cards can be equipped as skins

## Controls

| Action | Key |
|--------|-----|
| Move | WASD / Arrow keys / Left-click |
| Direction | Right-click drag wheel (touch supported) |
| Boost | Hold Q (consumes mana) |
| Shield | Press W (consumes mana, blocks one death + knocks back) |
| Attract | Hold E (consumes mana, pulls small planets toward you) |
| Shoot | Space (during Venue Boss fights, pick up ammo first) |
| Collection | Click the collection button (bottom-right) |

## Core Mechanics

### CM & Radius

- CM (Cosmic Mass) is the core growth stat; gain prey CM × 0.3 per devour
- Radius is calculated via `cmToRadius()` using a 3-segment smooth mapping
- Movement speed decays linearly with volume (`t^1`); players and robots share the same decay parameters

### AI Behavior

- **Robots**: label `'robot'`, using spatial hash grid (300px) for efficient pathfinding
  - Small (CM ≤ 10): flee directly if player within detection range
  - Large (CM > 10): threats (larger) 100% flee; prey (smaller) chase by probability
  - Target lock is time-based (0.5~1.0s), frame-rate independent
  - Speed fixed at spawn (`_targetSpeed`), recalculated after devouring, never exceeds limit
- **Venue Boss**: Appears before each venue transition, relentlessly chases the player, has its own health bar and bullet barrage

### Difficulty Progression

3 dimensions scale linearly with player level: spawn interval shrinks (900ms→350ms), AI detection range expands (600→~1128px), chase probability rises (25%→~55%).

### Skill System

| Skill | Effect | Cost |
|-------|--------|------|
| **Q - Boost** | 2.5× movement speed | 0.7 mana/frame, 90-frame overheat cooldown |
| **W - Shield** | 3s immunity + knockback | 30 mana |
| **E - Attract** | 400px range, pulls small targets toward you | 1.2 mana/frame, 120-frame overheat cooldown |

## Project Structure

```
src/
├── core/               # Core utilities
│   ├── ConfigValidator.js
│   ├── ResourceLoader.js
│   └── SetupCanvas.js
├── entities/           # Entity logic
│   ├── Player.js       # Player creation + movement
│   └── EntitySpawner.js # Robot/Boss spawning
├── systems/            # Game systems
│   ├── AISystem.js     # AI behavior (spatial hashing + dt frame-independent movement + CM threat detection)
│   ├── CollisionSystem.js # Collision detection + devouring
│   ├── DevourSystem.js # Devour execution + growth
│   ├── SkillSystem.js  # Skills (boost/shield/attract)
│   ├── LevelSystem.js  # Leveling/evolution config
│   └── SaveSystem.js   # Save/collection/skin persistence
├── rendering/
│   └── ImageRenderer.js # 3D sphere rendering + particle effects
├── input/
│   └── InputManager.js # Keyboard/mouse/touch input
├── ui/
│   ├── HUD.js          # Status panel
│   └── CollectionPanel.js # Collection panel
└── main.js             # Main game loop orchestrator
```

## Tech Highlights

- **Custom Rendering**: No Matter.js Render—everything drawn manually on Canvas (3D sphere lighting, nebula backgrounds, particle effects)
- **Spatial Hashing**: Both AI pathfinding and collision detection use spatial hashing for O(N) performance instead of O(N²)
- **Object Pooling**: Matter.js Body reuse with a pool cap of 300, AI properties cleaned on reuse, reducing GC pressure
- **Frame-independent**: AI steering (lerpVelocity) and damping (clampSpeed) use dt decoupling for consistent behavior at any frame rate
- **Procedural Audio**: 10 sound effects synthesized via Web Audio API—no external audio files needed
- **Save System**: 3 independent localStorage keys: game progress / collection / skin
- **Bounded Map**: 8000×8000 world, camera follows the player, entities bounce at world edges
