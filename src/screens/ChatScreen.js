// src/screens/ChatScreen.js
import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TextInput,
    TouchableOpacity,
    KeyboardAvoidingView,
    Platform,
    ActivityIndicator,
    Alert,
    Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import {
    collection,
    addDoc,
    query,
    orderBy,
    onSnapshot,
    serverTimestamp,
    doc,
    updateDoc,
    getDoc,
    arrayUnion,
} from 'firebase/firestore';
import { db } from '../services/firebaseConfig';
import { useAuth } from '../context/AuthContext';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '../styles/theme';

const ChatScreen = ({ route, navigation }) => {
    const { chatId, otherUserName, propertyTitle } = route.params;
    const { user, isAdmin } = useAuth();
    const [messages, setMessages] = useState([]);
    const [chatMetadata, setChatMetadata] = useState(null);
    const [text, setText] = useState('');
    const [loading, setLoading] = useState(true);
    const flatListRef = useRef(null);

    const [propertyStatus, setPropertyStatus] = useState(null);

    useEffect(() => {
        // Fetch Chat Metadata
        const fetchMetadata = async () => {
            try {
                const chatDoc = await getDoc(doc(db, 'chats', chatId));
                if (chatDoc.exists()) {
                    const data = chatDoc.data();
                    setChatMetadata(data);

                    // Listen to property status
                    if (data.propertyId) {
                        const unsubProp = onSnapshot(doc(db, 'properties', data.propertyId), (doc) => {
                            if (doc.exists()) {
                                setPropertyStatus(doc.data());
                            }
                        });
                        return unsubProp;
                    }
                }
            } catch (error) {
                console.error('Error fetching chat metadata:', error);
            }
        };
        const unsubMetadata = fetchMetadata();

        const messagesRef = collection(db, 'chats', chatId, 'messages');
        const q = query(messagesRef, orderBy('createdAt', 'asc'));

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const msgs = snapshot.docs.map((doc) => ({
                id: doc.id,
                ...doc.data(),
            }));
            setMessages(msgs);
            setLoading(false);
        });

        return unsubscribe;
    }, [chatId]);

    const handleAssignProperty = () => {
        if (!chatMetadata || !chatMetadata.propertyId || !chatMetadata.userId) {
            Alert.alert('Error', 'Missing property or user information in chat.');
            return;
        }

        Alert.alert(
            'Assign Property',
            `Do you want to assign "${chatMetadata.propertyTitle}" to ${chatMetadata.userName}?`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Assign',
                    onPress: async () => {
                        try {
                            // Assign property to user
                            await updateDoc(doc(db, 'users', chatMetadata.userId), {
                                assignedProperties: arrayUnion(chatMetadata.propertyId),
                            });
                            // 2. Mark property as sold/rented AND set assignedTo
                            await updateDoc(doc(db, 'properties', chatMetadata.propertyId), {
                                isSold: true,
                                assignedTo: chatMetadata.userId,
                            });

                            // 3. Send System Message
                            await addDoc(collection(db, 'chats', chatId, 'messages'), {
                                text: `📢 Property assigned to ${chatMetadata.userName}!`,
                                senderId: 'system',
                                createdAt: serverTimestamp(),
                            });

                            // 4. Update last message in chat metadata
                            await updateDoc(doc(db, 'chats', chatId), {
                                lastMessage: `📢 Property assigned to ${chatMetadata.userName}!`,
                                lastMessageAt: serverTimestamp(),
                            });

                            Alert.alert('Success', 'Property assigned and notification sent!');
                        } catch (error) {
                            console.error('Error assigning property:', error);
                            Alert.alert('Error', 'Failed to assign property.');
                        }
                    },
                },
            ]
        );
    };

    const sendMessage = useCallback(async () => {
        const trimmed = text.trim();
        if (!trimmed) return;

        setText('');

        try {
            // Add message to subcollection
            await addDoc(collection(db, 'chats', chatId, 'messages'), {
                text: trimmed,
                senderId: user.uid,
                createdAt: serverTimestamp(),
            });

            // Update chat metadata
            await updateDoc(doc(db, 'chats', chatId), {
                lastMessage: trimmed,
                lastMessageAt: serverTimestamp(),
            });
        } catch (error) {
            console.error('Error sending message:', error);
        }
    }, [text, chatId, user.uid]);

    const renderMessage = ({ item }) => {
        const isSystem = item.senderId === 'system';
        const isMe = item.senderId === user.uid;
        const time = item.createdAt?.toDate?.();
        const timeStr = time
            ? time.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
            : '';

        if (isSystem) {
            return (
                <View style={styles.systemMessageContainer}>
                    <View style={styles.systemMessageBadge}>
                        <Text style={styles.systemMessageText}>{item.text}</Text>
                    </View>
                </View>
            );
        }

        return (
            <View
                style={[
                    styles.messageBubbleContainer,
                    isMe ? styles.myMessageContainer : styles.otherMessageContainer,
                ]}
            >
                <View
                    style={[
                        styles.messageBubble,
                        isMe ? styles.myMessage : styles.otherMessage,
                    ]}
                >
                    <Text
                        style={[
                            styles.messageText,
                            isMe ? styles.myMessageText : styles.otherMessageText,
                        ]}
                    >
                        {item.text}
                    </Text>
                    <Text
                        style={[
                            styles.messageTime,
                            isMe ? styles.myMessageTime : styles.otherMessageTime,
                        ]}
                    >
                        {timeStr}
                    </Text>
                </View>
            </View>
        );
    };

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            keyboardVerticalOffset={0}
        >
            {/* Header */}
            <LinearGradient
                colors={COLORS.gradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.header}
            >
                <TouchableOpacity onPress={() => navigation.goBack()}>
                    <Ionicons name="arrow-back" size={24} color={COLORS.white} />
                </TouchableOpacity>

                {/* Property Avatar in Header */}
                <View style={styles.headerAvatarContainer}>
                    <Image
                        source={{ uri: chatMetadata?.propertyImageUrl || route.params.propertyImageUrl || 'https://via.placeholder.com/50' }}
                        style={styles.headerAvatar}
                    />
                </View>

                <View style={styles.headerInfo}>
                    <View style={styles.headerNameRow}>
                        <Text style={styles.headerName} numberOfLines={1}>
                            {chatMetadata?.userName || otherUserName || 'Chat'}
                        </Text>
                        {propertyStatus?.isSold && (
                            <View style={[
                                styles.statusBadge,
                                propertyStatus.assignedTo === user.uid ? styles.assignedBadge : styles.rentedBadge
                            ]}>
                                <Text style={styles.statusBadgeText}>
                                    {propertyStatus.assignedTo === user.uid ? 'Assigned to You' : 'Already Rented'}
                                </Text>
                            </View>
                        )}
                    </View>
                    <Text style={styles.headerProperty} numberOfLines={1}>
                        🏠 {propertyStatus?.title || chatMetadata?.propertyTitle || propertyTitle || 'Finding perfect home'}
                    </Text>
                </View>
                {isAdmin && (
                    <TouchableOpacity
                        style={styles.assignHeaderBtn}
                        onPress={handleAssignProperty}
                    >
                        <View style={styles.assignIconBg}>
                            <Ionicons name="home" size={16} color={COLORS.primary} />
                        </View>
                        <Text style={styles.assignHeaderText}>Assign</Text>
                    </TouchableOpacity>
                )}
            </LinearGradient>

            {/* Messages */}
            {loading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={COLORS.primary} />
                </View>
            ) : (
                <FlatList
                    ref={flatListRef}
                    data={messages}
                    keyExtractor={(item) => item.id}
                    renderItem={renderMessage}
                    contentContainerStyle={styles.messagesList}
                    onContentSizeChange={() =>
                        flatListRef.current?.scrollToEnd({ animated: true })
                    }
                    onLayout={() =>
                        flatListRef.current?.scrollToEnd({ animated: false })
                    }
                    ListEmptyComponent={
                        <View style={styles.emptyChat}>
                            <Ionicons
                                name="chatbubbles-outline"
                                size={64}
                                color={COLORS.border}
                            />
                            <Text style={styles.emptyChatText}>
                                No messages yet. Say hello!
                            </Text>
                        </View>
                    }
                />
            )}

            {/* Input */}
            <View style={styles.inputContainer}>
                <TextInput
                    style={styles.textInput}
                    value={text}
                    onChangeText={setText}
                    placeholder="Type a message..."
                    placeholderTextColor={COLORS.textLight}
                    multiline
                    maxLength={1000}
                />
                <TouchableOpacity
                    style={[
                        styles.sendBtn,
                        !text.trim() && styles.sendBtnDisabled,
                    ]}
                    onPress={sendMessage}
                    disabled={!text.trim()}
                >
                    <Ionicons
                        name="send"
                        size={20}
                        color={text.trim() ? COLORS.white : COLORS.textLight}
                    />
                </TouchableOpacity>
            </View>
        </KeyboardAvoidingView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    header: {
        paddingTop: 50,
        paddingBottom: 16,
        paddingHorizontal: SPACING.lg,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    headerInfo: {
        flex: 1,
    },
    headerAvatarContainer: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.2)',
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.3)',
    },
    headerAvatar: {
        width: '100%',
        height: '100%',
    },
    headerNameRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    statusBadge: {
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 4,
    },
    assignedBadge: {
        backgroundColor: COLORS.success,
    },
    rentedBadge: {
        backgroundColor: 'rgba(255,255,255,0.2)',
    },
    statusBadgeText: {
        color: COLORS.white,
        fontSize: 10,
        fontWeight: '800',
        textTransform: 'uppercase',
    },
    headerName: {
        fontSize: FONT_SIZES.lg,
        fontWeight: '700',
        color: COLORS.white,
        maxWidth: '50%',
    },
    headerProperty: {
        fontSize: 12,
        color: 'rgba(255,255,255,0.8)',
        marginTop: 2,
    },
    assignHeaderBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: COLORS.white,
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: BORDER_RADIUS.full,
        gap: 6,
    },
    assignIconBg: {
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: COLORS.primary + '20',
        justifyContent: 'center',
        alignItems: 'center',
    },
    assignHeaderText: {
        fontSize: 12,
        fontWeight: '700',
        color: COLORS.primary,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    systemMessageContainer: {
        alignItems: 'center',
        marginVertical: 16,
    },
    systemMessageBadge: {
        backgroundColor: 'rgba(0,0,0,0.05)',
        paddingHorizontal: 16,
        paddingVertical: 6,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: 'rgba(0,0,0,0.05)',
    },
    systemMessageText: {
        fontSize: 12,
        color: COLORS.textSecondary,
        fontWeight: '600',
        fontStyle: 'italic',
    },
    messagesList: {
        padding: SPACING.md,
        paddingBottom: 8,
        flexGrow: 1,
    },
    messageBubbleContainer: {
        marginBottom: 8,
    },
    myMessageContainer: {
        alignItems: 'flex-end',
    },
    otherMessageContainer: {
        alignItems: 'flex-start',
    },
    messageBubble: {
        maxWidth: '80%',
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 18,
    },
    myMessage: {
        backgroundColor: COLORS.primary,
        borderBottomRightRadius: 4,
    },
    otherMessage: {
        backgroundColor: COLORS.white,
        borderBottomLeftRadius: 4,
        ...SHADOWS.small,
    },
    messageText: {
        fontSize: FONT_SIZES.body,
        lineHeight: 20,
    },
    myMessageText: {
        color: COLORS.white,
    },
    otherMessageText: {
        color: COLORS.text,
    },
    messageTime: {
        fontSize: 10,
        marginTop: 4,
        alignSelf: 'flex-end',
    },
    myMessageTime: {
        color: 'rgba(255,255,255,0.7)',
    },
    otherMessageTime: {
        color: COLORS.textLight,
    },
    emptyChat: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingTop: 100,
    },
    emptyChatText: {
        fontSize: FONT_SIZES.md,
        color: COLORS.textLight,
        marginTop: 12,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        padding: SPACING.sm,
        paddingBottom: Platform.OS === 'ios' ? 28 : SPACING.sm,
        backgroundColor: COLORS.white,
        borderTopWidth: 1,
        borderTopColor: COLORS.border,
        gap: 8,
    },
    textInput: {
        flex: 1,
        minHeight: 42,
        maxHeight: 100,
        backgroundColor: COLORS.background,
        borderRadius: 21,
        paddingHorizontal: 16,
        paddingVertical: 10,
        fontSize: FONT_SIZES.body,
        color: COLORS.text,
    },
    sendBtn: {
        width: 42,
        height: 42,
        borderRadius: 21,
        backgroundColor: COLORS.primary,
        justifyContent: 'center',
        alignItems: 'center',
    },
    sendBtnDisabled: {
        backgroundColor: COLORS.border,
    },
});

export default ChatScreen;
