
package com.memoryverse.repository.algox;

import com.memoryverse.entity.algox.ImportedProblem;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ImportedProblemRepository
        extends JpaRepository<ImportedProblem, Long> {

    Optional<ImportedProblem> findByExternalId(String externalId);

    boolean existsByExternalId(String externalId);

    List<ImportedProblem> findByDifficultyIgnoreCase(String difficulty);

    List<ImportedProblem> findBySourceName(String sourceName);

    List<ImportedProblem> findByTitleContainingIgnoreCase(String title);

    long countByDifficultyIgnoreCase(String difficulty);

    // Search, difficulty filter, topic filter and pagination
    @Query(
            value = """
            SELECT p FROM ImportedProblem p
            WHERE
                (
                    :search = ''
                    OR LOWER(COALESCE(p.title, ''))
                       LIKE LOWER(CONCAT('%', :search, '%'))
                    OR LOWER(COALESCE(p.description, ''))
                       LIKE LOWER(CONCAT('%', :search, '%'))
                )
                AND
                (
                    :difficulty = 'All'
                    OR LOWER(COALESCE(p.difficulty, ''))
                       = LOWER(:difficulty)
                )
                AND
                (
                    :topic = 'All'
                    OR LOWER(COALESCE(p.tags, ''))
                       LIKE LOWER(CONCAT('%', :topic, '%'))
                )
            """,
            countQuery = """
            SELECT COUNT(p) FROM ImportedProblem p
            WHERE
                (
                    :search = ''
                    OR LOWER(COALESCE(p.title, ''))
                       LIKE LOWER(CONCAT('%', :search, '%'))
                    OR LOWER(COALESCE(p.description, ''))
                       LIKE LOWER(CONCAT('%', :search, '%'))
                )
                AND
                (
                    :difficulty = 'All'
                    OR LOWER(COALESCE(p.difficulty, ''))
                       = LOWER(:difficulty)
                )
                AND
                (
                    :topic = 'All'
                    OR LOWER(COALESCE(p.tags, ''))
                       LIKE LOWER(CONCAT('%', :topic, '%'))
                )
            """
    )
    Page<ImportedProblem> searchProblems(
            @Param("search") String search,
            @Param("difficulty") String difficulty,
            @Param("topic") String topic,
            Pageable pageable
    );
}
