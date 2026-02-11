import React, { createContext, useContext, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { BASE_URL } from "../config/baseUrl";

const LikesCountContext = createContext(0);
const API_BASE_URL = BASE_URL; 

export function LikesCountProvider({ children }) {
  const [likesCount, setLikesCount] = useState(0);

  useEffect(() => {
    let intervalId;
    (async () => {
      const userId = await AsyncStorage.getItem("userId");
      if (!userId) return;

      const fetchLikesCount = async () => {
        try {
          const token = await AsyncStorage.getItem('token');
          if (!token) return;

          const response = await fetch(`${API_BASE_URL}/users/${userId}/likes-count`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          });
          if (!response.ok) throw new Error('Failed to fetch likes count');
          const data = await response.json();
          setLikesCount(data.likesCount);
        } catch (error) {
          console.error('Error fetching likes count:', error);
        }
      };

      await fetchLikesCount();
      intervalId = setInterval(fetchLikesCount, 30000); // Poll every 30 seconds
    })();

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, []);

  return (
    <LikesCountContext.Provider value={likesCount}>
      {children}
    </LikesCountContext.Provider>
  );
}

export function useLikesCount() {
  return useContext(LikesCountContext);
}

export function useLikesDisplay() {
  const count = useLikesCount();
  return count > 99 ? "99+" : count.toString();
}
