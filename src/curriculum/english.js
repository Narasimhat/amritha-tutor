export const ENGLISH_SKILLS = [
  { id: 'english.reading', subjectId: 'english', title: 'Reading Comprehension', summary: 'Main idea, inference, and evidence from short passages' },
  { id: 'english.grammar', subjectId: 'english', title: 'Grammar & Punctuation', summary: 'Verb agreement, tenses, and clear sentences' },
  { id: 'english.vocabulary', subjectId: 'english', title: 'Vocabulary & Word Roots', summary: 'Context clues, prefixes, and synonyms' },
  { id: 'english.writing', subjectId: 'english', title: 'Creative Writing Studio', summary: 'Story sparks with self-check rubric (practice only)' }
];

export const ENGLISH_BANK = {
  'english.reading': {
    1: [
      {
        id: 'eng.read.1a',
        answerType: 'choice',
        prompt:
          'Passage: "Every autumn, monarch butterflies fly thousands of kilometers south to warm mountain forests. No single butterfly makes the whole round trip, yet the next generations find the exact same trees."\n\nWhat is the main idea of this passage?',
        choices: [
          'Monarch butterflies complete an amazing multi-generation migration',
          'Mountain trees lose their leaves in winter',
          'Butterflies only live for one day',
          'Autumn is the rainiest season'
        ],
        answer: 'Monarch butterflies complete an amazing multi-generation migration',
        hints: [
          'Look for the big idea that covers BOTH sentences, not a tiny detail.',
          'The passage focuses on monarchs traveling south across generations.'
        ],
        explanation: 'Both sentences highlight the remarkable long-distance migration of monarch butterflies across generations.'
      }
    ],
    2: [
      {
        id: 'eng.read.2a',
        answerType: 'choice',
        prompt:
          'Passage: "Lina tucked her muddy boots behind the door and wiped a smear of clay off her sleeve before stepping into the kitchen, whistling casually."\n\nWhat can you best infer from this sentence?',
        choices: [
          'Lina had been playing outside in mud and did not want to get caught tracking dirt inside',
          'Lina is a professional whistler',
          'The kitchen floor was already flooded',
          'Lina hates wearing boots in winter'
        ],
        answer: 'Lina had been playing outside in mud and did not want to get caught tracking dirt inside',
        hints: [
          'An inference uses clues in the text without the author saying it directly.',
          'Why would someone hide muddy boots and whistle casually?'
        ],
        explanation: 'Hiding muddy boots, wiping clay, and whistling casually are classic clues that she wants to appear innocent after being in the mud.'
      }
    ],
    3: [
      {
        id: 'eng.read.3a',
        answerType: 'choice',
        prompt:
          'Passage: "The old lighthouse stood like a stubborn sentinel, blinking steadily through the howling gale while waves hammered the rocks below."\n\nWhich literary device is used in "stood like a stubborn sentinel"?',
        choices: ['Simile and alliteration', 'Hyperbole only', 'Onomatopoeia only', 'Pun'],
        answer: 'Simile and alliteration',
        hints: [
          'Notice the comparison word "like" and the repeated "s" sound.',
          'A comparison using "like" or "as" is a simile; repeated starting sounds are alliteration.'
        ],
        explanation: '"Like a stubborn sentinel" is a simile (comparing with "like") and uses alliteration ("stood… stubborn sentinel").'
      }
    ]
  },
  'english.grammar': {
    1: [
      {
        id: 'eng.gram.1a',
        answerType: 'choice',
        prompt: 'Choose the sentence with correct subject-verb agreement:',
        choices: [
          'The pack of wolves runs through the forest.',
          'The pack of wolves run through the forest.',
          'The pack of wolves are running fastly.',
          'The pack of wolves were run through the forest.'
        ],
        answer: 'The pack of wolves runs through the forest.',
        hints: [
          'What is the true subject: "pack" (singular) or "wolves"?',
          'Ignore the phrase "of wolves": "The pack ___ through the forest."'
        ],
        explanation: 'The subject is the singular collective noun "pack", so it takes the singular verb "runs".'
      }
    ],
    2: [
      {
        id: 'eng.gram.2a',
        answerType: 'text',
        prompt: 'Fill in the blank with the correct word (their / there / they’re): "The students left ___ backpacks near the library door."',
        answer: 'their',
        acceptedAnswers: ['their'],
        hints: [
          'We need the possessive word showing the backpacks belong to the students.',
          '"There" is a place, "they’re" means "they are", and "their" shows ownership.'
        ],
        explanation: '"Their" is the possessive determiner showing that the backpacks belong to the students.'
      }
    ],
    3: [
      {
        id: 'eng.gram.3a',
        answerType: 'choice',
        prompt: 'Which sentence uses a semicolon correctly?',
        choices: [
          'I finished my science poster early; however, I still checked every label.',
          'I finished my science poster; and went outside.',
          'Although I was tired; I kept reading.',
          'We packed three snacks; apples, nuts, and pretzels.'
        ],
        answer: 'I finished my science poster early; however, I still checked every label.',
        hints: [
          'A semicolon joins two complete independent clauses (each could be its own sentence).',
          'Check both sides of the semicolon to see if each side is a complete sentence.'
        ],
        explanation: 'Both sides of the semicolon are complete independent clauses joined with the transition word "however".'
      }
    ]
  },
  'english.vocabulary': {
    1: [
      {
        id: 'eng.voc.1a',
        answerType: 'choice',
        prompt: 'The prefix "bi-" in "bicycle" and "bilingual" means:',
        choices: ['Two', 'Three', 'Half', 'Many'],
        answer: 'Two',
        hints: [
          'How many wheels does a bicycle have?',
          'A bilingual person speaks this many languages.'
        ],
        explanation: 'The Latin prefix "bi-" means two (two wheels, two languages).'
      }
    ],
    2: [
      {
        id: 'eng.voc.2a',
        answerType: 'choice',
        prompt: 'Using context clues, what does "meticulous" mean in: "Amritha was meticulous when painting the miniature planet, checking every tiny crater with a magnifying glass"?',
        choices: ['Very careful and paying close attention to detail', 'Hurried and messy', 'Loud and energetic', 'Sleepy and bored'],
        answer: 'Very careful and paying close attention to detail',
        hints: [
          'Look at the clue: "checking every tiny crater with a magnifying glass".',
          'Someone who checks tiny details with a magnifying glass is being extremely careful.'
        ],
        explanation: '"Meticulous" means showing great attention to detail and being very careful and precise.'
      }
    ],
    3: [
      {
        id: 'eng.voc.3a',
        answerType: 'choice',
        prompt: 'The Greek root "tele-" (telescope, telephone, teleport) means:',
        choices: ['Far / at a distance', 'Light', 'Sound', 'Fast'],
        answer: 'Far / at a distance',
        hints: [
          'A telescope lets you see things far away; a telephone lets you hear across distance.',
          'Both words combine this root with "scope" (see) or "phone" (sound).'
        ],
        explanation: '"Tele-" comes from Greek meaning "far off" or "at a distance".'
      }
    ]
  },
  'english.writing': {
    1: [
      {
        id: 'eng.wri.1a',
        answerType: 'rubric',
        isRubricOnly: true,
        prompt: 'Creative Spark: You discover a small brass key inside a library book that opens a hidden door behind the science shelf. Write 4–6 sentences describing what you see when you step through.',
        rubricChecklist: [
          'I included at least two sensory details (sight, sound, smell, or touch).',
          'I used strong, vivid verbs instead of only "was" or "went".',
          'I checked my capitalization and ending punctuation.'
        ],
        answer: 'self-check',
        hints: [
          'Start right in the moment the door creaks open—what is the very first thing you hear or see?',
          'Try describing one surprising detail (glowing jars, floating maps, or a talking owl).'
        ],
        explanation: 'Creative writing builds imagination and voice—this studio exercise uses a self-check rubric and earns a star without affecting quiz mastery.'
      }
    ],
    2: [
      {
        id: 'eng.wri.2a',
        answerType: 'rubric',
        isRubricOnly: true,
        prompt: 'Creative Spark: Write a short paragraph convincing your school principal to add a 20-minute "Invention Lab" every Friday. Include a clear claim and two reasons.',
        rubricChecklist: [
          'My first sentence states my opinion clearly.',
          'I gave at least two strong reasons with an example.',
          'I used a linking word like "furthermore", "for example", or "therefore".'
        ],
        answer: 'self-check',
        hints: [
          'Think about what benefits both students AND teachers would love.',
          'End with a memorable closing sentence summarizing why it matters.'
        ],
        explanation: 'Persuasive writing shines when you pair a clear claim with concrete examples and polite, confident tone.'
      }
    ],
    3: [
      {
        id: 'eng.wri.3a',
        answerType: 'rubric',
        isRubricOnly: true,
        prompt: 'Creative Spark: Rewrite a familiar fairy tale scene from the point of view of an unexpected bystander (for example, the bridge under the Three Billy Goats or a bird watching Cinderella).',
        rubricChecklist: [
          'I kept a consistent first-person ("I") narrator voice.',
          'I showed how the bystander feels about the main characters.',
          'I varied my sentence lengths to create rhythm.'
        ],
        answer: 'self-check',
        hints: [
          'Give your narrator a funny or quirky personality right away.',
          'Notice one detail the usual storytellers always ignore.'
        ],
        explanation: 'Perspective-shifting is one of the best ways to sharpen narrative voice and empathy in creative writing.'
      }
    ]
  }
};
