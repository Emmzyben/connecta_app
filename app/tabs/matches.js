import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  TextInput,
  Modal,
  StatusBar,
  useWindowDimensions,
  Dimensions,
} from 'react-native';
import { Search, Filter } from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import FilterModal from '../../components/FilterModal';
import LoadingIndicator from '../../components/LoadingIndicator';
import { BASE_URL } from '../../config/baseUrl';

const API_URL = BASE_URL;
const { width: SCREEN_WIDTH } = Dimensions.get('window');


export default function MatchesScreen() {
  const { width } = useWindowDimensions(); // Get width safely

  const [matches, setMatches] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    minAge: '',
    maxAge: '',
    gender: '',
    location: '',
  });

  const router = useRouter();



  const [lastId, setLastId] = useState(null);
  const [hasMore, setHasMore] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchMatches = async (reset = false) => {
    if (loading || (!hasMore && !reset)) return;

    setLoading(true);
    const userId = await AsyncStorage.getItem('userId');
    if (!userId) return;

    try {
      const token = await AsyncStorage.getItem('token');
      const currentLastId = reset ? null : lastId;

      const query = new URLSearchParams({
        search: searchQuery,
        minAge: filters.minAge,
        maxAge: filters.maxAge,
        gender: filters.gender,
        location: filters.location,
        limit: 20,
        ...(currentLastId && { lastId: currentLastId })
      }).toString();

      const res = await fetch(`${API_URL}/matches/${userId}?${query}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await res.json();

      if (reset) {
        setMatches(data.matches || []);
      } else {
        setMatches(prev => [...prev, ...(data.matches || [])]);
      }

      setLastId(data.lastId || null);
      if (!data.lastId || (data.matches && data.matches.length < 10)) {
        setHasMore(false);
      } else {
        setHasMore(true);
      }
    } catch (err) {
      console.error('Failed to fetch matches:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMatches(true);
  }, [searchQuery, filters]);

  const handleEndReached = () => {
    if (hasMore && !loading) {
      fetchMatches();
    }
  };


  const filteredMatches = matches.filter(match => {
    const matchesSearch =
      match.firstName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      match.lastName?.toLowerCase().includes(searchQuery.toLowerCase());

    const age = match.birthday
      ? new Date().getFullYear() - new Date(match.birthday).getFullYear()
      : null;

    if (filters.minAge && age && age < parseInt(filters.minAge)) return false;
    if (filters.maxAge && age && age > parseInt(filters.maxAge)) return false;
    if (filters.gender && match.gender !== filters.gender) return false;


    return matchesSearch;
  });

  const renderMatchItem = ({ item }) => {
    function getAge(birthdayString) {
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

    const age = item.birthday ? getAge(item.birthday) : 'N/A';

    return (
      <TouchableOpacity style={styles.matchCard} onPress={() => router.push(`/user/${item.id}`)}>
        <Image
          source={{ uri: item.photos && item.photos[0] ? item.photos[0] : 'https://via.placeholder.com/150' }}
          style={styles.matchImage}
        />
        <View style={styles.matchInfo}>
          <Text style={styles.matchName}>
            {[
              item.firstName,
              item.lastName,
              item.privacy?.showAge && age ? `(${age})` : null,
              item.privacy?.showOnlineStatus
                ? item.onlineStatus === 'online'
                  ? '🟢'
                  : '🔴'
                : null,
            ]
              .filter(Boolean)
              .join(' ')}
          </Text>

          <Text style={styles.matchInterests}>
            {item.location?.city}, {item.location?.state}, {item.location?.country}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };


  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#FF6B7A" />
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Your Matches</Text>

        <View style={styles.searchContainer}>
          <Search size={20} color="#999" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search matches..."
            placeholderTextColor="#999"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          <TouchableOpacity onPress={() => setFilterModalVisible(true)}>
            <Filter size={20} color="#999" />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.content}>
        {loading && matches.length === 0 ? (
          <View style={styles.loadingOverlay}>
            <LoadingIndicator size={120} />
          </View>
        ) : (
          <FlatList
            data={filteredMatches}
            renderItem={renderMatchItem}
            keyExtractor={(item) => item.id}
            numColumns={2}
            columnWrapperStyle={{ justifyContent: 'space-between', marginBottom: 15 }}
            contentContainerStyle={{ paddingHorizontal: 20 }}
            showsVerticalScrollIndicator={false}
            onEndReached={handleEndReached}
            onEndReachedThreshold={0.5}
            ListFooterComponent={() =>
              loading && matches.length > 0 ? (
                <View style={{ paddingVertical: 20 }}>
                  <LoadingIndicator size={40} />
                </View>
              ) : null
            }
          />

        )}
      </View>

      <FilterModal
        visible={filterModalVisible}
        onClose={() => setFilterModalVisible(false)}
        filters={filters}
        setFilters={setFilters}
        styles={styles}
      />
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
    paddingBottom: 20,
    backgroundColor: '#FF6B7A',
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: 'white',
    textAlign: 'center',
    marginBottom: 20,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 25,
    paddingHorizontal: 15,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 16,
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
  matchCard: {
    width: (SCREEN_WIDTH - 60) / 2,
    backgroundColor: 'white',
    borderRadius: 15,
    padding: 10,
    marginBottom: 15,
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
  },
  matchImage: {
    width: 100,
    height: 100,
    borderRadius: 12,
    marginBottom: 10,
  },
  matchInfo: {
    alignItems: 'center',
  },
  matchName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 3,
    textAlign: 'center',
  },
  matchAge: {
    fontSize: 13,
    color: '#666',
    marginBottom: 3,
  },
  matchGoals: {
    fontSize: 12,
    color: '#FF1493',
    marginBottom: 3,
    textAlign: 'center',
  },
  matchInterests: {
    fontSize: 11,
    color: '#999',
    textAlign: 'center',
  },


});