import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, FlatList, KeyboardAvoidingView, Platform, StatusBar, Image, Alert, Modal, ScrollView } from 'react-native';
import LoadingIndicator from '../../components/LoadingIndicator';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Send, ArrowLeft, Users, LogOut, UserPlus, UserMinus, Trash2, Shield, X } from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BASE_URL } from '../../config/baseUrl';

export default function GroupChatScreen() {
    const { id: groupId, name } = useLocalSearchParams();
    const router = useRouter();
    const [messages, setMessages] = useState([]);
    const [inputText, setInputText] = useState('');
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [userId, setUserId] = useState(null);
    const [isAdmin, setIsAdmin] = useState(false);
    const [isMember, setIsMember] = useState(false);
    const [members, setMembers] = useState([]);
    const [pendingRequests, setPendingRequests] = useState([]);
    const [membersModalVisible, setMembersModalVisible] = useState(false);
    const [requestsModalVisible, setRequestsModalVisible] = useState(false);
    const flatListRef = useRef(null);

    useEffect(() => {
        loadUser();
        checkMembership();
    }, [groupId]);

    useEffect(() => {
        if (isMember) {
            fetchMessages();
            const interval = setInterval(fetchMessages, 5000); // Poll every 5s
            return () => clearInterval(interval);
        }
    }, [isMember]);

    const loadUser = async () => {
        const id = await AsyncStorage.getItem('userId');
        setUserId(id);
    };

    const checkMembership = async () => {
        try {
            const token = await AsyncStorage.getItem('token');
            const id = await AsyncStorage.getItem('userId');

            const res = await fetch(`${BASE_URL}/groups/${groupId}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const group = await res.json();

            const memberStatus = group.members?.[id] || false;
            // Admin if in admins list OR if they are the creator
            const adminStatus = group.admins?.[id] || group.createdBy === id;

            setIsMember(memberStatus);
            setIsAdmin(adminStatus);
            setLoading(false);
        } catch (error) {
            console.error(error);
            setLoading(false);
        }
    };

    const fetchMessages = async () => {
        try {
            const token = await AsyncStorage.getItem('token');
            const res = await fetch(`${BASE_URL}/groups/${groupId}/messages`, {
                headers: { Authorization: `Bearer ${token}` }
            });

            if (res.ok) {
                const data = await res.json();
                setMessages(data);
            }
        } catch (error) {
            console.error(error);
        }
    };

    const fetchMembers = async () => {
        try {
            const token = await AsyncStorage.getItem('token');
            const res = await fetch(`${BASE_URL}/groups/${groupId}/members`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                setMembers(data);
            }
        } catch (error) {
            console.error(error);
        }
    };

    const fetchPendingRequests = async () => {
        try {
            const token = await AsyncStorage.getItem('token');
            const res = await fetch(`${BASE_URL}/groups/${groupId}/pending`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                setPendingRequests(data);
            }
        } catch (error) {
            console.error(error);
        }
    };

    const sendMessage = async () => {
        if (!inputText.trim()) return;
        setSending(true);
        try {
            const token = await AsyncStorage.getItem('token');
            const storedUserId = await AsyncStorage.getItem('userId');

            const userRes = await fetch(`${BASE_URL}/users/${storedUserId}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const userData = await userRes.json();
            const user = userData.user;

            const res = await fetch(`${BASE_URL}/groups/${groupId}/messages`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    text: inputText,
                    senderId: storedUserId,
                    senderName: user ? `${user.firstName} ${user.lastName}` : 'User',
                    senderPhoto: user?.photos?.[0] || null
                })
            });

            if (res.ok) {
                setInputText('');
                fetchMessages(); // Refresh immediately
            }
        } catch (error) {
            console.error(error);
        } finally {
            setSending(false);
        }
    };

    const handleLeaveGroup = () => {
        Alert.alert(
            'Leave Group',
            'Are you sure you want to leave this group?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Leave',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            const token = await AsyncStorage.getItem('token');
                            const res = await fetch(`${BASE_URL}/groups/${groupId}/leave`, {
                                method: 'DELETE',
                                headers: {
                                    'Content-Type': 'application/json',
                                    Authorization: `Bearer ${token}`
                                },
                                body: JSON.stringify({ userId })
                            });

                            if (res.ok) {
                                Alert.alert('Success', 'You have left the group');
                                router.back();
                            } else {
                                const error = await res.json();
                                Alert.alert('Error', error.error);
                            }
                        } catch (error) {
                            console.error(error);
                            Alert.alert('Error', 'Failed to leave group');
                        }
                    }
                }
            ]
        );
    };

    const handleDeleteGroup = () => {
        Alert.alert(
            'Delete Group',
            'Are you sure you want to permanently delete this group? This cannot be undone.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            const token = await AsyncStorage.getItem('token');
                            const res = await fetch(`${BASE_URL}/groups/${groupId}`, {
                                method: 'DELETE',
                                headers: {
                                    'Content-Type': 'application/json',
                                    Authorization: `Bearer ${token}`
                                },
                                body: JSON.stringify({ adminId: userId })
                            });

                            if (res.ok) {
                                Alert.alert('Success', 'Group deleted successfully');
                                router.replace('/tabs/groups');
                            } else {
                                const error = await res.json();
                                Alert.alert('Error', error.error);
                            }
                        } catch (error) {
                            console.error(error);
                            Alert.alert('Error', 'Failed to delete group');
                        }
                    }
                }
            ]
        );
    };

    const handleRemoveMember = (memberId, memberName) => {
        Alert.alert(
            'Remove Member',
            `Remove ${memberName} from this group?`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Remove',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            const token = await AsyncStorage.getItem('token');
                            const res = await fetch(`${BASE_URL}/groups/${groupId}/remove/${memberId}`, {
                                method: 'POST',
                                headers: {
                                    'Content-Type': 'application/json',
                                    Authorization: `Bearer ${token}`
                                },
                                body: JSON.stringify({ adminId: userId })
                            });

                            if (res.ok) {
                                Alert.alert('Success', 'Member removed');
                                fetchMembers();
                            } else {
                                const error = await res.json();
                                Alert.alert('Error', error.error);
                            }
                        } catch (error) {
                            console.error(error);
                            Alert.alert('Error', 'Failed to remove member');
                        }
                    }
                }
            ]
        );
    };

    const handleApproveRequest = async (requestUserId) => {
        try {
            const token = await AsyncStorage.getItem('token');
            const res = await fetch(`${BASE_URL}/groups/${groupId}/approve/${requestUserId}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({ adminId: userId })
            });

            if (res.ok) {
                Alert.alert('Success', 'User approved');
                fetchPendingRequests();
            } else {
                const error = await res.json();
                Alert.alert('Error', error.error);
            }
        } catch (error) {
            console.error(error);
            Alert.alert('Error', 'Failed to approve request');
        }
    };

    const handleRejectRequest = async (requestUserId) => {
        try {
            const token = await AsyncStorage.getItem('token');
            const res = await fetch(`${BASE_URL}/groups/${groupId}/reject/${requestUserId}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({ adminId: userId })
            });

            if (res.ok) {
                fetchPendingRequests();
            } else {
                const error = await res.json();
                Alert.alert('Error', error.error);
            }
        } catch (error) {
            console.error(error);
            Alert.alert('Error', 'Failed to reject request');
        }
    };

    const handleMakeAdmin = (memberId, memberName) => {
        Alert.alert(
            'Make Admin',
            `Promote ${memberName} to admin?`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Promote',
                    onPress: async () => {
                        try {
                            const token = await AsyncStorage.getItem('token');
                            const res = await fetch(`${BASE_URL}/groups/${groupId}/make-admin/${memberId}`, {
                                method: 'POST',
                                headers: {
                                    'Content-Type': 'application/json',
                                    Authorization: `Bearer ${token}`
                                },
                                body: JSON.stringify({ adminId: userId })
                            });

                            if (res.ok) {
                                Alert.alert('Success', 'User promoted to admin');
                                fetchMembers();
                            } else {
                                const error = await res.json();
                                Alert.alert('Error', error.error);
                            }
                        } catch (error) {
                            console.error(error);
                            Alert.alert('Error', 'Failed to promote user');
                        }
                    }
                }
            ]
        );
    };

    const openMembersModal = () => {
        fetchMembers();
        setMembersModalVisible(true);
    };

    const openRequestsModal = () => {
        fetchPendingRequests();
        setRequestsModalVisible(true);
    };

    const renderMessage = ({ item }) => {
        const isMe = item.senderId === userId;
        return (
            <View style={[styles.messageContainer, isMe ? styles.myMessageContainer : styles.otherMessageContainer]}>
                {!isMe && (
                    <Image source={{ uri: item.senderPhoto || 'https://via.placeholder.com/40' }} style={styles.avatar} />
                )}
                <View style={[styles.messageBubble, isMe ? styles.myMessage : styles.otherMessage]}>
                    {!isMe && <Text style={styles.senderName}>{item.senderName}</Text>}
                    <Text style={[styles.messageText, isMe ? styles.myMessageText : styles.otherMessageText]}>{item.text}</Text>
                    <Text style={styles.timestamp}>{new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Text>
                </View>
            </View>
        );
    };

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <LoadingIndicator size={120} />
            </View>
        );
    }

    if (!isMember) {
        return (
            <View style={styles.container}>
                <StatusBar barStyle="light-content" backgroundColor="#FF6B7A" />
                <View style={styles.header}>
                    <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
                        <ArrowLeft size={24} color="white" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>{decodeURIComponent(name || 'Group')}</Text>
                    <View style={{ width: 40 }} />
                </View>
                <View style={styles.notMemberContainer}>
                    <Text style={styles.notMemberText}>You are not a member of this group</Text>
                    <Text style={styles.notMemberSubText}>Please send a join request from the groups list</Text>
                </View>
            </View>
        );
    }

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === "ios" ? "padding" : undefined}
            keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
        >
            <StatusBar barStyle="light-content" backgroundColor="#FF6B7A" />
            <View style={styles.header}>
                <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
                    <ArrowLeft size={24} color="white" />
                </TouchableOpacity>
                <View style={{ flex: 1 }}>
                    <Text style={styles.headerTitle}>{decodeURIComponent(name || 'Group Chat')}</Text>
                </View>
                <TouchableOpacity style={styles.headerButton} onPress={openMembersModal}>
                    <Users size={22} color="white" />
                </TouchableOpacity>
                {isAdmin && (
                    <TouchableOpacity style={styles.headerButton} onPress={openRequestsModal}>
                        <UserPlus size={22} color="white" />
                    </TouchableOpacity>
                )}
                <TouchableOpacity style={styles.headerButton} onPress={handleLeaveGroup}>
                    <LogOut size={22} color="white" />
                </TouchableOpacity>
            </View>

            <FlatList
                ref={flatListRef}
                data={messages}
                renderItem={renderMessage}
                keyExtractor={item => item.id}
                contentContainerStyle={styles.listContent}
                onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
            />

            <View style={styles.inputContainer}>
                <TextInput
                    style={styles.input}
                    placeholder="Type a message..."
                    value={inputText}
                    onChangeText={setInputText}
                    multiline
                />
                <TouchableOpacity style={styles.sendButton} onPress={sendMessage} disabled={sending}>
                    <Send size={20} color="white" />
                </TouchableOpacity>
            </View>

            {/* Members Modal */}
            <Modal
                animationType="slide"
                transparent={true}
                visible={membersModalVisible}
                onRequestClose={() => setMembersModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Group Members</Text>
                            <TouchableOpacity onPress={() => setMembersModalVisible(false)}>
                                <X size={24} color="#333" />
                            </TouchableOpacity>
                        </View>
                        <ScrollView>
                            {members.map((member) => (
                                <View key={member.id} style={styles.memberItem}>
                                    <Image source={{ uri: member.photo || 'https://via.placeholder.com/50' }} style={styles.memberPhoto} />
                                    <View style={{ flex: 1 }}>
                                        <Text style={styles.memberName}>{member.name}</Text>
                                        {member.isAdmin && <Text style={styles.adminBadge}>Admin</Text>}
                                    </View>
                                    {isAdmin && member.id !== userId && (
                                        <View style={styles.memberActions}>
                                            {!member.isAdmin && (
                                                <TouchableOpacity onPress={() => handleMakeAdmin(member.id, member.name)}>
                                                    <Shield size={20} color="#FF6B7A" />
                                                </TouchableOpacity>
                                            )}
                                            <TouchableOpacity onPress={() => handleRemoveMember(member.id, member.name)}>
                                                <UserMinus size={20} color="#FF4444" />
                                            </TouchableOpacity>
                                        </View>
                                    )}
                                </View>
                            ))}
                        </ScrollView>
                        {isAdmin && (
                            <TouchableOpacity style={styles.deleteGroupButton} onPress={handleDeleteGroup}>
                                <Trash2 size={20} color="white" />
                                <Text style={styles.deleteGroupText}>Delete Group</Text>
                            </TouchableOpacity>
                        )}
                    </View>
                </View>
            </Modal>

            {/* Pending Requests Modal (Admin Only) */}
            {isAdmin && (
                <Modal
                    animationType="slide"
                    transparent={true}
                    visible={requestsModalVisible}
                    onRequestClose={() => setRequestsModalVisible(false)}
                >
                    <View style={styles.modalOverlay}>
                        <View style={styles.modalContent}>
                            <View style={styles.modalHeader}>
                                <Text style={styles.modalTitle}>Join Requests</Text>
                                <TouchableOpacity onPress={() => setRequestsModalVisible(false)}>
                                    <X size={24} color="#333" />
                                </TouchableOpacity>
                            </View>
                            <ScrollView>
                                {pendingRequests.length === 0 ? (
                                    <Text style={styles.emptyText}>No pending requests</Text>
                                ) : (
                                    pendingRequests.map((request) => (
                                        <View key={request.userId} style={styles.requestItem}>
                                            <Image source={{ uri: request.userPhoto || 'https://via.placeholder.com/50' }} style={styles.memberPhoto} />
                                            <View style={{ flex: 1 }}>
                                                <Text style={styles.memberName}>{request.userName}</Text>
                                                <Text style={styles.requestTime}>
                                                    {new Date(request.requestedAt).toLocaleDateString()}
                                                </Text>
                                            </View>
                                            <View style={styles.requestActions}>
                                                <TouchableOpacity
                                                    style={styles.approveButton}
                                                    onPress={() => handleApproveRequest(request.userId)}
                                                >
                                                    <Text style={styles.approveButtonText}>Approve</Text>
                                                </TouchableOpacity>
                                                <TouchableOpacity
                                                    style={styles.rejectButton}
                                                    onPress={() => handleRejectRequest(request.userId)}
                                                >
                                                    <Text style={styles.rejectButtonText}>Reject</Text>
                                                </TouchableOpacity>
                                            </View>
                                        </View>
                                    ))
                                )}
                            </ScrollView>
                        </View>
                    </View>
                </Modal>
            )}
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F5F5F5',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    notMemberContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    notMemberText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#333',
        marginBottom: 10,
    },
    notMemberSubText: {
        fontSize: 14,
        color: '#666',
        textAlign: 'center',
    },
    header: {
        paddingTop: 50,
        paddingHorizontal: 20,
        paddingBottom: 20,
        backgroundColor: '#FF6B7A',
        flexDirection: 'row',
        alignItems: 'center',
        elevation: 4,
    },
    backButton: {
        padding: 5,
        marginRight: 15,
    },
    headerButton: {
        padding: 5,
        marginLeft: 10,
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: 'white',
    },
    listContent: {
        padding: 20,
        paddingBottom: 20,
    },
    messageContainer: {
        marginBottom: 15,
        flexDirection: 'row',
        alignItems: 'flex-end',
    },
    myMessageContainer: {
        justifyContent: 'flex-end',
    },
    otherMessageContainer: {
        justifyContent: 'flex-start',
    },
    avatar: {
        width: 30,
        height: 30,
        borderRadius: 15,
        marginRight: 8,
        backgroundColor: '#ddd',
    },
    messageBubble: {
        maxWidth: '75%',
        padding: 12,
        borderRadius: 20,
    },
    myMessage: {
        backgroundColor: '#FF6B7A',
        borderBottomRightRadius: 4,
    },
    otherMessage: {
        backgroundColor: 'white',
        borderBottomLeftRadius: 4,
    },
    senderName: {
        fontSize: 12,
        color: '#FF6B7A',
        fontWeight: 'bold',
        marginBottom: 4,
    },
    messageText: {
        fontSize: 16,
    },
    myMessageText: {
        color: 'white',
    },
    otherMessageText: {
        color: '#333',
    },
    timestamp: {
        fontSize: 10,
        color: 'rgba(0,0,0,0.3)',
        alignSelf: 'flex-end',
        marginTop: 4,
    },
    inputContainer: {
        flexDirection: 'row',
        padding: 10,
        backgroundColor: 'white',
        alignItems: 'center',
        borderTopWidth: 1,
        borderTopColor: '#f0f0f0',
    },
    input: {
        flex: 1,
        backgroundColor: '#f9f9f9',
        borderRadius: 20,
        paddingHorizontal: 15,
        paddingVertical: 10,
        marginRight: 10,
        maxHeight: 100,
    },
    sendButton: {
        backgroundColor: '#FF6B7A',
        width: 44,
        height: 44,
        borderRadius: 22,
        justifyContent: 'center',
        alignItems: 'center',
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
        maxHeight: '80%',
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
    memberItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0',
    },
    memberPhoto: {
        width: 50,
        height: 50,
        borderRadius: 25,
        marginRight: 15,
    },
    memberName: {
        fontSize: 16,
        fontWeight: '600',
        color: '#333',
    },
    adminBadge: {
        fontSize: 12,
        color: '#FF6B7A',
        fontWeight: '600',
        marginTop: 2,
    },
    memberActions: {
        flexDirection: 'row',
        gap: 15,
    },
    deleteGroupButton: {
        flexDirection: 'row',
        backgroundColor: '#FF4444',
        padding: 15,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 20,
        gap: 10,
    },
    deleteGroupText: {
        color: 'white',
        fontWeight: 'bold',
        fontSize: 16,
    },
    requestItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0',
    },
    requestTime: {
        fontSize: 12,
        color: '#999',
        marginTop: 2,
    },
    requestActions: {
        flexDirection: 'row',
        gap: 10,
    },
    approveButton: {
        backgroundColor: '#4CAF50',
        paddingHorizontal: 15,
        paddingVertical: 8,
        borderRadius: 8,
    },
    approveButtonText: {
        color: 'white',
        fontWeight: '600',
        fontSize: 14,
    },
    rejectButton: {
        backgroundColor: '#f0f0f0',
        paddingHorizontal: 15,
        paddingVertical: 8,
        borderRadius: 8,
    },
    rejectButtonText: {
        color: '#666',
        fontWeight: '600',
        fontSize: 14,
    },
    emptyText: {
        textAlign: 'center',
        color: '#999',
        fontSize: 16,
        marginTop: 20,
    },
});
