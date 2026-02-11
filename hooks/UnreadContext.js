import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BASE_URL } from "../config/baseUrl";


const UnreadContext = createContext(0);
const API_BASE_URL = BASE_URL;

export function UnreadProvider({ children }) {
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let intervalId;
    (async () => {
      const userId = await AsyncStorage.getItem('userId');
      if (!userId) return;

      const fetchUnreadCount = async () => {
        try {
          const token = await AsyncStorage.getItem('token');
          if (!token) return;

          const response = await fetch(`${API_BASE_URL}/users/${userId}/unread-count`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          });
          if (!response.ok) throw new Error('Failed to fetch unread count');
          const data = await response.json();
          setUnreadCount(data.unreadCount);
        } catch (error) {
          console.error('Error fetching unread count:', error);
        }
      };

      await fetchUnreadCount();
      intervalId = setInterval(fetchUnreadCount, 30000); // Poll every 30 seconds
    })();

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, []);

  return (
    <UnreadContext.Provider value={unreadCount}>
      {children}
    </UnreadContext.Provider>
  );
}

export function useUnread() {
  return useContext(UnreadContext);
}

export function useUnreadDisplay() {
  const count = useUnread();
  return count > 99 ? '99+' : count.toString();
}
