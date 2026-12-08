export default {
  experiment: 'homepage-cohorts',
  paths: ['/'],
  pocPath: '/',
  intents: [],
  memory: {
    storeKey: 'cohorts-demo-v1',
    sessionGapMs: 30 * 60 * 1000,
    requireConsent: true,
    signIn: '',
  },
  experiences: {
    ai: {
      label: 'AI-referred visitor',
      sub: 'Clear context and next steps',
    },
    search: {
      label: 'Search visitor',
      sub: 'Quick routes to care and information',
    },
    mobile: {
      label: 'Mobile visitor',
      sub: 'A focused, easy-to-scan homepage',
    },
  },
  rules: [
    {
      id: 'ai-referred',
      label: 'Arrived from an AI assistant',
      experience: 'ai',
      when: { source: 'ai' },
      goal: { navigate: true },
    },
    {
      id: 'search-visitor',
      label: 'Arrived from search',
      experience: 'search',
      when: { source: 'search' },
      goal: { navigate: true },
    },
    {
      id: 'mobile-visitor',
      label: 'Browsing on a phone',
      experience: 'mobile',
      when: { device: 'mobile' },
      goal: { navigate: true },
    },
  ],
  scenarios: [
    ['AI-referred visitor', { cohort: 'ai-referred' }],
    ['Search visitor', { cohort: 'search-visitor' }],
    ['Mobile visitor', { cohort: 'mobile-visitor' }],
  ],
};
