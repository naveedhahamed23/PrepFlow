package com.prepflow.resume;

import com.prepflow.user.User;
import com.prepflow.user.UserRepository;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@Transactional
class ResumeDocumentRepositoryTest {
    @Autowired private ResumeDocumentRepository resumes;
    @Autowired private UserRepository users;

    @Test
    void persistsResumeEditsAndKeepsRecordsSeparatedByOwner() {
        User firstOwner = user("first");
        User secondOwner = user("second");
        users.saveAndFlush(firstOwner);
        users.saveAndFlush(secondOwner);

        ResumeDocument resume = new ResumeDocument();
        resume.setOwner(firstOwner);
        resume.setName("Initial title");
        resume.setTemplate("modern");
        resume.setDataJson("{\"personalInfo\":{\"name\":\"Taylor\"}}");
        resume.setOriginalFileName("source.pdf");
        resume.setOriginalPdf(new byte[]{37, 80, 68, 70, 45});
        resumes.saveAndFlush(resume);
        String resumeId = resume.getId();

        assertThat(resumes.findAllByOwner_IdOrderByUpdatedAtDesc(firstOwner.getId()))
                .extracting(ResumeDocument::getName)
                .containsExactly("Initial title");
        assertThat(resumes.findAllByOwner_IdOrderByUpdatedAtDesc(secondOwner.getId())).isEmpty();
        assertThat(resumes.findByIdAndOwner_Id(resumeId, secondOwner.getId())).isEmpty();

        resume.setName("Updated title");
        resume.setTemplate("tech");
        resume.setDataJson("{\"personalInfo\":{\"name\":\"Updated candidate\"}}");
        resumes.saveAndFlush(resume);
        ResumeDocument updated = resumes.findByIdAndOwner_Id(resumeId, firstOwner.getId()).orElseThrow();
        assertThat(updated.getName()).isEqualTo("Updated title");
        assertThat(updated.getTemplate()).isEqualTo("tech");
        assertThat(updated.getDataJson()).contains("Updated candidate");
        assertThat(updated.getOriginalPdf()).isEqualTo(new byte[]{37, 80, 68, 70, 45});

        resumes.delete(updated);
        resumes.flush();
        assertThat(resumes.findByIdAndOwner_Id(resumeId, firstOwner.getId())).isEmpty();
    }

    private User user(String prefix) {
        User user = new User();
        user.setName("Resume Test " + prefix);
        user.setUsername("resume" + UUID.randomUUID().toString().replace("-", "").substring(0, 12));
        user.setEmail("resume-" + prefix + "-" + UUID.randomUUID() + "@example.test");
        user.setPassword("not-a-real-password");
        return user;
    }
}
