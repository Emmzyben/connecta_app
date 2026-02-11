import React, { createContext, useContext } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import useSendEmail from "./useSendEmail";

// Create Context
const NotificationContext = createContext();
export const useNotification = () => useContext(NotificationContext);

export const NotificationProvider = ({ children }) => {
  const { sendEmail } = useSendEmail();

  // Core function to send notifications
  const sendNotification = async (type, recipientId, payload = {}) => {
    const senderId = await AsyncStorage.getItem("userId");
    if (!senderId || !recipientId) return;

    try {
      // ✅ Push notification
      if (payload.pushToken) {
        const message = {
          to: payload.pushToken,
          sound: "default",
          title: payload.title,
          body: payload.body,
        };

        const response = await fetch("https://exp.host/--/api/v2/push/send", {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Accept-encoding": "gzip, deflate",
            "Content-Type": "application/json",
          },
          body: JSON.stringify(message),
        });

        if (!response.ok) {
          throw new Error("Failed to send push notification");
        }

        console.log("✅ Push notification sent successfully");
      }

      // ✅ Email Notification
      if (payload.email) {
        await sendEmail(
          payload.email,
          payload.title || "New Notification",
          payload.body || ""
        );
        console.log("✅ Email notification sent successfully");
      }
    } catch (err) {
      console.error("❌ Error sending notification:", err.message || err);
    }
  };

  return (
    <NotificationContext.Provider value={{ sendNotification }}>
      {children}
    </NotificationContext.Provider>
  );
};
