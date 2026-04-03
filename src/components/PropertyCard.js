// src/components/PropertyCard.js
import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { COLORS, BORDER_RADIUS, FONT_SIZES, SHADOWS, SPACING } from '../styles/theme';

const { width } = Dimensions.get('window');
const CARD_WIDTH = width - 32;

const PropertyCard = ({ property, onPress, index = 0 }) => {
    const {
        title,
        location,
        rent,
        type,
        imageUrl,
        isSold,
        isVerified,
        isFeatured,
    } = property;

    return (
        <Animated.View
            entering={FadeInUp.delay(index * 100)
                .duration(600)
                .springify()
                .damping(14)}
        >
            <TouchableOpacity
                style={styles.card}
                onPress={onPress}
                activeOpacity={0.85}
                disabled={isSold}
            >
                {/* Image Section */}
                <View style={styles.imageContainer}>
                    <Image
                        source={{
                            uri: imageUrl || 'https://via.placeholder.com/400x250/E5E7EB/9CA3AF?text=No+Image',
                        }}
                        style={styles.image}
                        resizeMode="cover"
                    />

                    {/* Rented Overlay */}
                    {isSold && (
                        <View style={styles.soldOverlay}>
                            <View style={styles.soldBadge}>
                                <Text style={styles.soldText}>ALREADY RENTED</Text>
                            </View>
                        </View>
                    )}

                    {/* Featured Badge */}
                    {isFeatured && !isSold && (
                        <View style={styles.featuredContainer}>
                            <LinearGradient
                                colors={['#F59E0B', '#EF4444']}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 0 }}
                                style={styles.featuredBadge}
                            >
                                <Ionicons name="star" size={12} color={COLORS.white} />
                                <Text style={styles.featuredText}>MUST SEE</Text>
                            </LinearGradient>
                        </View>
                    )}

                    {/* Type Badge */}
                    <View style={styles.typeBadge}>
                        <Text style={styles.typeText}>{type || 'Apartment'}</Text>
                    </View>
                </View>

                {/* Info Section */}
                <View style={styles.infoContainer}>
                    <View style={styles.titleRow}>
                        <Text style={styles.title} numberOfLines={1}>
                            {title}
                        </Text>
                        {isVerified && (
                            <View style={styles.verifiedBadge}>
                                <Ionicons name="checkmark-circle" size={20} color={COLORS.verified} />
                            </View>
                        )}
                    </View>

                    <View style={styles.locationRow}>
                        <Ionicons name="location-sharp" size={16} color={COLORS.primary} />
                        <Text style={styles.location} numberOfLines={1}>
                            {location}
                        </Text>
                    </View>

                    <View style={styles.bottomRow}>
                        <View style={styles.priceContainer}>
                            <Text style={styles.priceLabel}>Monthly Rent</Text>
                            <Text style={styles.price}>₹{rent?.toLocaleString('en-IN') || '0'}</Text>
                        </View>

                        {!isSold && (
                            <View style={styles.contactHint}>
                                <MaterialCommunityIcons name="whatsapp" size={18} color="#25D366" />
                                <Text style={styles.contactText}>Contact</Text>
                            </View>
                        )}
                    </View>
                </View>
            </TouchableOpacity>
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    card: {
        width: CARD_WIDTH,
        backgroundColor: COLORS.white,
        borderRadius: BORDER_RADIUS.lg,
        marginBottom: SPACING.md,
        overflow: 'hidden',
        ...SHADOWS.medium,
    },
    imageContainer: {
        position: 'relative',
        height: 200,
    },
    image: {
        width: '100%',
        height: '100%',
    },
    soldOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(17, 24, 39, 0.65)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    soldBadge: {
        backgroundColor: '#374151',
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: BORDER_RADIUS.sm,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.2)',
    },
    soldText: {
        color: COLORS.white,
        fontWeight: '900',
        fontSize: 14,
        letterSpacing: 1.5,
    },
    featuredContainer: {
        position: 'absolute',
        top: 12,
        left: 12,
    },
    featuredBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: BORDER_RADIUS.full,
        gap: 4,
    },
    featuredText: {
        color: COLORS.white,
        fontSize: FONT_SIZES.xs,
        fontWeight: '800',
        letterSpacing: 0.5,
    },
    typeBadge: {
        position: 'absolute',
        bottom: 12,
        right: 12,
        backgroundColor: 'rgba(79,70,229,0.85)',
        paddingHorizontal: 12,
        paddingVertical: 5,
        borderRadius: BORDER_RADIUS.full,
    },
    typeText: {
        color: COLORS.white,
        fontSize: FONT_SIZES.sm,
        fontWeight: '600',
    },
    infoContainer: {
        padding: SPACING.md,
    },
    titleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginBottom: 6,
    },
    title: {
        flex: 1,
        fontSize: FONT_SIZES.lg,
        fontWeight: '700',
        color: COLORS.text,
    },
    verifiedBadge: {
        marginLeft: 2,
    },
    locationRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        marginBottom: 12,
    },
    location: {
        flex: 1,
        fontSize: FONT_SIZES.md,
        color: COLORS.textSecondary,
    },
    bottomRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    priceContainer: {},
    priceLabel: {
        fontSize: FONT_SIZES.xs,
        color: COLORS.textLight,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        marginBottom: 2,
    },
    price: {
        fontSize: FONT_SIZES.xl,
        fontWeight: '800',
        color: COLORS.primary,
    },
    contactHint: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: '#ECFDF5',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: BORDER_RADIUS.full,
    },
    contactText: {
        color: '#059669',
        fontSize: FONT_SIZES.sm,
        fontWeight: '600',
    },
});

export default PropertyCard;
