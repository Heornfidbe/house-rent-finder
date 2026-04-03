// src/screens/PropertyDetailScreen.js
import React from 'react';
import {
    View,
    Text,
    Image,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    Dimensions,
    Alert,
    StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown, FadeInUp, FadeIn } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import {
    collection,
    query,
    where,
    getDocs,
    addDoc,
    serverTimestamp,
} from 'firebase/firestore';
import { db } from '../services/firebaseConfig';
import { useAuth } from '../context/AuthContext';
import GradientButton from '../components/GradientButton';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '../styles/theme';

const { width } = Dimensions.get('window');

const PropertyDetailScreen = ({ route, navigation }) => {
    const { property } = route.params;
    const { user, userProfile } = useAuth();
    const {
        title,
        location,
        rent,
        type,
        imageUrl,
        isSold,
        isVerified,
        isFeatured,
        description,
    } = property;

    const handleChatWithOwner = async () => {
        if (isSold) {
            Alert.alert('Unavailable', 'This property is sold out.');
            return;
        }

        try {
            // Check if a chat already exists for this user + property
            const chatsRef = collection(db, 'chats');
            const q = query(
                chatsRef,
                where('userId', '==', user.uid),
                where('propertyId', '==', property.id)
            );
            const snapshot = await getDocs(q);

            let chatId;

            if (!snapshot.empty) {
                // Existing chat found
                chatId = snapshot.docs[0].id;
            } else {
                // Create a new chat
                const chatDoc = await addDoc(chatsRef, {
                    userId: user.uid,
                    userName: userProfile?.name || user.email,
                    propertyId: property.id,
                    propertyTitle: title,
                    propertyImageUrl: imageUrl,
                    lastMessage: '',
                    lastMessageAt: serverTimestamp(),
                    createdAt: serverTimestamp(),
                });
                chatId = chatDoc.id;
            }

            navigation.navigate('Chat', {
                chatId,
                otherUserName: 'Owner',
                propertyTitle: title,
                propertyImageUrl: imageUrl,
            });
        } catch (error) {
            console.error('Error starting chat:', error);
            Alert.alert('Error', 'Unable to start chat. Please try again.');
        }
    };

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" />
            <ScrollView showsVerticalScrollIndicator={false} bounces={false}>
                {/* Image Section */}
                <Animated.View entering={FadeIn.duration(500)} style={styles.imageSection}>
                    <Image
                        source={{
                            uri:
                                imageUrl ||
                                'https://via.placeholder.com/600x400/E5E7EB/9CA3AF?text=Property+Image',
                        }}
                        style={styles.heroImage}
                        resizeMode="cover"
                    />
                    <LinearGradient
                        colors={['rgba(0,0,0,0.5)', 'transparent', 'rgba(0,0,0,0.6)']}
                        style={styles.imageOverlay}
                    />

                    {/* Back Button */}
                    <TouchableOpacity
                        style={styles.backBtn}
                        onPress={() => navigation.goBack()}
                    >
                        <Ionicons name="arrow-back" size={24} color={COLORS.white} />
                    </TouchableOpacity>

                    {/* Badges on Image */}
                    <View style={styles.imageBadges}>
                        {isFeatured && (
                            <LinearGradient
                                colors={['#F59E0B', '#EF4444']}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 0 }}
                                style={styles.featuredBadge}
                            >
                                <Ionicons name="star" size={12} color={COLORS.white} />
                                <Text style={styles.badgeText}>MUST SEE</Text>
                            </LinearGradient>
                        )}
                        {isVerified && (
                            <View style={styles.verifiedBadge}>
                                <Ionicons name="checkmark-circle" size={14} color={COLORS.white} />
                                <Text style={styles.badgeText}>VERIFIED</Text>
                            </View>
                        )}
                    </View>

                    {/* Sold overlay */}
                    {isSold && (
                        <View style={styles.soldOverlay}>
                            <View style={styles.soldBanner}>
                                <Text style={styles.soldText}>ALREADY RENTED</Text>
                            </View>
                        </View>
                    )}

                    {/* Price on Image */}
                    <View style={styles.priceOnImage}>
                        <Text style={styles.priceLabel}>Monthly Rent</Text>
                        <Text style={styles.priceValue}>₹{rent?.toLocaleString('en-IN') || '0'}</Text>
                    </View>
                </Animated.View>

                {/* Details Card */}
                <Animated.View
                    entering={FadeInDown.delay(200).duration(500).springify()}
                    style={styles.detailsCard}
                >
                    {/* Title Row */}
                    <View style={styles.titleRow}>
                        <Text style={styles.title}>{title}</Text>
                        {isVerified && (
                            <Ionicons name="checkmark-circle" size={24} color={COLORS.verified} />
                        )}
                    </View>

                    {/* Info chips */}
                    <View style={styles.chipsRow}>
                        <View style={styles.chip}>
                            <Ionicons name="location" size={16} color={COLORS.primary} />
                            <Text style={styles.chipText}>{location}</Text>
                        </View>
                        <View style={styles.chip}>
                            <Ionicons name="home" size={16} color={COLORS.primary} />
                            <Text style={styles.chipText}>{type || 'Apartment'}</Text>
                        </View>
                        <View style={[styles.chip, isSold ? styles.chipSold : styles.chipAvailable]}>
                            <View
                                style={[
                                    styles.statusDot,
                                    { backgroundColor: isSold ? COLORS.error : COLORS.success },
                                ]}
                            />
                            <Text
                                style={[
                                    styles.chipText,
                                    { color: isSold ? COLORS.error : COLORS.success },
                                ]}
                            >
                                {isSold ? 'Sold Out' : 'Available'}
                            </Text>
                        </View>
                    </View>

                    {/* Description */}
                    {description && (
                        <Animated.View
                            entering={FadeInDown.delay(400).duration(400)}
                            style={styles.descriptionSection}
                        >
                            <Text style={styles.sectionTitle}>About this property</Text>
                            <Text style={styles.description}>{description}</Text>
                        </Animated.View>
                    )}

                    {/* Property Details Grid */}
                    <Animated.View entering={FadeInDown.delay(500).duration(400)}>
                        <Text style={styles.sectionTitle}>Property Details</Text>
                        <View style={styles.detailsGrid}>
                            <View style={styles.detailItem}>
                                <View style={styles.detailIconBg}>
                                    <Ionicons name="cash-outline" size={20} color={COLORS.primary} />
                                </View>
                                <Text style={styles.detailLabel}>Rent</Text>
                                <Text style={styles.detailValue}>
                                    ₹{rent?.toLocaleString('en-IN') || '0'}/mo
                                </Text>
                            </View>
                            <View style={styles.detailItem}>
                                <View style={styles.detailIconBg}>
                                    <Ionicons name="home-outline" size={20} color={COLORS.primary} />
                                </View>
                                <Text style={styles.detailLabel}>Type</Text>
                                <Text style={styles.detailValue}>{type || 'Apartment'}</Text>
                            </View>
                            <View style={styles.detailItem}>
                                <View style={styles.detailIconBg}>
                                    <Ionicons name="location-outline" size={20} color={COLORS.primary} />
                                </View>
                                <Text style={styles.detailLabel}>Location</Text>
                                <Text style={styles.detailValue} numberOfLines={1}>
                                    {location}
                                </Text>
                            </View>
                            <View style={styles.detailItem}>
                                <View style={styles.detailIconBg}>
                                    <Ionicons
                                        name={isSold ? 'close-circle-outline' : 'checkmark-circle-outline'}
                                        size={20}
                                        color={isSold ? COLORS.error : COLORS.success}
                                    />
                                </View>
                                <Text style={styles.detailLabel}>Status</Text>
                                <Text
                                    style={[
                                        styles.detailValue,
                                        { color: isSold ? COLORS.error : COLORS.success },
                                    ]}
                                >
                                    {isSold ? 'Sold' : 'Available'}
                                </Text>
                            </View>
                        </View>
                    </Animated.View>
                </Animated.View>
            </ScrollView>

            {/* Bottom CTA */}
            <Animated.View
                entering={FadeInUp.delay(600).duration(400).springify()}
                style={styles.bottomCTA}
            >
                <View style={styles.bottomPrice}>
                    <Text style={styles.bottomPriceLabel}>Monthly Rent</Text>
                    <Text style={styles.bottomPriceValue}>
                        ₹{rent?.toLocaleString('en-IN') || '0'}
                    </Text>
                </View>
                <GradientButton
                    title={isSold ? 'Already Rented' : 'Chat with Owner'}
                    onPress={handleChatWithOwner}
                    disabled={isSold}
                    gradient={isSold ? ['#9CA3AF', '#6B7280'] : COLORS.gradient}
                    icon={
                        <Ionicons
                            name="chatbubble-ellipses"
                            size={20}
                            color={COLORS.white}
                        />
                    }
                    style={styles.ctaButton}
                />
            </Animated.View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    imageSection: {
        height: 320,
        position: 'relative',
    },
    heroImage: {
        width: '100%',
        height: '100%',
    },
    imageOverlay: {
        ...StyleSheet.absoluteFillObject,
    },
    backBtn: {
        position: 'absolute',
        top: 48,
        left: 16,
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(0,0,0,0.4)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    imageBadges: {
        position: 'absolute',
        top: 48,
        right: 16,
        gap: 8,
        alignItems: 'flex-end',
    },
    featuredBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: BORDER_RADIUS.full,
        gap: 4,
    },
    verifiedBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: BORDER_RADIUS.full,
        backgroundColor: COLORS.verified,
        gap: 4,
    },
    badgeText: {
        color: COLORS.white,
        fontSize: FONT_SIZES.xs,
        fontWeight: '700',
    },
    soldOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(107,114,128,0.6)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    soldBanner: {
        backgroundColor: COLORS.error,
        paddingHorizontal: 32,
        paddingVertical: 12,
        borderRadius: BORDER_RADIUS.sm,
        transform: [{ rotate: '-15deg' }],
    },
    soldText: {
        color: COLORS.white,
        fontSize: FONT_SIZES.xl,
        fontWeight: '900',
        letterSpacing: 3,
    },
    priceOnImage: {
        position: 'absolute',
        bottom: 16,
        left: 16,
    },
    priceLabel: {
        fontSize: FONT_SIZES.sm,
        color: 'rgba(255,255,255,0.8)',
    },
    priceValue: {
        fontSize: FONT_SIZES.xxl,
        fontWeight: '900',
        color: COLORS.white,
    },
    detailsCard: {
        backgroundColor: COLORS.white,
        borderTopLeftRadius: BORDER_RADIUS.xl,
        borderTopRightRadius: BORDER_RADIUS.xl,
        marginTop: -20,
        padding: SPACING.lg,
        paddingBottom: 120,
    },
    titleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 12,
    },
    title: {
        flex: 1,
        fontSize: FONT_SIZES.xxl,
        fontWeight: '800',
        color: COLORS.text,
    },
    chipsRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        marginBottom: 20,
    },
    chip: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: COLORS.surfaceAlt,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: BORDER_RADIUS.full,
        gap: 6,
    },
    chipSold: {
        backgroundColor: '#FEE2E2',
    },
    chipAvailable: {
        backgroundColor: '#ECFDF5',
    },
    statusDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },
    chipText: {
        fontSize: FONT_SIZES.sm,
        color: COLORS.textSecondary,
        fontWeight: '500',
    },
    descriptionSection: {
        marginBottom: 20,
    },
    sectionTitle: {
        fontSize: FONT_SIZES.lg,
        fontWeight: '700',
        color: COLORS.text,
        marginBottom: 10,
    },
    description: {
        fontSize: FONT_SIZES.body,
        color: COLORS.textSecondary,
        lineHeight: 24,
    },
    detailsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
    },
    detailItem: {
        width: (width - 64 - 12) / 2,
        backgroundColor: COLORS.surfaceAlt,
        borderRadius: BORDER_RADIUS.md,
        padding: SPACING.md,
        alignItems: 'center',
    },
    detailIconBg: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(79,70,229,0.1)',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 8,
    },
    detailLabel: {
        fontSize: FONT_SIZES.sm,
        color: COLORS.textLight,
        marginBottom: 2,
    },
    detailValue: {
        fontSize: FONT_SIZES.md,
        fontWeight: '700',
        color: COLORS.text,
    },
    bottomCTA: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: COLORS.white,
        paddingHorizontal: SPACING.lg,
        paddingVertical: SPACING.md,
        paddingBottom: 32,
        borderTopWidth: 1,
        borderTopColor: COLORS.border,
        ...SHADOWS.large,
    },
    bottomPrice: {
        flex: 1,
    },
    bottomPriceLabel: {
        fontSize: FONT_SIZES.xs,
        color: COLORS.textLight,
        textTransform: 'uppercase',
    },
    bottomPriceValue: {
        fontSize: FONT_SIZES.xl,
        fontWeight: '800',
        color: COLORS.primary,
    },
    ctaButton: {
        flex: 1,
    },
});

export default PropertyDetailScreen;
