import { useEffect } from "react";
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BASE_URL } from "../config/baseUrl";

const API_BASE_URL = BASE_URL;

const useOnlineStatus = (userId) => {
  useEffect(() => {
    if (!userId) return;

    const updateOnlineStatus = async (status) => {
      try {
        const token = await AsyncStorage.getItem('token');
        if (!token) return;

        const response = await fetch(`${API_BASE_URL}/users/${userId}/online-status`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ onlineStatus: status }),
        });

        if (!response.ok) {
          console.error('Failed to update online status');
        }
      } catch (error) {
        console.error('Error updating online status:', error);
      }
    };

    // Set user online on mount
    updateOnlineStatus('online');

    // Set user offline on unmount
    return () => {
      updateOnlineStatus('offline');
    };
  }, [userId]);
};

export default useOnlineStatus;
