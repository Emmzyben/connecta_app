import { StyleSheet, Text, View, Image, TouchableOpacity } from 'react-native';
import React from 'react';
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from 'expo-router';
import { useUser } from '../hooks/UserContext';

const UserInfo = () => {
  const router = useRouter();
  const { user, loading } = useUser();

  const defaultDetails = {
    firstName: "John",
    lastName: "Doe",
    photos: [],
  };

  const userDetails = user || defaultDetails;

  // Determine profile image
  const imageSource = userDetails.photos && userDetails.photos.length > 0
    ? { uri: userDetails.photos[0] }
    : require('../assets/images/user.png');

  return (
    <View style={styles.userInfoWrapStyle}>
      <TouchableOpacity onPress={() => router.replace(`/tabs/profile`)}>
        <Image
          source={imageSource}
          style={styles.profileImage}
        />
  </TouchableOpacity>
        <View style={styles.textContainer}>
        <Text numberOfLines={1} style={styles.greetingText}>
          Hello {userDetails.firstName}
        </Text>
        <Text numberOfLines={1} style={styles.welcomeText}>
          Welcome back
        </Text>
      </View>
      <TouchableOpacity onPress={() => router.replace('/notification')}>
        <View style={styles.notificationIconWrapStyle}>
          <Ionicons name="notifications" size={20} color="#FF6B7A" />
        </View>
      </TouchableOpacity>
    </View>
  );
};

export default UserInfo;

const styles = StyleSheet.create({
  userInfoWrapStyle: {
    backgroundColor: '#faf2f3ff',
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 50,
    paddingHorizontal: 20,
  },
  profileImage: {
    width: 50,
    height: 50,
    borderRadius: 30,
  },
  textContainer: {
    flex: 1,
    marginLeft: 10,
  },
  greetingText: {
    fontSize: 14,
    fontWeight: '400',
  },
  welcomeText: {
    fontSize: 20,
    fontWeight: '600',
  },
  notificationIconWrapStyle: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    margin: 10,
    backgroundColor: "#F3E5F5",
  },
});
