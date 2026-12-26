package com.wallet.ratelimit;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

import com.wallet.AbstractIntegrationTest;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Deploy step 2.2: behind a reverse proxy the login bucket must follow the real client, not the proxy.
 * A real Tomcat on a random port (MockMvc bypasses Tomcat, so it cannot show this) with the limiter on and
 * server.forward-headers-strategy=native, which lets Tomcat's RemoteIpValve replace the remote address with the
 * X-Forwarded-For client when the request comes from a trusted (private or loopback) proxy. The test client connects
 * from 127.0.0.1, which is trusted by default, so it plays the proxy. Eighth Spring context (own properties).
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
        "app.jwt.secret=test-secret-test-secret-test-secret-123456",
        "app.outbox.relay.enabled=false", "app.notifications.consumer.enabled=false",
        "server.forward-headers-strategy=native",
        "app.ratelimit.enabled=true",
        "app.ratelimit.auth.capacity=3", "app.ratelimit.auth.refill-per-second=0.0001"})
class ForwardedClientIpTest extends AbstractIntegrationTest {

    @DynamicPropertySource
    static void redis(DynamicPropertyRegistry registry) {
        registry.add("spring.data.redis.host", SharedRedis::host);
        registry.add("spring.data.redis.port", SharedRedis::port);
    }

    @LocalServerPort
    int port;

    private final HttpClient http = HttpClient.newHttpClient();

    private int post(String path, String body, String forwardedFor) throws Exception {
        HttpRequest.Builder request = HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + path))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(body));
        if (forwardedFor != null) {
            request.header("X-Forwarded-For", forwardedFor);
        }
        return http.send(request.build(), HttpResponse.BodyHandlers.discarding()).statusCode();
    }

    private static String credentials() {
        return "{\"email\":\"user-" + UUID.randomUUID() + "@example.test\",\"password\":\"password123\"}";
    }

    @Test
    void eachForwardedClientGetsItsOwnLoginBucket() throws Exception {
        String body = credentials();
        String clientA = "198.51.100.10";
        String clientB = "198.51.100.11";

        assertThat(post("/auth/register", body, clientA)).isEqualTo(201);   // token 1 of 3 for A
        assertThat(post("/auth/login", body, clientA)).isEqualTo(200);      // token 2
        assertThat(post("/auth/login", body, clientA)).isEqualTo(200);      // token 3
        assertThat(post("/auth/login", body, clientA)).as("A is out of tokens").isEqualTo(429);

        assertThat(post("/auth/login", body, clientB)).as("B has its own bucket").isEqualTo(200);
    }

    @Test
    void aClientCannotEscapeItsBucketByInventingLeftmostEntries() throws Exception {
        String body = credentials();
        String client = "198.51.100.20";

        assertThat(post("/auth/register", body, client)).isEqualTo(201);
        assertThat(post("/auth/login", body, client)).isEqualTo(200);
        assertThat(post("/auth/login", body, client)).isEqualTo(200);

        // The client sends a made-up address first; the trusted proxy appends the real client address last.
        // RemoteIpValve reads the chain from the right, so the made-up entry is never used.
        assertThat(post("/auth/login", body, "203.0.113.99, " + client)).isEqualTo(429);
        assertThat(post("/auth/login", body, "203.0.113.98, " + client)).isEqualTo(429);
    }
}
