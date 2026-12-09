export const maskEmail = (email = '') => {
  const [name, domain] = email.split('@')
  if (!name || !domain) return email

  if (name.length <= 5) {
    return `${name.slice(0, 1)}${'*'.repeat(Math.max(name.length - 1, 3))}@${domain}`
  }

  const first = name.slice(0, 4)
  const last = name.slice(-1)
  const stars = '*'.repeat(Math.max(name.length - 5, 4))
  return `${first}${stars}${last}@${domain}`
}
