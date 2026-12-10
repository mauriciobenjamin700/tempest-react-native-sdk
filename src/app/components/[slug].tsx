import { Stack, useLocalSearchParams } from 'expo-router';

import { ComponentDetailScreen, findShowcaseItem } from '@/features/showcase';

export default function ComponentDetailRoute() {
  const { slug } = useLocalSearchParams<{ slug?: string | string[] }>();
  const resolvedSlug = Array.isArray(slug) ? slug[0] : slug;
  const item = resolvedSlug ? findShowcaseItem(resolvedSlug) : undefined;

  return (
    <>
      <Stack.Screen options={{ title: item?.name ?? '' }} />
      <ComponentDetailScreen slug={resolvedSlug} />
    </>
  );
}
