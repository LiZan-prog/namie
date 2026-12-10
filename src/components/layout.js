/**
 * Render the application header and navigation.
 * @param {'dash'|'pts'|'meds'} active - Active navigation section.
 * @returns {string} Header and main-page HTML.
 */
export function renderShell(active) {
  /** Render one navigation link. @param {'dash'|'pts'|'meds'} tab - Tab key. @param {string} href - Hash route. @param {string} label - Link text. @returns {string} */
  const link = (tab, href, label) => `<a href="${href}" class="${active === tab ? 'on' : ''}">${label}</a>`;
    return `<header><h1>Kashiba Mini Hospital</h1>
        <nav>${link('dash', '#/dashboard', 'Dashboard')}${link('pts', '#/patients', 'Patients')}${link('meds', '#/medications', 'Medications')}<button id="logout" type="button">Log out</button></nav>
          </header><main id="view"><div class="loading">Loading…</div></main>`;
          }
          