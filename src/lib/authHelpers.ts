export function getCookie(name: string): string | null {
  try {
    const nameEQ = name + "=";
    const ca = document.cookie.split(';');
    for (let i = 0; i < ca.length; i++) {
      let c = ca[i];
      while (c.charAt(0) === ' ') c = c.substring(1);
      if (c.indexOf(nameEQ) === 0) return c.substring(nameEQ.length);
    }
  } catch (e) {
    console.warn('Error reading cookie:', e);
  }
  return null;
}

export function decodeJwt(token: string) {
  try {
    const parts = token.split('.')
    if (parts.length < 2) return null
    const base64Url = parts[1]
    let base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/')
    
    // Add padding if missing to make it valid base64 for window.atob
    while (base64.length % 4) {
      base64 += '='
    }
    
    // Support UTF-8 multi-byte decoding
    const rawData = window.atob(base64)
    const outputArray = new Uint8Array(rawData.length)
    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i)
    }
    const decoder = new TextDecoder('utf-8')
    const jsonPayload = decoder.decode(outputArray)
    return JSON.parse(jsonPayload)
  } catch (error) {
    console.error('Failed to decode JWT token:', error)
    return null
  }
}

export function getAuthToken(): string | null {
  try {
    const token = localStorage.getItem('access_token') || 
                  getCookie('access_token') || 
                  getCookie('id_token') || 
                  getCookie('token') ||
                  localStorage.getItem('id_token') ||
                  localStorage.getItem('idToken') ||
                  localStorage.getItem('accessToken');
    if (!token) return null;
    let cleanToken = token.trim();
    try {
      cleanToken = decodeURIComponent(cleanToken).trim();
    } catch (e) {}
    if (cleanToken.toLowerCase().startsWith('bearer ')) {
      cleanToken = cleanToken.substring(7).trim();
    }
    if (cleanToken.startsWith('"') && cleanToken.endsWith('"')) {
      cleanToken = cleanToken.slice(1, -1).trim();
    }
    if (cleanToken.toLowerCase().startsWith('bearer ')) {
      cleanToken = cleanToken.substring(7).trim();
    }
    return cleanToken;
  } catch (e) {
    return null;
  }
}

