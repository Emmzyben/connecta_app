import { Tabs } from 'expo-router';
import {
  Home,
  MessageCircle,
  User,
  Users,
  Compass,
} from 'lucide-react-native';
import { View, Text } from 'react-native';
import { useUnreadDisplay, useUnread } from '../../hooks/UnreadContext';
import { useLikesCount, useLikesDisplay } from "../../hooks/LikesCountContext";

export default function TabLayout() {
  const unreadDisplay = useUnreadDisplay();
  const unreadRaw = useUnread();
  const likesRaw = useLikesCount();
  const likesDisplay = useLikesDisplay();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: '#FFF',
          borderTopWidth: 0,
          elevation: 0,
          shadowOpacity: 0,
          height: 80,
        },
        tabBarActiveTintColor: '#FF6B7A',
        tabBarInactiveTintColor: '#746e6eff',
        tabBarLabelStyle: {
          fontSize: 10,
          marginBottom: 5,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ size, color }) => (
            <Home size={size} color={color} />
          ),
        }}
      />

      <Tabs.Screen
        name="discover"
        options={{
          title: 'Discover',
          tabBarIcon: ({ size, color }) => (
            <View>
              <Compass size={size} color={color} />
              {likesRaw > 0 && (
                <View
                  style={{
                    position: "absolute",
                    right: -6,
                    top: -4,
                    backgroundColor: "#FF6B7A",
                    borderRadius: 12,
                    paddingHorizontal: 5,
                    minWidth: 18,
                    height: 18,
                    justifyContent: "center",
                    alignItems: "center",
                  }}
                >
                  <Text
                    style={{
                      color: "#fff",
                      fontSize: 10,
                      fontWeight: "bold",
                    }}
                  >
                    {likesDisplay}
                  </Text>
                </View>
              )}
            </View>
          ),
        }}
      />

      <Tabs.Screen
        name="groups"
        options={{
          title: 'Community',
          tabBarIcon: ({ size, color }) => (
            <Users size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="conversations"
        options={{
          title: 'Chat',
          tabBarIcon: ({ size, color }) => (
            <View>
              <MessageCircle size={size} color={color} />
              {unreadRaw > 0 && (
                <View
                  style={{
                    position: 'absolute',
                    right: -6,
                    top: -4,
                    backgroundColor: '#FF6B7A',
                    borderRadius: 12,
                    paddingHorizontal: 5,
                    minWidth: 18,
                    height: 18,
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  <Text
                    style={{
                      color: '#fff',
                      fontSize: 10,
                      fontWeight: 'bold',
                    }}
                  >
                    {unreadDisplay}
                  </Text>
                </View>
              )}
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ size, color }) => (
            <User size={size} color={color} />
          ),
        }}
      />

      {/* Hidden screens from tab bar but kept in router */}
      <Tabs.Screen
        name="favorites"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="likes"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="matches"
        options={{
          href: null,
        }}
      />
    </Tabs>
  );
}
