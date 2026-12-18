import Cookies from 'js-cookie'

const TokenKey = 'Admin-Token'

function cookieOptions() {
  const isHttps = typeof window !== 'undefined' && window.location.protocol === 'https:'
  return {
    sameSite: 'Lax',
    secure: isHttps,
  }
}

export function getToken() {
  return Cookies.get(TokenKey)
}

export function setToken(token) {
  return Cookies.set(TokenKey, token, cookieOptions())
}

export function removeToken() {
  Cookies.remove(TokenKey, cookieOptions())
  return Cookies.remove(TokenKey)
}
