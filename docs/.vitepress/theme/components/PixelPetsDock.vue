<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'

type PetKind = 'clawd' | 'hachimi'
type PetBehavior = 'idle' | 'walk' | 'sleep' | 'happy'
type PetPose = 'idle0' | 'idle1' | 'walk0' | 'walk1' | 'happy' | 'sleep'
type EmoteKind = 'heart' | 'star' | 'spark' | 'zzz'
type ViewMode = 0 | 1 | 2 // 0 = both, 1 = hachimi only, 2 = clawd only

interface PetState {
  kind: PetKind
  behavior: PetBehavior
  x: number
  targetX: number
  flipX: boolean
  ticksRemaining: number
  happyTick: number
  animTick: number
  emote: EmoteKind | null
  emoteTicks: number
}

const STORAGE_COLLAPSED = 'xianbei-pixel-pets-collapsed'
const STORAGE_MODE = 'xianbei-pixel-pets-mode'

const CANVAS_W = 168
const CANVAS_H = 54
const SPRITE_W = 16
const SPRITE_H = 14
const SCALE = 3
const PET_W = SPRITE_W * SCALE // 48
const PET_H = SPRITE_H * SCALE // 42
const MARGIN_X = 4
const WALK_SPEED = 2.2
const HAPPY_TICKS = 10

const PALETTE: Record<string, string> = {
  O: '#D97757',
  H: '#E89578',
  S: '#B5583B',
  E: '#1D1815',
  K: '#2B2440',
  W: '#F7F5FC',
  G: '#DDD7EC',
  P: '#F9A8D4',
  C: '#38BDF8',
  L: '#FFFFFF',
  Y: '#FACC15',
  N: '#7C3AED',
  R: '#FF6B9D',
  M: '#FFD166',
  Z: '#94A3B8'
}

