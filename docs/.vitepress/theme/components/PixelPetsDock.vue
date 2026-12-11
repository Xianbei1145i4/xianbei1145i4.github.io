<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue'

type PetKind = 'clawd' | 'hachimi'
type PetBehavior = 'idle' | 'walk' | 'sleep' | 'happy'
type PetPose = 'idle0' | 'idle1' | 'walk0' | 'walk1' | 'happy' | 'sleep'
type EmoteKind = 'heart' | 'star' | 'spark' | 'zzz'
type ViewMode = 0 | 1 | 2 // 0 = both, 1 = hachimi only, 2 = clawd only

const STORAGE_COLLAPSED = 'xianbei-pixel-pets-collapsed'
const STORAGE_MODE = 'xianbei-pixel-pets-mode'

const PET_W = 48
const PET_H = 42
const PX_SCALE = 3
const MARGIN_X = 16
const RIGHT_CLEARANCE = 96
const HAPPY_TICKS = 11
const BUBBLE_TICKS = 34

const CLAWD_PALETTE: Record<string, string> = {
  O: '#D97757',
  H: '#E89578',
  S: '#B5583B',
  E: '#1D1815',
  M: '#FFD166',
  Z: '#94A3B8'
}

const HACHIMI_PALETTE: Record<string, string> = {
  U: '#8EA8FF',
  V: '#A78BFA',
  B: '#7C5CE6',
  I: '#F4A7D6',
  W: '#F0F9FF',
  C: '#67E8F9',
  R: '#E84A5F',
  Y: '#FFD147',
  D: '#2B2440',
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
      '................',
      '....U.......U.C.',
      '...UIU.....UICWC',
      '...UUUUUUUUUUUC.',
      '...UUUUUUUUUUUU.',
      '...VVVRVVVVVRVV.',
      'I..VVVYVVVVVYVV.',
      'V..VVIVVVVVVVIV.',
      '.VVVVVVVVVVVVVV.',
      '...IIIIIIIIIIII.',
      '...BBBBBBBBBBBB.',
      '...VV.VV..VV.VV.',
      '...BB.BB..BB.BB.'
    ],
    idle1: [
      '................',
      '................',
      '................',
      '....U.......U.C.',
      '...UIU.....UICWC',
      '...UUUUUUUUUUUC.',
      'I..UUUUUUUUUUUU.',
      'V..VVDDVVVVDDVV.',
      '.VVVVIVVVVVVVIV.',
      '...VVVVVVVVVVVV.',
      '...IIIIIIIIIIII.',
      '...BBBBBBBBBBBB.',
      '...VV.VV..VV.VV.',
      '...BB.BB..BB.BB.'
    ],
    walk0: [
      '................',
      '....U.......U.C.',
      '...UIU.....UICWC',
      '...UUUUUUUUUUUC.',
      '...UUUUUUUUUUUU.',
      'I..VVVRVVVVVRVV.',
      'V..VVVYVVVVVYVV.',
      '.VVVVIVVVVVVVIV.',
      '...VVVVVVVVVVVV.',
      '...IIIIIIIIIIII.',
      '...BBBBBBBBBBBB.',
      '..VV..VV..VV..VV',
      '..BB..VV..VV..BB',
      '......BB..BB....'
    ],
    walk1: [
      '................',
      '................',
      '....U.......U.C.',
      '...UIU.....UICWC',
      '...UUUUUUUUUUUC.',
      '...UUUUUUUUUUUU.',
      '...VVVRVVVVVRVV.',
      '...VVVYVVVVVYVV.',
      'I..VVIVVVVVVVIV.',
      '.VVVVVVVVVVVVVV.',
      '...IIIIIIIIIIII.',
      '...BBBBBBBBBBBB.',
      '...VV..VV.VV..VV',
      '...BB.........BB'
    ],
    happy: [
      '.......YY.......',
      '....U.YYYY..U.C.',
      '...UIU.....UICWC',
      '...UUUUUUUUUUUC.',
      'I..UUUUUUUUUUUU.',
      'V..VVVDVVVVVDVV.',
      '.VVVVDVDVVVDVDV.',
      '...VVIVVVVVVVIV.',
      '...IIIIIIIIIIII.',
      '...BBBBBBBBBBBB.',
      '..VV.VV....VV.VV',
      '..BB.BB....BB.BB',
      '................',
      '................'
    ],
    sleep: [
      '...........ZZZ..',
      '............Z...',
      '...........ZZZ..',
      '................',
      '................',
      '....U.......U.C.',
      '...UIU.....UICWC',
      '...UUUUUUUUUUUC.',
      '...UUUUUUUUUUUU.',
      'I..VVDDVVVVDDVV.',
      '.VVVVIVVVVVVVIV.',
      '...IIIIIIIIIIII.',
      '...BBBBBBBBBBBB.',
      '....BB.BB.BB.BB.'
    ]
  }
}

