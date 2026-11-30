// ─────────────────────────────────────────────────────────────────────────────
// Sujan & Anisha · the invitation. Everything the two designs show lives here.
// Text fields take { en, ne }. Edit this file, push, and Vercel rebuilds both links.
//
// STILL TO CONFIRM (placeholders): the dates, times and venues in `events`,
// `weddingDate` / `weddingDateBS`, and the bride's parents.
// ─────────────────────────────────────────────────────────────────────────────

// The couple's photos (public/photos/sujan). The first is the hero.
const pic = (name, alt, focal = [0.5, 0.3]) => ({ lg: `/photos/sujan/${name}-lg.webp`, sm: `/photos/sujan/${name}-sm.webp`, alt, focal });
const P = {
  couple1: pic('couple-1', 'Sujan and Anisha in front of a painted moon'),
  couple2: pic('couple-2', 'Sujan and Anisha smiling together'),
  couple3: pic('couple-3', 'Sujan with his arm around Anisha'),
  night: pic('couple-night', 'Sujan and Anisha under string lights at night', [0.5, 0.55]),
  bride1: pic('bride-1', 'Anisha in a white dress', [0.5, 0.25]),
  bride2: pic('bride-2', 'Anisha leaning on a wall', [0.5, 0.25]),
  groom: pic('groom', 'Sujan by the lake', [0.5, 0.35]),
};

