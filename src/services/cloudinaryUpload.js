// src/services/cloudinaryUpload.js
import axios from 'axios';

// TODO: Replace with your Cloudinary cloud name and unsigned upload preset
const CLOUD_NAME = 'dghnv64fu';
const UPLOAD_PRESET = 'homerent';

const CLOUDINARY_URL = `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`;

export const uploadImageToCloudinary = async (imageUri) => {
    try {
        const formData = new FormData();

        const filename = imageUri.split('/').pop();
        const match = /\.(\w+)$/.exec(filename);
        const type = match ? `image/${match[1]}` : 'image/jpeg';

        formData.append('file', {
            uri: imageUri,
            name: filename,
            type,
        });
        formData.append('upload_preset', UPLOAD_PRESET);

        const response = await axios.post(CLOUDINARY_URL, formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });

        return response.data.secure_url;
    } catch (error) {
        console.error('Cloudinary upload error:', error);
        throw new Error('Failed to upload image. Please try again.');
    }
};
