import React from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    StatusBar,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
    Sparkles,
    Heart,
    Star,
    ChevronRight,
    TrendingUp,
} from 'lucide-react-native';
import { useLikesCount, useLikesDisplay } from '../../hooks/LikesCountContext';

export default function DiscoverHubScreen() {
    const router = useRouter();
    const likesRaw = useLikesCount();
    const likesDisplay = useLikesDisplay();

    const hubs = [
        {
            id: 'matches',
            title: 'Matches',
            subtitle: 'Users you connected with',
            icon: Sparkles,
            color: '#FF6B7A',
            route: '/tabs/matches',
        },
        {
            id: 'likes',
            title: 'Likes',
            subtitle: 'See who liked your profile',
            icon: Heart,
            color: '#FF1493',
            route: '/tabs/likes',
            badge: likesRaw > 0 ? likesDisplay : null,
        },
        {
            id: 'favorites',
            title: 'Favorites',
            subtitle: 'People you saved for later',
            icon: Star,
            color: '#FFD700',
            route: '/tabs/favorites',
        },
    ];

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor="#FF6B7A" />
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Discover Hub</Text>
            </View>

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                <View style={styles.introSection}>
                    <TrendingUp size={48} color="#FF6B7A" style={styles.introIcon} />
                    <Text style={styles.introTitle}>Your Activity</Text>
                    <Text style={styles.introSubtitle}>
                        Manage your connections, likes, and saved profiles in one place.
                    </Text>
                </View>

                <View style={styles.hubContainer}>
                    {hubs.map((hub) => (
                        <TouchableOpacity
                            key={hub.id}
                            style={styles.hubCard}
                            onPress={() => router.push(hub.route)}
                        >
                            <View style={[styles.iconContainer, { backgroundColor: hub.color + '15' }]}>
                                <hub.icon size={28} color={hub.color} />
                            </View>
                            <View style={styles.hubInfo}>
                                <Text style={styles.hubTitle}>{hub.title}</Text>
                                <Text style={styles.hubSubtitle}>{hub.subtitle}</Text>
                            </View>
                            {hub.badge && (
                                <View style={styles.badge}>
                                    <Text style={styles.badgeText}>{hub.badge}</Text>
                                </View>
                            )}
                            <ChevronRight size={20} color="#CCC" />
                        </TouchableOpacity>
                    ))}
                </View>

                <View style={styles.footerInfo}>
                    <Text style={styles.footerText}>
                        Keep engaging to increase your points and matches!
                    </Text>
                </View>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F8F9FA',
    },
    header: {
        paddingTop: 60,
        paddingHorizontal: 20,
        paddingBottom: 25,
        backgroundColor: '#FF6B7A',
        borderBottomLeftRadius: 30,
        borderBottomRightRadius: 30,
    },
    headerTitle: {
        fontSize: 28,
        fontWeight: 'bold',
        color: 'white',
        textAlign: 'center',
    },
    content: {
        flex: 1,
    },
    introSection: {
        alignItems: 'center',
        padding: 30,
        marginTop: 10,
    },
    introIcon: {
        marginBottom: 15,
    },
    introTitle: {
        fontSize: 22,
        fontWeight: 'bold',
        color: '#333',
        marginBottom: 8,
    },
    introSubtitle: {
        fontSize: 15,
        color: '#666',
        textAlign: 'center',
        lineHeight: 22,
        paddingHorizontal: 20,
    },
    hubContainer: {
        paddingHorizontal: 20,
        marginTop: 10,
    },
    hubCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'white',
        borderRadius: 20,
        padding: 20,
        marginBottom: 15,
        elevation: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
    },
    iconContainer: {
        width: 56,
        height: 56,
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16,
    },
    hubInfo: {
        flex: 1,
    },
    hubTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#333',
        marginBottom: 4,
    },
    hubSubtitle: {
        fontSize: 13,
        color: '#888',
    },
    badge: {
        backgroundColor: '#FF6B7A',
        borderRadius: 12,
        paddingHorizontal: 8,
        paddingVertical: 2,
        marginRight: 10,
        minWidth: 24,
        alignItems: 'center',
    },
    badgeText: {
        color: 'white',
        fontSize: 12,
        fontWeight: 'bold',
    },
    footerInfo: {
        padding: 40,
        alignItems: 'center',
    },
    footerText: {
        fontSize: 14,
        color: '#AAA',
        textAlign: 'center',
        fontStyle: 'italic',
    },
});
