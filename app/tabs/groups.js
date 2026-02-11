import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Modal, TextInput, StatusBar, Image, Alert } from 'react-native';
import LoadingIndicator from '../../components/LoadingIndicator';
import { useRouter } from 'expo-router';
import { Users, Plus, X } from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BASE_URL } from '../../config/baseUrl';

export default function GroupsScreen() {
    const router = useRouter();
    const [groups, setGroups] = useState([]);
    const [loading, setLoading] = useState(true);
    const [modalVisible, setModalVisible] = useState(false);
    const [newGroup, setNewGroup] = useState({ name: '', description: '', category: '' });
    const [creating, setCreating] = useState(false);

    useEffect(() => {
        fetchGroups();
    }, []);

    const fetchGroups = async () => {
        try {
            const token = await AsyncStorage.getItem('token');
            const res = await fetch(`${BASE_URL}/groups`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const data = await res.json();
            if (res.ok) setGroups(data);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const createGroup = async () => {
        if (!newGroup.name || !newGroup.description) return;
        setCreating(true);
        try {
            const token = await AsyncStorage.getItem('token');
            const userId = await AsyncStorage.getItem('userId');

            const res = await fetch(`${BASE_URL}/groups`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({ ...newGroup, createdBy: userId })
            });

            const data = await res.json();
            if (res.ok) {
                setGroups([...groups, data.group]);
                setModalVisible(false);
                setNewGroup({ name: '', description: '', category: '' });
            }
        } catch (error) {
            console.error(error);
        } finally {
            setCreating(false);
        }
    };

    const joinAndOpenGroup = async (group) => {
        try {
            const token = await AsyncStorage.getItem('token');
            const userId = await AsyncStorage.getItem('userId');

            // Check if user is a member or requested to join
            const groupDetailsRes = await fetch(`${BASE_URL}/groups/${group.id}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const groupDetails = await groupDetailsRes.json();

            const isMember = groupDetails.members?.[userId];
            const isRequested = groupDetails.pendingRequests?.[userId];

            if (isMember) {
                // User is a member, open chat directly
                router.push(`/group-chat/${group.id}?name=${encodeURIComponent(group.name)}`);
            } else if (isRequested) {
                Alert.alert('Request Pending', 'Your join request is awaiting admin approval.');
            } else {
                // Send join request
                const userRes = await fetch(`${BASE_URL}/users/${userId}`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                const userData = await userRes.json();
                const user = userData.user;

                const res = await fetch(`${BASE_URL}/groups/${group.id}/request`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        userId,
                        userName: `${user.firstName} ${user.lastName}`,
                        userPhoto: user.photos?.[0] || null
                    })
                });

                if (res.ok) {
                    Alert.alert('Request Sent', 'Your join request has been sent to the group admin.');
                    fetchGroups(); // Refresh to update UI
                } else {
                    const error = await res.json();
                    Alert.alert('Error', error.error || 'Failed to send request');
                }
            }
        } catch (error) {
            console.error(error);
            Alert.alert('Error', 'Something went wrong');
        }
    };

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <LoadingIndicator size={120} />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <StatusBar barStyle="dark-content" backgroundColor="#FFF" />
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Groups</Text>
                <TouchableOpacity style={styles.addButton} onPress={() => setModalVisible(true)}>
                    <Plus size={24} color="#FF6B7A" />
                </TouchableOpacity>
            </View>

            <FlatList
                data={groups}
                keyExtractor={item => item.id}
                contentContainerStyle={styles.listContent}
                renderItem={({ item }) => (
                    <TouchableOpacity style={styles.groupCard} onPress={() => joinAndOpenGroup(item)}>
                        <View style={styles.groupIcon}>
                            <Users size={30} color="#FFF" />
                        </View>
                        <View style={styles.groupInfo}>
                            <Text style={styles.groupName}>{item.name}</Text>
                            <Text style={styles.groupDescription} numberOfLines={2}>{item.description}</Text>
                            <View style={styles.groupMeta}>
                                <Text style={styles.groupCategory}>{item.category}</Text>
                                <Text style={styles.groupMembers}>{item.memberCount || 0} members</Text>
                            </View>
                        </View>
                    </TouchableOpacity>
                )}
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <Text style={styles.emptyText}>No groups found. Create one!</Text>
                    </View>
                }
            />

            <Modal
                animationType="slide"
                transparent={true}
                visible={modalVisible}
                onRequestClose={() => setModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Create New Group</Text>
                            <TouchableOpacity onPress={() => setModalVisible(false)}>
                                <X size={24} color="#333" />
                            </TouchableOpacity>
                        </View>

                        <TextInput
                            style={styles.input}
                            placeholder="Group Name"
                            value={newGroup.name}
                            onChangeText={t => setNewGroup({ ...newGroup, name: t })}
                        />
                        <TextInput
                            style={styles.input}
                            placeholder="Category (e.g., Hiking, Tech)"
                            value={newGroup.category}
                            onChangeText={t => setNewGroup({ ...newGroup, category: t })}
                        />
                        <TextInput
                            style={[styles.input, styles.textArea]}
                            placeholder="Description"
                            value={newGroup.description}
                            onChangeText={t => setNewGroup({ ...newGroup, description: t })}
                            multiline
                        />

                        <TouchableOpacity
                            style={styles.createButton}
                            onPress={createGroup}
                            disabled={creating}
                        >
                            <Text style={styles.createButtonText}>
                                {creating ? 'Creating...' : 'Create Group'}
                            </Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFF',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    header: {
        paddingTop: 50,
        paddingHorizontal: 20,
        paddingBottom: 20,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: '#FFF',
        elevation: 2,
        shadowColor: '#000',
        shadowOpacity: 0.1,
        shadowRadius: 5,
    },
    headerTitle: {
        fontSize: 28,
        fontWeight: 'bold',
        color: '#333',
    },
    addButton: {
        padding: 10,
    },
    listContent: {
        padding: 20,
    },
    groupCard: {
        flexDirection: 'row',
        backgroundColor: '#fff',
        borderRadius: 15,
        padding: 15,
        marginBottom: 15,
        elevation: 2,
        shadowColor: '#000',
        shadowOpacity: 0.05,
        shadowRadius: 5,
        borderWidth: 1,
        borderColor: '#eee',
        alignItems: 'center',
    },
    groupIcon: {
        width: 60,
        height: 60,
        borderRadius: 30,
        backgroundColor: '#FF6B7A',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 15,
    },
    groupInfo: {
        flex: 1,
    },
    groupName: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#333',
        marginBottom: 4,
    },
    groupDescription: {
        fontSize: 14,
        color: '#666',
        marginBottom: 6,
    },
    groupMeta: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    groupCategory: {
        fontSize: 12,
        color: '#FF6B7A',
        backgroundColor: '#FFF0F5',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 10,
        fontWeight: '600',
    },
    groupMembers: {
        fontSize: 12,
        color: '#666',
        fontWeight: '500',
    },
    emptyContainer: {
        alignItems: 'center',
        marginTop: 50,
    },
    emptyText: {
        color: '#999',
        fontSize: 16,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: 'white',
        borderTopLeftRadius: 25,
        borderTopRightRadius: 25,
        padding: 25,
        minHeight: 400,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    modalTitle: {
        fontSize: 22,
        fontWeight: 'bold',
        color: '#333',
    },
    input: {
        backgroundColor: '#f8f9fa',
        borderRadius: 10,
        padding: 15,
        marginBottom: 15,
        fontSize: 16,
        borderWidth: 1,
        borderColor: '#eee',
    },
    textArea: {
        height: 100,
        textAlignVertical: 'top',
    },
    createButton: {
        backgroundColor: '#FF6B7A',
        padding: 15,
        borderRadius: 10,
        alignItems: 'center',
        marginTop: 10,
    },
    createButtonText: {
        color: 'white',
        fontSize: 16,
        fontWeight: 'bold',
    },
});
