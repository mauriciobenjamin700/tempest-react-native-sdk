import { Pressable, type StyleProp, View, type ViewStyle } from 'react-native';

import { USER_PROFILE_CARD_MESSAGES } from '../../../../services/i18n/messages/settings';
import { type TempestLocale, useTempestText } from '../../../../services/i18n/useTempestText';
import { Avatar } from '../../../../shared/components/ui/Avatar';
import { Badge } from '../../../../shared/components/ui/Badge';
import { Card } from '../../../../shared/components/ui/Card';
import { ThemedText } from '../../../../shared/components/ui/ThemedText';
import { useStyles } from '../../../../shared/hooks/useStyles';
import type { UserProfile } from '../../../../store/preferences';

import { createStyles } from './styles.module';

/** Props of {@link UserProfileCard}. */
export type UserProfileCardProps = {
  /** Profile to show: `displayName`, `avatarUri` and `email`. */
  profile: UserProfile;
  /** Makes the card a button with the edit badge and a chevron. Without it the card is static. */
  onPress?: () => void;
  /** Badge of the edit action. Default: `tempest.userProfileCard.action` ("Editar"). */
  actionLabel?: string;
  /** Line shown when the profile has no e-mail. Default: `tempest.userProfileCard.hint`. */
  hintLabel?: string;
  /** Language of the built-in texts. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
  /** Style of the card. */
  style?: StyleProp<ViewStyle>;
  /** Test id of the pressable (or static) content. */
  testID?: string;
};

/**
 * Card with the stored profile's avatar, name and e-mail; pressable when
 * `onPress` is set, with an edit badge and an accessible name read from
 * `tempest.userProfileCard.editProfileOf`. Without an e-mail the second line
 * shows `hintLabel`.
 *
 * @param props - {@link UserProfileCardProps}.
 * @returns The card.
 *
 * @example
 * const { userProfile } = useUserPreferences();
 * <UserProfileCard profile={userProfile} onPress={openEditor} />
 */
export function UserProfileCard({
  profile,
  onPress,
  actionLabel,
  hintLabel,
  locale,
  style,
  testID,
}: UserProfileCardProps) {
  const styles = useStyles(createStyles);
  const text = useTempestText(USER_PROFILE_CARD_MESSAGES, locale);

  const innerContent = (
    <View style={styles.content}>
      <Avatar name={profile.displayName} uri={profile.avatarUri} size="lg" />

      <View style={styles.textGroup}>
        <ThemedText type="heading" numberOfLines={1}>
          {profile.displayName}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {profile.email?.trim() || (hintLabel ?? text.t('tempest.userProfileCard.hint'))}
        </ThemedText>
      </View>

      {onPress ? (
        <View style={styles.trailing}>
          <Badge label={actionLabel ?? text.t('tempest.userProfileCard.action')} tone="accent" />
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
          accessibilityLabel={text.t('tempest.userProfileCard.editProfileOf', { name: profile.displayName })}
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
