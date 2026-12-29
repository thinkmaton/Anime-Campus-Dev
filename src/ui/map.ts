import ship from '../../data/ship.json'
import buildings from '../../data/buildings.json'
import campus from '../../data/campus_layout.json'
import roads from '../../data/roads.json'
import props from '../../data/props.json'
import { plazaFootprint, classSite } from '../memories/campus'
import { terrace } from '../world/elevation'

export function drawMap(x: number, z: number, yaw: number) {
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
    ${buildings.map(mass).join('')}
    ${rect({ x: classSite.x, z: classSite.z, w: 10.8, d: 9.56 }, '#b04d41', 1)}
    ${rect(props.track, '#e4826a', 47)}
    ${rect({ ...props.track, w: 69, d: 146 }, '#8cc78d', 34)}
    ${props.courts.map((p) => rect({ ...p, w: 19, d: 32 }, '#55b6b4')).join('')}
    <text x="56" y="-217" text-anchor="middle" fill="#315b6c" font-size="17">北</text>
    <path d="M56 -256l-8 18 8-4 8 4z" fill="#315b6c"/>
    ${campus.places.map((p, i) => `<g data-place="${i}" class="spot" transform="translate(${p.x} ${p.id === 'canteen' ? -202 : p.id === 'class14' ? classSite.z : p.z})"><title>${p.name}</title><circle r="14" fill="#226988" stroke="white" stroke-width="2"/><text y="5" text-anchor="middle" fill="white" font-size="15" font-weight="700">${i + 1}</text></g>`).join('')}
    <g transform="translate(${x} ${z}) rotate(${(-yaw * 180) / Math.PI})" pointer-events="none">
      <circle r="19" fill="none" stroke="#ef625a" stroke-width="3"/><path d="M0 -31l-6 10H6z" fill="#ef625a"/>
    </g></svg>`
}
