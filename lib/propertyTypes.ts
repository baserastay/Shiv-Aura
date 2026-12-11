import type { StayTypes, StayKindSettings } from './types'

// Property types the admin can choose (shown as a tag on the property page)
export const PROPERTY_TYPES = [
  { value: 'Farmhouse', icon: '🏡' },
  { value: 'Hotel', icon: '🏨' },
  { value: 'Farmstay', icon: '🌾' },
  { value: 'Airbnb Unit', icon: '🏢' },
] as const
export const DEFAULT_PROPERTY_TYPE = 'Hotel'

/** Gallery / admin grouping: "Hotel" type = hotel, everything else = farmhouse */
export type StayKind = 'farm' | 'hotel'
/** Order the two kinds are shown in (hotels first: this is a hotel website) */
export const KIND_ORDER: StayKind[] = ['hotel', 'farm']
export const stayKind = (p: { propertyType?: string }): StayKind => ((p?.propertyType ?? '').trim().toLowerCase() === 'hotel' ? 'hotel' : 'farm')
export const STAY_DEFAULTS: StayTypes = {
  farm: { label: 'Farmhouses', one: 'Farmhouse', icon: '🏡', points: 'Whole villa just for you · Private pool & lawn · Groups, parties, weekends', color: '#1f6b3a', soft: '#e8f3ec', showTag: true },
  hotel: { label: 'Hotels', one: 'Hotel', icon: '🏨', points: 'Choose your room category · Daily housekeeping · Couples, families, work trips', color: '#a16207', soft: '#fbf3e2', showTag: true },
  splitSections: true,
}
/** The two choices admins pick from: stored as "Farmhouse" / "Hotel", shown with the customised icon + name */
export const kindOptions = (st?: Partial<StayTypes> | null) => {
  const S = stayTypesOf(st)
  return [
    { value: 'Hotel', kind: 'hotel' as StayKind, icon: S.hotel.icon, label: S.hotel.one },
    { value: 'Farmhouse', kind: 'farm' as StayKind, icon: S.farm.icon, label: S.farm.one },
  ]
}
/** Label to show for a property's type (customised name) */
export const kindLabel = (p: { propertyType?: string }, st?: Partial<StayTypes> | null) => stayTypesOf(st)[stayKind(p)].one

export const HEX = /^#[0-9a-fA-F]{6}$/
/** Saved admin settings merged over the defaults (empty text / bad colours fall back) */
export function stayTypesOf(st?: Partial<StayTypes> | null, raw = false): StayTypes {
  const one = (k: StayKind): StayKindSettings => {
    const d = STAY_DEFAULTS[k], v: any = st?.[k] ?? {}
    const t = (x: any, f: string) => (typeof x === 'string' && x.trim() ? x : f)
    return { label: t(v.label, d.label), one: t(v.one, d.one), icon: typeof v.icon === 'string' ? v.icon : d.icon, points: typeof v.points === 'string' ? v.points : d.points,
      color: (raw ? typeof v.color === 'string' : HEX.test(v.color ?? '')) ? v.color : d.color, soft: (raw ? typeof v.soft === 'string' : HEX.test(v.soft ?? '')) ? v.soft : d.soft, showTag: v.showTag !== false }
  }
  // The website no longer sorts properties into Farmhouse / Hotel: no type tag, no separate sections.
  // (`raw` keeps the stored values readable for old data; nothing shows them any more.)
  const off = (k: StayKindSettings): StayKindSettings => ({ ...k, showTag: false })
  return { farm: off(one('farm')), hotel: off(one('hotel')), splitSections: false }
}
