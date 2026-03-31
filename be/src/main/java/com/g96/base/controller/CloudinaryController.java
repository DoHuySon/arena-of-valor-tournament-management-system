package com.g96.base.controller;

import java.util.concurrent.CompletableFuture;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.g96.base.service.Impl.CloudinaryService;

@RestController
@RequestMapping("/api/cloudinary")
public class CloudinaryController {

    private final CloudinaryService cloudinaryService;

    public CloudinaryController(CloudinaryService cloudinaryService) {
        this.cloudinaryService = cloudinaryService;
    }

    /**
     * Upload image to Cloudinary
     * @param file the image file to upload
     * @return
     */
    @PostMapping("/upload")
    public CompletableFuture<ResponseEntity<String>> uploadImage(@RequestParam MultipartFile file) {
        return cloudinaryService.uploadImage(file)
                .thenApply(url -> ResponseEntity.ok(url));
    }

    /**
     * Delete image from Cloudinary
     * @param imageUrl the URL of the image to delete
     * @return
     */
    @DeleteMapping("/delete")
    public CompletableFuture<ResponseEntity<String>> deleteImage(@RequestParam String imageUrl) {
        return cloudinaryService.deleteImage(imageUrl)
            .thenApply(result -> ResponseEntity.ok(result));
    }
}
