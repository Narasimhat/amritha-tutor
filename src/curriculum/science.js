export const SCIENCE_SKILLS = [
  { id: 'science.biology', subjectId: 'science', title: 'Cells & Human Body', summary: 'Cell parts, organ systems, and ecosystems' },
  { id: 'science.physics', subjectId: 'science', title: 'Forces & Energy', summary: 'Gravity, friction, energy forms, and circuits' },
  { id: 'science.earth', subjectId: 'science', title: 'Earth & Space', summary: 'Water cycle, rocks, seasons, and solar system' },
  { id: 'science.method', subjectId: 'science', title: 'Scientific Method', summary: 'Hypotheses, fair tests, and variables' }
];

export const SCIENCE_BANK = {
  'science.biology': {
    1: [
      {
        id: 'sci.bio.1a',
        answerType: 'choice',
        prompt: 'Which part of a plant cell uses sunlight to make food during photosynthesis?',
        choices: ['Chloroplast', 'Cell wall', 'Vacuole', 'Nucleus'],
        answer: 'Chloroplast',
        hints: [
          'It contains the green pigment called chlorophyll.',
          'Animal cells do not have this organelle because animals do not photosynthesize.'
        ],
        explanation: 'Chloroplasts contain chlorophyll and convert sunlight, water, and carbon dioxide into glucose and oxygen.'
      },
      {
        id: 'sci.bio.1b',
        answerType: 'choice',
        prompt: 'Which organ pumps blood through the circulatory system?',
        choices: ['Heart', 'Lungs', 'Stomach', 'Kidney'],
        answer: 'Heart',
        hints: [
          'It is a strong muscle in your chest that beats continuously.',
          'It pushes oxygen-rich blood through arteries to the whole body.'
        ],
        explanation: 'The heart is a muscular pump that circulates blood carrying oxygen and nutrients throughout the body.'
      }
    ],
    2: [
      {
        id: 'sci.bio.2a',
        answerType: 'choice',
        prompt: 'Why are mitochondria often called the "powerhouses" of the cell?',
        choices: [
          'They release usable energy from nutrients',
          'They store genetic DNA blueprints',
          'They pump water out of the cell',
          'They give plant stems rigid support'
        ],
        answer: 'They release usable energy from nutrients',
        hints: [
          'Think about what a powerhouse or power plant supplies to a city.',
          'Mitochondria carry out cellular respiration to produce energy (ATP).'
        ],
        explanation: 'Mitochondria break down sugar with oxygen during cellular respiration to release usable energy (ATP) for the cell.'
      },
      {
        id: 'sci.bio.2b',
        answerType: 'choice',
        prompt: 'In a food web, what role do fungi and bacteria play when they break down dead leaves?',
        choices: ['Decomposers', 'Producers', 'Primary consumers', 'Apex predators'],
        answer: 'Decomposers',
        hints: [
          'They recycle nutrients back into the soil.',
          'The word starts with "de-" meaning to break apart.'
        ],
        explanation: 'Decomposers break down dead organic matter and return essential nutrients to the soil for plants to reuse.'
      }
    ],
    3: [
      {
        id: 'sci.bio.3a',
        answerType: 'choice',
        prompt: 'During exercise, your breathing rate and heart rate both rise. How do these two systems work together?',
        choices: [
          'Lungs absorb more oxygen and blood delivers it faster to working muscles',
          'Lungs pump blood directly into the muscles without the heart',
          'Muscles stop needing oxygen and switch to photosynthesis',
          'The heart cools the lungs by removing all carbon dioxide from air'
        ],
        answer: 'Lungs absorb more oxygen and blood delivers it faster to working muscles',
        hints: [
          'Working muscles need more fuel and oxygen to release energy.',
          'Connect the respiratory system (oxygen intake) with the circulatory system (delivery).'
        ],
        explanation: 'Faster breathing brings in more oxygen and removes carbon dioxide, while a faster heartbeat transports oxygen to muscles more quickly.'
      }
    ]
  },
  'science.physics': {
    1: [
      {
        id: 'sci.phy.1a',
        answerType: 'choice',
        prompt: 'Why does a soccer ball rolling on grass eventually slow down and stop?',
        choices: ['Friction between the ball and grass', 'Gravity turns off', 'The ball loses all its mass', 'Magnetism pulls it backward'],
        answer: 'Friction between the ball and grass',
        hints: [
          'Think about the force that opposes motion when two surfaces rub together.',
          'On smooth ice the ball rolls much farther because there is less of this force.'
        ],
        explanation: 'Friction opposes motion and converts the ball’s kinetic energy into a small amount of heat.'
      }
    ],
    2: [
      {
        id: 'sci.phy.2a',
        answerType: 'choice',
        prompt: 'At the very top of a roller-coaster hill, just before dropping, which type of energy is at its maximum?',
        choices: ['Gravitational potential energy', 'Sound energy', 'Electrical energy', 'Chemical energy'],
        answer: 'Gravitational potential energy',
        hints: [
          'Height above the ground stores energy ready to be released.',
          'As the coaster drops, this stored energy turns into kinetic (motion) energy.'
        ],
        explanation: 'Height gives the coaster gravitational potential energy, which transforms into kinetic energy as it speeds downhill.'
      }
    ],
    3: [
      {
        id: 'sci.phy.3a',
        answerType: 'choice',
        prompt: 'In a simple series circuit with two bulbs and one battery, one bulb burns out and breaks the filament. What happens to the second bulb?',
        choices: [
          'It goes out because the single path for current is broken',
          'It shines twice as brightly',
          'It stays on at the exact same brightness',
          'It reverses the battery polarity'
        ],
        answer: 'It goes out because the single path for current is broken',
        hints: [
          'In a series circuit, electricity has only ONE loop to travel around.',
          'A broken filament acts like an open switch.'
        ],
        explanation: 'A series circuit has a single continuous loop; if one bulb breaks, the circuit opens and current stops flowing through both bulbs.'
      }
    ]
  },
  'science.earth': {
    1: [
      {
        id: 'sci.ear.1a',
        answerType: 'choice',
        prompt: 'When warm water vapor rises, cools high in the sky, and forms tiny cloud droplets, what is this step of the water cycle called?',
        choices: ['Condensation', 'Evaporation', 'Precipitation', 'Erosion'],
        answer: 'Condensation',
        hints: [
          'It is the opposite of evaporation (gas turning back into liquid).',
          'The same thing happens on the outside of a cold glass of water.'
        ],
        explanation: 'Condensation occurs when water vapor cools and changes from a gas back into liquid droplets, forming clouds.'
      }
    ],
    2: [
      {
        id: 'sci.ear.2a',
        answerType: 'choice',
        prompt: 'What is the main cause of Earth’s four seasons?',
        choices: [
          'The tilt of Earth’s axis as it orbits the Sun',
          'Earth moving much closer to the Sun in July',
          'The Moon blocking sunlight in winter',
          'Changes in the Sun’s temperature each month'
        ],
        answer: 'The tilt of Earth’s axis as it orbits the Sun',
        hints: [
          'Notice that when it is summer in Europe, it is winter in Australia.',
          'Earth’s axis is tilted at about 23.5°, changing how directly sunlight hits each hemisphere.'
        ],
        explanation: 'Earth’s 23.5° axial tilt causes different hemispheres to receive more direct sunlight and longer days at different points in its orbit.'
      }
    ],
    3: [
      {
        id: 'sci.ear.3a',
        answerType: 'choice',
        prompt: 'Which rock type forms when melted magma or lava cools and hardens?',
        choices: ['Igneous', 'Sedimentary', 'Metamorphic', 'Limestone'],
        answer: 'Igneous',
        hints: [
          'Its name comes from the Latin word "ignis", meaning fire.',
          'Basalt and granite are classic examples.'
        ],
        explanation: 'Igneous rocks form from cooled magma (underground, like granite) or lava (on the surface, like basalt).'
      }
    ]
  },
  'science.method': {
    1: [
      {
        id: 'sci.met.1a',
        answerType: 'choice',
        prompt: 'In an experiment testing whether plants grow taller with music, what is a testable prediction called?',
        choices: ['Hypothesis', 'Conclusion', 'Equipment list', 'Graph title'],
        answer: 'Hypothesis',
        hints: [
          'Scientists write this before running the experiment, often as an "If..., then..." statement.',
          'It starts with "hypo-".'
        ],
        explanation: 'A hypothesis is a clear, testable prediction that an experiment is designed to support or refute.'
      }
    ],
    2: [
      {
        id: 'sci.met.2a',
        answerType: 'choice',
        prompt: 'Maya tests how water temperature affects how fast sugar dissolves. She uses hot, warm, and cold water, keeping the cup size and amount of sugar identical. What is the independent variable?',
        choices: ['Water temperature', 'Dissolving time', 'Amount of sugar', 'Cup size'],
        answer: 'Water temperature',
        hints: [
          'The independent variable is the ONE thing the experimenter deliberately changes.',
          'What did Maya change between the three trials?'
        ],
        explanation: 'Water temperature is the independent variable (deliberately changed). Dissolving time is the dependent variable (measured), and sugar/cup size are controlled variables.'
      }
    ],
    3: [
      {
        id: 'sci.met.3a',
        answerType: 'choice',
        prompt: 'Why do scientists repeat an experiment several times (multiple trials) instead of trusting a single measurement?',
        choices: [
          'To spot random errors and make the average result more reliable',
          'To guarantee the hypothesis is proven right',
          'Because the first trial is always wrong',
          'To avoid needing a control group'
        ],
        answer: 'To spot random errors and make the average result more reliable',
        hints: [
          'Small measurement slips can happen in any single trial.',
          'Repeating trials shows whether the pattern is consistent.'
        ],
        explanation: 'Multiple trials reduce the impact of random measurement noise and reveal whether a result is truly reproducible.'
      }
    ]
  }
};
