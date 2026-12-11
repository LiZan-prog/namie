/** Fixed label used for custom condition and medication choices. @constant {string} */
export const OTHER = 'Other (specify)';


/** Chronic conditions that have dedicated medication catalog sections. @constant {string[]} */
export const CONDITIONS = [
  'Asthma',
  'Hypertension',
  'Heart Failure',
  'Diabetes Type 1',
  'Diabetes Type 2',
  'Epilepsy',
];

/** Supported dosage forms. @constant {string[]} */
export const FORMS = ['Tablet', 'Capsule', 'Syringe', 'Injectable Pen', 'Inhaler', 'Syrup'];
/** Supported sex choices. @constant {string[]} */
export const SEX = ['Female', 'Male'];
/** Common short-term treatment reasons. @constant {string[]} */
export const SHORT_TERM_REASONS = ['Malaria', 'Cough', 'UTI', 'STI', 'Fever / pain', 'Diarrhoea', 'Skin infection'];
/** Dashboard refill-status filter choices. @constant {string[]} */
export const STATUSES = ['All statuses', 'Overdue', 'Substituted', 'Due within 7 days', 'On track'];
/** Default refill interval in days. @constant {number} */
export const DEFAULT_REFILL_DAYS = 30;
          