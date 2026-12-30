import { album } from '../memories/album'
import { betaToken } from '../online/access'
import visits from '../../data/visits.json'
import { asset } from '../engine/assets'
import './style.css'
import campus from '../../data/campus_layout.json'
import { drawMap } from './map'

const icons: Record<string, string> = {
  album:
    '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M1 9h4m-4 6h4m5 0 3-3 2 2 2-2 3 3"/><circle cx="15" cy="9" r="1"/>',
  audio: '<path d="M11 4 5.5 9H2v6h3.5l5.5 5zM15 8a6 6 0 010 8M18 5a10 10 0 010 14"/>',
  mute: '<path d="M11 4 5.5 9H2v6h3.5l5.5 5zM16 9l6 6m-6 0 6-6"/>',
  orient: '<rect x="2" y="6" width="20" height="12" rx="2.5"/><path d="M18.5 11v2M6 2h9l-2 2M18 22H9l2-2"/>',
  full: '<path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/>',
  settings:
    '<path d="M10 2h4l.6 2.5 1.9 1.1 2.5-.7 2 3.5-1.9 1.8v3.6l1.9 1.8-2 3.5-2.5-.7-1.9 1.1L14 22h-4l-.6-2.5-1.9-1.1-2.5.7-2-3.5 1.9-1.8v-3.6L3 8.4l2-3.5 2.5.7 1.9-1.1z"/><circle cx="12" cy="12" r="3.6"/>',
  map: '<path d="M3 5l6-2.5 6 3 6-2V19l-6 2.5-6-3L3 21zM9 3v15m6-12v15"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1116 0z"/><circle cx="12" cy="10" r="2.8"/>',
  play: '<path d="M5 4.4Q5 2 7.3 3.4l13 7.3q2.1 1.3 0 2.6l-13 7.3Q5 22 5 19.6z" stroke="none" fill="currentColor"/>',
  pause: '<path d="M8 5v14m8-14v14" stroke-width="4"/>',
  close: '<path d="M5 5l14 14M5 19 19 5"/>',
  key: '<rect x="1.5" y="5" width="21" height="14" rx="3"/><path d="M5 9h.3m4 0h.3m4 0h.3m4 0h.3M5 12.4h.3m4 0h.3m4 0h.3m4 0h.3M8 16h8"/>',
  jump: '<path d="M4 12l8-8 8 8M12 5v13M4 21h16"/>',
  run: '<circle cx="16" cy="4.4" r="2"/><path d="m5 10 4-3 5 2-4 6 5 1 2 6M14 9l3 4h4M10 15l-3 5H2"/>',
  hand: '<path d="M8 12V4a1.5 1.5 0 013 0v7-8a1.5 1.5 0 013 0v8-6a1.5 1.5 0 013 0v7-4a1.5 1.5 0 013 0v7a7 7 0 01-7 7H9l-7-9q0-3 3-2l3 3z"/>',
  camera: '<path d="M3 6h5l2-3h4l2 3h5v14H3z"/><circle cx="12" cy="13" r="4"/>',
  question:
    '<title>？</title><path d="M7 7.6c0-6.3 10-6.4 10-.2 0 4.2-5 3.5-5 7" stroke-width="3.1"/><circle cx="12" cy="19" r="1.85" stroke="none" fill="currentColor"/>',
}
export const icon = (key: string) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round">${icons[key]}</svg>`
const circle = (id: string, label: string) =>
  `<button class="round" id="${id}" title="${label}" aria-label="${label}">${icon(id)}</button>`
