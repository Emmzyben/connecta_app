import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  StatusBar,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Settings, LogOut, Smile, ChevronRight } from 'lucide-react-native';
import { Modal } from 'react-native';
import * as Progress from 'react-native-progress';
import { useUser } from '../../hooks/UserContext';
import LoadingIndicator from '../../components/LoadingIndicator';

export default function ProfileScreen() {
  const router = useRouter();
  const { user, logout, loading, updateUserMood } = useUser();
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [moodModalVisible, setMoodModalVisible] = useState(false);

  const moods = [
    { label: 'Happy', color: '#FFD700' },
    { label: 'Excited', color: '#FF8C00' },
    { label: 'Chill', color: '#9370DB' },
    { label: 'Romantic', color: '#FF69B4' },
    { label: 'Focused', color: '#1E90FF' },
    { label: 'Tired', color: '#708090' },
  ];

  const handleMoodSelect = async (mood) => {
    await updateUserMood(mood.color, mood.label);
    setMoodModalVisible(false);
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <LoadingIndicator size={120} />
      </View>
    );
  }

  if (!user) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>No user data available</Text>
      </View>
    );
  }

  const completionRate =
    user.profileCompleted === 'incomplete' ? 0.5 : 1;

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        onPress: async () => {
          await logout(); // ✅ call context logout
        },
      },
    ]);
  };

  function getAge(birthdayString) {
    const [day, month, year] = birthdayString.split('/');
    const birthDate = new Date(`${year}-${month}-${day}`);
    const today = new Date();

    let age = today.getFullYear() - birthDate.getFullYear();
    const hasHadBirthdayThisYear =
      today.getMonth() > birthDate.getMonth() ||
      (today.getMonth() === birthDate.getMonth() &&
        today.getDate() >= birthDate.getDate());

    if (!hasHadBirthdayThisYear) age--;

    return age;
  }

  const age = user.birthday ? getAge(user.birthday) : 'N/A';


  return (
    <View style={[styles.container, user.mood?.color ? { backgroundColor: user.mood.color } : {}]}>
      <StatusBar barStyle="light-content" backgroundColor={user.mood?.color || "#FF6B7A"} />
      <View style={[styles.header, { backgroundColor: user.mood?.color || '#FF6B7A' }, user.mood?.color ? { backgroundColor: 'transparent' } : {}]}>
        <Text style={styles.headerTitle}>Profile</Text>
        <TouchableOpacity
          style={styles.settingsButton}
          onPress={() => router.push('/settings')}
        >
          <Settings size={24} color="white" />
        </TouchableOpacity>
      </View>

      {completionRate < 1 && (
        <TouchableOpacity style={styles.completionSection} onPress={() => router.push(`/edit-profile/${user.id}`)} >
          <Progress.Circle
            size={60}
            progress={completionRate}
            showsText={true}
            formatText={() => `${Math.round(completionRate * 100)}%`}
            color="#FF6B7A"
            unfilledColor="#f0f0f0"
            borderWidth={0}
            thickness={5}
            textStyle={{ fontSize: 12 }}
          />

          <View style={styles.completionTextContainer}>
            <Text style={styles.completionTitle}>Complete your profile</Text>
            <Text style={styles.completionSubText}>
              Click to complete your profile to experience the best dating experience and better matches
            </Text>
          </View>
        </TouchableOpacity>
      )}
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
                {user.firstName} {user.lastName} ({age})
              </Text>
              <Text style={[styles.profileNickname, user.mood?.color && { color: 'rgba(255,255,255,0.8)' }]}>@{user.nickname}</Text>
            </View>


            <TouchableOpacity
              style={styles.editIcon}
              onPress={() => router.push(`/edit-profile/${user.id}`)}
            >
              <MaterialIcons name="edit" size={22} color="#fff" style={styles.editIcon} />
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[styles.infoCard, { backgroundColor: '#fbfbfb', borderStyle: 'dashed', borderWidth: 1, borderColor: user.mood?.color || '#FF6B7A' }]}
            onPress={() => setMoodModalVisible(true)}
          >
            <Smile size={24} color={user.mood?.color || "#FF6B7A"} style={styles.infoIcon} />
            <View style={{ flex: 1 }}>
              <Text style={styles.infoLabel}>Daily Mood:</Text>
              <Text style={styles.infoValue}>{user.mood?.label || 'Set your mood'}</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <Text style={{ fontSize: 10, color: user.mood?.color || '#FF6B7A', fontWeight: 'bold' }}>CHANGE</Text>
              <ChevronRight size={18} color={user.mood?.color || "#FF6B7A"} />
            </View>
          </TouchableOpacity>
          <View style={styles.infoCard}>
            <MaterialIcons name="email" size={20} color={user.mood?.color || "#FF6B7A"} style={styles.infoIcon} />
            <Text style={styles.infoLabel}>Email:</Text>
            <Text style={styles.infoValue}>{user.email}</Text>
          </View>
          <View style={styles.infoCard}>
            <MaterialIcons name="phone" size={20} color={user.mood?.color || "#FF6B7A"} style={styles.infoIcon} />
            <Text style={styles.infoLabel}>Phone:</Text>
            <Text style={styles.infoValue}>{user.phoneNumber || 'Not provided'}</Text>
          </View>
          <View style={styles.infoCard}>
            <MaterialIcons name="person" size={20} color={user.mood?.color || "#FF6B7A"} style={styles.infoIcon} />
            <Text style={styles.infoLabel}>Gender:</Text>
            <Text style={styles.infoValue}>{user.gender || 'Not specified'}</Text>
          </View>
          <View style={styles.infoCard}>
            <MaterialIcons name="people" size={20} color={user.mood?.color || "#FF6B7A"} style={styles.infoIcon} />
            <Text style={styles.infoLabel}>Gender Preferred:</Text>
            <Text style={styles.infoValue}>{user.genderPreferred || 'Not specified'}</Text>
          </View>
          <View style={styles.infoCard1}>
            <View style={styles.infoCard2}>
              <MaterialIcons name="location-on" size={20} color={user.mood?.color || "#FF6B7A"} style={styles.infoIcon} />
              <Text style={styles.infoLabel}>Preferred Location:</Text>
            </View>
            <Text style={styles.infoValue}>{user.locationPreference.country || 'Not specified'}, {user.locationPreference.state || 'Not specified'}, {user.locationPreference.city || 'Not specified'}</Text>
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


          <View style={styles.infoCard}>
            <MaterialIcons name="cake" size={20} color={user.mood?.color || "#FF6B7A"} style={styles.infoIcon} />
            <Text style={styles.infoLabel}>Age Preference:</Text>
            <Text style={styles.infoValue}>{user.agePreference || 'Not specified'}</Text>

          </View>
        </View>



        <TouchableOpacity style={[styles.logoutButton, { backgroundColor: user.mood?.color || '#FF6B7A' }]} onPress={handleLogout}>
          <LogOut size={20} color="white" />
          <Text style={styles.logoutButtonText}>Logout</Text>
        </TouchableOpacity>
      </ScrollView>

      <Modal
        animationType="slide"
        transparent={true}
        visible={moodModalVisible}
        onRequestClose={() => setMoodModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>How are you feeling?</Text>
            <View style={styles.moodGrid}>
              {moods.map((mood) => (
                <TouchableOpacity
                  key={mood.label}
                  style={[styles.moodItem, { backgroundColor: mood.color }]}
                  onPress={() => handleMoodSelect(mood)}
                >
                  <Text style={styles.moodLabel}>{mood.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => setMoodModalVisible(false)}
            >
              <Text style={styles.closeButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View >
  );
}

const styles = StyleSheet.create({
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    borderRadius: 10,
    padding: 15,
    marginBottom: 10,
  },
  infoCard1: {
    backgroundColor: '#f8f9fa',
    borderRadius: 10,
    padding: 15,
    marginBottom: 10,
  },
  infoCard2: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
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

  container: {
    flex: 1,
    backgroundColor: 'white',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 18,
    color: '#666',
  },

  header: {
    paddingTop: 50,
    paddingHorizontal: 20,
    paddingBottom: 20,
    backgroundColor: '#FF6B7A',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: 'white',
  },
  settingsButton: {
    padding: 5,
  },
  content: {
    flex: 1,
    backgroundColor: 'white',
    paddingTop: 0,
  },
  profileCard: {
    alignItems: 'center',
    marginBottom: 20,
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
  completionSection: {
    width: '100%',
    alignItems: 'center',
  },
  completionSection: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#fff',
    borderRadius: 10,
    elevation: 2,
    marginHorizontal: 16,
    marginBottom: 10,
  },

  completionTextContainer: {
    flex: 1,
    marginLeft: 16,
  },

  completionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },

  completionSubText: {
    fontSize: 13,
    color: '#666',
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


  photosSection: {
    paddingHorizontal: 20,
    marginBottom: 30,
  },
  photoThumbnail: {
    width: 80,
    height: 80,
    borderRadius: 10,
    marginRight: 10,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FF6B7A',
    paddingVertical: 15,
    marginHorizontal: 20,
    borderRadius: 10,
    marginBottom: 30,
  },
  logoutButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 10,
  },
  infoSection2: {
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '80%',
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    elevation: 5,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20,
    color: '#333',
  },
  moodGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
    marginBottom: 20,
  },
  moodItem: {
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 20,
    margin: 5,
    minWidth: 80,
    alignItems: 'center',
  },
  moodLabel: {
    color: 'white',
    fontWeight: 'bold',
  },
  closeButton: {
    marginTop: 10,
    padding: 10,
  },
  closeButtonText: {
    color: '#999',
    fontSize: 16,
  },
});