const SPRITES: Record<PetKind, Record<PetPose, string[]>> = {
  clawd: {
    idle0: [
      '................',
      '................',
      '................',
      '................',
      '..HHHHHHHHHHHH..',
      '..OOOOOOOOOOOO..',
      '..OOEOOOOOOEOO..',
      'OOOOEOOOOOOEOOOO',
      'OOOOOOOOOOOOOOOO',
      '..OOOOOOOOOOOO..',
      '..OOOOOOOOOOOO..',
      '..SSSSSSSSSSSS..',
      '..OO.OO..OO.OO..',
      '..SS.SS..SS.SS..'
    ],
    idle1: [
      '................',
      '................',
      '................',
      '................',
      '................',
      '..HHHHHHHHHHHH..',
      '..OOOOOOOOOOOO..',
      '..OEEOOOOOOEEO..',
      'OOOOOOOOOOOOOOOO',
      'OOOOOOOOOOOOOOOO',
      '..OOOOOOOOOOOO..',
      '..SSSSSSSSSSSS..',
      '..OO.OO..OO.OO..',
      '..SS.SS..SS.SS..'
    ],
    walk0: [
      '................',
      '................',
      '................',
      '..HHHHHHHHHHHH..',
      '..OOOOOOOOOOOO..',
      '..OOEOOOOOOEOO..',
      'OOOOEOOOOOOEOOOO',
      'OOOOOOOOOOOOOOOO',
      '..OOOOOOOOOOOO..',
      '..OOOOOOOOOOOO..',
      '..SSSSSSSSSSSS..',
      '.OO..OO..OO..OO.',
      '.SS..OO..OO..SS.',
      '.....SS..SS.....'
    ],
    walk1: [
      '................',
      '................',
      '................',
      '................',
      '..HHHHHHHHHHHH..',
      '..OOOOOOOOOOOO..',
      '..OOEOOOOOOEOO..',
      'OOOOEOOOOOOEOOOO',
      'OOOOOOOOOOOOOOOO',
      '..OOOOOOOOOOOO..',
      '..OOOOOOOOOOOO..',
      '..SSSSSSSSSSSS..',
      '..OO..OO.OO..OO.',
      '..SS.........SS.'
    ],
    happy: [
      '.......MM.......',
      '......MMMM......',
      'OOHHHHHHHHHHHHOO',
      'OOOOOOOOOOOOOOOO',
      '..OEOOOOOOOEOO..',
      '..EOEOOOOOEOEO..',
      '..OOOOOOOOOOOO..',
      '..OOOOOOOOOOOO..',
      '..OOOOOOOOOOOO..',
      '..SSSSSSSSSSSS..',
      '.OO.OO....OO.OO.',
      '.SS.SS....SS.SS.',
      '................',
      '................'
    ],
    sleep: [
      '...........ZZZ..',
      '............Z...',
      '...........ZZZ..',
      '................',
      '................',
      '................',
      '................',
      '..HHHHHHHHHHHH..',
      '..OOOOOOOOOOOO..',
      '..OEEOOOOOOEEO..',
      'OOOOOOOOOOOOOOOO',
      '..OOOOOOOOOOOO..',
      '..SSSSSSSSSSSS..',
      '...SS.SS.SS.SS..'
    ]
  },
  hachimi: {
    idle0: [
      '................',
      '...KK.....KK....',
      '..KWPK...KPWY...',
      '..KWWKKKKKWWK...',
      '..KWWWWWWWWWK...',
      '..KWLCWWWLCWK...',
      '..KWCCWWWCCWK...',
      '..KPWWWKWWPWK...',
      '...KWWNNNWWK....',
      '.KKKWWWWWWWK....',
      'KWKKWWWWWWGK....',
      '.KK.KWWWWWGK....',
      '....KWWKWWGK....',
      '....KKK.KKKK....'
    ],
    idle1: [
      '................',
      '...KK.....KK....',
      '..KWPK...KPWY...',
      '..KWWKKKKKWWK...',
      '..KWWWWWWWWWK...',
      '..KWWWWWWWWWK...',
      '..KWKKWWWKKWK...',
      '..KPWWWKWWPWK...',
      '.KKKWWNNNWWK....',
      'KWKKWWWWWWWK....',
      '.KK.KWWWWWGK....',
      '....KWWWWWGK....',
      '....KWWKWWGK....',
      '....KKK.KKKK....'
    ],
    walk0: [
      '................',
      '...KK.....KK....',
      '..KWPK...KPWY...',
      '..KWWKKKKKWWK...',
      '..KWWWWWWWWWK...',
      '..KWLCWWWLCWK...',
      '..KWCCWWWCCWK...',
      '..KPWWWKWWPWK...',
      '.KKKWWNNNWWK....',
      'KWKKWWWWWWWK....',
      '.KK.KWWWWWGK....',
      '...KWWWWWWGK....',
      '...KWWK..KWGK...',
      '...KKK....KKK...'
    ],
    walk1: [
      '...KK.....KK....',
      '..KWPK...KPWY...',
      '..KWWKKKKKWWK...',
      '..KWWWWWWWWWK...',
      '..KWLCWWWLCWK...',
      '..KWCCWWWCCWK...',
      '..KPWWWKWWPWK...',
      '...KWWNNNWWK....',
      '.KKKWWWWWWWK....',
      'KWKKWWWWWWGK....',
      '.KK.KWWWWWGK....',
      '....KWWWWWGK....',
      '.....KWWKWWK....',
      '.....KKK.KKK....'
    ],
    happy: [
      '.......YY.......',
      '...KK.YYYYKK....',
      '..KWPK...KPWY...',
      '..KWWKKKKKWWK...',
      '..KWWWWWWWWWK...',
      '..KWWKWWWKWWK...',
      '..KWKWKWKWKWK...',
      '..KPWWWKWWPWK...',
      '.KKKWWNNNWWK....',
      'KWKKWWWWWWWK....',
      '.KK.KWWWWWGK....',
      '...KWWK..KWGK...',
      '...KKK....KKK...',
      '................'
    ],
    sleep: [
      '...........ZZZ..',
      '............Z...',
      '...........ZZZ..',
      '................',
      '................',
      '................',
      '...KK.....KK....',
      '..KWPK...KPWY...',
      '..KWWKKKKKWWK...',
      '..KWWWWWWWWWK...',
      '..KWKKWWWKKWK...',
      '.KKPWWWKWWPWKK..',
      'KWKWWWWNNNWWGWK.',
      '.KKKKKKKKKKKKK..'
    ]
  }
}

