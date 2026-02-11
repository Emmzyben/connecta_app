import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  Image,
  StatusBar,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImageManipulator from 'expo-image-manipulator';
import LocationPicker from '../../components/LocationPicker';
import { MaterialIcons } from '@expo/vector-icons';
import { useUser } from '../../hooks/UserContext';
import { useFetchUserById } from '../../hooks/useFetchUserById';
import LoadingIndicator from '../../components/LoadingIndicator';


const RELATIONSHIP_GOALS = [
  'Dating',
  'Friendship',
  'Casual',
  'Serious Relationship',
  'Open to Options',
  'Networking',
  'Explorative',
];

const INTERESTS = [
  'Travel', 'Cooking', 'Hiking', 'Music', 'Sports',
  'Movies', 'Reading', 'Photography', 'Dancing', 'Fitness',
  'Technology', 'Board Games', 'Dining Out',
];

const GENDERS = ['Male', 'Female', 'Other'];
const BELIEFS = ['Atheist', 'Christian', 'Hindu', 'Muslim', 'Buddhist', 'Other'];
const GENDERS_PREFERRED = ['Male', 'Female', 'Other'];
const AGE_PREFERENCES = ['18-25', '26-35', '36-45', '46+'];
const ETHNICITY = ['Asian', 'Black', 'Caucasian', 'Hispanic', 'Mixed', 'Other'];
const HEIGHT = ['Under 5\'', '5\' - 5\'6"', '5\'7" - 6\'', 'Over 6\''];
const WEIGHT = ['Under 100 lbs', '100 - 150 lbs', '151 - 200 lbs', 'Over 200 lbs'];
const LANGUAGES_I_SPEAK = ['English', 'Spanish', 'French', 'German', 'Chinese', 'Other'];

