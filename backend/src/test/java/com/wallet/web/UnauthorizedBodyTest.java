package com.wallet.web;

import com.wallet.AbstractIntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * A browser that opens a protected URL without a token must get a readable answer: a 401 with a problem-JSON
 * body like every other error, not an empty response (mobile browsers offer to download an empty reply).
 * The WWW-Authenticate header stays, and the body never echoes why the token was rejected.
 */
class UnauthorizedBodyTest extends AbstractIntegrationTest {

    @Autowired
    MockMvc mvc;
    @Autowired
    JwtEncoder jwtEncoder;

    @Test
    void noTokenGetsAProblemJsonBody() throws Exception {
        assertProblem(mvc.perform(get("/accounts")));
    }

    @Test
    void aMalformedTokenGetsTheSameBodyAndDoesNotLeakTheDecodeError() throws Exception {
        ResultActions r = mvc.perform(get("/accounts").header("Authorization", "Bearer abc"));
        assertProblem(r);
        assertThat(r.andReturn().getResponse().getContentAsString()).doesNotContainIgnoringCase("malformed", "jwt");
    }

    @Test
    void anExpiredTokenGetsTheSameBody() throws Exception {
        Instant now = Instant.now();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .subject("1")
                .issuedAt(now.minusSeconds(3600))
                .expiresAt(now.minusSeconds(1800))
                .build();
        String expired = jwtEncoder.encode(
                JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims)).getTokenValue();

        ResultActions r = mvc.perform(get("/accounts").header("Authorization", "Bearer " + expired));
        assertProblem(r);
        assertThat(r.andReturn().getResponse().getContentAsString()).doesNotContainIgnoringCase("expired");
    }

    private static void assertProblem(ResultActions r) throws Exception {
        r.andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.title").value("Unauthorized"))
                .andExpect(jsonPath("$.detail").value("Authentication is required"))
                .andExpect(jsonPath("$.instance").value("/accounts"));
        String challenge = r.andReturn().getResponse().getHeader("WWW-Authenticate");
        assertThat(challenge).startsWith("Bearer");
        r.andExpect(header().exists("WWW-Authenticate"));
    }
}