const EMOTES: Record<EmoteKind, string[]> = {
  heart: ['.RR.RR', 'RRRRRR', 'RRRRRR', '.RRRR.', '..RR..', '......'],
  star: ['..YY..', '..YY..', 'YYYYYY', '.YYYY.', '.Y..Y.', '......'],
  spark: ['..MM..', '..MM..', 'MMMMMM', '..MM..', '..MM..', '......'],
  zzz: ['..ZZZZ', '....Z.', 'ZZZ...', '.Z....', 'ZZZZ..', '......']
}

const HACHIMI_QUOTES = [
  '哼，看笔记要认真记，别光戳猫猫！',
  '喵……才不是陪你刷题才蹲在这里的。',
  '代码跑不通？先看日志再抓狂。',
  '哈基米巡逻中 · 博客一切正常。',
  '命令别只会复制粘贴，参数含义记牢了没有？'
]

const CLAWD_QUOTES = [
  '*boop* 正在假装思考人生 (Thinking...)',
  '只要不删库，今天也是和平的一天！',
  '旁边的猫猫嘴好硬，但查 Bug 真快。',
  '0 errors, 0 warnings · 摸鱼中',
  'Ctrl+C 救不了的问题，去喝口水再回来？'
]

const DUO_QUOTES = [
  '（路过）哈基米：看路啊橘方块！ / Clawd：*beep*',
  '双宠值班中：小鱼干管够，Token 也管够。',
  'Clawd 递来一杯热茶，哈基米别过脸喝了一口。'
]

const STARS = [
  { x: 16, y: 7, c: '#FACC15', a: 0.45 },
  { x: 64, y: 12, c: '#38BDF8', a: 0.4 },
  { x: 112, y: 6, c: '#FFFFFF', a: 0.35 },
  { x: 148, y: 11, c: '#E89578', a: 0.4 }
]

const canvasRef = ref<HTMLCanvasElement | null>(null)
const collapsed = ref(false)
const mode = ref<ViewMode>(0)
const speaker = ref('哈基米：')
const speakerColor = ref('#38BDF8')
const speech = ref('哼，小窝上线了，写累了就来看看。')

const modeLabel = computed(() => {
  if (mode.value === 1) return '仅猫猫'
  if (mode.value === 2) return '仅Clawd'
  return '双宠'
})

const clawd: PetState = {
  kind: 'clawd',
  behavior: 'idle',
  x: 18,
  targetX: 18,
  flipX: false,
  ticksRemaining: 22,
  happyTick: 0,
  animTick: 0,
  emote: null,
  emoteTicks: 0
}

const hachimi: PetState = {
  kind: 'hachimi',
  behavior: 'idle',
  x: 100,
  targetX: 100,
  flipX: true,
  ticksRemaining: 16,
  happyTick: 0,
  animTick: 0,
  emote: null,
  emoteTicks: 0
}

let timerId: number | null = null
let duoCooldown = 36
let reducedMotion = false

function clampX(x: number): number {
  return Math.max(MARGIN_X, Math.min(CANVAS_W - PET_W - MARGIN_X, x))
}

function showClawd(): boolean {
  return mode.value === 0 || mode.value === 2
}

function showHachimi(): boolean {
  return mode.value === 0 || mode.value === 1
}

function pickRandom<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)]
}

function setDialogue(who: string, color: string, text: string) {
  speaker.value = who
  speakerColor.value = color
  speech.value = text
}

