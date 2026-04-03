// src/screens/ProfileScreen.js
import React from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Alert,
    ScrollView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import GradientButton from '../components/GradientButton';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '../styles/theme';

const ProfileScreen = ({ navigation }) => {
    const { user, userProfile, logout, isAdmin } = useAuth();

    const handleLogout = () => {
        Alert.alert('Logout', 'Are you sure you want to logout?', [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Logout',
                style: 'destructive',
                onPress: async () => {
                    await logout();
                },
            },
        ]);
    };

    const menuItems = [
        {
            icon: 'home-outline',
            label: 'Browse Properties',
            onPress: () => navigation.navigate('PropertyList'),
            color: COLORS.primary,
        },
        {
            icon: 'search-outline',
            label: 'Search Properties',
            onPress: () => navigation.navigate('Search'),
            color: COLORS.secondary,
        },
        ...(isAdmin
            ? [
                {
                    icon: 'settings-outline',
                    label: 'Admin Dashboard',
                    onPress: () => navigation.navigate('AdminDashboard'),
                    color: '#F59E0B',
                },
                {
                    icon: 'add-circle-outline',
                    label: 'Add Property',
                    onPress: () => navigation.navigate('AddProperty'),
                    color: COLORS.success,
                },
            ]
            : []),
    ];

    return (
        <View style={styles.container}>
            <ScrollView showsVerticalScrollIndicator={false}>
                {/* Header */}
                <LinearGradient
                    colors={COLORS.gradient}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.header}
                >
                    <Animated.View entering={FadeInUp.duration(500).springify()} style={styles.avatarSection}>
                        <View style={styles.avatarCircle}>
                            <Text style={styles.avatarText}>
                                {userProfile?.name?.charAt(0)?.toUpperCase() || 'U'}
                            </Text>
                        </View>
                        <Text style={styles.userName}>{userProfile?.name || 'User'}</Text>
                        <Text style={styles.userEmail}>{user?.email || ''}</Text>
                        {isAdmin && (
                            <View style={styles.adminBadge}>
                                <Ionicons name="shield-checkmark" size={14} color={COLORS.white} />
                                <Text style={styles.adminText}>Admin</Text>
                            </View>
                        )}
                    </Animated.View>
                </LinearGradient>

                {/* Profile Info Card */}
                <Animated.View
                    entering={FadeInDown.delay(200).duration(500).springify()}
                    style={styles.infoCard}
                >
                    <Text style={styles.cardTitle}>Account Information</Text>
                    <View style={styles.infoRow}>
                        <Ionicons name="person-outline" size={20} color={COLORS.primary} />
                        <View style={styles.infoContent}>
                            <Text style={styles.infoLabel}>Name</Text>
                            <Text style={styles.infoValue}>{userProfile?.name || 'N/A'}</Text>
                        </View>
                    </View>
                    <View style={styles.divider} />
                    <View style={styles.infoRow}>
                        <Ionicons name="mail-outline" size={20} color={COLORS.primary} />
                        <View style={styles.infoContent}>
                            <Text style={styles.infoLabel}>Email</Text>
                            <Text style={styles.infoValue}>{user?.email || 'N/A'}</Text>
                        </View>
                    </View>
                    <View style={styles.divider} />
                    <View style={styles.infoRow}>
                        <Ionicons name="shield-outline" size={20} color={COLORS.primary} />
                        <View style={styles.infoContent}>
                            <Text style={styles.infoLabel}>Role</Text>
                            <Text style={styles.infoValue}>
                                {userProfile?.role === 'admin' ? 'Administrator' : 'User'}
                            </Text>
                        </View>
                    </View>
                </Animated.View>

                {/* Menu Items */}
                <Animated.View
                    entering={FadeInDown.delay(400).duration(500).springify()}
                    style={styles.menuCard}
                >
                    <Text style={styles.cardTitle}>Quick Actions</Text>
                    {menuItems.map((item, idx) => (
                        <TouchableOpacity
                            key={idx}
                            style={styles.menuItem}
                            onPress={item.onPress}
                            activeOpacity={0.7}
                        >
                            <View style={[styles.menuIconBg, { backgroundColor: `${item.color}15` }]}>
                                <Ionicons name={item.icon} size={22} color={item.color} />
                            </View>
                            <Text style={styles.menuLabel}>{item.label}</Text>
                            <Ionicons name="chevron-forward" size={20} color={COLORS.textLight} />
                        </TouchableOpacity>
                    ))}
                </Animated.View>

                {/* Logout */}
                <Animated.View
                    entering={FadeInDown.delay(600).duration(500)}
                    style={styles.logoutSection}
                >
                    <GradientButton
                        title="Logout"
                        onPress={handleLogout}
                        gradient={['#EF4444', '#DC2626']}
                        icon={<Ionicons name="log-out-outline" size={20} color={COLORS.white} />}
                    />
                </Animated.View>
            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    header: {
        paddingTop: 60,
        paddingBottom: 40,
        borderBottomLeftRadius: BORDER_RADIUS.xl,
        borderBottomRightRadius: BORDER_RADIUS.xl,
    },
    avatarSection: {
        alignItems: 'center',
    },
    avatarCircle: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: 'rgba(255,255,255,0.25)',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 3,
        borderColor: COLORS.white,
        marginBottom: 12,
    },
    avatarText: {
        fontSize: 32,
        fontWeight: '800',
        color: COLORS.white,
    },
    userName: {
        fontSize: FONT_SIZES.xl,
        fontWeight: '700',
        color: COLORS.white,
    },
    userEmail: {
        fontSize: FONT_SIZES.md,
        color: 'rgba(255,255,255,0.8)',
        marginTop: 4,
    },
    adminBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.2)',
        paddingHorizontal: 12,
        paddingVertical: 4,
        borderRadius: BORDER_RADIUS.full,
        marginTop: 8,
        gap: 4,
    },
    adminText: {
        color: COLORS.white,
        fontSize: FONT_SIZES.sm,
        fontWeight: '600',
    },
    infoCard: {
        backgroundColor: COLORS.white,
        borderRadius: BORDER_RADIUS.lg,
        marginHorizontal: SPACING.md,
        marginTop: -20,
        padding: SPACING.lg,
        ...SHADOWS.medium,
    },
    cardTitle: {
        fontSize: FONT_SIZES.lg,
        fontWeight: '700',
        color: COLORS.text,
        marginBottom: 16,
    },
    infoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 8,
    },
    infoContent: {
        flex: 1,
    },
    infoLabel: {
        fontSize: FONT_SIZES.sm,
        color: COLORS.textLight,
    },
    infoValue: {
        fontSize: FONT_SIZES.body,
        fontWeight: '600',
        color: COLORS.text,
        marginTop: 2,
    },
    divider: {
        height: 1,
        backgroundColor: COLORS.border,
        marginVertical: 4,
    },
    menuCard: {
        backgroundColor: COLORS.white,
        borderRadius: BORDER_RADIUS.lg,
        marginHorizontal: SPACING.md,
        marginTop: SPACING.md,
        padding: SPACING.lg,
        ...SHADOWS.small,
    },
    menuItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        gap: 12,
    },
    menuIconBg: {
        width: 40,
        height: 40,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    menuLabel: {
        flex: 1,
        fontSize: FONT_SIZES.body,
        fontWeight: '500',
        color: COLORS.text,
    },
    logoutSection: {
        paddingHorizontal: SPACING.md,
        paddingVertical: SPACING.lg,
        paddingBottom: 40,
    },
});

export default ProfileScreen;