export default function EditProfileScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const [saving, setSaving] = useState(false);
  const [isDatePickerVisible, setDatePickerVisibility] = useState(false);
  const { updateUserData } = useUser();
  const { userData, loading, error } = useFetchUserById(id);

  const [formData, setFormData] = useState({
    nickname: '',
    birthday: '',
    gender: '',
    genderPreferred: '',
    agePreference: '',
    location: { country: '', state: '', city: '' },
    locationPreference: { country: '', state: '', city: '' },
    relationshipGoals: [],
    interests: [],
    photos: [],
    bio: '',
    beliefs: '',
    ethnicity: '',
    height: '',
    weight: '',
    languagesISpeak: [],
  });


  useEffect(() => {
    if (!userData) return;

    setFormData({
      nickname: userData.nickname || '',
      birthday: userData.birthday || '',
      gender: userData.gender || '',
      genderPreferred: userData.genderPreferred || '',
      agePreference: userData.agePreference || '',
      location: userData.location || { country: '', state: '', city: '' },
      locationPreference: userData.locationPreference || { country: '', state: '', city: '' },
      relationshipGoals: userData.relationshipGoals || [],
      interests: userData.interests || [],
      photos: userData.photos || [],
      bio: userData.bio || '',
      beliefs: userData.beliefs || '',
      ethnicity: userData.ethnicity || '',
      height: userData.height || '',
      weight: userData.weight || '',
      languagesISpeak: userData.languagesISpeak || [],
    });
  }, [userData]);
  const validateForm = () => {
    const {
      nickname,
      birthday,
      gender,
      genderPreferred,
      agePreference,
      location,
      locationPreference,
      relationshipGoals,
      interests,
      photos,
      bio,
      beliefs,
      ethnicity,
      height,
      weight,
      languagesISpeak,
    } = formData;

    if (!nickname.trim()) return "Nickname is required";
    if (!birthday) return "Birthday is required";
    if (!gender) return "Gender is required";
    if (!genderPreferred) return "Gender preference is required";
    if (!agePreference) return "Age preference is required";
    if (!location.country || !location.state || !location.city) return "Location is required";
    if (!locationPreference.country || !locationPreference.state || !locationPreference.city) return "Preferred location is required";
    if (relationshipGoals.length === 0) return "Select at least one relationship goal";
    if (interests.length === 0) return "Select at least one interest";
    if (photos.length === 0) return "At least one photo is required";
    if (!bio.trim()) return "Bio is required";
    if (!beliefs) return "Beliefs are required";
    if (!ethnicity) return "Ethnicity is required";
    if (!height) return "Height is required";
    if (!weight) return "Weight is required";
    if (languagesISpeak.length === 0) return "Select at least one language";

    return null;
  };

  const handleSave = async () => {
    const errorMessage = validateForm();
    if (errorMessage) {
      Alert.alert("Validation Error", errorMessage);
      return;
    }

    setSaving(true);
    try {
      const userId = await AsyncStorage.getItem('userId');
      if (!userId) throw new Error('No user logged in');

      // Handle photo uploads if new photos were added
      let updatedPhotos = [...formData.photos];

      // Check if there are any local file URIs (new photos)
      const newPhotos = formData.photos.filter(photo =>
        typeof photo === 'object' && photo.uri && photo.uri.startsWith('file://')
      );

      if (newPhotos.length > 0) {
        const Jwt = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySW5mb3JtYXRpb24iOnsiaWQiOiJjZTNhMTI1ZC04NDI2LTRjZmEtOGNhOC1lZDE3ODc0OGFlMjkiLCJlbWFpbCI6ImNvbm5lY3RhZGF0aW5nMjAyNUBnbWFpbC5jb20iLCJlbWFpbF92ZXJpZmllZCI6dHJ1ZSwicGluX3BvbGljeSI6eyJyZWdpb25zIjpbeyJkZXNpcmVkUmVwbGljYXRpb25Db3VudCI6MSwiaWQiOiJGUkExIn0seyJkZXNpcmVkUmVwbGljYXRpb25Db3VudCI6MSwiaWQiOiJOWUMxIn1dLCJ2ZXJzaW9uIjoxfSwibWZhX2VuYWJsZWQiOmZhbHNlLCJzdGF0dXMiOiJBQ1RJVkUifSwiYXV0aGVudGljYXRpb25UeXBlIjoic2NvcGVkS2V5Iiwic2NvcGVkS2V5S2V5IjoiZTEwOTVkNGQ3N2Q2ZmM2NzZiNjUiLCJzY29wZWRLZXlTZWNyZXQiOiJiNjVhOTM1NmNmMGJiODdkMzhlNzk5MjBiNmVhOWUxZjI1NmY5MjFkN2NiMzA3NTcwOGMyYTNkNGM3MzFhYTgyIiwiZXhwIjoxNzg1NDg5NTY3fQ.0JOAowEvWKOAmo6TTArCt3nOu-QOgnTE9YL9Uy2QDYs"; // Replace with actual token
        const pinataJWT = `Bearer ${Jwt}`;
        const photoUrls = [];

        for (let i = 0; i < newPhotos.length; i++) {
          const photo = newPhotos[i];
          const compressed = await ImageManipulator.manipulateAsync(
            photo.uri,
            [{ resize: { width: 800 } }],
            { compress: 0.6, format: ImageManipulator.SaveFormat.JPEG }
          );

          const fileUri = compressed.uri.startsWith("file://") ? compressed.uri : `file://${compressed.uri}`;
          const formDataUpload = new FormData();
          formDataUpload.append("file", {
            uri: fileUri,
            name: `photo_${Date.now()}_${i}.jpg`,
            type: "image/jpeg",
          });

          const responseText = await sendXmlHttpRequest(
            "https://api.pinata.cloud/pinning/pinFileToIPFS",
            formDataUpload,
            pinataJWT
          );

          const json = JSON.parse(responseText);
          if (!json.IpfsHash) {
            throw new Error(`Upload failed for image ${i}`);
          }

          const imageUrl = `https://yellow-impossible-catshark-848.mypinata.cloud/ipfs/${json.IpfsHash}`;
          photoUrls.push(imageUrl);
        }

        updatedPhotos = [
          ...formData.photos.filter(photo => typeof photo === 'string'),
          ...photoUrls
        ];
      }

      await updateUserData({
        ...formData,
        photos: updatedPhotos,
        profileCompleted: 'complete',
        updatedAt: new Date().toISOString(),
      });

      Alert.alert('Success', 'Profile updated successfully!');
      router.back();
    } catch (error) {
      console.error('Error updating profile:', error);
      Alert.alert('Error', error.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const sendXmlHttpRequest = (url, formData, authToken) => {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", url);
      xhr.setRequestHeader("Authorization", authToken);
      xhr.onreadystatechange = () => {
        if (xhr.readyState === 4) {
          if (xhr.status >= 200 && xhr.status < 300) {
            resolve(xhr.responseText);
          } else {
            reject(new Error(xhr.responseText));
          }
        }
      };
      xhr.onerror = (e) => reject(new Error("Network error"));
      xhr.send(formData);
    });
  };

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Denied', 'We need access to your media library to pick photos.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 1,
    });

    if (!result.canceled && result.assets?.length) {
      setFormData(prev => ({
        ...prev,
        photos: [...prev.photos, result.assets[0]],
      }));
    }
  };

  const removePhoto = (index) => {
    setFormData(prev => ({
      ...prev,
      photos: prev.photos.filter((_, i) => i !== index),
    }));
  };

  const toggleSelection = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: prev[field].includes(value)
        ? prev[field].filter(item => item !== value)
        : [...prev[field], value],
    }));
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <LoadingIndicator size={120} />
        <Text style={styles.loadingText}>Loading profile...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#FF6B7A" />
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <MaterialIcons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Edit Profile</Text>
        <TouchableOpacity
          style={styles.saveButton}
          onPress={handleSave}
          disabled={saving}
        >
          {saving ? (
            <LoadingIndicator size={24} />
          ) : (
            <Text style={styles.saveButtonText}>Save</Text>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Basic Information */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Basic Information</Text>

          <Text style={styles.label}>Nickname</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter your nickname"
            value={formData.nickname}
            onChangeText={(text) => setFormData(prev => ({ ...prev, nickname: text }))}
          />

          <Text style={styles.label}>Birthday</Text>
          <TouchableOpacity onPress={() => setDatePickerVisibility(true)}>
            <TextInput
              style={styles.input}
              placeholder="DD/MM/YYYY"
              value={formData.birthday}
              editable={false}
            />
          </TouchableOpacity>
          <DateTimePickerModal
            isVisible={isDatePickerVisible}
            mode="date"
            maximumDate={new Date()}
            onConfirm={(date) => {
              const formattedDate = date.toLocaleDateString('en-GB');
              setFormData(prev => ({ ...prev, birthday: formattedDate }));
              setDatePickerVisibility(false);
            }}
            onCancel={() => setDatePickerVisibility(false)}
          />

          <Text style={styles.label}>Gender</Text>
          <View style={styles.optionsRow}>
            {GENDERS.map((gender) => (
              <TouchableOpacity
                key={gender}
                style={[
                  styles.optionButton,
                  formData.gender === gender && styles.optionButtonSelected,
                ]}
                onPress={() => setFormData(prev => ({ ...prev, gender }))}
              >
                <Text style={[
                  styles.optionText,
                  formData.gender === gender && styles.optionTextSelected,
                ]}>
                  {gender}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>


        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Bio</Text>

          <Text style={styles.label}>About Me</Text>
          <TextInput
            style={[styles.input, { height: 100, textAlignVertical: 'top' }]}
            placeholder="Tell us about yourself"
            value={formData.bio}
            onChangeText={(text) => setFormData(prev => ({ ...prev, bio: text }))}
            multiline
            numberOfLines={4}
          />




          <Text style={styles.label}>Beliefs</Text>
          <View style={styles.optionsRow}>
            {BELIEFS.map((belief) => (
              <TouchableOpacity
                key={belief}
                style={[
                  styles.optionButton,
                  formData.beliefs === belief && styles.optionButtonSelected,
                ]}
                onPress={() => setFormData(prev => ({ ...prev, beliefs: belief }))}
              >
                <Text style={[
                  styles.optionText,
                  formData.beliefs === belief && styles.optionTextSelected,
                ]}>
                  {belief}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>Ethnicity</Text>
          <View style={styles.optionsRow}>
            {ETHNICITY.map((ethnicity) => (
              <TouchableOpacity
                key={ethnicity}
                style={[
                  styles.optionButton,
                  formData.ethnicity === ethnicity && styles.optionButtonSelected,
                ]}
                onPress={() => setFormData(prev => ({ ...prev, ethnicity }))}
              >
                <Text style={[
                  styles.optionText,
                  formData.ethnicity === ethnicity && styles.optionTextSelected,
                ]}>
                  {ethnicity}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>Height</Text>
          <View style={styles.optionsRow}>
            {HEIGHT.map((height) => (
              <TouchableOpacity
                key={height}
                style={[
                  styles.optionButton,
                  formData.height === height && styles.optionButtonSelected,
                ]}
                onPress={() => setFormData(prev => ({ ...prev, height }))}
              >
                <Text style={[
                  styles.optionText,
                  formData.height === height && styles.optionTextSelected,
                ]}>
                  {height}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>Weight</Text>
          <View style={styles.optionsRow}>
            {WEIGHT.map((weight) => (
              <TouchableOpacity
                key={weight}
                style={[
                  styles.optionButton,
                  formData.weight === weight && styles.optionButtonSelected,
                ]}
                onPress={() => setFormData(prev => ({ ...prev, weight }))}
              >
                <Text style={[
                  styles.optionText,
                  formData.weight === weight && styles.optionTextSelected,
                ]}>
                  {weight}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>Languages I Speak</Text>
          <View style={styles.optionsRow}>
            {LANGUAGES_I_SPEAK.map((language) => (
              <TouchableOpacity
                key={language}
                style={[
                  styles.optionButton,
                  formData.languagesISpeak.includes(language) && styles.optionButtonSelected,
                ]}
                onPress={() => toggleSelection('languagesISpeak', language)}
              >
                <Text style={[
                  styles.optionText,
                  formData.languagesISpeak.includes(language) && styles.optionTextSelected,
                ]}>
                  {language}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>


        {/* Preferences */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Preferences</Text>

          <Text style={styles.label}>Gender Preference</Text>
          <View style={styles.optionsRow}>
            {GENDERS_PREFERRED.map((gender) => (
              <TouchableOpacity
                key={gender}
                style={[
                  styles.optionButton,
                  formData.genderPreferred === gender && styles.optionButtonSelected,
                ]}
                onPress={() => setFormData(prev => ({ ...prev, genderPreferred: gender }))}
              >
                <Text style={[
                  styles.optionText,
                  formData.genderPreferred === gender && styles.optionTextSelected,
                ]}>
                  {gender}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>Age Preference</Text>
          <View style={styles.optionsRow}>
            {AGE_PREFERENCES.map((range) => (
              <TouchableOpacity
                key={range}
                style={[
                  styles.optionButton,
                  formData.agePreference === range && styles.optionButtonSelected,
                ]}
                onPress={() => setFormData(prev => ({ ...prev, agePreference: range }))}
              >
                <Text style={[
                  styles.optionText,
                  formData.agePreference === range && styles.optionTextSelected,
                ]}>
                  {range}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>Your Location</Text>
          <LocationPicker
            onChange={(location) => setFormData(prev => ({ ...prev, location }))}
          />

          <Text style={styles.label}>Preferred Location</Text>
          <LocationPicker
            onChange={(location) => setFormData(prev => ({ ...prev, locationPreference: location }))}
          />
        </View>

        {/* Relationship Goals */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Relationship Goals</Text>
          <View style={styles.interestsGrid}>
            {RELATIONSHIP_GOALS.map((goal) => (
              <TouchableOpacity
                key={goal}
                style={[
                  styles.chip,
                  formData.relationshipGoals.includes(goal) && styles.chipSelected,
                ]}
                onPress={() => toggleSelection('relationshipGoals', goal)}
              >
                <Text style={[
                  styles.chipText,
                  formData.relationshipGoals.includes(goal) && styles.chipTextSelected,
                ]}>
                  {goal}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Interests */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Interests</Text>
          <View style={styles.interestsGrid}>
            {INTERESTS.map((interest) => (
              <TouchableOpacity
                key={interest}
                style={[
                  styles.chip,
                  formData.interests.includes(interest) && styles.chipSelected,
                ]}
                onPress={() => toggleSelection('interests', interest)}
              >
                <Text style={[
                  styles.chipText,
                  formData.interests.includes(interest) && styles.chipTextSelected,
                ]}>
                  {interest}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Photos */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Photos</Text>
          <Text style={styles.label}>Add or remove photos (max 6)</Text>
          <View style={styles.photosContainer}>
            {formData.photos.map((photo, index) => (
              <View key={index} style={styles.photoContainer}>
                <Image
                  source={{ uri: typeof photo === 'string' ? photo : photo.uri }}
                  style={styles.photo}
                />
                <TouchableOpacity
                  style={styles.removePhotoButton}
                  onPress={() => removePhoto(index)}
                >
                  <MaterialIcons name="close" size={20} color="white" />
                </TouchableOpacity>
              </View>
            ))}
            {formData.photos.length < 6 && (
              <TouchableOpacity style={styles.addPhotoButton} onPress={pickImage}>
                <MaterialIcons name="add" size={30} color="#FF6B7A" />
              </TouchableOpacity>
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    color: '#666',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FF6B7A',
    paddingTop: 50,
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  backButton: {
    padding: 5,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
  },
  saveButton: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
  },
  saveButtonText: {
    color: 'white',
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  section: {
    backgroundColor: 'white',
    borderRadius: 15,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#500013',
    marginBottom: 15,
  },
  label: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
    fontWeight: '500',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    padding: 15,
    marginBottom: 15,
    backgroundColor: '#f9f9f9',
  },
  optionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 15,
  },
  optionButton: {
    borderWidth: 1,
    borderColor: '#FF6B7A',
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 15,
    marginRight: 10,
    marginBottom: 10,
  },
  optionButtonSelected: {
    backgroundColor: '#FF6B7A',
  },
  optionText: {
    color: '#FF6B7A',
    fontSize: 14,
  },
  optionTextSelected: {
    color: 'white',
  },
  interestsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  chip: {
    borderWidth: 1,
    borderColor: '#FF6B7A',
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 15,
    margin: 5,
  },
  chipSelected: {
    backgroundColor: '#FF6B7A',
  },
  chipText: {
    color: '#FF6B7A',
    fontSize: 12,
  },
  chipTextSelected: {
    color: 'white',
  },
  photosContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  photoContainer: {
    position: 'relative',
    margin: 5,
  },
  photo: {
    width: 80,
    height: 80,
    borderRadius: 10,
  },
  removePhotoButton: {
    position: 'absolute',
    top: -5,
    right: -5,
    backgroundColor: '#FF6B7A',
    borderRadius: 10,
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addPhotoButton: {
    width: 80,
    height: 80,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#FF6B7A',
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    margin: 5,
  },
});
