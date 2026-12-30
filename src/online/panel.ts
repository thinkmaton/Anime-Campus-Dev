import { betaToken } from './access'
import type { WebGLRenderer } from 'three'
import { guestForm, portraits } from './guest'
import { $, icon, prefs } from '../ui/view'
import {
  account,
  list,
  playerGender,
  preview,
  review,
  setPlayerGender,
  signIn,
  signOut,
  submit,
  type Category,
  type Track,
} from './client'
import './panel.css'

function uniformPicker(title: string) {
  const gender = playerGender()
  return `<div id="uniform" role="radiogroup" aria-labelledby="uniformTitle">
    <span id="uniformTitle">${title}</span>
    <label><input type="radio" name="gender" value="male" ${gender === 'male' ? 'checked' : ''}>男生校服</label>
    <label><input type="radio" name="gender" value="female" ${gender === 'female' ? 'checked' : ''}>女生校服</label>
  </div>`
}

export function online(clear: () => void, renderer: WebGLRenderer) {
  const shade = document.createElement('div')
  shade.id = 'online'
  shade.hidden = true
  $('stage').append(shade)
  const music = new Audio()
  const sample = new Audio()
  let category: Category = 'music',
    stereo = false,
    resume = false,
    random = false,
    generation = 0
  let tracks: Track[] = [],
    current: Track | undefined
  let working = false
  let choose: ((entered: boolean) => void) | undefined
  let playRequest = 0
  let suspended = false
  function clearMusic() {
    playRequest++
    music.pause()
    if (music.src.startsWith('blob:')) URL.revokeObjectURL(music.src)
    music.removeAttribute('src')
    music.load()
    current = undefined
    resume = false
  }
  function finishEntry(entered: boolean) {
    const callback = choose
    choose = undefined
    callback?.(entered)
  }
  function stopPreview() {
    sample.pause()
    if (sample.src) URL.revokeObjectURL(sample.src)
    sample.removeAttribute('src')
  }
  function close() {
    if (working) return
    generation++
    stopPreview()
    shade.hidden = true
    shade.replaceChildren()
    $('ui').inert = false
    finishEntry(false)
    clear()
  }
  function panel(title: string, html: string) {
    const token = ++generation
    stopPreview()
    clear()
    if (document.pointerLockElement) document.exitPointerLock()
    $('ui').inert = true
    shade.hidden = false
    shade.innerHTML = `<section role="dialog" aria-modal="true" aria-labelledby="onlineTitle">
      <header><h2 id="onlineTitle">${title}</h2><button id="dismiss" aria-label="关闭">${icon('close')}</button></header>
      <div id="onlineBody">${html}</div><output role="status" id="onlineMessage"></output></section>`
    $('dismiss').onclick = close
    $('dismiss').focus({ preventScroll: true })
    return token
  }
  function message(text: string) {
    if (!shade.hidden) $('onlineMessage').textContent = text
  }
  async function run(task: () => Promise<void>) {
    if (working) return
    working = true
    shade.setAttribute('aria-busy', 'true')
    message('处理中…')
    try {
      await task()
    } catch (error) {
      message(error instanceof Error ? error.message : '操作失败')
    } finally {
      working = false
      shade.removeAttribute('aria-busy')
    }
  }
  function button(parent: HTMLElement, text: string, click: () => void) {
    const el = document.createElement('button')
    el.type = 'button'
    el.textContent = text
    el.onclick = click
    parent.append(el)
    return el
  }
  function bindUniform() {
    const options = $('uniform').querySelectorAll<HTMLInputElement>('input')
    const owner = account
    $('uniform').onchange = (event) => {
      if (owner !== account) {
        profile()
        message('登录状态已更新，请重新选择校服')
        return
      }
      const gender = (event.target as HTMLInputElement).value
      if (gender !== 'male' && gender !== 'female') return
      void run(async () => {
        options.forEach((input) => (input.disabled = true))
        try {
          const saved = await setPlayerGender(gender)
          message(saved ? '' : '此浏览器限制本机存储，校服选择仅在本次游玩生效')
        } finally {
          options.forEach((input) => {
            input.checked = playerGender() === input.value
            input.disabled = false
          })
        }
      })
    }
  }
  function profile() {
    if (!account) return login()
    panel(
      account.admin ? '管理员' : '校友账号',
      `<strong id="identity"></strong>${uniformPicker('个人设置 · 性别')}<div class="choices" id="accountActions"></div>`
    )
    $('identity').textContent = account.display
    bindUniform()
    const actions = $('accountActions')
    if (!stereo) button(actions, '返回校园', close)
    if (account.admin) button(actions, '审核音频', () => moderate())
    if (stereo) button(actions, '返回音响', library)
    button(actions, '退出登录', () =>
      run(async () => {
        await signOut()
        login()
      })
    )
  }
  function login(mode = 'guest') {
    const solo = !betaToken
    if (solo) mode = 'guest'
    const register = mode === 'register'
    panel(
      solo ? '单机版 · 角色设置' : choose ? '内测版 · 选择登录方式' : '校园通行证',
      `<div class="choices" id="modes"></div>
      ${
        mode === 'guest'
          ? guestForm(solo)
          : `<form id="credentials">
      <label>账号 ID<input required name="handle" maxlength="24" autocomplete="username" placeholder="可使用中文"></label>
      <label>密码<input required name="password" type="password" minlength="10" maxlength="128" autocomplete="${register ? 'new' : 'current'}-password" placeholder="至少 10 位"></label>
      ${
        register
          ? `<div class="schoolFields">
        <label>毕业届别<input required name="year" inputmode="numeric" maxlength="4" placeholder="如 08"></label>
        <label>班级<input required name="classroom" inputmode="numeric" maxlength="2" placeholder="如 14"></label>
        <label>姓名<input required name="name" maxlength="32" autocomplete="off"></label></div>
        ${uniformPicker('角色性别')}
        <small>账号、密码哈希和校友资料用于登录与去重。角色性别决定校服，联机时他人可见，之后可修改。投稿时另行确认公开署名。</small>`
          : ''
      }
      <button class="primary" ${betaToken ? '' : 'disabled'}>${register ? '注册并登录' : mode === 'admin' ? '管理员登录' : '校友登录'}</button>
      </form>`
      }`
    )
    $('modes').hidden = solo
    if (!solo)
      for (const [key, label] of [
        ['guest', '游客登录'],
        ['login', '校友登录'],
        ['register', '首次注册'],
        ['admin', '管理员'],
      ]) {
        button($('modes'), label, () => login(key)).setAttribute('aria-pressed', String(mode === key))
      }
    if (mode === 'guest') {
      void portraits(renderer).catch(() => {
        if (document.getElementById('guestChoice')) message('预览暂不可用，仍可选择角色')
      })
      $('guest').onclick = () => {
        const gender = $('uniform').querySelector<HTMLInputElement>('input:checked')!.value
        void setPlayerGender(gender === 'female' ? 'female' : 'male')
        if (!solo) $('account').textContent = gender === 'female' ? '游客 · 女生' : '游客 · 男生'
        finishEntry(true)
        if (stereo) library()
        else close()
      }
      return
    }
    $('credentials').onsubmit = (e) => {
      e.preventDefault()
      const data = new FormData(e.currentTarget as HTMLFormElement)
      void run(async () => {
        await signIn(data, mode)
        finishEntry(true)
        if (stereo) library()
        else profile()
      })
    }
    if (!register) message(mode === 'admin' ? '仅供审核员使用' : '首次来访的校友请先选择「首次注册」。')
  }
  function row(track: Track) {
    const box = document.createElement('div')
    box.className = 'track'
    const info = document.createElement('div')
    const name = document.createElement('b'),
      author = document.createElement('small')
    name.textContent = track.title
    author.textContent = track.author
    info.append(name, author)
    box.append(info)
    $('tracks').append(box)
    return box
  }
  function moderate(pending = true) {
    music.pause()
    const token = panel(
      '音频审核',
      '<div id="reviewTabs" class="choices"></div><div id="tracks">加载中…</div>'
    )
    for (const [i, label] of ['待审核', '已公开'].entries()) {
      button($('reviewTabs'), label, () => moderate(i === 0)).setAttribute(
        'aria-pressed',
        String(pending === (i === 0))
      )
    }
    button($('reviewTabs'), '账号', profile)
    void list(pending)
      .then((items) => {
        if (token !== generation) return
        $('tracks').textContent = items.length ? '' : '暂无音频'
        for (const item of items) {
          const box = row(item)
          const details = document.createElement('small')
          details.textContent =
            (item.category === 'memory' ? '回忆中的声音' : '音乐') +
            (pending ? ' · 授权说明　' + item.rights : '')
          box.append(details)
          button(box, '试听', () =>
            run(async () => {
              stopPreview()
              sample.src = URL.createObjectURL(await preview(item.id))
              sync()
              await sample.play()
              message(prefs.muted ? '游戏已静音，请先关闭面板开启声音' : '试听中')
            })
          )
          button(box, '停止', () => {
            stopPreview()
            message('')
          })
          const decide = (action: string) =>
            run(async () => {
              await review(item.id, action, action === 'approve')
              moderate(pending)
            })
          if (pending) {
            const label = document.createElement('label')
            label.innerHTML = '<input type="checkbox">已核实版权、录音当事人授权和署名同意'
            box.append(label)
            button(box, '通过并公开', () =>
              label.querySelector('input')!.checked ? decide('approve') : message('请先核实授权')
            )
          }
          button(box, pending ? '驳回' : '下架', () => {
            if (confirm('将删除这段音频，确定继续吗？')) void decide(pending ? 'reject' : 'remove')
          })
        }
      })
      .catch((e) => {
        if (token === generation) message(e.message)
      })
  }
  function upload() {
    panel(
      category === 'music' ? '投稿音乐' : '投稿回忆中的声音',
      `
      <form id="contribute">
      <label>标题<input required name="title" maxlength="60"></label>
      <label>音频 · 1 秒至 6 分钟，最多 25 MB<input required name="file" type="file" accept="audio/*"></label>
      <label>授权说明（仅供审核）<input required name="rights" maxlength="300" placeholder="注明作品来源、版权及录音授权依据"></label>
      <label><input required name="consent" type="checkbox">我有权公开这段音频，已获得录音当事人许可，同意审核通过后向所有玩家公开音频及署名 <b id="byline"></b></label>
      <button class="primary">提交审核</button></form><button id="returnRadio">返回音响</button>`
    )
    $('byline').textContent = account!.display
    $('returnRadio').onclick = library
    $('contribute').onsubmit = (e) => {
      e.preventDefault()
      const data = new FormData(e.currentTarget as HTMLFormElement)
      void run(async () => {
        await submit(data, category)
        library()
        message('已提交，审核通过后公开')
      })
    }
  }
  sample.onended = () => message('试听结束')
  function sync() {
    for (const a of [music, sample]) {
      a.muted = prefs.muted
      a.volume = prefs.volume / 100
    }
  }
  function nowPlaying() {
    const label = document.getElementById('playingTitle')
    if (!label) return
    label.textContent = current ? current.title + ' · ' + current.author : '选一段声音，带回宿舍'
    $('pauseTrack').hidden = !current
    $('pauseTrack').textContent = music.paused ? '继续' : '暂停'
  }
  async function play(item: Track, shuffle = false) {
    clearMusic()
    const request = playRequest
    random = shuffle
    nowPlaying()
    message('正在加载音频…')
    try {
      const audio = await preview(item.id)
      if (request !== playRequest || !betaToken || !stereo) return
      current = item
      music.src = URL.createObjectURL(audio)
      sync()
      nowPlaying()
      message(prefs.muted ? '游戏已静音，可关闭面板后开启声音' : '')
      if (suspended || document.hidden) resume = true
      else await music.play()
    } catch {
      if (request === playRequest) message('音频暂时不可用，请刷新曲库')
    }
  }
  function shuffle() {
    const choices = tracks.length > 1 ? tracks.filter((t) => t.id !== current?.id) : tracks
    if (choices.length) play(choices[Math.floor(Math.random() * choices.length)], true)
  }
  music.onplay = music.onpause = nowPlaying
  music.onended = () => {
    if (random) shuffle()
    else nowPlaying()
  }
  function library() {
    if (!betaToken) {
      panel(
        '窗边的旧音响',
        `<div id="soloStereo"><strong>共享曲库仅在内测版开放</strong>
        <p>退出回忆并返回标题页，点「切换版本」进入内测版。游客可以收听，校友登录后还可以投稿。</p>
        <button class="primary" id="backDorm">继续逛宿舍</button></div>`
      )
      $('backDorm').onclick = close
      return
    }
    stereo = true
    const token = panel(
      '窗边的旧音响',
      `<div class="choices" id="categories"></div>
      <div class="deck"><strong id="playingTitle"></strong><button id="pauseTrack"></button><button id="shuffle" disabled>随机播放</button></div>
      <div id="tracks">加载中…</div><div class="choices" id="radioActions"></div>`
    )
    nowPlaying()
    $('pauseTrack').onclick = () => {
      if (music.paused) void music.play().catch(() => message('播放失败'))
      else music.pause()
    }
    $('shuffle').onclick = shuffle
    for (const key of ['music', 'memory'] as const) {
      button($('categories'), key === 'music' ? '音乐' : '回忆中的声音', () => {
        if (category !== key) random = false
        category = key
        library()
      }).setAttribute('aria-pressed', String(category === key))
    }
    const actions = $('radioActions')
    if (account && !account.admin) button(actions, '上传音频', upload)
    button(actions, account ? account.display : '校友登录后投稿', account ? profile : () => login('login'))
    button(actions, '刷新', library)
    void list()
      .then((items) => {
        if (token !== generation) return
        tracks = items.filter((t) => t.category === category)
        $('tracks').textContent = tracks.length ? '' : '还没有通过审核的音频'
        ;($('shuffle') as HTMLButtonElement).disabled = !tracks.length
        for (const item of tracks) button(row(item), '播放', () => play(item))
      })
      .catch((e) => {
        if (token === generation) $('tracks').textContent = e.message
      })
  }
  $('account').onclick = profile
  shade.onclick = (e) => {
    if (e.target === shade) close()
  }
  document.addEventListener(
    'keydown',
    (e) => {
      if (shade.hidden) return
      e.stopImmediatePropagation()
      if (e.code === 'Escape') close()
    },
    true
  )
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) sample.pause()
  })
  return {
    library,
    sync,
    chooseIdentity(callback: (entered: boolean) => void) {
      choose = callback
      login()
    },
    get open() {
      return !shade.hidden
    },
    visibility(hidden: boolean) {
      suspended = hidden
      if (hidden) {
        resume = resume || !music.paused
        music.pause()
      } else if (resume) {
        resume = false
        void music.play().catch(() => {})
      }
    },
    stop() {
      // Expiry may interrupt a submit. The guest must still be able to
      // close the dialog, and its result cannot reopen a stale panel.
      working = false
      shade.removeAttribute('aria-busy')
      stereo = random = resume = false
      tracks = []
      suspended = false
      clearMusic()
      close()
    },
  }
}
