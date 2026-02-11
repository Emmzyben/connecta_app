import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';

/**
 * Register for push notifications with proper error handling for iOS
 * @returns {Promise<string|null>} Push token or null if failed
 */
export async function registerForPushNotificationsAsync() {
  try {
    // Check if running on physical device
    if (!Device.isDevice) {
      console.log('Push notifications require a physical device - skipping on simulator');
      return null; // Gracefully skip on simulator instead of crashing
    }

    // Get existing permission status
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    // Request permission if not granted
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    // Handle if permission is still not granted
    if (finalStatus !== 'granted') {
      console.log('Push notification permission not granted by user');
      return null; // Don't crash - just return null
    }

    const projectId = '5fabec0a-a925-49cc-b1b4-8060d31d2852';
    if (!projectId) {
      console.error('Project ID not found');
      return null;
    }

    // Get push token
    const pushTokenString = (
      await Notifications.getExpoPushTokenAsync({
        projectId,
      })
    ).data;

    console.log('Push Token registered successfully:', pushTokenString);
    return pushTokenString;

  } catch (error) {
    // Log error but don't crash the app
    console.error('Failed to register for push notifications:', error.message);
    return null; // Graceful fallback
  }
}
