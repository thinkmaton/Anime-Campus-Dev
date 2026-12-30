import { asset } from '../engine/assets'

export const entries = [
  { id: 'song', title: '教室学唱歌', caption: '讲台前的歌声', symbol: '♫' },
  { id: 'meal', title: '班级聚餐', caption: '把课桌拼成长桌', symbol: '✦' },
  { id: 'square', title: '哲生广场', caption: '跟着老师做热身', symbol: '☀' },
  { id: 'meeting', title: '蔡老师开班会', caption: '阳光自信，全力以赴', symbol: '✎' },
  { id: 'dorm', title: '宿舍听歌', caption: '窗边的旧音响', symbol: '♬' },
] as const
export function album(inRoom = false) {
  return `<div id="prints">${entries
    .map(({ id, title, caption, symbol }, i) =>
      inRoom && (id === 'square' || id === 'dorm')
        ? ''
        : `<button data-scene="${i}"><div class="photo"><img src="${asset('views/class14-' + id + '.webp')}" alt=""><span>0${i + 1}</span></div>
    <div class="caption"><div><b>${title}</b><small>${caption}</small></div><em>${symbol}</em></div></button>`
    )
    .join('')}</div>
    <footer>${inRoom ? '选择一段回忆，或关闭面板自由参观' : '走进回忆，自由探索'} · <span class="desktopHint">WASD 行走，鼠标环顾</span><span class="touchHint">左侧移动，右侧转向</span></footer>`
}
