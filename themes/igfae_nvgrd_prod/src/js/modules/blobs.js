'use strict'

import { gsap } from 'gsap'

// Ritmo banderas (lento: HOLD 8, FADE 3.5 | test: 0.2 / 0.35)
const HOLD = 3
const FADE = 1.75

const STATE_C = [
  { w: '51.66%', h: '39.06%', x: '71.03%', y: '6.84%', r: '-22deg', c: '#5BCEFA', o: 1 },
  { w: '51.29%', h: '41.02%', x: '81.00%', y: '9.77%', r: '-26deg', c: '#F5A9B8', o: 1 },
  { w: '44.65%', h: '41.80%', x: '90.59%', y: '19.92%', r: '-36deg', c: '#FFFFFF', o: 1 },
  { w: '33.58%', h: '40.63%', x: '97.51%', y: '42.19%', r: '-60deg', c: '#F5A9B8', o: 1 },
  { w: '31.37%', h: '39.06%', x: '99.91%', y: '69.53%', r: '-78deg', c: '#5BCEFA', o: 1 },
  { w: '29.52%', h: '37.11%', x: '100.55%', y: '93.75%', r: '-80deg', c: '#F5A9B8', o: 1 },
  { w: '15.68%', h: '17.58%', x: '99.35%', y: '54.30%', r: '-72deg', c: '#FFFFFF', o: 0.8 },
  { o: 0 },
  { w: '25.09%', h: '18.46%', x: '85.98%', y: '11.52%', r: '-29deg', c: '#FFFFFF', o: 0.9 },
  { o: 0 },
  { o: 0 }
]

const VAR_KEYS = ['w', 'h', 'x', 'y', 'r', 'c', 'o']

function readBlobState (blob) {
  const cs = getComputedStyle(blob)
  const cRaw = cs.getPropertyValue('--c').trim()
  return {
    w: cs.getPropertyValue('--w').trim(),
    h: cs.getPropertyValue('--h').trim(),
    x: cs.getPropertyValue('--x').trim(),
    y: cs.getPropertyValue('--y').trim(),
    r: cs.getPropertyValue('--r').trim(),
    c: rgbToHex(cRaw) || cRaw,
    o: parseOpacity(cs.getPropertyValue('--o').trim())
  }
}

function parseOpacity (value) {
  if (!value) return 1
  const n = parseFloat(value)
  return Number.isFinite(n) ? n : 1
}

function rgbToHex (value) {
  if (!value || value.startsWith('#')) return value
  const match = value.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/)
  if (!match) return value
  const hex = (n) => Math.round(Number(n)).toString(16).padStart(2, '0')
  return `#${hex(match[1])}${hex(match[2])}${hex(match[3])}`
}

function isFadeOnly (slot) {
  return slot && Object.keys(slot).length === 1 && slot.o === 0
}

const NEAR_TITLE_INDICES = new Set([0, 1, 8])

function startBlobDrift (blobs, driftScale = 1) {
  const dxMax = 40 * driftScale
  const dyMax = 24 * driftScale
  const drMax = 5 * driftScale

  blobs.forEach((blob, i) => {
    const nearTitle = NEAR_TITLE_INDICES.has(i)

    gsap.to(blob, {
      '--dx': () => gsap.utils.random(nearTitle ? 0 : -dxMax, dxMax) + 'px',
      '--dy': () => gsap.utils.random(-dyMax, dyMax) + 'px',
      '--ds': () => {
        const t = gsap.utils.random(0.94, 1.08)
        return driftScale < 1 ? 1 + (t - 1) * driftScale : t
      },
      '--dr': () => gsap.utils.random(-drMax, drMax) + 'deg',
      duration: () => gsap.utils.random(3.5, 6),
      ease: 'sine.inOut',
      repeat: -1,
      repeatRefresh: true,
      delay: gsap.utils.random(0, 1)
    })
  })
}

function cssVarsFromState (stateList, savedA) {
  const vars = {}
  VAR_KEYS.forEach((key) => {
    vars[`--${key}`] = (i) => {
      const slot = stateList[i]
      if (slot && slot[key] !== undefined) return slot[key]
      if (isFadeOnly(slot) && key === 'o') return 0
      return savedA[i][key]
    }
  })
  return vars
}

export default class BlobsHero {
  constructor () {
    this.mm = null
  }

  init () {
    this.destroy()

    const blobs = document.querySelectorAll('.medioalto--blobs .igfae-blob')
    if (blobs.length !== STATE_C.length) return

    const savedA = [...blobs].map(readBlobState)
    const toC = cssVarsFromState(STATE_C, savedA)
    const toA = cssVarsFromState(savedA, savedA)

    const tweenOpts = {
      duration: FADE,
      ease: 'sine.inOut',
      stagger: { each: 0.05, from: 'start' },
      immediateRender: false
    }

    this.mm = gsap.matchMedia()
    this.mm.add(
      {
        motion: '(prefers-reduced-motion: no-preference)',
        mobile: '(max-width: 575.98px)',
        desktop: '(min-width: 576px)'
      },
      (context) => {
        const driftScale = context.conditions.mobile ? 0.5 : 1

        const holdStep = { duration: HOLD, immediateRender: false }

        const playFlagCycle = () => {
          gsap
            .timeline({ onComplete: playFlagCycle })
            .to(blobs, { ...toC, ...tweenOpts })
            .to({}, holdStep)
            .to(blobs, { ...toA, ...tweenOpts })
            .to({}, holdStep)
        }

        gsap.delayedCall(HOLD, playFlagCycle)

        startBlobDrift(blobs, driftScale)
      }
    )
  }

  destroy () {
    if (this.mm) {
      this.mm.revert()
      this.mm = null
    }
  }
}