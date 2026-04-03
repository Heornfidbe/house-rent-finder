// src/screens/HomeScreen.js
import React, { useState, useEffect, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    RefreshControl,
    Dimensions,
    StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown, FadeInRight } from 'react-native-reanimated';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { collection, getDocs, query, where, orderBy } from 'firebase/firestore';
import { db } from '../services/firebaseConfig';
import { useAuth } from '../context/AuthContext';
import PropertyCard from '../components/PropertyCard';
import SearchBar from '../components/SearchBar';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '../styles/theme';

const { width } = Dimensions.get('window');

const HomeScreen = ({ navigation }) => {
    const { userProfile, isAdmin } = useAuth();
    const [properties, setProperties] = useState([]);
    const [featuredProperties, setFeaturedProperties] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const fetchProperties = async () => {
        try {
            const propertiesRef = collection(db, 'properties');
            const snapshot = await getDocs(propertiesRef);
            const data = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
            setProperties(data);
            setFeaturedProperties(data.filter((p) => p.isFeatured && !p.isSold));
        } catch (error) {
            console.error('Error fetching properties:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchProperties();
    }, []);

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        await fetchProperties();
        setRefreshing(false);
    }, []);

    const filteredProperties = properties.filter(
        (p) =>
            p.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            p.location?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const stats = [
        {
            icon: 'home-outline',
            label: 'Total',
            value: properties.length,
            color: COLORS.primary,
        },
        {
            icon: 'checkmark-circle-outline',
            label: 'Available',
            value: properties.filter((p) => !p.isSold).length,
            color: COLORS.success,
        },
        {
            icon: 'star-outline',
            label: 'Featured',
            value: featuredProperties.length,
            color: '#F59E0B',
        },
    ];

    const renderHeader = () => (
        <View style={styles.headerSection}>
            {/* Top Bar */}
            <LinearGradient
                colors={COLORS.gradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.topBar}
            >
                <StatusBar barStyle="light-content" />
                <View style={styles.topBarContent}>
                    <View>
                        <Text style={styles.greeting}>
                            Hello, {userProfile?.name || 'User'} 👋
                        </Text>
                        <Text style={styles.greetingSub}>Find your perfect home</Text>
                    </View>
                    <View style={styles.topBarIcons}>
                        <TouchableOpacity
                            style={styles.profileBtn}
                            onPress={() => navigation.navigate('ChatList')}
                        >
                            <Ionicons name="chatbubbles" size={26} color={COLORS.white} />
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={styles.profileBtn}
                            onPress={() => navigation.navigate('Profile')}
                        >
                            <Ionicons name="person-circle" size={32} color={COLORS.white} />
                        </TouchableOpacity>
                    </View>
                </View>
            </LinearGradient>

            {/* Search */}
            <SearchBar
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Search by location or name..."
            />

            {/* Stats */}
            <Animated.View entering={FadeInDown.delay(200).duration(500)} style={styles.statsRow}>
                {stats.map((stat, idx) => (
                    <View key={idx} style={styles.statCard}>
                        <Ionicons name={stat.icon} size={24} color={stat.color} />
                        <Text style={styles.statValue}>{stat.value}</Text>
                        <Text style={styles.statLabel}>{stat.label}</Text>
                    </View>
                ))}
            </Animated.View>

            {/* Featured Section */}
            {featuredProperties.length > 0 && !searchQuery && (
                <Animated.View entering={FadeInDown.delay(400).duration(500)}>
                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionTitle}>🌟 Featured Properties</Text>
                        <TouchableOpacity onPress={() => navigation.navigate('PropertyList')}>
                            <Text style={styles.seeAll}>See All</Text>
                        </TouchableOpacity>
                    </View>
                    <FlatList
                        horizontal
                        data={featuredProperties}
                        keyExtractor={(item) => item.id}
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.featuredList}
                        renderItem={({ item, index }) => (
                            <TouchableOpacity
                                style={styles.featuredCard}
                                onPress={() =>
                                    navigation.navigate('PropertyDetail', { property: item })
                                }
                                activeOpacity={0.85}
                            >
                                <Animated.Image
                                    entering={FadeInRight.delay(index * 100).duration(400)}
                                    source={{
                                        uri:
                                            item.imageUrl ||
                                            'https://via.placeholder.com/300x180/E5E7EB/9CA3AF?text=Property',
                                    }}
                                    style={styles.featuredImage}
                                />
                                <LinearGradient
                                    colors={['transparent', 'rgba(0,0,0,0.7)']}
                                    style={styles.featuredOverlay}
                                >
                                    <Text style={styles.featuredTitle} numberOfLines={1}>
                                        {item.title}
                                    </Text>
                                    <View style={styles.featuredRow}>
                                        <Ionicons name="location" size={12} color="rgba(255,255,255,0.8)" />
                                        <Text style={styles.featuredLocation}>{item.location}</Text>
                                    </View>
                                    <Text style={styles.featuredPrice}>
                                        ₹{item.rent?.toLocaleString('en-IN')}/mo
                                    </Text>
                                </LinearGradient>
                            </TouchableOpacity>
                        )}
                    />
                </Animated.View>
            )}

            {/* Recent Properties Header */}
            <View style={[styles.sectionHeader, { marginTop: SPACING.md }]}>
                <Text style={styles.sectionTitle}>
                    {searchQuery ? '🔍 Search Results' : '🏠 Recent Properties'}
                </Text>
                {!searchQuery && (
                    <TouchableOpacity onPress={() => navigation.navigate('PropertyList')}>
                        <Text style={styles.seeAll}>View All</Text>
                    </TouchableOpacity>
                )}
            </View>
        </View>
    );

    const renderEmpty = () => (
        <View style={styles.emptyContainer}>
            <Ionicons name="search" size={64} color={COLORS.border} />
            <Text style={styles.emptyTitle}>
                {searchQuery ? 'No results found' : 'No properties yet'}
            </Text>
            <Text style={styles.emptySubtitle}>
                {searchQuery
                    ? 'Try a different search term'
                    : 'Properties will appear here once added'}
            </Text>
        </View>
    );

    return (
        <View style={styles.container}>
            <FlatList
                data={searchQuery ? filteredProperties : properties.slice(0, 10)}
                keyExtractor={(item) => item.id}
                ListHeaderComponent={renderHeader()}
                ListEmptyComponent={renderEmpty}
                renderItem={({ item, index }) => (
                    <View style={styles.cardContainer}>
                        <PropertyCard
                            property={item}
                            index={index}
                            onPress={() =>
                                navigation.navigate('PropertyDetail', { property: item })
                            }
                        />
                    </View>
                )}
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
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    listContent: {
        paddingBottom: 24,
    },
    headerSection: {},
    topBar: {
        paddingTop: 50,
        paddingBottom: 20,
        paddingHorizontal: SPACING.lg,
        borderBottomLeftRadius: BORDER_RADIUS.xl,
        borderBottomRightRadius: BORDER_RADIUS.xl,
    },
    topBarContent: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    greeting: {
        fontSize: FONT_SIZES.xl,
        fontWeight: '800',
        color: COLORS.white,
    },
    greetingSub: {
        fontSize: FONT_SIZES.md,
        color: 'rgba(255,255,255,0.8)',
        marginTop: 2,
    },
    topBarIcons: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    adminBtn: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.2)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    profileBtn: {},
    statsRow: {
        flexDirection: 'row',
        paddingHorizontal: SPACING.md,
        gap: 10,
        marginTop: SPACING.sm,
    },
    statCard: {
        flex: 1,
        backgroundColor: COLORS.white,
        borderRadius: BORDER_RADIUS.md,
        padding: SPACING.md,
        alignItems: 'center',
        ...SHADOWS.small,
    },
    statValue: {
        fontSize: FONT_SIZES.xl,
        fontWeight: '800',
        color: COLORS.text,
        marginTop: 4,
    },
    statLabel: {
        fontSize: FONT_SIZES.xs,
        color: COLORS.textSecondary,
        marginTop: 2,
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: SPACING.md,
        marginTop: SPACING.lg,
        marginBottom: SPACING.sm,
    },
    sectionTitle: {
        fontSize: FONT_SIZES.lg,
        fontWeight: '700',
        color: COLORS.text,
    },
    seeAll: {
        fontSize: FONT_SIZES.md,
        fontWeight: '600',
        color: COLORS.primary,
    },
    featuredList: {
        paddingHorizontal: SPACING.md,
        gap: 12,
    },
    featuredCard: {
        width: width * 0.7,
        height: 200,
        borderRadius: BORDER_RADIUS.lg,
        overflow: 'hidden',
        ...SHADOWS.medium,
    },
    featuredImage: {
        width: '100%',
        height: '100%',
    },
    featuredOverlay: {
        ...StyleSheet.absoluteFillObject,
        justifyContent: 'flex-end',
        padding: 14,
    },
    featuredTitle: {
        fontSize: FONT_SIZES.body,
        fontWeight: '700',
        color: COLORS.white,
    },
    featuredRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        marginTop: 2,
    },
    featuredLocation: {
        fontSize: FONT_SIZES.sm,
        color: 'rgba(255,255,255,0.8)',
    },
    featuredPrice: {
        fontSize: FONT_SIZES.lg,
        fontWeight: '800',
        color: '#FCD34D',
        marginTop: 4,
    },
    cardContainer: {
        paddingHorizontal: SPACING.md,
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
});

export default HomeScreen;
