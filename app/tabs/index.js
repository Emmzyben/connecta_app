import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Image,
  Alert,
  StatusBar,
  FlatList,
  useWindowDimensions,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Heart, Star, X, Search, Frown } from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import UserInfo from '../../components/userInfo';
import LoadingIndicator from '../../components/LoadingIndicator';
import { useRouter } from 'expo-router';
import { BASE_URL } from '../../config/baseUrl';
import { useUser } from '../../hooks/UserContext';
import { useNotification } from '../../hooks/NotificationContext';

const API_URL = `${BASE_URL}/home`;
const { width, height } = Dimensions.get('window');


const fetchUserById = async (userId) => {
  try {
    const token = await AsyncStorage.getItem('token');
    if (!token) throw new Error('No authentication token found');

    const response = await fetch(`${BASE_URL}/users/${userId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) throw new Error('Failed to fetch user data');

    const data = await response.json();
    return data.user;
  } catch (err) {
    console.error('Error fetching user data:', err.message);
    return null;
  }
};

export default function HomeScreen() {
  const router = useRouter();
  const { user } = useUser(); // logged-in user
  const { sendNotification } = useNotification();
  const { width, height } = useWindowDimensions(); // Get dimensions safely
  const [searchQuery, setSearchQuery] = useState('');
  const [users, setUsers] = useState([]);
  const [currentUserIndex, setCurrentUserIndex] = useState(0);
  const flatListRef = useRef();

  const [lastId, setLastId] = useState(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);

  const loadUsers = async (reset = false) => {
    if (loadingMore || (!hasMore && !reset)) return;
    setLoadingMore(true);

    try {
      const token = await AsyncStorage.getItem('token');
      if (!token) return;

      const currentLastId = reset ? null : lastId;
      const url = `${API_URL}/users?limit=20${currentLastId ? `&lastId=${currentLastId}` : ''}`;

      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await res.json();
      if (!res.ok) {
        return Alert.alert('Error', data.error || 'Failed to load users');
      }

      // Convert object to array
      const fetchedUsers = Object.entries(data.users || {}).map(([id, userData]) => ({
        id,
        ...userData,
      }));

      // Filter locally for safety
      const filtered = fetchedUsers
        .filter((u) => u.profileCompleted !== 'pending' && u.profileCompleted !== 'incomplete')
        .filter((u) => u.id !== user?.id)
        .filter((u) => {
          if (user?.genderPreferred && u.gender) {
            return u.gender === user.genderPreferred;
          }
          return true;
        });

      if (reset) {
        setUsers(filtered);
        setCurrentUserIndex(0);
      } else {
        setUsers(prev => [...prev, ...filtered]);
      }

      setLastId(data.lastId || null);
      if (!data.lastId || fetchedUsers.length < 10) {
        setHasMore(false);
      } else {
        setHasMore(true);
      }
    } catch (err) {
      console.error('Fetch users error:', err);
      Alert.alert('Error', 'Failed to load users');
    } finally {
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    loadUsers(true);
  }, [user]);

  const handleNextBatch = () => {
    if (hasMore && !loadingMore) {
      loadUsers();
    }
  };

  useEffect(() => {
    // If user is near the end of the current users list, load more
    if (currentUserIndex >= users.length - 3 && users.length > 0) {
      handleNextBatch();
    }
  }, [currentUserIndex]);

  const handleRestart = () => {
    setCurrentUserIndex(0);
    // Use scrollToOffset instead of scrollToIndex (more stable on iOS)
    flatListRef.current?.scrollToOffset({ offset: 0, animated: true });
  };

  const handleAction = async (action, index = currentUserIndex) => {
    if (!users[index]) return;
    const targetUser = users[index];

    if (action === 'reject') {
      const nextIndex = index + 1;
      if (nextIndex < users.length) {
        // Use scrollToOffset with calculated position (more stable on iOS)
        const offset = nextIndex * width;
        flatListRef.current?.scrollToOffset({ offset, animated: true });
      }
      setCurrentUserIndex(nextIndex);
      return;
    }

    try {
      const token = await AsyncStorage.getItem('token');
      let endpoint = '';
      if (action === 'like') endpoint = `/like/${targetUser.id}`;
      if (action === 'favorite') endpoint = `/favorite/${targetUser.id}`;

      const res = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();

      if (!res.ok) return Alert.alert('Error', data.message || 'Action failed');

      // Send notification to target user
      const targetData = await fetchUserById(targetUser.id);
      if (targetData) {
        const title = action === 'like' ? 'New Like!' : 'New Favorite!';
        const body = `You have a new ${action} from ${user.firstName}!`;
        await sendNotification(action, targetUser.id, {
          pushToken: targetData.pushToken,
          email: targetData.email,
          title,
          body,
        });
      }

      if (action === 'like') {
        Alert.alert(
          data.message.includes('match') ? "It's a Match!" : 'Like Sent',
          data.message.includes('match')
            ? `You and ${targetUser.firstName} liked each other!`
            : `Your interest was sent to ${targetUser.firstName}`
        );
      }

      if (action === 'favorite') {
        Alert.alert('Added to Favorites!', `${targetUser.firstName} added to your favorites`);
      }

      // Auto-slide to next card
      const nextIndex = index + 1;
      if (nextIndex < users.length) {
        // Use scrollToOffset with calculated position (more stable on iOS)
        const offset = nextIndex * width;
        flatListRef.current?.scrollToOffset({ offset, animated: true });
      }
      setCurrentUserIndex(nextIndex);
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };


  const renderCard = ({ item }) => {
    const age = item.birthday ? getAge(item.birthday) : 'N/A';
    return (
      <TouchableOpacity
        style={styles.userCard}
        activeOpacity={0.9}
        onPress={() => router.push(`/user/${item.id}`)}
      >
        <Image
          source={{ uri: item.photos?.[0] || 'https://via.placeholder.com/300x400' }}
          style={styles.userImage}
        />
        <LinearGradient
          colors={['transparent', 'rgba(0,0,0,0.8)']}
          style={styles.userInfoOverlay}
        >
          <Text style={styles.userName}>
            {item.firstName || 'Unknown'}
            {item.privacy?.showAge ? `, ${age}` : ''}
            {item.privacy?.showOnlineStatus
              ? item.onlineStatus === 'online'
                ? ' 🟢'
                : ' 🔴'
              : ''}
          </Text>
          <Text style={styles.userInfo}>{item.relationshipGoals?.slice(0, 3).join(', ')}</Text>
          <Text style={styles.userInterests}>
            {item.location?.city || 'N/A'}, {item.location?.state || 'N/A'},{' '}
            {item.location?.country || 'N/A'}
          </Text>
        </LinearGradient>
      </TouchableOpacity>
    );
  };

  function getAge(birthdayString) {
    const [day, month, year] = birthdayString.split('/');
    const birthDate = new Date(`${year}-${month}-${day}`);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const hasHadBirthday =
      today.getMonth() > birthDate.getMonth() ||
      (today.getMonth() === birthDate.getMonth() && today.getDate() >= birthDate.getDate());
    if (!hasHadBirthday) age--;
    return age;
  }

  return (
    <View style={styles.container}>
      <UserInfo />
      <StatusBar barStyle="dark-content" backgroundColor="white" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.push('/tabs/matches')} activeOpacity={0.8}>
          <View style={styles.searchContainer}>
            <Search size={20} color="#999" style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search users..."
              placeholderTextColor="#999"
              value={searchQuery}
              onChangeText={setSearchQuery}
              editable={false}
              pointerEvents="none"
            />
          </View>
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        {users.length > 0 ? (
          <>
            <FlatList
              ref={flatListRef}
              data={users}
              keyExtractor={(item) => item.id}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              renderItem={renderCard}
              onMomentumScrollEnd={(e) => {
                const index = Math.round(e.nativeEvent.contentOffset.x / width);
                setCurrentUserIndex(index);
              }}
            />

            <View style={styles.actionButtons}>
              <TouchableOpacity
                style={[styles.actionButton, styles.rejectButton]}
                onPress={() => handleAction('reject')}
              >
                <X size={30} color="white" />
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.actionButton, styles.favoriteButton]}
                onPress={() => handleAction('favorite')}
              >
                <Star size={30} color="white" />
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.actionButton, styles.likeButton]}
                onPress={() => handleAction('like')}
              >
                <Heart size={30} color="white" />
              </TouchableOpacity>
            </View>
          </>
        ) : (
          <View style={styles.noMoreCards}>
            <Frown size={150} color="#999" style={{ marginBottom: 10 }} />
            <Text style={styles.noMoreText}>No more users to show</Text>
            <TouchableOpacity
              onPress={handleRestart}
              style={[styles.actionButton, styles.likeButton, { marginTop: 20 }]}
            >
              <Text style={{ color: 'white', fontWeight: 'bold' }}>Restart</Text>
            </TouchableOpacity>
          </View>
        )}
        {loadingMore && users.length === 0 && (
          <View style={styles.loadingOverlay}>
            <LoadingIndicator size={120} />
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#faf2f3ff' },
  header: { paddingTop: 20, paddingHorizontal: 20, paddingBottom: 20 },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 25,
    paddingHorizontal: 15,
    shadowColor: '#000',
    shadowOffset: { width: 1, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  searchIcon: { marginRight: 10 },
  searchInput: { flex: 1, paddingVertical: 12, fontSize: 16 },
  content: { flex: 1, alignItems: 'center', paddingHorizontal: 20 },
  userCard: {
    width: width - 40,
    height: height * 0.55,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: 'white',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    marginBottom: 20,
  },
  userImage: { width: '100%', height: '100%' },
  userInfoOverlay: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 20 },
  userName: { fontSize: 28, fontWeight: 'bold', color: 'white', marginBottom: 5 },
  userInfo: { fontSize: 16, color: 'white', marginBottom: 5 },
  userInterests: { fontSize: 14, color: 'rgba(255, 255, 255, 0.8)' },
  noMoreCards: {
    width: width - 40,
    height: height * 0.65,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 20,
    marginBottom: 20,
  },
  noMoreText: { fontSize: 18, color: 'gray', textAlign: 'center' },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    zIndex: 10000,
    marginBottom: 10,
  },
  actionButton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  rejectButton: { backgroundColor: '#FF6B6B' },
  favoriteButton: { backgroundColor: '#4ECDC4' },
  likeButton: { backgroundColor: '#FF69B4' },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#faf2f3ff',
    zIndex: 1000,
  },
});
