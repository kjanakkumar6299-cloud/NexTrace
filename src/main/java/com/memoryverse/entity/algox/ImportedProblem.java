
package com.memoryverse.entity.algox;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(
        name = "algox_imported_problems",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_algox_external_id",
                        columnNames = "external_id"
                )
        }
)
public class ImportedProblem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "external_id", nullable = false, unique = true)
    private String externalId;

    @Column(length = 500)
    private String title;

    @Column(columnDefinition = "LONGTEXT")
    private String description;

    private String difficulty;

    @Column(columnDefinition = "LONGTEXT")
    private String tags;

    @Column(name = "starter_code", columnDefinition = "LONGTEXT")
    private String starterCode;

    @Column(name = "sample_input_output", columnDefinition = "LONGTEXT")
    private String sampleInputOutput;

    @Column(name = "source_name")
    private String sourceName;

    @Column(name = "source_url", columnDefinition = "TEXT")
    private String sourceUrl;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
    }

    public ImportedProblem() {
    }

    public Long getId() {
        return id;
    }

    public String getExternalId() {
        return externalId;
    }

    public void setExternalId(String externalId) {
        this.externalId = externalId;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getDifficulty() {
        return difficulty;
    }

    public void setDifficulty(String difficulty) {
        this.difficulty = difficulty;
    }

    public String getTags() {
        return tags;
    }

    public void setTags(String tags) {
        this.tags = tags;
    }

    public String getStarterCode() {
        return starterCode;
    }

    public void setStarterCode(String starterCode) {
        this.starterCode = starterCode;
    }

    public String getSampleInputOutput() {
        return sampleInputOutput;
    }

    public void setSampleInputOutput(String sampleInputOutput) {
        this.sampleInputOutput = sampleInputOutput;
    }

    public String getSourceName() {
        return sourceName;
    }

    public void setSourceName(String sourceName) {
        this.sourceName = sourceName;
    }

    public String getSourceUrl() {
        return sourceUrl;
    }

    public void setSourceUrl(String sourceUrl) {
        this.sourceUrl = sourceUrl;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
