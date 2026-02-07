/**
 * Shared constants for the Choir Meta application.
 * These reflect the domain model of Episcopal liturgical music planning.
 */

export const LITURGICAL_SEASONS = {
  ADVENT: 'advent',
  CHRISTMAS: 'christmas',
  EPIPHANY: 'epiphany',
  LENT: 'lent',
  HOLY_WEEK: 'holy_week',
  EASTER: 'easter',
  PENTECOST: 'pentecost',
};

export const LECTIONARY_YEARS = ['A', 'B', 'C'];

export const LECTIONARY_YEAR_MAP = {
  2024: 'B', 2025: 'C', 2026: 'A', 2027: 'B', 2028: 'C',
};

export const VOICINGS = [
  'SATB', 'SAB', 'SSA', 'SSATB', 'SSAATTBB', 'SATTB',
  'SA', 'SS', '2-part', '2-part mixed', 'Unison', 'Unison with descant',
];

export const SERVICE_SLOTS = {
  PROCESSIONAL: 'processional',
  SEQUENCE: 'sequence',
  OFFERTORY: 'offertory',
  ANTHEM: 'anthem',
  COMMUNION: 'communion',
  RECESSIONAL: 'recessional',
};

export const COPYRIGHT_STATUS = {
  PUBLIC_DOMAIN: 'public_domain',
  ONELICENSE: 'onelicense',
  OTHER_LICENSE: 'other',
  UNKNOWN: 'unknown',
};

export const SCHEDULE_STATUS = {
  PLANNED: 'planned',
  CONFIRMED: 'confirmed',
  REHEARSED: 'rehearsed',
  PERFORMED: 'performed',
};

export const PUBLISHER_ABBREVIATIONS = {
  'APH': 'Augsburg Publishing House',
  'AE': 'Anthems for the Episcopal Church',
  'B&H': 'Boosey & Hawkes',
  'CPH': 'Concordia Publishing House',
  'GIA': 'GIA Publications',
  'OUP': 'Oxford University Press',
  'RSCM': 'Royal School of Church Music',
  'Novello': 'Novello & Co.',
  'Peters': 'C.F. Peters',
  'Gray': 'H.W. Gray',
  'Walton': 'Walton Music',
  'Paraclete': 'Paraclete Press',
  'Flammer': 'Harold Flammer',
  'S&B': 'Stainer & Bell',
  'Cath. Mus.': 'Catholic Music Publishers',
  'Broude Bros.': 'Broude Brothers',
  'A. Broude': 'Alexander Broude',
  'C. Fischer': 'Carl Fischer',
  'R. Dean': 'Roger Dean Publishing',
  'Elkan-Vogel': 'Elkan-Vogel',
  'Assoc. Mus.': 'Associated Music Publishers',
  'M. Foster': 'Mark Foster Music',
  'Chappell': 'Chappell & Co.',
  'Harmonia': 'Harmonia Publishing',
};

export const CONFLICT_WINDOW_DAYS = 28;

export const KNOWN_COLLECTIONS = [
  'The First Morning Star Choir Book',
  'The Second Morning Star Choir Book',
  'The First Crown Choir Book',
  'The Second Crown Choir Book',
  'The Oxford Easy Anthem Book',
  'Anthems for Choirs 1', 'Anthems for Choirs 2',
  'Anthems for Choirs 3', 'Anthems for Choirs 4',
  'Sing Joyfully 1', 'Sing Joyfully 2',
  'Gloria Deo 1', 'Gloria Deo 2',
  'Exultate Deo', 'Jubilate Deo',
  '16th Century Anthem Book',
  'New Choir Anthem Book',
  'The Church Choir Book',
  'A Lamp and a Light',
  'Four Bible Songs',
  'Christus',
];