function stepPet(pet: PetState) {
  pet.animTick++
  if (pet.emoteTicks > 0) {
    pet.emoteTicks--
    if (pet.emoteTicks === 0) pet.emote = null
  }

  if (pet.behavior === 'happy') {
    pet.happyTick++
    if (pet.happyTick >= HAPPY_TICKS) {
      pet.behavior = 'idle'
      pet.happyTick = 0
      pet.ticksRemaining = 18 + Math.floor(Math.random() * 18)
    }
    return
  }

  if (reducedMotion) {
    pet.behavior = 'idle'
    return
  }

  if (pet.behavior === 'walk') {
    const diff = pet.targetX - pet.x
    if (Math.abs(diff) <= WALK_SPEED) {
      pet.x = clampX(pet.targetX)
      pet.behavior = 'idle'
      pet.ticksRemaining = 20 + Math.floor(Math.random() * 24)
    } else {
      const dir = Math.sign(diff)
      pet.x = clampX(pet.x + dir * WALK_SPEED)
      pet.flipX = pet.kind === 'hachimi' && dir < 0
    }
    return
  }

  if (pet.behavior === 'sleep') {
    pet.ticksRemaining--
    if (pet.ticksRemaining % 14 === 13) {
      pet.emote = 'zzz'
      pet.emoteTicks = 8
    }
    if (pet.ticksRemaining <= 0) {
      pet.behavior = 'idle'
      pet.ticksRemaining = 16 + Math.floor(Math.random() * 20)
    }
    return
  }

  pet.ticksRemaining--
  if (pet.ticksRemaining <= 0) {
    const roll = Math.random() * 100
    if (roll < 62) {
      let nextX = MARGIN_X + Math.random() * (CANVAS_W - PET_W - MARGIN_X * 2)
      if (Math.abs(nextX - pet.x) < 20) {
        nextX = pet.x < CANVAS_W * 0.45 ? CANVAS_W - PET_W - 10 : 10
      }
      pet.targetX = clampX(nextX)
      pet.behavior = 'walk'
      pet.ticksRemaining = 50
    } else if (roll < 84) {
      pet.behavior = 'sleep'
      pet.ticksRemaining = 32 + Math.floor(Math.random() * 26)
      pet.emote = 'zzz'
      pet.emoteTicks = 8
    } else {
      pet.behavior = 'idle'
      pet.ticksRemaining = 18 + Math.floor(Math.random() * 18)
    }
  }
}

function checkDuo() {
  if (reducedMotion || !showClawd() || !showHachimi()) return
  if (clawd.behavior === 'happy' || hachimi.behavior === 'happy') return
  if (Math.abs(clawd.x - hachimi.x) > 48 || duoCooldown > 0) return

  duoCooldown = 100
  setDialogue('双宠：', 'var(--vp-c-brand-1)', pickRandom(DUO_QUOTES))
  hachimi.emote = 'star'
  hachimi.emoteTicks = 9
  clawd.emote = 'heart'
  clawd.emoteTicks = 9

  if (clawd.x <= hachimi.x) {
    clawd.targetX = clampX(clawd.x - 28)
    hachimi.targetX = clampX(hachimi.x + 28)
  } else {
    clawd.targetX = clampX(clawd.x + 28)
    hachimi.targetX = clampX(hachimi.x - 28)
  }
  clawd.behavior = 'walk'
  hachimi.behavior = 'walk'
}

function resolvePose(pet: PetState): PetPose {
  if (pet.behavior === 'happy') return 'happy'
  if (pet.behavior === 'sleep') return 'sleep'
  if (pet.behavior === 'walk') return Math.floor(pet.animTick / 2) % 2 === 0 ? 'walk0' : 'walk1'
  return pet.animTick % 18 >= 15 ? 'idle1' : 'idle0'
}

function drawGrid(
  ctx: CanvasRenderingContext2D,
  rows: string[],
  ox: number,
  oy: number,
  pxSize: number,
  flipX: boolean
) {
  for (let y = 0; y < rows.length; y++) {
    const row = rows[y]
    const len = row.length
    for (let x = 0; x < len; x++) {
      const sym = row[flipX ? len - 1 - x : x]
      if (sym === '.') continue
      const color = PALETTE[sym]
      if (!color) continue
      ctx.fillStyle = color
      ctx.fillRect(ox + x * pxSize, oy + y * pxSize, pxSize, pxSize)
    }
  }
}

