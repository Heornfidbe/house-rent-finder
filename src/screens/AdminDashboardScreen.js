// src/screens/AdminDashboardScreen.js
import React, { useState, useEffect, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    Alert,
    RefreshControl,
    Image,
    Switch,
    ActivityIndicator,
    Modal,
    ScrollView,
    Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import {
    collection,
    getDocs,
    doc,
    updateDoc,
    deleteDoc,
    arrayUnion,
    arrayRemove,
} from 'firebase/firestore';
import { db } from '../services/firebaseConfig';
import { useAuth } from '../context/AuthContext';
import GradientButton from '../components/GradientButton';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '../styles/theme';

const { width } = Dimensions.get('window');

const AdminDashboardScreen = ({ navigation }) => {
    const { logout } = useAuth();
    const [properties, setProperties] = useState([]);
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [activeTab, setActiveTab] = useState('properties'); // 'properties' | 'users'

    // Assign Property Modal state
    const [assignModalVisible, setAssignModalVisible] = useState(false);
    const [selectedUser, setSelectedUser] = useState(null);

    const fetchData = async () => {
        try {
            const propSnapshot = await getDocs(collection(db, 'properties'));
            const propData = propSnapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
            setProperties(propData);

            const userSnapshot = await getDocs(collection(db, 'users'));
            const userData = userSnapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
            setUsers(userData);
        } catch (error) {
            console.error('Error fetching admin data:', error);
            Alert.alert('Error', 'Failed to load dashboard data');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    useEffect(() => {
        const unsubscribe = navigation.addListener('focus', () => {
            fetchData();
        });
        return unsubscribe;
    }, [navigation]);

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        await fetchData();
        setRefreshing(false);
    }, []);

    // --------------- Property Actions ---------------
    const toggleProperty = async (propertyId, field, currentValue) => {
        try {
            await updateDoc(doc(db, 'properties', propertyId), {
                [field]: !currentValue,
            });
            setProperties((prev) =>
                prev.map((p) =>
                    p.id === propertyId ? { ...p, [field]: !currentValue } : p
                )
            );
        } catch (error) {
            Alert.alert('Error', `Failed to update ${field}`);
        }
    };

    const deleteProperty = (propertyId) => {
        Alert.alert(
            'Delete Property',
            'Are you sure? This action cannot be undone.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await deleteDoc(doc(db, 'properties', propertyId));
                            setProperties((prev) => prev.filter((p) => p.id !== propertyId));
                        } catch (error) {
                            Alert.alert('Error', 'Failed to delete property');
                        }
                    },
                },
            ]
        );
    };

    // --------------- User Actions ---------------
    const toggleUserAdmin = async (userId, currentRole) => {
        const newRole = currentRole === 'admin' ? 'user' : 'admin';
        try {
            await updateDoc(doc(db, 'users', userId), { role: newRole });
            setUsers((prev) =>
                prev.map((u) => (u.id === userId ? { ...u, role: newRole } : u))
            );
        } catch (error) {
            Alert.alert('Error', 'Failed to update user role');
        }
    };

    const deleteUser = (userId) => {
        Alert.alert(
            'Delete User',
            'Are you sure? This will delete their user document.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await deleteDoc(doc(db, 'users', userId));
                            setUsers((prev) => prev.filter((u) => u.id !== userId));
                        } catch (error) {
                            Alert.alert('Error', 'Failed to delete user');
                        }
                    },
                },
            ]
        );
    };

    // --------------- Property Assignment ---------------
    const openAssignModal = (user) => {
        setSelectedUser(user);
        setAssignModalVisible(true);
    };

    const assignPropertyToUser = async (property) => {
        if (!selectedUser) return;
        const alreadyAssigned = selectedUser.assignedProperties?.includes(property.id);

        try {
            if (alreadyAssigned) {
                // Remove assignment
                await updateDoc(doc(db, 'users', selectedUser.id), {
                    assignedProperties: arrayRemove(property.id),
                });
                setUsers((prev) =>
                    prev.map((u) =>
                        u.id === selectedUser.id
                            ? {
                                ...u,
                                assignedProperties: (u.assignedProperties || []).filter(
                                    (id) => id !== property.id
                                ),
                            }
                            : u
                    )
                );
                setSelectedUser((prev) => ({
                    ...prev,
                    assignedProperties: (prev.assignedProperties || []).filter(
                        (id) => id !== property.id
                    ),
                }));
                Alert.alert('Removed', `${property.title} removed from ${selectedUser.name}`);
            } else {
                // Add assignment
                await updateDoc(doc(db, 'users', selectedUser.id), {
                    assignedProperties: arrayUnion(property.id),
                });
                // Also mark property as sold AND set assignedTo
                await updateDoc(doc(db, 'properties', property.id), {
                    isSold: true,
                    assignedTo: selectedUser.id,
                });

                // Attempt to notify in chat
                try {
                    const chatsRef = collection(db, 'chats');
                    const q = query(
                        chatsRef,
                        where('userId', '==', selectedUser.id),
                        where('propertyId', '==', property.id)
                    );
                    const chatSnap = await getDocs(q);

                    if (!chatSnap.empty) {
                        const chatId = chatSnap.docs[0].id;
                        const msg = `📢 Great news! ${property.title} has been assigned to you!`;
                        await addDoc(collection(db, 'chats', chatId, 'messages'), {
                            text: msg,
                            senderId: 'system',
                            createdAt: serverTimestamp(),
                        });
                        await updateDoc(doc(db, 'chats', chatId), {
                            lastMessage: msg,
                            lastMessageAt: serverTimestamp(),
                        });
                    }
                } catch (chatErr) {
                    console.error('Error sending assignment notification:', chatErr);
                }

                setUsers((prev) =>
                    prev.map((u) =>
                        u.id === selectedUser.id
                            ? {
                                ...u,
                                assignedProperties: [
                                    ...(u.assignedProperties || []),
                                    property.id,
                                ],
                            }
                            : u
                    )
                );
                // Update properties list state as well
                setProperties((prev) =>
                    prev.map(p => p.id === property.id ? { ...p, isSold: true, assignedTo: selectedUser.id } : p)
                );

                setSelectedUser((prev) => ({
                    ...prev,
                    assignedProperties: [...(prev.assignedProperties || []), property.id],
                }));
                Alert.alert('Assigned!', `${property.title} assigned to ${selectedUser.name} and marked as Rented.`);
            }
        } catch (error) {
            Alert.alert('Error', 'Failed to update assignment');
        }
    };

    // --------------- Renderers ---------------
    const renderPropertyItem = ({ item, index }) => {
        // Find which users are assigned to this property
        const assignedUsers = users.filter((u) =>
            u.assignedProperties?.includes(item.id)
        );

        return (
            <Animated.View
                entering={FadeInDown.delay(index * 60).duration(400).springify()}
                style={styles.card}
            >
                <View style={styles.cardHeader}>
                    <Image
                        source={{
                            uri:
                                item.imageUrl ||
                                'https://via.placeholder.com/100x100/E5E7EB/9CA3AF?text=IMG',
                        }}
                        style={styles.thumbnail}
                    />
                    <View style={styles.cardInfo}>
                        <Text style={styles.cardTitle} numberOfLines={1}>
                            {item.title}
                        </Text>
                        <Text style={styles.cardSubtitle} numberOfLines={1}>
                            📍 {item.location}
                        </Text>
                        <Text style={styles.propertyPrice}>
                            ₹{item.rent?.toLocaleString('en-IN')}/mo
                        </Text>
                    </View>
                </View>

                {/* Assigned Users chip section */}
                {assignedUsers.length > 0 && (
                    <View style={styles.assignedSection}>
                        <Text style={styles.assignedLabel}>Assigned to:</Text>
                        <View style={styles.chipRow}>
                            {assignedUsers.map((u) => (
                                <View key={u.id} style={styles.userChip}>
                                    <Text style={styles.userChipText}>{u.name || u.email}</Text>
                                </View>
                            ))}
                        </View>
                    </View>
                )}

                <View style={styles.togglesContainer}>
                    <View style={styles.toggleRow}>
                        <View style={styles.toggleLabel}>
                            <Ionicons name="close-circle" size={18} color={COLORS.error} />
                            <Text style={styles.toggleText}>Sold</Text>
                        </View>
                        <Switch
                            value={item.isSold || false}
                            onValueChange={() =>
                                toggleProperty(item.id, 'isSold', item.isSold)
                            }
                            trackColor={{ false: '#E5E7EB', true: '#FCA5A5' }}
                            thumbColor={item.isSold ? COLORS.error : '#f4f3f4'}
                        />
                    </View>
                    <View style={styles.toggleRow}>
                        <View style={styles.toggleLabel}>
                            <Ionicons name="star" size={18} color="#F59E0B" />
                            <Text style={styles.toggleText}>Featured</Text>
                        </View>
                        <Switch
                            value={item.isFeatured || false}
                            onValueChange={() =>
                                toggleProperty(item.id, 'isFeatured', item.isFeatured)
                            }
                            trackColor={{ false: '#E5E7EB', true: '#FDE68A' }}
                            thumbColor={item.isFeatured ? '#F59E0B' : '#f4f3f4'}
                        />
                    </View>
                    <View style={styles.toggleRow}>
                        <View style={styles.toggleLabel}>
                            <Ionicons
                                name="checkmark-circle"
                                size={18}
                                color={COLORS.verified}
                            />
                            <Text style={styles.toggleText}>Verified</Text>
                        </View>
                        <Switch
                            value={item.isVerified || false}
                            onValueChange={() =>
                                toggleProperty(item.id, 'isVerified', item.isVerified)
                            }
                            trackColor={{ false: '#E5E7EB', true: '#93C5FD' }}
                            thumbColor={item.isVerified ? COLORS.verified : '#f4f3f4'}
                        />
                    </View>
                </View>

                <TouchableOpacity
                    style={styles.deleteBtn}
                    onPress={() => deleteProperty(item.id)}
                >
                    <Ionicons name="trash-outline" size={18} color={COLORS.error} />
                    <Text style={styles.deleteText}>Delete Property</Text>
                </TouchableOpacity>
            </Animated.View>
        );
    };

    const renderUserItem = ({ item, index }) => {
        const assignedCount = item.assignedProperties?.length || 0;

        return (
            <Animated.View
                entering={FadeInDown.delay(index * 60).duration(400).springify()}
                style={styles.card}
            >
                <View style={styles.cardHeader}>
                    <View style={styles.userAvatar}>
                        <Text style={styles.userAvatarText}>
                            {item.name ? item.name.charAt(0).toUpperCase() : '?'}
                        </Text>
                    </View>
                    <View style={styles.cardInfo}>
                        <Text style={styles.cardTitle} numberOfLines={1}>
                            {item.name || 'Unnamed User'}
                        </Text>
                        <Text style={styles.cardSubtitle} numberOfLines={1}>
                            ✉️ {item.email}
                        </Text>
                        <View style={{ flexDirection: 'row', gap: 6, marginTop: 4 }}>
                            <Text
                                style={[
                                    styles.roleBadge,
                                    item.role === 'admin'
                                        ? styles.roleAdmin
                                        : styles.roleUser,
                                ]}
                            >
                                {item.role === 'admin' ? 'Admin' : 'User'}
                            </Text>
                            {assignedCount > 0 && (
                                <Text style={styles.assignedBadge}>
                                    🏠 {assignedCount} assigned
                                </Text>
                            )}
                        </View>
                    </View>
                </View>

                <View style={styles.togglesContainer}>
                    <View style={styles.toggleRow}>
                        <View style={styles.toggleLabel}>
                            <Ionicons
                                name="shield-checkmark"
                                size={18}
                                color={COLORS.primary}
                            />
                            <Text style={styles.toggleText}>Admin Privileges</Text>
                        </View>
                        <Switch
                            value={item.role === 'admin'}
                            onValueChange={() =>
                                toggleUserAdmin(item.id, item.role)
                            }
                            trackColor={{ false: '#E5E7EB', true: '#93C5FD' }}
                            thumbColor={
                                item.role === 'admin' ? COLORS.primary : '#f4f3f4'
                            }
                        />
                    </View>
                </View>

                {/* Action Buttons */}
                <View style={styles.actionRow}>
                    <TouchableOpacity
                        style={styles.assignBtn}
                        onPress={() => openAssignModal(item)}
                    >
                        <Ionicons name="home" size={16} color={COLORS.white} />
                        <Text style={styles.assignBtnText}>Assign Property</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.deleteBtnSmall}
                        onPress={() => deleteUser(item.id)}
                    >
                        <Ionicons
                            name="person-remove-outline"
                            size={16}
                            color={COLORS.error}
                        />
                    </TouchableOpacity>
                </View>
            </Animated.View>
        );
    };

    // --------------- Assign Modal ---------------
    const renderAssignModal = () => (
        <Modal
            visible={assignModalVisible}
            animationType="slide"
            transparent={true}
            onRequestClose={() => setAssignModalVisible(false)}
        >
            <View style={styles.modalOverlay}>
                <View style={styles.modalContainer}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>
                            Assign Property to {selectedUser?.name || 'User'}
                        </Text>
                        <TouchableOpacity
                            onPress={() => setAssignModalVisible(false)}
                        >
                            <Ionicons name="close" size={24} color={COLORS.text} />
                        </TouchableOpacity>
                    </View>

                    <ScrollView
                        style={styles.modalScroll}
                        showsVerticalScrollIndicator={false}
                    >
                        {properties.map((property) => {
                            const isAssigned =
                                selectedUser?.assignedProperties?.includes(property.id);
                            return (
                                <TouchableOpacity
                                    key={property.id}
                                    style={[
                                        styles.modalPropertyItem,
                                        isAssigned && styles.modalPropertyItemActive,
                                    ]}
                                    onPress={() => assignPropertyToUser(property)}
                                >
                                    <Image
                                        source={{
                                            uri:
                                                property.imageUrl ||
                                                'https://via.placeholder.com/60x60',
                                        }}
                                        style={styles.modalPropertyImage}
                                    />
                                    <View style={{ flex: 1 }}>
                                        <Text
                                            style={styles.modalPropertyTitle}
                                            numberOfLines={1}
                                        >
                                            {property.title}
                                        </Text>
                                        <Text style={styles.modalPropertyLocation}>
                                            📍 {property.location}
                                        </Text>
                                        <Text style={styles.modalPropertyPrice}>
                                            ₹{property.rent?.toLocaleString('en-IN')}/mo
                                        </Text>
                                    </View>
                                    <Ionicons
                                        name={
                                            isAssigned
                                                ? 'checkmark-circle'
                                                : 'add-circle-outline'
                                        }
                                        size={28}
                                        color={
                                            isAssigned ? COLORS.success : COLORS.textSecondary
                                        }
                                    />
                                </TouchableOpacity>
                            );
                        })}
                    </ScrollView>

                    <TouchableOpacity
                        style={styles.modalDoneBtn}
                        onPress={() => setAssignModalVisible(false)}
                    >
                        <Text style={styles.modalDoneBtnText}>Done</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    );

    // --------------- Main Render ---------------
    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={COLORS.primary} />
                <Text style={styles.loadingText}>Loading dashboard...</Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            {/* Fixed Header */}
            <View style={styles.headerContainer}>
                <LinearGradient
                    colors={COLORS.gradient}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.header}
                >
                    <View style={styles.headerRow}>
                        <Text style={styles.headerTitle}>Admin Panel</Text>
                        <View style={{ flexDirection: 'row', gap: 12 }}>
                            <TouchableOpacity
                                style={styles.headerIconBtn}
                                onPress={() => navigation.navigate('ChatList')}
                            >
                                <Ionicons name="chatbubbles" size={26} color={COLORS.white} />
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={styles.headerIconBtn}
                                onPress={() => navigation.navigate('Profile')}
                            >
                                <Ionicons name="person-circle" size={28} color={COLORS.white} />
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={styles.headerIconBtn}
                                onPress={() => {
                                    Alert.alert('Logout', 'Are you sure?', [
                                        { text: 'Cancel', style: 'cancel' },
                                        { text: 'Logout', onPress: logout },
                                    ]);
                                }}
                            >
                                <Ionicons name="log-out-outline" size={26} color={COLORS.white} />
                            </TouchableOpacity>
                        </View>
                    </View>
                    <Text style={styles.headerSubtitle}>
                        {properties.length} properties · {users.length} users
                    </Text>
                </LinearGradient>

                {/* Tab Selector */}
                <View style={styles.tabContainer}>
                    <TouchableOpacity
                        style={[
                            styles.tabButton,
                            activeTab === 'properties' && styles.tabButtonActive,
                        ]}
                        onPress={() => setActiveTab('properties')}
                    >
                        <Ionicons
                            name="home-outline"
                            size={20}
                            color={
                                activeTab === 'properties'
                                    ? COLORS.primary
                                    : COLORS.textSecondary
                            }
                        />
                        <Text
                            style={[
                                styles.tabText,
                                activeTab === 'properties' && styles.tabTextActive,
                            ]}
                        >
                            Properties
                        </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[
                            styles.tabButton,
                            activeTab === 'users' && styles.tabButtonActive,
                        ]}
                        onPress={() => setActiveTab('users')}
                    >
                        <Ionicons
                            name="people-outline"
                            size={20}
                            color={
                                activeTab === 'users'
                                    ? COLORS.primary
                                    : COLORS.textSecondary
                            }
                        />
                        <Text
                            style={[
                                styles.tabText,
                                activeTab === 'users' && styles.tabTextActive,
                            ]}
                        >
                            Users
                        </Text>
                    </TouchableOpacity>
                </View>
            </View>

            {/* Content */}
            {activeTab === 'properties' ? (
                <FlatList
                    data={properties}
                    keyExtractor={(item) => item.id}
                    renderItem={renderPropertyItem}
                    ListHeaderComponent={
                        <View style={styles.addBtnContainer}>
                            <GradientButton
                                title="Add New Property"
                                onPress={() => navigation.navigate('AddProperty')}
                                icon={
                                    <Ionicons
                                        name="add-circle"
                                        size={20}
                                        color={COLORS.white}
                                    />
                                }
                                gradient={COLORS.gradientSuccess}
                            />
                        </View>
                    }
                    ListEmptyComponent={
                        <View style={styles.emptyContainer}>
                            <Ionicons
                                name="home-outline"
                                size={64}
                                color={COLORS.border}
                            />
                            <Text style={styles.emptyTitle}>No properties yet</Text>
                            <Text style={styles.emptySubtitle}>
                                Add your first property to get started
                            </Text>
                        </View>
                    }
                    refreshControl={
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={onRefresh}
                            colors={[COLORS.primary]}
                        />
                    }
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.listContent}
                />
            ) : (
                <FlatList
                    data={users}
                    keyExtractor={(item) => item.id}
                    renderItem={renderUserItem}
                    ListEmptyComponent={
                        <View style={styles.emptyContainer}>
                            <Ionicons
                                name="people-outline"
                                size={64}
                                color={COLORS.border}
                            />
                            <Text style={styles.emptyTitle}>No users found</Text>
                            <Text style={styles.emptySubtitle}>
                                Users will appear here when they sign up
                            </Text>
                        </View>
                    }
                    refreshControl={
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={onRefresh}
                            colors={[COLORS.primary]}
                        />
                    }
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={[styles.listContent, { paddingTop: SPACING.md }]}
                />
            )}

            {/* Assign Property Modal */}
            {renderAssignModal()}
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
    loadingText: {
        marginTop: 12,
        fontSize: FONT_SIZES.body,
        color: COLORS.textSecondary,
    },
    headerContainer: {
        backgroundColor: COLORS.white,
        borderBottomLeftRadius: BORDER_RADIUS.xl,
        borderBottomRightRadius: BORDER_RADIUS.xl,
        ...SHADOWS.small,
        zIndex: 10,
    },
    header: {
        paddingTop: 50,
        paddingBottom: 20,
        paddingHorizontal: SPACING.lg,
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    headerTitle: {
        fontSize: FONT_SIZES.xl,
        fontWeight: '800',
        color: COLORS.white,
    },
    headerSubtitle: {
        fontSize: FONT_SIZES.md,
        color: 'rgba(255,255,255,0.8)',
        marginTop: 4,
    },
    headerIconBtn: {
        padding: 4,
    },
    tabContainer: {
        flexDirection: 'row',
        padding: SPACING.md,
        gap: SPACING.sm,
    },
    tabButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        paddingVertical: 12,
        borderRadius: BORDER_RADIUS.md,
        backgroundColor: COLORS.background,
    },
    tabButtonActive: {
        backgroundColor: COLORS.primary + '15',
    },
    tabText: {
        fontSize: FONT_SIZES.body,
        fontWeight: '600',
        color: COLORS.textSecondary,
    },
    tabTextActive: {
        color: COLORS.primary,
    },
    addBtnContainer: {
        paddingHorizontal: SPACING.md,
        paddingVertical: SPACING.md,
    },
    listContent: {
        paddingBottom: 24,
    },
    card: {
        backgroundColor: COLORS.white,
        borderRadius: BORDER_RADIUS.lg,
        marginHorizontal: SPACING.md,
        marginBottom: SPACING.md,
        padding: SPACING.md,
        ...SHADOWS.small,
    },
    cardHeader: {
        flexDirection: 'row',
        gap: 12,
        marginBottom: 12,
    },
    thumbnail: {
        width: 70,
        height: 70,
        borderRadius: BORDER_RADIUS.md,
    },
    userAvatar: {
        width: 60,
        height: 60,
        borderRadius: 30,
        backgroundColor: COLORS.primary + '20',
        justifyContent: 'center',
        alignItems: 'center',
    },
    userAvatarText: {
        fontSize: FONT_SIZES.xl,
        fontWeight: '700',
        color: COLORS.primary,
    },
    cardInfo: {
        flex: 1,
        justifyContent: 'center',
    },
    cardTitle: {
        fontSize: FONT_SIZES.body,
        fontWeight: '700',
        color: COLORS.text,
    },
    cardSubtitle: {
        fontSize: FONT_SIZES.sm,
        color: COLORS.textSecondary,
        marginTop: 2,
    },
    propertyPrice: {
        fontSize: FONT_SIZES.body,
        fontWeight: '700',
        color: COLORS.primary,
        marginTop: 4,
    },
    assignedSection: {
        backgroundColor: '#F0FDF4',
        padding: 10,
        borderRadius: BORDER_RADIUS.sm,
        marginBottom: 10,
    },
    assignedLabel: {
        fontSize: FONT_SIZES.sm,
        fontWeight: '600',
        color: COLORS.success,
        marginBottom: 6,
    },
    chipRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 6,
    },
    userChip: {
        backgroundColor: COLORS.success + '20',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
    },
    userChipText: {
        fontSize: 11,
        fontWeight: '600',
        color: COLORS.success,
    },
    roleBadge: {
        alignSelf: 'flex-start',
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: BORDER_RADIUS.sm,
        fontSize: 10,
        fontWeight: '700',
        overflow: 'hidden',
    },
    roleAdmin: {
        backgroundColor: '#FEE2E2',
        color: COLORS.error,
    },
    roleUser: {
        backgroundColor: '#E0E7FF',
        color: COLORS.primary,
    },
    assignedBadge: {
        alignSelf: 'flex-start',
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: BORDER_RADIUS.sm,
        fontSize: 10,
        fontWeight: '700',
        backgroundColor: '#F0FDF4',
        color: COLORS.success,
        overflow: 'hidden',
    },
    togglesContainer: {
        borderTopWidth: 1,
        borderTopColor: COLORS.border,
        paddingTop: 12,
        gap: 8,
    },
    toggleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    toggleLabel: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    toggleText: {
        fontSize: FONT_SIZES.md,
        color: COLORS.text,
        fontWeight: '500',
    },
    actionRow: {
        flexDirection: 'row',
        gap: 10,
        marginTop: 12,
        borderTopWidth: 1,
        borderTopColor: COLORS.border,
        paddingTop: 12,
    },
    assignBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        backgroundColor: COLORS.primary,
        paddingVertical: 10,
        borderRadius: BORDER_RADIUS.md,
    },
    assignBtnText: {
        fontSize: FONT_SIZES.md,
        fontWeight: '600',
        color: COLORS.white,
    },
    deleteBtnSmall: {
        width: 42,
        height: 42,
        borderRadius: BORDER_RADIUS.md,
        backgroundColor: '#FEE2E2',
        justifyContent: 'center',
        alignItems: 'center',
    },
    deleteBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingVertical: 10,
        marginTop: 12,
        borderTopWidth: 1,
        borderTopColor: COLORS.border,
    },
    deleteText: {
        fontSize: FONT_SIZES.md,
        color: COLORS.error,
        fontWeight: '600',
    },
    emptyContainer: {
        alignItems: 'center',
        paddingVertical: 48,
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
    },

    // Modal Styles
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalContainer: {
        backgroundColor: COLORS.white,
        borderTopLeftRadius: BORDER_RADIUS.xl,
        borderTopRightRadius: BORDER_RADIUS.xl,
        maxHeight: '80%',
        padding: SPACING.lg,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: SPACING.md,
    },
    modalTitle: {
        fontSize: FONT_SIZES.lg,
        fontWeight: '700',
        color: COLORS.text,
        flex: 1,
    },
    modalScroll: {
        marginBottom: SPACING.md,
    },
    modalPropertyItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        padding: 12,
        borderRadius: BORDER_RADIUS.md,
        backgroundColor: COLORS.background,
        marginBottom: 8,
    },
    modalPropertyItemActive: {
        backgroundColor: '#F0FDF4',
        borderWidth: 1,
        borderColor: COLORS.success,
    },
    modalPropertyImage: {
        width: 50,
        height: 50,
        borderRadius: BORDER_RADIUS.sm,
    },
    modalPropertyTitle: {
        fontSize: FONT_SIZES.body,
        fontWeight: '600',
        color: COLORS.text,
    },
    modalPropertyLocation: {
        fontSize: FONT_SIZES.sm,
        color: COLORS.textSecondary,
    },
    modalPropertyPrice: {
        fontSize: FONT_SIZES.sm,
        fontWeight: '700',
        color: COLORS.primary,
    },
    modalDoneBtn: {
        backgroundColor: COLORS.primary,
        paddingVertical: 14,
        borderRadius: BORDER_RADIUS.md,
        alignItems: 'center',
    },
    modalDoneBtnText: {
        fontSize: FONT_SIZES.body,
        fontWeight: '700',
        color: COLORS.white,
    },
});

export default AdminDashboardScreen;
