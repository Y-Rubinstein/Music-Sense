// The dictionary: Hebrew tags the user sees, and the English musical
// descriptions CLAP actually understands. CLAP knows sound, not context, so
// occasions ("chuppah") must be described by how their music *sounds*.
//
// DRAFT: the descriptions are a starting point to be corrected by people who
// know the field. Several prompts per tag are averaged into one vector.
//
// aliases: extra Hebrew words that select this tag in free-text search.

export const GROUPS = {
  mood: 'תחושה',
  occasion: 'אירוע',
  style: 'סגנון',
};

export const TAGS = [
  // ── mood ──
  {
    id: 'joyful',
    group: 'mood',
    he: 'שמח',
    aliases: ['שמחה', 'שמחים', 'עליז'],
    prompts: ['joyful happy upbeat music', 'cheerful music in a major key'],
  },
  {
    id: 'dance',
    group: 'mood',
    he: 'מקפיץ',
    aliases: ['ריקוד', 'ריקודים', 'קצבי', 'סוחף'],
    prompts: ['fast energetic dance music with a strong beat', 'lively music with a driving rhythm'],
  },
  {
    id: 'moving',
    group: 'mood',
    he: 'מרגש',
    aliases: ['מרגשת', 'נוגע', 'התרגשות'],
    prompts: ['emotional moving music with a heartfelt melody', 'touching sentimental music'],
  },
  {
    id: 'calm',
    group: 'mood',
    he: 'שקט',
    aliases: ['רגוע', 'רוגע', 'שלו', 'נעים'],
    prompts: ['calm quiet gentle music', 'soft relaxing slow music'],
  },
  {
    id: 'uplifting',
    group: 'mood',
    he: 'מרומם',
    aliases: ['התעלות', 'מעורר', 'נשגב'],
    prompts: ['uplifting inspiring music that builds up', 'soaring triumphant music'],
  },
  {
    id: 'longing',
    group: 'mood',
    he: 'נוגה',
    aliases: ['עצוב', 'געגוע', 'מתגעגע', 'כיסופים'],
    prompts: ['slow melancholic music in a minor key', 'sad longing melody'],
  },
  {
    id: 'festive',
    group: 'mood',
    he: 'חגיגי',
    aliases: ['חגיגה', 'מפואר'],
    prompts: ['festive grand celebratory music with full orchestra', 'majestic ceremonial music'],
  },

  // ── occasion ──
  {
    id: 'chuppah',
    group: 'occasion',
    he: 'כניסה לחופה',
    aliases: ['חופה', 'חופּה'],
    prompts: [
      'slow emotional orchestral music with strings that gradually builds',
      'tender solemn music with a rising melody',
    ],
  },
  {
    id: 'wedding-dance',
    group: 'occasion',
    he: 'ריקודים בחתונה',
    aliases: ['חתונה', 'רחבה', 'מעגל'],
    prompts: [
      'fast joyful dance music with clarinet and brass',
      'energetic celebration music with a fast tempo',
    ],
  },
  {
    id: 'meal',
    group: 'occasion',
    he: 'סעודה ושבע ברכות',
    aliases: ['סעודה', 'שבע ברכות', 'שבע-ברכות', 'בר מצוה', 'בר מצווה'],
    prompts: ['warm cheerful group singing at a medium tempo', 'pleasant melodic music at a relaxed pace'],
  },
  {
    id: 'shabbat',
    group: 'occasion',
    he: 'זמירות שבת',
    aliases: ['שבת', 'זמירות', 'שולחן שבת'],
    prompts: ['men singing a pleasant melody together', 'warm group singing with a gentle steady rhythm'],
  },
  {
    id: 'high-holidays',
    group: 'occasion',
    he: 'ימים נוראים',
    aliases: ['ראש השנה', 'יום כיפור', 'סליחות', 'אלול'],
    prompts: ['solemn slow serious music with a single singing voice', 'grave prayerful chant'],
  },
  {
    id: 'video-background',
    group: 'occasion',
    he: 'רקע לסרטון',
    aliases: ['רקע', 'סרטון', 'מצגת', 'וידאו'],
    prompts: ['soft instrumental background music without vocals', 'gentle ambient instrumental music'],
  },
  {
    id: 'children',
    group: 'occasion',
    he: 'ילדים',
    aliases: ['גן', 'ילדות', 'פעוטות'],
    prompts: ['playful simple cheerful children song', 'light bouncy music for kids'],
  },

  // ── style ──
  {
    id: 'acapella',
    group: 'style',
    he: 'ווקאלי (בלי כלים)',
    aliases: ['ווקאלי', 'אקפלה', 'א-קפלה', 'ספירה', 'ספירת העומר', 'בין המצרים'],
    prompts: ['a cappella vocal music, voices only, no instruments', 'unaccompanied choir singing'],
  },
  {
    id: 'instrumental',
    group: 'style',
    he: 'כלי בלבד',
    aliases: ['כלי', 'כלית', 'בלי שירה', 'נגינה'],
    prompts: ['instrumental music without singing', 'music played on instruments only, no voice'],
  },
  {
    id: 'solo-voice',
    group: 'style',
    he: 'סולו',
    aliases: ['זמר יחיד', 'קול יחיד'],
    prompts: ['a single male voice singing with light accompaniment'],
  },
  {
    id: 'choir',
    group: 'style',
    he: 'מקהלה',
    aliases: ['מקהלת ילדים', 'קולות'],
    prompts: ['a choir singing together in harmony'],
  },
];

/** Tags whose Hebrew label or one of whose aliases appears in the query. */
export function findTagsInQuery(query) {
  const q = query.trim();
  if (!q) return [];
  return TAGS.filter((tag) => [tag.he, ...tag.aliases].some((word) => q.includes(word)));
}
