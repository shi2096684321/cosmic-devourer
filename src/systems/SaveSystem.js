const SAVE_KEY = 'cosmic_devourer_save'
const COLLECTION_KEY = 'cosmic_devourer_collection'
const SKIN_KEY = 'cosmic_devourer_skin'
const AUTO_SAVE_INTERVAL = 10000

export function hasSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY)
    if (!raw) return false
    JSON.parse(raw)
    return true
  } catch (_) {
    return false
  }
}

export function saveGame(game) {
  if (!game.player || !game.gameRunning) return
  try {
    const entities = []
    for (const e of game.entities) {
      if (e.label === 'player') continue
      entities.push({
        x: e.position.x,
        y: e.position.y,
        CM: e.CM,
        circleRadius: e.circleRadius,
        label: e.label
      })
    }

    const data = {
      player: {
        CM: game.player.CM,
        lastLevel: game.player.lastLevel || 1,
        x: game.player.position.x,
        y: game.player.position.y,
        circleRadius: game.player.circleRadius
      },
      game: {
        eatCount: game.eatCount,
        currentVenueIndex: game.currentVenueIndex,
        hasNeverDied: game.hasNeverDied,
        dashUseCount: game.dashUseCount,
        doubleEatCount: game.doubleEatCount,
        lastEatMoment: game.lastEatMoment,
        mana: game.mana,
        venueTransition: game.venueTransition
      },
      entities,
      savedAt: Date.now()
    }

    localStorage.setItem(SAVE_KEY, JSON.stringify(data))
  } catch (_) {
  }
}

export function loadSaveData() {
  try {
    const raw = localStorage.getItem(SAVE_KEY)
    if (!raw) return null
    return JSON.parse(raw)
  } catch (_) {
    return null
  }
}

export function deleteSave() {
  try {
    localStorage.removeItem(SAVE_KEY)
  } catch (_) {
  }
}

export function autoSave(game) {
  if (!game._lastAutoSave) game._lastAutoSave = 0
  const now = Date.now()
  if (now - game._lastAutoSave >= AUTO_SAVE_INTERVAL) {
    game._lastAutoSave = now
    saveGame(game)
  }
}

export function saveCollection(unlockedTiers) {
  try {
    const data = [...unlockedTiers]
    localStorage.setItem(COLLECTION_KEY, JSON.stringify(data))
  } catch (_) {
  }
}

export function loadCollection() {
  try {
    const raw = localStorage.getItem(COLLECTION_KEY)
    if (!raw) return null
    return new Set(JSON.parse(raw))
  } catch (_) {
    return null
  }
}

export function saveSkin(skin) {
  try {
    if (!skin) {
      localStorage.removeItem(SKIN_KEY)
    } else {
      localStorage.setItem(SKIN_KEY, JSON.stringify(skin))
    }
  } catch (_) {
  }
}

export function loadSkin() {
  try {
    const raw = localStorage.getItem(SKIN_KEY)
    if (!raw) return null
    return JSON.parse(raw)
  } catch (_) {
    return null
  }
}
