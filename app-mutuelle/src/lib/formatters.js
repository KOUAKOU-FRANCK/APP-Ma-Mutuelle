const xofFormatter = new Intl.NumberFormat('fr-FR', {
  maximumFractionDigits: 0,
})

export function formatMoney(amount) {
  return `${xofFormatter.format(amount)} FCFA`
}

export function formatDateRange(dateLabel) {
  return dateLabel
}