function drawPet(ctx: CanvasRenderingContext2D, pet: PetState) {
  const pose = resolvePose(pet)
  const baseY = CANVAS_H - PET_H - 3
  let hop = 0
  if (pet.behavior === 'happy') {
    const progress = Math.min(1, pet.happyTick / HAPPY_TICKS)
    hop = Math.sin(progress * Math.PI) * 8
  } else if (pet.behavior === 'walk' && Math.floor(pet.animTick / 2) % 2 === 1) {
    hop = 1.5
  }

  const drawX = Math.round(pet.x)
  const drawY = Math.round(Math.max(1, baseY - hop))
  drawGrid(ctx, SPRITES[pet.kind][pose], drawX, drawY, SCALE, pet.flipX)

  if (pet.emote && pet.emoteTicks > 0) {
    const ex = Math.round(drawX + (pet.kind === 'hachimi' ? 32 : 2))
    const ey = Math.round(Math.max(1, drawY - 4 - (9 - Math.min(9, pet.emoteTicks)) * 0.4))
    drawGrid(ctx, EMOTES[pet.emote], ex, ey, 2, false)
  }
}

function renderScene() {
  const canvas = canvasRef.value
  if (!canvas || collapsed.value) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  ctx.imageSmoothingEnabled = false
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H)

  // Night sky stars
  for (const star of STARS) {
    ctx.save()
    ctx.globalAlpha = star.a
    ctx.fillStyle = star.c
    ctx.fillRect(star.x, star.y, 2, 2)
    ctx.restore()
  }

  // Pixel grass/turf bar
  ctx.fillStyle = 'rgba(56, 189, 248, 0.35)'
  ctx.fillRect(0, CANVAS_H - 6, CANVAS_W, 1)
  ctx.fillStyle = 'rgba(15, 23, 42, 0.45)'
  ctx.fillRect(0, CANVAS_H - 5, CANVAS_W, 5)

  if (showClawd()) drawPet(ctx, clawd)
  if (showHachimi()) drawPet(ctx, hachimi)
}

function triggerHappy(pet: PetState, emote: EmoteKind) {
  pet.behavior = 'happy'
  pet.happyTick = 0
  pet.emote = emote
  pet.emoteTicks = 11
  renderScene()
}

function handleCanvasClick(evt: MouseEvent) {
  const canvas = canvasRef.value
  if (!canvas) return
  const rect = canvas.getBoundingClientRect()
  const clickX = ((evt.clientX - rect.left) / rect.width) * CANVAS_W

  const hitHachimi = showHachimi() && clickX >= hachimi.x && clickX <= hachimi.x + PET_W
  const hitClawd = showClawd() && clickX >= clawd.x && clickX <= clawd.x + PET_W

  if (hitHachimi && hitClawd) {
    const distH = Math.abs(clickX - (hachimi.x + PET_W * 0.5))
    const distC = Math.abs(clickX - (clawd.x + PET_W * 0.5))
    if (distH <= distC) {
      triggerHappy(hachimi, Math.random() < 0.5 ? 'star' : 'heart')
      setDialogue('哈基米：', '#38BDF8', pickRandom(HACHIMI_QUOTES))
    } else {
      triggerHappy(clawd, Math.random() < 0.5 ? 'spark' : 'heart')
      setDialogue('Clawd：', '#E89578', pickRandom(CLAWD_QUOTES))
    }
    return
  }

  if (hitHachimi) {
    triggerHappy(hachimi, Math.random() < 0.5 ? 'star' : 'heart')
    setDialogue('哈基米：', '#38BDF8', pickRandom(HACHIMI_QUOTES))
    return
  }

  if (hitClawd) {
    triggerHappy(clawd, Math.random() < 0.5 ? 'spark' : 'heart')
    setDialogue('Clawd：', '#E89578', pickRandom(CLAWD_QUOTES))
    return
  }

  const baseTarget = clampX(clickX - PET_W * 0.5)
  if (reducedMotion) {
    if (showClawd()) clawd.x = clampX(baseTarget - (showHachimi() ? 20 : 0))
    if (showHachimi()) hachimi.x = clampX(baseTarget + (showClawd() ? 20 : 0))
    renderScene()
    return
  }

  if (showClawd() && showHachimi()) {
    clawd.targetX = clampX(baseTarget - 22)
    hachimi.targetX = clampX(baseTarget + 22)
    clawd.behavior = 'walk'
    hachimi.behavior = 'walk'
    setDialogue('小窝：', 'var(--vp-c-brand-1)', '两只跟班正在往那边溜达！')
  } else if (showHachimi()) {
    hachimi.targetX = baseTarget
    hachimi.behavior = 'walk'
    setDialogue('哈基米：', '#38BDF8', '本小姐勉强过去瞧一眼。')
  } else if (showClawd()) {
    clawd.targetX = baseTarget
    clawd.behavior = 'walk'
    setDialogue('Clawd：', '#E89578', 'Moving to target coordinates...')
  }
}

