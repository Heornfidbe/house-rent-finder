// src/components/SearchBar.js
import React from 'react';
import { View, TextInput, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { COLORS, BORDER_RADIUS, FONT_SIZES, SHADOWS, SPACING } from '../styles/theme';

const SearchBar = ({ value, onChangeText, placeholder = 'Search properties...' }) => {
    return (
        <Animated.View entering={FadeInDown.duration(500).springify()} style={styles.container}>
            <View style={styles.searchBox}>
                <Ionicons name="search" size={20} color={COLORS.textSecondary} />
                <TextInput
                    style={styles.input}
                    placeholder={placeholder}
                    placeholderTextColor={COLORS.textLight}
                    value={value}
                    onChangeText={onChangeText}
                    autoCapitalize="none"
                    autoCorrect={false}
                />
                {value ? (
                    <Ionicons
                        name="close-circle"
                        size={20}
                        color={COLORS.textLight}
                        onPress={() => onChangeText('')}
                    />
                ) : null}
            </View>
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: SPACING.md,
        paddingVertical: SPACING.sm,
    },
    searchBox: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: COLORS.white,
        borderRadius: BORDER_RADIUS.lg,
        paddingHorizontal: SPACING.md,
        paddingVertical: 12,
        gap: 10,
        borderWidth: 1,
        borderColor: COLORS.border,
        ...SHADOWS.small,
    },
    input: {
        flex: 1,
        fontSize: FONT_SIZES.body,
        color: COLORS.text,
        padding: 0,
    },
});

export default SearchBar;
