export type Theme = 'scrap' | 'press' | 'film' | 'post' | 'mood' | 'quiet' | 'field' | 'atlas' | 'ticket' | 'comic' | 'dream' | 'weekly'
export type Mood = 'sun' | 'calm' | 'love' | 'wow' | 'rain' | 'tired'
export type TimeSource = 'exif' | 'media' | 'name' | 'modified' | 'manual' | 'demo' | 'unknown'
export type PageKind = 'cover' | 'day' | 'notes'

/** All dates are civil capture dates. Never parse a bare YYYY-MM-DD as a UTC instant for display. */
export interface Photo {
  id: string
  name: string
  date: string
  clock: string
  source: TimeSource
  width: number
  height: number
  hash: string
  digest?: string
  quality: number
  exposure: number
  selected: boolean
  pinned: boolean
  caption: string
  mood: Mood | ''
  x: number
  y: number
  zoom: number
  fit: 'cover' | 'contain'
  demo?: string
  thumb: string
}
export interface Sticker {
  id: string
  kind: string
  x: number
  y: number
  scale: number
  rotate: number
  text?: string
  imageId?: string
  preset?: boolean
}
export type Cutout={id:string;thumb:string}
export interface Book {
  cuts?: Cutout[]
  stickers?: Record<string,Sticker[]>
  id: string
  title: string
  place: string
  from: string
  to: string
  cover: boolean
  coverId: string
  theme: Theme
  photos: Photo[]
  headings: Record<string,string>
  pageThemes: Record<string,Theme>
  updated: number
  demo?: boolean
  density: 1|2|3
}
export interface Sheet {
  kind: PageKind
  key: string
  theme: Theme
  photos: Photo[]
  number: number
  total: number
  day: number
  date: string
  part: number
  heading: string
  noteText?: string
}
export interface Template {
  id: Theme
  name: string
  tag: string
  summary: string
  paper: string
  ink: string
  accent: string
  latin: string
}
export type Images = Map<string,HTMLImageElement>
export interface Rect {x:number;y:number;w:number;h:number}
export interface Box extends Rect {angle?:number;id:string}
export interface PrintOptions {
  size:'a5'|'a4'|'two'
  margin:number
  dpi:150|300
  marks:boolean
  range:'all'|'one'
}
