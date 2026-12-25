export const GERMAN_SKILLS = [
  { id: 'german.vocab', subjectId: 'german', title: 'Everyday Vocabulary', summary: 'School, nature, hobbies, and everyday nouns' },
  { id: 'german.articles', subjectId: 'german', title: 'Articles (der / die / das)', summary: 'Noun genders and nominative articles' },
  { id: 'german.verbs', subjectId: 'german', title: 'Verb Conjugation & Tenses', summary: 'Present tense, modal verbs, and Perfekt' },
  { id: 'german.reading', subjectId: 'german', title: 'Short Reading & Sentences', summary: 'Word order and reading comprehension in German' }
];

export const GERMAN_BANK = {
  'german.vocab': {
    1: [
      {
        id: 'de.voc.1a',
        language: 'de',
        answerType: 'text',
        prompt: 'Translate into German (noun only, no article needed): "library"',
        answer: 'Bibliothek',
        acceptedAnswers: ['Bibliothek', 'die Bibliothek', 'Bücherei', 'die Bücherei'],
        hints: [
          'It sounds similar to the English word "bibliography" (or starts with "Büch-").',
          'Both "Bibliothek" and "Bücherei" are accepted!'
        ],
        explanation: '"Die Bibliothek" (or "die Bücherei") means library in German.'
      },
      {
        id: 'de.voc.1b',
        language: 'de',
        answerType: 'text',
        prompt: 'Translate into German (plural): "apples"',
        answer: 'Äpfel',
        acceptedAnswers: ['Äpfel', 'die Äpfel'],
        hints: [
          'The singular is "der Apfel". In the plural, the "A" gets an umlaut!',
          'You can type "Äpfel" or "Aepfel" (both are accepted).'
        ],
        explanation: 'Singular: der Apfel → Plural: die Äpfel (umlaut on A).'
      }
    ],
    2: [
      {
        id: 'de.voc.2a',
        language: 'de',
        answerType: 'text',
        prompt: 'Translate into German (noun only): "street / road"',
        answer: 'Straße',
        acceptedAnswers: ['Straße', 'die Straße'],
        hints: [
          'It starts with "Str-" and uses the Eszett (ß).',
          'You can type "Straße" or "Strasse".'
        ],
        explanation: '"Die Straße" means street or road.'
      }
    ],
    3: [
      {
        id: 'de.voc.3a',
        language: 'de',
        answerType: 'choice',
        prompt: 'Which German word means "curious"?',
        choices: ['neugierig', 'müde', 'langsam', 'leise'],
        answer: 'neugierig',
        hints: [
          'Notice "neu" (new) at the beginning—eager for new things!',
          '"müde" = tired, "langsam" = slow, "leise" = quiet.'
        ],
        explanation: '"neugierig" literally combines "neu" (new) + "gierig" (eager), meaning curious.'
      }
    ]
  },
  'german.articles': {
    1: [
      {
        id: 'de.art.1a',
        language: 'de',
        isArticle: true,
        answerType: 'text',
        prompt: 'Type the correct definite article (der / die / das): "___ Buch" (the book)',
        answer: 'das',
        acceptedAnswers: ['das'],
        hints: [
          'Is "Buch" masculine (der), feminine (die), or neuter (das)?',
          'Think of "das Buch, die Bücher" — it is neuter.'
        ],
        explanation: '"Buch" is neuter in German: das Buch.'
      },
      {
        id: 'de.art.1b',
        language: 'de',
        isArticle: true,
        answerType: 'text',
        prompt: 'Type the correct definite article (der / die / das): "___ Sonne" (the sun)',
        answer: 'die',
        acceptedAnswers: ['die'],
        hints: [
          'Most German nouns ending in "-e" are feminine.',
          'Feminine singular takes "die".'
        ],
        explanation: '"Sonne" ends in -e and is feminine: die Sonne.'
      }
    ],
    2: [
      {
        id: 'de.art.2a',
        language: 'de',
        isArticle: true,
        answerType: 'text',
        prompt: 'Type the correct definite article (der / die / das): "___ Mädchen" (the girl)',
        answer: 'das',
        acceptedAnswers: ['das'],
        hints: [
          'Look closely at the ending "-chen"!',
          'Every German noun ending in "-chen" or "-lein" is ALWAYS neuter.'
        ],
        explanation: 'Diminutive nouns ending in -chen (like das Mädchen, das Brötchen) are always neuter: das Mädchen.'
      }
    ],
    3: [
      {
        id: 'de.art.3a',
        language: 'de',
        answerType: 'choice',
        prompt: 'Choose the correct accusative article: "Ich lese ___ spannenden Roman." (der Roman)',
        choices: ['einen', 'ein', 'eine', 'einem'],
        answer: 'einen',
        hints: [
          '"Roman" is masculine (der Roman) and is the direct object (accusative) of "lese".',
          'In the accusative case, masculine "ein" changes to "einen".'
        ],
        explanation: 'Masculine nouns take "den / einen" in the accusative case: "Ich lese einen spannenden Roman."'
      }
    ]
  },
  'german.verbs': {
    1: [
      {
        id: 'de.vrb.1a',
        language: 'de',
        answerType: 'text',
        prompt: 'Conjugate "spielen" (to play) for "wir": "Wir ___ Schach."',
        answer: 'spielen',
        acceptedAnswers: ['spielen'],
        hints: [
          'For "wir" (we), regular verbs keep their full "-en" infinitive form.',
          'ich spiele, du spielst, er/sie spielt, wir ___.'
        ],
        explanation: 'With "wir", regular German verbs end in -en: "Wir spielen Schach."'
      }
    ],
    2: [
      {
        id: 'de.vrb.2a',
        language: 'de',
        answerType: 'text',
        prompt: 'Conjugate "lesen" (to read, stem-changing e → ie) for "du": "Du ___ gern Comics."',
        answer: 'liest',
        acceptedAnswers: ['liest'],
        hints: [
          'The vowel "e" changes to "ie" in the du and er/sie/es forms.',
          'Because the stem "lies-" already ends in "s", you only add "-t" (not "-st").'
        ],
        explanation: 'Du liest (stem changes e → ie, and -s + -t merges to -st): "Du liest gern Comics."'
      }
    ],
    3: [
      {
        id: 'de.vrb.3a',
        language: 'de',
        answerType: 'choice',
        prompt: 'Choose the correct Perfekt (past tense) sentence for "We went to the museum":',
        choices: [
          'Wir sind ins Museum gegangen.',
          'Wir haben ins Museum gegangen.',
          'Wir sind ins Museum gegehen.',
          'Wir ist ins Museum gegangen.'
        ],
        answer: 'Wir sind ins Museum gegangen.',
        hints: [
          'Verbs of movement from A to B (like "gehen") use "sein" as their helper verb.',
          'The past participle of "gehen" is irregular: "gegangen".'
        ],
        explanation: '"gehen" expresses movement, so it pairs with "sein" (wir sind) and irregular participle "gegangen".'
      }
    ]
  },
  'german.reading': {
    1: [
      {
        id: 'de.rea.1a',
        language: 'de',
        answerType: 'choice',
        prompt: 'Lies kurz: "Am Samstag fährt Mia mit ihrem Fahrrad in den Park. Dort trifft sie ihren Hund Bello."\n\nWomit fährt Mia in den Park?',
        choices: ['Mit dem Fahrrad', 'Mit dem Bus', 'Mit dem Zug', 'Zu Fuß'],
        answer: 'Mit dem Fahrrad',
        hints: [
          '"Womit?" asks "with what?" (which transport).',
          'Look at the first sentence: "mit ihrem Fahrrad".'
        ],
        explanation: 'The text states "fährt Mia mit ihrem Fahrrad" (by bicycle).'
      }
    ],
    2: [
      {
        id: 'de.rea.2a',
        language: 'de',
        answerType: 'choice',
        prompt: 'Which sentence has correct German V2 (verb-second) word order?',
        choices: [
          'Heute lernen wir etwas Neues.',
          'Heute wir lernen etwas Neues.',
          'Heute lernen etwas Neues wir.',
          'Lernen heute wir etwas Neues.'
        ],
        answer: 'Heute lernen wir etwas Neues.',
        hints: [
          'In a German main clause, the conjugated verb MUST be in position 2.',
          'Position 1 is "Heute", so position 2 must be "lernen", followed by the subject "wir".'
        ],
        explanation: 'Because "Heute" occupies position 1, the verb "lernen" stays in position 2 and the subject "wir" moves right after it.'
      }
    ],
    3: [
      {
        id: 'de.rea.3a',
        language: 'de',
        answerType: 'choice',
        prompt: 'Complete the "weil" subordinate clause correctly: "Ich nehme einen Schirm mit, weil ___."',
        choices: [
          'es heute regnet',
          'es regnet heute',
          'regnet es heute',
          'heute regnet es'
        ],
        answer: 'es heute regnet',
        hints: [
          '"weil" (because) is a subordinating conjunction that kicks the conjugated verb to the VERY END.',
          'Look for the option ending with "regnet".'
        ],
        explanation: 'After "weil", the conjugated verb moves to the end of the clause: "weil es heute regnet."'
      }
    ]
  }
};
