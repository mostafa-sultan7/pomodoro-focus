import Constants from 'expo-constants';
import React from 'react';
import { Linking } from 'react-native';

import { Card, Divider, ListRow, SectionHeader } from '@/components/ui';

/** Store-required links: privacy policy (with contact details) and app version. */
export const PRIVACY_POLICY_URL = 'https://mostafa-sultan7.github.io/apps-privacy/com.mostafasultan.pomodorofocus/';

export function AboutSection() {
  const version = Constants.expoConfig?.version ?? '1.0.0';
  return (
    <>
      <SectionHeader title="About" />
      <Card>
        <ListRow
          title="Privacy policy"
          subtitle="How your data is handled, and how to contact us"
          icon="shield-checkmark-outline"
          chevron
          onPress={() => Linking.openURL(PRIVACY_POLICY_URL)}
        />
        <Divider />
        <ListRow title="Version" icon="information-circle-outline" rightText={version} />
      </Card>
    </>
  );
}
