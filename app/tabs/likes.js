import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, Image, StyleSheet, StatusBar, useWindowDimensions, Dimensions,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Frown } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { useNotification } from '../../hooks/NotificationContext';
import { BASE_URL } from '../../config/baseUrl';
import { useUser } from '../../hooks/UserContext';
import { useFocusEffect } from '@react-navigation/native';
import LoadingIndicator from '../../components/LoadingIndicator';

const API_URL = BASE_URL;
const TAB_NAMES = ['My Likes', 'Requests', 'Mutuals'];
const { width: SCREEN_WIDTH } = Dimensions.get('window');


const fetchUserById = async (userId) => {
  try {
    const token = await AsyncStorage.getItem('token');
    if (!token) throw new Error('No authentication token found');

    const response = await fetch(`${API_URL}/users/${userId}`, {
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

export default function LikesScreen() {
  const { width } = useWindowDimensions(); // Get width safely

  const [tab, setTab] = useState('My Likes');
  const [myLikes, setMyLikes] = useState([]);
  const [likesReceived, setLikesReceived] = useState([]);
  const [mutualLikes, setMutualLikes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [userId, setUserId] = useState(null);
  const [isPremium, setIsPremium] = useState(false);


  const router = useRouter();
  const { sendNotification } = useNotification();
  const { user } = useUser();

  useEffect(() => {
    if (user) {
      setUserId(user.id);
      setIsPremium(user.isPremium);
    }
  }, [user]);

  const fetchLikes = async () => {
    if (!userId) return;
    const token = await AsyncStorage.getItem('token');
    console.log(isPremium);
    setLoading(true);

    try {
      const res = await fetch(`${API_URL}/likes/${userId}/likes`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setMyLikes(data.sent || []);
      setLikesReceived(data.received || []);
      setMutualLikes(data.mutual || []);
    } catch (err) {
      console.error('Failed to fetch likes', err);
    } finally {
      setLoading(false);
    }
  };

  // Run on screen focus
  useFocusEffect(
    useCallback(() => {
      fetchLikes();
    }, [userId])
  );

  const handleLikeBack = async (targetId, name) => {
    if (!userId) return;
    const token = await AsyncStorage.getItem('token');

    await fetch(`${API_URL}/likes/${userId}/like-back/${targetId}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });

    // Send notification to target user
    const targetData = await fetchUserById(targetId);
    if (targetData) {
      await sendNotification('like-back', targetId, {
        pushToken: targetData.pushToken,
        email: targetData.email,
        title: 'Like Back!',
        body: `You have a like back from ${user.firstName}!`,
      });
    }

    alert(`You liked ${name} back!`);
  };


  const getTimeAgo = (timestamp) => {
    if (!timestamp) return '';
    const now = new Date();
    const past = new Date(timestamp);
    const diffMs = now - past;
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} min${diffMins > 1 ? 's' : ''} ago`;

    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours} hr${diffHours > 1 ? 's' : ''} ago`;

    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
  };

  const renderItem = ({ item }) => {
    const age = getAge(item.birthday);

    return (
      <View style={styles.likeCard}>
        <TouchableOpacity onPress={() => router.push(`/user/${item.id}`)}>
          <Image
            source={{ uri: item.photos?.[0] || 'https://via.placeholder.com/100x100' }}
            style={styles.likeImage}
          />
        </TouchableOpacity>

        <View style={styles.likeInfo}>
          <TouchableOpacity onPress={() => router.push(`/user/${item.id}`)}>
            <Text style={styles.likeName}>
              {item.firstName} {item.lastName}
              {item.privacy?.showAge && age ? ` (${age})` : ''}
              {item.privacy?.showOnlineStatus
                ? item.onlineStatus === 'online'
                  ? ' 🟢'
                  : ' 🔴'
                : ''}
            </Text>

            <Text style={styles.likeGoals}>
              {item.relationshipGoals?.slice(0, 3).join(', ')}
            </Text>
            <Text style={styles.likeInterests}>
              {item.location?.city}, {item.location?.state}, {item.location?.country}
            </Text>
            <Text style={styles.likeTimestamp}>{getTimeAgo(item.timestamp)}</Text>
          </TouchableOpacity>

          {tab === 'Requests' && (
            <TouchableOpacity
              style={styles.acceptButton}
              onPress={() => handleLikeBack(item.id, item.firstName)}
            >
              <Text style={styles.acceptText}>Like Back</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  };


  const getTabData = () => {
    switch (tab) {
      case 'My Likes':
        return myLikes;
      case 'Requests':
        return likesReceived;
      case 'Mutuals':
        return mutualLikes;
      default:
        return [];
    }
  };

  const getAge = (dob) => {
    if (!dob) return 'N/A';
    const [day, month, year] = dob.split('/');
    const birthDate = new Date(`${year}-${month}-${day}`);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    if (
      today.getMonth() < birthDate.getMonth() ||
      (today.getMonth() === birthDate.getMonth() && today.getDate() < birthDate.getDate())
    ) {
      age--;
    }
    return age;
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#FF6B7A" />
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Likes</Text>
        <View style={styles.tabs}>
          {TAB_NAMES.map((name) => {
            let count = 0;
            if (name === 'My Likes') count = myLikes.length;
            if (name === 'Requests') count = likesReceived.length;
            if (name === 'Mutuals') count = mutualLikes.length;

            return (
              <TouchableOpacity
                key={name}
                style={[styles.tabButton, tab === name && styles.tabSelected]}
                onPress={() => setTab(name)}
              >
                <Text style={tab === name ? styles.tabTextSelected : styles.tabText}>
                  {name} ({count})
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={styles.content}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <LoadingIndicator size={120} />
            <Text style={styles.loadingText}>Fetching likes...</Text>
          </View>
        ) : tab === 'Requests' && !isPremium ? (
          <View style={{ alignItems: 'center', marginTop: 50 }}>
            <Frown size={100} color="#999" style={{ marginBottom: 10 }} />
            <Text style={{ fontSize: 16, color: '#999' }}>
              Upgrade to Premium to view requests
            </Text>
            <TouchableOpacity
              style={[styles.acceptButton, { marginTop: 15 }]}
              onPress={() => router.push('/settings/subscription')}
            >
              <Text style={styles.acceptText}>Upgrade Now</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            data={getTabData()}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            numColumns={2}
            columnWrapperStyle={{ justifyContent: 'space-between', marginBottom: 15 }}
            ListEmptyComponent={
              <View style={{ alignItems: 'center', marginTop: 50 }}>
                <Frown size={100} color="#999" style={{ marginBottom: 10 }} />
                <Text style={{ fontSize: 16, color: '#999' }}>No Likes</Text>
              </View>
            }
          />


        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'white' },
  header: {
    paddingTop: 50,
    paddingHorizontal: 20,
    paddingBottom: 10,
    backgroundColor: '#FF6B7A',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 10,
    textAlign: 'center',
  },
  tabs: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  tabButton: {
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 20,
  },
  tabSelected: {
    backgroundColor: '#fff',
  },
  tabText: {
    color: 'white',
    fontWeight: 'bold',
  },
  tabTextSelected: {
    color: '#FF6B7A',
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  likeCard: {
    width: (SCREEN_WIDTH - 60) / 2,
    backgroundColor: '#f9f9f9',
    borderRadius: 15,
    padding: 10,
    marginBottom: 15,
    alignItems: 'flex-start',
    elevation: 2,
  },
  likeImage: {
    width: 140,
    height: 150,
    borderRadius: 15,
    marginBottom: 10,
  },
  likeInfo: {
    width: '100%',
    alignItems: 'flex-start',
  },
  likeName: {
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'left',
  },
  likeGoals: {
    fontSize: 12,
    color: '#FF1493',
    textAlign: 'left',
    marginTop: 2,
  },
  likeInterests: {
    fontSize: 11,
    color: '#999',
    textAlign: 'left',
    marginTop: 2,
  },
  likeTimestamp: {
    fontSize: 10,
    color: '#aaa',
    marginTop: 4,
    textAlign: 'left',
  },
  acceptButton: {
    marginTop: 8,
    backgroundColor: '#FF6B7A',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  acceptText: {
    color: 'white',
    fontWeight: 'bold',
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
});
