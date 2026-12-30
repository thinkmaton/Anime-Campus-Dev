import ship from '../../data/ship.json'
import buildings from '../../data/buildings.json'
import campus from '../../data/campus_layout.json'
import roads from '../../data/roads.json'
import props from '../../data/props.json'
import { mottoWall } from '../memories/squarePlan'
import { plazaFootprint, classSite, squareSite, dormSite } from '../memories/campus'
import { terrace } from '../world/elevation'

export function drawMap(x: number, z: number, yaw: number) {
  // Keep pins on the roofs when their approaches share a path or junction.
  const markerX = (p: (typeof campus.places)[number]) =>
    p.id === 'climbingWall'
      ? props.climbingWall.x
      : p.id === 'senior1' || p.id === 'comprehensive' || p.id === 'canteen3'
        ? buildings.find((b) => b.id === p.id)!.position[0]
        : p.x
  const marker = (p: (typeof campus.places)[number]) => {
    if (p.id === 'canteen' || p.id === 'canteen3') return buildings.find((b) => b.id === p.id)!.position[2]
    if (p.id === 'dorm') return dormSite.z
    if (p.id === 'class14') return classSite.z
    if (p.id === 'zhesheng-square') return squareSite.z - 1
    return p.z
  }
  const wall = squareSite.world(mottoWall.x, mottoWall.z)
  const rect = (p: { x: number; z: number; w: number; d: number }, color: string, r = 1) =>
    `<rect x="${p.x - p.w / 2}" y="${p.z - p.d / 2}" width="${p.w}" height="${p.d}" rx="${r}" fill="${color}"/>`
  const mass = (b: (typeof buildings)[number]) => {
    const [x, , z] = b.position
    if (b.kind === 'planetarium') return `<circle cx="${x}" cy="${z}" r="${b.length / 2}" fill="#508678"/>`
    const body = rect(
      { x, z, w: b.rotation ? b.width : b.length, d: b.rotation ? b.length : b.width },
      b.open ? '#f0ae60' : '#769f94',
      3
    )
    if (b.west) {
      const offset = b.west.axis
      return (
        body +
        [-offset, offset]
          .map(
            (dz) =>
              rect({ x, z: z + dz, w: b.length - 8, d: 2 * offset - b.west.wingDepth }, '#cee1b4') +
              rect({ x: x + (b.west.facing * b.length) / 4, z: z + dz, w: b.length / 2, d: 4.5 }, '#fff7dd')
          )
          .join('') +
        rect({ x, z, w: 4.88, d: offset * 2 }, '#fff7dd')
      )
    }
    if (b.academy) {
      const { sideWidth, frontDepth, rearDepth, gateway } = b.academy
      const d = b.width - frontDepth - rearDepth
      return (
        body +
        rect({ x, z: z + (rearDepth - frontDepth) * 0.5, w: b.length - 2 * sideWidth, d }, '#e4eec5', 1) +
        rect({ x, z: z + (b.width - frontDepth) * 0.5, w: gateway, d: frontDepth + 1 }, '#fff7dd')
      )
    }
    if (!b.courtyard) return body
    const inset = b.courtyard.wingDepth
    return (
      body +
      rect({ x, z, w: b.length - 2 * inset, d: b.width - 2 * inset }, '#e4dfbd') +
      rect(
        { x: x + b.courtyard.towerX, z: z + b.width / 2 - inset / 2, w: b.courtyard.opening, d: inset + 2 },
        '#fff7dd'
      )
    )
  }
  return `<svg viewBox="-326 -267 418 611" role="img" aria-label="校园分区图">
    <rect x="-326" y="-267" width="418" height="611" rx="22" fill="#bfe2b2"/>
    <rect x="${terrace.minX}" y="${terrace.minZ}" width="${terrace.maxX - terrace.minX}" height="${terrace.maxZ - terrace.minZ}" fill="#a9cea0"/>
    ${campus.lakes.map((p) => rect(p, '#72c7dc', 4)).join('')}
    ${roads.map((p) => rect(p, p.type === 'bridge' ? '#ad714e' : '#fff7dd')).join('')}
    ${props.pools.map((p) => rect(p, '#43b2db', 1)).join('')}
    ${rect(props.gymPlaza, '#fff4d9')}
    ${rect(ship, '#884521', 2)}
    ${rect(plazaFootprint, '#f8e1bb', 3)}
    <g><title>北区宿舍湖畔</title>
      <ellipse cx="-122" cy="-225.8" rx="37" ry="9.3" fill="#72c7dc"/>
      ${rect({ x: -117, z: -243.7, w: 34, d: 9.6 }, '#769f94')}
      ${rect({ x: -170.5, z: -230, w: 9.5, d: 29.4 }, '#769f94')}
      <path d="M-149 -184V-215 M-149 -192H-124" stroke="#fff7dd" stroke-width="4" fill="none"/>
    </g>
    <g><title>书香园 · 香山书房</title>
      ${rect({ x: -258, z: 222, w: 54, d: 40 }, '#92ca90', 5)}
      ${rect({ x: -258, z: 215.5, w: 26, d: 13 }, '#72c7dc')}
      ${rect({ x: -258, z: 230.4, w: 21.7, d: 8.86 }, '#f0ae60')}
      <path d="M-258 202V242 M-285 224H-231" stroke="#fff7dd" stroke-width="3" fill="none"/>
    </g>
    <g><title>逸仙湖水榭</title>${rect({ x: -213, z: -70.5, w: 12, d: 3 }, '#ad714e')}${rect({ x: -209.2, z: -70.5, w: 6, d: 7 }, '#33746d')}</g>
    <g><title>天下为公题石</title>${rect({ x: 15.9, z: -46.5, w: 6, d: 3 }, '#b9894c')}</g>
    <g><title>纪中人题石</title>${rect({ x: 6.4, z: 35.6, w: 5, d: 3 }, '#676760')}</g>
    ${buildings.map(mass).join('')}
    <g><title>小球馆西侧攀岩墙</title>${rect(props.climbingWall, '#da573b')}</g>
    <g><title>天下为公墙</title>${rect({ ...wall, w: mottoWall.width, d: 3.5 }, '#a63c29')}</g>
    ${rect({ x: classSite.x, z: classSite.z, w: 10.8, d: 9.56 }, '#b04d41', 1)}
    ${rect(props.track, '#e4826a', 47)}
    ${rect({ ...props.track, w: 69, d: 146 }, '#8cc78d', 34)}
    ${props.courts.map((p) => rect({ ...p, w: 19, d: 32 }, '#55b6b4')).join('')}
    <text x="56" y="-217" text-anchor="middle" fill="#315b6c" font-size="17">北</text>
    <path d="M56 -256l-8 18 8-4 8 4z" fill="#315b6c"/>
    ${campus.places.map((p, i) => `<g data-place="${i}" class="spot" transform="translate(${markerX(p)} ${marker(p)})"><title>${p.name}</title><circle r="14" fill="#226988" stroke="white" stroke-width="2"/><text y="5" text-anchor="middle" fill="white" font-size="15" font-weight="700">${i + 1}</text></g>`).join('')}
    <g transform="translate(${x} ${z}) rotate(${(-yaw * 180) / Math.PI})" pointer-events="none">
      <circle r="19" fill="none" stroke="#ef625a" stroke-width="3"/><path d="M0 -31l-6 10H6z" fill="#ef625a"/>
    </g></svg>`
}