const HACHIMI_QUOTES = [
  '哼，看笔记要认真记，别光戳本小姐的猫耳！',
  '喵……才不是专门蹲在网页底边陪你刷题的！',
  '额度用完了？接下来替你干活的是——哈基米！',
  '命令别只会复制粘贴，参数原理搞清楚了没？',
  '代码跑不通先看日志再抓狂，笨蛋。'
]

const CLAWD_QUOTES = [
  '*boop* 正在网页底边散步思考人生...',
  '只要不删库，今天也是和平的一天！',
  '旁边的蓝紫方块猫嘴超硬，但干活挺靠谱的。',
  '0 errors, 0 warnings · 摸鱼巡逻中',
  'Ctrl+C 救不了的问题，去喝口水再回来？'
]

const DUO_QUOTES = [
  '哈基米：看路啊橘方块！ / Clawd：*beep*',
  '双宠底边值班中：小鱼干管够，Token 也管够。',
  'Clawd 递来一杯热茶，哈基米别过脸收下了。'
]

interface PetReactive {
  kind: PetKind
  width: number
  height: number
  walkSpeed: number
  behavior: PetBehavior
  x: number
  targetX: number
  hopY: number
  flipX: boolean
  ticksRemaining: number
  happyTick: number
  animTick: number
  emote: EmoteKind | null
  emoteTicks: number
}

const clawdCanvasRef = ref<HTMLCanvasElement | null>(null)
const hachimiCanvasRef = ref<HTMLCanvasElement | null>(null)
const collapsed = ref(false)
const mode = ref<ViewMode>(0)
const viewportW = ref(1200)

const bubble = reactive<{
  visible: boolean
  owner: PetKind | 'duo'
  speaker: string
  speakerColor: string
  borderColor: string
  text: string
  ticks: number
}>({
  visible: false,
  owner: 'hachimi',
  speaker: '',
  speakerColor: '#A78BFA',
  borderColor: 'rgba(139, 92, 246, 0.72)',
  text: '',
  ticks: 0
})

const clawd = reactive<PetReactive>({
  kind: 'clawd',
  width: PET_W,
  height: PET_H,
  walkSpeed: 2.8,
  behavior: 'idle',
  x: 120,
  targetX: 120,
  hopY: 0,
  flipX: false,
  ticksRemaining: 24,
  happyTick: 0,
  animTick: 0,
  emote: null,
  emoteTicks: 0
})

const hachimi = reactive<PetReactive>({
  kind: 'hachimi',
  width: PET_W,
  height: PET_H,
  walkSpeed: 3.2,
  behavior: 'idle',
  x: 780,
  targetX: 780,
  hopY: 0,
  flipX: true,
  ticksRemaining: 18,
  happyTick: 0,
  animTick: 0,
  emote: null,
  emoteTicks: 0
})

const showHachimi = computed(() => mode.value === 0 || mode.value === 1)
const showClawd = computed(() => mode.value === 0 || mode.value === 2)

const modeShortLabel = computed(() => {
  if (mode.value === 1) return '猫'
  if (mode.value === 2) return '橘'
  return '双'
})

const hachimiStyle = computed(() => ({
  left: `${Math.round(hachimi.x)}px`,
  bottom: '2px',
  transform: `translateY(${-Math.round(hachimi.hopY)}px)`
}))

const clawdStyle = computed(() => ({
  left: `${Math.round(clawd.x)}px`,
  bottom: '2px',
  transform: `translateY(${-Math.round(clawd.hopY)}px)`
}))

const bubbleStyle = computed(() => {
  const anchor = bubble.owner === 'clawd' ? clawd : hachimi
  const approxW = 228
  const centerX = anchor.x + anchor.width * 0.5
  const maxLeft = Math.max(12, viewportW.value - approxW - 12)
  const left = Math.max(12, Math.min(maxLeft, centerX - approxW * 0.5))
  const bottom = anchor.height + anchor.hopY + 12
  return {
    left: `${Math.round(left)}px`,
    bottom: `${Math.round(bottom)}px`,
    borderColor: bubble.borderColor
  }
})