export const config = {
  couple: {
    first: 'groom', // the groom's side is inviting: Sujan's name comes first
    groom: {
      name: { en: 'Sujan', ne: 'सुजन' },
      fullName: { en: 'Sujan Shah', ne: 'चि. सुजन शाह' },
      parents: { en: 'Mr. Dilip Shah & Mrs. Lalita Shah', ne: 'श्री दिलिप शाह तथा श्रीमती ललिता शाह' },
      home: { en: '', ne: '' },
      photo: P.groom,
    },
    bride: {
      name: { en: 'Anisha', ne: 'अनिशा' },
      fullName: { en: 'Anisha Shah', ne: 'सौ.का. अनिशा शाह' },
      parents: { en: '', ne: '' }, // to add when the bride's family sends it
      home: { en: '', ne: '' },
      photo: P.bride1,
    },
    // Chitra reads these by position: 0 title, 1 reception, 3 bride, 5 swayambar, 6 groom
    portraits: [P.couple1, P.couple2, P.night, P.bride1, P.bride2, P.couple3, P.groom].map((p) => ({ photo: p, alt: p.alt })),
    hashtag: '#SujanWedsAnisha',
  },

  // The inviting family, in the order printed on Nepali cards (elders first).
  relatives: [
    { relation: { en: 'Grandfather', ne: 'हजुरबुबा' }, names: { en: 'Fekhu Shah', ne: 'फेखु शाह' } },
    { relation: { en: 'Grandmother', ne: 'हजुरआमा' }, names: { en: 'Lalu Shah', ne: 'लालु शाह' } },
    { relation: { en: 'Father', ne: 'बुबा' }, names: { en: 'Dilip Shah', ne: 'दिलिप शाह' } },
    { relation: { en: 'Mother', ne: 'आमा' }, names: { en: 'Lalita Shah', ne: 'ललिता शाह' } },
    { relation: { en: 'Uncles', ne: 'काका' }, names: { en: 'Pradip Shah, Santosh Shah, Manorath Shah', ne: 'प्रदिप शाह, सन्तोष शाह, मनोरथ शाह' } },
    { relation: { en: 'Aunts', ne: 'काकी' }, names: { en: 'Sarita Shah, Sabita Shah', ne: 'सरिता शाह, सबिता शाह' } },
    { relation: { en: 'Brothers', ne: 'भाइहरू' }, names: { en: 'Sujit Shah, Laxman Shah, Gaurav Shah', ne: 'सुजित शाह, लक्ष्मण शाह, गौरव शाह' } },
    { relation: { en: 'Sisters', ne: 'बहिनीहरू' }, names: { en: 'Ganga Shah, Manisha Shah', ne: 'गंगा शाह, मनिषा शाह' } },
  ],

  hosts: { en: 'The Shah family', ne: 'शाह परिवार' },

  weddingDate: '2027-02-19T10:30:00+05:45', // PLACEHOLDER
  weddingDateBS: { en: '7 Falgun 2083 B.S.', ne: 'वि.सं. २०८३ साल फाल्गुण ७ गते, शुक्रबार' }, // PLACEHOLDER
  city: { en: 'Nepal', ne: 'नेपाल' },

  invitation: {
    shloka: {
      sa: 'वक्रतुण्ड महाकाय सूर्यकोटि समप्रभ। निर्विघ्नं कुरु मे देव सर्वकार्येषु सर्वदा॥',
      en: 'O Ganesha of the curved trunk, radiant as a million suns, keep every undertaking free of obstacles.',
    },
    salutation: { en: 'Respected guest,', ne: 'मान्यवर,' },
    body: {
      en: 'By the grace of our family deity and the blessings of our elders, the auspicious marriage of Sujan, son of Mr. Dilip Shah and Mrs. Lalita Shah, with Anisha Shah, will take place on the date and at the place below.',
      ne: 'कुलदेवताको असीम कृपा र गुरुजनको आशीर्वादले श्री दिलिप शाह तथा श्रीमती ललिता शाहका सुपुत्र चि. सुजन शाहको शुभविवाह सौ.का. अनिशा शाहसँग तल उल्लेखित मिति र स्थानमा हुने भएकाले',
    },
    request: {
      en: 'We warmly request you and your family to grace the occasion and bless the newlyweds.',
      ne: 'उक्त शुभ अवसरमा हजुर सपरिवार पाल्नुभई नवदम्पतीलाई शुभाशीर्वाद दिनुहुन हार्दिक अनुरोध गर्दछौं।',
    },
    signoff: { en: 'With humble regards', ne: 'विनीत' },
  },

  story: [],

  // PLACEHOLDER dates and venues: change start/end, venue and mapQuery when confirmed.
  events: [
    {
      id: 'wedding',
      title: { en: 'Janti & Shubha Bibaha', ne: 'जन्ती तथा शुभ विवाह' },
      blurb: { en: 'The procession, the garlands and the sacred fire.', ne: 'जन्ती प्रस्थान, स्वयम्बर र अग्निसाक्षी विवाह संस्कार।' },
      start: '2027-02-19T10:30:00+05:45',
      end: '2027-02-19T18:00:00+05:45',
      venue: { en: 'Venue to be announced', ne: 'स्थान छिट्टै जानकारी गराइनेछ' },
      mapQuery: '',
      dress: {
        colors: ['#8E1424', '#C9963F', '#F4E9D6'],
        names: [{ en: 'Sindoor red', ne: 'सिन्दुरे रातो' }, { en: 'Gold', ne: 'सुनौलो' }, { en: 'Ivory', ne: 'हात्तीदाँते' }],
        text: { en: 'Traditional', ne: 'परम्परागत पहिरन' },
      },
      photo: P.couple3,
      host: { en: 'The Shah family', ne: 'शाह परिवार' },
    },
    {
      id: 'reception',
      title: { en: 'Reception', ne: 'प्रीतिभोज' },
      blurb: { en: 'Dinner, music and blessings for the newlyweds.', ne: 'रात्रिभोज तथा नवदम्पतीलाई आशीर्वाद।' },
      start: '2027-02-20T18:30:00+05:45',
      end: '2027-02-20T22:30:00+05:45',
      venue: { en: 'Venue to be announced', ne: 'स्थान छिट्टै जानकारी गराइनेछ' },
      mapQuery: '',
      dress: {
        colors: ['#5B1F4F', '#C9963F', '#EDE3F2'],
        names: [{ en: 'Plum', ne: 'बैजनी' }, { en: 'Gold', ne: 'सुनौलो' }, { en: 'Lilac', ne: 'हल्का बैजनी' }],
        text: { en: 'Evening festive', ne: 'साँझको उत्सव पहिरन' },
      },
      photo: P.night,
      host: { en: 'The Shah family', ne: 'शाह परिवार' },
    },
  ],

  saptapadi: [
    { en: 'For nourishment, we will feed each other', ne: 'पहिलो पाइला: अन्न र पोषणका लागि' },
    { en: 'For strength, we will hold each other up', ne: 'दोस्रो पाइला: बल र स्वास्थ्यका लागि' },
    { en: 'For prosperity, built together', ne: 'तेस्रो पाइला: धन र समृद्धिका लागि' },
    { en: 'For joy and love, shared', ne: 'चौथो पाइला: सुख र आपसी प्रेमका लागि' },
    { en: 'For family, those here and those to come', ne: 'पाँचौँ पाइला: सन्तान र परिवारका लागि' },
    { en: 'Through every season, side by side', ne: 'छैटौँ पाइला: सबै ऋतुमा साथका लागि' },
    { en: 'As friends, for life', ne: 'सातौँ पाइला: जीवनभरको मित्रताका लागि' },
  ],

  gallery: [
    { photo: P.couple1, shape: 'port', alt: P.couple1.alt },
    { photo: P.night, shape: 'port', alt: P.night.alt },
    { photo: P.bride1, shape: 'port', alt: P.bride1.alt },
    { photo: P.couple2, shape: 'port', alt: P.couple2.alt },
    { photo: P.groom, shape: 'port', alt: P.groom.alt },
    { photo: P.couple3, shape: 'port', alt: P.couple3.alt },
    { photo: P.bride2, shape: 'port', alt: P.bride2.alt },
  ],

  info: { travel: '', stays: [], contacts: [], livestream: '' },

  rsvp: { enabled: false, deadline: { en: '', ne: '' }, maxGuests: 0, endpoint: '' },

  music: {
    volume: 0.75,
    tracks: [
      { title: { en: 'Shehnai & Tanpura', ne: 'शहनाई र तानपुरा' }, mood: { en: 'Warm, ceremonial', ne: 'मङ्गलमय' }, src: '/audio/shehnai-tanpura.mp3', credit: '' },
    ],
  },

  closing: {
    ne: 'हजुरको उपस्थिति नै हाम्रा लागि सबैभन्दा ठूलो उपहार हुनेछ।',
    en: 'Your presence will be the greatest gift to us.',
  },

  theme: 'rajdwar',
  themeContent: {},
  content: { images: {}, texts: {} },

  share: {
    title: 'Sujan & Anisha · Shubha Bibaha',
    description: 'You are warmly invited to the wedding of Sujan and Anisha.',
    image: '/photos/sujan/couple-1-sm.webp',
    siteUrl: '',
  },
};
