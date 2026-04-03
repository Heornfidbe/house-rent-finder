// src/screens/ChatListScreen.js
import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    ActivityIndicator,
    Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import {
    collection,
    query,
    where,
    orderBy,
    onSnapshot,
    doc,
} from 'firebase/firestore';
import { db } from '../services/firebaseConfig';
import { useAuth } from '../context/AuthContext';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '../styles/theme';

const ChatItem = ({ item, isAdmin, currentUser, navigation }) => {
    const [propStatus, setPropStatus] = useState({ isSold: item.isSold, assignedTo: item.assignedTo });
    const displayName = isAdmin ? item.userName : 'Owner';

    useEffect(() => {
        // Listen to property status for real-time badge updates
        if (item.propertyId) {
            const unsubscribe = onSnapshot(doc(db, 'properties', item.propertyId), (doc) => {
                if (doc.exists()) {
                    setPropStatus(doc.data());
                }
            });
            return unsubscribe;
        }
    }, [item.propertyId]);

    const getTimeAgo = (timestamp) => {
        if (!timestamp?.toDate) return '';
        const date = timestamp.toDate();
        const now = new Date();
        const diff = Math.floor((now - date) / 1000);
        if (diff < 60) return 'Just now';
        if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
        if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
        return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    };

    return (
        <TouchableOpacity
            style={styles.chatCard}
            onPress={() =>
                navigation.navigate('Chat', {
                    chatId: item.id,
                    otherUserName: displayName,
                    propertyTitle: item.propertyTitle,
                })
            }
            activeOpacity={0.7}
        >
            <View style={styles.chatAvatar}>
                {item.propertyImageUrl ? (
                    <Image
                        source={{ uri: item.propertyImageUrl }}
                        style={styles.avatarImage}
                    />
                ) : (
                    <Text style={styles.chatAvatarText}>
                        {displayName?.charAt(0)?.toUpperCase() || '?'}
                    </Text>
                )}
            </View>
            <View style={styles.chatInfo}>
                <View style={styles.chatTopRow}>
                    <View style={styles.nameBadgeRow}>
                        <Text style={styles.chatName} numberOfLines={1}>
                            {displayName}
                        </Text>
                        {propStatus?.isSold && (
                            <View style={[
                                styles.statusBadge,
                                propStatus.assignedTo === currentUser.uid ? styles.assignedBadge : styles.rentedBadge
                            ]}>
                                <Text style={styles.statusBadgeText}>
                                    {propStatus.assignedTo === currentUser.uid ? 'Assigned' : 'Rented'}
                                </Text>
                            </View>
                        )}
                    </View>
                    <Text style={styles.chatTime}>
                        {getTimeAgo(item.lastMessageAt)}
                    </Text>
                </View>
                {item.propertyTitle && (
                    <Text style={styles.chatProperty} numberOfLines={1}>
                        🏠 {item.propertyTitle}
                    </Text>
                )}
                <Text style={styles.chatLastMessage} numberOfLines={1}>
                    {item.lastMessage || 'No messages yet'}
                </Text>
            </View>
        </TouchableOpacity>
    );
};

const ChatListScreen = ({ navigation }) => {
    const { user, isAdmin } = useAuth();
    const [chats, setChats] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const chatsRef = collection(db, 'chats');
        const q = isAdmin
            ? query(chatsRef, orderBy('lastMessageAt', 'desc'))
            : query(
                chatsRef,
                where('userId', '==', user.uid),
                orderBy('lastMessageAt', 'desc')
            );

        const unsubscribe = onSnapshot(
            q,
            (snapshot) => {
                const data = snapshot.docs.map((doc) => ({
                    id: doc.id,
                    ...doc.data(),
                }));
                setChats(data);
                setLoading(false);
            },
            (error) => {
                console.error('Error loading chats:', error);
                setLoading(false);
            }
        );

        return unsubscribe;
    }, [user.uid, isAdmin]);

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={COLORS.primary} />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <LinearGradient
                colors={COLORS.gradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.header}
            >
                <TouchableOpacity onPress={() => navigation.goBack()}>
                    <Ionicons name="arrow-back" size={24} color={COLORS.white} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>
                    {isAdmin ? 'All Conversations' : 'My Chats'}
                </Text>
                <View style={{ width: 24 }} />
            </LinearGradient>

            <FlatList
                data={chats}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                    <ChatItem
                        item={item}
                        isAdmin={isAdmin}
                        currentUser={user}
                        navigation={navigation}
                    />
                )}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <Ionicons
                            name="chatbubbles-outline"
                            size={64}
                            color={COLORS.border}
                        />
                        <Text style={styles.emptyTitle}>No conversations yet</Text>
                        <Text style={styles.emptySubtitle}>
                            {isAdmin
                                ? 'Conversations with users will appear here'
                                : 'Start a chat from any property page'}
                        </Text>
                    </View>
                }
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: COLORS.background,
    },
    header: {
        paddingTop: 50,
        paddingBottom: 16,
        paddingHorizontal: SPACING.lg,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    headerTitle: {
        fontSize: FONT_SIZES.xl,
        fontWeight: '800',
        color: COLORS.white,
    },
    listContent: {
        padding: SPACING.md,
        paddingBottom: 24,
        flexGrow: 1,
    },
    chatCard: {
        flexDirection: 'row',
        backgroundColor: COLORS.white,
        borderRadius: BORDER_RADIUS.lg,
        padding: SPACING.md,
        marginBottom: 10,
        gap: 12,
        ...SHADOWS.small,
    },
    chatAvatar: {
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: COLORS.primary + '20',
        justifyContent: 'center',
        alignItems: 'center',
        overflow: 'hidden',
    },
    avatarImage: {
        width: '100%',
        height: '100%',
    },
    chatAvatarText: {
        fontSize: FONT_SIZES.lg,
        fontWeight: '700',
        color: COLORS.primary,
    },
    chatInfo: {
        flex: 1,
        justifyContent: 'center',
    },
    chatTopRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    nameBadgeRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        flex: 1,
    },
    statusBadge: {
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
    },
    assignedBadge: {
        backgroundColor: COLORS.success,
    },
    rentedBadge: {
        backgroundColor: '#94A3B8',
    },
    statusBadgeText: {
        color: COLORS.white,
        fontSize: 10,
        fontWeight: '800',
        textTransform: 'uppercase',
    },
    chatName: {
        fontSize: FONT_SIZES.body,
        fontWeight: '700',
        color: COLORS.text,
        maxWidth: '65%',
    },
    chatTime: {
        fontSize: 10,
        color: COLORS.textLight,
    },
    chatProperty: {
        fontSize: 12,
        color: COLORS.primary,
        marginTop: 2,
    },
    chatLastMessage: {
        fontSize: FONT_SIZES.sm,
        color: COLORS.textSecondary,
        marginTop: 2,
    },
    emptyContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: 100,
    },
    emptyTitle: {
        fontSize: FONT_SIZES.lg,
        fontWeight: '600',
        color: COLORS.textSecondary,
        marginTop: 12,
    },
    emptySubtitle: {
        fontSize: FONT_SIZES.md,
        color: COLORS.textLight,
        marginTop: 4,
        textAlign: 'center',
        paddingHorizontal: 40,
    },
});

export default ChatListScreen;