let timerId: number | null = null
let duoCooldown = 40
let reducedMotion = false
const lastRenderKeys: Record<PetKind, string> = { clawd: '', hachimi: '' }

function maxPetX(petWidth: number): number {
  return Math.max(MARGIN_X, viewportW.value - petWidth - RIGHT_CLEARANCE)
}

function clampX(x: number, petWidth: number): number {
  return Math.max(MARGIN_X, Math.min(maxPetX(petWidth), x))
}

function pickRandom<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)]
}

function emoteSymbol(emote: EmoteKind | null): string {
  switch (emote) {
    case 'heart':
      return '♥'
    case 'star':
      return '★'
    case 'spark':
      return '✦'
    case 'zzz':
      return 'Zzz'
    default:
      return ''
  }
}

function emoteColor(emote: EmoteKind | null): string {
  switch (emote) {
    case 'heart':
      return '#FF6B9D'
    case 'star':
      return '#FACC15'
    case 'spark':
      return '#FFD166'
    case 'zzz':
      return '#94A3B8'
    default:
      return '#FFFFFF'
  }
}

function emoteStyle(pet: PetReactive) {
  const floatUp = (10 - Math.min(10, pet.emoteTicks)) * 0.7
  return {
    left: `${Math.round(pet.x + pet.width * 0.5 - 8)}px`,
    bottom: `${Math.round(pet.height + pet.hopY + 4 + floatUp)}px`,
    color: emoteColor(pet.emote)
  }
}

function showSpeech(
  owner: PetKind | 'duo',
  speaker: string,
  speakerColor: string,
  borderColor: string,
  text: string
) {
  bubble.owner = owner
  bubble.speaker = speaker
  bubble.speakerColor = speakerColor
  bubble.borderColor = borderColor
  bubble.text = text
  bubble.ticks = BUBBLE_TICKS
  bubble.visible = true
}

function resolvePose(pet: PetReactive): PetPose {
  if (pet.behavior === 'happy') return 'happy'
  if (pet.behavior === 'sleep') return 'sleep'
  if (pet.behavior === 'walk') return Math.floor(pet.animTick / 2) % 2 === 0 ? 'walk0' : 'walk1'
  return pet.animTick % 18 >= 15 ? 'idle1' : 'idle0'
}

function drawPetCanvas(pet: PetReactive, force = false) {
  const canvas = pet.kind === 'clawd' ? clawdCanvasRef.value : hachimiCanvasRef.value
  const isVisible = pet.kind === 'clawd' ? showClawd.value : showHachimi.value
  if (!canvas || collapsed.value || !isVisible) return

  const pose = resolvePose(pet)
  const renderKey = `${pose}:${pet.flipX ? 1 : 0}`
  if (!force && lastRenderKeys[pet.kind] === renderKey) return
  lastRenderKeys[pet.kind] = renderKey

  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.imageSmoothingEnabled = false
  ctx.clearRect(0, 0, PET_W, PET_H)

  const rows = SPRITES[pet.kind][pose]
  const palette = pet.kind === 'clawd' ? CLAWD_PALETTE : HACHIMI_PALETTE
  for (let y = 0; y < rows.length; y++) {
    const row = rows[y]
    const len = row.length
    for (let x = 0; x < len; x++) {
      const sym = row[pet.flipX ? len - 1 - x : x]
      if (sym === '.') continue
      const color = palette[sym]
      if (!color) continue
      ctx.fillStyle = color
      ctx.fillRect(x * PX_SCALE, y * PX_SCALE, PX_SCALE, PX_SCALE)
    }
  }
}

function drawAllPets(force = false) {
  if (showClawd.value) drawPetCanvas(clawd, force)
  if (showHachimi.value) drawPetCanvas(hachimi, force)
}

