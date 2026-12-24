import type { MessageTable } from '../tempestLocale';

/** `SettingsShellScreen` defaults. */
export const SETTINGS_SHELL_MESSAGES = {
  'pt-BR': {
    'tempest.settingsShell.title': 'Configurações',
    'tempest.settingsShell.subtitle': 'Gerencie seu perfil, aparência e preferências do aplicativo.',
    'tempest.settingsShell.appearance': 'Aparência',
    'tempest.settingsShell.theme': 'Tema do aplicativo',
    'tempest.settingsShell.themeLight': 'Claro',
    'tempest.settingsShell.themeDark': 'Escuro',
    'tempest.settingsShell.themeSystem': 'Sistema',
    'tempest.settingsShell.app': 'Aplicativo',
    'tempest.settingsShell.replay': 'Rever apresentação',
    'tempest.settingsShell.replayHint': 'Exibir novamente a introdução',
    'tempest.settingsShell.version': 'Versão',
    'tempest.settingsShell.themeError': 'Não foi possível salvar o tema.',
    'tempest.settingsShell.replayError': 'Não foi possível reiniciar a apresentação.',
  },
  en: {
    'tempest.settingsShell.title': 'Settings',
    'tempest.settingsShell.subtitle': 'Manage your profile, appearance and app preferences.',
    'tempest.settingsShell.appearance': 'Appearance',
    'tempest.settingsShell.theme': 'App theme',
    'tempest.settingsShell.themeLight': 'Light',
    'tempest.settingsShell.themeDark': 'Dark',
    'tempest.settingsShell.themeSystem': 'System',
    'tempest.settingsShell.app': 'App',
    'tempest.settingsShell.replay': 'Replay the intro',
    'tempest.settingsShell.replayHint': 'Show the introduction again',
    'tempest.settingsShell.version': 'Version',
    'tempest.settingsShell.themeError': "Couldn't save the theme.",
    'tempest.settingsShell.replayError': "Couldn't restart the intro.",
  },
} as const satisfies MessageTable<string>;

/** `UserProfileCard` defaults. `{name}` is the user's display name. */
export const USER_PROFILE_CARD_MESSAGES = {
  'pt-BR': {
    'tempest.userProfileCard.action': 'Editar',
    'tempest.userProfileCard.hint': 'Toque para configurar seu perfil',
    'tempest.userProfileCard.editProfileOf': 'Editar perfil de {name}',
  },
  en: {
    'tempest.userProfileCard.action': 'Edit',
    'tempest.userProfileCard.hint': 'Tap to set up your profile',
    'tempest.userProfileCard.editProfileOf': 'Edit the profile of {name}',
  },
} as const satisfies MessageTable<string>;

/** `EditProfileModal` defaults. */
export const EDIT_PROFILE_MESSAGES = {
  'pt-BR': {
    'tempest.editProfile.title': 'Editar perfil',
    'tempest.editProfile.subtitle': 'Atualize como você aparece no aplicativo.',
    'tempest.editProfile.cancel': 'Cancelar',
    'tempest.editProfile.save': 'Salvar',
    'tempest.editProfile.name': 'Nome',
    'tempest.editProfile.namePlaceholder': 'Seu nome',
    'tempest.editProfile.nameRequired': 'Informe seu nome.',
    'tempest.editProfile.email': 'E-mail',
    'tempest.editProfile.emailPlaceholder': 'voce@exemplo.com',
    'tempest.editProfile.saveError': 'Não foi possível salvar o perfil.',
  },
  en: {
    'tempest.editProfile.title': 'Edit profile',
    'tempest.editProfile.subtitle': 'Update how you appear in the app.',
    'tempest.editProfile.cancel': 'Cancel',
    'tempest.editProfile.save': 'Save',
    'tempest.editProfile.name': 'Name',
    'tempest.editProfile.namePlaceholder': 'Your name',
    'tempest.editProfile.nameRequired': 'Enter your name.',
    'tempest.editProfile.email': 'Email',
    'tempest.editProfile.emailPlaceholder': 'you@example.com',
    'tempest.editProfile.saveError': "Couldn't save the profile.",
  },
} as const satisfies MessageTable<string>;
