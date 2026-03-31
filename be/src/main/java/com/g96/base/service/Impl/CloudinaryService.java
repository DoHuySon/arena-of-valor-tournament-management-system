package com.g96.base.service.Impl;

import java.util.concurrent.CompletableFuture;

import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import com.cloudinary.Cloudinary;

@Service
public class CloudinaryService {
    private final Cloudinary cloudinary;

    public CloudinaryService(Cloudinary cloudinary) {
        this.cloudinary = cloudinary;
    }

    /**
     * Upload image to Cloudinary
     *
     * @param file the image file to upload
     * @return
     */
    @Async
    public CompletableFuture<String> uploadImage(MultipartFile file) {
        try {
            if (file.isEmpty() || !isImageFile(file)) {
                throw new IllegalArgumentException("Invalid image file");
            }
            var uploadResult = cloudinary.uploader().upload(
                    file.getBytes(),
                    com.cloudinary.utils.ObjectUtils.asMap(
                            "resource_type", "image"));
            String secureUrl = uploadResult.get("secure_url").toString();
            return CompletableFuture.completedFuture(secureUrl);
        } catch (Exception e) {
            return CompletableFuture.failedFuture(
                    new RuntimeException("Failed to upload image to Cloudinary: " + e.getMessage(), e));
        }
    }

    /**
     * Delete image from Cloudinary (fail-safe, no exception thrown)
     *
     * @param imageUrl the URL of the image to delete
     * @return result string or empty if failed
     */
    @Async
    public CompletableFuture<String> deleteImage(String imageUrl) {
        if (imageUrl == null || imageUrl.isBlank()) {
            return CompletableFuture.completedFuture("");
        }
        try {
            String publicId = extractPublicId(imageUrl);
            var deletionResult = cloudinary.uploader().destroy(
                    publicId,
                    com.cloudinary.utils.ObjectUtils.asMap(
                            "resource_type", "image"));
            String result = deletionResult.get("result").toString();
            return CompletableFuture.completedFuture(result);
        } catch (Exception e) {
            // Log warning but continue - fail-safe behavior
            System.err.println("Warning: Failed to delete image from Cloudinary: " + e.getMessage());
            return CompletableFuture.completedFuture("");
        }
    }

    /**
     * Download image from URL and upload to Cloudinary
     *
     * @param imageUrl the URL of the image to download
     * @return CompletableFuture with Cloudinary URL
     */
    @Async
    public CompletableFuture<String> uploadImageFromUrl(String imageUrl) {
        try {
            // Download image from URL
            java.net.http.HttpClient client = java.net.http.HttpClient.newHttpClient();
            java.net.http.HttpRequest request = java.net.http.HttpRequest.newBuilder()
                    .uri(java.net.URI.create(imageUrl))
                    .GET()
                    .build();

            java.net.http.HttpResponse<byte[]> response = client.send(
                    request,
                    java.net.http.HttpResponse.BodyHandlers.ofByteArray());

            if (response.statusCode() != 200) {
                throw new RuntimeException("Failed to download image from URL: " + response.statusCode());
            }

            // Upload to Cloudinary
            var uploadResult = cloudinary.uploader().upload(
                    response.body(),
                    com.cloudinary.utils.ObjectUtils.asMap(
                            "resource_type", "image",
                            "folder", "google-avatars"));

            String secureUrl = uploadResult.get("secure_url").toString();
            return CompletableFuture.completedFuture(secureUrl);
        } catch (Exception e) {
            return CompletableFuture.failedFuture(
                    new RuntimeException("Failed to upload image from URL to Cloudinary: " + e.getMessage(), e));
        }
    }

    private String extractPublicId(String imageUrl) {
        String[] parts = imageUrl.split("/");
        String fileName = parts[parts.length - 1];
        return fileName.substring(0, fileName.lastIndexOf('.'));
    }

    private boolean isImageFile(MultipartFile file) {
        String contentType = file.getContentType();
        return contentType != null && contentType.startsWith("image/");
    }
}
