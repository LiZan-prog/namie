// Small DOM helpers shared by every page.
const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escape text from database or user input before interpolation into HTML.
 * @param {*} s - Text to escape.
 * @returns {string} HTML-safe text.
 */
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ENTITIES[c]);

/** Build escaped HTML option elements for a selected value.
 * @param {Array<*>} list - Option values.
 * @param {*} selected - Currently selected value.
 * @returns {string} Option HTML.
 */
export const opts = (list, selected) =>
  list.map((x) => `<option${x === selected ? ' selected' : ''}>${esc(x)}</option>`).join('');

  /** Query an element below an optional root. @param {string} sel - CSS selector. @param {ParentNode} root - Query root. @returns {Element|null} */
  export const $ = (sel, root = document) => root.querySelector(sel);

  /** Toggle the shared hide CSS class. @param {HTMLElement} el - Target element. @param {boolean} show - Whether visible. @returns {void} */
  export const toggle = (el, show) => el.classList.toggle('hide', !show);

  // Floating message at the bottom of the screen. kind: 'ok' or 'err'.
  /**
   * Show a temporary status or error notification.
   * @param {string} message - Text to display.
   * @param {'ok'|'err'} kind - Notification style.
   * @param {number} ms - Display duration in milliseconds.
   * @returns {void}
   */
  export function notify(message, kind = 'ok', ms = kind === 'err' ? 7000 : 1800) {
    const el = document.createElement('div');
      el.className = 'note' + (kind === 'err' ? ' err' : '');
        el.setAttribute('role', kind === 'err' ? 'alert' : 'status');
          el.textContent = message;
            document.body.appendChild(el);
              setTimeout(() => el.remove(), ms);
              }

              // Report an error to the user and to the browser console (for troubleshooting).
              /**
               * Log an error and show it as an error notification.
               * @param {*} err - Error or value to report.
               * @returns {void}
               */
              export function reportError(err) {
                console.error(err);
                  notify(err && err.message ? err.message : String(err), 'err');
                  }

                  // Run a save action while a button is disabled, and report any error.
                  /**
                   * Disable a submit button while an action runs and report failures.
                   * @param {HTMLButtonElement|null} button - Button to disable.
                   * @param {() => Promise<*>} action - Async action to execute.
                   * @returns {Promise<*>|undefined} Action result, or undefined on failure.
                   */
                  export async function withBusy(button, action) {
                    if (button) button.disabled = true;
                      try {
                          return await action();
                            } catch (err) {
                                reportError(err);
                                    return undefined;
                                      } finally {
                                          if (button) button.disabled = false;
                                            }
                                            }

                                            // Shown when a page fails to load (for example the database is unreachable).
                                            /**
                                             * Replace a page with a load-error panel.
                                             * @param {HTMLElement} view - Page container.
                                             * @param {*} err - Loading error.
                                             * @returns {void}
                                             */
                                            export function showLoadError(view, err) {
                                              console.error(err);
                                                view.innerHTML = `<div class="errbox"><h2>Something went wrong loading this page</h2>
                                                    <p class="sub">Check your internet connection, then refresh the page. If it keeps happening, see the Troubleshooting section of the setup manual.</p>
                                                        <pre>${esc(err && err.message ? err.message : err)}</pre></div>`;
                                                        }
                                                        