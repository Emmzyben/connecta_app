import React, { createContext, useContext, useState, useEffect } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import { BASE_URL } from "../config/baseUrl";
import { registerForPushNotificationsAsync } from '../config/notifications';

const UserContext = createContext();
export const useUser = () => useContext(UserContext);

const API_BASE_URL = BASE_URL;

export const UserProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const router = useRouter();

  useEffect(() => {
    initializeUser();
  }, []);

  const refetchUser = async () => {
    await initializeUser();
  };


  const initializeUser = async () => {
    try {
      const token = await AsyncStorage.getItem("token");
      if (!token) {
        setLoading(false);
        return;
      }

      const res = await fetch(`${API_BASE_URL}/auth/user`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to fetch user");

      setUser({ ...data.user, token });
      setIsAuthenticated(true);

      try {
        const pushToken = await registerForPushNotificationsAsync();
        if (pushToken && data.user?.pushToken !== pushToken) {
          await updateUserData({ pushToken });
        }
      } catch (err) {
        console.log("Push token refresh failed:", err.message);
      }

    } catch (err) {
      console.error("Init error:", err);
      setError(err.message);
      await AsyncStorage.removeItem("token");
      await AsyncStorage.removeItem("userId");
    } finally {
      setLoading(false);
    }
  };



  // Register
  const register = async (formData) => {
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const contentType = res.headers.get("content-type");
      if (!contentType || !contentType.includes("application/json")) {
        const text = await res.text();
        console.error("Non-JSON response received:", text);
        throw new Error("Server returned a non-JSON response. Please check if the backend is running correctly.");
      }

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      await AsyncStorage.setItem("token", data.token);
      await AsyncStorage.setItem("userId", data.userId);

      try {
        const pushToken = await registerForPushNotificationsAsync();
        if (pushToken) {
          await updateUserData({ pushToken });
        }
      } catch (err) {
        console.log("Push token not available at register:", err.message);
      }

      await initializeUser();
      router.replace("/auth/emailVerify");
      return { success: true };
    } catch (err) {
      setError(err.message);
      return { success: false, error: err.message };
    } finally {
      setLoading(false);
    }
  };


  // Login
  const login = async (email, password) => {
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const contentType = res.headers.get("content-type");
      if (!contentType || !contentType.includes("application/json")) {
        const text = await res.text();
        console.error("Non-JSON response received:", text);
        throw new Error("Server returned a non-JSON response. Please check if the backend is running correctly.");
      }

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      await AsyncStorage.setItem("token", data.token);
      await AsyncStorage.setItem("userId", data.userId);

      try {
        const pushToken = await registerForPushNotificationsAsync();
        if (pushToken) {
          await updateUserData({ pushToken });
        }
      } catch (err) {
        console.log("Push token not available:", err.message);
      }

      await initializeUser();
      router.replace("/tabs");
      return { success: true };
    } catch (err) {
      setError(err.message);
      return { success: false, error: err.message };
    } finally {
      setLoading(false);
    }
  };

  // Update user profile
  const updateUserData = async (updates) => {
    try {
      const token = await AsyncStorage.getItem("token");
      const res = await fetch(`${API_BASE_URL}/auth/user`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(updates),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      await initializeUser();

      return { success: true, user: data.user };
    } catch (err) {
      setError(err.message);
      return { success: false, error: err.message };
    }
  };

  // Delete account
  const deleteAccount = async () => {
    try {
      const token = await AsyncStorage.getItem("token");
      const res = await fetch(`${API_BASE_URL}/auth/user`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Failed to delete account");

      await AsyncStorage.removeItem("token");
      await AsyncStorage.removeItem("userId");
      setUser(null);
      setIsAuthenticated(false);
      return { success: true };
    } catch (err) {
      setError(err.message);
      return { success: false, error: err.message };
    }
  };

  // Logout
  const logout = async () => {
    await AsyncStorage.removeItem("token");
    await AsyncStorage.removeItem("userId");
    setUser(null);
    setIsAuthenticated(false);
    router.replace("/");
  };

  const updateUserMood = async (color, label) => {
    return await updateUserData({ mood: { color, label } });
  };

  const value = {
    user,
    loading,
    error,
    isAuthenticated,
    register,
    login,
    updateUserData,
    deleteAccount,
    logout,
    refetchUser,
    updateUserMood,
  };

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
};
