import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import useOnlineStatus from '../hooks/useOnlineStatus';
import useNetworkStatus from '../hooks/useNetworkStatus';
import NoNetworkScreen from '../components/NoNetworkScreen';
import React, { useEffect, useState ,useRef} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { UnreadProvider } from '../hooks/UnreadContext';
import { LikesCountProvider } from "../hooks/LikesCountContext";
import { NotificationProvider } from "../hooks/NotificationContext";
import { UserProvider, useUser } from "../hooks/UserContext";
import * as Notifications from 'expo-notifications';

function AppContent() {
  const { user } = useUser();
  const { isOnline } = useNetworkStatus();

  useOnlineStatus(user?.id);

  const notificationListener = useRef();
  const responseListener = useRef();

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
    }),
  });

  useEffect(() => {
    notificationListener.current = Notifications.addNotificationReceivedListener(notification => {
      console.log('Notification received:', notification);
    });

    responseListener.current = Notifications.addNotificationResponseReceivedListener(response => {
      console.log('Notification response:', response);
    });

    return () => {
      Notifications.removeNotificationSubscription(notificationListener.current);
      Notifications.removeNotificationSubscription(responseListener.current);
    };
  }, []);

  if (!isOnline) {
    return <NoNetworkScreen />;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="auth/signin" />
      <Stack.Screen name="auth/signup" />
      <Stack.Screen name="auth/emailVerify" />
      <Stack.Screen name="auth/forgot-password" />
      <Stack.Screen name="notification/index" />
      <Stack.Screen name="onboarding/index" />
      <Stack.Screen name="tabs" />
      <Stack.Screen name="chat/[id]" />
      <Stack.Screen name="settings/index" />
      <Stack.Screen name="settings/account-security" />
      <Stack.Screen name="settings/help-support" />
      <Stack.Screen name="settings/subscription" />
      <Stack.Screen name="user/[id]" />
      <Stack.Screen name="edit-profile/[id]" />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <UserProvider>
      <NotificationProvider>
        <LikesCountProvider>
          <UnreadProvider>
            <AppContent />
            <StatusBar style="auto" />
          </UnreadProvider>
        </LikesCountProvider>
      </NotificationProvider>
    </UserProvider>
  );
}
