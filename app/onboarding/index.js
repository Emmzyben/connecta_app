import React, { useState } from 'react';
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
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import * as Progress from 'react-native-progress';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImageManipulator from 'expo-image-manipulator';
import LocationPicker from '../../components/LocationPicker';
import LoadingIndicator from '../../components/LoadingIndicator';
import { useUser } from '../../hooks/UserContext';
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
const GENDERS_PREFERRED = ['Male', 'Female', 'Other'];

export default function OnboardingScreen() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [locationPrefResetKey, setLocationPrefResetKey] = useState(0);
  const { updateUserData } = useUser();

  const [formData, setFormData] = useState({
    nickname: '',
    birthday: '',
    gender: '',
    genderPreferred: '',
    agePreference: '',
    location: '',
    locationPreference: '',
    relationshipGoals: [],
    interests: [],
    photos: [],
  });


  const [isDatePickerVisible, setDatePickerVisibility] = useState(false);

  const totalSteps = 10;

  const progress = Math.round(((currentStep + 1) / totalSteps) * 100) / 100;

  const handleNext = async () => {
    if (currentStep === 0 && !formData.nickname.trim()) {
      Alert.alert('Please enter your nickname');
      return;
    }

    if (currentStep === 1) {
      if (!formData.birthday.trim()) {
        Alert.alert('Please enter your birthday');
        return;
      }

      // Parse the birthday
      const [day, month, year] = formData.birthday.split('/').map(Number);
      const birthDate = new Date(year, month - 1, day);

      // Calculate age
      const today = new Date();
      const ageDiff = today.getFullYear() - birthDate.getFullYear();
      const hasHadBirthdayThisYear =
        today.getMonth() > birthDate.getMonth() ||
        (today.getMonth() === birthDate.getMonth() && today.getDate() >= birthDate.getDate());

      const age = hasHadBirthdayThisYear ? ageDiff : ageDiff - 1;

      if (age < 18) {
        Alert.alert('You must be at least 18 years old to continue');
        return;
      }
    }

    if (currentStep === 2 && !formData.gender) {
      Alert.alert('Please select your gender');
      return;
    }

    if (currentStep === 3 && !formData.genderPreferred) {
      Alert.alert('Please select your preferred gender');
      return;
    }

    if (currentStep === 4 && !formData.agePreference) {
      Alert.alert('Please select your preferred age group');
      return;
    }

    if (
      currentStep === 5 &&
      (!formData.location?.country || !formData.location?.state || !formData.location?.city)
    ) {
      Alert.alert('Please select your full location (country, state, city)');
      return;
    }

    if (
      currentStep === 6 &&
      (!formData.locationPreference?.country ||
        !formData.locationPreference?.state ||
        !formData.locationPreference?.city)
    ) {
      Alert.alert('Please select your full preferred location (country, state, city)');
      return;
    }

    if (currentStep === 7 && formData.relationshipGoals.length === 0) {
      Alert.alert('Select at least one relationship goal');
      return;
    }

    if (currentStep === 8 && formData.interests.length === 0) {
      Alert.alert('Select at least one interest');
      return;
    }

    if (currentStep === 9 && formData.photos.length === 0) {
      Alert.alert('Add at least one photo');
      return;
    }

    if (currentStep < totalSteps - 1) {
      if (currentStep === 5) {
        setFormData(prev => ({
          ...prev,
          locationPreference: { country: '', state: '', city: '' }
        }));
        setLocationPrefResetKey(k => k + 1);
      }
      setCurrentStep(currentStep + 1);
    } else {
      handleComplete();
    }

  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };



  const handleComplete = async () => {
    setLoading(true);
    try {
      const userId = await AsyncStorage.getItem('userId');
      if (!userId) throw new Error('No user logged in');

      const uid = userId;
      const Jwt = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySW5mb3JtYXRpb24iOnsiaWQiOiJjZTNhMTI1ZC04NDI2LTRjZmEtOGNhOC1lZDE3ODc0OGFlMjkiLCJlbWFpbCI6ImNvbm5lY3RhZGF0aW5nMjAyNUBnbWFpbC5jb20iLCJlbWFpbF92ZXJpZmllZCI6dHJ1ZSwicGluX3BvbGljeSI6eyJyZWdpb25zIjpbeyJkZXNpcmVkUmVwbGljYXRpb25Db3VudCI6MSwiaWQiOiJGUkExIn0seyJkZXNpcmVkUmVwbGljYXRpb25Db3VudCI6MSwiaWQiOiJOWUMxIn1dLCJ2ZXJzaW9uIjoxfSwibWZhX2VuYWJsZWQiOmZhbHNlLCJzdGF0dXMiOiJBQ1RJVkUifSwiYXV0aGVudGljYXRpb25UeXBlIjoic2NvcGVkS2V5Iiwic2NvcGVkS2V5S2V5IjoiZTEwOTVkNGQ3N2Q2ZmM2NzZiNjUiLCJzY29wZWRLZXlTZWNyZXQiOiJiNjVhOTM1NmNmMGJiODdkMzhlNzk5MjBiNmVhOWUxZjI1NmY5MjFkN2NiMzA3NTcwOGMyYTNkNGM3MzFhYTgyIiwiZXhwIjoxNzg1NDg5NTY3fQ.0JOAowEvWKOAmo6TTArCt3nOu-QOgnTE9YL9Uy2QDYs"; // Replace with actual token
      const pinataJWT = `Bearer ${Jwt}`;
      const photoUrls = [];

      for (let i = 0; i < formData.photos.length; i++) {
        const photo = formData.photos[i];

        // Compress and resize the image
        const compressed = await ImageManipulator.manipulateAsync(
          photo.uri,
          [{ resize: { width: 800 } }], // Resize width, maintain aspect ratio
          { compress: 0.6, format: ImageManipulator.SaveFormat.JPEG }
        );

        const fileUri = compressed.uri.startsWith("file://") ? compressed.uri : `file://${compressed.uri}`;
        const formDataUpload = new FormData();
        formDataUpload.append("file", {
          uri: fileUri,
          name: `photo_${i}.jpg`,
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

      await updateUserData({
        ...formData,
        photos: photoUrls,
        profileCompleted: 'incomplete',
        onboardingCompletedAt: new Date().toISOString(),
      });


      router.replace('/tabs');
    } catch (error) {
      console.error('Upload Error:', error);
      Alert.alert('Error', error.message || 'Upload failed');
    } finally {
      setLoading(false);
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
            console.error('XHR Error:', xhr.responseText);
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

  const renderStep = () => {
    switch (currentStep) {
      case 0:
        return (
          <View style={styles.stepContainer}>
            <Text style={styles.stepTitle}>Your connecta identity 😎</Text>
            <Text style={styles.stepDescription}>
              Create a unique nickname that represents you.
              It’s how others will know and remember you.
            </Text>
            <TextInput
              style={styles.input}
              placeholder="Nickname"
              placeholderTextColor="#999"
              value={formData.nickname}
              onChangeText={(text) => setFormData(prev => ({ ...prev, nickname: text }))}
            />
          </View>
        );
      case 1:
        return (
          <View style={styles.stepContainer}>
            <Text style={styles.stepTitle}>Let’s celebrate you 🎂</Text>
            <Text style={styles.stepDescription}>
              Tell us your birthdate. Your profile does not display your birthday. Only your age.
            </Text>

            <TouchableOpacity onPress={() => setDatePickerVisibility(true)}>
              <TextInput
                style={styles.input}
                placeholder="DD/MM/YYYY"
                placeholderTextColor="#999"
                value={formData.birthday}
                editable={false} // prevent manual typing
                pointerEvents="none" // ensures only TouchableOpacity opens picker
              />
            </TouchableOpacity>

            <DateTimePickerModal
              isVisible={isDatePickerVisible}
              mode="date"
              maximumDate={new Date()}
              onConfirm={(date) => {
                const formattedDate = date.toLocaleDateString('en-GB'); // DD/MM/YYYY
                setFormData(prev => ({ ...prev, birthday: formattedDate }));
                setDatePickerVisibility(false);
              }}
              onCancel={() => setDatePickerVisibility(false)}
            />
          </View>
        );


      case 2: // Gender
        return (
          <View style={styles.stepContainer}>
            <Text style={styles.stepTitle}>What is your gender?</Text>
            <Text style={styles.stepDescription}>
              Choose the gender that best represents you. Authenticity is key to meaningful connections.
            </Text>
            {GENDERS.map((gender) => (
              <TouchableOpacity
                key={gender}
                style={[styles.optionButton, formData.gender === gender && styles.optionButtonSelected]}
                onPress={() => setFormData(prev => ({ ...prev, gender }))}
              >
                <Text style={[styles.optionText, formData.gender === gender && styles.optionTextSelected]}>
                  {gender}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        );

      case 3: // Gender
        return (
          <View style={styles.stepContainer}>
            <Text style={styles.stepTitle}>Preferred Gender</Text>
            <Text style={styles.stepDescription}>
              Choose the gender you want to form a connection with.
            </Text>
            {GENDERS_PREFERRED.map((genderPreferred) => (
              <TouchableOpacity
                key={genderPreferred}
                style={[styles.optionButton, formData.genderPreferred === genderPreferred && styles.optionButtonSelected]}
                onPress={() => setFormData(prev => ({ ...prev, genderPreferred }))}
              >
                <Text style={[styles.optionText, formData.genderPreferred === genderPreferred && styles.optionTextSelected]}>
                  {genderPreferred}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        );

      case 4: // Age Preference
        return (
          <View style={styles.stepContainer}>
            <Text style={styles.stepTitle}>What age group do you prefer?</Text>
            <Text style={styles.stepDescription}>Refine your search by selecting your preferred age group.</Text>
            {['18-25', '26-35', '36-45', '46+'].map((range) => (
              <TouchableOpacity
                key={range}
                style={[styles.optionButton, formData.agePreference === range && styles.optionButtonSelected]}
                onPress={() => setFormData(prev => ({ ...prev, agePreference: range }))}
              >
                <Text style={[styles.optionText, formData.agePreference === range && styles.optionTextSelected]}>
                  {range}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        );

      case 5:
        return (
          <View style={styles.stepContainer}>
            <Text style={styles.stepTitle}>Your Location</Text>
            <Text style={styles.stepDescription}>
              Where are you located?
            </Text>
            <LocationPicker
              onChange={(location) =>
                setFormData((prev) => ({ ...prev, location: location }))
              }
            />
          </View>
        );

      case 6:
        return (
          <View style={styles.stepContainer}>
            <Text style={styles.stepTitle}>Preferred Location</Text>
            <Text style={styles.stepDescription}>
              Where would you prefer to find your connections?
            </Text>
            <LocationPicker
              key={`locationPreference-${locationPrefResetKey}`}
              location={formData.locationPreference}            // pass the value (recommended)
              onChange={(location) =>
                setFormData((prev) => ({ ...prev, locationPreference: location }))
              }
            />

          </View>
        );


      case 7:
        return (
          <View style={styles.stepContainer}>
            <Text style={styles.stepTitle}>Your relationship goals 🫶</Text>
            <ScrollView style={styles.interestsContainer}>
              {RELATIONSHIP_GOALS.map((goal) => (
                <TouchableOpacity
                  key={goal}
                  style={[
                    styles.optionButton,
                    formData.relationshipGoals.includes(goal) && styles.optionButtonSelected,
                  ]}
                  onPress={() => toggleSelection('relationshipGoals', goal)}
                >
                  <Text
                    style={[
                      styles.optionText,
                      formData.relationshipGoals.includes(goal) && styles.optionTextSelected,
                    ]}
                  >
                    {goal}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        );

      case 8:
        return (
          <View style={styles.stepContainer}>
            <Text style={styles.stepTitle}>Discover like-minded people 😊</Text>
            <ScrollView contentContainerStyle={styles.interestsWrap}>
              {INTERESTS.map((interest) => (
                <TouchableOpacity
                  key={interest}
                  style={[
                    styles.interestChip,
                    formData.interests.includes(interest) && styles.interestChipSelected,
                  ]}
                  onPress={() => toggleSelection('interests', interest)}
                >
                  <Text
                    style={[
                      styles.interestText,
                      formData.interests.includes(interest) && styles.interestTextSelected,
                    ]}
                  >
                    {interest}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        );
      case 9:
        return (
          <View style={styles.stepContainer}>
            <Text style={styles.stepTitle}>Show your best self 📸</Text>
            <Text style={styles.stepDescription}>
              Upload at least one photo to make your profile stand out.
            </Text>
            <View style={styles.photosContainer}>
              {formData.photos.map((photo, index) => (
                <View key={index} style={styles.photoContainer}>
                  <Image source={{ uri: photo.uri }} style={styles.photo} />
                  <TouchableOpacity
                    style={styles.removeButton}
                    onPress={() => removePhoto(index)}
                  >
                    <Text style={styles.removeButtonText}>✕</Text>
                  </TouchableOpacity>
                </View>
              ))}
              {formData.photos.length < 6 && (
                <TouchableOpacity style={styles.addPhotoButton} onPress={pickImage}>
                  <Text style={styles.addPhotoText}>+</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        );
      default:
        return null;
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#FF6B7A" />
      <View style={styles.header}>
        <View style={styles.headerBackground}>
          <View style={styles.headerTopRow}>
            <Text style={styles.headerTitle}>Onboarding</Text>
            <Text style={styles.progressText}>{currentStep + 1} of {totalSteps}</Text>
          </View>

          <Progress.Bar
            progress={progress}
            width={null}
            color="white"
            unfilledColor="rgba(255,255,255,0.3)"
            borderWidth={0}
            height={6}
            borderRadius={3}
          />
        </View>
      </View>


      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {renderStep()}
      </ScrollView>

      <View style={styles.footer}>
        {currentStep > 0 && (
          <TouchableOpacity style={styles.backButton} onPress={handleBack}>
            <Text style={styles.backButtonText}>Back</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={[styles.nextButton, loading && styles.buttonDisabled]}
          onPress={handleNext}
          disabled={loading}
        >
          <View style={{ alignItems: 'center', justifyContent: 'center' }}>
            {currentStep === totalSteps - 1 ? (
              loading ? <LoadingIndicator size={30} /> : <Text style={styles.nextButtonText}>Complete</Text>
            ) : (
              <Text style={styles.nextButtonText}>Next</Text>
            )}
          </View>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fceaeceb' },
  header: {
    backgroundColor: '#FF6B7A',
  },

  headerBackground: {
    paddingTop: 50,
    paddingHorizontal: 20,
    paddingBottom: 20,
  },

  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },

  headerTitle: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
  },

  progressText: {
    color: 'white',
    fontSize: 14,
  },

  progressText: { color: 'white', fontSize: 14, textAlign: 'center', marginTop: 10 },
  content: { flex: 1, paddingHorizontal: 20, paddingTop: 40 },
  stepContainer: {
    padding: 30, backgroundColor: '#fff', borderRadius: 30
  },
  stepTitle: { fontSize: 23, fontWeight: '600', textAlign: 'left', marginBottom: 10, color: '#500013' },
  stepDescription: { fontSize: 16, color: '#747981', textAlign: 'left', marginBottom: 30, paddingHorizontal: 0, lineHeight: 25, fontWeight: 400 },
  input: { borderWidth: 1, borderColor: '#FF6B7A', backgroundColor: '#FAFAFA', borderRadius: 10, paddingHorizontal: 20, paddingVertical: 15, fontSize: 26 },
  optionButton: { borderWidth: 1, borderColor: '#FF6B7A', borderRadius: 20, paddingVertical: 12, paddingHorizontal: 20, marginVertical: 5, alignItems: 'center' },
  optionButtonSelected: { backgroundColor: '#FF6B7A' },
  optionText: { color: '#FF6B7A', fontSize: 16 },
  optionTextSelected: { color: '#FFF' },
  interestsContainer: { maxHeight: 400 },
  interestsWrap: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  interestChip: { borderWidth: 1, borderColor: '#FF6B7A', borderRadius: 20, paddingVertical: 8, paddingHorizontal: 15, margin: 5 },
  interestChipSelected: { backgroundColor: '#FF6B7A' },
  interestText: { color: '#FF6B7A' },
  interestTextSelected: { color: '#FFF' },
  photosContainer: { flexDirection: 'row', flexWrap: 'wrap' },
  photoContainer: { position: 'relative', margin: 5 },
  photo: { width: 80, height: 100, borderRadius: 12 },
  removeButton: { position: 'absolute', top: -5, right: -5, backgroundColor: 'red', borderRadius: 12, width: 24, height: 24, justifyContent: 'center', alignItems: 'center' },
  removeButtonText: { color: 'white', fontSize: 14 },
  addPhotoButton: { width: 100, height: 100, borderRadius: 12, borderWidth: 1, borderColor: '#FF6B7A', justifyContent: 'center', alignItems: 'center', margin: 5 },
  addPhotoText: { color: '#FF6B7A', fontSize: 30 },
  footer: { flexDirection: 'row', justifyContent: 'center', paddingHorizontal: 20, paddingBottom: 40 },
  backButton: { marginRight: 10, paddingVertical: 15, paddingHorizontal: 30, borderRadius: 30, borderWidth: 1, borderColor: '#FF6B7A' },
  backButtonText: { color: '#FF6B7A', fontSize: 16 },
  nextButton: { backgroundColor: '#FF6B7A', paddingVertical: 15, paddingHorizontal: 30, borderRadius: 30, alignItems: 'center', flex: 1 },
  nextButtonText: { color: 'white', fontSize: 16, fontWeight: 'bold', textAlign: 'center' },
  buttonDisabled: { opacity: 0.5 },
});
