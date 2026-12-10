import { Home2Icon } from '@solar-icons/react-native/bold/home-2';
import { SettingsIcon } from '@solar-icons/react-native/bold/settings';

import { APP_NAME } from '@/core/constants/app';
import { AppTabs, type AppTabItem } from '@/layouts';

const TABS: AppTabItem[] = [
  {
    name: 'index',
    href: '/',
    label: 'Início',
    renderIcon: ({ color, size }) => <Home2Icon size={size} color={color} />,
  },
  {
    name: 'settings',
    href: '/settings',
    label: 'Config',
    renderIcon: ({ color, size }) => <SettingsIcon size={size} color={color} />,
  },
];

export default function TabsLayout() {
  return <AppTabs tabs={TABS} brandName={APP_NAME} />;
}
