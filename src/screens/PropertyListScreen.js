// src/screens/PropertyListScreen.js
import React, { useState, useEffect, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    RefreshControl,
    ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../services/firebaseConfig';
import PropertyCard from '../components/PropertyCard';
import SearchBar from '../components/SearchBar';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '../styles/theme';

const PropertyListScreen = ({ navigation }) => {
    const [properties, setProperties] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const fetchProperties = async () => {
        try {
            const snapshot = await getDocs(collection(db, 'properties'));
            const data = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
            setProperties(data);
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

    const renderHeader = () => (
        <View>
            <LinearGradient
                colors={COLORS.gradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.header}
            >
                <Text style={styles.headerTitle}>All Properties</Text>
                <Text style={styles.headerSubtitle}>
                    {filteredProperties.length} properties found
                </Text>
            </LinearGradient>
            <SearchBar
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Filter by location or name..."
            />
        </View>
    );

    const renderEmpty = () => (
        <View style={styles.emptyContainer}>
            <Ionicons name="home-outline" size={64} color={COLORS.border} />
            <Text style={styles.emptyTitle}>No properties found</Text>
            <Text style={styles.emptySubtitle}>
                {searchQuery ? 'Try a different search term' : 'Check back later for new listings'}
            </Text>
        </View>
    );

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={COLORS.primary} />
                <Text style={styles.loadingText}>Loading properties...</Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <FlatList
                data={filteredProperties}
                keyExtractor={(item) => item.id}
                ListHeaderComponent={renderHeader}
                ListEmptyComponent={renderEmpty}
                renderItem={({ item, index }) => (
                    <View style={styles.cardWrapper}>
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
    header: {
        paddingTop: 50,
        paddingBottom: 20,
        paddingHorizontal: SPACING.lg,
        borderBottomLeftRadius: BORDER_RADIUS.xl,
        borderBottomRightRadius: BORDER_RADIUS.xl,
    },
    headerTitle: {
        fontSize: FONT_SIZES.xxl,
        fontWeight: '800',
        color: COLORS.white,
    },
    headerSubtitle: {
        fontSize: FONT_SIZES.md,
        color: 'rgba(255,255,255,0.8)',
        marginTop: 4,
    },
    listContent: {
        paddingBottom: 24,
    },
    cardWrapper: {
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

export default PropertyListScreen;
