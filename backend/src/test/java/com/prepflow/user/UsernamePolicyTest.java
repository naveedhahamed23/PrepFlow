package com.prepflow.user;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class UsernamePolicyTest {
    @Test
    void normalizesCaseAndAcceptsOnlyThreeToTwentyLettersNumbersOrUnderscores() {
        assertThat(UsernamePolicy.normalize("  NaveeD_01 ")).isEqualTo("naveed_01");
        assertThat(UsernamePolicy.isValid("naveed_01")).isTrue();
        assertThat(UsernamePolicy.isValid("ab")).isFalse();
        assertThat(UsernamePolicy.isValid("user-name")).isFalse();
        assertThat(UsernamePolicy.isValid("a".repeat(21))).isFalse();
    }
}
