const localDomain = '@arcade-profile.invalid'

export function localProfileAddress(value: string) {
  const alias = value.trim().toLowerCase()
  return /^[a-z0-9][a-z0-9_-]{1,22}[a-z0-9]$/.test(alias) ? alias + localDomain : null
}

export function localProfileAlias(address: string) {
  if (!address.endsWith(localDomain)) return null
  const alias = address.slice(0, -localDomain.length)
  return localProfileAddress(alias) === address ? alias : null
}
