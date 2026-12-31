
package com.memoryverse.auth;

import java.nio.file.Path;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class ProfileImageConfig implements WebMvcConfigurer {

    @Value("${app.profile-upload-dir:uploads/profile-images}")
    private String profileUploadDir;

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {

        Path uploadPath = Path.of(profileUploadDir)
                .toAbsolutePath()
                .normalize();

        registry.addResourceHandler("/uploads/profile-images/**")
                .addResourceLocations(uploadPath.toUri().toString());
    }
}
