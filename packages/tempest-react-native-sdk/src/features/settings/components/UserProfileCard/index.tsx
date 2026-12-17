import { Pressable, type StyleProp, View, type ViewStyle } from 'react-native';

import { Avatar } from '../../../../shared/components/ui/Avatar';
import { Badge } from '../../../../shared/components/ui/Badge';
import { Card } from '../../../../shared/components/ui/Card';
import { ThemedText } from '../../../../shared/components/ui/ThemedText';
import { useStyles } from '../../../../shared/hooks/useStyles';
import type { UserProfile } from '../../../../store/preferences';

import { createStyles } from './styles.module';

export type UserProfileCardProps = {
  profile: UserProfile;
  onPress?: () => void;
  actionLabel?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export function UserProfileCard({
  profile,
  onPress,
  actionLabel = 'Editar',
  style,
  testID,
}: UserProfileCardProps) {
  const styles = useStyles(createStyles);

  const innerContent = (
    <View style={styles.content}>
      <Avatar name={profile.displayName} uri={profile.avatarUri} size="lg" />

      <View style={styles.textGroup}>
        <ThemedText type="heading" numberOfLines={1}>
          {profile.displayName}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {profile.email?.trim() || 'Toque para configurar seu perfil'}
        </ThemedText>
      </View>

      {onPress ? (
        <View style={styles.trailing}>
          <Badge label={actionLabel} tone="accent" />
          <ThemedText type="small" themeColor="textMuted" style={styles.chevron}>
            ›
          </ThemedText>
        </View>
      ) : null}
    </View>
  );

  return (
    <Card variant="elevated" padding="none" style={[styles.card, style]}>
      {onPress ? (
        <Pressable
          testID={testID}
          accessibilityRole="button"
          accessibilityLabel={`Editar perfil de ${profile.displayName}`}
          onPress={onPress}
          style={({ pressed }) => pressed && styles.pressed}>
          {innerContent}
        </Pressable>
      ) : (
        <View testID={testID}>{innerContent}</View>
      )}
    </Card>
  );
}