function cycleMode() {
  mode.value = ((mode.value + 1) % 3) as ViewMode
  try {
    window.localStorage.setItem(STORAGE_MODE, String(mode.value))
  } catch {
    // ignore storage errors
  }

  if (mode.value === 1) {
    triggerHappy(hachimi, 'star')
    setDialogue('哈基米：', '#38BDF8', '清场完毕，现在只留本小姐值班！')
  } else if (mode.value === 2) {
    triggerHappy(clawd, 'spark')
    setDialogue('Clawd：', '#E89578', 'Solo mode · 独自巡逻博客角落。')
  } else {
    triggerHappy(hachimi, 'heart')
    triggerHappy(clawd, 'heart')
    setDialogue('双宠：', 'var(--vp-c-brand-1)', '哈基米 & Clawd 已全员上岗！')
  }
}

function feedPets() {
  if (showHachimi()) triggerHappy(hachimi, 'heart')
  if (showClawd()) triggerHappy(clawd, 'heart')

  if (showHachimi() && showClawd()) {
    setDialogue('投喂：', 'var(--vp-c-brand-1)', '猫猫收下了小鱼干，Clawd 吞了一把 Token！')
  } else if (showHachimi()) {
    setDialogue('哈基米：', '#38BDF8', '咳……这盒小鱼干我勉为其难收下了。')
  } else {
    setDialogue('Clawd：', '#E89578', '+10000 Context Tokens! 干劲满满！')
  }
}

function setCollapsed(next: boolean) {
  collapsed.value = next
  try {
    window.localStorage.setItem(STORAGE_COLLAPSED, next ? '1' : '0')
  } catch {
    // ignore storage errors
  }
  if (!next) {
    requestAnimationFrame(renderScene)
  }
}

function tick() {
  if (collapsed.value) return
  if (duoCooldown > 0) duoCooldown--
  if (showClawd()) stepPet(clawd)
  if (showHachimi()) stepPet(hachimi)
  checkDuo()
  renderScene()
}

onMounted(() => {
  try {
    collapsed.value = window.localStorage.getItem(STORAGE_COLLAPSED) === '1'
    const savedMode = Number(window.localStorage.getItem(STORAGE_MODE))
    if (savedMode === 0 || savedMode === 1 || savedMode === 2) {
      mode.value = savedMode
    }
  } catch {
    // ignore storage errors
  }

  reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  renderScene()
  timerId = window.setInterval(tick, 140)
})

onUnmounted(() => {
  if (timerId !== null) {
    window.clearInterval(timerId)
    timerId = null
  }
})
</script>

