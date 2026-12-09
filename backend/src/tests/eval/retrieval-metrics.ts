export interface Judged {
  answerable: boolean
  foundEvidence: boolean
  refused: boolean
}

const share = (hits: number, total: number): number => (total === 0 ? 1 : hits / total)

export const recall = (results: Judged[]): number => {
  const answerable = results.filter((result) => result.answerable)
  return share(answerable.filter((result) => result.foundEvidence).length, answerable.length)
}

export const refusalAccuracy = (results: Judged[]): number => {
  const unanswerable = results.filter((result) => !result.answerable)
  return share(unanswerable.filter((result) => result.refused).length, unanswerable.length)
}

export const falseRefusalRate = (results: Judged[]): number => {
  const answerable = results.filter((result) => result.answerable)
  return share(answerable.filter((result) => result.refused).length, answerable.length)
}