function stepPet(pet: PetReactive) {
  pet.animTick++
  if (pet.emoteTicks > 0) {
    pet.emoteTicks--
    if (pet.emoteTicks === 0) pet.emote = null
  }

  if (pet.behavior === 'happy') {
    pet.happyTick++
    const p = Math.min(1, pet.happyTick / HAPPY_TICKS)
    pet.hopY = Math.sin(p * Math.PI) * 16
    if (pet.happyTick >= HAPPY_TICKS) {
      pet.behavior = 'idle'
      pet.happyTick = 0
      pet.hopY = 0
      pet.ticksRemaining = 20 + Math.floor(Math.random() * 20)
    }
    return
  }

  if (reducedMotion) {
    pet.behavior = 'idle'
    pet.hopY = 0
    return
  }

  if (pet.behavior === 'walk') {
    const diff = pet.targetX - pet.x
    if (Math.abs(diff) <= pet.walkSpeed) {
      pet.x = clampX(pet.targetX, pet.width)
      pet.behavior = 'idle'
      pet.hopY = 0
      pet.ticksRemaining = 24 + Math.floor(Math.random() * 32)
    } else {
      const dir = Math.sign(diff)
      pet.x = clampX(pet.x + dir * pet.walkSpeed, pet.width)
      if (pet.kind === 'hachimi') {
        pet.flipX = dir < 0
      }
      pet.hopY = Math.floor(pet.animTick / 2) % 2 === 1 ? 1.5 : 0
    }
    return
  }

  if (pet.behavior === 'sleep') {
    pet.hopY = 0
    pet.ticksRemaining--
    if (pet.ticksRemaining % 14 === 13) {
      pet.emote = 'zzz'
      pet.emoteTicks = 9
    }
    if (pet.ticksRemaining <= 0) {
      pet.behavior = 'idle'
      pet.ticksRemaining = 20 + Math.floor(Math.random() * 22)
    }
    return
  }

  pet.hopY = 0
  pet.ticksRemaining--
  if (pet.ticksRemaining <= 0) {
    const mx = maxPetX(pet.width)
    const roll = Math.random() * 100
    if (roll < 64 && mx > MARGIN_X + 30) {
      let nextX = MARGIN_X + Math.random() * (mx - MARGIN_X)
      if (Math.abs(nextX - pet.x) < 42) {
        nextX = pet.x < mx * 0.5 ? mx - 24 : MARGIN_X + 24
      }
      pet.targetX = clampX(nextX, pet.width)
      pet.behavior = 'walk'
      pet.ticksRemaining = 90
    } else if (roll < 84) {
      pet.behavior = 'sleep'
      pet.ticksRemaining = 36 + Math.floor(Math.random() * 30)
      pet.emote = 'zzz'
      pet.emoteTicks = 10
    } else {
      pet.behavior = 'idle'
      pet.ticksRemaining = 20 + Math.floor(Math.random() * 22)
    }
  }
}

function checkDuo() {
  if (reducedMotion || !showClawd.value || !showHachimi.value) return
  if (clawd.behavior === 'happy' || hachimi.behavior === 'happy') return

  const cCenter = clawd.x + clawd.width * 0.5
  const hCenter = hachimi.x + hachimi.width * 0.5
  if (Math.abs(cCenter - hCenter) > 54 || duoCooldown > 0) return

  duoCooldown = 130
  hachimi.emote = 'star'
  hachimi.emoteTicks = 10
  clawd.emote = 'heart'
  clawd.emoteTicks = 10
  showSpeech('duo', '双宠：', '#FACC15', 'rgba(250, 204, 21, 0.72)', pickRandom(DUO_QUOTES))

  if (clawd.x <= hachimi.x) {
    clawd.targetX = clampX(clawd.x - 64, clawd.width)
    hachimi.targetX = clampX(hachimi.x + 64, hachimi.width)
  } else {
    clawd.targetX = clampX(clawd.x + 64, clawd.width)
    hachimi.targetX = clampX(hachimi.x - 64, hachimi.width)
  }
  clawd.behavior = 'walk'
  hachimi.behavior = 'walk'
}

function triggerHappy(pet: PetReactive, emote: EmoteKind) {
  pet.behavior = 'happy'
  pet.happyTick = 0
  pet.hopY = 2
  pet.emote = emote
  pet.emoteTicks = 12
  drawPetCanvas(pet, true)
}

function clickHachimi() {
  triggerHappy(hachimi, Math.random() < 0.5 ? 'star' : 'heart')
  showSpeech(
    'hachimi',
    '哈基米：',
    '#A78BFA',
    'rgba(139, 92, 246, 0.75)',
    pickRandom(HACHIMI_QUOTES)
  )
}