<template>
  <div class="pixel-pets-root" aria-label="像素小窝">
    <button
      v-if="collapsed"
      type="button"
      class="pixel-pets-pill"
      title="展开像素小窝（哈基米 & Clawd）"
      @click="setCollapsed(false)"
    >
      <span aria-hidden="true">🐾</span>
      <span>小窝</span>
    </button>

    <section v-else class="pixel-pets-dock">
      <header class="pixel-pets-header">
        <span class="pixel-pets-title">
          <span class="pixel-pets-dot" />
          像素小窝
        </span>
        <div class="pixel-pets-actions">
          <button
            type="button"
            class="pixel-pets-btn"
            title="切换显示模式（双宠 / 仅哈基米 / 仅 Clawd）"
            @click="cycleMode"
          >
            {{ modeLabel }}
          </button>
          <button
            type="button"
            class="pixel-pets-btn pixel-pets-icon-btn"
            title="投喂小鱼干与 Token"
            aria-label="投喂小鱼干与 Token"
            @click="feedPets"
          >
            ♥
          </button>
          <button
            type="button"
            class="pixel-pets-btn pixel-pets-icon-btn"
            title="收起小窝"
            aria-label="收起小窝"
            @click="setCollapsed(true)"
          >
            −
          </button>
        </div>
      </header>

      <div class="pixel-pets-stage-wrap">
        <canvas
          ref="canvasRef"
          :width="CANVAS_W"
          :height="CANVAS_H"
          class="pixel-pets-canvas"
          title="点击宠物互动，点击空地召唤移动"
          @click="handleCanvasClick"
        />
      </div>

      <div class="pixel-pets-speech">
        <span class="pixel-pets-speaker" :style="{ color: speakerColor }">{{ speaker }}</span>
        <span class="pixel-pets-text">{{ speech }}</span>
      </div>
    </section>
  </div>
</template>

<style scoped>
.pixel-pets-root {
  position: fixed;
  right: 18px;
  bottom: 16px;
  z-index: 40;
  font-family: var(--vp-font-family-base);
}

.pixel-pets-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 6px 11px;
  border-radius: 999px;
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-elv);
  color: var(--vp-c-text-1);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.14);
  transition: border-color 0.2s, transform 0.2s;
}

.pixel-pets-pill:hover {
  border-color: var(--vp-c-brand-1);
  transform: translateY(-1px);
}

.pixel-pets-dock {
  width: 186px;
  padding: 8px;
  border-radius: 10px;
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-elv);
  color: var(--vp-c-text-1);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.18);
}

.pixel-pets-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 6px;
}

.pixel-pets-title {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11.5px;
  font-weight: 600;
  color: var(--vp-c-text-2);
}

.pixel-pets-dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: #38bdf8;
}

.pixel-pets-actions {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.pixel-pets-btn {
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-2);
  border-radius: 5px;
  padding: 1px 6px;
  font-size: 11px;
  line-height: 1.45;
  cursor: pointer;
  transition: color 0.15s, border-color 0.15s;
}

.pixel-pets-btn:hover {
  color: var(--vp-c-brand-1);
  border-color: var(--vp-c-brand-1);
}

.pixel-pets-icon-btn {
  padding: 1px 5px;
}

.pixel-pets-stage-wrap {
  border-radius: 6px;
  border: 1px solid var(--vp-c-divider);
  background: linear-gradient(180deg, rgba(13, 17, 26, 0.92), rgba(20, 27, 42, 0.94));
  overflow: hidden;
  display: flex;
  justify-content: center;
}

.pixel-pets-canvas {
  display: block;
  width: 168px;
  height: 54px;
  cursor: pointer;
  image-rendering: pixelated;
  image-rendering: crisp-edges;
}

.pixel-pets-speech {
  margin-top: 6px;
  padding: 4px 6px;
  border-radius: 5px;
  border-left: 2px solid var(--vp-c-brand-1);
  background: var(--vp-c-bg-soft);
  font-size: 11px;
  line-height: 1.4;
  color: var(--vp-c-text-2);
  word-break: break-word;
}

.pixel-pets-speaker {
  font-weight: 600;
  margin-right: 2px;
}

@media (max-width: 640px) {
  .pixel-pets-root {
    right: 12px;
    bottom: 12px;
  }
}
</style>
