import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useChampionsStore } from '../champions.js'

const mockChampions = [
  { name: 'Ahri', tags: ['Mage', 'Assassin'] },
  { name: 'Garen', tags: ['Fighter', 'Tank'] }, 
  { name: 'Annie', tags: ['Mage']  },
]

describe('filteredChampions', () => {
  let store

  beforeEach(() => {
    setActivePinia(createPinia())
    store = useChampionsStore()
    store.champions = mockChampions
  })

  it('returns every champion when no filters are set', () => {
    expect(store.filteredChampions).toHaveLength(3)
  })

  it('returns a champion when the search is a partial match', () => {
    store.searchQuery = 'ri'

    const champions = store.filteredChampions.map(c => c.name)
    expect(champions).toEqual(['Ahri'])
  })

  it('champion search ignores case', () => {
    store.searchQuery = 'gArEn'

    const champions = store.filteredChampions.map(c => c.name)
    expect(champions).toEqual(['Garen'])
  })

  it('returns champions when searched by tag only', () => {
    store.tagFilter = 'Mage'

    const champions = store.filteredChampions.map(c => c.name)
    expect(champions).toEqual(['Ahri','Annie'])
  })

  it('returns a champion using both filters', () => {
    store.searchQuery = 'a'
    store.tagFilter = 'Tank'

    const champions = store.filteredChampions.map(c => c.name)
    expect(champions).toEqual(['Garen'])
  })

  it('skips champions with no tags when a tag filter is set', () => {
    store.champions = [...mockChampions, { name: 'Zed' }]
    store.tagFilter = 'Mage'

    const champions = store.filteredChampions.map(c => c.name)
    expect(champions).toEqual(['Ahri', 'Annie'])
  })
})