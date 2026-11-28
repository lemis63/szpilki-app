import type { Messages } from './pl';

export const en: Messages = {
  'app.name': 'Szpilki',
  'app.tagline': 'Test your anatomy like in a real pin exam.',

  'nav.home': 'Home',
  'nav.viewer': 'Viewer',
  'nav.profile': 'Profile',
  'nav.settings': 'Settings',
  'nav.main': 'Main navigation',

  'home.section.title': 'Choose a section',
  'home.section.ulOsteo': 'Upper limb osteology',
  'home.startExam': 'Exam',
  'home.startDrill': 'Drill',
  'home.comingSoon': 'Coming soon',
  'home.pinCount': {
    one: '{count} pin',
    other: '{count} pins',
  },

  'viewer.title': '3D viewer',
  'viewer.hint': 'Rotate the model with your finger, tap a bone to see its name.',
  'viewer.loading': 'Loading model… {percent}%',
  'viewer.tapToSelect': 'Tap a bone on the model',
  'viewer.side.L': 'left side',
  'viewer.side.R': 'right side',
  'viewer.fallbackEn': 'no English name — showing Latin',
  'viewer.contextLost': 'The browser released 3D graphics (e.g. after returning from background).',
  'viewer.reload': 'Reload',
  'viewer.noWebgl': 'This device or browser does not support 3D graphics (WebGL).',
  'viewer.noModel': 'No 3D model for this section.',
  'viewer.resetView': 'Reset view',

  'answerLang.pl': 'PL',
  'answerLang.la': 'LA',
  'answerLang.en': 'EN',

  'profile.title': 'Profile',
  'profile.placeholder': 'Your progress will appear here.',

  'settings.title': 'Settings',
  'settings.uiLang': 'App language',
  'settings.sources': 'Sources & attribution',
  'settings.version': 'Version {version}',

  'sources.title': 'Sources & attribution',
  'sources.intro':
    '3D models and plates come from open sources. Modified models are shared under the same license.',

  'lang.pl': 'Polski',
  'lang.en': 'English',

  'notFound.title': 'Page not found',
  'notFound.back': 'Back to home',

  'error.title': 'Something went wrong',
  'error.reload': 'Reload',
};
