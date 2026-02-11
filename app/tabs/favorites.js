import { useFocusEffect } from '@react-navigation/native';
import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  Alert,
  useWindowDimensions,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Heart, MessageCircle, X } from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNotification } from '../../hooks/NotificationContext';
import { BASE_URL } from '../../config/baseUrl';
import { useUser } from '../../hooks/UserContext';
import LoadingIndicator from '../../components/LoadingIndicator';
const { width: SCREEN_WIDTH } = Dimensions.get('window');

const fetchUserById = async (userId) => {
  try {
    const token = await AsyncStorage.getItem('token');
    if (!token) throw new Error('No authentication token found');

    const response = await fetch(`${BASE_URL}/users/${userId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) throw new Error('Failed to fetch user data');

    const data = await response.json();
    return data.user;
  } catch (err) {
    console.error('Error fetching user data:', err.message);
    return null;
  }
};

// convert timestamp to "x mins/hours ago"
const timeAgo = (timestamp) => {
  if (!timestamp) return '';
  const now = new Date();
  const past = new Date(timestamp);
  const diffMs = now - past;
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'just now';
  if (diffMins < 60) return `${diffMins} min${diffMins > 1 ? 's' : ''} ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours} hr${diffHours > 1 ? 's' : ''} ago`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
};

export default function FavoritesScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions(); // Get width safely

  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(false);
  const { sendNotification } = useNotification();
  const { user } = useUser();

  const fetchFavorites = async () => {
    setLoading(true);
    try {
      const userId = await AsyncStorage.getItem('userId');
      const token = await AsyncStorage.getItem('token');
      if (!userId || !token) return;

      const res = await fetch(`${BASE_URL}/favorites/${userId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setFavorites(data);
    } catch (err) {
      console.log("Fetch favorites failed", err);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchFavorites();
    }, [])
  );

  const handleRemoveFavorite = async (favId) => {
    const userId = await AsyncStorage.getItem("userId");
    const token = await AsyncStorage.getItem("token");

    await fetch(`${BASE_URL}/favorites/${userId}/${favId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    setFavorites((prev) => prev.filter((f) => f.id !== favId));
  };

  const handleSendLike = async (targetUser) => {
    const userId = await AsyncStorage.getItem("userId");
    const token = await AsyncStorage.getItem("token");

    const res = await fetch(`${BASE_URL}/favorites/${userId}/like/${targetUser.id}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });

    const data = await res.json();
    if (data.error) {
      Alert.alert("Error", data.error);
    } else {
      const targetData = await fetchUserById(targetUser.id);
      if (targetData) {
        await sendNotification('like', targetUser.id, {
          pushToken: targetData.pushToken,
          email: targetData.email,
          title: 'New Like!',
          body: `You have a new like from ${user.firstName}!`,
        });
      }

      if (data.isMatch) {
        Alert.alert("It's a Match!", `You and ${targetUser.firstName} liked each other!`);
      } else {
        Alert.alert("Like Sent", `Your interest was sent to ${targetUser.firstName}`);
      }
    }
  };

  const handleStartChat = async (targetUser) => {
    const currentUserId = await AsyncStorage.getItem('userId');
    if (!currentUserId) return;

    router.push(`/chat/${targetUser.id}`);
  };

  const renderFavoriteItem = ({ item }) => {
    const getAge = (birthdayString) => {
      if (!birthdayString) return null;
      const [day, month, year] = birthdayString.split('/');
      const birthDate = new Date(`${year}-${month}-${day}`);
      const today = new Date();
      let age = today.getFullYear() - birthDate.getFullYear();
      const hasHadBirthdayThisYear =
        today.getMonth() > birthDate.getMonth() ||
        (today.getMonth() === birthDate.getMonth() && today.getDate() >= birthDate.getDate());
      if (!hasHadBirthdayThisYear) age--;
      return age;
    };

    const age = getAge(item.birthday);

    return (
      <View style={styles.favoriteCard}>
        <TouchableOpacity
          style={styles.favoriteImageContainer}
          onPress={() => router.push(`/user/${item.id}`)}
        >
          <Image
            source={{ uri: item.photos?.[0] || 'https://via.placeholder.com/100x100' }}
            style={styles.favoriteImage}
          />
        </TouchableOpacity>

        <View style={styles.favoriteContent}>
          <TouchableOpacity onPress={() => router.push(`/user/${item.id}`)}>
            <Text style={styles.favoriteName}>
              {[item.firstName, item.lastName, item.privacy?.showAge && age ? `(${age})` : null]
                .filter(Boolean)
                .join(' ')}
            </Text>


            <Text style={styles.favoriteDate}>
              Favorited: {timeAgo(item.favoritedAt)}
            </Text>
          </TouchableOpacity>

          <View style={styles.favoriteActionsBottom}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => handleSendLike(item)}
              disabled={loading}
            >
              <Heart size={20} color="#FF6B7A" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionButton} onPress={() => handleStartChat(item)}>
              <MessageCircle size={20} color="#4ECDC4" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionButton} onPress={() => handleRemoveFavorite(item.id)}>
              <X size={20} color="#FF6B6B" />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Favorites</Text>
      </View>

      <View style={styles.content}>
        {loading ? (
          <View style={styles.loadingOverlay}>
            <LoadingIndicator size={120} />
          </View>
        ) : favorites.length === 0 ? (
          <View style={styles.emptyState}>
            <Heart size={60} color="#ddd" />
            <Text style={styles.emptyStateText}>No favorites yet</Text>
            <Text style={styles.emptyStateSubtext}>
              Star users on the home screen to add them to your favorites
            </Text>
          </View>
        ) : (
          <FlatList
            data={favorites}
            renderItem={renderFavoriteItem}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            numColumns={2}
            columnWrapperStyle={{ justifyContent: 'space-between', marginBottom: 15 }}
            contentContainerStyle={styles.listContainer}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    zIndex: 10,
  },
  container: {
    flex: 1,
    backgroundColor: 'white',
  },
  header: {
    paddingTop: 50,
    paddingHorizontal: 20,
    paddingBottom: 0,
    backgroundColor: '#FF6B7A',
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: 'white',
    textAlign: 'center',
    marginBottom: 20,
  },
  content: {
    flex: 1,
    backgroundColor: 'white',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    paddingTop: 20,
  },
  listContainer: {
    paddingHorizontal: 20,
  },
  favoriteCard: {
    width: (SCREEN_WIDTH - 50) / 2,
    backgroundColor: 'white',
    borderRadius: 15,
    padding: 10,
    marginBottom: 15,
    alignItems: 'flex-start', // left-align text
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
  },
  favoriteImageContainer: {
    marginBottom: 10,
  },
  favoriteImage: {
    width: 140,
    height: 120,
    borderRadius: 15,
  },
  favoriteContent: {
    flex: 1,
  },
  favoriteName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 3,
    textAlign: 'left',
  },
  favoriteLocation: {
    fontSize: 12,
    color: '#999',
    marginBottom: 3,
    textAlign: 'left',
  },
  favoriteDate: {
    fontSize: 11,
    color: '#bbb',
    marginBottom: 5,
    textAlign: 'left',
  },
  favoriteActionsBottom: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    marginTop: 5,
  },
  actionButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f8f9fa',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyStateText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 20,
    marginBottom: 10,
    textAlign: 'center',
  },
  emptyStateSubtext: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    lineHeight: 22,
  },
});
