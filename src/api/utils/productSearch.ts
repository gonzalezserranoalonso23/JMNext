import { accentInsensitiveRegex } from './pagination'

const WORD = /[a-z0-9]+/g
const FILLER = new Set([
  'de',
  'del',
  'la',
  'el',
  'los',
  'las',
  'y',
  'a',
  'en',
  'con',
  'un',
  'una',
  'por',
  'para',
  'al',
  'lo'
])

export const foldText = (value: unknown): string =>
  String(value ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')

// "coca de 600" keeps coca and 600. Filler words are not required in the name.
export const searchTokens = (query: unknown): string[] => {
  const tokens: string[] = foldText(query).match(WORD) ?? []
  return tokens.filter((token) => token.length > 1 && !FILLER.has(token))
}

// Every token must appear, in any order, in one of the fields.
export const productTokenMatch = (
  tokens: string[],
  fields: string[] = ['productName', 'productDescription']
) => ({
  $and: tokens.map((token) => ({
    $or: fields.map((field) => ({
      [field]: { $regex: accentInsensitiveRegex(token), $options: 'i' }
    }))
  }))
})
