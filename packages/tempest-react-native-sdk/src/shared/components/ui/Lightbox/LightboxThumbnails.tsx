import { Pressable, ScrollView } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';

import { Image } from '../Image';
import { createStyles } from './styles.module';
import type { LightboxItem } from './types';

type Props = {
  items: LightboxItem[];
  current: number;
  label: string;
  onSelect: (index: number) => void;
};

/** Horizontal thumbnail strip of a {@link Lightbox}: a `tablist` of image tabs. */
export function LightboxThumbnails({ items, current, label, onSelect }: Props) {
  const styles = useStyles(createStyles);
  return (
    <ScrollView
      horizontal
      role="tablist"
      aria-label={label}
      contentContainerStyle={styles.thumbnails}
      showsHorizontalScrollIndicator={false}>
      {items.map((entry, index) => (
        <Pressable
          key={`${entry.src}-${index}`}
          role="tab"
          aria-selected={index === current}
          accessibilityState={{ selected: index === current }}
          aria-label={entry.alt}
          onPress={() => onSelect(index)}
          style={[styles.thumbnail, index === current && styles.thumbnailActive]}>
          <Image src={entry.thumbnail ?? entry.src} alt="" style={styles.thumbnailImage} />
        </Pressable>
      ))}
    </ScrollView>
  );
}
