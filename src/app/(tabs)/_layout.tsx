import { Tabs } from 'expo-router';
import React from 'react';

import { tabIcon, useTabOptions } from '@/components/AppProviders';

export default function TabsLayout() {
  const options = useTabOptions();
  return (
    <Tabs screenOptions={options}>
      <Tabs.Screen name="index" options={{ title: 'Focus', tabBarLabel: 'Timer', tabBarIcon: tabIcon('timer') }} />
      <Tabs.Screen name="history" options={{ title: 'Focus History', tabBarLabel: 'History', tabBarIcon: tabIcon('time') }} />
      <Tabs.Screen name="stats" options={{ title: 'Statistics', tabBarLabel: 'Stats', tabBarIcon: tabIcon('stats-chart') }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings', tabBarIcon: tabIcon('settings') }} />
    </Tabs>
  );
}
