import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  StatusBar,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, Smile } from 'lucide-react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useFetchUserById } from '../../hooks/useFetchUserById';
import LoadingIndicator from '../../components/LoadingIndicator';
import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BASE_URL } from '../../config/baseUrl';
import { Shield, Flag } from 'lucide-react-native';


export default function UserProfileScreen() {
  const router = useRouter();
  const { id: userId } = useLocalSearchParams();
  const [selectedPhoto, setSelectedPhoto] = useState(null);

  const handleBlock = async () => {
    Alert.alert(
      "Block User",
      "Are you sure you want to block this user? You won't see them again.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Block",
          style: "destructive",
          onPress: async () => {
            try {
              const token = await AsyncStorage.getItem("token");
              const currentUser = await AsyncStorage.getItem("userId");
              if (!token || !currentUser) return;

              const res = await fetch(`${BASE_URL}/users/${currentUser}/block`, {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ blockUserId: userId }),
              });

              if (res.ok) {
                Alert.alert("Blocked", "User has been blocked.");
                router.replace("/tabs/matches");
              } else {
                Alert.alert("Error", "Failed to block user.");
              }
            } catch (error) {
              console.error(error);
              Alert.alert("Error", "Something went wrong.");
            }
          }
        }
      ]
    );
  };

  const handleReport = () => {
    Alert.alert(
      "Report User",
      "Why are you reporting this user?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Inappropriate Content",
          onPress: () => submitReport("Inappropriate Content")
        },
        {
          text: "Spam",
          onPress: () => submitReport("Spam")
        }
      ]
    );
  };

  const submitReport = async (reason) => {
    try {
      const token = await AsyncStorage.getItem("token");
      const currentUser = await AsyncStorage.getItem("userId");
      if (!token) return;

      const res = await fetch(`${BASE_URL}/users/${userId}/report`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ reporterId: currentUser, reason }),
      });

      if (res.ok) {
        Alert.alert("Reported", "Thank you for your report. We will investigate.");
      } else {
        Alert.alert("Error", "Failed to report user.");
      }
    } catch (error) {
      console.error(error);
      Alert.alert("Error", "Something went wrong.");
    }
  };

  const { userData: user, loading, error } = useFetchUserById(userId);

  function getAge(birthdayString) {
    if (!birthdayString) return 'N/A';
    const [day, month, year] = birthdayString.split('/');
    const birthDate = new Date(`${year}-${month}-${day}`);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const hasHadBirthdayThisYear =
      today.getMonth() > birthDate.getMonth() ||
      (today.getMonth() === birthDate.getMonth() && today.getDate() >= birthDate.getDate());
    if (!hasHadBirthdayThisYear) age--;
    return age;
  }
  if (loading) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#FF6B7A" />
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <ArrowLeft size={24} color="white" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>User Profile</Text>
        </View>

        <View style={styles.loadingContainer}>
          <LoadingIndicator size={120} />
          <Text style={styles.loadingText}>Connecta...</Text>
        </View>

      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#FF6B7A" />
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <ArrowLeft size={24} color="white" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>User Profile</Text>
        </View>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      </View>
    );
  }

  if (!user) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#FF6B7A" />
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <ArrowLeft size={24} color="white" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>User Profile</Text>
        </View>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>User not found</Text>
        </View>
      </View>
    );
  }

  const age = user.birthday ? getAge(user.birthday) : 'N/A';

  return (
    <View style={[styles.container, user.mood?.color ? { backgroundColor: user.mood.color } : {}]}>
      <StatusBar barStyle="light-content" backgroundColor={user.mood?.color || "#FF6B7A"} />
      <View style={[styles.header, { backgroundColor: user.mood?.color || '#FF6B7A' }, user.mood?.color ? { backgroundColor: 'transparent' } : {}]}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <ArrowLeft size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>User Profile</Text>
      </View>

      <ScrollView style={[styles.content, user.mood?.color ? { backgroundColor: 'transparent' } : {}]} showsVerticalScrollIndicator={false}>
        <View style={styles.profileCard}>
          <Image
            source={{
              uri: selectedPhoto
                ? selectedPhoto
                : user.photos && user.photos[0]
                  ? user.photos[0]
                  : 'https://via.placeholder.com/120x120'
            }}
            style={styles.profileImage}
          />
          {user.mood?.label && (
            <View style={{
              position: 'absolute',
              top: 20,
              right: 20,
              backgroundColor: user.mood.color || '#fff',
              paddingHorizontal: 10,
              paddingVertical: 5,
              borderRadius: 20
            }}>
              <Text style={{ color: '#fff', fontWeight: 'bold' }}>{user.mood.label}</Text>
            </View>
          )}
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.photosSection}>
          {user.photos.map((photo, index) => (
            <TouchableOpacity
              key={index}
              onPress={() => setSelectedPhoto(photo)}
            >
              <Image source={{ uri: photo }} style={styles.photoThumbnail} />
            </TouchableOpacity>
          ))}
        </ScrollView>



        <View style={styles.infoSection}>
          <View style={styles.infoSection2}>
            <View style={styles.profileInfo}>
              <Text style={[styles.profileName, user.mood?.color && { color: '#fff' }]}>
                {user.firstName} {user.lastName} ({user.privacy?.showAge ? age : 'N/A'})
              </Text>

              <Text style={[styles.profileStatus, user.mood?.color && { color: '#fff' }]}>
                {user.privacy?.showOnlineStatus
                  ? user.onlineStatus === 'online'
                    ? 'Online'
                    : 'Offline'
                  : ''}
              </Text>

              <Text style={[styles.profileNickname, user.mood?.color && { color: 'rgba(255,255,255,0.8)' }]}>@{user.nickname}</Text>
            </View>


            <TouchableOpacity
              style={styles.editIcon}
              onPress={() => router.push(`/chat/${userId}`)}
            >
              <MaterialIcons name="chat" size={22} color="#fff" style={styles.editIcon} />
            </TouchableOpacity>
          </View>

          {user.mood?.label && (
            <View style={[styles.infoCard, { backgroundColor: '#f8f9fa' }]}>
              <Smile size={20} color={user.mood?.color || "#FF6B7A"} style={styles.infoIcon} />
              <Text style={styles.infoLabel}>Current Mood:</Text>
              <Text style={styles.infoValue}>{user.mood?.label || 'Not set'}</Text>
            </View>
          )}

          <View style={styles.infoCard}>
            <MaterialIcons name="person" size={20} color={user.mood?.color || "#FF6B7A"} style={styles.infoIcon} />
            <Text style={styles.infoLabel}>Gender:</Text>
            <Text style={styles.infoValue}>{user.gender || 'Not specified'}</Text>
          </View>

          <View style={styles.infoCard}>
            <MaterialIcons name="cake" size={20} color={user.mood?.color || "#FF6B7A"} style={styles.infoIcon} />
            <Text style={styles.infoLabel}>Age Preference:</Text>
            <Text style={styles.infoValue}>
              {user?.agePreference || 'Not provided'}
            </Text>
          </View>

          <View style={styles.infoCard1}>
            <View style={styles.infoCard2}>
              <MaterialIcons name="location-on" size={20} color={user.mood?.color || "#FF6B7A"} style={styles.infoIcon} />
              <Text style={styles.infoLabel}>Location:</Text>
            </View>

            <Text style={styles.infoValue}>
              {user.location?.city || 'Not specified'}, {user.location?.state || 'Not specified'}, {user.location?.country || 'Not specified'}
            </Text>
          </View>


        </View>
        <View style={styles.infoSection}>
          <Text style={[styles.sectionTitle, user.mood?.color && { color: '#fff' }]}>Bio</Text>

          <View style={styles.infoCard1}>
            <View style={styles.infoCard2}>
              <MaterialIcons name="info" size={20} color={user.mood?.color || "#FF6B7A"} style={styles.infoIcon} />
              <Text style={styles.infoLabel}>About Me:</Text>
            </View>
            <Text style={styles.infoValue}>
              {user.bio || 'Not specified'}
            </Text>
          </View>
          <View style={styles.infoCard}>
            <MaterialIcons name="height" size={20} color={user.mood?.color || "#FF6B7A"} style={styles.infoIcon} />
            <Text style={styles.infoLabel}>Height:</Text>
            <Text style={styles.infoValue}>
              {user.height || 'Not specified'}
            </Text>
          </View>
          <View style={styles.infoCard}>
            <MaterialIcons name="fitness-center" size={20} color={user.mood?.color || "#FF6B7A"} style={styles.infoIcon} />
            <Text style={styles.infoLabel}>Weight:</Text>
            <Text style={styles.infoValue}>{user.weight || 'Not specified'}</Text>

          </View>


          <View style={styles.infoCard1}>
            <View style={styles.infoCard2}>
              <MaterialIcons name="language" size={20} color={user.mood?.color || "#FF6B7A"} style={styles.infoIcon} />
              <Text style={styles.infoLabel}>Languages I Speak:</Text>
            </View>
            <Text style={styles.infoValue}>{user.languagesISpeak ? user.languagesISpeak.join(', ') : 'Not specified'}</Text>
          </View>

          <View style={styles.infoCard}>
            <MaterialIcons name="public" size={20} color={user.mood?.color || "#FF6B7A"} style={styles.infoIcon} />
            <Text style={styles.infoLabel}>Ethnicity:</Text>
            <Text style={styles.infoValue}>{user.ethnicity || 'Not specified'}</Text>
          </View>
          <View style={styles.infoCard}>
            <MaterialIcons name="self-improvement" size={20} color={user.mood?.color || "#FF6B7A"} style={styles.infoIcon} />
            <Text style={styles.infoLabel}>Beliefs:</Text>
            <Text style={[styles.infoValue, user.mood?.color && { color: '#000' }]}>{user.beliefs || 'Not specified'}</Text>
          </View>
        </View>

        <View style={styles.infoSection}>
          <Text style={[styles.sectionTitle, user.mood?.color && { color: '#fff' }]}>Preferences</Text>

          <View style={styles.infoCard1}>
            <View style={styles.infoCard2}>
              <MaterialIcons name="language" size={20} color={user.mood?.color || "#FF6B7A"} style={styles.infoIcon} />
              <Text style={styles.infoLabel}>Relationship Goals:</Text>
            </View>
            <Text style={styles.infoValue}>{user.relationshipGoals ? user.relationshipGoals.join(', ') : 'Not specified'}</Text>
          </View>



          <View style={styles.infoCard1}>
            <View style={styles.infoCard2}>
              <MaterialIcons name="language" size={20} color={user.mood?.color || "#FF6B7A"} style={styles.infoIcon} />
              <Text style={styles.infoLabel}>Interests:</Text>
            </View>
            <Text style={styles.infoValue}>{user.interests ? user.interests.join(', ') : 'Not specified'}</Text>
          </View>


          <View style={styles.infoCard1}>
            <View style={styles.infoCard2}>
              <MaterialIcons name="location-on" size={20} color={user.mood?.color || "#FF6B7A"} style={styles.infoIcon} />
              <Text style={styles.infoLabel}>Prefered Location:</Text>
            </View>
            <Text style={styles.infoValue}>
              {user.locationPreference.country || 'Not specified'}, {user.locationPreference.state || 'Not specified'}, {user.locationPreference.city || 'Not specified'}</Text>
          </View>
        </View>


        <View style={styles.safetySection}>
          <TouchableOpacity style={styles.blockButton} onPress={handleBlock}>
            <Shield size={20} color="white" style={styles.buttonIcon} />
            <Text style={styles.blockButtonText}>Block User</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.reportButton} onPress={handleReport}>
            <Flag size={20} color="#666" style={styles.buttonIcon} />
            <Text style={styles.reportButtonText}>Report User</Text>
          </TouchableOpacity>
        </View>

      </ScrollView >
    </View >
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'white',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',   // optional
  },
  loadingText: {
    fontSize: 18,
    color: '#FF6B7A',
    fontWeight: '600',
    letterSpacing: 1,
  },

  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  errorText: {
    fontSize: 18,
    color: '#666',
    textAlign: 'center',
  },
  header: {
    paddingTop: 50,
    paddingHorizontal: 20,
    paddingBottom: 20,
    backgroundColor: '#FF6B7A',
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    padding: 5,
    marginRight: 15,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
  },
  content: {
    flex: 1,
    backgroundColor: 'white',
    paddingTop: 0,
  },
  profileCard: {
    alignItems: 'center',
    marginBottom: 5,
  },
  profileImage: {
    width: '100%',
    height: 400,
    marginBottom: 15,
  },
  profileName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  profileNickname: {
    fontSize: 18,
    color: '#666',
    marginBottom: 5,
  },
  profileAge: {
    fontSize: 16,
    color: '#999',
    marginBottom: 20,
  },
  infoSection: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 15,
    padding: 15,
    marginBottom: 10,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  infoCard1: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 15,
    padding: 15,
    marginBottom: 10,
    elevation: 2,
  },
  infoCard2: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'transparent',
    marginBottom: 10,
  },
  infoIcon: {
    marginRight: 8,
  },
  infoLabel: {
    fontWeight: 'bold',
    marginRight: 4,
    color: '#333',
  },
  infoValue: {
    flexShrink: 1,
    color: '#555',
  },

  photosSection: {
    paddingHorizontal: 20,
    marginBottom: 30,
  },
  photoThumbnail: {
    width: 80,
    height: 80,
    borderRadius: 10,
    marginRight: 10,
  }, infoSection2: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  editIcon: {
    padding: 4,
    backgroundColor: '#FF6B7A',
    borderRadius: 50,
  },
  profileStatus: {
    fontSize: 16,
    color: '#28a745',
    marginBottom: 5,
  },
  safetySection: {
    padding: 20,
    marginTop: 10,
    marginBottom: 30,
  },
  blockButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FF4444',
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
  },
  blockButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
  reportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f0f0f0',
    padding: 15,
    borderRadius: 10,
  },
  reportButtonText: {
    color: '#666',
    fontWeight: 'bold',
    fontSize: 16,
  },
  buttonIcon: {
    marginRight: 10,
  },
});