function clickClawd() {
  triggerHappy(clawd, Math.random() < 0.5 ? 'spark' : 'heart')
  showSpeech(
    'clawd',
    'Clawd：',
    '#E89578',
    'rgba(217, 119, 87, 0.75)',
    pickRandom(CLAWD_QUOTES)
  )
}

function feedPets() {
  if (showHachimi.value) triggerHappy(hachimi, 'heart')
  if (showClawd.value) triggerHappy(clawd, 'heart')

  if (showHachimi.value && showClawd.value) {
    showSpeech('duo', '投喂：', '#FACC15', 'rgba(250, 204, 21, 0.72)', '猫猫收下了小鱼干，Clawd 吞掉了一把 Token！')
  } else if (showHachimi.value) {
    showSpeech('hachimi', '哈基米：', '#A78BFA', 'rgba(139, 92, 246, 0.75)', '咳……这盒小鱼干勉强及格吧！')
  } else {
    showSpeech('clawd', 'Clawd：', '#E89578', 'rgba(217, 119, 87, 0.75)', '+10000 Context Tokens! 干劲满满！')
  }
}

function cycleMode() {
  mode.value = ((mode.value + 1) % 3) as ViewMode
  try {
    window.localStorage.setItem(STORAGE_MODE, String(mode.value))
  } catch {
    // ignore storage errors
  }

  requestAnimationFrame(() => drawAllPets(true))

  if (mode.value === 1) {
    triggerHappy(hachimi, 'star')
    showSpeech('hachimi', '哈基米：', '#A78BFA', 'rgba(139, 92, 246, 0.75)', '清场了！现在只留本小姐陪你看文章。')
  } else if (mode.value === 2) {
    triggerHappy(clawd, 'spark')
    showSpeech('clawd', 'Clawd：', '#E89578', 'rgba(217, 119, 87, 0.75)', 'Solo mode · 独自巡逻页脚中。')
  } else {
    triggerHappy(hachimi, 'heart')
    triggerHappy(clawd, 'heart')
    showSpeech('duo', '双宠：', '#FACC15', 'rgba(250, 204, 21, 0.72)', '哈基米 & Clawd 已在底边重新集结！')
  }
}

function setCollapsed(next: boolean) {
  collapsed.value = next
  if (next) bubble.visible = false
  try {
    window.localStorage.setItem(STORAGE_COLLAPSED, next ? '1' : '0')
  } catch {
    // ignore storage errors
  }
  if (!next) {
    requestAnimationFrame(() => drawAllPets(true))
  }
}

function handleResize() {
  viewportW.value = window.innerWidth || 1200
  clawd.x = clampX(clawd.x, clawd.width)
  clawd.targetX = clampX(clawd.targetX, clawd.width)
  hachimi.x = clampX(hachimi.x, hachimi.width)
  hachimi.targetX = clampX(hachimi.targetX, hachimi.width)
}

function tick() {
  if (collapsed.value) return
  if (duoCooldown > 0) duoCooldown--

  if (showClawd.value) {
    stepPet(clawd)
    drawPetCanvas(clawd, false)
  }
  if (showHachimi.value) {
    stepPet(hachimi)
    drawPetCanvas(hachimi, false)
  }

  checkDuo()

  if (bubble.visible && bubble.ticks > 0) {
    bubble.ticks--
    if (bubble.ticks === 0) bubble.visible = false
  }
}

onMounted(() => {
  viewportW.value = window.innerWidth || 1200
  clawd.x = clampX(viewportW.value * 0.22, clawd.width)
  clawd.targetX = clawd.x
  hachimi.x = clampX(viewportW.value * 0.72, hachimi.width)
  hachimi.targetX = hachimi.x
  hachimi.flipX = hachimi.x > clawd.x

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
  window.addEventListener('resize', handleResize, { passive: true })
  requestAnimationFrame(() => drawAllPets(true))
  timerId = window.setInterval(tick, 130)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  if (timerId !== null) {
    window.clearInterval(timerId)
    timerId = null
  }
})
</script>

