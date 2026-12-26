package com.wallet.config;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.oauth2.server.resource.web.BearerTokenAuthenticationEntryPoint;
import org.springframework.security.web.AuthenticationEntryPoint;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * 401 for a missing, malformed or expired bearer token. Spring's own entry point sets the status and the
 * WWW-Authenticate challenge (kept as is); this adds a problem-JSON body so a browser or client gets a readable
 * answer like every other error, instead of an empty response. The body is the same for every cause and never says
 * why the token was rejected. Created in SecurityConfig, not a bean.
 */
class ProblemJsonAuthenticationEntryPoint implements AuthenticationEntryPoint {

    private static final ObjectMapper MAPPER = JsonMapper.builder().build();

    private final BearerTokenAuthenticationEntryPoint challenge = new BearerTokenAuthenticationEntryPoint();

    @Override
    public void commence(HttpServletRequest request, HttpServletResponse response, AuthenticationException e)
            throws IOException {
        challenge.commence(request, response, e); // status 401 and the WWW-Authenticate header
        // same field order as the advice's ProblemDetail bodies
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("detail", "Authentication is required");
        body.put("instance", request.getRequestURI());
        body.put("status", HttpStatus.UNAUTHORIZED.value());
        body.put("title", HttpStatus.UNAUTHORIZED.getReasonPhrase());
        // same media type string as the advice (no charset parameter); the body is written as UTF-8 bytes
        response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        response.getOutputStream().write(MAPPER.writeValueAsString(body).getBytes(StandardCharsets.UTF_8));
    }
}
