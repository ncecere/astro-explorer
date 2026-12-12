// Direct script runs can still use a manually started dev server.
export const devOrigin =
  process.env.ECHOFALL_TEST_ORIGIN || 'http://127.0.0.1:5173'
