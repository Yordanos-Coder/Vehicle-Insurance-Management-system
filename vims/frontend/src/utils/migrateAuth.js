export function migrateAuthData() {
  try {
    // Example migration: copy legacy `user` or `userInfo` tokens to unified `userInfo`
    const legacyUser = localStorage.getItem('user');
    const legacyUserInfo = localStorage.getItem('userInfo');

    if (!legacyUserInfo && legacyUser) {
      try {
        const parsed = JSON.parse(legacyUser);
        if (parsed && (parsed.token || parsed.access_token)) {
          localStorage.setItem('userInfo', JSON.stringify(parsed));
          console.info('migrateAuthData: migrated legacy `user` -> `userInfo`');
        }
      } catch (e) {
        // ignore parse errors
      }
    }

    // If token stored under `token` key, ensure it's available in `userInfo`
    const token = localStorage.getItem('token');
    if (token && !localStorage.getItem('userInfo')) {
      const small = { token };
      localStorage.setItem('userInfo', JSON.stringify(small));
      console.info('migrateAuthData: created userInfo from token');
    }
  } catch (e) {
    console.warn('migrateAuthData failed', e);
  }
}

export default migrateAuthData;
