import type * as T from 'three'
import { dormControls } from './dormControls'
import type { Door } from '../world/buildings'
import type { activities } from './campus'
import { $, icon, prefs, landscapeButton } from '../ui/view'
import { soundtrack } from './soundtrack'
import { meetingCue } from './meetingCue'
import meeting from '../../data/meeting.json'
import { entries } from './album'
import './player.css'
import type { sounds } from '../systems/audio'
import type { controls } from '../controls/input'
import type { Player } from '../player/physics'
import { StepFollower } from '../player/camera'
import type { online } from '../online/panel'
import dorm from '../../data/dorm.json'
import { classSite, dormSite, squareSite, inClass, inSquare, inDormRoom, type Lesson } from './campus'
type Input = ReturnType<typeof controls>

// An invitation from the album moves the campus player. Crossing the classroom
// threshold in person keeps the visitor's own position and direction instead.
export function memories(
  back: () => void,
  map: () => void,
  notify: (text: string) => void,
  input: Input,
  player: Player,
  camera: T.PerspectiveCamera,
  audio: ReturnType<typeof sounds>,
  network: ReturnType<typeof online>,
  events: ReturnType<typeof activities>,
  dormDoor: Door,
  lesson: (type: Lesson | 'dorm') => void,
  refresh: () => Promise<unknown>
) {
  const box = $('memoryWorld')
  let objects: ReturnType<typeof dormControls> | undefined
  // Classroom dialogue should stay intelligible on a phone speaker.
  const meetingAmbience = 0.035
  const sound = soundtrack(audio.dialogue)
  let cue: ReturnType<typeof meetingCue> | undefined
  const track = () => cue?.speech ?? sound
  const motion = { x: 0, z: 0 }
  const elevation = new StepFollower()
  let index = 0,
    epoch = 0,
    ready = false,
    lowPose = false,
    eye = 1.61
  let original: { yaw: number; pitch: number; run: boolean; x: number; y: number; z: number } | undefined
  const inDorm = () => entries[index].id === 'dorm'
  const site = () => (inDorm() ? dormSite : index === 2 ? squareSite : classSite)
  const song = () => entries[index].id === 'song'
  function soundButtons() {
    const control = $('singVolume')
    control.hidden = false
    audio.mix(cue ? meetingAmbience : sound.loaded ? 0.08 : index === 2 ? 1 : 0.55)
    $('pickSong').hidden = !song()
    $('pickSong').textContent = sound.loaded ? '换原声' : '选取原声'
    control.innerHTML = icon(prefs.muted ? 'mute' : 'audio')
    control.setAttribute(
      'aria-label',
      prefs.muted ? (cue ? '开启班会语音' : sound.loaded ? '开启原声' : '开启声音') : '静音'
    )
  }
  function mute() {
    audio.toggle()
    track().mute()
    network.sync()
    soundButtons()
  }
  function crouch(on: boolean) {
    lowPose = on
    const button = $('crouch')
    button.setAttribute('aria-pressed', String(on))
    button.setAttribute('aria-label', on ? '站起' : '蹲下')
    button.title = (on ? '站起' : '蹲下') + ' C'
  }
  function reset() {
    const a = site()
    const { x, z, yaw, pitch } = meeting.spawn
    const spawn = inDorm()
      ? [dorm.spawn.x, dorm.spawn.z, dorm.spawn.yaw, dorm.spawn.pitch]
      : cue
        ? [x, z, yaw, pitch]
        : index === 2
          ? [-6.7, 6.66, -1, -0.028]
          : index === 1
            ? [0, 3.79, 0, -0.216]
            : [0, 3.09, 2.17, -0.073]
    const pos = a.world(spawn[0], spawn[1])
    player.teleport(pos.x, pos.z, pos.y)
    input.clear()
    input.look(a.angle + spawn[2], spawn[3])
    eye = 1.61
    crouch(false)
  }
  function close(restore = true) {
    ++epoch
    ready = false
    cue?.speech.cancel()
    cue = undefined
    sound.cancel()
    objects = undefined
    if (inDorm()) network.stop()
    player.radius = 0.28
    lesson('quiet')
    if (original) {
      if (restore) {
        input.clear()
        player.teleport(original.x, original.z, original.y)
        input.look(original.yaw, original.pitch)
      }
      input.setRun(original.run)
    }
    original = undefined
    box.hidden = true
    box.replaceChildren()
  }
  function key(code: string) {
    if (['Escape', 'KeyR'].includes(code)) return back()
    if (!ready) return
    if (code === 'KeyE') objects?.activate()
    if (code === 'KeyC') crouch(!lowPose)
    if (code === 'KeyV') mute()
    if (code === 'Home') reset()
  }
  function visibility() {
    input.clear()
    if (!ready) return
    if (inDorm()) network.visibility(document.hidden || box.hidden)
    if (document.hidden || box.hidden) track().pause()
    else track().resume()
  }
  async function open(i: number, walked: boolean) {
    const current = ++epoch
    index = i
    original = {
      yaw: input.yaw,
      pitch: input.pitch,
      run: input.running,
      x: player.x,
      y: player.y,
      z: player.z,
    }
    input.setRun(false)
    player.radius = 0.2
    const { id, title } = entries[i]
    box.hidden = false
    audio.mix(id === 'meeting' ? meetingAmbience : id === 'square' ? 1 : 0.4)
    box.innerHTML = `
      <button id="toAlbum" class="glass" aria-label="返回 14 班-忆往昔" title="返回相册 R">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 5l-7 7 7 7"/></svg>
        ${icon('album')} <span>${title}</span>
      </button>
      <div id="walkLoading">正在进入${title}…</div>
      <div id="walkTools" hidden>
        <button class="round" id="singVolume" title="声音 V" hidden></button>
        ${landscapeButton()}
        <button class="glass" id="pickSong" hidden>选取原声</button><input hidden type="file" id="loadSong" accept="audio/*,video/mp4">
        <button class="round" id="memoryMap" aria-label="校园地图" title="校园地图 M">${icon('map')}</button>
        <button class="round" id="crouch">
         <svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" fill="none"><circle cx="14" cy="4.5" r="2"/><path d="m10 8 4.5 4 5-.5M10 8l-4 6 8 1.5 1.5 5M6.5 14l2 3-5.5 3"/></svg>
        </button>
        <button class="round" id="respawnMemory" aria-label="回到入口" title="回到入口 Home">
         <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M4 4v6h6M4.5 10a8 8 0 1 1 .9 6"/></svg>
        </button>
      </div>
      <div id="walkHint" class="glass" hidden><kbd>WASD</kbd> 走动 <kbd>点击画面</kbd> 鼠标环顾 <kbd>C</kbd> 蹲下 <kbd>R</kbd> 相册</div>`
    if (id === 'dorm') {
      box.insertAdjacentHTML(
        'beforeend',
        '<button class="glass" id="stereoHint" disabled>走近窗边的音响</button>'
      )
    }
    $('toAlbum').onclick = back
    if (id === 'meeting') {
      cue = meetingCue(box, camera, audio.dialogue(), mute)
      $('singVolume').title = '班会语音 V'
    }
    lesson(id === 'square' ? 'quiet' : id)
    // Opening the switcher while standing among regular desks can otherwise
    // put the player inside the buffet. Both entrances share a clear threshold.
    const atDoor = walked && (inDorm() || classSite.local(player).x < -4)
    if (!atDoor) reset()
    else {
      eye = 1.61
      crouch(false)
    }
    try {
      const initTrack = cue
        ? cue.speech.init()
        : sound.init(song()).catch(() => {
            if (current === epoch && song()) notify('合唱原声暂不可用，可以选取本机音频')
          })
      await Promise.all([initTrack, refresh()])
      if (current !== epoch) return
      ready = true
    } catch (e) {
      if (current === epoch) {
        back()
        notify('进入活动失败，请重试。' + String(e))
      }
      return
    }
    if (inDorm()) objects = dormControls(box, camera, player, events, dormDoor, network.library, notify)
    $('walkTools').hidden = false
    $('walkHint').hidden = !!cue || inDorm()
    $('walkLoading').hidden = true
    $('respawnMemory').onclick = reset
    $('memoryMap').onclick = map
    $('crouch').onclick = () => crouch(!lowPose)
    $('singVolume').onclick = mute
    if (cue?.speech.unsupported && !prefs.muted) notify('此浏览器不支持朗读，班会将显示字幕')
    const file = $('loadSong') as HTMLInputElement
    $('pickSong').onclick = () => file.click()
    file.onchange = async () => {
      const f = file.files?.[0]
      if (!f) return
      file.value = ''
      file.disabled = true
      try {
        await sound.init(true, f)
      } catch {
        if (epoch === current) notify('无法读取，请选取本地 16 MB、两分钟以内的唱歌录像或音频。')
      } finally {
        file.disabled = false
      }
      if (current === epoch) {
        if (!document.hidden && !box.hidden) sound.resume()
        soundButtons()
      }
    }
    visibility()
    soundButtons()
  }
  function move(dt: number) {
    if (!ready || network.open) return
    const outdoors = index === 2
    input.turn(dt)
    input.motion(motion, lowPose ? 1.05 : outdoors ? 3.25 : 1.86, lowPose ? 1.42 : outdoors ? 6 : 3.45)
    const jump = input.jump
    if (jump && lowPose) crouch(false)
    player.step(dt, motion.x, motion.z, jump, input.yaw)
    if (player.grounded) audio.walk(dt, Math.hypot(player.vx, player.vz))
    eye += ((lowPose ? 1.075 : 1.61) - eye) * (1 - Math.exp(-dt * 13))
    camera.position.set(player.x, elevation.update(player, dt) + eye, player.z)
    camera.rotation.set(input.pitch, input.yaw, 0, 'YXZ')
    objects?.update()
    cue?.tick()
  }
  return {
    open,
    close,
    key,
    visibility,
    move,
    overlay(on: boolean) {
      box.hidden = on
      visibility()
    },
    get room() {
      return ready ? entries[index].id : undefined
    },
    get crouched() {
      return lowPose
    },
    get finished() {
      return (
        ready &&
        !(inDorm() ? inDormRoom(player, 0.28) : index === 2 ? inSquare(player, 0.2) : inClass(player, 0.26))
      )
    },
    get t() {
      return track().t
    },
    get level() {
      return cue?.speech.amplitude ?? sound.level(sound.t)
    },
    stats() {
      const a = site(),
        pos = a.local(player)
      return {
        entry: entries[index].id,
        interactions: objects?.stats(),
        ready,
        time: track().t,
        quote: cue?.speech.stats(),
        level: cue?.speech.amplitude ?? sound.level(sound.t),
        audio: track().loaded,
        duration: track().duration,
        playing: track().playing,
        ...pos,
        grounded: player.grounded,
        eye: player.y + eye - a.y,
        crouched: lowPose,
        yaw: input.yaw - a.angle,
        pitch: input.pitch,
      }
    },
  }
}