export function landscapeButton(label = false) {
  return `<button class="orient ${label ? 'glass' : 'round'}" data-orient>
    ${icon('orient')}<span>横屏</span><span>竖屏</span></button>`
}
export const $ = (id: string) => document.getElementById(id)!
export const prefs = {
  quality: matchMedia('(pointer:coarse)').matches ? 1 : 2,
  volume: 60,
  muted: false,
  tested: false,
  wind: true,
  clouds: true,
  ripple: true,
  petals: true,
  birds: true,
  stats: false,
  multiplayer: true,
}
try {
  Object.assign(prefs, JSON.parse(localStorage.getItem('summer-v1') || '{}'))
} catch {}
export function save() {
  try {
    localStorage.setItem('summer-v1', JSON.stringify(prefs))
  } catch {}
}
export const qualities = ['低', '中', '高']
export function mount() {
  $('ui').innerHTML = `
    <div id="intro" class="choosing">
      <div class="brand">
        <svg viewBox="0 0 50 50" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.5">
        <circle cx="25" cy="25" r="23"/><path d="M8 23q12 1 17-4 5 5 17 4l-6 5H14zM16 29v9m6-9v9m6-9v9m6-9v9M13 38h24M17 17q8-9 16 0"/><circle cx="25" cy="11" r="2.8" stroke="none" fill="#ffe18b"/></svg>
        <span>Anime Campus</span><button hidden class="glass" id="changeEdition">切换版本</button>
      </div>
      <section id="title">
        <div class="kicker">${icon('pin')} 广东 · 中山纪念中学</div>
        <h1>纪中之夏<svg class="plane" viewBox="0 0 260 117" fill="none">
        <path d="M2 111c63-11 103-8 104-36 1-28-46 1-12 12 31 9 75-11 98-39" stroke="#fff3c5" stroke-width="2.3" stroke-dasharray="6 8" stroke-linecap="round"/>
        <path d="M172 25 256 4l-40 67-14-25z" fill="#ffdb66"/><path d="m172 25 84-21-58 35z" fill="#fff2ae"/><path d="m198 39 58-35-54 42-5 15z" fill="#fff"/><path d="m197 61 5-15 5 8z" fill="#ef9e3a"/>
        </svg></h1>
        <svg class="swoosh" viewBox="0 0 480 36" preserveAspectRatio="none"><path d="M2 30Q182 -2 429 9Q230 -8 112 10Q289 -6 478 15Q302 2 115 26L20 34l24-6Z" fill="#ffda63"/></svg>
        <div id="editionPicker"></div>
        <div hidden id="homeActions" class="actions"><button class="sun" id="play" disabled>${icon('play')}<span id="startText">准备中</span></button><button class="glass" id="exploreMap">${icon('map')}校园地图</button><button class="glass" id="memories">${icon('album')}14 班-忆往昔</button></div>
      </section>
      <button hidden class="guide" id="help">${icon('key')} 操作说明</button>
    </div>
    <div class="toolbar" id="homeTools"><button hidden class="glass" id="account">角色设置</button>${circle('audio', '声音')}${landscapeButton(true)}${circle('full', '全屏')}<button hidden class="round" id="settings" aria-label="游戏设置" title="游戏设置">${icon('settings')}</button></div>
    <div id="air" hidden>
      <button id="airMap" class="glass">${icon('map')}校园地图</button>
      <div id="airCaption"><div id="airIndex"></div><strong id="airTitle"></strong></div>
      <div id="airControls">
        <button id="airPrev" class="round" aria-label="上一处"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" stroke="currentColor" stroke-width="2.6" fill="none"/></svg></button>
        <button id="land" class="sun">${icon('pin')}在此漫游</button>
        <button id="airNext" class="round" aria-label="下一处"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" stroke="currentColor" stroke-width="2.6" fill="none"/></svg></button>
      </div>
    </div>
    <div id="memoryWorld" hidden></div>
    <div id="hud" hidden>
      <div id="playerCorner">
        <button id="playerCard" class="glass" data-avatar title="更换头像（仅保存在本机）">
          <span class="portrait" aria-hidden="true">${icon('question')}<img id="playerPortrait" hidden alt=""></span>
          <span id="playerId"></span>
        </button>
        <div class="glass" id="where">${icon('pin')}<span id="place"></span></div>
        <button hidden id="classAlbum" class="glass">${icon('album')}14 班-忆往昔 <kbd>R</kbd></button>
      </div>
      <div id="selfName" hidden></div>
      <div class="toolbar"><button class="round" id="playAudio" aria-label="声音"></button>${landscapeButton()}<button class="round" id="camera" aria-label="切换视角 F" title="按 F 切换第一人称和第三人称">${icon('camera')}<small><kbd>F</kbd><span id="viewHint">切至第三人称</span></small></button>${circle('map', '校园地图 M')}${circle('pause', '暂停 Esc')}</div>
      <i id="cross"></i>
      <div id="keys" class="glass"><kbd>WASD</kbd> 行走 <kbd>Shift</kbd> 奔跑 <kbd>空格</kbd> 跳跃 <kbd>E</kbd> 互动 <kbd>M</kbd> 地图</div>
      <div id="touch"><div id="pad"><b></b></div>${circle('run', '奔跑')}${circle('jump', '跳跃')}${circle('hand', '互动')}</div>
      <button id="action" class="glass" hidden></button>
    </div>
    <input hidden type="file" id="avatarFile" accept="image/png,image/jpeg,image/webp">
    <div id="presenceStatus" class="glass" hidden>
      <span id="presenceCount"></span>
      <span id="nearestPlayer" title="最近玩家的方向和距离" hidden>
        <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M10 1 18 18 10 14 2 18Z"/></svg>
        <span></span>
      </span>
    </div>
    <div id="overlay" hidden><div role="dialog" aria-modal="true" id="panel"></div></div>
    <button id="retrySound" class="glass" hidden>${icon('audio')}<span>轻触开启声音</span></button>
    <output id="msg" hidden></output><pre id="stats" hidden></pre>`
  $('audio').innerHTML = icon(prefs.muted ? 'mute' : 'audio')
}
export function dialog(type: string, x: number, z: number, yaw: number, active: boolean) {
  const panel = $('panel')
  panel.className = type
  const title = (
    {
      pause: '漫游暂停',
      album: '14 班-忆往昔',
      classChoice: '高二（14）班',
      map: '校园地图',
      rooms: '室内与甲板',
      help: '操作说明',
      settings: '游戏设置',
    } as Record<string, string>
  )[type]
  let html = `<header><h2>${title}</h2>${type === 'map' ? '<button id="fly">' + icon('camera') + '空中导览</button>' : ''}${circle('close', '关闭')}</header>`
  if (type === 'classChoice') {
    panel.className = 'album classChoice'
    html += album(true)
  }
  if (type === 'album') html += album()
  if (type === 'pause')
    html += `<div class="stack"><button class="sun" id="continue">${icon('play')}继续探索</button><button id="atlas">校园地图</button><button id="pauseAlbum">${icon('album')}14 班-忆往昔</button><button id="reset">回到出生点</button>
      <div class="avatarActions"><button id="changeAvatar" data-avatar title="仅保存在本机">更换头像</button><button id="clearAvatar" aria-label="恢复默认头像" title="恢复默认头像">重置</button></div>
      <button id="options">游戏设置</button><button id="manual">操作说明</button><button id="home">返回标题</button></div>`
  if (type === 'rooms')
    html += `<div class="visitGrid">${visits.map((s, i) => `<button data-room="${i}"><img alt="" src="${asset('views/' + s.id + '.webp')}"/><span>${s.name}<small>${s.label}</small></span></button>`).join('')}</div><button id="backMap">${icon('map')} 返回校园地图</button>`
  if (type === 'map')
    html += `<button id="rooms">${icon('pin')}室内与甲板 <span>${visits.length} 处可到达</span> ›</button><div class="atlas"><div>${drawMap(x, z, yaw)}</div><div class="dest">${campus.places.map((p, i) => `<button data-place="${i}"><b>${i + 1}</b>${p.name}</button>`).join('')}</div></div><small>点选地点即可传送 · 红圈为当前位置 · 校园布局为示意</small>`
  if (type === 'help')
    html += `<p>穿过旧校门往左走可到皓东堂，教室正门右侧有楼梯。也可以在地图上选第 5 站「兰溪湖 · 状元桥」，走近黑白水鸟，按 E 或点「投喂水鸟」。</p>
   <div class="bindings">${[
     ['行走', 'W A S D'],
     ['看向四周', '鼠标或拖动'],
     ['奔跑', 'Shift'],
     ['跳跃', '空格'],
     ['开关门、使用物品、投篮', 'E'],
     ['视角切换', 'F'],
     ['校园地图', 'M'],
     ['暂停', 'Esc'],
     ['14 班-忆往昔', 'R'],
     ['回忆同场位置图', 'N'],
     ['性能面板', 'P'],
   ]
     .map(([a, b]) => `<div>${a}<kbd>${b}</kbd></div>`)
     .join('')}</div>
   <p>在宿舍靠近物品，点击白点或对准后按 E。到篮球场捡球，面向篮筐，提示已瞄准时再次互动即可投篮。校服可在标题页的账号面板切换。</p>
   <p>第一人称时点左上角的头像，或按 Esc 在暂停菜单选择「更换头像」。图片会自动居中裁剪，只保存在当前浏览器，不会上传。</p>
   <p>手机用左侧摇杆行走，右侧滑动转向，轻触跑步键切换奔跑。手机默认横屏。点右上角的手机图标切换横屏或竖屏，游戏会记住你的选择。</p>`
  if (type === 'settings') {
    const toggles = {
      wind: '草木摇曳',
      clouds: '流云',
      ripple: '水波',
      petals: '飘叶',
      birds: '飞鸟',
      stats: '性能面板',
    }
    html += `<div class="field">画质<div class="select">${qualities.map((q, i) => `<button data-q="${i}" aria-pressed="${prefs.quality === i}">${q}</button>`).join('')}</div></div>
    <label class="field">音量<input id="volume" type="range" min="0" max="100" value="${prefs.muted ? 0 : prefs.volume}"></label>
    <div class="toggles">${Object.entries(toggles)
      .map(
        ([id, label]) =>
          `<label>${label}<input type="checkbox" data-option="${id}" ${prefs[id as keyof typeof prefs] ? 'checked' : ''}></label>`
      )
      .join('')}</div>
    ${betaToken ? `<label class="field" id="multiplayerField"><span>多人同屏<small>共享位置、校服和账号 ID，游客使用临时编号</small></span><input data-option="multiplayer" type="checkbox" ${prefs.multiplayer ? 'checked' : ''}></label>` : ''}
    ${landscapeButton(true)}<button class="fill" id="screen">${icon('full')}切换全屏</button>
    <a id="studioLink" href="./teacher.html" target="_blank" rel="noopener">教师建模工作室 ↗</a>`
  }
  panel.innerHTML = html
  $('overlay').hidden = false
  $('close').focus({ preventScroll: true })
  if (!active) $('homeTools').hidden = true
}
