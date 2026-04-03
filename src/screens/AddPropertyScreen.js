// src/screens/AddPropertyScreen.js
import React, { useState } from 'react';
import {
    View,
    Text,
    TextInput,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    Image,
    Alert,
    KeyboardAvoidingView,
    Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../services/firebaseConfig';
import { uploadImageToCloudinary } from '../services/cloudinaryUpload';
import GradientButton from '../components/GradientButton';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '../styles/theme';

const PROPERTY_TYPES = ['Apartment', 'House', 'Villa', 'Studio', 'PG', 'Room'];

const AddPropertyScreen = ({ navigation }) => {
    const [title, setTitle] = useState('');
    const [location, setLocation] = useState('');
    const [rent, setRent] = useState('');
    const [type, setType] = useState('Apartment');
    const [description, setDescription] = useState('');
    const [ownerPhone, setOwnerPhone] = useState('');
    const [imageUri, setImageUri] = useState(null);
    const [loading, setLoading] = useState(false);

    const pickImage = async () => {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
            Alert.alert('Permission Denied', 'Camera roll permission is required.');
            return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            aspect: [16, 10],
            quality: 0.8,
        });

        if (!result.canceled) {
            setImageUri(result.assets[0].uri);
        }
    };

    const handleSubmit = async () => {
        if (!title.trim() || !location.trim() || !rent.trim()) {
            Alert.alert('Error', 'Please fill in title, location, and rent.');
            return;
        }

        setLoading(true);
        try {
            let imageUrl = '';
            if (imageUri) {
                imageUrl = await uploadImageToCloudinary(imageUri);
            }

            await addDoc(collection(db, 'properties'), {
                title: title.trim(),
                location: location.trim(),
                rent: parseInt(rent, 10),
                type,
                description: description.trim(),
                ownerPhone: ownerPhone.trim(),
                imageUrl,
                isSold: false,
                isVerified: false,
                isFeatured: false,
                createdAt: serverTimestamp(),
            });

            Alert.alert('Success', 'Property added successfully!', [
                { text: 'OK', onPress: () => navigation.goBack() },
            ]);
        } catch (error) {
            console.error('Error adding property:', error);
            Alert.alert('Error', error.message || 'Failed to add property.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={styles.container}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.flex}
            >
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                >
                    {/* Header */}
                    <LinearGradient
                        colors={COLORS.gradient}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.header}
                    >
                        <View style={styles.headerRow}>
                            <TouchableOpacity onPress={() => navigation.goBack()}>
                                <Ionicons name="arrow-back" size={24} color={COLORS.white} />
                            </TouchableOpacity>
                            <Text style={styles.headerTitle}>Add Property</Text>
                            <View style={{ width: 24 }} />
                        </View>
                    </LinearGradient>

                    <View style={styles.formContainer}>
                        {/* Image Picker */}
                        <Animated.View entering={FadeInDown.delay(100).duration(400)}>
                            <TouchableOpacity style={styles.imagePicker} onPress={pickImage}>
                                {imageUri ? (
                                    <Image source={{ uri: imageUri }} style={styles.previewImage} />
                                ) : (
                                    <View style={styles.imagePickerContent}>
                                        <View style={styles.imagePickerIcon}>
                                            <Ionicons name="camera" size={32} color={COLORS.primary} />
                                        </View>
                                        <Text style={styles.imagePickerText}>
                                            Tap to upload property image
                                        </Text>
                                        <Text style={styles.imagePickerHint}>16:10 recommended</Text>
                                    </View>
                                )}
                            </TouchableOpacity>
                        </Animated.View>

                        {/* Title */}
                        <Animated.View entering={FadeInDown.delay(200).duration(400)}>
                            <Text style={styles.label}>Property Title *</Text>
                            <View style={styles.inputGroup}>
                                <Ionicons name="home-outline" size={20} color={COLORS.textSecondary} />
                                <TextInput
                                    style={styles.input}
                                    placeholder="e.g. Sunshine Apartments"
                                    placeholderTextColor={COLORS.textLight}
                                    value={title}
                                    onChangeText={setTitle}
                                />
                            </View>
                        </Animated.View>

                        {/* Location */}
                        <Animated.View entering={FadeInDown.delay(300).duration(400)}>
                            <Text style={styles.label}>Location *</Text>
                            <View style={styles.inputGroup}>
                                <Ionicons name="location-outline" size={20} color={COLORS.textSecondary} />
                                <TextInput
                                    style={styles.input}
                                    placeholder="e.g. Pune, Maharashtra"
                                    placeholderTextColor={COLORS.textLight}
                                    value={location}
                                    onChangeText={setLocation}
                                />
                            </View>
                        </Animated.View>

                        {/* Rent */}
                        <Animated.View entering={FadeInDown.delay(400).duration(400)}>
                            <Text style={styles.label}>Monthly Rent (₹) *</Text>
                            <View style={styles.inputGroup}>
                                <Ionicons name="cash-outline" size={20} color={COLORS.textSecondary} />
                                <TextInput
                                    style={styles.input}
                                    placeholder="e.g. 15000"
                                    placeholderTextColor={COLORS.textLight}
                                    value={rent}
                                    onChangeText={setRent}
                                    keyboardType="numeric"
                                />
                            </View>
                        </Animated.View>

                        {/* Type */}
                        <Animated.View entering={FadeInDown.delay(500).duration(400)}>
                            <Text style={styles.label}>Property Type</Text>
                            <View style={styles.typeContainer}>
                                {PROPERTY_TYPES.map((t) => (
                                    <TouchableOpacity
                                        key={t}
                                        style={[
                                            styles.typeChip,
                                            type === t && styles.typeChipActive,
                                        ]}
                                        onPress={() => setType(t)}
                                    >
                                        <Text
                                            style={[
                                                styles.typeChipText,
                                                type === t && styles.typeChipTextActive,
                                            ]}
                                        >
                                            {t}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </Animated.View>

                        {/* Description */}
                        <Animated.View entering={FadeInDown.delay(600).duration(400)}>
                            <Text style={styles.label}>Description</Text>
                            <View style={[styles.inputGroup, styles.textAreaGroup]}>
                                <TextInput
                                    style={[styles.input, styles.textArea]}
                                    placeholder="Describe the property..."
                                    placeholderTextColor={COLORS.textLight}
                                    value={description}
                                    onChangeText={setDescription}
                                    multiline
                                    numberOfLines={4}
                                    textAlignVertical="top"
                                />
                            </View>
                        </Animated.View>

                        {/* Owner Phone */}
                        <Animated.View entering={FadeInDown.delay(700).duration(400)}>
                            <Text style={styles.label}>Owner WhatsApp Number</Text>
                            <View style={styles.inputGroup}>
                                <Ionicons name="call-outline" size={20} color={COLORS.textSecondary} />
                                <TextInput
                                    style={styles.input}
                                    placeholder="e.g. 919876543210"
                                    placeholderTextColor={COLORS.textLight}
                                    value={ownerPhone}
                                    onChangeText={setOwnerPhone}
                                    keyboardType="phone-pad"
                                />
                            </View>
                        </Animated.View>

                        {/* Submit */}
                        <Animated.View entering={FadeInDown.delay(800).duration(400)} style={styles.submitSection}>
                            <GradientButton
                                title="Add Property"
                                onPress={handleSubmit}
                                loading={loading}
                                icon={
                                    <Ionicons name="add-circle" size={20} color={COLORS.white} />
                                }
                            />
                        </Animated.View>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    flex: {
        flex: 1,
    },
    header: {
        paddingTop: 50,
        paddingBottom: 20,
        paddingHorizontal: SPACING.lg,
        borderBottomLeftRadius: BORDER_RADIUS.xl,
        borderBottomRightRadius: BORDER_RADIUS.xl,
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
    formContainer: {
        padding: SPACING.md,
        paddingBottom: 40,
    },
    imagePicker: {
        height: 200,
        borderRadius: BORDER_RADIUS.lg,
        backgroundColor: COLORS.white,
        borderWidth: 2,
        borderColor: COLORS.border,
        borderStyle: 'dashed',
        overflow: 'hidden',
        marginBottom: SPACING.lg,
        ...SHADOWS.small,
    },
    previewImage: {
        width: '100%',
        height: '100%',
    },
    imagePickerContent: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    imagePickerIcon: {
        width: 60,
        height: 60,
        borderRadius: 30,
        backgroundColor: `${COLORS.primary}15`,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 10,
    },
    imagePickerText: {
        fontSize: FONT_SIZES.body,
        fontWeight: '600',
        color: COLORS.textSecondary,
    },
    imagePickerHint: {
        fontSize: FONT_SIZES.sm,
        color: COLORS.textLight,
        marginTop: 4,
    },
    label: {
        fontSize: FONT_SIZES.md,
        fontWeight: '600',
        color: COLORS.text,
        marginBottom: 8,
    },
    inputGroup: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: COLORS.white,
        borderRadius: BORDER_RADIUS.md,
        paddingHorizontal: SPACING.md,
        paddingVertical: 14,
        marginBottom: SPACING.md,
        gap: 10,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    textAreaGroup: {
        alignItems: 'flex-start',
        paddingVertical: 10,
    },
    input: {
        flex: 1,
        fontSize: FONT_SIZES.body,
        color: COLORS.text,
        padding: 0,
    },
    textArea: {
        height: 100,
        textAlignVertical: 'top',
    },
    typeContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        marginBottom: SPACING.md,
    },
    typeChip: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: BORDER_RADIUS.full,
        borderWidth: 1.5,
        borderColor: COLORS.border,
        backgroundColor: COLORS.white,
    },
    typeChipActive: {
        borderColor: COLORS.primary,
        backgroundColor: `${COLORS.primary}15`,
    },
    typeChipText: {
        fontSize: FONT_SIZES.md,
        color: COLORS.textSecondary,
        fontWeight: '500',
    },
    typeChipTextActive: {
        color: COLORS.primary,
        fontWeight: '700',
    },
    submitSection: {
        marginTop: SPACING.md,
    },
});

export default AddPropertyScreen;
