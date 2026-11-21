export async function restoreAuthSession(getCurrentUser, setUser, finishLoading) {
  try {
    const response = await getCurrentUser()
    setUser(response.data.user)
  } catch {
    setUser(null)
  } finally {
    finishLoading()
  }
}

export async function logoutAuthSession(requestLogout, clearAuthState) {
  try {
    await requestLogout()
  } finally {
    clearAuthState()
  }
}