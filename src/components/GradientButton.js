// src/components/GradientButton.js
import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withSpring,
} from 'react-native-reanimated';
import { COLORS, BORDER_RADIUS, FONT_SIZES, SHADOWS } from '../styles/theme';

const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

const GradientButton = ({
    title,
    onPress,
    loading = false,
    disabled = false,
    gradient = COLORS.gradient,
    style,
    textStyle,
    icon,
}) => {
    const scale = useSharedValue(1);

    const animatedStyle = useAnimatedStyle(() => ({
        transform: [{ scale: scale.value }],
    }));

    const handlePressIn = () => {
        scale.value = withSpring(0.95, { damping: 15, stiffness: 300 });
    };

    const handlePressOut = () => {
        scale.value = withSpring(1, { damping: 15, stiffness: 300 });
    };

    return (
        <AnimatedTouchable
            onPress={onPress}
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            disabled={disabled || loading}
            activeOpacity={0.8}
            style={[animatedStyle, style]}
        >
            <LinearGradient
                colors={disabled ? ['#9CA3AF', '#6B7280'] : gradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.gradient}
            >
                {loading ? (
                    <ActivityIndicator color={COLORS.white} size="small" />
                ) : (
                    <>
                        {icon && icon}
                        <Text style={[styles.text, textStyle]}>{title}</Text>
                    </>
                )}
            </LinearGradient>
        </AnimatedTouchable>
    );
};

const styles = StyleSheet.create({
    gradient: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 14,
        paddingHorizontal: 28,
        borderRadius: BORDER_RADIUS.md,
        gap: 8,
        ...SHADOWS.medium,
    },
    text: {
        color: COLORS.white,
        fontSize: FONT_SIZES.body,
        fontWeight: '700',
        letterSpacing: 0.5,
    },
});

export default GradientButton;
