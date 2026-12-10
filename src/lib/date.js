/** Convert a Date to a plain YYYY-MM-DD string using UTC components. */
export const iso = (d) => d.toISOString().slice(0, 10);

/** Convert a YYYY-MM-DD string to a UTC day number. @param {string} s - ISO date. @returns {number} */
export const dayNum = (s) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 864e5;

/** Get the current local calendar date as a UTC-backed YYYY-MM-DD string. @returns {string} */
export function today() {
  const n = new Date();
    return iso(new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())));
    }

    /** Add whole days to a YYYY-MM-DD date. @param {string} s - Starting ISO date. @param {number} n - Days to add. @returns {string} */
    export const addDays = (s, n) => iso(new Date((dayNum(s) + n) * 864e5));

    // "2026-10-31" or a full timestamp -> "31 Oct 2026"
    /**
     * Format an ISO date or timestamp for a UK English display.
     * @param {string|null|undefined} s - Date value.
     * @returns {string} Human-readable date or an em dash.
     */
    export function fmt(s) {
      if (!s) return '—';
        return new Date(String(s).slice(0, 10) + 'T00:00:00Z').toLocaleDateString('en-GB', {
            day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
              });
              }

              /** Calculate whole age years from a YYYY-MM-DD birth date. @param {string|null} dob - Birth date. @returns {number|null} */
              export const ageFrom = (dob) => (dob ? Math.floor((dayNum(today()) - dayNum(dob)) / 365.25) : null);
              