<template>
  <div class="pixel-roam-layer" aria-label="桌面像素宠物">
    <template v-if="!collapsed">
      <!-- Hachimi (16x14 geometric flat-pixel cat mascot matching Clawd) -->
      <canvas
        v-if="showHachimi"
        ref="hachimiCanvasRef"
        :width="PET_W"
        :height="PET_H"
        class="pixel-pet-entity pixel-pet-canvas"
        :style="hachimiStyle"
        title="点一点哈基米"
        @click="clickHachimi"
      />

      <!-- Clawd (16x14 terracotta flat-pixel buddy) -->
      <canvas
        v-if="showClawd"
        ref="clawdCanvasRef"
        :width="PET_W"
        :height="PET_H"
        class="pixel-pet-entity pixel-pet-canvas"
        :style="clawdStyle"
        title="点一点 Clawd"
        @click="clickClawd"
      />

      <!-- Floating emotes -->
      <span
        v-if="showHachimi && hachimi.emote && hachimi.emoteTicks > 0"
        class="pixel-pet-emote"
        :style="emoteStyle(hachimi)"
      >
        {{ emoteSymbol(hachimi.emote) }}
      </span>
      <span
        v-if="showClawd && clawd.emote && clawd.emoteTicks > 0"
        class="pixel-pet-emote"
        :style="emoteStyle(clawd)"
      >
        {{ emoteSymbol(clawd.emote) }}
      </span>

      <!-- Auto-hiding floating speech bubble -->
      <div v-if="bubble.visible" class="pixel-pet-bubble" :style="bubbleStyle">
        <span class="pixel-pet-speaker" :style="{ color: bubble.speakerColor }">{{ bubble.speaker }}</span>
        <span>{{ bubble.text }}</span>
      </div>

      <!-- Minimalist corner micro-controls -->
      <div class="pixel-micro-controls">
        <button type="button" class="pixel-micro-btn" title="投喂小鱼干与 Token" @click="feedPets">♥</button>
        <button type="button" class="pixel-micro-btn" title="切换显示模式（双宠 / 仅哈基米 / 仅 Clawd）" @click="cycleMode">
          {{ modeShortLabel }}
        </button>
        <button type="button" class="pixel-micro-btn" title="收起底部像素宠物" @click="setCollapsed(true)">×</button>
      </div>
    </template>

    <button
      v-else
      type="button"
      class="pixel-micro-restore"
      title="召唤底部像素宠物（哈基米 & Clawd）"
      @click="setCollapsed(false)"
    >
      🐾
    </button>
  </div>
</template>

<style scoped>
.pixel-roam-layer {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  height: 116px;
  pointer-events: none;
  z-index: 40;
  font-family: var(--vp-font-family-base);
}

.pixel-pet-entity {
  position: absolute;
  pointer-events: auto;
  cursor: pointer;
  user-select: none;
  transform-origin: center bottom;
}

.pixel-pet-canvas {
  width: 48px;
  height: 42px;
  image-rendering: pixelated;
  image-rendering: crisp-edges;
}

.pixel-pet-emote {
  position: absolute;
  pointer-events: none;
  font-size: 13px;
  font-weight: 700;
  line-height: 1;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.85);
}

.pixel-pet-bubble {
  position: absolute;
  pointer-events: none;
  max-width: 240px;
  padding: 5px 9px;
  border-radius: 10px;
  border: 1px solid rgba(139, 92, 246, 0.72);
  background: rgba(20, 24, 36, 0.9);
  color: #f8fafc;
  font-size: 11.5px;
  line-height: 1.4;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.26);
  word-break: break-word;
}

.pixel-pet-speaker {
  font-weight: 600;
  margin-right: 2px;
}

.pixel-micro-controls {
  position: absolute;
  right: 12px;
  bottom: 8px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  pointer-events: auto;
  opacity: 0.45;
  transition: opacity 0.2s ease;
}

.pixel-micro-controls:hover {
  opacity: 1;
}

.pixel-micro-btn {
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-elv);
  color: var(--vp-c-text-2);
  border-radius: 999px;
  min-width: 22px;
  height: 22px;
  padding: 0 5px;
  font-size: 11px;
  line-height: 20px;
  cursor: pointer;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.14);
}

.pixel-micro-btn:hover {
  color: var(--vp-c-brand-1);
  border-color: var(--vp-c-brand-1);
}

.pixel-micro-restore {
  position: absolute;
  right: 12px;
  bottom: 8px;
  pointer-events: auto;
  opacity: 0.45;
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-elv);
  border-radius: 999px;
  width: 28px;
  height: 28px;
  font-size: 13px;
  line-height: 26px;
  cursor: pointer;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.16);
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.pixel-micro-restore:hover {
  opacity: 1;
  transform: translateY(-1px);
  border-color: var(--vp-c-brand-1);
}
</style>
