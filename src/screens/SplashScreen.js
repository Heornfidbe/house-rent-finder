// src/screens/SplashScreen.js
import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withTiming,
    withSequence,
    withDelay,
    withSpring,
    Easing,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONT_SIZES } from '../styles/theme';

const { width, height } = Dimensions.get('window');

const SplashScreen = () => {
    const logoScale = useSharedValue(0);
    const logoOpacity = useSharedValue(0);
    const titleTranslateY = useSharedValue(30);
    const titleOpacity = useSharedValue(0);
    const subtitleOpacity = useSharedValue(0);
    const dotScale1 = useSharedValue(0);
    const dotScale2 = useSharedValue(0);
    const dotScale3 = useSharedValue(0);

    useEffect(() => {
        // Logo animation
        logoScale.value = withSpring(1, { damping: 12, stiffness: 100 });
        logoOpacity.value = withTiming(1, { duration: 600 });

        // Title animation
        titleTranslateY.value = withDelay(400, withSpring(0, { damping: 14 }));
        titleOpacity.value = withDelay(400, withTiming(1, { duration: 500 }));

        // Subtitle animation
        subtitleOpacity.value = withDelay(800, withTiming(1, { duration: 500 }));

        // Loading dots
        const animateDot = (dot, delay) => {
            dot.value = withDelay(
                1200 + delay,
                withSequence(
                    withTiming(1, { duration: 300, easing: Easing.out(Easing.ease) }),
                    withTiming(0.3, { duration: 300 }),
                    withTiming(1, { duration: 300 }),
                )
            );
        };
        animateDot(dotScale1, 0);
        animateDot(dotScale2, 200);
        animateDot(dotScale3, 400);
    }, []);

    const logoAnimStyle = useAnimatedStyle(() => ({
        transform: [{ scale: logoScale.value }],
        opacity: logoOpacity.value,
    }));

    const titleAnimStyle = useAnimatedStyle(() => ({
        transform: [{ translateY: titleTranslateY.value }],
        opacity: titleOpacity.value,
    }));

    const subtitleAnimStyle = useAnimatedStyle(() => ({
        opacity: subtitleOpacity.value,
    }));

    const dotStyle = (dotVal) =>
        useAnimatedStyle(() => ({
            opacity: dotVal.value,
            transform: [{ scale: dotVal.value }],
        }));

    return (
        <LinearGradient
            colors={['#4F46E5', '#6366F1', '#7C3AED']}
            style={styles.container}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
        >
            <Animated.View style={[styles.logoContainer, logoAnimStyle]}>
                <View style={styles.logoCircle}>
                    <Ionicons name="home" size={50} color={COLORS.primary} />
                </View>
            </Animated.View>

            <Animated.View style={titleAnimStyle}>
                <Text style={styles.title}>GharDekho</Text>
            </Animated.View>

            <Animated.View style={subtitleAnimStyle}>
                <Text style={styles.subtitle}>Find Your Perfect Rental Home</Text>
            </Animated.View>

            <View style={styles.dotsContainer}>
                <Animated.View style={[styles.dot, dotStyle(dotScale1)]} />
                <Animated.View style={[styles.dot, dotStyle(dotScale2)]} />
                <Animated.View style={[styles.dot, dotStyle(dotScale3)]} />
            </View>
        </LinearGradient>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    logoContainer: {
        marginBottom: 24,
    },
    logoCircle: {
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: COLORS.white,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.3,
        shadowRadius: 16,
        elevation: 15,
    },
    title: {
        fontSize: 42,
        fontWeight: '900',
        color: COLORS.white,
        letterSpacing: 1,
        textAlign: 'center',
    },
    subtitle: {
        fontSize: FONT_SIZES.body,
        color: 'rgba(255,255,255,0.85)',
        marginTop: 8,
        letterSpacing: 0.5,
    },
    dotsContainer: {
        flexDirection: 'row',
        gap: 8,
        marginTop: 48,
    },
    dot: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: COLORS.white,
    },
});

export default SplashScreen;
