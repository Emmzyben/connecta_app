import React, { useState, useEffect, useRef } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Modal,
  useWindowDimensions,
  Dimensions,
} from 'react-native';
import LoadingIndicator from '../../components/LoadingIndicator';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, Send, Camera, Smile, X, Play } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Video } from 'expo-av';
import { BackHandler } from 'react-native';
import { useNotification } from '../../hooks/NotificationContext';
import * as ImageManipulator from "expo-image-manipulator";
import { BASE_URL } from '../../config/baseUrl';

const API_BASE_URL = BASE_URL;
const { width, height } = Dimensions.get('window');


export default function ChatScreen() {
  const router = useRouter();
  const { id: chatUserId } = useLocalSearchParams();
  const { width, height } = useWindowDimensions(); // Get dimensions safely
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");

  const [chatUser, setChatUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [mediaModalVisible, setMediaModalVisible] = useState(false);
  const [selectedMedia, setSelectedMedia] = useState(null);
  const [currentUserId, setCurrentUserId] = useState(null);
  const flatListRef = useRef(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [hasHitFreeLimit, setHasHitFreeLimit] = useState(false);
  const { sendNotification } = useNotification();
  const [messageQueue, setMessageQueue] = useState([]);
  const [isSending, setIsSending] = useState(false);
  const [isTyping, setIsTyping] = useState(false);

  const handleTyping = async (text = "") => {
    if (typeof text !== "string") {
      text = "";
    }

    setNewMessage(text);

    if (!currentUserId || !chatUserId) return;
    const conversationId = [currentUserId, chatUserId].sort().join("_");

    try {
      const token = await AsyncStorage.getItem('token');
      if (!token) return;

      await fetch(`${API_BASE_URL}/chat/typing/${conversationId}/${currentUserId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ typing: text.trim().length > 0 }),
      });
    } catch (error) {
      console.error('Error updating typing status:', error);
    }
  };

  useEffect(() => {
    if (!currentUserId || !chatUserId) return;

    const conversationId = [currentUserId, chatUserId].sort().join("_");

    const checkTypingStatus = async () => {
      try {
        const token = await AsyncStorage.getItem('token');
        if (!token) return;

        const response = await fetch(`${API_BASE_URL}/chat/typing/${conversationId}/${chatUserId}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (response.ok) {
          const data = await response.json();
          setIsTyping(data.typing === true);
        }
      } catch (error) {
        console.error('Error checking typing status:', error);
      }
    };

    checkTypingStatus();
    const interval = setInterval(checkTypingStatus, 2000);

    return () => clearInterval(interval);
  }, [currentUserId, chatUserId]);

  useEffect(() => {
    return () => {
      if (currentUserId && chatUserId) {
        const conversationId = [currentUserId, chatUserId].sort().join("_");
        // Reset typing status when component unmounts
        handleTyping("");
      }
    };
  }, [currentUserId, chatUserId]);

  useFocusEffect(
    React.useCallback(() => {
      const onBackPress = () => {
        router.back();
        return true;
      };

      const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);

      return () => subscription.remove();
    }, [])
  );

  const handleCloseAndRedirect = (path) => {
    setShowUpgradeModal(false);

    requestAnimationFrame(() => {
      router.push(path);
    });
  };

  // Function to check and update free limit status
  const checkAndUpdateFreeLimit = async () => {
    if (!currentUser || !currentUserId) return false;

    const totalMessages = messages.length;
    const userMessageCount = messages.filter(msg => msg.senderId === currentUserId).length;

    // Check if user has hit free limit (4 messages sent by current user)
    if (!currentUser.isPremium && userMessageCount >= 4 && !hasHitFreeLimit) {
      try {
        const token = await AsyncStorage.getItem('token');
        if (!token) return true; // Assume limit hit if no token

        // Update backend
        await fetch(`${API_BASE_URL}/users/${currentUserId}/freeLimitHit`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ freeLimitHit: true }),
        });

        // Update local state
        setHasHitFreeLimit(true);
        setShowUpgradeModal(true);
        return true; // Free limit hit
      } catch (error) {
        console.error('Error updating free limit:', error);
        setHasHitFreeLimit(true);
        setShowUpgradeModal(true);
        return true; // Assume limit hit on error
      }
    }

    // Reset free limit if user is premium
    if (currentUser.isPremium && hasHitFreeLimit) {
      try {
        const token = await AsyncStorage.getItem('token');
        if (token) {
          await fetch(`${API_BASE_URL}/users/${currentUserId}/freeLimitHit`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ freeLimitHit: false }),
          });
        }
      } catch (error) {
        console.error('Error resetting free limit:', error);
      }

      setHasHitFreeLimit(false);
      setShowUpgradeModal(false);
    }

    return hasHitFreeLimit || (!currentUser.isPremium && userMessageCount >= 4);
  };

  useFocusEffect(
    useCallback(() => {
      let messagesInterval;
      let isMounted = true; // Track if component is mounted

      const fetchToken = async () => {
        const token = await AsyncStorage.getItem('token');
        if (!token) throw new Error('No auth token found');
        return token;
      };

      const fetchUser = async (userId, setter) => {
        if (!isMounted) return; // Don't update if unmounted
        const token = await fetchToken();
        const response = await fetch(`${API_BASE_URL}/chat/user/${userId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (response.ok) {
          const data = await response.json();
          if (isMounted) setter(data);

          // Special handling for currentUser only
          if (setter === setCurrentUser && data.freeLimitHit && isMounted) {
            setHasHitFreeLimit(true);
            setShowUpgradeModal(true);
          }
        }
      };

      const fetchMessages = async (convId) => {
        if (!isMounted) return; // Don't update if unmounted
        try {
          const token = await fetchToken();
          const response = await fetch(`${API_BASE_URL}/chat/messages/${convId}`, {
            headers: { Authorization: `Bearer ${token}` },
          });

          if (response.ok) {
            const messageData = await response.json();
            if (isMounted) setMessages(messageData);
          }
        } catch (err) {
          console.error('Error fetching messages:', err);
        }
      };

      const resetUnreadCount = async (convId, userId) => {
        try {
          const token = await fetchToken();
          await fetch(`${API_BASE_URL}/chat/conversations/${convId}/resetUnread`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ userId }),
          });
        } catch (err) {
          console.error('Error resetting unread count:', err);
        }
      };

      const loadChatData = async () => {
        const userId = await AsyncStorage.getItem('userId');
        if (!userId || !chatUserId) return;

        setCurrentUserId(userId);
        const conversationId = [userId, chatUserId].sort().join("_");

        await fetchUser(userId, setCurrentUser);
        await fetchUser(chatUserId, setChatUser);
        await fetchMessages(conversationId);
        await resetUnreadCount(conversationId, userId);

        // Reduced polling frequency for iOS - 3 seconds instead of 2
        messagesInterval = setInterval(() => {
          if (isMounted) fetchMessages(conversationId);
        }, 3000);
      };

      loadChatData();

      return () => {
        isMounted = false; // Mark as unmounted
        if (messagesInterval) clearInterval(messagesInterval);
      };
    }, [chatUserId])
  );

  // Check free limit whenever messages or user data changes
  useEffect(() => {
    if (currentUser && messages.length > 0) {
      checkAndUpdateFreeLimit();
    }
  }, [messages, currentUser, currentUserId]);

  const sendMessage = async (text = "") => {
    if (typeof text !== "string" || !text.trim() || !currentUserId) return;

    // Check free limit before sending
    const limitHit = await checkAndUpdateFreeLimit();
    if (limitHit) {
      setShowUpgradeModal(true);
      return;
    }

    const conversationId = [currentUserId, chatUserId].sort().join("_");

    // Reset typing status
    await handleTyping("");

    setNewMessage("");
    setMessageQueue((prev) => [
      ...prev,
      { text: text.trim(), timestamp: Date.now() },
    ]);
  };

  // Effect to process the queue
  useEffect(() => {
    if (!isSending && messageQueue.length > 0) {
      processQueue();
    }
  }, [messageQueue, isSending]);

  const processQueue = async () => {
    if (messageQueue.length === 0) return;

    setIsSending(true);
    const nextMessage = messageQueue[0];
    const conversationId = [currentUserId, chatUserId].sort().join("_");

    try {
      const token = await AsyncStorage.getItem('token');
      if (!token) return;

      const response = await fetch(`${API_BASE_URL}/chat/messages/${conversationId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          text: nextMessage.text,
          senderId: currentUserId,
          receiverId: chatUserId,
          type: "text",
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to send message');
      }

      const result = await response.json();

      // Trigger notification
      try {
        await sendNotification("message", chatUserId, {
          title: "New Message",
          body: `${currentUser?.firstName || "Someone"} sent you a message 💬`,
          email: chatUser?.email,
          pushToken: chatUser?.pushToken,
        });
      } catch (err) {
        console.log("Notification failed, but message still sent:", err);
      }

      // Scroll to bottom
      requestAnimationFrame(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      });

      // Remove the sent message from the queue
      setMessageQueue((prev) => prev.slice(1));
    } catch (err) {
      console.error("Failed to send queued message:", err);
      Alert.alert("Error", "Failed to send message");
    } finally {
      setIsSending(false);
    }
  };

  const pickMedia = async (mediaType) => {
    // Check free limit before uploading media
    const limitHit = await checkAndUpdateFreeLimit();
    if (limitHit) {
      setShowUpgradeModal(true);
      return;
    }

    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permissionResult.granted) {
        Alert.alert('Permission Required', 'Permission to access media library is required.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: mediaType === 'image' ? ImagePicker.MediaTypeOptions.Images : ImagePicker.MediaTypeOptions.Videos,
        allowsEditing: true,
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        await uploadMedia(result.assets[0], mediaType);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to pick media');
      console.error(error);
    }
  };

  const takePhoto = async () => {
    // Check free limit before taking photo
    const limitHit = await checkAndUpdateFreeLimit();
    if (limitHit) {
      setShowUpgradeModal(true);
      return;
    }

    try {
      const permissionResult = await ImagePicker.requestCameraPermissionsAsync();
      if (!permissionResult.granted) {
        Alert.alert('Permission Required', 'Permission to access camera is required.');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        await uploadMedia(result.assets[0], 'image');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to take photo');
      console.error(error);
    }
  };

  const uploadMedia = async (mediaAsset, mediaType) => {
    if (!currentUserId) return;

    setUploading(true);
    setUploadProgress(0);

    try {
      const token = await AsyncStorage.getItem("token");
      if (!token) throw new Error("Missing user token");

      const conversationId = [currentUserId, chatUserId].sort().join("_");
      const fileName = `${Date.now()}_${mediaAsset.fileName || "media"}`;

      const Jwt = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySW5mb3JtYXRpb24iOnsiaWQiOiJjZTNhMTI1ZC04NDI2LTRjZmEtOGNhOC1lZDE3ODc0OGFlMjkiLCJlbWFpbCI6ImNvbm5lY3RhZGF0aW5nMjAyNUBnbWFpbC5jb20iLCJlbWFpbF92ZXJpZmllZCI6dHJ1ZSwicGluX3BvbGljeSI6eyJyZWdpb25zIjpbeyJkZXNpcmVkUmVwbGljYXRpb25Db3VudCI6MSwiaWQiOiJGUkExIn0seyJkZXNpcmVkUmVwbGljYXRpb25Db3VudCI6MSwiaWQiOiJOWUMxIn1dLCJ2ZXJzaW9uIjoxfSwibWZhX2VuYWJsZWQiOmZhbHNlLCJzdGF0dXMiOiJBQ1RJVkUifSwiYXV0aGVudGljYXRpb25UeXBlIjoic2NvcGVkS2V5Iiwic2NvcGVkS2V5S2V5IjoiZTEwOTVkNGQ3N2Q2ZmM2NzZiNjUiLCJzY29wZWRLZXlTZWNyZXQiOiJiNjVhOTM1NmNmMGJiODdkMzhlNzk5MjBiNmVhOWUxZjI1NmY5MjFkN2NiMzA3NTcwOGMyYTNkNGM3MzFhYTgyIiwiZXhwIjoxNzg1NDg5NTY3fQ.0JOAowEvWKOAmo6TTArCt3nOu-QOgnTE9YL9Uy2QDYs"; // Replace with actual token
      const pinataJWT = `Bearer ${Jwt}`;

      let fileUri = mediaAsset.uri;
      let mime = mediaAsset.mimeType || (mediaType === "image" ? "image/jpeg" : "video/mp4");
      let name = fileName;

      if (mediaType === "image") {
        const compressed = await ImageManipulator.manipulateAsync(
          mediaAsset.uri,
          [{ resize: { width: 800 } }],
          { compress: 0.6, format: ImageManipulator.SaveFormat.JPEG }
        );
        fileUri = compressed.uri.startsWith("file://") ? compressed.uri : `file://${compressed.uri}`;
        mime = "image/jpeg";
        if (!name.endsWith(".jpg")) name += ".jpg";
      } else {
        fileUri = fileUri.startsWith("file://") ? fileUri : `file://${fileUri}`;
        mime = "video/mp4";
        if (!/\.(mp4)$/i.test(name)) name += ".mp4";
      }

      const formDataUpload = new FormData();
      formDataUpload.append("file", { uri: fileUri, name, type: mime });

      // Pinata upload
      const responseText = await sendXmlHttpRequest(
        "https://api.pinata.cloud/pinning/pinFileToIPFS",
        formDataUpload,
        pinataJWT,
        (loaded, total) => {
          if (total) setUploadProgress(Math.round((loaded / total) * 100));
        }
      );

      const json = JSON.parse(responseText);
      if (!json.IpfsHash) throw new Error("Upload failed: no IPFS hash returned");

      const mediaUrl = `https://yellow-impossible-catshark-848.mypinata.cloud/ipfs/${json.IpfsHash}`;

      const timestamp = Date.now();
      // Send message to backend
      await fetch(`${API_BASE_URL}/chat/messages/${conversationId}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          text: null,
          senderId: currentUserId,
          receiverId: chatUserId,
          timestamp,
          type: mediaType,
          mediaUrl,
          mediaFileName: name,
        }),
      });

      requestAnimationFrame(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      });

      setUploading(false);
      setUploadProgress(0);
    } catch (error) {
      console.error("Upload error:", error);
      Alert.alert("Error", error.message || "Failed to upload media");
      setUploading(false);
    }
  };

  const sendXmlHttpRequest = (url, formData, authToken, onProgress) => {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", url);
      xhr.setRequestHeader("Authorization", authToken);

      // progress callback
      if (xhr.upload && typeof onProgress === "function") {
        xhr.upload.onprogress = (e) => onProgress(e.loaded, e.total);
      }

      xhr.onreadystatechange = () => {
        if (xhr.readyState === 4) {
          if (xhr.status >= 200 && xhr.status < 300) {
            resolve(xhr.responseText);
          } else {
            reject(new Error(xhr.responseText || `HTTP ${xhr.status}`));
          }
        }
      };
      xhr.onerror = () => reject(new Error("Network error"));
      xhr.send(formData);
    });
  };

  const openMediaModal = (media) => {
    setSelectedMedia(media);
    setMediaModalVisible(true);
  };

  const showMediaOptions = () => {
    Alert.alert('Share Media', 'Choose an option', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Take Photo', onPress: takePhoto },
      { text: 'Choose Photo', onPress: () => pickMedia('image') },
      { text: 'Choose Video', onPress: () => pickMedia('video') },
    ]);
  };

  const renderMessage = ({ item }) => {
    const isMyMessage = item.senderId === currentUserId;
    const messageTime = new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const renderMessageContent = () => {
      switch (item.type) {
        case 'image':
          return (
            <TouchableOpacity onPress={() => openMediaModal(item)}>
              <Image source={{ uri: item.mediaUrl }} style={styles.messageImage} resizeMode="cover" />
              <Text style={[styles.messageTime, isMyMessage ? styles.myMessageTime : styles.otherMessageTime]}>{messageTime}</Text>
            </TouchableOpacity>
          );
        case 'video':
          return (
            <TouchableOpacity onPress={() => openMediaModal(item)} style={styles.videoContainer}>
              <Video
                source={{ uri: item.mediaUrl }}
                style={styles.messageImage}
                resizeMode="cover"
                isMuted
                shouldPlay={false}
                useNativeControls={false}
              />
              <View style={styles.playButton}><Play size={24} color="white" /></View>
              <Text style={[styles.messageTime, isMyMessage ? styles.myMessageTime : styles.otherMessageTime]}>
                {messageTime}
              </Text>
            </TouchableOpacity>
          );

        default:
          return (
            <>
              <Text style={[styles.messageText, isMyMessage ? styles.myMessageText : styles.otherMessageText]}>{item.text}</Text>
              <Text style={[styles.messageTime, isMyMessage ? styles.myMessageTime : styles.otherMessageTime]}>{messageTime}</Text>
            </>
          );
      }
    };

    return (
      <View style={[styles.messageContainer, isMyMessage ? styles.myMessageContainer : styles.otherMessageContainer]}>
        {!isMyMessage && <Image source={{ uri: chatUser?.photos?.[0] || 'https://via.placeholder.com/30x30' }} style={styles.messageAvatar} />}
        <View style={[styles.messageBubble, isMyMessage ? styles.myMessageBubble : styles.otherMessageBubble]}>
          {renderMessageContent()}
        </View>
      </View>
    );
  };

  const renderHeader = () => (
    <View style={styles.header}>
      <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
        <ArrowLeft size={24} color="white" />
      </TouchableOpacity>
      <TouchableOpacity
        style={styles.headerUserInfo}
        onPress={() => router.push(`/user/${chatUserId}`)}
      >
        <Image source={{ uri: chatUser?.photos?.[0] || 'https://via.placeholder.com/40x40' }} style={styles.headerAvatar} />
        <View>
          <Text style={styles.headerName}>{chatUser?.firstName} {chatUser?.lastName} </Text>
          <Text style={styles.headerStatus}>
            {chatUser?.privacy?.showOnlineStatus
              ? chatUser.onlineStatus === 'online'
                ? 'Online'
                : 'Offline'
              : 'Unknown'}
          </Text>
        </View>
      </TouchableOpacity>
    </View>
  );

  const renderInputArea = () => {
    // Check if user can send messages
    const canSendMessage = !hasHitFreeLimit && (currentUser?.isPremium || messages.filter(msg => msg.senderId === currentUserId).length < 4);

    return (
      <View style={styles.inputContainer}>
        <TextInput
          style={[styles.textInput, !canSendMessage && styles.textInputDisabled]}
          placeholder={canSendMessage ? "Type a message..." : "Upgrade to continue chatting"}
          value={newMessage}
          onChangeText={handleTyping}
          multiline
          editable={canSendMessage}
        />
        <TouchableOpacity
          style={[styles.attachButton, !canSendMessage && styles.attachButtonDisabled]}
          onPress={canSendMessage ? showMediaOptions : undefined}
          disabled={!canSendMessage}
        >
          <Camera size={24} color={canSendMessage ? "#999" : "#ccc"} />
        </TouchableOpacity>
        <TouchableOpacity
          style={newMessage?.trim() && canSendMessage ? styles.sendButtonActive : styles.sendButtonInactive}
          onPress={() => sendMessage(newMessage)}
          disabled={!newMessage?.trim() || loading || !canSendMessage}
        >
          <Send size={30} color="white" />
        </TouchableOpacity>
      </View>
    );
  };

  const renderMediaModal = () => (
    <Modal
      visible={mediaModalVisible && selectedMedia !== null}
      transparent
      onRequestClose={() => setMediaModalVisible(false)}
    >
      <View style={[styles.modalContainer, { marginTop: 90 }]}>
        <TouchableOpacity style={styles.modalCloseButton} onPress={() => setMediaModalVisible(false)}>
          <X size={30} color="white" />
        </TouchableOpacity>

        {selectedMedia?.type === 'image' ? (
          <Image source={{ uri: selectedMedia.mediaUrl }} style={styles.modalImage} resizeMode="contain" />
        ) : selectedMedia?.type === 'video' ? (
          <Video
            source={{ uri: selectedMedia.mediaUrl }}
            style={styles.modalImage}
            useNativeControls
            resizeMode="contain"
            shouldPlay
          />
        ) : null}
      </View>
    </Modal>
  );

  const renderUploadProgress = () => uploading && (
    <View style={styles.uploadContainer}>
      <LoadingIndicator size={40} />
      <Text style={styles.uploadText}>Uploading... {uploadProgress}%</Text>
    </View>
  );

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      {renderHeader()}
      <FlatList
        ref={flatListRef}
        data={messages}
        renderItem={renderMessage}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.messagesList}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>No messages yet</Text>
            <Text style={styles.emptyStateSubtext}>Start the conversation 🎉</Text>
          </View>
        }
      />

      {isTyping && (
        <Text style={{ fontStyle: 'italic', color: 'gray', marginLeft: 15, marginBottom: 5 }}>
          {chatUser?.firstName || 'Someone'} is typing...
        </Text>
      )}

      {!showUpgradeModal && renderInputArea()}

      {renderUploadProgress()}
      {renderMediaModal()}
      <Modal
        visible={showUpgradeModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowUpgradeModal(false)}
      >
        <View style={{
          flex: 1,
          backgroundColor: 'rgba(0,0,0,0.6)',
          justifyContent: 'center',
          alignItems: 'center',
          padding: 20,
        }}>
          <View style={{
            backgroundColor: 'white',
            padding: 20,
            borderRadius: 12,
            alignItems: 'center'
          }}>
            <Text style={{ fontSize: 20, fontWeight: 'bold', marginBottom: 10 }}>Upgrade to Premium</Text>
            <Text style={{ fontSize: 16, color: '#666', marginBottom: 20, textAlign: 'center' }}>
              You've reached the free chat limit (4 messages). Please upgrade to continue chatting.
            </Text>
            <TouchableOpacity
              style={{
                backgroundColor: '#FF6B7A',
                paddingHorizontal: 20,
                paddingVertical: 12,
                borderRadius: 25,
              }}
              onPress={() => handleCloseAndRedirect('/settings/subscription')}
            >
              <Text style={{ color: 'white', fontWeight: 'bold' }}>Upgrade Now</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={{
                backgroundColor: '#b4b4b4ff',
                paddingHorizontal: 20,
                paddingVertical: 12,
                borderRadius: 25,
                marginTop: 10,
              }}
              onPress={() => handleCloseAndRedirect('/tabs/conversations')}
            >
              <Text style={{ color: 'white', fontWeight: 'bold' }}>Back</Text>
            </TouchableOpacity>

          </View>
        </View>
      </Modal>

    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FF6B7A',
    paddingTop: 50,
    paddingHorizontal: 15,
    paddingBottom: 15,
  },
  backButton: {
    padding: 5,
    marginRight: 10,
  },
  headerUserInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
  },
  headerTextContainer: {
    flex: 1,
  },
  headerName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
  },
  headerStatus: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  headerButton: {
    padding: 5,
  },
  messagesContainer: {
    flex: 1,
  },
  messagesList: {
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  messageContainer: {
    flexDirection: 'row',
    marginVertical: 4,
    alignItems: 'flex-end',
  },
  myMessageContainer: {
    justifyContent: 'flex-end',
  },
  otherMessageContainer: {
    justifyContent: 'flex-start',
  },
  messageAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    marginRight: 8,
    marginBottom: 2,
  },
  messageBubble: {
    maxWidth: '75%',
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 20,
  },
  myMessageBubble: {
    backgroundColor: '#FF6B7A',
    borderBottomRightRadius: 5,
  },
  otherMessageBubble: {
    backgroundColor: 'white',
    borderBottomLeftRadius: 5,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1,
  },
  messageText: {
    fontSize: 16,
    lineHeight: 20,
  },
  myMessageText: {
    color: 'white',
  },
  otherMessageText: {
    color: '#333',
  },
  messageTime: {
    fontSize: 11,
    marginTop: 4,
  },
  myMessageTime: {
    color: 'rgba(255, 255, 255, 0.7)',
    textAlign: 'right',
  },
  otherMessageTime: {
    color: '#999',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 15,
    paddingVertical: 10,
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    marginBottom: 40
  },
  emojiButton: {
    padding: 8,
    marginRight: 5,
  },
  textInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 10,
    fontSize: 16,
    maxHeight: 100,
    marginHorizontal: 5,
  },
  textInputDisabled: {
    backgroundColor: '#f5f5f5',
    color: '#999',
  },
  attachButton: {
    padding: 8,
  },
  attachButtonDisabled: {
    opacity: 0.5,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  sendButtonActive: {
    backgroundColor: '#FF6B7A',
    marginBottom: 5
  },
  sendButtonInactive: {
    backgroundColor: '#ccc',
    marginBottom: 5
  },
  messageImage: {
    width: 200,
    height: 150,
    borderRadius: 10,
    marginBottom: 5,
  },
  mediaBubble: {
    padding: 5,
  },
  videoContainer: {
    position: 'relative',
  },
  playButton: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: [{ translateX: -12 }, { translateY: -12 }],
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    borderRadius: 20,
    padding: 8,
  },
  uploadContainer: {
    backgroundColor: 'white',
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  uploadContent: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  uploadText: {
    marginLeft: 10,
    fontSize: 14,
    color: '#666',
  },
  progressBar: {
    height: 4,
    backgroundColor: '#f0f0f0',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#FF6B7A',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCloseButton: {
    position: 'absolute',
    top: 50,
    right: 20,
    zIndex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 20,
    padding: 10,
  },
  modalImage: {
    width: width * 0.9,
    height: height * 0.7,
  },
  modalVideoContainer: {
    position: 'relative',
  },
  modalPlayButton: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: [{ translateX: -25 }, { translateY: -25 }],
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    borderRadius: 35,
    padding: 15,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyStateText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
    textAlign: 'center',
  },
  emptyStateSubtext: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
});